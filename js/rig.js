// 骨のある恐竜: 作者の絵を焼き込んだモデル(models/◯◯2.dat, tex/◯◯2.jpg)を、骨で動かす
// 恐竜を増やすとき: tools/dino で models と tex を作り、ART に1行足す
import { rigGems, palette } from './models.js';
// size 体の大きさ / gem 進化後の結晶 / tone 進化後の色(色相,あざやかさ,明るさ)
// gait 足の数 / J 口を閉じた絵のとき、あごの開く角度 / K 口を開けた絵のとき、閉じる角度 / lie 倒れた時に下がる高さ / sp 固有技
const ART = { spino: { file: 'spino2', gait: 2, K: .315, lie: .155, sp: 'slash', name: 'スピノ', gem: [['root', .07, .355, -.08, .11], ['root', .06, .345, -.17, .09], ['chest', .075, .36, .05, .12], ['chest', .09, .315, .11, .08]], horn: 1 },
  tricera: { file: 'tri5', gait: 4, J: .34, lie: .06, sp: 'toss', name: 'トリケラ', tone: [5.55, 1.05, .92], gem: [['chest', .09, .39, .02, .13], ['root', .10, .39, -.10, .14], ['root', .07, .36, -.20, .10]] },
  stego: { file: 'ste5', gait: 4, J: .30, lie: .10, sp: 'tail', size: 1.1, name: 'ステゴ', tone: [5.45, 1.1, .95], gem: [['chest', .125, .24, .12, .10], ['root', .13, .26, .01, .12], ['root', .10, .24, -.11, .09]] },
  carno: { file: 'car5', gait: 2, J: .42, lie: .15, sp: 'ram', size: 1.2, name: 'カルノ', dn: 'カルノタウルス' },
  veloci: { file: 'vel5', gait: 2, K: .20, lie: .17, sp: 'kick', size: 1.1, name: 'ヴェロキ', tone: [.45, .9, 1.1], dn: 'ヴェロキラプトル', gem: [['chest', .040, .235, .17, .08], ['root', .038, .24, .08, .09], ['root', .03, .225, -.01, .07]] },
  ankylo: { file: 'ank5', gait: 4, J: .34, lie: .02, sp: 'tail', tw: 1.15, size: 1.16, name: 'アンキロ', tone: [5.93, 1.2, .85], gem: [['chest', .085, .255, .21, .09], ['chest', .09, .27, .11, .11], ['root', .08, .25, .01, .09]] } }, rigs = {}, pals = {};
export const DINO_ART = ART;
const key = sp => sp.art || sp.raw || (sp.plan === 'spino' ? 'spino' : '');
export const artOf = sp => sp && key(sp) in ART ? key(sp) : null;
export async function loadRigs() {
  await Promise.all(Object.entries(ART).map(async ([k, o]) => {
    const [a, j, img] = await Promise.all([fetch(`models/${o.file}.dat`).then(r => { if (!r.ok) throw new Error('恐竜のモデルを読み込めませんでした'); return r.arrayBuffer(); }), fetch(`models/${o.file}.json`).then(r => r.json()), new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error('恐竜の絵を読み込めませんでした')); i.src = `tex/${o.file}.jpg`; })]);
    const [n, m] = new Uint32Array(a, 0, 2), ID = {}; j.bones.forEach((b, i) => ID[b[0]] = i); rigs[k] = { ...o, vb: new Uint8Array(a, 8, n*24), ib: new Uint16Array(a.slice(8+n*24)), n: m, bones: j.bones, ID, fo: j.fo, art: j.art, tex: { img } };
  }));
}
// 3x4の行列(列ごと): 回転9つ+位置3つ
const mul = (a, b) => { const o = new Array(12); for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o[c*3+r] = a[r]*b[c*3]+a[3+r]*b[c*3+1]+a[6+r]*b[c*3+2]+(c === 3 ? a[9+r] : 0); return o; };
const rot = (x, y, z, p) => { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return [e*c+f*b*d, f*a, -e*d+f*b*c, -f*c+e*b*d, e*a, f*d+e*b*c, a*d, -b, a*c, ...p]; }; // 横ゆれ(z)→上下(x)→左右(y)
const at = (m, p) => [0, 1, 2].map(r => m[r]*p[0]+m[3+r]*p[1]+m[6+r]*p[2]+m[9+r]);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = cl((x-a)/(b-a)); return t*t*(3-2*t); }, S = Math.sin, PI2 = Math.PI*2;
const hump = (a, b, c, d, x) => sm(a, b, x)*(1-sm(c, d, x)); // a→bで立ち上がり、c→dで戻る
export const stepRate = v => v < .05 ? 0 : .85+.62*Math.pow(v, .62); // 速さ(体の長さ/秒)→1秒あたりの歩数。歩幅は速さ÷歩数で決めるので、足がすべらない
// 動き。o: {t 時間, v 速さ, ph 歩みの位相, act {n 種類, p 0〜1}}
export const ACTS = { bite: '噛みつき', charge: '突進', slash: '固有わざ', roar: '咆哮', hurt: '被ダメージ', ko: '戦闘不能', win: '勝利' }, DUR = { bite: .95, charge: 1.1, slash: 1.35, roar: 1.6, hurt: .55, ko: 1.5, win: 2.2 };
// 恐竜ごとの固有技(と、四足の攻撃)。自分で動きを決めたら true
function special(R, n, p, t, c) {
  const { add, root, foot, sc } = c, tail = f => { for (let i = 1; i < 6; i++) add('t'+i, ...f(i)); }; let jaw = c.jaw; special.free = 0; const done = () => { special.jaw = jaw; return true; };
  if (n === 'slash' && R.sp === 'toss') { // トリケラ: 頭を低くして、角で突き上げる
    const w = hump(0, .30, .42, .52, p), g = hump(.44, .54, .72, 1, p); root[2] += -.05*w+.10*g; root[1] += -.03*w+.012*g; add('root', .07*w-.13*g); add('neck', .10*w-.20*g); add('head', .15*w-.42*g, 0, .10*S(p*30)*g); jaw -= .9*g; tail(i => [-.03*w-.05*g, .10*S(p*10-i*.5)*(w+g)]); return done(); }
  if (n === 'slash' && R.sp === 'tail') { // 体をひねって、しっぽで打つ(ステゴ・アンキロ)
    const w = hump(0, .30, .40, .56, p), g = hump(.42, .58, .72, 1, p), q = R.tw || 1; add('root', 0, (.42*w-.62*g)*q, .05*w-.07*g); root[0] += .02*w-.03*g; root[2] += -.02*w+.03*g; add('chest', 0, -.20*w+.26*g); add('neck', 0, -.16*w+.30*g); add('head', .05*w, -.10*w+.24*g); tail(i => [i < 3 ? .04*(w+g) : -.02*(w+g), (.20*w-.36*g)*(.6+.14*i)]); jaw -= .7*g; return done(); }
  if (n === 'slash' && R.sp === 'kick') { // ヴェロキ: 跳びかかって、左右の鎌爪で連続攻撃
    const w = hump(0, .14, .18, .28, p), j = hump(.20, .36, .62, .80, p), k1 = hump(.30, .38, .42, .52, p), k2 = hump(.46, .54, .58, .72, p); root[1] += -.045*w+.12*j-.03*hump(.76, .84, .86, .98, p); root[2] += -.05*w+.14*hump(.20, .45, .70, 1, p); add('root', .10*w-.34*j); add('chest', -.10*j); add('neck', .20*j); add('head', .12*j); foot.L[1] += .12*j+.12*k1; foot.L[2] += .02*j+.20*k1; foot.R[1] += .12*j+.12*k2; foot.R[2] += .02*j+.20*k2; foot.L[3] = -.5*k1; foot.R[3] = -.5*k2; for (const s of 'LR') { const e = s === 'L' ? 1 : -1, f = S(p*42)*.25*j; add('arm'+s, -.25*j, 0, e*(.75*j+f)); add('fore'+s, 0, 0, e*(.30*j+f*.6)); } jaw = jaw*(1-j)-.25*j; tail(i => [.05*w+.05*j, .10*S(p*14-i*.5)*j]); return done(); }
  if (n === 'slash' && R.sp === 'ram') { // カルノ: 低くかまえて、二本角で連続の頭突き
    const w = hump(0, .20, .26, .36, p), g1 = hump(.28, .38, .42, .54, p), g2 = hump(.50, .62, .70, 1, p), g = g1+g2; root[2] += -.07*w+.09*g1+.13*g2; root[1] += -.05*w-.02*g; add('root', .10*w+.12*g); add('neck', .26*w+.10*g1-.24*g2); add('head', .40*w+.36*g1-.34*g2, .12*g1); jaw = 1-.7*g2; for (const s of 'LR') add('arm'+s, -.4*g); tail(i => [.05*w-.09*g, .08*S(p*12-i*.5)]); return done(); }
  if (R.gait !== 4) return false;
  if (n === 'bite') { const w = hump(0, .22, .28, .42, p), g = hump(.28, .42, .58, .95, p); root[2] += -.05*w+.08*g; root[1] -= .015*w; add('root', -.04*w+.05*g); add('neck', -.16*w+.10*g); add('head', -.10*w+.04*g, 0, .12*hump(.42, .50, .66, .9, p)); jaw = 1-1.1*Math.max(w, g*(1-hump(.42, .48, .7, .95, p))); tail(i => [.05*w-.06*g, .05*S(p*9-i*.5)]); return done(); }
  if (n === 'charge') { const w = hump(0, .24, .30, .42, p), g = hump(.32, .46, .74, 1, p); root[2] += -.07*w+.09*g; root[1] += -.028*w; add('root', .04*w+.03*g); add('neck', .07*w+.05*g); add('head', .12*w+.09*g); tail(i => [-.04*w+.05*g, 0]); foot.l[2] += .05*g; foot.l[1] += .03*hump(.34, .42, .46, .55, p); foot.r[1] += .02*S(cl(p/.28)*Math.PI*2)*(p < .28 ? 1 : 0); return done(); }
  if (n === 'win') { const e = hump(0, .08, .92, 1, p), u = p*3%1, on = p < .67 ? Math.max(0, S(u*Math.PI)) : 0; add('root', -.17*on*e); root[1] += .030*on; foot.l[1] += .11*on; foot.r[1] += .11*on; foot.l[2] += .03*on; foot.r[2] += .03*on; add('neck', -.12*e); add('head', -.10*e); jaw = 1-.9*e; tail(i => [0, .13*S(t*8-i*.6)*e]); return done(); }
  if (n === 'ko') { const w = sm(.05, .30, p), g = sm(.28, .72, p), b = p > .72 ? S((p-.72)/.28*Math.PI)*.010 : 0; root[1] += -.04*w*(1-g)-R.lie*g+b; root[0] -= .10*g; add('root', .04*w, 0, 1.40*g*g); add('neck', .10*w, 0, .10*g); add('head', .10*w, 0, .10*g); jaw = 1-.5*g; for (const s of 'LR') { const e = s === 'L' ? 1 : -1; add('thigh'+s, .25*e*g); add('shin'+s, .2*g); add('arm'+s, -.2*e*g); add('fore'+s, -.2*g); } for (let i = 1; i < 6; i++) { c.a[c.I['t'+i]][1] *= 1-g; add('t'+i, .05*g); } special.free = g; return done(); }
  return false;
}
export function pose(k, { t = 0, v = 0, ph = 0, act = null, raw = 0 }) {
  const R = rigs[k], B = R.bones, I = R.ID, quad = R.gait === 4, Z = raw ? 1 : R.size || 1, a = B.map(() => [0, 0, 0]), add = (n, x = 0, y = 0, z = 0) => { const q = a[I[n]]; q[0] += x; q[1] += y; q[2] += z; }, root = [0, 0, 0], foot = { L: [0, 0, 0], R: [0, 0, 0], l: [0, 0, 0], r: [0, 0, 0] }; let free = 0, jaw = 0; // jaw: 0=絵のとおり開く 1=閉じる
  const br = S(t*1.9-.3*S(t*1.9)), mv = sm(.02, .5, v), run = sm(1.1, 2.6, v), still = 1-mv;
  // 待機: 呼吸、首の小さな動き、しっぽ、重心の移動
  root[1] += .0035*br*still-.004*still; root[0] += .008*S(t*.62)*still; add('chest', -.018*br); add('neck', .014*br+.022*S(t*.83)*still, .07*S(t*.47)*still); add('head', .022*S(t*.83-.6)*still, .06*S(t*.47-.5)*still); jaw = R.J ? .99-.03*br : .50+.16*S(t*1.9-1)-.1*run;
  for (let i = 1; i < 6; i++) add('t'+i, .012*S(t*1.05-i*.5), (.050+.012*i)*S(t*1.15-i*.62)*(1-.45*mv));
  for (const s of 'LR') { const e = s === 'L' ? 1 : -1; add('arm'+s, .05*br, 0, e*.015*br); add('fore'+s, .04*S(t*1.9-.8)); }
  // 歩く・走る: 足先が地面にある間は、進む速さと同じだけ後ろへ動かす
  if (mv > 0) {
    const f = stepRate(v), L = v/f/Z, A = Math.min(quad ? .10+.02*run : .125, .30*L), duty = cl(2*A/L, .12, .62), lift = (.045+.050*run)*(quad ? .72 : 1);
    for (const s of quad ? 'LRlr' : 'LR') { const u = ((ph+(s === 'L' ? 0 : s === 'R' ? .5 : s === 'l' ? .25+.25*run : .75+.25*run))%1+1)%1; let z, y = 0, p = 0; if (u < duty) z = A-2*A*u/duty; else { const w = (u-duty)/(1-duty), e = w*w*(3-2*w); z = -A+2*A*e; y = lift*Math.pow(S(Math.PI*w), .8); p = .75*S(Math.PI*cl(w*1.7))*(1-w)-.30*S(Math.PI*cl(w*1.6-.6)); } foot[s] = [0, y*mv, z*mv, p*mv]; if (quad) continue; const e = s === 'L' ? 1 : -1, w = S(PI2*(ph+(s === 'L' ? .5 : 0))); add('arm'+s, w*(.12+.16*run)*mv-.22*run); add('fore'+s, w*.10*mv-.30*run); }
    const c2 = Math.cos(PI2*2*ph), s1 = S(PI2*ph); root[1] += (-.012-.014*run+(.008+.014*run)*c2)*mv; root[0] += .013*s1*mv*(1-.4*run); add('root', quad ? .035*run*Math.cos(PI2*2*ph+.6)*mv : (.05+.10*run)*mv, .06*s1*mv*(quad ? .4 : 1), -.045*s1*mv*(quad ? .5 : 1)); add('chest', .02*c2*mv, -.09*s1*mv, .03*s1*mv); add('neck', -(quad ? 0 : .04+.10*run)*mv-.03*c2*mv, .03*s1*mv); if (!quad) add('head', -(.02+.02*run)*mv);
    for (let i = 1; i < 6; i++) add('t'+i, (-.045*run-.012*c2)*mv, (.055+.02*i)*S(PI2*ph-i*.55-.4)*mv); }
  if (act) { const p = cl(act.p), n = act.n;
    if (special(R, n, p, t, { add, root, foot, a, I, set: x => jaw = x, jaw, sc: B[I.root][2][1] })) { jaw = special.jaw; free = special.free; }
    else if (n === 'bite') { const w = hump(0, .2, .26, .40, p), g = hump(.26, .42, .58, .95, p), sn = hump(.40, .47, .66, .92, p); root[2] += -.055*w+.075*g; root[1] += -.028*w-.012*g; add('root', -.10*w+.10*g); add('chest', -.10*w+.05*g); add('neck', -.30*w+.10*g); add('head', .16*w-.10*g, 0, .10*sn); jaw = jaw*(1-Math.max(w, g))-.22*Math.max(w, g*(1-sn)); jaw += (1.02-jaw)*sn; for (const s of 'LR') { add('arm'+s, .25*w-.45*g); add('fore'+s, -.25*g); } for (let i = 1; i < 6; i++) add('t'+i, .10*w-.10*g); }
    else if (n === 'charge') { const w = hump(0, .22, .28, .42, p), g = hump(.30, .45, .72, 1, p); root[2] += -.06*w+.05*g; root[1] += -.045*w; add('root', -.06*w+.15*g); add('neck', .10*w-.04*g); add('head', .18*w+.06*g); jaw = jaw*(1-g)+.95*g; for (let i = 1; i < 6; i++) add('t'+i, .08*w-.12*g); for (const s of 'LR') { add('arm'+s, -.5*g); add('fore'+s, -.4*g); } }
    else if (n === 'slash') { const w = hump(0, .30, .42, .56, p), g = hump(.44, .56, .70, 1, p); root[1] += .012*w-.03*g; root[2] += -.05*w+.07*g; add('root', -.42*w+.14*g); add('chest', -.16*w+.06*g); add('neck', .16*w+.02*g); add('head', .20*w-.08*g); jaw = jaw*(1-w)-.25*w; for (const s of 'LR') { const e = s === 'L' ? 1 : -1; add('arm'+s, -1.05*w+.75*g, 0, e*.55*w); add('fore'+s, -.55*w+.45*g); } for (let i = 1; i < 6; i++) add('t'+i, .14*w-.07*g, .16*S(p*9-i*.5)*w); }
    else if (n === 'roar') { const w = hump(0, .22, .78, 1, p), q = S(t*46)*.012*hump(.2, .3, .7, .82, p); root[1] -= .014*w; add('root', -.10*w); add('chest', -.14*w+q); add('neck', -.16*w, q*2); add('head', -.06*w+q); jaw = jaw*(1-w)-.30*w; for (const s of 'LR') { const e = s === 'L' ? 1 : -1; add('arm'+s, -.30*w, 0, e*.34*w); add('fore'+s, -.35*w); } for (let i = 1; i < 6; i++) add('t'+i, .05*w, .07*S(t*9-i*.6)*w); }
    else if (n === 'hurt') { const w = Math.exp(-p*3.2)*sm(0, .10, p); root[2] -= .075*w; root[1] -= .020*w; add('root', -.20*w, .10*w, .07*w); add('chest', -.10*w, .16*w); add('neck', -.18*w, .30*w); add('head', .12*w, .16*w, .14*w); jaw -= .4*w; for (const s of 'LR') add('arm'+s, -.35*w); for (let i = 1; i < 6; i++) add('t'+i, .06*w, -.14*w); }
    else if (n === 'ko') { const w = sm(.05, .30, p), g = sm(.28, .72, p), b = p > .72 ? S((p-.72)/.28*Math.PI)*.012 : 0; root[1] += -.045*w*(1-g)-R.lie*g+b; root[0] -= .13*g; add('root', .06*w, 0, 1.36*g*g); add('neck', .16*w+.10*g, 0, -.10*g); add('head', .10*w, 0, .06*g); jaw = jaw*(1-g)+.45*g; free = g; add('thighL', -.35*g); add('thighR', -.10*g); add('shinL', .5*g); add('shinR', .3*g); add('footL', .3*g); add('footR', .2*g); for (const s of 'LR') { add('arm'+s, .30*g); add('fore'+s, -.3*g); } for (let i = 1; i < 6; i++) { a[I['t'+i]][1] *= 1-g; add('t'+i, .20*g); } }
    else if (n === 'win') { const e = hump(0, .08, .92, 1, p), u = p*3%1, j = p < .67 ? Math.max(0, S(cl((u-.18)/.64)*Math.PI)) : 0, c = p < .67 ? 1-sm(0, .18, u)+0 : 0; root[1] += .11*j-.022*hump(0, .1, .16, .26, u)*(p < .67 ? 1 : 0); foot.L[1] += .10*j; foot.R[1] += .10*j; add('root', -.10*e); add('chest', -.10*e); add('neck', -.10*e+.10*j); jaw = jaw*(1-e)-.25*e*(p < .9 ? 1 : 0); for (const s of 'LR') { const q = s === 'L' ? 1 : -1; add('arm'+s, (-.65-.25*S(t*15))*e, 0, q*.40*e); add('fore'+s, -.35*e); } for (let i = 1; i < 6; i++) add('t'+i, .04*e, .13*S(t*8-i*.6)*e); } }
  add('jaw', R.J ? R.J*Math.max(0, 1-jaw) : -R.K*jaw);
  // 骨の位置を順に決める
  const W = [], P = B.map(b => b[2]); B.forEach((b, i) => { const r = b[1] < 0 ? P[i].map((x, e) => x+root[e]) : P[i].map((x, e) => x-P[b[1]][e]), m = rot(...a[i], r); W[i] = b[1] < 0 ? m : mul(W[b[1]], m); });
  if (free < 1) for (const s of quad ? 'LRlr' : 'LR') { // 足先の位置から、ももとすねの角度を逆算する
    const fr = s > 'Z', q0 = s.toUpperCase(), bend = fr ? -1 : 1, h = I[(fr ? 'arm' : 'thigh')+q0], n = I[(fr ? 'fore' : 'shin')+q0], f = I[(fr ? 'hand' : 'foot')+q0], H = [9, 10, 11].map(e => W[h][e]), F = foot[s], T = [P[f][0], P[f][1]+F[1], P[f][2]+F[2]]; const l1 = Math.hypot(P[n][1]-P[h][1], P[n][2]-P[h][2]), l2 = Math.hypot(P[f][1]-P[n][1], P[f][2]-P[n][2]); let dy = T[1]-H[1], dz = T[2]-H[2], d = Math.hypot(dy, dz); const D = cl(d, Math.abs(l1-l2)+.01, (l1+l2)*.999); const base = Math.atan2(dz, -dy), c1 = Math.acos(cl((l1*l1+D*D-l2*l2)/(2*l1*D), -1, 1)), q1 = base+bend*c1, c2 = Math.acos(cl((l1*l1+l2*l2-D*D)/(2*l1*l2), -1, 1)), q2 = q1-bend*(Math.PI-c2); // 真下から前への角度。ひざは前に曲がる
    const r1 = Math.atan2(P[n][2]-P[h][2], -(P[n][1]-P[h][1])), r2 = Math.atan2(P[f][2]-P[n][2], -(P[f][1]-P[n][1])), side = Math.atan2(T[0]-H[0]-(P[f][0]-P[h][0]), D), M1 = rot(-(q1-r1), 0, side, H), K = at(M1, P[n].map((x, e) => x-P[h][e])), M2 = rot(-(q2-r2), 0, side, K), N = at(M2, P[f].map((x, e) => x-P[n][e])), M3 = rot((F[3] || 0)*1, 0, 0, N);
    [[h, M1], [n, M2], [f, M3]].forEach(([i, m]) => { W[i] = free ? W[i].map((x, e) => x*free+m[e]*(1-free)) : m; }); }
  const o = new Float32Array(B.length*12); W.forEach((m, i) => { const p = P[i], q = i*12; for (let r = 0; r < 3; r++) { o[q+r*4] = m[r]; o[q+r*4+1] = m[3+r]; o[q+r*4+2] = m[6+r]; o[q+r*4+3] = m[9+r]-(m[r]*p[0]+m[3+r]*p[1]+m[6+r]*p[2]); } }); if (Z !== 1) for (let i = 0; i < o.length; i++) o[i] *= Z; return o; // Z: 体の大きさ
}
export const rigInfo = k => rigs[k];
export const shut = (t, n = 0) => { const k = (t+n*1.7)%4.3; return k > 4.14 || (k > 2.0 && k < 2.10 && Math.floor((t+n*1.7)/4.3)%3 === 1); }; // まばたき
export function artItem(sp, o) { const k = artOf(sp), R = rigs[k], act = o.act || null, blink = shut(o.t || 0, o.seed) || (act?.n === 'ko' && act.p > .35) || (act?.n === 'hurt' && act.p < .5); return { skin: R, bones: pose(k, o), blink, ...(sp.stage && R.gem ? { sub: rigGems(R).map(([bone, mesh]) => ({ mesh, bone: R.ID[bone], pal: pals[sp.id] ||= palette(sp.c), outline: .0035, shadow: true })) } : {}), tone: sp.stage ? R.tone || [.35, 1.12, 1] : [0, 1, 1] }; }
