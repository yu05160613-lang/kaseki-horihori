// 骨のある恐竜: 作者の絵を焼き込んだモデル(models/◯◯2.dat, tex/◯◯2.jpg)を、骨で動かす
// 恐竜を増やすとき: tools/dino で models と tex を作り、ART に1行足す
import { spinoGems, palette } from './models.js';
const ART = { spino: { file: 'spino2', gait: 2, bite: 1 } }, rigs = {}, pals = {};
export const artOf = sp => sp && (sp.raw || (sp.plan === 'spino' ? 'spino' : '')) in ART ? sp.raw || 'spino' : null;
export async function loadRigs() {
  await Promise.all(Object.entries(ART).map(async ([k, o]) => {
    const [a, j, img] = await Promise.all([fetch(`models/${o.file}.dat`).then(r => { if (!r.ok) throw new Error('恐竜のモデルを読み込めませんでした'); return r.arrayBuffer(); }), fetch(`models/${o.file}.json`).then(r => r.json()), new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error('恐竜の絵を読み込めませんでした')); i.src = `tex/${o.file}.jpg`; })]);
    const [n, m] = new Uint32Array(a, 0, 2), ID = {}; j.bones.forEach((b, i) => ID[b[0]] = i); rigs[k] = { ...o, vb: new Uint8Array(a, 8, n*24), ib: new Uint16Array(a.slice(8+n*24)), n: m, bones: j.bones, ID, fo: j.fo, tex: { img } };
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
export const ACTS = { bite: '噛みつき', charge: '突進', slash: '固有: 起き上がって爪', roar: '咆哮', hurt: '被ダメージ', ko: '戦闘不能', win: '勝利' }, DUR = { bite: .95, charge: 1.1, slash: 1.35, roar: 1.6, hurt: .55, ko: 1.5, win: 2.2 };
export function pose(k, { t = 0, v = 0, ph = 0, act = null }) {
  const R = rigs[k], B = R.bones, I = R.ID, a = B.map(() => [0, 0, 0]), add = (n, x = 0, y = 0, z = 0) => { const q = a[I[n]]; q[0] += x; q[1] += y; q[2] += z; }, root = [0, 0, 0], foot = { L: [0, 0, 0], R: [0, 0, 0] }; let free = 0, jaw = 0; // jaw: 0=絵のとおり開く 1=閉じる
  const br = S(t*1.9-.3*S(t*1.9)), mv = sm(.02, .5, v), run = sm(1.1, 2.6, v), still = 1-mv;
  // 待機: 呼吸、首の小さな動き、しっぽ、重心の移動
  root[1] += .0035*br*still-.004*still; root[0] += .008*S(t*.62)*still; add('chest', -.018*br); add('neck', .014*br+.022*S(t*.83)*still, .07*S(t*.47)*still); add('head', .022*S(t*.83-.6)*still, .06*S(t*.47-.5)*still); jaw = .50+.16*S(t*1.9-1)-.1*run;
  for (let i = 1; i < 6; i++) add('t'+i, .012*S(t*1.05-i*.5), (.050+.012*i)*S(t*1.15-i*.62)*(1-.45*mv));
  for (const s of 'LR') { const e = s === 'L' ? 1 : -1; add('arm'+s, .05*br, 0, e*.015*br); add('fore'+s, .04*S(t*1.9-.8)); }
  // 歩く・走る: 足先が地面にある間は、進む速さと同じだけ後ろへ動かす
  if (mv > 0) {
    const f = stepRate(v), L = v/f, A = Math.min(.125, .30*L), duty = cl(2*A/L, .12, .62), lift = .045+.050*run;
    for (const s of 'LR') { const u = ((ph+(s === 'L' ? 0 : .5))%1+1)%1; let z, y = 0, p = 0; if (u < duty) z = A-2*A*u/duty; else { const w = (u-duty)/(1-duty), e = w*w*(3-2*w); z = -A+2*A*e; y = lift*Math.pow(S(Math.PI*w), .8); p = .75*S(Math.PI*cl(w*1.7))*(1-w)-.30*S(Math.PI*cl(w*1.6-.6)); } foot[s] = [0, y*mv, z*mv, p*mv]; const e = s === 'L' ? 1 : -1, w = S(PI2*(ph+(s === 'L' ? .5 : 0))); add('arm'+s, w*(.12+.16*run)*mv-.22*run); add('fore'+s, w*.10*mv-.30*run); }
    const c2 = Math.cos(PI2*2*ph), s1 = S(PI2*ph); root[1] += (-.012-.014*run+(.008+.014*run)*c2)*mv; root[0] += .013*s1*mv*(1-.4*run); add('root', (.05+.10*run)*mv, .06*s1*mv, -.045*s1*mv); add('chest', .02*c2*mv, -.09*s1*mv, .03*s1*mv); add('neck', -(.04+.10*run)*mv-.03*c2*mv, .03*s1*mv); add('head', -(.02+.02*run)*mv);
    for (let i = 1; i < 6; i++) add('t'+i, (-.045*run-.012*c2)*mv, (.055+.02*i)*S(PI2*ph-i*.55-.4)*mv); }
  if (act) { const p = cl(act.p), n = act.n;
    if (n === 'bite') { const w = hump(0, .2, .26, .40, p), g = hump(.26, .42, .58, .95, p), sn = hump(.40, .47, .66, .92, p); root[2] += -.055*w+.075*g; root[1] += -.028*w-.012*g; add('root', -.10*w+.10*g); add('chest', -.10*w+.05*g); add('neck', -.30*w+.10*g); add('head', .16*w-.10*g, 0, .10*sn); jaw = jaw*(1-Math.max(w, g))-.22*Math.max(w, g*(1-sn)); jaw += (1.02-jaw)*sn; for (const s of 'LR') { add('arm'+s, .25*w-.45*g); add('fore'+s, -.25*g); } for (let i = 1; i < 6; i++) add('t'+i, .10*w-.10*g); }
    else if (n === 'charge') { const w = hump(0, .22, .28, .42, p), g = hump(.30, .45, .72, 1, p); root[2] += -.06*w+.05*g; root[1] += -.045*w; add('root', -.06*w+.15*g); add('neck', .10*w-.04*g); add('head', .18*w+.06*g); jaw = jaw*(1-g)+.95*g; for (let i = 1; i < 6; i++) add('t'+i, .08*w-.12*g); for (const s of 'LR') { add('arm'+s, -.5*g); add('fore'+s, -.4*g); } }
    else if (n === 'slash') { const w = hump(0, .30, .42, .56, p), g = hump(.44, .56, .70, 1, p); root[1] += .012*w-.03*g; root[2] += -.05*w+.07*g; add('root', -.42*w+.14*g); add('chest', -.16*w+.06*g); add('neck', .16*w+.02*g); add('head', .20*w-.08*g); jaw = jaw*(1-w)-.25*w; for (const s of 'LR') { const e = s === 'L' ? 1 : -1; add('arm'+s, -1.05*w+.75*g, 0, e*.55*w); add('fore'+s, -.55*w+.45*g); } for (let i = 1; i < 6; i++) add('t'+i, .14*w-.07*g, .16*S(p*9-i*.5)*w); }
    else if (n === 'roar') { const w = hump(0, .22, .78, 1, p), q = S(t*46)*.012*hump(.2, .3, .7, .82, p); root[1] -= .014*w; add('root', -.10*w); add('chest', -.14*w+q); add('neck', -.16*w, q*2); add('head', -.06*w+q); jaw = jaw*(1-w)-.30*w; for (const s of 'LR') { const e = s === 'L' ? 1 : -1; add('arm'+s, -.30*w, 0, e*.34*w); add('fore'+s, -.35*w); } for (let i = 1; i < 6; i++) add('t'+i, .05*w, .07*S(t*9-i*.6)*w); }
    else if (n === 'hurt') { const w = Math.exp(-p*3.2)*sm(0, .10, p); root[2] -= .075*w; root[1] -= .020*w; add('root', -.20*w, .10*w, .07*w); add('chest', -.10*w, .16*w); add('neck', -.18*w, .30*w); add('head', .12*w, .16*w, .14*w); jaw -= .4*w; for (const s of 'LR') add('arm'+s, -.35*w); for (let i = 1; i < 6; i++) add('t'+i, .06*w, -.14*w); }
    else if (n === 'ko') { const w = sm(.05, .30, p), g = sm(.28, .72, p), b = p > .72 ? S((p-.72)/.28*Math.PI)*.012 : 0; root[1] += -.045*w*(1-g)-.155*g+b; root[0] -= .13*g; add('root', .06*w, 0, 1.36*g*g); add('neck', .16*w+.10*g, 0, -.10*g); add('head', .10*w, 0, .06*g); jaw = jaw*(1-g)+.45*g; free = g; add('thighL', -.35*g); add('thighR', -.10*g); add('shinL', .5*g); add('shinR', .3*g); add('footL', .3*g); add('footR', .2*g); for (const s of 'LR') { add('arm'+s, .30*g); add('fore'+s, -.3*g); } for (let i = 1; i < 6; i++) { a[I['t'+i]][1] *= 1-g; add('t'+i, .20*g); } }
    else if (n === 'win') { const e = hump(0, .08, .92, 1, p), u = p*3%1, j = p < .67 ? Math.max(0, S(cl((u-.18)/.64)*Math.PI)) : 0, c = p < .67 ? 1-sm(0, .18, u)+0 : 0; root[1] += .11*j-.022*hump(0, .1, .16, .26, u)*(p < .67 ? 1 : 0); foot.L[1] += .10*j; foot.R[1] += .10*j; add('root', -.10*e); add('chest', -.10*e); add('neck', -.10*e+.10*j); jaw = jaw*(1-e)-.25*e*(p < .9 ? 1 : 0); for (const s of 'LR') { const q = s === 'L' ? 1 : -1; add('arm'+s, (-.65-.25*S(t*15))*e, 0, q*.40*e); add('fore'+s, -.35*e); } for (let i = 1; i < 6; i++) add('t'+i, .04*e, .13*S(t*8-i*.6)*e); } }
  add('jaw', -.315*jaw);
  // 骨の位置を順に決める
  const W = [], P = B.map(b => b[2]); B.forEach((b, i) => { const r = b[1] < 0 ? P[i].map((x, e) => x+root[e]) : P[i].map((x, e) => x-P[b[1]][e]), m = rot(...a[i], r); W[i] = b[1] < 0 ? m : mul(W[b[1]], m); });
  if (free < 1) for (const s of 'LR') { // 足先の位置から、ももとすねの角度を逆算する
    const h = I['thigh'+s], n = I['shin'+s], f = I['foot'+s], H = [9, 10, 11].map(e => W[h][e]), F = foot[s], T = [P[f][0], P[f][1]+F[1], P[f][2]+F[2]]; const l1 = Math.hypot(P[n][1]-P[h][1], P[n][2]-P[h][2]), l2 = Math.hypot(P[f][1]-P[n][1], P[f][2]-P[n][2]); let dy = T[1]-H[1], dz = T[2]-H[2], d = Math.hypot(dy, dz); const D = cl(d, Math.abs(l1-l2)+.01, (l1+l2)*.999); const base = Math.atan2(dz, -dy), c1 = Math.acos(cl((l1*l1+D*D-l2*l2)/(2*l1*D), -1, 1)), q1 = base+c1, c2 = Math.acos(cl((l1*l1+l2*l2-D*D)/(2*l1*l2), -1, 1)), q2 = q1-(Math.PI-c2); // 真下から前への角度。ひざは前に曲がる
    const r1 = Math.atan2(P[n][2]-P[h][2], -(P[n][1]-P[h][1])), r2 = Math.atan2(P[f][2]-P[n][2], -(P[f][1]-P[n][1])), side = Math.atan2(T[0]-H[0]-(P[f][0]-P[h][0]), D), M1 = rot(-(q1-r1), 0, side, H), K = at(M1, P[n].map((x, e) => x-P[h][e])), M2 = rot(-(q2-r2), 0, side, K), N = at(M2, P[f].map((x, e) => x-P[n][e])), M3 = rot((F[3] || 0)*1, 0, 0, N);
    [[h, M1], [n, M2], [f, M3]].forEach(([i, m]) => { W[i] = free ? W[i].map((x, e) => x*free+m[e]*(1-free)) : m; }); }
  const o = new Float32Array(B.length*12); W.forEach((m, i) => { const p = P[i], q = i*12; for (let r = 0; r < 3; r++) { o[q+r*4] = m[r]; o[q+r*4+1] = m[3+r]; o[q+r*4+2] = m[6+r]; o[q+r*4+3] = m[9+r]-(m[r]*p[0]+m[3+r]*p[1]+m[6+r]*p[2]); } }); return o;
}
export const shut = (t, n = 0) => { const k = (t+n*1.7)%4.3; return k > 4.14 || (k > 2.0 && k < 2.10 && Math.floor((t+n*1.7)/4.3)%3 === 1); }; // まばたき
export function artItem(sp, o) { const k = artOf(sp), R = rigs[k], act = o.act || null, blink = shut(o.t || 0, o.seed) || (act?.n === 'ko' && act.p > .35) || (act?.n === 'hurt' && act.p < .5); return { skin: R, bones: pose(k, o), blink, ...(sp.stage ? { sub: spinoGems().map(([bone, mesh]) => ({ mesh, bone: R.ID[bone], pal: pals[sp.id] ||= palette(sp.c), outline: .0035, shadow: true })) } : {}), tone: sp.stage ? [.35, 1.12, 1] : [0, 1, 1] }; }
