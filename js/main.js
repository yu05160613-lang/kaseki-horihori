import { loadRigs, artItem, artOf, stepRate } from './rig.js'; import { Renderer, M, hex } from './gl.js'; import { loadRaws, dinoMesh, palette, ground, scenery, marker, person, personPal, loadHero, mimi, hero as heroModel, pickaxe, town, road, signpost, labset, stone, sheet, shell, well, caveset, ribs, recorder, lifebox } from './models.js';
import * as D from './data.js'; import * as T from './story.js'; import { sound, load, save, fresh, slot, $, wait } from './fx.js'; import * as SC from './scenario.js'; import * as X from './scene.js'; import { Cleaning } from './clean.js'; import { Battle, actor } from './battle.js';
const ui = $('#ui'), modal = $('#modal'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); const app = { mode: 'title' }; let S = load() || fresh(), hadSave = !!load(), R, F = null, C = null, B = null, V = null, last = 0, time = 0;
const put = () => save(S), type = t => `<span class="ty" style="background:${D.TYPES[t].c}">${D.TYPES[t].n}</span>`, stars = n => '★'.repeat(n);
const KIND = { n: '', e: '進化', b: 'エリアの主', l: '最後の主', p: '幻' };
const seen = id => S.seen[id] = 1, own = id => S.dinos[id], pick = a => a[Math.random()*a.length|0];
const EVE = { sky: ['#4a3f78', '#f0a070'], fog: '#c98a78' }, LAB = { sky: ['#40565c', '#7d9a96'], fog: '#7d9a96' }, LABN = { sky: ['#141a2c', '#2b3550'], fog: '#2b3550' }, MUS = { sky: ['#6b5a4a', '#b9a88c'], fog: '#b9a88c' }, ICE = { sky: ['#16324c', '#4d86a8'], fog: '#4d86a8' }, MINE = { sky: ['#1c1016', '#6b3328'], fog: '#6b3328' };
const TOWN = { n: 'ツチナミの街', sky: ['#5fb3dc', '#e9f3d8'], fog: '#dcebcf', g: '#8fb35e', leaf: '#4f9a4f', crystal: '#ffcf5a' }, bgs = i => ({ town: TOWN, eve: EVE, lab: LAB, labn: LABN, mus: MUS, ice: ICE, mine: MINE })[i] || D.SITES[i];
const bg = i => { const s = bgs(i); app.bg = i; document.body.style.background = `linear-gradient(${s.sky[0]},${s.fog} 24%)`; };
function dialog(html, btns, cls = '') { return new Promise(r => { modal.innerHTML = `<div class="box">${html}<div class="row">${btns.map((b, i) => `<button class="${i ? 'sub' : 'main'}" data-i="${i}">${b}</button>`).join('')}</div></div>`; modal.className = 'show '+cls; modal.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { sound.tap(); modal.className = ''; r(+b.dataset.i); }); }); }
const me = () => S.me?.n || 'ソラ', nm = u => u.nick || D.get(u.id).n;
let petNm = null; const petName = () => petNm || (S.dinos[S.sc.pet] ? nm(S.dinos[S.sc.pet]) : '相棒');
// ミミの表情。会話の行に3つ目の値('angry'など)を書くと指定でき、なければ言葉から選ぶ
const mood = { mimi: 'normal' }, fill = t => t.replaceAll('{me}', me()).replaceAll('{pet}', petName()), cur = () => SC.next(S.sc, here());
// ミミが話すあいだ、カメラがミミの正面へ寄る(近くにいる時だけ)
const cu = { on: false, k: 0, per: 'mimi', x: 0, z: 0, far: 0, low: 0 }, calm = matchMedia('(prefers-reduced-motion: reduce)');
const cuWho = () => app.mode === 'field' && F ? cu.per === '@' ? F.look : F.npc.find(q => q.per === cu.per && !q.hid && Math.hypot(q.x-F.x, q.z-F.z) < 6.5) : null;
const mix = (a, b, k) => a.map((v, i) => v+(b[i]-v)*k);
async function talk(key, L, o = {}) { // 会話ウィンドウ。L は台本の文か [人, せりふ, 表情, 名前] の並び。だれの言葉でもない行は人を '' にする
  if (typeof L === 'string') L = SC.parse(L); if (drag) up({ pointerId: drag.id }); let skip = false; const long = L.length > 3;
  for (const [who, tx, ex, label] of L) { if (skip) break; app.spk = who; await new Promise(r => {
    if (who) mood[who] = ex || 'normal'; if (T.PEOPLE[who] && who !== 'me') { cu.per = who; cu.on = !!cuWho(); if (cu.on && cu.k < .02) Object.assign(cu, { x: cuWho().x, z: cuWho().z, far: who === 'mimi' ? 0 : 1 }); } else cu.on = cu.on && !!cuWho();
    const C = [...fill(tx)], big = /！！/.test(tx); modal.innerHTML = `<div class="talk ${who ? '' : 'nar'} ${big ? 'big' : ''}">${who ? `<b>${esc(label || T.NAME[who] || me())}</b>` : ''}${o.skip || (app.ev && long) ? '<button class="skp">とばす ⏭</button>' : ''}<p></p><i class="hide">▼</i></div>`; modal.className = 'show say';
    const p = $('.talk p', modal), t0 = Date.now(), hi = { mimi: 520, konoha: 560, sara: 400, sena: 470, nagi: 430, charin: 480, yorozu: 380, ren: 320, pon: 360 }[who] || 230; let n = 0; p.setAttribute('aria-label', C.join(''));
    const full = () => { clearInterval(tm); n = C.length; p.textContent = C.join(''); const e = $('.talk>i', modal); if (e) e.className = ''; }, tm = setInterval(() => { if (!p.isConnected) return clearInterval(tm); n++; p.textContent = C.slice(0, n).join(''); if (who && n%3 === 1 && !/[。、…！？\s]/.test(C[n-1])) sound.tone(hi*(ex === 'trouble' ? .9 : ex === 'surprise' ? 1.15 : 1)*(.96+Math.random()*.1), .045, 'triangle', .07); if (n >= C.length) full(); }, 26); if (calm.matches) full(); // 文字を1つずつ出す。押すと全部出る
    const k = $('.skp', modal); if (k) k.onclick = e => { e.stopPropagation(); skip = true; clearInterval(tm); modal.onclick = null; r(); };
    modal.onclick = () => { if (Date.now()-t0 < 180) return; if (n < C.length) return full(); modal.onclick = null; sound.tap(); r(); };
  }); }
  modal.className = ''; modal.innerHTML = ''; for (const k in mood) mood[k] = 'normal'; cu.on = false; app.spk = null;
}
function hero() { // 主人公の名前と見た目
  return new Promise(r => { let c = S.me?.c || 0, hh = S.me?.h || 0; const V0 = V, m0 = app.mode; modal.className = 'show low'; V = { list: [], yaw: 0, spin: 0, portrait: 1 }; app.mode = 'portrait'; ui.style.visibility = 'hidden'; const live = () => S.me = { ...(S.me || {}), n: S.me?.n || 'ソラ', c, h: hh }; live(); modal.innerHTML = `<div class="box"><h2>あなたのことを教えて</h2><p>名前</p><input id="nm" maxlength="8" value="${esc(S.me?.n || 'ソラ')}"><p>服の色</p><div class="row lk">${T.LOOKS.map((l, i) => `<button data-c="${i}" style="background:${['#f97a1c', '#349e8a', '#c4344e', '#7a5cbe'][i]}" aria-label="服の色${i+1}"></button>`).join('')}</div><div class="row"><button class="main" id="hd">これで決まり!</button></div></div>`;
    const mark = () => modal.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('sel', +b.dataset.c === c)); const mh = () => modal.querySelectorAll('[data-h]').forEach(b => b.classList.toggle('sel', +b.dataset.h === hh)); mark(); mh(); modal.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { sound.tap(); c = +b.dataset.c; live(); mark(); }); modal.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { sound.tap(); hh = +b.dataset.h; live(); mh(); });
    $('#hd').onclick = () => { S.me = { n: $('#nm').value.trim().slice(0, 8) || 'ソラ', c, h: hh }; V = V0; app.mode = m0; ui.style.visibility = ''; put(); sound.found(); modal.className = ''; modal.innerHTML = ''; r(); }; });
}
const setMode = m => { app.mode = m; ui.className = m+(app.ev ? ' evt' : ''); };

// タイトル
function title() {
  F = B = C = null; app.ev = 0; setMode('title'); bg(0); sound.music('calm'); V = { list: [S.team[0] || 'd1'], yaw: .8, spin: .25, hero: 1 }; const any = [1, 2, 3, 'p'].some(i => slot.get(i)?.s);
  ui.innerHTML = `<div class="ttl"><h1><span>カセキ</span>ホリホリ</h1><p>掘って、削って、よみがえれ!</p></div><div class="tbtn"><button class="main" id="go">${hadSave ? 'つづきから' : 'はじめる'}</button><div class="row">${any ? '<button class="sub" id="ld">ロード</button>' : ''}${hadSave ? '<button class="sub" id="nw">さいしょから</button>' : ''}</div></div>`;
  $('#go').onclick = () => { sound.start(); sound.set(!S.mute); sound.tap(); if (!hadSave) { hadSave = true; put(); } resume(); };
  const l = $('#ld'); if (l) l.onclick = async () => { sound.start(); sound.tap(); if (!await slots(false)) return; hadSave = true; sound.set(!S.mute); resume(); };
  const n = $('#nw'); if (n) n.onclick = async () => { if (await dialog('<h2>さいしょから始める?</h2><p>今の冒険は「ひとつ前の冒険」に残ります。タイトルの「ロード」から戻せます。</p>', ['やめる', '新しく始める']) === 1) { if (!slot.set('p', S)) { if (await dialog('<h2>今の冒険を残せません</h2><p>端末の空きが足りないようです。このまま始めると、今のセーブは消えます。</p>', ['やめる', '消して始める']) !== 1) return; } const mute = S.mute; S = { ...fresh(), mute }; put(); resume(); } };
}
const resume = () => { const e = SC.next(S.sc); e?.id === 'P00' ? runEvent(e) : base(); };
const slotText = (i, q) => { if (!q?.s) return '<small>（空いています）</small>'; const e = SC.next(q.s.sc), d = new Date(q.t); return `<small>${esc(q.s.me?.n || 'ソラ')} / ${e ? esc(SC.CHAPTERS[e.ch].split('　')[0]) : SC.CHAPTERS.at(-1).split('　')[0]+'クリア'} / 恐竜${Object.keys(q.s.dinos).length}体<br>${d.getMonth()+1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}</small>`; };
async function slots(saving) { // 手動のセーブとロード。ロードしたら true
  const L = saving ? [1, 2, 3] : [1, 2, 3, 'p'], Q = L.map(i => slot.get(i)); const k = await dialog(`<h2>${saving ? 'どこにセーブする?' : 'どれをロードする?'}</h2><p class="note">${saving ? 'ふだんは自動でセーブされます。' : '今の冒険と入れかわります。'}</p>`, [...L.map((i, j) => `${i === 'p' ? 'ひとつ前の冒険' : 'セーブ'+i}<br>${slotText(i, Q[j])}`), 'もどる'], 'sl'); if (k >= L.length) return false; const q = Q[k];
  if (saving) { if (q?.s && await dialog('<p>前のセーブに上書きします。</p>', ['上書きする', 'やめる'])) return false; const ok = slot.set(L[k], S); if (ok) sound.found(); await dialog(ok ? '<h2>セーブしました</h2>' : '<h2>セーブできませんでした</h2><p>端末の空きを確認してください。</p>', ['OK']); return false; }
  if (!q?.s) { await dialog('<p>ここにはセーブがありません。</p>', ['OK']); return false; } if (hadSave && await dialog('<h2>ロードする?</h2><p>今の冒険は「ひとつ前の冒険」と入れかわります。</p>', ['ロードする', 'やめる'])) return false; if (hadSave) slot.set('p', S); S = q.s; put(); return true;
}
// 街: 歩いて人に話しかける
const at = { x: 0, z: 2.6, a: Math.PI };
const WAY = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }, ROADS = { town: { N: 0, E: 1, W: 2 }, 0: { S: 'town', N: 4, E: 6 }, 1: { W: 'town' }, 2: { E: 'town', N: 3, W: 7 }, 3: { S: 2 }, 4: { S: 0, N: 5 }, 5: { S: 4 }, 6: { W: 0, N: 8 }, 7: { E: 2 }, 8: { S: 6 } };
const placeName = k => k === 'town' ? TOWN.n : D.SITES[k].n, shut = k => k !== 'town' && k > S.open && !S.sc.done[SC.OPENS[k]];
const gatePos = (k, d) => { const R = k === 'town' ? 15 : 13, [x, z] = WAY[d]; return [x*R, z*R+(k === 'town' && x ? -.8 : 0)]; };
function exits(k) { return Object.entries(ROADS[k]).map(([d, to]) => { const [x, z] = gatePos(k, d); return { x, z, d, to, label: `${{ N: '↑', S: '↓', E: '→', W: '←' }[d]} ${shut(to) ? '？？？' : placeName(to)}`, exit: 1 }; }); }
function arrive(k, from) { const d = Object.keys(ROADS[k]).find(q => ROADS[k][q] === from), [x, z] = gatePos(k, d), [u, v] = WAY[d]; return { x: x-u*2.6, z: z-v*2.6, a: Math.atan2(-u, -v) }; }
async function travel(to, story) { // 門や道の先へ歩いて移動
  if (app.move) return; const ev = cur();
  if (F?.town && ev && !story) { if (ev.gate && to === 0) { const [u, v] = WAY.N; F.x = 0; F.z = -11.2; return runEvent(ev); } if (ev.hold) { F.z += F.z < 0 ? .6 : -.6; F.x *= .96; const h = $('#ht'); if (h) h.textContent = ev.hold; return; } }
  app.move = 1; const from = F.town ? 'town' : F.i, f = $('#fade'); f.className = 'on'; sound.noise(.35, 700, .18); await wait(330); drag = null; const p = arrive(to, from);
  if (to === 'town') { Object.assign(at, p); await base(); } else await field(to, null, p); await wait(120); f.className = ''; app.move = 0; sign(to);
}
function sign(to) { const t = document.createElement('div'); t.className = 'place'; t.textContent = placeName(to); ui.append(t); setTimeout(() => t.remove(), 1900);
}
// ===== 物語の進行 =====
const trial = () => !S.sc.done.P06 && !S.sc.old, noPet = () => !S.team.length, here = () => F ? (F.town ? 'town' : F.i) : null, goalOf = e => (S.sc.old && e.goalOld) || e.goal;
async function runEvent(ev) { // 出来事を1つ進める。ごほうびと進行は最後にまとめて1回で保存するので、途中でやめても二重にもらえない
  if (app.ev) return; app.ev = 1; drag = null; ui.classList.add('evt'); let r = null; petNm = null;
  try { r = await ev.run(G); if (r) { r.save?.(S); S.sc.done[ev.id] = 1; put(); } } catch (e) { console.error(e); modal.className = ''; await dialog('<h2>うまく進めませんでした</h2><p>もう一度話しかけてください。ここまでの進行は残っています。</p>', ['OK']); app.ev = 0; petNm = null; return base(); }
  petNm = null; try { if (r?.after) await r.after(); else if (app.mode === 'field' && F) refresh(); else await base(); } finally { app.ev = 0; ui.classList.remove('evt'); }
}
async function runStep(ev, i) { // 順番に調べる場所の、途中の1つ
  if (app.ev) return; app.ev = 1; drag = null; ui.classList.add('evt'); try { await ev.step?.(G, i); (S.sc.pts ||= {})[ev.id] = i+1; put(); } catch (e) { console.error(e); modal.className = ''; } refresh(); app.ev = 0; ui.classList.remove('evt');
}
function castFor(map) { // いまの目的に合わせて、その場所に立つ人
  const ev = SC.next(S.sc, map), L = (ev ? ev.cast?.[map] : SC.FREE[map]) || SC.FREE[map]?.filter(() => S.sc.done[SC.STAY[map]]) || [], fix = (x, z) => map === 'town' ? [x, z] : clear(x, z), out = L.map(([per, x0, z0, a, k]) => { const [x, z] = fix(x0, z0); if (per[0] === '@') return beast(per.slice(1), x, z, a, k); const t = ev && ev.at?.map === map && ev.at.per === per, duel = per === 'ren' && map === 'town' && S.sc.done.P07; return npc(per, x, z, a, (t ? '❗ ' : '')+(per === 'shocho' ? '🔬 研究所' : tag(per)), t || !duel ? '💬 話す' : '⚔ レンと再戦', () => t ? runEvent(ev) : duel ? rematch() : chat(per)); });
  if (ev?.at?.map === map && (ev.at.spot || ev.at.pts)) { const P = ev.at.pts, i = P ? Math.min(P.length-1, S.sc.pts?.[ev.id] || 0) : 0, [x, z] = clear(...(P ? P[i] : S.sc.dig || [1.3, 1.4])), fn = () => P && i < P.length-1 ? runStep(ev, i) : runEvent(ev), q = { x, z, r: 1.5, spot: 1, label: `❗ ${ev.at.label || '調査地点'}`, btn: ev.at.btn || '👂 耳をすます', fn };
    if (ev.at.who) ev.at.who.forEach((per, k) => out.push({ ...npc(per, x+k*.95, z+k*.15, .3, k ? '' : q.label, q.btn, fn), spot: k ? 0 : 1, r: 1.9 })); else out.push({ ...q, mark: 1 }); } return out;
}
const tag = per => per === 'ganza' && S.sc.met ? 'ガンザ' : T.NAME[per];
const beast = (n, x, z, a, k = 1) => ({ x, z, a, a0: a, dino: D.byName(n).id, k, label: '' });
function clear(x, z) { for (let k = 0; k < 40 && F?.sc.solid.some(q => Math.hypot(q[0]-x, q[1]-z) < q[2]+.7); k++) { x += Math.cos(k*2.4)*.22*(1+k*.2); z += Math.sin(k*2.4)*.22*(1+k*.2); } return [x, z]; }
async function chat(per) { const ev = cur(), c = SC.CHAT[per] || {}, tx = (ev && c[ev.id]) || (c.free && pick(c.free)); await talk(0, tx || [[per, ev ? `次は「${goalOf(ev)}」だよ。` : 'また声をかけてくれ。']]); }
function refresh() { if (!F) return; if (F.town) return base(); F.near = null; F.glow = 0; const b = $('#act'); if (b) b.className = 'main act hide'; rivals(); goalBar(); }
function route(from, to) { const q = [[from]], v = new Set([from]); while (q.length) { const p = q.shift(), k = p.at(-1); if (k === to) return p[1]; for (const n of Object.values(ROADS[k])) if (!v.has(n)) { v.add(n); q.push([...p, n]); } } return null; }
function target() { const e = cur(); if (!e?.at || !F) return null; if (e.at.map === here()) return F.npc.find(q => e.at.spot || e.at.pts ? q.spot : q.per === e.at.per) || null; const to = route(here(), e.at.map); return F.ex.find(q => q.to === to) || null; }
function goalBar() { const b = $('#goal'); if (!b) return; const e = cur(), n = e?.at?.pts?.length; b.innerHTML = `<i>🎯</i><span><small>つぎの目的${n > 1 ? `　${Math.min(n, (S.sc.pts?.[e.id] || 0)+1)}/${n}` : ''}</small>${e ? esc(goalOf(e)) : '自由に遊ぼう（できることを見る）'}</span>`; b.onclick = () => { if (!modal.className) { sound.tap(); goalInfo(); } }; }
async function goalInfo() {
  const e = cur(); if (!e) { const u = S.dinos[S.sc.pet], miss = u?.pt ? D.PARTS.filter((_, i) => !u.pt[i]) : []; return dialog(`<h2>自由に遊ぼう</h2><ul class="todo">${miss.length ? `<li>${esc(nm(u))}の<b>${miss.join('・')}</b>の化石を集める</li>` : ''}<li>レンと再戦する（噴水の南）</li><li>岩を持ち帰って、🔨工房で削る</li><li>新しい土地で、まだ見ぬ恐竜をさがす</li><li>土地の主に勝って、🥁地鳴り祭に出る</li><li>📜依頼をこなして、🛒道具屋で道具を強くする</li></ul><p class="note">物語のつづき（第${SC.CHAPTERS.length}章）は準備中です。このセーブのまま、つづきに進めます。</p>`, ['わかった']); }
  const O = SC.avail(S.sc).filter(q => q !== e && q.tr && q.tr !== e.tr), k = await dialog(`<p class="note">${esc(SC.CHAPTERS[e.ch])}</p><h2>🎯 ${esc(goalOf(e))}</h2><p>${esc(e.hint || '')}</p><p class="note">画面の矢印が、行き先の方向です。${O.length ? `<br>${O.map(q => `「${esc(goalOf(q))}」`).join('')}を先に進めてもかまいません。` : ''}</p>`, [...(e.at ? ['わかった', '近くまで行く'] : ['わかった']), ...O.map(q => `「${q.tr}」を先にする`)]);
  if (k === 1) jump(e); if (k > 1) { S.sc.tr = O[k-2].tr; put(); if (F.town) await base(); else goalBar(); goalInfo(); }
}
async function jump(e) { // 迷ったとき用: 行き先のそばへ移動
  $('#fade').className = 'on'; await wait(300); S.sc.tr = e.tr || S.sc.tr; if (e.at.map === 'town') { const L = e.cast.town.find(q => q[0] === e.at.per); Object.assign(at, { x: L[1]-.2, z: L[2]+1.15, a: Math.PI }); await base(); } else { await field(e.at.map, null, { x: 0, z: 0, a: Math.PI }); const q = target(); if (q) { F.x = q.x-.2; F.z = q.z+1.15; follow(1); } } $('#fade').className = ''; if (F.i !== undefined) sign(F.i);
}
const G = { // 台本から呼べる演出
  get S() { return S; }, put, wait, chapter: i => SC.CHAPTERS[i], quake: X.quake, mash: (t, b) => X.mash(esc(fill(t)), b), rhythm: X.rhythm, tune: X.tune, waves: X.waves, prop: k => { V.stage.prop = k; }, add: (...w) => V.stage.who.push(w), knock: X.knock, card: X.card, paper: X.paper, say: (L, o) => talk(0, L, o), gain: (id, x) => S.dinos[id] && gain(S.dinos[id], x),
  ask: (who, tx, opts) => X.ask(esc(who === 'me' ? me() : T.NAME[who]), esc(fill(tx)), opts.map(q => esc(fill(q)))), item: (i, n, t) => { sound.found(); return dialog(`<div class="get">${i}</div><h2>${n}</h2><p>${esc(fill(t))}</p>`, ['つぎへ'], 'item'); }, note: (n, t) => dialog(`<h2>${n}</h2><p>${t}</p>`, ['わかった']),
  async dark() { $('#fade').className = 'on'; await wait(300); F = null; V = { dark: 1 }; setMode('stage'); ui.innerHTML = ''; document.body.style.background = '#0c0a11'; sound.music(); $('#fade').className = ''; },
  async hero() { bg('town'); await hero(); }, async town(reset) { if (reset) Object.assign(at, { x: 0, z: 2.8, a: Math.PI }); await base(); }, go: m => travel(m, 1),
  pet: (id, nick) => petNm = nick || D.get(id).n, enter(per, x, z, tx, tz) { F.npc.push({ ...npc(per, x, z, 0, tag(per), '', () => 0), go: [tx, tz], w: 0 }); labels(); }, leave(per, x, z) { const q = F.npc.find(q => q.per === per); if (q) { q.go = [x, z]; q.w = 0; q.gone = 1; q.label = ''; labels(); } },
  look(x, z, far = 0) { F.look = { x, z, far }; Object.assign(cu, { per: '@', on: true }); if (cu.k < .02) Object.assign(cu, { x, z, far }); }, near: (dx, dz) => [F.x+dx, F.z+dz],
  come(per, side = 1) { const X0 = F.x+side*1.0, Z0 = F.z-.95; let q = F.npc.find(q => q.per === per && !q.hid && !q.boss && !q.key); if (!q) { q = npc(per, F.x+side*6, F.z-1.6, 0, tag(per), '', () => 0); F.npc.push(q); labels(); } q.go = [X0, Z0]; q.w = 0; },
  place(per, dx, dz, a) { F.npc.push(npc(per, F.x+dx, F.z+dz, a, tag(per), '', () => 0)); labels(); }, beast(n, dx, dz, a, k) { F.npc.push(beast(n, F.x+dx, F.z+dz, a, k)); labels(); }, tailGo(x, z) { if (F.tail) F.tail.go = [x, z]; sound.roar(); },
  rock(n) { const id = D.byName(n).id, u = own(id) || Object.values(S.dinos).find(d => D.get(d.id).from === id), pt = u ? u.pt || [1, 1, 1, 1] : S.stock[id] || [0, 0, 0, 0], k = [0, 1, 3, 2].find(i => !pt[i]); return { id, part: k ?? 1, kind: 'normal', s: 0 }; },
  async enterMap(i, x, z) { const q = x === undefined ? SC.FREE[i][0] : [0, x+1, z-1.6]; $('#fade').className = 'on'; await wait(280); await field(i, null, { x: q[1]-1, z: q[2]+1.6, a: Math.PI }); $('#fade').className = ''; },
  async inspect(title, L) { const ok = L.map(() => 0); while (ok.includes(0)) { const k = await X.ask(esc(me()), title, L.map((q, i) => (ok[i] ? '✓ ' : '🔍 ')+q[0])); await L[k][1](); ok[k] = 1; } },
  // 物語の勝負。相手の強さと数はこちらに合わせる。負けたら少しずつ楽になり、何度でもやり直せる。勝てば true、いったん戻るなら false
  async fight({ title, name, per, foes, lv }) {
    const home = F, back = async () => { if (home.town) await base(); else await field(home.i, home); }; let miss = 0; for (;;) {
      const U = S.team.map(id => S.dinos[id]), top = Math.max(...U.map(u => u.lv)), np = Math.max(...U.map(D.nParts)), L = Math.max(1, Math.min(top, lv+6)-(U.length < 2 ? 1 : 0)-miss); await dialog(`<h2>${title}</h2><p><b>${name}</b>が相手だ！</p><p class="note">Lv${L} / ${Math.min(foes.length, U.length)}体${miss ? '　熱が多い状態で始まります' : ''}</p>`, ['勝負！']);
      const win = await arena({ name, per, heat: [Math.min(16, 6+miss*3), 6], foes: foes.slice(0, U.length).map((n, i) => ({ id: D.byName(n).id, lv: Math.max(1, L-(i ? 1 : 0)), pt: [0, 1, 2, 3].map(k => k < np ? 60 : 0) })) }, home); const x = win ? 30+L*9 : 12+L*3; S.team.forEach(id => gain(S.dinos[id], x)); if (win) progress('win'); put(); await back(); if (win) return true;
      miss++; if (await dialog(`<h2>まけてしまった…</h2><p>けいけん +${x}。あと少し！　相手の動きが、見えてきた。</p><p class="note">もう一度いどむと、少し有利に始まります。部位の化石をそろえるのも、いい手です。</p>`, ['もう一度！', 'いったん準備する'])) return false; }
  },
  async stage(o) { $('#fade').className = 'on'; await wait(280); F = null; const n = o.night; V = { stage: { ...o, t0: time } }; setMode('stage'); ui.innerHTML = ''; bg(n ? 'labn' : { museum: 'mus', ice: 'ice', mine: 'mine' }[o.set] || 'lab'); sound.music('calm'); $('#fade').className = ''; await wait(320); },
  async nod() { V.stage.nod = time; sound.tone(330, .3, 'triangle', .2, 520); await wait(1100); }, async stomp() { V.stage.hop = time; await X.knock(); }, turn() { V.stage.turn = 1; },
  glow() { F.glow = 1; }, async dig() { const q = F.npc.find(q => q.spot); if (q) F.a = Math.atan2(q.x-F.x, q.z-F.z); F.dig = .75; for (const t of [0, 160, 330]) setTimeout(() => sound.chip(), t); await wait(950); }, async back() { const k = G.keep; await field(k.i, k); },
  async clean(rock) { // 初回のクリーニング。失敗しても同じ化石でやり直せる
    G.keep = F; for (let n = 0; ; n++) { const r = await new Promise(async res => { setMode('clean'); V = null; sound.music('dig'); const c = new Cleaning(ui, D.get(rock.id), rock, S.up, q => { C = null; res(q); }); c.t += 60; if (!n) await dialog('<h2>クリーニング</h2><p>① <b>タガネ</b>で岩をタップして割る<br>② 骨が見えたら<b>ヤスリ</b>でなぞる<br>③ <b>50%以上</b>出たら成功！</p><p class="note">失敗しても、同じ化石で何度でもやり直せます。</p>', ['はじめる']); C = c; }); S.tut.w = 1; if (r.ok) return r.q; sound.lose(); if (await dialog(`<h2>仕上がり ${r.q}%</h2><p>あと少し！　化石は無事です。もう一度やってみよう。</p>`, ['もう一度', 'ムギに手伝ってもらう'])) return 50; }
  },
  revive: (id, msg) => new Promise(r => reveal(id, msg, r)), nickname: id => X.input('名前をつける？', `空欄のままなら「${D.get(id).n}」になります。`, D.get(id).n), choosePartner,
  async firstBattle() { const id = own(S.sc.pet) ? S.sc.pet : S.team[0], u = S.dinos[id], st = SC.STARTERS.find(q => q.id === id || q.id === D.get(id).from), sig = st ? st.sig : 1, sk = D.skills(D.get(id))[sig];
    await dialog(`<h2>はじめての勝負</h2><p>🔥<b>熱</b>を使って、わざを出そう。輪が重なる瞬間に<b>画面をタップ</b>すると強くなり、守りも固くなります。</p><p><b>✨得意技「${sk.n}」</b>を試してみよう。</p><p class="note">今回は研究所の貸出標本で体をおぎなうので、わざを3つ使えます。負けても先へ進めます。</p>`, ['勝負！']);
    return arena({ name: 'レン', per: 'ren', sig, heat: [9, 5], units: [{ ...u, pt: [0, 1, 2, 3].map(i => Math.max(u.pt?.[i] || 0, 55)) }], foes: [{ id: D.byName('モノロフォ').id, lv: Math.max(1, u.lv-1), q: 55 }] }, F); },
};
function choosePartner() { // 標本を見て、追いかける跡を選ぶ。決めるまで何度でも見くらべられる
  const k0 = F; return new Promise(done => {
    const list = () => { setMode('list'); V = null; ui.innerHTML = `<div class="top"><span></span><b>どの跡を追う？</b><span></span></div><div class="sheet full pick"><p class="note">ムギから借りた標本です。押すと、くわしく見られます。</p>${SC.STARTERS.map((q, i) => `<button data-i="${i}"><svg viewBox="0 0 100 74"><path d="${q.art}"/></svg><span><b>${q.mark}</b><small>${q.t}<br>${q.role}が得意</small></span></button>`).join('')}</div>`; ui.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { sound.tap(); look(+b.dataset.i); }); };
    const look = i => { const q = SC.STARTERS[i], s = D.get(q.id), k = D.skills(s)[q.sig]; setMode('detail'); V = { list: [q.id], yaw: .8, spin: .5, drag: true }; ui.innerHTML = `<div class="top"><button id="bk">‹ ほかの跡</button><b>${q.mark}</b><span></span></div><div class="sheet"><h2>${s.n} ${type(s.type)}</h2><p>${q.role}が得意な恐竜。</p><div class="sk"><div><b>✨ ${k.n}</b><small>🔥${k.c} 威力${k.p} ${k.e ? D.FX[k.e] : '大ダメージ'}</small></div></div><p class="note">頭の化石が必ず見つかります。選ばなかった恐竜にも、あとで会えます。</p><div class="row"><button class="main" id="ok">この跡を追う</button></div></div>`; $('#bk').onclick = () => { sound.tap(); list(); };
      $('#ok').onclick = async () => { sound.tap(); if (await dialog(`<h2>${s.n}を追いかける？</h2>`, ['決めた！', 'もう少し見る'])) return; sound.found(); F = k0; done(q.id); }; }; list();
  });
}
async function rematch() { // 何度でもできる練習試合
  const e0 = cur(), c0 = e0 && SC.CHAT.ren[e0.id]; if (c0) await talk(0, c0); const w = S.sc.ren || 0, lv = Math.max(...S.team.map(id => S.dinos[id].lv)), n = Math.min(S.team.length, 1+Math.floor(w/2), 3), pool = ['モノロフォ', 'デイノニクス', 'パキケファロ'], foes = pool.slice(0, n).map((x, i) => ({ id: D.byName(x).id, lv: Math.max(1, lv-(w < 2 ? 1 : 0)+(w > 5 ? 1 : 0)), q: 60+Math.min(30, w*4) }));
  if (await dialog(`<h2>レンと再戦</h2><p>「帳面、見せてやろうか。……やっぱりだめだ」</p><p class="note">Lv${foes[0].lv} / ${n}体　負けても失うものはありません。</p>`, ['勝負する！', 'やめる'])) return; const home = F, win = await arena({ name: 'レン', per: 'ren', foes }, home), x = win ? 14+lv*5 : 6+lv; S.team.forEach(id => gain(S.dinos[id], x)); if (win) { S.sc.ren = w+1; S.gold += 40; progress('win'); } put(); await base(); await talk(0, win ? pick(['レン：……書いた。次は、その手は食わない。', 'レン・怒り：くそっ、もうページがない！　……新しい帳面、買ってくる。', 'レン・真剣：今の間合い、わざとか？　……答えるな。自分で気づく。']) : pick(['レン・笑顔：今日は俺の勝ちだ。明日もやるぞ。', 'レン：……勝ったけど、最後の一撃は危なかった。書いとく。'])); await dialog(`<p>けいけん +${x}${win ? '、💰+40' : ''}</p>`, ['つぎへ']);
}
async function pat() { // 相棒をなでる
  if (app.ev || F.hop && time-F.hop < 1.6) return; F.hop = time; const [a, b, c] = [0, 350, 1150]; for (const t of [a, b, c]) setTimeout(X.knockSound, t+60); const h = $('#ht'); if (h) h.textContent = `${nm(S.dinos[S.team[0]])}が、三拍足ぶみした`;
}
function npc(key, x, z, a, label, btn, fn) { return { x, z, a, a0: a, per: key, label, btn, fn }; }
let townMesh, townRoad;
async function base() {
  B = C = null; const ev = SC.next(S.sc, 'town'); setMode('field'); bg(ev?.eve ? 'eve' : 'town'); sound.music('calm'); V = null; const keepAt = { ...at };
  const sc = townMesh ||= town(15); townRoad ||= road([[[0, -.8], [0, -8], [.3, -12], [0, -19]], [[0, -.8], [8, -.8], [19, -.8]], [[0, -.8], [-8, -.8], [-19, -.8]], [[0, -.8], [0, 4], [.2, 8.6]], [[0, 5.2], [-4, 7.6], [-7, 6.4]], [[0, 5.2], [4, 8.8], [7.4, 6.4]]], .85);
  F = { town: 1, s: TOWN, rad: 15, ...keepAt, w: 0, sc, road: townRoad, ex: exits('town'), ping: [0, 0, 99, 0], spots: [], npc: [], pal: palette(['#fff', '#fff', '#fff', '#fff', '#fff', '#fff', '#fff', '#4a7fb0', '#f0bd45', TOWN.crystal]) }; F.rp = F.pal.slice(); for (let k = 0; k < 9; k += 3) F.rp.set(hex('#cdb58c'), k);
  F.pal.set(hex(TOWN.leaf), 36); F.pal.set(hex('#a9a39a'), 42); F.pal.set(hex('#6f6a70'), 45); F.gp = F.pal.slice(); for (let k = 0; k < 9; k += 3) F.gp.set(hex(TOWN.g), k); follow(1); if (ev?.eve) for (const P of [F.pal, F.gp, F.rp]) for (let k = 0; k < P.length; k += 3) { P[k] *= .92; P[k+1] *= .74; P[k+2] *= .76; }
  const T2 = () => sound.tap();
  F.npc = [
    npc('donga', -3.4, -2.2, .3, '🔨 工房', '🔨 岩を削る', async () => { if (trial() && !S.bag.length) return talk(0, [['donga', 'ここは岩を削る工房だ。まずは試験をすませてきな！']]); if (!S.tut.d || !S.bag.length) { S.tut.d = 1; put(); await talk(0, [['donga', S.bag.length ? '持ち帰った岩はここで削るんだ。さあ、腕を見せてみろ!' : pick(T.TIPS)]]); } if (S.bag.length) shop.work(); }),
    npc('charin', 4, -2.1, 0, '🛒 道具屋', '🛒 買い物', async () => { if (!S.tut.sh) { S.tut.sh = 1; put(); await talk(0, [['charin', 'いらっしゃい! いい道具は、いい化石を呼ぶのよ。ちゃりんとお代はいただくけどね。']]); } shop.open(); }),
    npc('yorozu', -4.0, 1.9, .6, '📜 依頼', '📜 依頼を見る', () => trial() ? talk(0, [['yorozu', 'ひっひっ。試験に受かったら、頼みごとをお願いしようかね。']]) : quests()), npc('banzuke', 3.2, 3.0, -.4, '🥁 地鳴り祭', '🥁 祭りに出る', () => trial() ? talk(0, [['banzuke', '地鳴り祭は、相棒のいる発掘屋のお祭りだよ。試験、がんばって！']]) : festival()),
    ...castFor('town'), ...F.ex,
  ];
  ui.innerHTML = `<div class="top"><b>${TOWN.n}</b><span>💰${S.gold} 🟠${S.amber} 🎒${S.bag.length}</span><button id="mu">${S.mute ? '🔇' : '🔊'}</button></div><button id="goal"></button><div id="arw"><i>➤</i></div><p class="hint" id="ht">${S.sc.done.P02 ? '' : '画面をなぞって歩く'}</p><div id="labs"></div><button id="mn" class="ping">📖<small>手帳</small></button><button id="act" class="main act hide"></button><div id="stick" class="hide"><i></i></div>`; labels(); goalBar();
  $('#mu').onclick = () => { S.mute = S.mute ? 0 : 1; sound.start(); sound.set(!S.mute); put(); $('#mu').textContent = S.mute ? '🔇' : '🔊'; }; $('#act').onclick = () => { if (F?.near && !modal.className && !app.ev) { T2(); act(F.near); } }; $('#mn').onclick = () => { T2(); notebook(); };
}
function labels() { const l = $('#labs'); if (l) l.innerHTML = F.npc.map(q => q.label ? `<span class="${q.boss ? 'bs' : ''}">${esc(q.label)}</span>` : '<span></span>').join(''); }
async function notebook() {
  const k = await dialog(`<h2>${esc(me())}の手帳</h2><p class="note">復活 ${Object.keys(S.dinos).length}/${D.DINOS.length}体・依頼 ${S.qd}件${S.sc.card ? '・🎫新人証' : ''}</p>`, ['目的とあらすじ', 'チーム', '図鑑', '服と名前', 'セーブ', 'ロード', 'とじる']);
  if (k === 0) { const L = SC.EVENTS.filter(e => S.sc.done[e.id] && e.log); await dialog(`<h2>これまでのこと</h2>${L.length ? `<ul class="todo">${L.map(e => `<li>${esc(e.log.replaceAll('{pet}', petName()))}</li>`).join('')}</ul>` : '<p>冒険は、これから。</p>'}`, ['つぎの目的を見る']); goalInfo(); }
  if (k === 1) noPet() ? dialog('<p>まだ相棒がいません。</p>', ['OK']) : team(); if (k === 2) dex(); if (k === 3) hero(); if (k === 4) slots(true); if (k === 5 && await slots(false)) resume();
}
// 依頼: いつでも3つ。手帳のかわりに掲示板で進み具合を見る
function newQuest() { const used = S.qs.map(q => q.i), i = pick(T.QUEST.map((_, i) => i).filter(i => !used.includes(i))); return { i, c: 0 }; }
function progress(t, o = {}) { for (const q of S.qs) { const d = T.QUEST[q.i]; if (d.t === t && q.c < d.n && (d.m === undefined || o.q >= d.m) && (d.k === undefined || o.part === d.k)) q.c++; } }
async function quests() {
  while (S.qs.length < 3) S.qs.push(newQuest()); put(); if (!S.tut.q) { S.tut.q = 1; put(); await talk(0, [['yorozu', 'ひっひっ、村の頼みごとは、このヨロズ婆におまかせ。かなえてやれば、お礼がもらえるよ。']]); }
  setMode('list'); V = null; const pay = d => 70+S.open*35+(d.amber ? 30 : 0);
  ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>📜 依頼板</b><span>${S.qd}件達成</span></div><div class="sheet full"><div class="shop">${S.qs.map((q, i) => { const d = T.QUEST[q.i], ok = q.c >= d.n; return `<div><p><b>${d.who}</b><br>「${d.x.replace('{n}', d.n).replace('{m}', d.m)}」<br><small>${q.c}/${d.n} ・お礼 💰${pay(d)}${d.amber ? ' 🟠1' : ''}</small></p><button data-i="${i}" class="${ok ? 'main' : 'sub'}">${ok ? '報告' : 'やめる'}</button></div>`; }).join('')}</div></div>`;
  $('#bk').onclick = () => { sound.tap(); base(); }; ui.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => { const i = +b.dataset.i, q = S.qs[i], d = T.QUEST[q.i], nq = newQuest(); if (q.c >= d.n) { S.gold += pay(d); if (d.amber) S.amber++; S.qd++; S.qs[i] = nq; put(); sound.win(); await dialog(`<h2>依頼達成!</h2><p>${d.who}「ありがとう!」</p><p>💰+${pay(d)}${d.amber ? ' 🟠+1' : ''}</p>`, ['どういたしまして']); } else { sound.tap(); if (await dialog('<p>この依頼をやめて、別の依頼に変えますか?</p>', ['変える', 'つづける'])) return; S.qs[i] = nq; put(); } quests(); });
}
// 地鳴り祭: 3連戦の勝ち抜き
const FL = [2, 7, 12, 17, 22, 28];
async function festival() {
  if (!S.beat.b0) return talk(0, [['banzuke', 'もうすぐ「地鳴り祭」がはじまるよ! 赤岩の谷の主に認められたら、出場させてあげよう。']]); const open = Math.min(5, S.beat.b5 ? 5 : S.open-1), k = Math.min(S.fest, open);
  if (S.fest > open && S.fest < 6) return talk(0, [['banzuke', `次は${T.FEST[S.fest]}! 新しい土地の主を倒したら、またおいで。`]]); if (!S.tut.fs) { S.tut.fs = 1; put(); await talk(0, [['banzuke', 'さあさあ、大地に足音をひびかせる地鳴り祭! 3人抜きできたら優勝だ!'], ['ren', '俺も出る。決勝まで来いよ。']]); }
  if (await dialog(`<h2>🥁 ${T.FEST[k]}</h2><p>3連戦の勝ち抜きです。1戦ごとに恐竜は元気になります。</p><p class="note">目安 Lv${FL[k]+4}</p>`, ['出場する!', 'やめる'])) return; const home = F, s = { ...D.SITES[k], lv: FL[k] };
  for (let i = 0; i < 3; i++) {
    const names = [...T.FESTERS[k], 'レン'], foes = s.pool.slice().sort(() => Math.random()-.5).slice(0, Math.min(3, 2+i)).map(id => ({ id, lv: s.lv+2+i, q: 70+k*3 })); if (i === 2) await talk(0, [['ren', pick(['来たな、{me}。手かげんはしない。', '帳面の通りにやる。いくぞ。'])]]);
    if (!await arena({ name: names[i], foes, per: i === 2 ? 'ren' : 'r'+i }, home)) { S.team.forEach(id => gain(S.dinos[id], 8+s.lv)); put(); await dialog(`<h2>${i+1}戦目で敗退…</h2><p>いい勝負だった! 少しだけけいけんを得た。</p>`, ['また来よう']); return base(); }
    S.team.forEach(id => gain(S.dinos[id], 12+s.lv*3)); progress('win'); put(); if (i < 2) await dialog(`<h2>${i+1}人抜き!</h2><p>あと${2-i}人で優勝です。</p>`, ['次の試合へ']);
  }
  const first = S.fest <= k, g = (150+k*110)*(first ? 1 : .5); S.gold += g; if (first) { S.fest = k+1; S.amber += 2; } put(); sound.win(); await talk(0, [['ren', first ? '……負けた。次の部で、また勝負だ。' : '……もう一回、書き直しだ。']]); await dialog(`<h2>🏆 ${T.FEST[k]} 優勝!</h2><p>賞金 💰+${g}${first ? '、🟠+2' : ''}</p>${first && k === 5 ? '<p><b>全部門せいは! あなたは地鳴り祭の大横綱です。</b></p>' : ''}`, ['やった!']); base();
}
function arena(n, home) { return new Promise(r => { n.foes.forEach(f => seen(f.id)); F = home; setMode('battle'); sound.music('battle'); B = new Battle(app, ui, n.units || S.team.map(id => S.dinos[id]), n.foes, { name: n.name, per: n.per, sig: n.sig, heat: n.heat }, w => { B = null; r(w); }); }); }
function team() {
  setMode('list'); V = { list: S.team, yaw: .7, spin: 0 }; const all = Object.values(S.dinos).sort((a, b) => b.lv-a.lv);
  ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>チーム (${S.team.length}/3)</b><span></span></div><div class="sheet tall"><p class="note">タップでくわしく。先頭の恐竜が最初に戦います。</p><div class="cards">${all.map(u => { const s = D.get(u.id), k = S.team.indexOf(u.id); return `<button data-d="${u.id}" class="${k >= 0 ? 'in' : ''}" style="--c:${s.c[1]};--e:${s.c[4]}"><i class="sw"></i><b>${esc(nm(u))}</b><small>Lv${u.lv} ${type(s.type)}</small>${k >= 0 ? `<em>${k+1}</em>` : ''}${s.evo && !own(s.evo) && u.lv >= D.EVO_LV ? '<em class="ev">進化可</em>' : ''}</button>`; }).join('')}</div></div>`;
  $('#bk').onclick = () => { sound.tap(); base(); }; ui.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { sound.tap(); detail(b.dataset.d, team); });
}
function dex() {
  setMode('list'); V = null; ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>恐竜図鑑</b><span>${Object.keys(S.dinos).length}/${D.DINOS.length}</span></div><div class="sheet full"><div class="cards">${D.DINOS.map(s => { const h = own(s.id), e = S.seen[s.id]; return `<button data-d="${s.id}" class="${h ? 'in' : ''} ${h || e ? '' : 'unk'}" style="--c:${h || e ? s.c[1] : '#555'};--e:${h || e ? s.c[4] : '#444'}"><i class="sw"></i><b>${h || e ? s.n : '???'}</b><small>No.${s.no} ${KIND[s.kind] || stars(s.rare)}</small></button>`; }).join('')}${S.sc.stone !== 'none' ? '<button id="bs" class="in" style="--c:#2a2730;--e:#4a4558"><i class="sw"></i><b>？？？</b><small>黒い小石</small></button>' : ''}</div></div>`; const bs = $('#bs'); if (bs) bs.onclick = () => { sound.tap(); dialog(`<div class="get">⚫</div><h2>？？？</h2><p>最初の化石と同じ岩にうまっていた、黒い小石。</p><p class="note">${{ have: '持っている', lab: '研究所に預けた', stolen: 'ドクロック団に持っていかれた' }[S.sc.stone]}</p>`, ['とじる'], 'item'); };
  $('#bk').onclick = () => { sound.tap(); base(); }; ui.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const id = b.dataset.d; if (own(id) || S.seen[id]) { sound.tap(); detail(id, dex); } });
}
function detail(id, back) {
  const s = D.get(id), u = own(id); setMode('detail'); V = { list: [id], yaw: .8, spin: .5, drag: true }; const st = D.stat(u || { id, lv: 1, q: 60 }), i = S.team.indexOf(id), e = s.evo && D.get(s.evo), site = D.SITES.filter(q => !shut(q.i) && q.pool.includes(id)).map(q => q.n).join('、');
  ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>No.${s.no}</b><span>${KIND[s.kind] || stars(s.rare)}</span></div><div class="sheet"><h2>${u?.nick ? esc(u.nick)+` <small>${s.n}</small>` : s.n} ${type(s.type)}</h2>${u ? `<p class="note">Lv${u.lv} けいけん ${u.xp}/${D.xpNeed(u.lv)} 仕上がり ${D.quality(u)}%</p>${parts(u.pt || D.ALL(D.quality(u)))}` : `<p class="note">まだ復活していません。${site ? '見つかる場所: '+site : ''}</p>${S.stock[id] ? parts(S.stock[id]) : ''}`}<p class="note">得意な間合い: <b>${D.RANGE[D.trait(s).range]}</b> / 後衛の応援: <b>${D.supText(D.trait(s).sup)}</b></p><div class="st"><span>HP<b>${st.hp}</b></span><span>攻撃<b>${Math.round(st.atk)}</b></span><span>防御<b>${Math.round(st.def)}</b></span></div><div class="sk">${D.skills(s).map((k, j) => `<div ${u && j >= D.nSkills(u) ? 'style="opacity:.45"' : ''}><b>${u && j >= D.nSkills(u) ? '🔒' : ''}${k.n}</b><small>🔥${k.c} 威力${k.p} ${k.e ? D.FX[k.e] : ''}</small></div>`).join('')}</div>${u ? `<div class="row"><button class="${i < 0 ? 'main' : 'sub'}" id="tg">${i < 0 ? 'チームに入れる' : 'チームから外す'}</button>${i > 0 ? '<button class="sub" id="ld">先頭にする</button>' : ''}</div>` : ''}${u && e && !own(e.id) ? `<button class="main evo" id="ev" ${u.lv < D.EVO_LV || !S.amber ? 'disabled' : ''}>進化する (Lv${D.EVO_LV}・こはく1)</button>` : ''}</div>`;
  $('#bk').onclick = () => { sound.tap(); back(); };
  const g = $('#tg'); if (g) g.onclick = async () => { sound.tap(); if (i >= 0) { if (S.team.length === 1) return dialog('<p>チームには1体以上必要です。</p>', ['OK']); S.team.splice(i, 1); } else if (S.team.length >= 3) { const k = await dialog('<h2>だれと入れかえる?</h2>', [...S.team.map(t => D.get(t).n), 'やめる']); if (k === 3) return; S.team[k] = id; } else S.team.push(id); put(); detail(id, back); };
  const l = $('#ld'); if (l) l.onclick = () => { sound.tap(); S.team.splice(i, 1); S.team.unshift(id); put(); detail(id, back); };
  const v = $('#ev'); if (v) v.onclick = async () => { if (await dialog(`<h2>${s.n}を進化させる?</h2><p>姿と強さが変わります。元の姿には戻せません。</p>`, ['進化させる', 'やめる'])) return; S.amber--; delete S.dinos[id]; S.dinos[e.id] = { ...u, id: e.id, pt: u.pt || D.ALL(D.quality(u)) }; seen(e.id); S.team = S.team.map(t => t === id ? e.id : t); if (S.sc.pet === id) S.sc.pet = e.id; put(); reveal(e.id, `${s.n}は${e.n}に進化した!`, () => detail(e.id, team), id); };
}
// 復活・進化の演出
function reveal(id, msg, next, from) { setMode('reveal'); sound.music(); bg(5); V = { list: [from || id], yaw: .8, spin: 3, white: 1, from, to: id, t: 0 }; ui.innerHTML = `<div class="rv"><h2></h2></div>`; sound.tone(110, 2, 'sine', .3, 880); setTimeout(() => { if (app.mode !== 'reveal') return; V.list = [id]; V.spin = .5; V.done = 1; V.t = 0; sound.roar(); sound.win(); navigator.vibrate?.(80); const s = D.get(id); $('.rv').innerHTML = `<div>${type(s.type)} ${KIND[s.kind] || stars(s.rare)}</div><h2>${msg}</h2><button class="main" id="ok">つぎへ</button>`; $('#ok').onclick = () => { sound.tap(); next(); }; }, 2100); }

const parts = pt => `<div class="pts">${D.PARTS.map((n, i) => `<span class="${pt[i] ? 'on' : ''}">${n}<b>${pt[i] ? pt[i] : '―'}</b></span>`).join('')}</div>`;
const bagMax = () => 8+(S.up.bag || 0)*4;
const shop = {
  work() { // 工房: 持ち帰った岩を削る
    setMode('list'); V = null; bg('town'); F = null; ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>🔨 工房</b><span>${S.bag.length}/${bagMax()}</span></div><div class="sheet full"><p class="note">${S.bag.length ? '削る岩を選ぼう。<b>頭</b>があると復活でき、胴・腕・脚がそろうと強くなり、わざも増えます。' : '岩がありません。発掘に行って持ち帰ろう!'}</p><div class="cards">${S.bag.map((r, i) => `<button data-i="${i}" class="rk"><b style="font-size:30px">${D.ROCK[r.kind][0]}</b><b>${D.ROCK[r.kind][1]}</b><small>${D.SITES[r.s].n}</small></button>`).join('')}</div></div>`;
    $('#bk').onclick = () => { sound.tap(); base(); }; ui.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { sound.tap(); shop.clean(+b.dataset.i); });
  },
  async clean(i) {
    const r = S.bag[i]; if (S.sc.stop && r.kind !== 'gem' && r.kind !== 'amber' && !own(r.id) && !Object.values(S.dinos).some(d => D.get(d.id).from === r.id) && (r.kind !== 'normal' || r.part === 0 || S.stock[r.id]?.[0])) return dialog('<h2>復活装置は改良中</h2><p>所長たちが、新しい装置を作っています。</p><p class="note">物語の目的を進めると、また復活できるようになります。この岩は、かばんに残しておきます。</p>', ['わかった']); setMode('clean'); V = null; sound.music('dig'); const c = new Cleaning(ui, D.get(r.id), r, S.up, q => { C = null; S.bag.splice(S.bag.indexOf(r), 1); result(r, q); });
    if (r.kind === 'big') $('#ctip').textContent = '全身が入った大岩。道具が小さく感じるほど大きい!'; if (r.kind === 'flip') $('#ctip').textContent = '表と裏の両方に骨がある。裏返して両面を削ろう!';
    if (!S.tut.w) { S.tut.w = 1; put(); await dialog('<h2>クリーニング</h2><p><b>タガネ</b>で岩を大きく割り、骨が見えたら<b>ヤスリ</b>でなぞって仕上げよう。骨をタガネでたたくとキズがつきます。</p><p><b>50%以上</b>で成功です。</p>', ['はじめる']); } C = c;
  },
  open() {
    setMode('list'); V = null; const cost = q => q.p*((S.up[q.k] || 0)+1); ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>🛒 道具屋</b><span>💰${S.gold}</span></div><div class="sheet full"><p class="note">お金は勝負、宝石岩、重なった化石で手に入ります。</p><div class="shop">${D.SHOP.map((q, i) => { const l = S.up[q.k] || 0; return `<div><p><b>${q.n}</b> ${'●'.repeat(l)}${'○'.repeat(q.max-l)}<br><small>${q.t}</small></p><button data-i="${i}" class="main" ${l >= q.max || S.gold < cost(q) ? 'disabled' : ''}>${l >= q.max ? '完成' : '💰'+cost(q)}</button></div>`; }).join('')}</div></div>`;
    $('#bk').onclick = () => { sound.tap(); base(); }; ui.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const q = D.SHOP[+b.dataset.i]; S.gold -= cost(q); S.up[q.k] = (S.up[q.k] || 0)+1; put(); sound.found(); shop.open(); });
  },
};
async function result(r, res) { // クリーニングの結果
  put(); const s = D.get(r.id), back = () => { sound.music('calm'); S.bag.length ? shop.work() : base(); }, q = res.q;
  if (!res.ok) { sound.lose(); await dialog(`<h2>仕上がり ${q}%</h2><p>失敗…。化石はくずれてしまった。50%以上をめざそう。</p>`, ['つぎへ']); return back(); }
  progress('clean', { q }); if (r.kind === 'gem') { progress('gem'); const g = Math.round(q*(1+r.s*.5)); S.gold += g; put(); sound.found(); await dialog(`<h2>宝石を掘り出した!</h2><p>仕上がり ${q}% → 💰+${g}</p>`, ['やった!']); return back(); }
  if (r.kind === 'amber') { S.amber++; put(); sound.found(); await dialog(`<h2>こはくを手に入れた!</h2><p>仕上がり ${q}%<br>Lv${D.EVO_LV}以上の決まった恐竜を進化させられます。</p>`, ['やった!']); return back(); }
  progress(r.kind === 'normal' ? 'part' : 'whole', { part: r.part }); const whole = r.kind !== 'normal', idx = whole ? [0, 1, 2, 3] : [r.part], u = own(r.id) || Object.values(S.dinos).find(d => D.get(d.id).from === r.id), pt = u ? (u.pt ||= D.ALL(D.quality(u))) : (S.stock[r.id] ||= [0, 0, 0, 0]); let up = 0, gold = 0; const n0 = pt.filter(Boolean).length;
  for (const i of idx) if (q > pt[i]) { if (pt[i]) gold += 15; pt[i] = q; up++; } else gold += 20; S.gold += gold; seen(r.id); const nm = whole ? '全身' : D.PARTS[r.part], gt = gold ? `<br>重なった分は 💰+${gold}` : '';
  if (u) { const n1 = pt.filter(Boolean).length, x = gain(u, 10+u.lv*2); put(); sound.found(); await dialog(`<h2>${s.n}の${nm}</h2><p>仕上がり ${q}%${up ? '<br>'+esc(nm(u))+'が強くなった!' : ''}${n1 > n0 && (n1 === 2 || n1 === 4) ? '<br><b>新しいわざを使えるようになった!</b>' : ''}${x ? `<br>Lv${u.lv}になった!` : ''}${gt}</p>${parts(pt)}`, ['つぎへ']); return back(); }
  if (!pt[0]) { put(); sound.found(); await dialog(`<h2>${s.n}の${nm}</h2><p>仕上がり ${q}%<br><b>頭</b>の化石が見つかれば復活できます。</p>${parts(pt)}`, ['つぎへ']); return back(); }
  progress('revive'); S.dinos[r.id] = { id: r.id, lv: Math.max(1, D.SITES[r.s].lv-1), xp: 0, pt }; delete S.stock[r.id]; const joined = S.team.length < 3; if (joined) S.team.push(r.id); put(); reveal(r.id, `${s.n}がよみがえった!<small>仕上がり ${q}%${joined ? ' / チームに入った' : ''}</small>`, back);
}

// フィールド探索
const RAD = 13, early = () => noPet() || (!S.sc.done.P05 && !S.sc.old); // 相棒が復活するまでは、勝負も寄り道の発掘もない
const PROP = { 6: [well, -9.5, -1.5, .7], 7: [shell, 8.2, -2.4, 1.7] }; // 土地の目印 [形, x, z, 大きさ]
const storySpots = i => SC.EVENTS.flatMap(e => [...(e.cast?.[i] || []).map(q => [q[1], q[2]]), ...(e.at?.map === i ? e.at.pts || [] : [])]).concat(PROP[i] ? [PROP[i].slice(1, 3)] : []);
async function field(i, keep, from) {
  const s = D.SITES[i]; S.site = i; put(); setMode('field'); bg(i); sound.music('dig'); V = B = C = null;
  if (keep) F = keep; else {
    const gaps = Object.keys(ROADS[i]).map(d => WAY[d]), sc = scenery(s.kind, 77+i*31, RAD, gaps, storySpots(i)), prop = PROP[i]; if (prop) sc.solid.push([prop[1], prop[2], prop[3]]); F = { i, s, rad: RAD, ...(from || arrive(i, Object.values(ROADS[i])[0])), w: 0, sc, ex: exits(i), road: road(gaps.map(([x, z]) => Array.from({ length: 26 }, (_, k) => { const t = k*.78, w = Math.sin(t*.52)*Math.min(1, t/3)*Math.max(0, 1-t/12)*1.1; return [x*t+z*w, z*t+x*w]; })), .8), ping: [0, 0, 99, 0], spots: [], npc: [], found: 0, pal: palette(['#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff',s.crystal]), gp: null, mk: marker() };
    F.pal.set(hex(s.leaf), 36); F.gp = F.pal.slice(); for (let k = 0; k < 9; k += 3) F.gp.set(hex(s.g), k); F.rp = F.gp.slice(); for (let k = 0; k < 9; k++) F.rp[k] = s.i === 3 ? F.rp[k]*.86 : Math.min(1, F.rp[k]*(s.dark ? 1.35 : s.sea ? 1.05 : 1.22)+.03); F.pal.set(hex(s.i === 3 ? '#c3d5e2' : s.dark ? '#4a3f48' : '#a58b74'), 42); F.pal.set(hex(s.i === 3 ? '#93adc4' : s.dark ? '#352c38' : '#7b675a'), 45);
    if (!early()) for (let k = 0; k < 5; k++) spot(); rivals(); follow(1);
  }
  ui.innerHTML = `<div class="top"><button id="bk">🏠 帰る</button><b>${s.n}</b><span id="bn">🎒${S.bag.length}/${bagMax()}</span></div><button id="goal"></button><div id="arw"><i>➤</i></div><p class="hint" id="ht">${S.sc.done.P02 ? '' : '画面をなぞって歩く'}</p><div id="labs"></div>${early() ? '' : '<button id="pg" class="ping">📡<small>音波</small></button>'}<button id="act" class="main act hide"></button><div id="stick" class="hide"><i></i></div>`;
  $('#bk').onclick = () => { if (app.ev) return; sound.tap(); at.x = 0; at.z = 2.6; at.a = Math.PI; base(); }; const pg = $('#pg'); if (pg) pg.onclick = ping; $('#act').onclick = () => F?.near && !modal.className && !app.ev && act(F.near); F.near = null; labels(); goalBar();
}
function free() { for (let k = 0; k < 60; k++) { const a = Math.random()*6.283, d = 3+Math.random()*(RAD-4), x = Math.cos(a)*d, z = Math.sin(a)*d; if (!(F.s?.sea && z < -5.5) && !storySpots(F.i).some(q => Math.hypot(q[0]-x, q[1]-z) < 2.3) && !F.sc.solid.some(q => Math.hypot(q[0]-x, q[1]-z) < 1.2+q[2]) && ![...F.spots, ...F.npc].some(q => Math.hypot(q.x-x, q.z-z) < 2.2)) return { x, z }; } return { x: 3, z: 3 }; }
function spot() { const s = F.s, ph = S.beat['b'+F.i] && !own(s.phantom) && !F.spots.some(q => q.ph) && Math.random() < .12; const w = s.pool.flatMap(id => Array([0, 6, 4, 2][D.get(id).rare]*(own(id) ? 2 : 3)).fill(id)), x = Math.random(), kind = ph ? pick(['big', 'flip']) : x < .74 ? 'normal' : x < .82 ? 'gem' : x < .88 ? 'amber' : x < .94 ? 'big' : 'flip'; let id = ph ? s.phantom : pick(w); const st = [...Object.keys(S.stock), ...S.team.filter(k => S.dinos[k].pt?.some(x => !x))].filter(k => s.pool.includes(k)); if (kind === 'normal' && st.length && Math.random() < .3) id = pick(st);
  const have = (own(id)?.pt) || S.stock[id] || [0, 0, 0, 0], miss = [0, 1, 2, 3].filter(k => !have[k]); F.spots.push({ ...free(), id, ph, kind, on: 0, part: miss.includes(0) && Math.random() < .55 ? 0 : miss.length && Math.random() < .7 ? pick(miss) : pick([0, 1, 2, 3]) }); }
const lord = i => i < 6 && (S.beat['b'+i] || S.beat['m'+i] || (S.sc.done.P07 && S.beat['r'+i+0] && S.beat['r'+i+1])); // その土地の2人に勝つと主があらわれる
function rivals() {
  F.npc = []; const s = F.s, i = F.i, u = (id, lv) => ({ id, lv, q: 70 }), some = n => s.pool.slice().sort(() => Math.random()-.5).slice(0, n);
  if (!early()) [0, 1].forEach(k => F.npc.push({ ...free(), a: Math.random()*6, name: D.RIVALS[i][k], label: D.RIVALS[i][k], per: 'r'+k, say: D.RSAY[i]?.[k], foes: some(Math.min(3, 1+k+(i > 5 ? 1 : i), S.team.length+k)).map(id => u(id, s.lv+k*2)), key: 'r'+i+k }));
  if (lord(i)) { const l = s.lv+4, b = [u(s.pool[0], l-2)]; if (i > 0) b.unshift(u(s.pool[3], l-1)); b.push(u(s.boss, l)); F.npc.push({ x: 6.2, z: -6.6, a: -.5, name: D.get(s.boss).n, label: '👑 '+D.get(s.boss).n, foes: b, key: 'b'+i, boss: 1 }); } F.ex = exits(i); F.npc.push(...castFor(i), ...F.ex); const e = SC.next(S.sc, i); F.tail = e?.tail && e.at.map === i ? F.tail?.go ? null : F.tail || { id: D.byName(e.tail[0]).id, k: e.tail[1], x: F.x-.6, z: F.z+.5, a: F.a, w: 0 } : null; if (app.mode === 'field') labels();
}
function ping() { if (!F || F.ping[3] > .05) return; sound.start(); sound.ping(); F.ping = [F.x, F.z, 0, .8]; }
async function act(n) {
  if (n.fn) return n.fn();
  if (n.foes) {
    const l = Math.max(...n.foes.map(f => f.lv)); const k = await dialog(n.boss ? `<h2>${n.name}</h2><p>${F.i === 5 ? '時のはてで目をさました、すべてのはじまりの恐竜。' : s6()+'の主が、しずかにこちらを見ている…'}</p><p>Lv${l} / ${n.foes.length}体</p>` : `<h2>${n.name}</h2><p>「${n.say || 'いい恐竜だね。ひと勝負どう?'}」</p><p>Lv${l} / ${n.foes.length}体</p>`, ['勝負する!', 'あとで']); if (k || app.mode !== 'field') return; fight(n);
  } else { // 掘って岩をかばんに入れる
    if (S.bag.length >= bagMax()) return dialog('<h2>かばんがいっぱい!</h2><p>街の工房で岩を削ろう。</p>', ['OK']).then(() => 0);
    F.spots.splice(F.spots.indexOf(n), 1); S.bag.push({ id: n.id, part: n.part, kind: n.kind, s: F.i }); spot(); progress('dig'); put(); F.dig = .75; sound.chip(); setTimeout(() => sound.chip(), 160); setTimeout(() => sound.found(), 330); navigator.vibrate?.(30); $('#bn').textContent = `🎒${S.bag.length}/${bagMax()}`; $('#ht').textContent = n.ph ? 'ふしぎな岩を手に入れた…!' : `${D.ROCK[n.kind][0]} ${D.ROCK[n.kind][1]}を手に入れた!`;
  }
}
const s6 = () => F.s.n;
function gain(u, x) { u.xp += x; let up = 0; while (u.lv < D.MAX_LV && u.xp >= D.xpNeed(u.lv)) { u.xp -= D.xpNeed(u.lv); u.lv++; up++; } if (u.lv >= D.MAX_LV) u.xp = 0; return up; }
async function fight(n) {
  if (!S.tut.b) { S.tut.b = 1; put(); await dialog('<h2>勝負のコツ</h2><p>🔥<b>熱</b>はチーム全員で分けあいます。1体につき1回まで動けます。</p><p><b>前衛</b>は後衛の応援で強くなり、<b>後衛</b>は間合いが遠くなります。恐竜ごとに得意な間合いがあるので、「回す」や陣形の変更で合わせよう。</p><p>名前をタップすると、動く恐竜とねらう相手を選べます。</p>', ['わかった']); if (app.mode !== 'field') return; }
  const keep = F; n.foes.forEach(f => seen(f.id)); setMode('battle'); if (keep.i !== undefined) bg(keep.i); sound.music(n.boss ? 'boss' : 'battle');
  const go = () => { B = new Battle(app, ui, S.team.map(id => S.dinos[id]), n.foes, { name: n.name, per: n.per, boss: n.boss && n.foes.at(-1).id }, async win => {
    B = null; const l = Math.max(...n.foes.map(f => f.lv));
    if (!win) { S.team.forEach(id => gain(S.dinos[id], 6+l)); put(); await dialog('<h2>まけてしまった…</h2><p>少しだけけいけんを得た。相性・間合い・部位を見直して、また挑もう。</p>', ['もどる']); return field(keep.i, keep); }
    const x = Math.round((14+l*5)*(n.boss ? 2 : 1)), ups = S.team.map(id => { const u = S.dinos[id], k = gain(u, x); return k ? `${esc(nm(u))} Lv${u.lv}!` : ''; }).filter(Boolean), first = !S.beat[n.key], had = lord(keep.i); let am = 0; if (first || Math.random() < .3) am = n.boss ? 2 : 1; S.amber += am; const gd = Math.round((25+l*6)*(n.boss ? 3 : 1)); S.gold += gd; S.beat[n.key] = 1; progress('win'); F = keep; let note = '';
    if (n.boss && first) { if (keep.i < 5) { S.open = Math.max(S.open, keep.i+1); note = `<p><b>${D.SITES[keep.i+1].n}</b>への道が開いた!</p>`; } if (!own(n.foes.at(-1).id)) S.dinos[n.foes.at(-1).id] = { id: n.foes.at(-1).id, lv: l, xp: 0, q: 75 }; note += `<p>${n.name}が仲間になった!</p><p class="note">この地で、まれに幻の反応が出るようになった。</p>`; }
    rivals(); if (!had && lord(keep.i)) note = '<p><b>奥のほうに、この土地の主があらわれた!</b></p>'; put();
    await dialog(`<h2>勝利!</h2><p>けいけん +${x}、💰+${gd}${am ? `、こはく +${am}` : ''}</p>${ups.length ? `<p>${ups.join('<br>')}</p>` : ''}${note}`, ['やった!']);
    if (first && n.boss && keep.i === 5) { S.clear = 1; put(); await dialog('<h2>すべての主に勝った!</h2><p>図鑑のコンプリートと、地鳴り祭の全部門せいはを目指そう!</p>', ['やった!']); return base(); }
    field(keep.i, keep);
  }); app.battle = B; }; go();
}
// 操作: なぞって移動 / 回して見る
let drag = null; const cv = $('#gl');
cv.addEventListener('pointerdown', e => { sound.start(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY }; const k = $('#stick'); if (k && F && app.mode === 'field') { k.className = ''; k.style.left = e.clientX+'px'; k.style.top = e.clientY+'px'; } });
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; if (V?.drag) { V.yaw += (e.clientX-drag.cx)*.012; V.spin = 0; } drag.cx = e.clientX; drag.cy = e.clientY; });
const up = e => { if (drag && e.pointerId === drag.id) { drag = null; const k = $('#stick'); if (k) k.className = 'hide'; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, e => e.preventDefault());

const item = (id, x, y, z, a, k, o = {}) => { const s = D.get(id), A = actors[id] ||= actor(s); const sk = artOf(s) && artItem(s, { t: time, seed: x, act: o.act, ...(o.v !== undefined ? { v: o.v/k, ph: o.ph } : { v: (o.walk || 0)*1.4, ph: time*stepRate((o.walk || 0)*1.4) }) }); return { ...(sk || { mesh: dinoMesh(s, R), pal: A.pal }), mark: s.mark, glow: A.glow, time, outline: .0035, shadow: true, m: M.trs(x, y, z, a, k), ...o }; }; const actors = {}; let floor, fp;
function follow(now) { // 先頭の恐竜がついてくる
  if (now || !F.pet) { F.pet = { x: F.x-Math.sin(F.a)*1.1+.5, z: F.z-Math.cos(F.a)*1.1, a: F.a, w: 0 }; return; } }
function pet(p, to, gap, dt) { const dx = to.x-p.x, dz = to.z-p.z, l = Math.hypot(dx, dz), v = l > gap ? Math.min(4.6, (l-gap)*5) : 0; p.w += ((v > .3 ? 1 : 0)-p.w)*Math.min(1, dt*8); p.v = (p.v || 0)+(v-(p.v || 0))*Math.min(1, dt*10); p.ph = (p.ph || 0)+stepRate(p.v/1.15)*dt; if (v) { p.x += dx/l*v*dt; p.z += dz/l*v*dt; let d = Math.atan2(dx, dz)-p.a; d = Math.atan2(Math.sin(d), Math.cos(d)); p.a += d*Math.min(1, dt*7); } for (const q of F.sc.solid) { const X = p.x-q[0], Z = p.z-q[1], m = Math.hypot(X, Z), r = q[2]+.3; if (m < r && m) { p.x = q[0]+X/m*r; p.z = q[1]+Z/m*r; } } }
const pals = {}; let heroPal; const human = (k, x, z, a, o = {}) => { if (k === 'mimi') return { ...mimi(mood.mimi, time), pal: heroPal ||= palette(Array(10).fill('#4a2f2a')), time, outline: .0026, shadow: true, m: M.trs(x, 0, z, a, 1.10), ...o };
  if (k === 'me') return { ...heroModel(S.me?.c || 0, time+.9), pal: heroPal ||= palette(Array(10).fill('#4a2f2a')), time, outline: .0026, shadow: true, m: M.trs(x, 0, z, a, 1.10, o.pitch || 0), ...o }; const d = T.PEOPLE[k], mine = k === 'me', c = mine ? T.LOOKS[S.me?.c || 0] : d.c, h = mine ? T.HAIRS[S.me?.h || 0][0] : d.hair, id = k+c[2]; return { mesh: person(k+h, { ...d, hair: h, fringe: mine ? [0, 1, 1, 2][S.me?.h || 0] : d.fringe }), pal: pals[id] ||= personPal(c), face: [d.tall || 1, ...(T.EXP[mood[k]] || d.face)], iris: hex(c[7]), time, outline: .0034, shadow: true, m: M.trs(x, 0, z, a, 1.10, o.pitch || 0), ...o }; };
function stepField(dt) {
  let dx = 0, dz = 0; if (drag && !modal.className) { dx = drag.cx-drag.x; dz = drag.cy-drag.y; const l = Math.hypot(dx, dz), m = Math.min(1, l/55); const i = $('#stick i'); if (i && l) i.style.transform = `translate(${dx/l*m*34}px,${dz/l*m*34}px)`; if (l < 8) dx = dz = 0; else { dx = dx/l*m; dz = dz/l*m; } }
  const sp = Math.hypot(dx, dz); F.w += (sp-F.w)*Math.min(1, dt*10); if (sp > .05) { let d = Math.atan2(dx, dz)-F.a; d = Math.atan2(Math.sin(d), Math.cos(d)); F.a += d*Math.min(1, dt*9); F.x += dx*dt*3.4; F.z += dz*dt*3.4; }
  for (const q of F.sc.solid) { const X = F.x-q[0], Z = F.z-q[1], l = Math.hypot(X, Z), r = q[2]+.24; if (l < r && l) { F.x = q[0]+X/l*r; F.z = q[1]+Z/l*r; } } if (F.s.sea && F.z < -6.6) F.z = -6.6; const r = Math.hypot(F.x, F.z); if (r > F.rad) { F.x *= F.rad/r; F.z *= F.rad/r; }
  for (const q of F.ex) if (!app.move && Math.hypot(q.x-F.x, q.z-F.z) < 1.25) { if (shut(q.to)) { const [u, v] = WAY[q.d]; F.x -= u*.25; F.z -= v*.25; const h = $('#ht'); if (h) h.textContent = SC.OPENS[q.to] ? '🚧 この先は、物語が進むと通れる' : `🚧 この先は、${D.SITES[q.to-1].n}の主を倒すと通れる`; } else { travel(q.to); return; } }
  if (F.ping[3] > 0) { F.ping[2] += dt*7; F.ping[3] = Math.max(0, .8*(1-F.ping[2]/(5.5+(S.up.lens || 0)*3))); for (const q of F.spots) if (Math.abs(Math.hypot(q.x-F.ping[0], q.z-F.ping[1])-F.ping[2]) < .25 && q.on <= 14) { if (q.on <= 0) { sound.found(); const h = $('#ht'); if (h) h.textContent = q.ph ? 'ふしぎな反応がある…!' : '岩の反応だ! 近づいて掘ろう'; } q.on = 20; } }
  let near = null; for (const q of F.spots) { q.on = Math.max(0, q.on-dt); if (q.on > 0 && Math.hypot(q.x-F.x, q.z-F.z) < 1.1) near = q; } const goalQ = target(); let nd = 9; for (const q of F.npc) { const d = Math.hypot(q.x-F.x, q.z-F.z); if (q.exit || q.hid || q.dino || d >= (q.r || (q.boss ? 2.3 : q === goalQ ? 1.85 : 1.35))) continue; const k = q === goalQ ? -1 : d; if (!near || q.label && k < nd) { near = q; nd = k; } } if (!near && F.town && !noPet() && F.w < .05 && Math.hypot(F.pet.x-F.x, F.pet.z-F.z) < 2 && !trial()) near = F.pat ||= { btn: '🤚 相棒をなでる', fn: pat }; pet(F.pet, F, 1.15, dt); F.dig = Math.max(0, (F.dig || 0)-dt); if (F.town) { at.x = F.x; at.z = F.z; at.a = F.a; }
  if (near !== F.near) { F.near = near; const b = $('#act'); if (b) { b.className = 'main act'+(near ? '' : ' hide'); if (near) b.textContent = near.btn ? near.btn : near.foes ? (near.boss ? '⚔ 主にいどむ' : '⚔ '+near.name) : '⛏ 掘る'; } }
}
const swing = () => Math.pow(Math.abs(Math.sin(F.dig*Math.PI/.25)), 1.4); // 3回ふりおろす
function tags(cam) { // 人や店の名札を頭の上に出す
  const l = $('#labs'); if (!l || l.children.length !== F.npc.length) return; const W = innerWidth, H = innerHeight, vp = M.mul(M.persp(cam.fov, W/H, .05, 90), M.look(cam.eye, cam.at));
  const gb = $('#goal'), top = gb ? gb.getBoundingClientRect().bottom+34 : 0; F.npc.forEach((q, i) => { const e = l.children[i], y = q.boss ? 1.5 : q.per ? .98 : q.spot ? 1.0 : 1.75, w = vp[3]*q.x+vp[7]*y+vp[11]*q.z+vp[15], x = (vp[0]*q.x+vp[4]*y+vp[8]*q.z+vp[12])/w, v = (vp[1]*q.x+vp[5]*y+vp[9]*q.z+vp[13])/w, on = w > .5 && Math.abs(x) < 1.1 && Math.abs(v) < .86 && Math.hypot(q.x-F.x, q.z-F.z) < 12; e.style.display = on ? '' : 'none'; if (on) e.style.transform = `translate(-50%,-100%) translate(${(x+1)/2*W}px,${Math.max(top, (1-v)/2*H)}px)`; });
}
function pointer() { // 主人公のまわりに、目的の方向を矢印で出す
  const e = $('#arw'); if (!e) return; const q = !app.ev && !modal.className && target(), d = q ? Math.hypot(q.x-F.x, q.z-F.z) : 0; e.style.display = q && d > 2.6 ? '' : 'none'; if (q) e.style.transform = `rotate(${Math.atan2((q.z-F.z)*.8, q.x-F.x)}rad)`;
}
const CP = {}; let seaP, musP, boneP, labP, labNP, inkP, lifeP; const SET = { x: 0, k: 0 };
function drawStage(q, env, dt) { // 研究所の中
  labP ||= (() => { const p = palette(Array(10).fill('#fff')); [['#f3ead2', 6], ['#c8584a', 7], ['#5fa3a0', 8], ['#a9dbe6', 9], ['#d9a441', 13], ['#7a553c', 11], ['#a9bdb6', 14], ['#5b6f78', 15]].forEach(([c, i]) => p.set(hex(c), i*3)); for (let k = 0; k < 9; k += 3) p.set(hex('#9a7a5c'), k); return p; })(); labNP ||= labP.map((v, i) => v*[.42, .48, .72][i%3]); inkP ||= (() => { const p = palette(Array(10).fill('#2b2733')); p.set(hex('#26232d'), 18); p.set(hex('#4b4660'), 21); return p; })();
  if (q.set === 'museum' && !musP) { musP = labP.slice(); [['#efe6d2', 14], ['#8a6a4a', 11], ['#cfe6ee', 9]].forEach(([c, i]) => musP.set(hex(c), i*3)); boneP = palette(Array(10).fill('#efe2c2')); } const cave = q.set === 'ice' || q.set === 'mine'; if (cave) CP[q.set] ||= (() => { const p = labP.slice(), ice = q.set === 'ice'; for (let k = 0; k < 9; k += 3) p.set(hex(ice ? '#8db8cf' : '#5a3a32'), k); (ice ? [['#6fa3c4', 14], ['#d6f3ff', 9], ['#5f8fb0', 11], ['#2f5f80', 15]] : [['#6b4238', 14], ['#ff8a3c', 9], ['#54332c', 11], ['#3a221f', 15], ['#2f2a36', 6]]).forEach(([c, i]) => p.set(hex(c), i*3)); return p; })(); const P = cave ? CP[q.set] : q.night ? labNP : q.set === 'museum' ? musP : labP, its = [{ mesh: floor, pal: P, ground: 1, m: M.trs(0, 0, 0, 0, 1) }, { mesh: cave ? caveset() : labset(), pal: P, shadow: true, outline: .006, m: M.trs(0, 0, 0, 0, 1) }], h = q.hop ? X.hop(time-q.hop) : 0, sp = q.who.find(w => w[0] === app.spk);
  for (const [k, x, z, a] of q.who) if (k !== 'me' || app.spk !== 'mimi') its.push(human(k, x, z, a)); /* ミミが話す間は、手前の主人公をよける */ for (const [n, x, z, a, k] of q.pets || []) its.push(item(D.byName(n).id, x, 0, z, a, k)); if (q.set === 'museum') its.push(item(D.byName('ティラノ').id, -.02, .46, -1.12, .9, .40, { pal: boneP, mark: 0 })); const jit = h ? Math.sin(time*70)*.012 : 0; if (q.set === 'mine') its.push({ mesh: ribs(), pal: P, outline: .006, shadow: true, m: M.trs(0, 0, 0, 0, 1) }); if (q.prop === 'rec') its.push({ mesh: recorder(), pal: labP, outline: .004, shadow: true, m: M.trs(-.06, .45, -1.0, .15, 1.45) }); if (q.life) { its.push({ mesh: lifebox(), pal: labP, outline: .004, shadow: true, m: M.trs(-.13, .45, -1.0, 0, 1.2) }); [[-.11, 1.05, 1.5], [.11, 2.3, .95]].forEach(([x, f, k]) => { const t = time*f%1, v = Math.exp(-t*7)+.7*Math.exp(-Math.abs(t-.28)*9); its.push({ mesh: stone(), pal: lifeP ||= (() => { const p = palette(Array(10).fill('#ffd76a')); p.set(hex('#ffcf4a'), 18); p.set(hex('#ffe89a'), 21); return p; })(), outline: .004, m: M.trs(-.13+x, .66, -.98, 0, k*(1+.28*v)) }); }); } if (q.stone) its.push({ mesh: stone(), pal: inkP, outline: .004, shadow: true, m: M.trs(-.10+jit, .46+h*.12, -1.02, .4, 1.5) }); if (q.paper) its.push({ mesh: paperM ||= sheet(), pal: P, outline: .003, m: M.trs(-.10, .462, -1.0, .3, 1.4) });
  if (q.dino) { q.a = (q.a ?? .35)+((q.turn ? -2.45 : .35)-(q.a ?? .35))*Math.min(1, dt*4); const n = q.nod ? Math.max(0, 1-(time-q.nod)) : 0; its.push(item(q.dino, .06, h*.9, .20, q.a+Math.sin(n*9)*.22*n, .92/Math.max(1, D.get(q.dino).scale))); }
  SET.k += ((sp && !calm.matches ? 1 : 0)-SET.k)*Math.min(1, dt*5); if (sp) SET.x += (sp[1]-SET.x)*Math.min(1, dt*6); const w = Math.max(1, .5/(innerWidth/innerHeight)), k = SET.k; env.range = [6, 16]; R.draw(its, { eye: [SET.x*.5*k, 1.45-.2*k, (4.1-.9*k)*w], at: [SET.x*.55*k, .36+.08*k, -.25], fov: .62 }, env);
}
let paperM;
function draw(dt) {
  const env = { fog: hex(bgs(app.bg || 0).fog), range: [11.5, 23] }, its = [];
  if (app.mode === 'battle' && B) { const q = B.scene(dt); its.push({ mesh: floor, pal: F ? F.gp : fp, ground: 1, m: M.trs(0, 0, 0, 0, 1) }, ...q.items); if (B?.o.per) its.push(human(B.o.per, .9, -2.75, -.35)); its.push(human('me', -.98, .75, Math.PI-.5)); if (F) its.push({ mesh: F.sc.mesh, pal: F.pal, m: M.trs(0, 0, -19, 0, .75) }); env.range = [8, 24]; return R.draw(its, q.cam, env); }
  if (app.mode === 'field' && F) {
    if (!modal.className && !app.ev) stepField(dt); else if (F.dig) F.dig = Math.max(0, F.dig-dt); const cq = cuWho(); if (!cq) cu.on = false; cu.k = calm.matches ? +cu.on : Math.max(0, Math.min(1, cu.k+(cu.on ? dt : -dt)/.55)); const ck = cq ? cu.k*cu.k*(3-2*cu.k) : 0, cs = Math.min(1, dt*9); if (cq) { cu.x += (cq.x-cu.x)*cs; cu.z += (cq.z-cu.z)*cs; cu.far += ((cu.per === '@' ? cq.far : cu.per === 'mimi' ? 0 : 1)-cu.far)*cs; cu.low += ((cu.per === '@' ? 1 : 0)-cu.low)*(cu.k < .05 ? 1 : cs); } const fade = 1-Math.min(1, ck*1.8); ui.classList.toggle('near', ck > .02);
    its.push({ mesh: floor, pal: F.gp, ground: 1, m: M.trs(0, 0, 0, 0, 1) }, { mesh: F.road, pal: F.rp, ground: 1, m: M.trs(0, .012, 0, 0, 1) }, ...F.ex.map(q => ({ mesh: signpost(shut(q.to)), pal: F.pal, shadow: true, outline: .008, m: M.trs(q.x, 0, q.z, WAY[q.d][0] ? Math.PI/2 : 0, 1) })), { mesh: F.sc.mesh, pal: F.pal, shadow: true, outline: .008, m: M.trs(0, 0, 0, 0, 1) }, ...(fade > .02 ? [human('me', F.x, F.z, F.a, { walk: F.w, pitch: F.dig ? swing()*.28 : 0, alpha: fade, shadow: fade > .5 })] : []), ...(F.dig ? [{ mesh: pickaxe(), pal: F.pal, outline: .004, shadow: true, m: M.trs(F.x+Math.sin(F.a)*.20+Math.cos(F.a)*.10, .32, F.z+Math.cos(F.a)*.20-Math.sin(F.a)*.10, F.a, 1.25, -.75+swing()*2.0) }] : []), ...(fade > .02 ? [...(noPet() ? [] : [item(S.team[0], F.pet.x, F.hop ? X.hop(time-F.hop) : 0, F.pet.z, F.pet.a, 1.15, { walk: F.pet.w, v: F.pet.v || 0, ph: F.pet.ph || 0, alpha: fade, shadow: fade > .5 })])] : []));
    if (F.tail) { const q = F.tail; pet(q, q.go ? { x: q.go[0], z: q.go[1] } : app.ev ? q : F, q.go ? .1 : .95, dt); its.push(item(q.id, q.x, 0, q.z, q.a, q.k, { walk: q.w, alpha: fade, shadow: fade > .5 })); } if (F.s.sea) its.push({ mesh: floor, pal: seaP ||= (() => { const p = palette(Array(10).fill('#3fa7c9')); return p; })(), ground: 1, m: M.trs(0, .02+Math.sin(time*.8)*.008, -47.4+Math.sin(time*.5)*.25, 0, 1) }); if (PROP[F.i]) its.push({ mesh: PROP[F.i][0](), pal: F.pp ||= (() => { const p = F.pal.slice(); [['#f7ead8', 6], ['#f0b7a8', 7], ['#fff3e4', 8], ['#a9dbe6', 9], ['#8a5f42', 11], ['#a98f78', 14], ['#5f4030', 15]].forEach(([c, k]) => p.set(hex(c), k*3)); return p; })(), shadow: true, outline: .008, m: M.trs(PROP[F.i][1], 0, PROP[F.i][2], 0, 1) }); if (F.i === 8 && time > (F.th ||= time+4)) { F.th = time+6+Math.random()*9; sound.noise(1.1, 150, .35); }
    for (const q of F.spots) if (q.on > 0) { its.push({ mesh: F.mk, pal: q.ph ? markP : F.pal, outline: .008, m: M.trs(q.x, .04+Math.sin(time*3)*.04, q.z, time*1.6, .9) }); }
    for (const q of F.npc) { const l = Math.hypot(q.x-F.x, q.z-F.z), k = q.boss ? D.get(q.foes.at(-1).id).scale*1.15 : 1.1; if (q.a !== undefined) { let d = (cu.on && q === cq ? .16 : l < 3.2 ? Math.atan2(F.x-q.x, F.z-q.z) : q.a0 ?? q.a)-q.a; d = Math.atan2(Math.sin(d), Math.cos(d)); q.a += d*Math.min(1, dt*4); } if (q.go) { const X0 = q.go[0]-q.x, Z0 = q.go[1]-q.z, d = Math.hypot(X0, Z0); if (d > .08) { const v = Math.min(d, 5.2*dt); q.x += X0/d*v; q.z += Z0/d*v; q.a = Math.atan2(X0, Z0); q.w = 1; } else { q.w = 0; q.go = null; if (q.gone) q.hid = 1; } } if (q.exit || q.hid || l > 18) continue; if (q.per) its.push(human(q.per, q.x, q.z, q.a, { walk: q.w || 0 })); if (q.dino) its.push(item(q.dino, q.x, 0, q.z, q.a, q.k)); if (q.foes) its.push(item(q.boss ? q.foes.at(-1).id : q.foes[0].id, q.x+(q.boss ? 0 : .85), 0, q.z-(q.boss ? 0 : .35), q.a, k)); if (q.mark && !cu.on) its.push({ mesh: F.mk, pal: F.glow ? markP : F.pal, outline: .008, m: M.trs(q.x, .04+Math.sin(time*3)*.04, q.z, time*1.6, F.glow ? 1.25 : 1) }); }
    env.ping = F.ping; const cam = { eye: [F.x, 4.45, F.z+5.6], at: [F.x, .4, F.z-.8], fov: .82 }; if (ck) { cam.eye = mix(cam.eye, [cu.x+.12, .84+.12*cu.far+.25*cu.low, cu.z+1.62+.75*cu.far+.7*cu.low], ck); cam.at = mix(cam.at, [cu.x, .60-.04*cu.far-.62*cu.low, cu.z], ck); cam.fov += (.62-cam.fov)*ck; } R.draw(its, cam, env); pointer(); return tags(cam);
  }
  if (app.mode === 'stage') return V?.stage ? drawStage(V.stage, env, dt) : R.draw([], { eye: [0, 1, 3], at: [0, 0, 0] }, env);
  if (V?.portrait) { its.push({ mesh: floor, pal: F ? F.gp : fp, ground: 1, m: M.trs(0, 0, 0, 0, 1) }, human('me', 0, 0, Math.sin(time*.7)*.55)); return R.draw(its, { eye: [0, .68, 2.2], at: [0, .16, 0], fov: .78 }, env); }
  if (!V || app.mode === 'clean') return R.draw([], { eye: [0, 1, 3], at: [0, 0, 0] }, env);
  V.yaw += V.spin*dt; if (V.t !== undefined) V.t += dt; const L = V.list.length, f = V.white ? (V.done ? Math.max(0, 1-V.t*1.6) : Math.min(1, V.from ? V.t*.8 : 1)) : 0; const one = L === 1, k = one ? 1/Math.max(1, D.get(V.list[0]).scale*.8) : .9;
  its.push({ mesh: floor, pal: fp, ground: 1, m: M.trs(0, 0, 0, 0, 1) }); V.list.forEach((id, i) => { const q = i-(L-1)/2; its.push(item(id, q*.72+(V.hero && one ? .16 : 0), 0, -Math.abs(q)*.4-(V.hero && one ? .35 : 0), V.yaw+q*-.5, k*Math.min(1.25, D.get(id).scale), { flash: f, act: V.white && V.done && V.t < 1.7 ? { n: 'roar', p: V.t/1.7 } : null })); });
  if (V.hero) its.push(human('me', one ? -.37 : -.52, one ? .5 : .8, .3)); const hi = app.mode === 'title' ? .30 : app.mode === 'reveal' ? .30 : -.28; R.draw(its, { eye: [0, 1.0, one ? 3.6 : 4.3], at: [0, hi, 0], fov: .72 }, env);
}
let markP, bad = 0;
function loop(t) { const dt = Math.min(.05, (t-last)/1000 || 0); last = t; time += dt; try { if (C) C.frame(dt); draw(dt); bad = 0; } catch (e) { console.error(e); if (++bad > 30) return fail(e); } requestAnimationFrame(loop); }
function fail(e) { ui.innerHTML = `<div class="ttl"><h1>エラー</h1><p>${esc(e.message)}</p><button class="main" onclick="location.reload()">読み直す</button></div>`; }
(async () => { try { R = new Renderer(cv); await Promise.all([loadRaws(), loadHero(), loadRigs()]); floor = ground(40); fp = palette(['#d2a878','#d2a878','#d2a878','#fff','#fff','#fff','#fff','#fff','#fff','#fff']); markP = palette(['#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#d38bff']);  title(); requestAnimationFrame(loop); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { console.error(e); fail(e); } })();
if (location.hostname === 'localhost') window.__g = { get S() { return S; }, set S(v) { S = v; }, get F() { return F; }, get C() { return C; }, get B() { return B; }, app, base, field, detail, dex, team, D, act, put, shop, result, travel, quests, festival, T, SC, rematch, jump, target, G, get modal() { return modal.className; } };
