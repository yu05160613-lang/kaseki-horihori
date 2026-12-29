// 恐竜の3Dモデル。スピノは作者のGLB、ほかは体型データからその場で組み立てる
import { hex } from './gl.js';
// 部位: 0=体 3=帆・えり 6=歯・爪 7=口の中 8=目 9=甲・板 10=ツノ 11=幹 12=葉 13=結晶 14=岩 15=岩(暗)
class Builder {
  constructor() { this.v = []; }
  tri(a, b, c) { this.v.push(...a, ...b, ...c); }
  grid(P, k) { // P[i][j]=[x,y,z,tone?] なめらかな面にする
    const I = P.length, J = P[0].length, N = P.map(r => r.map(() => [0, 0, 0]));
    const face = (i, j, a, b, c) => { const p = P[a[0]][a[1]], q = P[b[0]][b[1]], r = P[c[0]][c[1]], u = [0,1,2].map(e => q[e]-p[e]), w = [0,1,2].map(e => r[e]-p[e]), n = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]]; for (const s of [a, b, c]) for (let e = 0; e < 3; e++) N[s[0]][s[1]][e] += n[e]; };
    const T = []; for (let i = 0; i < I-1; i++) for (let j = 0; j < J-1; j++) { T.push([[i,j],[i,j+1],[i+1,j]], [[i,j+1],[i+1,j+1],[i+1,j]]); }
    T.forEach(t => face(0, 0, ...t));
    for (let i = 0; i < I; i++) { const a = N[i][0], b = N[i][J-1]; for (let e = 0; e < 3; e++) a[e] = b[e] = a[e]+b[e]; }
    for (const i of [0, I-1]) { const s = [0, 0, 0]; if (Math.hypot(P[i][0][0]-P[i][J>>1][0], P[i][0][1]-P[i][J>>1][1], P[i][0][2]-P[i][J>>1][2]) < 1e-5) { N[i].slice(0, J-1).forEach(n => n.forEach((x, e) => s[e] += x)); N[i].forEach(n => s.forEach((x, e) => n[e] = x)); } }
    const V = P.map((r, i) => r.map((p, j) => { const n = N[i][j], l = Math.hypot(...n) || 1, m = n.map(x => x/l); return [p[0], p[1], p[2], ...m, k, p[3] ?? .5+.5*m[1]]; }));
    T.forEach(t => this.tri(...t.map(s => V[s[0]][s[1]])));
  }
  // 点列 [x,y,z,幅,高さ] にそった管
  tube(pts, k = 0, seg = 14, steps = 5) {
    const Q = [], n = pts.length, cr = (a, b, c, d, t) => .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
    for (let i = 0; i < n-1; i++) for (let s = 0; s < steps; s++) { const p = [pts[Math.max(0, i-1)], pts[i], pts[i+1], pts[Math.min(n-1, i+2)]]; Q.push([0,1,2,3,4].map(e => { const g = q => q[e] ?? q[3]; const val = cr(g(p[0]), g(p[1]), g(p[2]), g(p[3]), s/steps); return e > 2 ? Math.max(.0015, val) : val; })); }
    const L = pts[n-1]; Q.push([L[0], L[1], L[2], L[3], L[4] ?? L[3]]);
    const R = [];
    Q.forEach((q, i) => {
      const a = Q[Math.max(0, i-1)], b = Q[Math.min(Q.length-1, i+1)]; let d = [b[0]-a[0], b[1]-a[1], b[2]-a[2]]; const l = Math.hypot(...d) || 1; d = d.map(x => x/l);
      const ref = Math.abs(d[1]) > .9 ? [0, 0, d[1] > 0 ? -1 : 1] : [0, 1, 0]; let s = [ref[1]*d[2]-ref[2]*d[1], ref[2]*d[0]-ref[0]*d[2], ref[0]*d[1]-ref[1]*d[0]]; const m = Math.hypot(...s); s = s.map(x => x/m);
      const u = [d[1]*s[2]-d[2]*s[1], d[2]*s[0]-d[0]*s[2], d[0]*s[1]-d[1]*s[0]];
      const ring = (f, o) => Array.from({ length: seg+1 }, (_, j) => { const t = (j%seg)/seg*2*Math.PI, c = Math.cos(t)*q[3]*f, h = Math.sin(t)*q[4]*f; return [0,1,2].map(e => q[e]+s[e]*c+u[e]*h+d[e]*o); });
      if (i === 0) { R.push(ring(0, -q[3]*.7), ring(.7, -q[3]*.45)); }
      R.push(ring(1, 0));
      if (i === Q.length-1) { R.push(ring(.7, q[3]*.45), ring(0, q[3]*.7)); }
    });
    this.grid(R, k);
  }
  cone(b, t, r, k = 6, seg = 8, bend = 0) { const p = []; for (let i = 0; i <= 4; i++) { const f = i/4; p.push([b[0]+(t[0]-b[0])*f, b[1]+(t[1]-b[1])*f+bend*Math.sin(f*Math.PI), b[2]+(t[2]-b[2])*f, r*(1-f)+.001]); } this.tube(p, k, seg, 1); }
  ball(c, r, k, tone) { const G = []; for (let i = 0; i <= 8; i++) { const a = i/8*Math.PI; G.push(Array.from({ length: 13 }, (_, j) => { const b = (j%12)/12*2*Math.PI, d = [Math.sin(a)*Math.cos(b), Math.cos(a), -Math.sin(a)*Math.sin(b)], p = [c[0]+d[0]*r[0], c[1]+d[1]*r[1], c[2]+d[2]*r[2]]; if (tone) p.push(tone(d)); return p; })); } this.grid(G, k); }
  // 平たい板: 輪郭(z,y)を厚みw、x位置で
  plate(o, x, w, k, tone) {
    const n = o.length, cz = o.reduce((s, p) => s+p[0], 0)/n, cy = o.reduce((s, p) => s+p[1], 0)/n, G = [];
    for (const [f, s] of [[0, 1], [.85, .9], [1, 0], [.85, -.9], [0, -1]]) G.push(Array.from({ length: n+1 }, (_, i) => { const p = o[i%n], z = cz+(p[0]-cz)*f, y = cy+(p[1]-cy)*f; return [(typeof x === 'function' ? x(z, y) : x)+s*w, y, z, tone ? tone(z, y, f) : .5]; }));
    this.grid(G, k);
  }
  both(f) { f(1); f(-1); }
  eye(x, y, z, r) { this.both(s => this.ball([s*x, y, z], [r*.55, r, r], 8, d => Math.min(1, Math.acos(Math.max(-1, Math.min(1, d[0]*s*.85+d[2]*.5)))/1.5))); }
  done(o = {}) { return { data: new Float32Array(this.v), n: this.v.length/8, ...o }; }
}
const rnd = s => () => { s = (s*1664525+1013904223)>>>0; return s/4294967296; };

function crystals(b, spots, k) { for (const [x, y, z, h] of spots) { b.cone([x, y, z], [x*1.5+.0, y+h, z-h*.5], h*.24, k, 5); b.cone([x*.8, y, z+.03], [x*1.1, y+h*.6, z+.02], h*.17, k, 5); } }

// 体型ごとの組み立て。o: 特徴の強さ
function skullCarni(b, x, y, z, s, o) { // 大きな口
  b.tube([[0, y, z-.09*s, .058*s, .062*s], [0, y+.018*s, z, .066*s, .058*s], [0, y+.008*s, z+.09*s, .046*s, .036*s], [0, y-.012*s, z+.09*s+.10*s*o.snout, .030*s, .024*s]]);
  b.tube([[0, y-.035*s, z-.07*s, .046*s, .032*s], [0, y-.074*s, z+.03*s, .042*s, .020*s], [0, y-.100*s, z+.08*s+.085*s*o.snout, .026*s, .015*s]]);
  b.tube([[0, y-.030*s, z-.03*s, .034*s, .028*s], [0, y-.060*s, z+.05*s, .030*s, .014*s], [0, y-.080*s, z+.07*s+.05*s*o.snout, .015*s, .008*s]], 7, 8, 3);
  for (let i = 0; i < 5; i++) b.both(q => { const f = i/4, zz = z+.035*s+f*(.05+.10*o.snout)*s, w = (.046-.022*f)*s; b.cone([q*w, y-.012*s-.012*f*s, zz], [q*w*.95, y-.046*s-.010*f*s, zz+.004], .0075*s, 6, 6); if (i < 4) b.cone([q*w*.8, y-.075*s-.016*f*s, zz], [q*w*.75, y-.046*s-.018*f*s, zz], .006*s, 6, 6); });
  b.eye(.055*s, y+.030*s, z+.012*s, .018*s);
  b.both(q => b.tube([[q*.040*s, y+.052*s, z-.04*s, .014*s], [q*.058*s, y+.055*s, z+.01*s, .013*s], [q*.042*s, y+.040*s, z+.05*s, .007*s]], 0, 8, 3));
}
function foot(b, x, z, s, toes = 3) { for (let i = 0; i < toes; i++) { const a = (i-(toes-1)/2)*.55, dx = Math.sin(a)*.055*s, dz = Math.cos(a)*.06*s; b.tube([[x, .024*s, z, .024*s], [x+dx*.8, .018*s, z+dz*.8, .017*s]], 0, 8, 2); b.cone([x+dx*.85, .018*s, z+dz*.85], [x+dx*1.7, .004, z+dz*1.65], .013*s, 6, 6); } }
function biped(b, o) {
  const f = o.fat, h = o.hip, n = o.neck;
  b.tube([[0, h+.10*o.tail, -.5, .008], [0, h+.05*o.tail, -.36, .030*f], [0, h+.01, -.22, .058*f, .062*f], [0, h+.01, -.08, .088*f, .105*f], [0, h+.035, .06, .080*f, .095*f], [0, h+.09, .15, .054*f, .062*f], [0, h+.09+n*.6, .20+.02*n, .046*f], [0, h+.10+n, .25, .046*f]]);
  b.both(s => {
b.ball([s*.080*f, h*.86, -.02], [.046*f, h*.40, .072*f], 0); b.tube([[s*.088*f, h*.62, .012, .036*f, .040*f], [s*.092*f, h*.42, -.022, .026*f], [s*.094*f, h*.22, -.030, .021*f], [s*.094*f, .03, -.004, .023*f]], 0, 12, 4); foot(b, s*.094*f, 0, .8+.35*f);
    const a = o.arm; b.tube([[s*.060*f, h+.03, .11, .024*a+.006], [s*.095*f, h-.015*a, .14, .017*a+.004], [s*.088*f, h-.03*a, .14+.075*a, .011*a+.003]], 0, 8, 3);
    for (let i = -1; i < 2; i++) b.cone([s*.088*f+i*.011*a, h-.03*a, .14+.078*a], [s*.085*f+i*.02*a, h-.03*a-.035*o.claw, .14+.085*a+.02*o.claw], .008*a+.001, 6, 6);
  });
  return { y: h+.12+n, z: .29 };
}
const PLANS = {
  // 肉食の二足歩行
  ther(b, o) { const h = biped(b, o); skullCarni(b, 0, h.y, h.z, o.head, o); return { h, back: [[-.2, .07], [-.08, .115], [.05, .13]], hip: o.hip, top: o.hip }; },
  // トサカのある草食
  duck(b, o) {
    const h = biped(b, o), s = o.head, y = h.y, z = h.z;
    b.tube([[0, y, z-.08*s, .05*s], [0, y+.012*s, z, .056*s, .054*s], [0, y-.018*s, z+.09*s, .034*s, .028*s], [0, y-.036*s, z+.155*s, .046*s, .016*s], [0, y-.040*s, z+.185*s, .038*s, .010*s]]); b.eye(.047*s, y+.022*s, z+.02*s, .016*s);
    if (o.dome) b.ball([0, y+.045*s, z-.01*s], [.050*s, .050*s*o.dome, .062*s], 9);
    if (o.crest) b.tube([[0, y+.03*s, z+.04*s, .014*s, .02*s], [0, y+.085*s, z-.03*s, .017*s, .03*s*o.crest], [0, y+.10*s+.04*o.crest, z-.10*s-.05*o.crest, .013*s, .024*s*o.crest], [0, y+.09*s+.05*o.crest, z-.13*s-.09*o.crest, .006*s]], 3, 10, 4);
    return { h, back: [[-.2, .07], [-.08, .115], [.05, .13]], hip: o.hip, top: o.hip };
  },
  // 四足: ツノ竜・剣竜・鎧竜
  quad(b, o) {
    const f = o.fat, h = o.hip;
    b.tube([[0, h*.62+.08*o.tail, -.5, .010], [0, h*.68, -.36, .032*f], [0, h*.92, -.22, .078*f, .080*f], [0, h+.02, -.06, .118*f, .110*f*o.tall], [0, h, .10, .110*f, .098*f*o.tall], [0, h*.98, .21, .066*f, .064*f], [0, h*(1+.05*o.neck), .28, .05*f]]);
    for (const z of [-.16, .14]) b.both(s => { b.tube([[s*.075*f, h*.95, z, .046*f, .056*f], [s*.105*f, h*.55, z+.012, .036*f], [s*.106*f, .03, z, .030*f]], 0, 12, 4); foot(b, s*.106*f, z+.002, .85*Math.sqrt(f)); });
    const s = o.head, y = h*(1+.05*o.neck)-.005, z = .32;
    b.tube([[0, y, z-.06*s, .056*s, .054*s], [0, y+.004*s, z+.01, .060*s, .056*s], [0, y-.022*s, z+.08*s, .036*s, .038*s], [0, y-.050*s, z+.125*s, .012*s, .018*s]]);
    b.cone([0, y-.032*s, z+.085*s], [0, y-.075*s, z+.15*s], .026*s, 10, 8, .02*s); b.eye(.052*s, y+.018*s, z+.030*s, .015*s);
    if (o.frill) { // えり飾り
      const R = .135*s*o.frill, P = []; for (let i = 0; i <= 5; i++) { const r = i/5; P.push(Array.from({ length: 25 }, (_, j) => { const a = -.55+j/24*(Math.PI+1.1), q = r*R*(1+(i === 5 && o.wave ? .09*Math.abs(Math.sin(a*6)) : 0)); return [Math.cos(a)*q, y+.02*s+Math.sin(a)*q*.95, z-.045*s-r*r*.06*s-Math.max(0, Math.sin(a))*r*.05*s, r]; })); } b.grid(P, 3);
      const Q = P.map(r => r.map(p => [p[0], p[1], p[2]-.012, p[3]]).reverse()); b.grid(Q, 3);
      for (let i = 0; i < 9; i++) { const a = -.3+i/8*(Math.PI+.6), c = Math.cos(a), e = Math.sin(a); b.cone([c*R*.96, y+.02*s+e*R*.92, z-.105*s-Math.max(0, e)*.05*s], [c*R*(1.1+.12*o.spike), y+.02*s+e*R*(1.05+.12*o.spike), z-.115*s-Math.max(0, e)*.06*s], .014*s, 6, 6); }
    }
    if (o.brow) b.both(q => b.cone([q*.036*s, y+.045*s, z+.015*s], [q*.066*s, y+.075*s+.05*o.brow, z+.05*s+.11*o.brow], .017*s, 6, 8, .015));
    if (o.nose) b.cone([0, y+.010*s, z+.072*s], [0, y+.03*s+.075*o.nose, z+.10*s+.02*o.nose], .016*s, 6, 8);
    const back = z0 => { const u = (z0+.06)/.30; return h+.115*f*o.tall*(1-u*u*.75); };
    if (o.plates) { const N = o.pn || 8; for (let i = 0; i < N; i++) { const u = i/(N-1), z0 = .22-u*.60, k = Math.sin((u*.86+.1)*Math.PI)*.125*o.plates, yb = z0 < -.26 ? h*.70+.03 : Math.max(h*.8, back(z0))-.02, sx = (i%2 ? 1 : -1)*.022; b.plate([[z0-.036-k*.12, yb], [z0-.042-k*.22, yb+k*.6], [z0-.012, yb+k*1.15], [z0+.038+k*.12, yb+k*.55], [z0+.034, yb]], sx, .009, 3, (Z, Y) => Math.min(1, Math.max(0, (Y-yb)/(k*1.15)))); } }
    if (o.tailspike) for (const [zz, l] of [[-.40, 1], [-.45, .85]]) b.both(q => b.cone([q*.012, h*.70, zz], [q*(.03+.075*l*o.tailspike), h*.72+.075*l*o.tailspike, zz-.035], .013, 6, 7));
    if (o.armor) for (let r = 0; r < 5; r++) for (let c = -2; c <= 2; c++) { const z0 = .17-r*.09, a = c*.42, w = .112*f*(1-Math.pow((z0+.02)/.34, 2)*.55), x = Math.sin(a)*w, y0 = h+.01+Math.cos(a)*w*o.tall*.98; b.ball([x, y0-.004, z0], [.024, .017, .030], 9); if (Math.abs(c) === 2 || o.armor > 1) b.cone([x, y0, z0], [x*(1+.55*o.armor), y0+.035*o.armor, z0-.025], .014, 6, 6); }
    if (o.club) { b.ball([0, h*.62+.08*o.tail, -.5], [.062*o.club, .038*o.club, .050*o.club], 9); }
    if (o.sail) sail(b, [[-.24, h*.95], [-.06, h+.09*f], [.18, h+.05*f]], .20*o.sail);
    return { h: { y, z }, back: [[-.2, .06], [-.06, .1*f], [.1, .09*f]], hip: h, top: h, quad: 1 };
  },
  // 首長の巨大竜
  long(b, o) {
    const f = o.fat, h = o.hip, n = o.neck, s = o.head;
    b.tube([[0, h*.50+.10*o.tail, -.62, .006], [0, h*.66, -.44, .026*f], [0, h*.90, -.26, .062*f], [0, h, -.08, .108*f, .106*f], [0, h+.01, .08, .096*f, .095*f], [0, h+.09, .18, .052*f], [0, h+.10+.16*n, .235, .036*f], [0, h+.10+.32*n, .275, .029*f], [0, h+.12+.40*n, .33, .032*f]], 0, 14, 5);
    for (const z of [-.15, .10]) b.both(q => { b.tube([[q*.068*f, h*.95, z, .042*f, .050*f], [q*.094*f, h*.5, z+.008, .033*f], [q*.095*f, .03, z, .031*f]], 0, 12, 4); foot(b, q*.095*f, z, .8*Math.sqrt(f)); });
    const y = h+.12+.40*n, z = .35; b.tube([[0, y, z-.03*s, .036*s], [0, y+.010*s, z+.01, .042*s, .040*s], [0, y-.014*s, z+.07*s, .030*s, .024*s], [0, y-.022*s, z+.095*s, .022*s, .016*s]]); b.eye(.037*s, y+.018*s, z+.022*s, .013*s);
    if (o.dome) b.ball([0, y+.040*s, z+.012], [.024*s, .030*s, .032*s], 9);
    if (o.spines) for (let i = 0; i < 9; i++) { const u = i/8, zz = .30-u*.62, yy = zz > .18 ? h+.10+(zz-.18)/.12*.33*n+.015 : h+.10*f*(1-Math.pow((zz+.02)/.42, 2)); b.cone([0, yy-.01, zz], [0, yy+.075*o.spines, zz-.045], .014, 10, 6); }
    if (o.sail) sail(b, [[-.24, h*.95], [-.06, h+.08*f], [.14, h+.06*f]], .16*o.sail);
    return { h: { y, z }, back: [[-.2, .05], [-.06, .1*f], [.1, .09*f]], hip: h, top: h, quad: 1 };
  },
  // 翼竜
  wing(b, o) {
    const y = .42, f = o.fat, s = o.head, w = .50*o.span;
    b.tube([[0, y-.01, -.24, .008], [0, y, -.12, .034*f], [0, y+.01, .02, .060*f, .056*f], [0, y+.05, .12, .036*f], [0, y+.09, .19, .034*f]], 0, 12, 4);
    b.tube([[0, y+.09, .17, .036*s], [0, y+.10, .23, .042*s, .040*s], [0, y+.08, .32, .018*s], [0, y+.055, .32+.14*o.snout, .004]], 0, 10, 4); b.tube([[0, y+.065, .22, .022*s, .014*s], [0, y+.045, .30, .013*s, .008*s], [0, y+.026, .32+.10*o.snout, .003]], 10, 8, 3); b.eye(.036*s, y+.110, .245, .014*s);
    if (o.crest) b.plate([[.26, y+.12], [.18, y+.13+.06*o.crest], [.06-.05*o.crest, y+.15+.12*o.crest], [.12, y+.12], [.19, y+.09]], 0, .008, 3, (Z) => Math.min(1, Math.max(0, (.28-Z)/.26)));
    b.both(q => {
      b.tube([[q*.045, y+.03, .07, .020], [q*w*.38, y+.075, .115, .014], [q*w*.62, y+.06, .10, .011], [q*w, y+.0, -.12, .003]], 0, 8, 4);
      const lead = u => { const p = [[.03, .03, .07], [w*.38, .075, .115], [w*.62, .06, .10], [w, 0, -.12]], i = Math.min(2, Math.floor(u*3)), t = u*3-i; return [0,1,2].map(e => p[i][e]+(p[i+1][e]-p[i][e])*t); };
      const G = []; for (let i = 0; i <= 12; i++) { const u = i/12, a = lead(u), tr = -.17-.05*Math.sin(u*Math.PI*3)*(1-u)+.05*u; G.push(Array.from({ length: 6 }, (_, j) => { const t = j/5; return [q*a[0], y+a[1]*(1-t*.75)-.02*Math.sin(t*3.1), a[2]+(tr-a[2])*t, .15+t*.8]; })); }
      b.grid(q > 0 ? G : G.map(r => r.slice().reverse()), 3); b.grid((q > 0 ? G.map(r => r.slice().reverse()) : G).map(r => r.map(p => [p[0], p[1]-.006, p[2], p[3]])), 3);
      for (let i = 0; i < 3; i++) b.cone([q*(w*.38+.012*i), y+.075, .125], [q*(w*.38+.014*i), y+.045, .165], .007, 6, 6);
      b.tube([[q*.03, y-.02, -.10, .016], [q*.045, y-.08, -.13, .011]], 0, 8, 2); for (let i = -1; i < 2; i++) b.cone([q*.045+i*.010, y-.08, -.125], [q*.045+i*.017, y-.115, -.10], .007, 6, 6);
    });
    return { h: { y: y+.1, z: .24 }, back: [[-.08, .05], [.0, .06]], hip: -1, top: y };
  },
  // 首長・海の竜
  swim(b, o) {
    const y = .28, f = o.fat, n = o.neck, s = o.head;
    b.tube([[0, y+.02, -.5, .006], [0, y+.01, -.34, .034*f], [0, y, -.18, .090*f, .072*f], [0, y, .0, .118*f, .090*f], [0, y+.02, .13, .070*f, .062*f], [0, y+.05+.10*n, .20, .036*f], [0, y+.06+.22*n, .26, .032*f], [0, y+.08+.28*n, .33, .036*f]], 0, 14, 5);
    skullCarni(b, 0, y+.09+.28*n, .36, .66*s, o);
    b.both(q => { for (const [z, l] of [[.09, 1], [-.17, .8]]) { const G = []; for (let i = 0; i <= 8; i++) { const u = i/8, c = .058*Math.sqrt(Math.max(0, 1-Math.pow(u*1.02-.35, 2)*1.6))*l, X = .06+u*.24*l, Z = z-u*.13*l; G.push(Array.from({ length: 11 }, (_, j) => { const t = (j%10)/10*2*Math.PI; return [q*X, y-.02-u*.07+Math.sin(t)*.013*(1-u*.7), Z+Math.cos(t)*c*(q > 0 ? -1 : 1)]; })); } b.grid(G, 0); } });
    if (o.sail) sail(b, [[-.22, y+.05], [-.04, y+.08*f], [.12, y+.05]], .13*o.sail);
    b.plate([[-.40, y+.02], [-.52, y+.10], [-.56, y+.02], [-.52, y-.06]], 0, .008, 3, Z => Math.min(1, Math.max(0, (-.38-Z)/.18)));
    return { h: { y: y+.1+.28*n, z: .36 }, back: [[-.18, .06], [-.02, .08*f], [.08, .07*f]], hip: -1, top: y };
  },
};
function sail(b, base, H) { // 背中の帆
  const [p0, , p1] = base, N = 18, G = []; const by = z => { const [a, m, c] = base; const t = z < m[0] ? (z-a[0])/(m[0]-a[0]) : (z-m[0])/(c[0]-m[0]); return (z < m[0] ? a[1]+(m[1]-a[1])*Math.sin(t*1.57) : m[1]+(c[1]-m[1])*(1-Math.cos(t*1.57)))-.02; };
  const O = []; for (let i = 0; i <= N; i++) { const u = i/N, z = p0[0]+(p1[0]-p0[0])*u; O.push([z, by(z)+Math.pow(Math.sin(u*Math.PI), .7)*H*(1+.05*Math.sin(u*N*Math.PI))]); }
  for (const s of [1, -1]) { G.length = 0; for (let j = 0; j <= 6; j++) G.push(O.map(([z, yt], i) => { const y0 = by(z); return [s*.010*(1-j/6)+s*.001, y0+(yt-y0)*j/6, z, j/6]; })); b.grid(s > 0 ? G.map(r => r.slice()) : G.map(r => r.slice().reverse()), 3); }
}
const BASE = {
  ther: { fat: 1, hip: .30, neck: .06, tail: .6, arm: 1, claw: 1, head: 1.1, snout: 1 }, duck: { fat: 1, hip: .30, neck: .08, tail: .5, arm: 1.1, claw: .5, head: 1.05, dome: 0, crest: 0 },
  quad: { fat: 1.05, hip: .21, neck: .3, tail: .3, head: 1.1, tall: 1, frill: 0, brow: 0, nose: 0, plates: 0, spike: 0, armor: 0, club: 0, tailspike: 0, sail: 0 },
  long: { fat: 1, hip: .27, neck: 1, tail: .5, head: 1.1, dome: 0, spines: 0, sail: 0 }, wing: { fat: 1, head: 1, span: 1, snout: 1, crest: 0 }, swim: { fat: 1, neck: 1, head: 1.1, snout: 1, sail: 0 },
};
let spinoRaw = null;
export async function loadSpino() {
  const r = await fetch('models/spino.dat'); if (!r.ok) throw new Error('スピノのモデルを読み込めませんでした');
  const dv = new DataView(await r.arrayBuffer()), n = dv.byteLength/12, d = new Float32Array(n*8);
  for (let i = 0; i < n; i++) { const o = i*12; for (let e = 0; e < 3; e++) { d[i*8+e] = dv.getUint16(o+e*2, true)/65535*2-1; d[i*8+3+e] = dv.getInt8(o+8+e)/127; } d[i*8+6] = dv.getUint8(o+7); d[i*8+7] = dv.getUint8(o+6)/255; }
  spinoRaw = d;
}
const cache = new Map();
export function dinoMesh(sp, R) {
  if (cache.has(sp.id)) { const m = cache.get(sp.id); cache.delete(sp.id); cache.set(sp.id, m); return m; }
  const b = new Builder(); let mesh;
  if (sp.plan === 'spino') {
    if (sp.stage) crystals(b, [[.05, .40, .20, .16], [-.05, .40, .20, .16], [.09, .30, -.16, .14], [-.09, .30, -.16, .14], [.03, .30, -.33, .11], [-.03, .30, -.33, .11]], 13), b.both(s => b.cone([s*.035, .40, .30], [s*.10, .50, .24], .016, 6, 8, .02));
    b.eye(.049, .398, .345, .0145);
    const d = new Float32Array(spinoRaw.length+b.v.length); d.set(spinoRaw); d.set(b.v, spinoRaw.length); mesh = { data: d, n: d.length/8, hip: .24, quad: 0 };
  } else {
    const o = { ...BASE[sp.plan], ...sp.o }, info = PLANS[sp.plan](b, o);
    if (o.sail && sp.plan === 'ther') sail(b, [[-.24, o.hip+.02], [-.06, o.hip+.10*o.fat], [.14, o.hip+.12*o.fat]], .22*o.sail);
    if (o.headhorn) { const { y, z } = info.h; b.both(s => b.cone([s*.035, y+.05, z], [s*(.05+.05*o.headhorn), y+.06+.08*o.headhorn, z+.01+.03*o.headhorn], .017, 6, 8)); }
    if (o.nosehorn) b.cone([0, info.h.y+.03, info.h.z+.10], [0, info.h.y+.05+.07*o.nosehorn, info.h.z+.13], .015, 6, 8);
    if (o.mohawk) for (let i = 0; i < 9; i++) { const u = i/8, z = info.h.z-.02-u*.5, y = i < 2 ? info.h.y+.04 : info.top+.10*o.fat*(1-Math.pow((z+.02)/.5, 2)*.9)+(i < 4 ? .05 : 0); b.cone([0, y-.02, z], [0, y+.075*o.mohawk, z-.045], .016, 10, 6); }
    if (o.twin) { const { y, z } = info.h; b.both(s => b.plate([[z+.08, y+.03], [z+.05, y+.10*o.twin+.03], [z-.03, y+.11*o.twin+.03], [z-.06, y+.03]], s*.026, .006, 3, (Z, Y) => Math.min(1, (Y-y)/.12))); }
    const c = o.crystal || 0; if (c) crystals(b, info.back.flatMap(([z, h]) => [[.045, info.top+h*.8, z, .11*c], [-.045, info.top+h*.8, z, .11*c]]), 13);
    if (o.halo) for (let i = 0; i < 10; i++) { const a = i/10*2*Math.PI; b.cone([Math.cos(a)*.17, info.top+.30+Math.sin(a)*.17, -.10], [Math.cos(a)*.25, info.top+.30+Math.sin(a)*.25, -.12], .016, 13, 5); }
    if (o.wings) b.both(q => { for (let k = 0; k < 5; k++) { const a = .25+k*.24, L = (.44-k*.035)*o.wings; b.plate([[-.02-k*.02, info.top+.05], [-.05-Math.cos(a)*L*.5, info.top+.12+Math.sin(a)*L*.55], [-.08-Math.cos(a)*L*.7, info.top+.12+Math.sin(a)*L], [-.09-k*.02, info.top+.05]], (Z, Y) => q*(.06+(Y-info.top)*.65), .006, 13, null); } });
    // 地面にそろえる
    let lo = 9; for (let i = 1; i < b.v.length; i += 8) lo = Math.min(lo, b.v[i]); if (info.hip > 0) for (let i = 1; i < b.v.length; i += 8) b.v[i] -= lo;
    mesh = b.done({ hip: info.hip, quad: info.quad || 0 });
  }
  let top = 0; for (let i = 1; i < mesh.data.length; i += 8) top = Math.max(top, mesh.data[i]); mesh.top = top;
  cache.set(sp.id, mesh); if (cache.size > 14) { const [k, old] = cache.entries().next().value; R?.free(old); cache.delete(k); }
  return mesh;
}
export function palette(c) { // [腹, 体, 背, 帆1, 帆2, 帆3, 目, 甲, ツノ, 結晶]
  const h = i => hex(c[i]); return new Float32Array([h(0), h(1), h(2), h(3), h(4), h(5), hex('#f6ead0'), hex('#b8404a'), h(6), h(7), h(8), hex('#7a5238'), hex('#5aa04e'), h(9), hex('#a58b74'), hex('#6e5a50')].flat());
}
export function ground(R) { const b = new Builder(), n = [0, 1, 0, 1, .5], s = R; b.tri([-s, 0, -s, ...n], [-s, 0, s, ...n], [s, 0, -s, ...n]); b.tri([s, 0, -s, ...n], [-s, 0, s, ...n], [s, 0, s, ...n]); return b.done(); }
export function scenery(kind, seed, R) { // 木や岩をまとめて1つに
  const b = new Builder(), r = rnd(seed), solid = [];
  for (let i = 0; i < 64; i++) {
    const ring = i < 34, a = r()*6.283, d = ring ? R+.5+r()*7 : 3+r()*(R-4), x = Math.cos(a)*d, z = Math.sin(a)*d, s = (ring ? 1.3 : .8)*(.7+r()*.8), t = r();
    if (!ring && solid.some(q => Math.hypot(q[0]-x, q[1]-z) < 2)) continue;
    if (kind.tree && t < kind.tree) {
      if (kind.palm) { b.tube([[x, 0, z, .10*s], [x+.08*s, .8*s, z, .07*s], [x+.2*s, 1.6*s, z, .055*s]], 11, 7, 2); for (let k = 0; k < 7; k++) { const q = k/7*6.283, X = x+.2*s; b.tube([[X, 1.6*s, z, .03*s], [X+Math.cos(q)*.45*s, 1.75*s, z+Math.sin(q)*.45*s, .13*s, .02*s], [X+Math.cos(q)*.9*s, 1.35*s, z+Math.sin(q)*.9*s, .02*s, .01*s]], 12, 6, 2); } }
      else { b.tube([[x, 0, z, .10*s], [x, .7*s, z, .07*s]], 11, 7, 1); for (let k = 0; k < 3; k++) b.cone([x, (.45+k*.42)*s, z], [x, (1.15+k*.45)*s, z], (.52-k*.12)*s, 12, 8); }
    } else if (kind.crystal && t > 1-kind.crystal) { for (let k = 0; k < 4; k++) { const q = r()*6.283; b.cone([x+Math.cos(q)*.12, 0, z+Math.sin(q)*.12], [x+Math.cos(q)*.4*s, (.5+r()*.8)*s, z+Math.sin(q)*.4*s], .12*s, 13, 5); } }
    else { b.ball([x, .16*s, z], [(.35+r()*.25)*s, (.25+r()*.35)*s, (.3+r()*.25)*s], r() < .5 ? 14 : 15); b.ball([x+.3*s, .06*s, z+.15*s], [.16*s, .15*s, .17*s], 14); }
    solid.push([x, z, .35*s]);
  }
  return { mesh: b.done(), solid };
}
export function marker() { const b = new Builder(); b.cone([0, .55, 0], [0, .15, 0], .13, 13, 6); b.cone([0, .55, 0], [0, .72, 0], .13, 13, 6); b.ball([0, .02, 0], [.32, .07, .32], 15); b.ball([.1, .07, .05], [.12, .05, .06], 6); return b.done(); }
// 人物。部位: 9=肌 10=髪 11=上着 12=ズボン 14=くつ 15=ぼうし・荷物 6=さし色 13=光る部分
const persons = new Map();
export function person(key, o) {
  if (persons.has(key)) return persons.get(key);
  const b = new Builder(), w = o.wide || 1, dk = () => 0;
  b.both(s => { b.tube([[s*.046*w, .25, 0, .040*w], [s*.050*w, .13, .004, .032*w], [s*.050*w, .045, 0, .030]], 12, 10, 3); b.ball([s*.050*w, .028, .018], [.036, .030, .056], 14); });
  b.tube([[0, .235, 0, .078*w, .062*w], [0, .30, 0, .080*w, .064*w], [0, .37, 0, .064*w, .052*w], [0, .405, 0, .034, .034]], 11, 14, 4);
  if (o.skirt || o.coat) b.tube([[0, o.coat ? .10 : .15, 0, .118*w, .100*w], [0, .24, 0, .086*w, .070*w], [0, .30, 0, .078*w, .062*w]], 11, 14, 4);
  b.both(s => { b.tube([[s*.066*w, .365, 0, .028], [s*.112*w, .30, .012, .025], [s*.120*w, .235, .038, .022]], 11, 9, 3); b.ball([s*.121*w, .218, .044], [.025, .025, .025], 9); });
  b.ball([0, .505, 0], [.108, .102, .102], 9); b.both(s => { b.ball([s*.040, .505, .094], [.0125, .020, .010], 8, dk); b.ball([s*.036, .513, .102], [.004, .005, .004], 6); b.ball([s*.107, .50, 0], [.016, .022, .016], 9); }); b.ball([0, .485, .103], [.010, .008, .009], 9); b.ball([0, .458, .092], [.020, .005, .008], 7);
  // 髪: 頭の後ろと上、前髪
  if (o.hat !== 'hood') { b.ball([0, .528, -.018], [.116, .100, .106], 10); for (let i = -2; i < 3; i++) b.cone([i*.036, .578, .060], [i*.046, .536, .103], .030, 10, 7); }
  if (o.hair === 'buns') b.both(s => { b.ball([s*.095, .600, -.03], [.045, .045, .045], 10); b.ball([s*.095, .575, -.02], [.025, .012, .025], 6); });
  if (o.hair === 'bun') b.ball([0, .64, -.03], [.045, .040, .045], 10); if (o.hair === 'long') b.tube([[0, .52, -.075, .085, .05], [0, .40, -.085, .080, .035], [0, .27, -.095, .050, .018]], 10, 12, 4);
  if (o.hair === 'spiky') for (let i = 0; i < 8; i++) { const a = i/8*6.283; b.cone([Math.cos(a)*.06, .59, Math.sin(a)*.05-.02], [Math.cos(a)*.13, .67, Math.sin(a)*.11-.05], .036, 10, 7); }
  if (o.beard) { b.ball([0, .435, .070], [.070, .055, .045], 10); b.both(s => b.ball([s*.028, .468, .100], [.032, .014, .014], 10)); }
  if (o.hat === 'helmet' || o.hat === 'cap') { b.ball([0, .565, -.004], [.124, .082, .120], 15); b.ball([0, .558, o.hat === 'cap' ? .070 : .012], [o.hat === 'cap' ? .085 : .138, .012, o.hat === 'cap' ? .085 : .142], 15); if (o.hat === 'helmet') { b.ball([0, .600, .108], [.034, .034, .022], 14); b.ball([0, .600, .120], [.024, .024, .018], 13); } }
  if (o.hat === 'straw') { b.ball([0, .585, 0], [.095, .070, .095], 15); b.ball([0, .570, 0], [.195, .012, .195], 15); b.ball([0, .583, 0], [.099, .014, .099], 6); }
  if (o.hat === 'turban') { b.ball([0, .585, -.005], [.128, .070, .120], 15); b.ball([0, .605, .100], [.018, .024, .014], 13); } if (o.hat === 'tall') { b.tube([[0, .565, 0, .100], [0, .70, 0, .090], [0, .72, 0, .070]], 15, 12, 2); b.ball([0, .575, 0], [.108, .016, .108], 6); }
  if (o.hat === 'hood') b.ball([0, .520, -.026], [.128, .122, .112], 15);
  if (o.scarf) { b.ball([0, .405, .006], [.072, .026, .066], 6); b.tube([[.03, .40, -.05, .018, .012], [.05, .35, -.10, .024, .008], [.055, .29, -.13, .020, .006]], 6, 8, 3); }
  if (o.pack) { b.ball([0, .315, -.098], [.078, .088, .052], 15); b.ball([0, .355, -.110], [.066, .030, .050], 14); b.tube([[-.10, .22, -.12, .008], [.10, .44, -.12, .008]], 14, 7, 1); b.tube([[.045, .455, -.12, .010], [.105, .445, -.12, .015], [.150, .385, -.12, .006]], 6, 7, 3); }
  const h = o.tall || 1; for (let i = 1; i < b.v.length; i += 8) b.v[i] *= h; const m = b.done({ hip: .24*h, quad: 0 }); persons.set(key, m); return m;
}
export function personPal(c) { const h = i => hex(c[i]); return new Float32Array([h(2), h(2), h(2), h(6), h(6), h(6), h(6), hex('#a8483f'), hex('#3a2a26'), h(0), h(1), h(2), h(3), hex('#fff0a8'), h(4), h(5)].flat()); }
Builder.prototype.box = function (x, y, z, w, h, d, k, top = 1) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], lo = c.map(([a, e]) => [x+a*w/2, y, z+e*d/2]), hi = c.map(([a, e]) => [x+a*w/2*top, y+h, z+e*d/2*top]), q = (a, e, f, g, n) => { const v = p => [...p, ...n, k, .5+.5*n[1]]; this.tri(v(a), v(f), v(e)); this.tri(v(a), v(g), v(f)); }; const N = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]]; for (let i = 0; i < 4; i++) { const j = (i+1)%4; q(lo[i], lo[j], hi[j], hi[i], N[i]); } q(hi[0], hi[1], hi[2], hi[3], [0, 1, 0]); };
// 村。色: 6=白壁 7=赤 9=青 10=黄 11=木 12=葉 13=明かり 14/15=石
export function village() {
  const b = new Builder(), solid = [], S = (x, z, r) => solid.push([x, z, r]);
  const roof = (x, y, z, w, h, d, k) => { const n = (a, c) => { const l = Math.hypot(a, c); return [0, a/l, c/l]; }, f = n(d/2, h), g = n(d/2, -h), v = (p, m) => [...p, ...m, k, .5+.5*m[1]], A = [x-w/2, y, z+d/2], B = [x+w/2, y, z+d/2], C = [x+w/2, y+h, z], D = [x-w/2, y+h, z], E = [x-w/2, y, z-d/2], F = [x+w/2, y, z-d/2]; for (const [p, q, r, s, m] of [[A, B, C, D, f], [F, E, D, C, g]]) { b.tri(v(p, m), v(q, m), v(r, m)); b.tri(v(p, m), v(r, m), v(s, m)); } b.tri(v(A, [-1, 0, 0]), v(D, [-1, 0, 0]), v(E, [-1, 0, 0])); b.tri(v(B, [1, 0, 0]), v(C, [1, 0, 0]), v(F, [1, 0, 0])); };
  // 工房
  b.box(-4, 0, -3.6, 2.6, 1.2, 1.7, 6); for (const x of [-5.25, -4, -2.75]) b.box(x, 0, -2.72, .1, 1.2, .1, 11); roof(-4, 1.15, -3.6, 3.0, .95, 2.3, 7); b.box(-4.95, 1.2, -3.9, .4, 1.3, .4, 14); b.box(-4, 0, -2.74, .6, .85, .06, 11); b.box(-3.2, .5, -2.74, .4, .35, .05, 13); b.box(-2.3, 0, -2.4, .5, .28, .32, 15); b.ball([-2.3, .36, -2.4], [.2, .13, .15], 14); for (const x of [-4.8, -4, -3.2]) S(x, -3.5, .95); S(-2.3, -2.4, .3);
  // 道具屋
  for (const [x, z] of [[3, -2.6], [5, -2.6], [3, -3.8], [5, -3.8]]) b.box(x, 0, z, .1, 1.4, .1, 11); b.box(4, 0, -2.8, 2, .55, .4, 11); for (let i = 0; i < 6; i++) b.box(3.05+i*.38, 1.38-.0, -3.1, .38, .1, 1.9, i%2 ? 6 : 9); [[3.3, 13], [3.7, 7], [4.1, 10], [4.5, 14], [4.8, 9]].forEach(([x, k]) => b.ball([x, .64, -2.8], [.12, .11, .12], k)); b.box(4, 0, -3.8, 2, 1.1, .08, 11); for (const x of [3.3, 4, 4.7]) S(x, -3.0, .75);
  // 依頼板
  b.box(-5.6, 0, .9, .1, 1.2, .1, 11); b.box(-4.6, 0, .9, .1, 1.2, .1, 11); b.box(-5.1, .45, .9, 1.1, .7, .06, 11); roof(-5.1, 1.18, .9, 1.4, .25, .4, 9); [[-5.4, .8], [-5.1, .7], [-4.8, .82], [-5.25, .55]].forEach(([x, y]) => b.box(x, y, .945, .2, .22, .02, 6)); S(-5.1, .9, .6);
  // 祭りの舞台
  b.box(4.9, 0, 1.2, 2.4, .3, 2.0, 11); b.tube([[4.9, .95, .85, .44], [4.9, .95, 1.35, .44]], 7, 16, 1); b.ball([4.9, .95, 1.62], [.38, .38, .06], 6); b.box(4.9, .3, 1.1, .7, .25, .4, 11); for (const x of [3.8, 6.0]) { b.box(x, 0, .3, .1, 2.0, .1, 11); } b.box(4.9, 1.9, .3, 2.7, .1, .12, 7); for (let i = 0; i < 5; i++) b.ball([3.9+i*.5, 1.7, .3], [.12, .15, .12], i%2 ? 13 : 7); for (const x of [4.2, 5.6]) for (const z of [.7, 1.7]) S(x, z, .75);
  // 門
  for (const x of [-1.1, 1.1]) { b.box(x, 0, -6.3, .34, 2.0, .34, 11); b.ball([x, 2.1, -6.3], [.2, .2, .2], 13); S(x, -6.3, .3); } b.box(0, 1.65, -6.3, 3.0, .24, .3, 7); b.box(0, 1.2, -6.3, 1.5, .34, .1, 6);
  // かがり火と骨のオブジェ
  for (let i = 0; i < 7; i++) { const a = i/7*6.283; b.ball([Math.cos(a)*.42, .06, Math.sin(a)*.42-.8], [.14, .1, .14], 14); } b.cone([0, 0, -.8], [.05, .6, -.8], .2, 13, 7); b.cone([.1, 0, -.75], [.16, .4, -.7], .13, 10, 7); S(0, -.8, .5);
  for (let i = 0; i < 5; i++) b.both(s => b.tube([[s*.02-1.8, .02, 4.6+i*.35, .05], [s*.55-1.8, .55, 4.6+i*.35, .045], [s*.12-1.8, 1.05, 4.6+i*.35, .03]], 6, 7, 3)); for (let i = 0; i < 5; i++) S(-1.8, 4.6+i*.35, .4);
  // 家と木
  for (const [x, z, k] of [[-6.6, 4.6, 9], [6.4, 5.2, 10], [2.2, 7.4, 7], [-6.9, -5.6, 10]]) { b.box(x, 0, z, 1.7, 1.0, 1.4, 6); roof(x, .97, z, 2.1, .8, 1.9, k); b.box(x, 0, z+.72, .4, .7, .05, 11); b.box(x+.5, .45, z+.72, .3, .3, .05, 13); S(x-.4, z, .95); S(x+.4, z, .95); }
  for (let i = 0; i < 30; i++) { const a = i/30*6.283, d = 9.4+(i%3)*.9, x = Math.cos(a)*d, z = Math.sin(a)*d, s = 1+(i*7%5)*.13; if (Math.abs(x) < 1.6 && z < 0) continue; b.tube([[x, 0, z, .11*s], [x, .7*s, z, .08*s]], 11, 7, 1); b.ball([x, 1.15*s, z], [.62*s, .55*s, .62*s], 12); b.ball([x+.3*s, .95*s, z+.25*s], [.4*s, .36*s, .4*s], 12); }
  return { mesh: b.done(), solid };
}
