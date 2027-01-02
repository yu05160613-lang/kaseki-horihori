// 化石の部位と強化。発掘とガチャの両方が、ここの grant() を通る(画面は持たない)
import * as D from './data.js'; import { PLUS, QUALITY, GACHA, BONUS } from './tune.js';
export const four = () => [0, 0, 0, 0];
export const ownerOf = (S, id) => S.dinos[id] || Object.values(S.dinos).find(u => D.get(u.id).from === id) || null; // 進化していたら、進化後の恐竜
export const partsOf = (S, id) => { const u = ownerOf(S, id); return u ? u.pt || D.ALL(D.quality(u)) : S.stock[id] || four(); };
export const plusOf = (S, id) => ownerOf(S, id)?.pl || S.spl?.[id] || four();
export const count = pt => pt.filter(Boolean).length;
export function migrate(S) { // ＋値のない前のセーブは、品質と持ち物をそのままに＋0とする
  S.spl ||= {}; S.cap ||= []; S.gem ??= GACHA.start; S.cid ||= 0; for (const u of Object.values(S.dinos)) u.pl = Array.isArray(u.pl) && u.pl.length === 4 ? u.pl : four(); for (const id of Object.keys(S.stock || {})) S.spl[id] ||= four(); return S;
}
const view = u => { const s = D.stat(u); return { hp: s.hp, atk: Math.round(s.atk), def: Math.round(s.def) }; };
// 化石を1つ受け取る。part: 部位の番号の並び(全身なら4つ) / q: 品質 / lv: 仲間になる時のレベル / xp(u): けいけんを足して上がったレベルを返す
export function grant(S, id, part, q, o = {}) {
  migrate(S); const rare = D.get(id).rare; let u = ownerOf(S, id); const had = !!u; if (u && !u.pt) u.pt = D.ALL(D.quality(u)); // 品質だけの恐竜は、4部位そろった物として扱う
  const pt = u ? u.pt : (S.stock[id] ||= four()), pl = u ? u.pl : (S.spl[id] ||= four()), n0 = count(pt), st0 = u && view(u), lv0 = u?.lv, rep = { id, parts: [], gold: 0, had, n0, st0 };
  for (const i of part) { const e = { i, q0: pt[i], p0: pl[i] }; if (!pt[i]) e.k = 'new'; else if (pl[i] < PLUS.max) { pl[i]++; e.k = 'plus'; } else { e.k = 'max'; const g = PLUS.overGold[Math.min(2, Math.max(0, rare-1))]; e.gold = g; rep.gold += g; } pt[i] = Math.max(pt[i], Math.max(1, Math.round(q))); e.q1 = pt[i]; e.p1 = pl[i]; rep.parts.push(e); }
  S.gold += rep.gold; S.seen[id] = 1;
  if (!u && pt[0]) { u = S.dinos[id] = { id, lv: Math.max(1, o.lv || 1), xp: 0, pt, pl }; delete S.stock[id]; delete S.spl[id]; rep.isNew = true; if (S.team.length < 3) { S.team.push(id); rep.joined = true; } }
  rep.u = u; rep.n1 = count(pt); rep.stored = !u; if (had && o.xp) rep.up = o.xp(u); if (u) { rep.st1 = view(u); rep.lv0 = lv0; rep.lv1 = u.lv; const a = had ? D.nSkills({ pt: four().map((_, i) => i < n0 ? 1 : 0) }) : 1, b = D.nSkills(u); rep.skills = D.skills(D.get(u.id)).slice(a, b); rep.full = rep.n1 === 4 && !(had && n0 === 4); }
  return rep;
}
// ---- ガチャ
export const pool = r => D.DINOS.filter(d => GACHA.kinds.includes(d.kind) && d.rare === r);
const choose = (w, x) => { let s = w.reduce((a, [, v]) => a+v, 0)*x; for (const [k, v] of w) if ((s -= v) < 0) return k; return w.at(-1)[0]; };
export function draw(S, n, rnd = Math.random) { // 引いた時点で、恐竜・部位・レア度を決める。たりなければ null
  migrate(S); const cost = n === 10 ? GACHA.cost10 : GACHA.cost1*n; if (S.gem < cost || S.cap.length+n > GACHA.keep) return null; S.gem -= cost; const out = [];
  for (let i = 0; i < n; i++) { const r = +choose(Object.entries(GACHA.rare), rnd()), L = pool(r), d = L[Math.min(L.length-1, rnd()*L.length|0)], p = +choose(GACHA.part.map((v, k) => [k, v]), rnd()); const c = { k: ++S.cid, id: d.id, part: p, r }; S.cap.push(c); out.push(c); } return out;
}
// 未鑑定の化石を1つ開ける。取り出すのと受け取るのを続けて行うので、消えたり2重になったりしない。score: 手で削った点数(自動なら undefined)
export function open(S, k, o = {}) {
  const i = S.cap.findIndex(c => c.k === k); if (i < 0) return null; const c = S.cap[i]; S.cap.splice(i, 1); const rep = grant(S, c.id, [c.part], QUALITY, { lv: GACHA.level(S), xp: o.xp }); rep.r = c.r; rep.part = c.part;
  if (o.score !== undefined) { const b = BONUS.find(b => o.score >= b[0]); rep.score = o.score; rep.bonus = { gold: b[1], xp: b[2], n: b[3] }; S.gold += b[1]; const t = rep.u || S.dinos[S.team[0]]; if (b[2] && t && o.add) { rep.bonus.to = t.id; rep.bonus.up = o.add(t, b[2]); } }
  return rep;
}
