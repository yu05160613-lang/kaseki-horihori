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
      const ref = this.ref || (Math.abs(d[1]) > .9 ? [0, 0, d[1] > 0 ? -1 : 1] : [0, 1, 0]); let s = [ref[1]*d[2]-ref[2]*d[1], ref[2]*d[0]-ref[0]*d[2], ref[0]*d[1]-ref[1]*d[0]]; const m = Math.hypot(...s); s = s.map(x => x/m);
      const u = [d[1]*s[2]-d[2]*s[1], d[2]*s[0]-d[0]*s[2], d[0]*s[1]-d[1]*s[0]];
      const ring = (f, o) => Array.from({ length: seg+1 }, (_, j) => { const t = (j%seg)/seg*2*Math.PI, c = Math.cos(t)*q[3]*f, h = Math.sin(t)*q[4]*f; return [0,1,2].map(e => q[e]+s[e]*c+u[e]*h+d[e]*o); });
      const cap = this.flat ? 0 : 1; if (i === 0) { R.push(ring(0, -q[3]*.7*cap), ring(this.flat ? .96 : .7, -q[3]*.45*cap)); }
      R.push(ring(1, 0));
      if (i === Q.length-1) { R.push(ring(this.flat ? .96 : .7, q[3]*.45*cap), ring(0, q[3]*.7*cap)); }
    });
    this.grid(R, k);
  }
  cone(b, t, r, k = 6, seg = 8, bend = 0) { const p = []; for (let i = 0; i <= 4; i++) { const f = i/4; p.push([b[0]+(t[0]-b[0])*f, b[1]+(t[1]-b[1])*f+bend*Math.sin(f*Math.PI), b[2]+(t[2]-b[2])*f, r*(1-f)+.001]); } this.tube(p, k, seg, 1); }
  ball(c, r, k, tone) { const G = []; for (let i = 0; i <= 8; i++) { const a = i/8*Math.PI; G.push(Array.from({ length: 13 }, (_, j) => { const b = (j%12)/12*2*Math.PI, d = [Math.sin(a)*Math.cos(b), Math.cos(a), Math.sin(a)*Math.sin(b)], p = [c[0]+d[0]*r[0], c[1]+d[1]*r[1], c[2]+d[2]*r[2]]; if (tone) p.push(tone(d)); return p; })); } this.grid(G, k); }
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
// 作者がTripoで作ったモデル(色分け済み)。増やすときは RAWS に1行足す
const raws = {}, RAWS = {
  spino: { file: 'spino', hip: .24, quad: 0, eye: [.049, .398, .345, .0145], evo: b => { crystals(b, [[.05, .40, .20, .16], [-.05, .40, .20, .16], [.09, .30, -.16, .14], [-.09, .30, -.16, .14], [.03, .30, -.33, .11], [-.03, .30, -.33, .11]], 13); b.both(s => b.cone([s*.035, .40, .30], [s*.10, .50, .24], .016, 6, 8, .02)); } },
  tricera: { file: 'tricera', hip: .20, quad: 1, eye: [.053, .229, .384, .0135], evo: b => { crystals(b, [[.05, .42, .06, .15], [-.05, .42, .06, .15], [.06, .43, -.08, .17], [-.06, .43, -.08, .17], [.04, .36, -.22, .12], [-.04, .36, -.22, .12]], 13); b.both(s => { b.cone([s*.075, .20, .33], [s*.17, .17, .43], .026, 10, 8, -.02); for (const [z, h] of [[.12, .26], [-.12, .27]]) b.cone([s*.17, h, z], [s*.27, h+.07, z-.03], .032, 13, 6); }); } },
  stego: { file: 'stego', hip: .17, quad: 1, eye: [.036, .210, .443, .0135], evo: b => { crystals(b, [[.10, .30, .16, .12], [-.10, .30, .16, .12], [.12, .29, -.06, .13], [-.12, .29, -.06, .13]], 13); b.both(s => { for (const [z, y] of [[.27, .20], [.20, .19]]) b.cone([s*.13, y, z], [s*.24, y+.03, z+.05], .026, 13, 6); b.cone([s*.03, .235, .43], [s*.075, .30, .40], .014, 10, 8, .01); }); } },
};
export async function loadRaws() {
  await Promise.all(Object.entries(RAWS).map(async ([k, m]) => {
    const r = await fetch(`models/${m.file}.dat`); if (!r.ok) throw new Error('恐竜のモデルを読み込めませんでした');
    const dv = new DataView(await r.arrayBuffer()), n = dv.byteLength/12, d = new Float32Array(n*8);
    for (let i = 0; i < n; i++) { const o = i*12; for (let e = 0; e < 3; e++) { d[i*8+e] = dv.getUint16(o+e*2, true)/65535*2-1; d[i*8+3+e] = dv.getInt8(o+8+e)/127; } d[i*8+6] = dv.getUint8(o+7); d[i*8+7] = dv.getUint8(o+6)/255; }
    raws[k] = d;
  }));
}
const cache = new Map();
export function dinoMesh(sp, R) {
  if (cache.has(sp.id)) { const m = cache.get(sp.id); cache.delete(sp.id); cache.set(sp.id, m); return m; }
  const b = new Builder(); let mesh;
  const rk = sp.raw || (sp.plan === 'spino' ? 'spino' : '');
  if (rk) {
    const m = RAWS[rk], base = raws[rk]; if (sp.stage) m.evo(b); b.eye(...m.eye);
    const d = new Float32Array(base.length+b.v.length); d.set(base); d.set(b.v, base.length); mesh = { data: d, n: d.length/8, hip: m.hip, quad: m.quad };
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
export function scenery(kind, seed, R, gaps = []) { // 木や岩をまとめて1つに
  const b = new Builder(), r = rnd(seed), solid = [];
  for (let i = 0; i < 64; i++) {
    const ring = i < 34, a = r()*6.283, d = ring ? R+.5+r()*7 : 3+r()*(R-4), x = Math.cos(a)*d, z = Math.sin(a)*d, s = (ring ? 1.3 : .8)*(.7+r()*.8), t = r();
    if (gaps.some(([gx, gz]) => { const u = x*gx+z*gz; return u > -1 && Math.hypot(x-gx*u, z-gz*u) < 2.1; })) continue;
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
// 人物。部位: 9=肌(顔は描画側で描く) 10=髪 11=上着 12=ズボン 14=くつ・手袋・革 15=ぼうし・荷物 6=さし色 13=光る部分
const persons = new Map();
export function person(key, o) {
  if (persons.has(key)) return persons.get(key);
  const b = new Builder(), w = o.wide || 1, lock = (pts, k = 10) => { b.ref = [0, 0, 1]; b.tube(pts, k, 8, 4); b.ref = null; };
  if (o.tunic) mimiHead(b); else {
  // 頭: あごに向かって細くなる輪郭
  { const G = []; for (let i = 0; i <= 18; i++) { const a = i/18*Math.PI, y = Math.cos(a), r = Math.sin(a), j = y < 0 ? 1-.30*Math.pow(-y, 1.6) : 1; G.push(Array.from({ length: 29 }, (_, n) => { const t = (n%28)/28*2*Math.PI, x = Math.cos(t), z = Math.sin(t); return [x*r*.098*j, .615+y*.105, z*r*(z > 0 ? .094 : .098)*(y < 0 ? 1-.16*y*y : 1)+(y < 0 ? .010*y*y : 0)]; })); } b.grid(G, 9); }
  b.both(s => b.ball([s*.098, .600, -.004], [.013, .024, .017], 9)); b.tube([[0, .475, -.008, .030], [0, .535, -.004, .030]], 9, 10, 1);
  // 髪
  const hood = o.hat === 'hood', hs = o.hair || 'short';
  if (!hood) {
    b.ball([0, .650, -.014], [.110, .092, .104], 10); b.ball([0, .605, -.040], [.104, .088, .078], 10);
    const F = o.fringe || 0; // 前髪の束
    const L = F === 1 ? [[-.085, -.100, .600], [-.055, -.078, .632], [-.015, -.040, .640], [.028, .012, .632], [.062, .062, .636], [.088, .098, .598]] : F === 2 ? [[-.080, -.098, .590], [-.045, -.070, .646], [.045, .070, .646], [.080, .098, .590]] : [[-.088, -.102, .602], [-.060, -.056, .634], [-.024, .000, .628], [.018, .048, .634], [.056, .084, .630], [.088, .102, .604]];
    for (const [x0, x1, y1] of L) { const zz = x => Math.sqrt(Math.max(.0004, .0125-x*x)); lock([[x0*.55, .728, .040, .024, .016], [x0*.95, .695, zz(x0)*.86+.004, .025, .014], [(x0+x1)/2, .660, zz(x1)*.93+.010, .019, .010], [x1, y1, zz(x1)*.93+.012, .002, .002]]); }
    b.both(s => { lock([[s*.088, .680, .020, .018, .022], [s*.106, .630, .026, .016, .020], [s*.104, o.long ? .53 : .575, .034, .002, .002]]); lock([[s*.086, .655, -.045, .026, .024], [s*.104, .590, -.040, .022, .022], [s*.096, .530, -.038, .002, .002]]); });
    for (let i = -2; i < 3; i++) lock([[i*.030, .640, -.104, .024, .018], [i*.036, .570, -.112, .022, .016], [i*.040+.006, .515, -.098, .002, .002]]);
    if (hs === 'spiky' || hs === 'messy') for (const [x, z, dx, dy, dz] of [[-.05, .02, -.05, .070, .01], [.0, .0, .02, .085, -.01], [.05, .01, .065, .065, 0], [-.07, -.05, -.08, .040, -.05], [.07, -.05, .08, .040, -.05], [0, -.07, 0, .055, -.075], [-.04, -.09, -.05, .0, -.08], [.04, -.09, .05, .0, -.08]]) { const k = hs === 'messy' ? .62 : 1; b.cone([x, .700-Math.abs(x)*.35, z], [x+dx*k, .705+dy*k, z+dz*k], .030, 10, 7, .008); }
    if (hs === 'pony') { b.ball([0, .690, -.112], [.024, .024, .018], 6); lock([[0, .690, -.115, .022, .022], [.005, .690, -.165, .040, .034], [.012, .610, -.200, .046, .036], [.006, .520, -.190, .032, .026], [.024, .450, -.165, .002, .002]]); }
    if (hs === 'buns') b.both(s => { b.ball([s*.088, .715, -.035], [.042, .042, .042], 10); b.ball([s*.080, .690, -.028], [.030, .014, .030], 6); lock([[s*.105, .690, -.045, .012, .012], [s*.135, .630, -.040, .016, .014], [s*.128, .550, -.030, .002, .002]]); });
    if (hs === 'bun') { b.ball([0, .755, -.040], [.046, .040, .046], 10); b.cone([-.08, .775, -.045], [.09, .745, -.035], .006, 6, 6); }
    if (hs === 'long') for (let i = -3; i < 4; i++) lock([[i*.026, .640, -.095, .026, .020], [i*.032, .50, -.112, .026, .018], [i*.034, .38, -.110, .020, .014], [i*.036+.008, .30-Math.abs(i)*.012, -.098, .002, .002]]);
  }
  if (o.beard) { b.ball([0, .530, .055], [.070, .052, .044], 10); for (const x of [-.045, -.015, .018, .046]) lock([[x, .540, .085, .024, .020], [x*.9, .495, .088, .018, .014], [x*.6, .455-Math.abs(x)*-.3, .074, .002, .002]]); b.both(s => lock([[s*.006, .572, .098, .014, .010], [s*.036, .562, .092, .012, .008], [s*.064, .548, .074, .002, .002]])); }
  // かぶりもの
  if (o.hat === 'lamp') { const R = []; for (const [y, e] of [[.668, .002], [.672, .007], [.690, .007], [.694, .002]]) R.push(Array.from({ length: 29 }, (_, n) => { const t = (n%28)/28*2*Math.PI, q = Math.sqrt(1-Math.pow((y-.650)/.092, 2)); return [Math.cos(t)*(.112*q+e), y, -Math.sin(t)*(.110*q+e)-.012]; })); b.grid(R, 15); b.flat = 1; b.tube([[.030, .688, .084, .026], [.030, .690, .112, .028]], 6, 16, 1); b.tube([[.030, .690, .110, .021], [.030, .690, .115, .021]], 13, 16, 1); b.flat = 0; }
  if (o.hat === 'cap') { b.ball([0, .698, -.012], [.126, .076, .124], 15); { const G = []; for (const [q, y] of [[0, .700], [.75, .702], [1, .694], [.75, .688], [0, .686]]) G.push(Array.from({ length: 25 }, (_, n) => { const t = (n%24)/24*2*Math.PI; return [Math.cos(t)*.098*q, y-.012*Math.pow(Math.cos(t)*q, 2), .110-Math.sin(t)*.074*q]; })); b.grid(G, 15); } b.ball([0, .774, -.012], [.013, .009, .013], 6); }
  if (o.hat === 'straw') { const R = [[.0, .755], [.055, .752], [.086, .728], [.096, .690], [.150, .682], [.196, .668], [.150, .674], [.09, .680]].map(([r, y]) => Array.from({ length: 25 }, (_, n) => { const t = (n%24)/24*2*Math.PI; return [Math.cos(t)*r, y+(r > .14 ? .012*Math.cos(t*2) : 0), Math.sin(t)*r-.012]; })); b.grid(R, 15); b.tube([[0, .690, -.012, .100], [0, .708, -.012, .096]], 6, 20, 1); }
  if (o.hat === 'turban') { b.ball([0, .694, -.014], [.120, .062, .112], 15); for (const y of [.672, .694, .716]) lock([[-.112, y, .02, .010, .012], [-.05, y+.012, .098, .014, .012], [.05, y+.016, .098, .014, .012], [.112, y, .02, .010, .012]], 15); b.ball([0, .700, .100], [.015, .020, .010], 13); }
  if (o.hat === 'crown') { b.tube([[0, .672, -.012, .113], [0, .700, -.012, .108]], 15, 22, 1); b.both(s => lock([[s*.06, .69, .06, .012, .012], [s*.12, .74, .04, .011, .011], [s*.15, .81, .02, .002, .002]], 6)); }
  if (hood) { const G = []; for (let i = 0; i <= 12; i++) { const a = i/12*Math.PI; G.push(Array.from({ length: 21 }, (_, n) => { const t = -.62+n/20*(Math.PI+1.24); return [Math.cos(t)*Math.sin(a)*.122, .622+Math.cos(a)*.128+(i < 2 ? .010 : 0), -Math.sin(t)*Math.sin(a)*.120-.006]; })); } b.grid(G, 15); b.grid(G.map(r => r.map(p => [p[0]*.96, .622+(p[1]-.622)*.96, p[2]*.96]).reverse()), 14); lock([[-.07, .715, .062, .020, .012], [-.03, .680, .092, .016, .010], [.018, .640, .100, .002, .002]]); lock([[.05, .715, .072, .020, .012], [.060, .680, .080, .014, .010], [.074, .635, .072, .002, .002]]); }
  }
  const headEnd = b.v.length; // ここまでが頭。あとで大きくする
  // 脚とくつ
  const sh = o.shorts, dress = o.skirt, tunic = o.tunic;
  if (tunic) tunicBody(b, lock); else {
  b.both(s => {
    const x = .043*w; if (sh || dress) { b.tube([[s*x, .30, 0, .034], [s*x, .20, .003, .026], [s*x, .12, 0, .022]], 9, 12, 3); if (sh) b.tube([[s*x*.9, .315, 0, .046*w], [s*x*1.02, .235, .002, .046*w], [s*x*1.02, .222, .002, .042*w]], 12, 12, 2); }
    else b.tube([[s*x*.9, .315, 0, .044*w], [s*x, .20, .004, .036*w], [s*x, .11, 0, .034*w]], 12, 12, 3);
    b.tube([[s*x, .150, 0, .036], [s*x, .080, -.002, .029], [s*x, .030, -.002, .031]], 14, 12, 3); b.tube([[s*x, .142, 0, .040], [s*x, .158, 0, .039]], 6, 12, 1); b.ball([s*x, .028, .030], [.034, .027, .050], 14); b.ball([s*x, .008, .020], [.037, .010, .062], 6);
  });
  // 胴: 服を重ねる
  b.flat = 1; b.tube([[0, .322, 0, .058*w, .046*w], [0, .345, 0, .055*w, .044*w], [0, .410, .002, .066*w, .050*w], [0, .455, 0, .066*w, .044*w], [0, .487, -.002, .034, .030]], 6, 16, 4); b.flat = 0; if (!dress) b.ball([0, .305, 0], [.064*w, .036, .050*w], 12);
  if (dress) { b.tube([[0, .165, 0, .128*w, .115*w], [0, .24, 0, .100*w, .088*w], [0, .335, 0, .062*w, .052*w], [0, .41, .002, .072*w, .056*w], [0, .460, 0, .070*w, .048*w]], 11, 20, 4); b.tube([[0, .163, 0, .131*w, .118*w], [0, .176, 0, .126*w, .113*w]], 6, 20, 1); if (o.apron) b.plate([[.108, .19], [.066, .33], [.066, .34], [.118, .19]], 0, .055, 6); }
  else { const J = [], y0 = o.coat ? .13 : .315, N = 7; // 前の開いた上着
    for (let i = 0; i <= N; i++) { const y = y0+(.470-y0)*i/N, f = i/N, g = (o.closed ? .06 : .34)+(o.coat ? (1-f)*.18 : 0), rx = (y > .44 ? .070 : .069+(o.coat ? Math.max(0, .31-y)*.34 : .002))*w, rz = (y > .44 ? .050 : .055+(o.coat ? Math.max(0, .31-y)*.30 : 0))*w; J.push(Array.from({ length: 25 }, (_, n) => { const t = -Math.PI/2+g+n/24*(2*Math.PI-2*g); return [Math.cos(t)*rx, y, -Math.sin(t)*rz]; })); }
    b.grid(J, 11); b.grid(J.map(r => r.map(p => [p[0]*.93, p[1], p[2]*.93]).reverse()), 15); b.tube([[0, .312, 0, .064*w, .052*w], [0, .332, 0, .062*w, .050*w]], 14, 16, 1); b.box?.(0, .310, .052*w, .026, .024, .010, 13); }
  b.both(s => {
    // 腕: 肩→ひじ→手首
    const B = o.big || 1; b.tube([[s*.058*w, .452, 0, .026*B], [s*.084*w, .425, 0, .028*B], [s*.098*w, .372, .002, .025*B], [s*.102*w, .345, .006, .026*B]], 11, 11, 3); if (o.sleeve) b.tube([[s*.100*w, .375, .003, .024*B], [s*.110*w, .300, .022, .026*B], [s*.111*w, .278, .028, .027*B]], 11, 11, 3); else { b.tube([[s*.101*w, .352, .005, .029*B], [s*.102*w, .338, .008, .028*B]], 6, 11, 1); b.tube([[s*.101*w, .355, .004, .019*B], [s*.109*w, .295, .024, .016*B]], 9, 10, 2); }
    b.tube([[s*.108*w, .300, .022, .021], [s*.111*w, .280, .028, .019]], 14, 10, 1); b.ball([s*.112*w, .258, .034], [.015, .023, .019], o.sleeve ? 9 : 14); b.tube([[s*.106*w, .264, .046, .008], [s*.100*w, .248, .056, .006]], o.sleeve ? 9 : 14, 7, 1); b.tube([[s*.112*w, .244, .036, .014, .016], [s*.110*w, .224, .042, .010, .013]], 9, 9, 1); });
  }
  if (o.scarf) { b.tube([[0, .468, -.002, .054, .048], [0, .486, 0, .058, .052], [0, .505, 0, .046, .042]], 6, 16, 3); lock([[.022, .480, -.050, .020, .008], [.040, .430, -.100, .026, .007], [.030, .370, -.115, .030, .006], [.052, .310, -.150, .022, .004]], 6); lock([[-.004, .480, -.050, .016, .008], [.004, .430, -.090, .022, .007], [-.008, .375, -.125, .018, .004]], 6); }
  if (o.pack) { b.ball([0, .395, -.092], [.064, .070, .042], 15); b.ball([0, .440, -.095], [.058, .026, .042], 14); b.ball([0, .372, -.128], [.036, .030, .016], 14); b.tube([[-.075, .458, -.095, .016], [.075, .458, -.095, .016]], 6, 10, 1); b.tube([[-.100, .300, -.135, .0075], [.085, .560, -.135, .0075]], 14, 8, 1); b.tube([[.020, .600, -.135, .004], [.055, .582, -.135, .012], [.088, .560, -.135, .015], [.118, .530, -.135, .011], [.140, .490, -.135, .003]], 6, 8, 3); b.both(s => b.tube([[s*.042, .470, -.040, .009], [s*.050, .474, .020, .009], [s*.052, .420, .052, .009], [s*.054, .350, .036, .009]], 14, 7, 3)); }
  if (o.pouch) { b.ball([.066*w, .300, .020], [.020, .024, .026], 14); b.ball([-.060*w, .298, .030], [.018, .020, .020], 15); } if (o.horn) { b.tube([[-.030, .43, .060, .005], [0, .395, .066, .005], [.030, .43, .060, .005]], 14, 6, 3); b.cone([0, .345, .078], [0, .405, .066], .024, 13, 10); }
  const h = o.tall || 1; // 等身: 頭を大きく、体を短くして約3.6頭身に
  for (let i = 0; i < b.v.length; i += 8) { if (i < headEnd) { b.v[i+1] = (b.v[i+1]+.08)*h; } else { b.v[i] *= 1.02; b.v[i+1] *= (o.tunic ? 1.185 : 1.16)*h; b.v[i+2] *= 1.02; } }
  const m = b.done({ hip: .34*h, quad: 2 }); persons.set(key, m); return m;
}
// 主人公: 作者のモデルに、作者の設定画をそのまま貼る。服の色は上着と靴のオレンジだけを変える
let heroM = null, heroImg = null; const heroT = {};
export async function loadHero() {
  const [r, img] = await Promise.all([fetch('models/hero.dat'), new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error('主人公の絵を読み込めませんでした')); i.src = 'tex/hero.jpg'; })]); if (!r.ok) throw new Error('主人公のモデルを読み込めませんでした');
  const dv = new DataView(await r.arrayBuffer()), n = dv.byteLength/16, d = new Float32Array(n*8);
  for (let i = 0; i < n; i++) { const o = i*16; for (let e = 0; e < 3; e++) { d[i*8+e] = dv.getUint16(o+e*2, true)/65535*2-1; d[i*8+3+e] = dv.getInt8(o+10+e)/127; } d[i*8+6] = dv.getUint16(o+6, true)/65535; d[i*8+7] = dv.getUint16(o+8, true)/65535; }
  heroM = { data: d, n, hip: .25, quad: 3 }; heroImg = img;
}
export const HERO_COLORS = [null, [52, 158, 138], [196, 52, 78], [122, 92, 190]]; // null=設定画どおり
export function hero(k = 0) {
  if (!heroT[k]) { const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(heroImg, 0, 0);
    const to = HERO_COLORS[k]; if (to) { const y0 = 335, h = 900, im = g.getImageData(0, y0, 2048, h), a = im.data; for (let i = 0; i < a.length; i += 4) { const R = a[i], G = a[i+1], B = a[i+2], s = (R-B)/(R+1); if (R > 120 && s > .60 && G < R*.72 && G > R*.28) { const l = R/249, m = Math.min(1, (s-.60)/.10); for (let e = 0; e < 3; e++) a[i+e] += (Math.min(255, to[e]*l)-a[i+e])*m; } } g.putImageData(im, 0, y0); }
    heroT[k] = { img: c }; }
  return { mesh: heroM, tex: heroT[k] };
}
let pick = null; export function pickaxe() { if (pick) return pick; const b = new Builder(); b.tube([[0, 0, 0, .013], [0, .22, 0, .012], [0, .44, 0, .014]], 11, 10, 2); b.tube([[0, .40, -.20, .003], [0, .432, -.11, .016], [0, .445, 0, .024], [0, .432, .11, .016], [0, .39, .21, .003]], 14, 10, 4); b.tube([[0, .405, 0, .019], [0, .475, 0, .019]], 15, 10, 1); return pick = b.done(); }
// ミミの服: 石色のチュニック、巻いた短パン、くしゅくしゅの靴下、ひもの長靴、アンモナイトの化石
function ammonite(b, x, y, z, r) { b.ball([x, y, z], [r, r, r*.5], 7); const P = []; for (let i = 0; i <= 30; i++) { const a = i/30*Math.PI*4.4, q = r*(.90-.80*i/30); P.push([x+Math.cos(a)*q, y+Math.sin(a)*q, z+r*(.28+.26*i/30), r*(.075-.035*i/30)]); } b.ref = [0, 0, 1]; b.tube(P, 14, 6, 1); for (let i = 0; i < 16; i++) { const a = i/16*6.283; b.tube([[x+Math.cos(a)*r*.55, y+Math.sin(a)*r*.55, z+r*.40, r*.07], [x+Math.cos(a)*r*.88, y+Math.sin(a)*r*.88, z+r*.24, r*.11], [x+Math.cos(a)*r*1.0, y+Math.sin(a)*r*1.0, z, r*.12]], 7, 7, 2); } b.ref = null; }
// 表情: [目の開き, まゆの角度, まゆの高さ, 下まぶたの上がり, 口角, 口の開き, 口の幅, 瞳の大きさ]
export const EXPR = {
  normal: [.97, .20, .000, .04, .62, .22, .200, 1.0], smile: [1.0, .34, .012, .16, .95, 1.0, .315, 1.0], angry: [.84, .80, -.030, .26, -.85, .50, .215, .94],
  surprise: [1.16, -.10, .070, .00, -.80, .95, .125, .84], trouble: [.88, -.60, .010, .08, -.75, .16, .165, .97], serious: [.86, .52, -.030, .12, .05, .00, .140, 1.0],
};
export const EXPR_NAME = { normal: '通常', smile: '笑顔', angry: '怒り', surprise: '驚き', trouble: '困り顔', serious: '真剣' };
// ミミの頭 v2。輪郭は [高さ, 半分の幅, 前, 後ろ, 正面の平たさ]
function mimiHead(b) {
  const P = [[.7205, .002, .000, -.004, 1], [.716, .034, .032, -.040, 1], [.702, .062, .059, -.068, 1], [.680, .083, .079, -.088, .96], [.652, .0955, .0905, -.099, .90], [.626, .1000, .0930, -.102, .85], [.604, .0995, .0915, -.099, .82], [.584, .0965, .0920, -.092, .82], [.566, .0905, .0925, -.080, .85], [.550, .0810, .0910, -.064, .89], [.536, .0675, .0890, -.046, .93], [.524, .0510, .0865, -.026, .97], [.5145, .0335, .0825, -.004, 1], [.5085, .0180, .0755, .020, 1], [.5065, .001, .062, .050, 1]];
  const cr = (i, t, e) => { const g = k => P[Math.max(0, Math.min(P.length-1, k))][e], [a, c, d, f] = [g(i-1), g(i), g(i+1), g(i+2)]; return .5*(2*c+(d-a)*t+(2*a-5*c+4*d-f)*t*t+(3*c-a-3*d+f)*t*t*t); }, G = [], NA = 72;
  const bump = (x, y, cx, cy, rx, ry) => Math.exp(-((x-cx)**2/(rx*rx)+(y-cy)**2/(ry*ry)));
  for (let i = 0; i < P.length-1; i++) for (let k = 0; k < 5; k++) { const t = k/5, y = cr(i, t, 0), w = Math.max(.001, cr(i, t, 1)), f = cr(i, t, 2), q = cr(i, t, 3), sq = cr(i, t, 4); G.push(Array.from({ length: NA+1 }, (_, n) => {
    const a = (n%NA)/NA*2*Math.PI, S = Math.sin(a), Cc = Math.cos(a), pw = v => Math.sign(v)*Math.pow(Math.abs(v), S > 0 ? sq : 1), x = pw(Cc)*w; let z = (f+q)/2+pw(S)*(f-q)/2;
    if (S > 0) z += .0075*bump(x, y, 0, .5780, .0085, .0095)+.0030*bump(x, y, 0, .5580, .030, .016)+.0032*(bump(x, y, .064, .572, .024, .018)+bump(x, y, -.064, .572, .024, .018))-.0034*(bump(x, y, .042, .606, .024, .018)+bump(x, y, -.042, .606, .024, .018))-.0016*bump(x, y, 0, .5405, .022, .005); // 鼻・口もと・ほお・目のくぼみ
    const j = Math.max(0, Math.min(1, (.570-y)/.060)); return [x, y+j*j*(3-2*j)*Math.max(0, .068-z)*.27, z]; })); }
  b.grid(G, 9);
  b.both(s => { b.ball([s*.102, .598, -.012], [.011, .023, .017], 9); b.ball([s*.108, .598, -.009], [.004, .013, .008], 7); }); b.tube([[0, .470, -.008, .022], [0, .550, -.008, .020]], 9, 14, 1);
  const O = [0, .626, -.006], A = [.1155, .1190, .1135], dir = (az, ph) => [Math.sin(az)*Math.sin(ph), Math.cos(ph), Math.cos(az)*Math.sin(ph)], on = (az, ph, k = 1) => dir(az, ph).map((v, i) => O[i]+v*A[i]*k), phi = y => Math.acos(Math.max(-1, Math.min(1, (y-O[1])/A[1]))), D = Math.PI/180;
  { const H = [], N = 24; for (let i = 0; i <= N+1; i++) H.push(Array.from({ length: 65 }, (_, n) => { const az = Math.PI/2-(n%64)/64*2*Math.PI, f = Math.cos(az), m = f > 0 ? 1.80+(1.10-1.80)*Math.pow(f, .55) : 1.80+.34*Math.pow(-f, .8), u = Math.min(i, N)/N; return on(az, .001+u*m, i > N ? .90 : 1); })); b.grid(H, 10); }
  // 頭にそう束。まず外へふくらみ、毛先でなめらかに曲がる。hook=毛先の曲がり(度)、lift=顔とのすき間
  const W7 = [.45, .84, 1, .95, .78, .54, .27, .02], T7 = [.5, .85, 1, 1, .86, .62, .34, .04];
  const strand = (a0, y0, a1, y1, w, { lift = .014, hook = 0, bend = 0, thick = .015 } = {}) => { const p0 = phi(y0), p1 = phi(y1), pts = []; for (let i = 0; i <= 7; i++) { const t = i/7, az = (a0+(a1-a0)*Math.pow(t, 1.15)+bend*Math.sin(t*Math.PI)+hook*t*t*t*t)*D, r = 1+(lift*Math.sin(Math.min(1, t*1.25)*Math.PI*.62)+.004*t)/.115; pts.push([...on(az, p0+(p1-p0)*t, r), Math.max(.0011, w*W7[i]), Math.max(.0011, thick*T7[i])]); } b.ref = dir((a0*.35+a1*.65)*D, (p0*.35+p1*.65)+.1); b.tube(pts, 10, 14, 5); b.ref = null; };
  // 大きな束(流れを作る)
  strand(-20, .738, -35, .628, .038, { lift: .019, hook: -11, bend: -3 }); strand(18, .739, 33, .630, .040, { lift: .019, hook: 12, bend: 3 }); strand(-3, .742, -4, .610, .033, { lift: .025, hook: 10, bend: -6 });
  // 中くらいの束
  strand(-38, .730, -60, .596, .030, { lift: .017, hook: -9, bend: -4 }); strand(39, .730, 60, .598, .030, { lift: .017, hook: 9, bend: 4 });
  // 小さな束(すき間を埋め、毛先に変化を付ける)
  strand(-14, .736, -17, .637, .013, { lift: .027, hook: 8, thick: .010 }); strand(12, .740, 14, .642, .016, { lift: .027, hook: 7, thick: .011 }); strand(-50, .722, -49, .618, .011, { lift: .023, hook: 9, thick: .009 });
  const free = (pts, n, k = 10) => { b.ref = n; b.tube(pts, k, 14, 6); b.ref = null; }, tip = .0011;
  // 耳の前の束: 外へふくらんで、毛先は内へ巻く
  b.both(s => {
    free([[s*.090, .692, .036, .011, .012], [s*.112, .652, .044, .020, .016], [s*.122, .604, .049, .021, .016], [s*.121, .556, .053, .016, .013], [s*.111, .515, .058, .0095, .008], [s*.096, .492, .064, tip, tip]], [s*.8, 0, .6]);
    free([[s*.108, .650, .024, .009, .010], [s*.125, .606, .026, .013, .011], [s*.129, .562, .028, .009, .009], [s*.139, .530, .031, tip, tip]], [s, 0, .25]);
    free([[s*.104, .656, .006, .011, .012], [s*.120, .608, .006, .016, .013], [s*.121, .566, .006, .011, .010], [s*.129, .536, .010, tip, tip]], [s, 0, .1]); });
  b.both(s => { for (const [a, y] of [[172, .578], [150, .574], [126, .584]]) strand(s*a, y, s*(100+(a-126)*.12), .708, .030, { lift: .006 }); for (const [a, e, y, k] of [[176, 170, .546, 6], [158, 148, .550, -8], [140, 136, .566, 7]]) strand(s*a, .602, s*e, y, .013, { lift: .005, hook: s*k, thick: .010 }); });
  // ツインテール: 結び目から丸くふくらみ、大小の束が外へはねる
  b.both(s => { b.ball([s*.096, .722, -.023], [.021, .031, .031], 11); b.ball([s*.103, .726, -.023], [.014, .028, .028], 11); const z = [0, 0, 1], F = (P, k) => free(P.map(([x, y, Z, w, h]) => [s*x, y, Z, w, h]), z, k);
    F([[.100, .724, -.023, .020, .021], [.121, .757, -.025, .036, .032], [.156, .771, -.026, .045, .037], [.192, .744, -.026, .043, .035], [.210, .696, -.024, .034, .028], [.216, .650, -.021, .023, .019], [.227, .614, -.018, .012, .010], [.250, .590, -.014, tip, tip]]);
    F([[.160, .760, -.014, .028, .026], [.206, .735, -.010, .030, .024], [.238, .692, -.006, .024, .019], [.258, .655, -.003, .015, .012], [.283, .641, .000, .008, .007], [.307, .660, .004, tip, tip]]);
    F([[.152, .734, -.004, .030, .024], [.173, .686, .003, .029, .022], [.177, .636, .008, .021, .016], [.170, .594, .011, .012, .009], [.150, .566, .014, tip, tip]]);
    F([[.165, .738, -.044, .030, .025], [.194, .682, -.052, .028, .021], [.198, .628, -.052, .018, .014], [.206, .588, -.049, .009, .008], [.228, .566, -.045, tip, tip]]);
    F([[.184, .766, -.026, .021, .020], [.226, .755, -.023, .021, .017], [.258, .733, -.019, .013, .011], [.279, .729, -.016, .007, .006], [.298, .748, -.012, tip, tip]]);
    F([[.196, .700, .002, .013, .012], [.222, .652, .007, .011, .009], [.238, .620, .010, .006, .005], [.257, .613, .012, tip, tip]]); F([[.150, .700, -.030, .014, .013], [.152, .650, -.032, .011, .010], [.144, .612, -.030, tip, tip]]);
    F([[.150, .774, -.034, .012, .012], [.172, .792, -.032, .008, .008], [.196, .794, -.028, tip, tip]]); });
  { const az = 31*D, ph = phi(.692), n = dir(az, ph), q = [Math.cos(az), 0, -Math.sin(az)], u = [n[1]*q[2]-n[2]*q[1], n[2]*q[0]-n[0]*q[2], n[0]*q[1]-n[1]*q[0]], c = on(az, ph, 1.225), at = (x, y, h = 0) => c.map((v, i) => v+q[i]*x+u[i]*y+n[i]*h);
    b.ref = n; b.tube([[...at(-.036, .004, -.004), .002, .002], [...at(-.024, .010), .0095, .008], [...at(0, .004, .003), .0125, .010], [...at(.024, .013), .0095, .008], [...at(.037, .012, -.004), .002, .002]], 6, 14, 6);
    b.tube([[0, .005, .002, .0165], [.001, -.012, .002, .0130], [.004, -.029, -.001, .0080], [.010, -.045, -.006, .0012]].map(([x, y, h, w]) => [...at(x, y, h), w, w*.66]), 6, 14, 6); b.ref = null; }
}
function tunicBody(b, lock) {
  b.both(s => { const x = .047;
    b.tube([[s*x, .30, 0, .036], [s*x, .20, .003, .028], [s*x, .10, 0, .024]], 9, 14, 3);
    b.flat = 1; b.tube([[s*x*.95, .315, 0, .048], [s*x*1.05, .182, .002, .050]], 12, 16, 2); b.tube([[s*x*1.05, .194, .002, .056], [s*x*1.05, .162, .002, .056]], 12, 16, 1); b.flat = 0;
    for (const [y, q] of [[.134, .034], [.120, .040], [.106, .039]]) b.ball([s*x, y, 0], [q, .015, q], 6); // 靴下
    b.tube([[s*x, .105, -.002, .041], [s*x, .070, -.002, .038], [s*x, .034, -.002, .041]], 14, 14, 3); b.ball([s*x*1.05, .040, .042], [.045, .034, .056], 14); b.ball([s*x*1.05, .034, .070], [.042, .028, .033], 14);
    b.flat = 1; b.tube([[s*x*1.03, .010, .022, .053, .080], [s*x*1.03, .026, .022, .055, .082]], 6, 22, 1); b.flat = 0; for (const z of [-.040, -.014, .030, .056, .082]) b.box(s*x*1.03, 0, z, z > .07 ? .050 : z < -.03 ? .066 : .092, .012, .017, 6);
    for (const [y, z] of [[.074, .050], [.092, .041]]) b.tube([[s*x-.024, y, z-.006, .0045], [s*x, y+.004, z+.004, .0045], [s*x+.024, y, z-.006, .0045]], 11, 6, 2);
    for (const q of [-1, 1]) lock([[s*x, .104, .044, .006, .005], [s*x+q*.028, .118, .050, .010, .005], [s*x+q*.034, .100, .052, .008, .005], [s*x+q*.004, .102, .048, .004, .004]], 11); });
  // チュニック: ひだのあるすそ
  const G = []; for (const [y, rx, rz, w] of [[.236, .134, .120, .012], [.252, .126, .112, .010], [.29, .096, .084, .006], [.330, .064, .053, 0], [.37, .064, .051, 0], [.42, .073, .056, 0], [.455, .070, .048, 0], [.480, .044, .036, 0]]) G.push(Array.from({ length: 41 }, (_, n) => { const t = (n%40)/40*2*Math.PI, f = 1+w/rx*Math.sin(t*7); return [Math.cos(t)*rx*f, y, -Math.sin(t)*rz*f]; })); b.grid(G, 11);
  const hem = (a, e) => b.grid([[.2342, .1355, .1215], [.2342+a, .1355-e, .1215-e]].map(([y, rx, rz]) => Array.from({ length: 41 }, (_, n) => { const t = (n%40)/40*2*Math.PI, f = 1+.0115/rx*Math.sin(t*7); return [Math.cos(t)*rx*f, y, -Math.sin(t)*rz*f]; })), 6); hem(.024, .0095);
  b.flat = 1; b.tube([[0, .322, 0, .070, .058], [0, .344, 0, .068, .056]], 14, 20, 1); b.flat = 0; b.box(0, .318, .055, .034, .030, .010, 6); b.box(0, .325, .058, .018, .016, .010, 14);
  b.box(-.082, .272, .038, .058, .060, .036, 14); b.box(-.082, .312, .040, .062, .026, .042, 14); ammonite(b, -.082, .322, .062, .012); b.ball([-.082, .303, .062], [.005, .005, .004], 6);
  // こはくの首かざり
  b.both(s => b.tube([[s*.030, .478, .030, .0035], [s*.026, .445, .054, .0035], [0, .408, .061, .0035]], 14, 6, 3)); b.cone([0, .386, .066], [0, .416, .062], .015, 7, 10); b.ball([0, .384, .066], [.0155, .0155, .012], 7); b.ball([.004, .390, .077], [.004, .005, .003], 13);
  // 袖・腕・手袋。右手に化石、左手は腰
  const arm = (P, up) => { const [A, E, H] = P, mix = (a, c, t) => a.map((v, i) => v+(c[i]-v)*t), c0 = mix(A, E, .45), c1 = mix(A, E, .72); b.tube([[...A, .027], [...c0, .031]], 11, 12, 2); b.flat = 1; b.tube([[...c0, .034], [...c1, .036]], 6, 14, 1); b.flat = 0; b.tube([[...c0, .020], [...E, .019], [...mix(E, H, .5), .017], [...mix(E, H, .8), .016]], 9, 11, 3); b.tube([[...mix(E, H, .66), .022], [...mix(E, H, .84), .022]], 14, 12, 1); b.ball(H, [.023, .024, .022], 14); for (let i = -1; i < 3; i++) b.tube(up ? [[H[0]+i*.010-.004, H[1]+.014, H[2]+.012, .0068], [H[0]+i*.011-.004, H[1]+.036, H[2]+.026, .0060]] : [[H[0]+.004, H[1]-.004+i*.009, H[2]+.016, .0068], [H[0]-.016, H[1]-.008+i*.009, H[2]+.020, .0060]], 9, 7, 1); };
  arm([[-.060, .452, 0], [-.132, .392, .022], [-.168, .470, .070]], 1); ammonite(b, -.172, .520, .078, .036);
  arm([[.060, .452, 0], [.142, .388, -.004], [.092, .336, .050]], 0);
}
export function personPal(c) { const h = i => hex(c[i]); return new Float32Array([h(2), h(2), h(2), h(6), h(6), h(6), h(6), hex(c[8] || '#a8483f'), hex('#3a2a26'), h(0), h(1), h(2), h(3), hex('#fff0a8'), h(4), h(5)].flat()); }
Builder.prototype.box = function (x, y, z, w, h, d, k, top = 1) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], lo = c.map(([a, e]) => [x+a*w/2, y, z+e*d/2]), hi = c.map(([a, e]) => [x+a*w/2*top, y+h, z+e*d/2*top]), q = (a, e, f, g, n) => { const v = p => [...p, ...n, k, .5+.5*n[1]]; this.tri(v(a), v(f), v(e)); this.tri(v(a), v(g), v(f)); }; const N = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]]; for (let i = 0; i < 4; i++) { const j = (i+1)%4; q(lo[i], lo[j], hi[j], hi[i], N[i]); } q(hi[0], hi[1], hi[2], hi[3], [0, 1, 0]); };
// 道(地面に重ねる帯)と道しるべ
export function road(lines, w) { const b = new Builder(), n = [0, 1, 0, 1, .5]; for (const L of lines) for (let i = 0; i < L.length; i++) { const [x, z] = L[i]; for (let k = 0; k < 14; k++) { const a = k/14*6.283, c = (k+1)/14*6.283; b.tri([x, 0, z, ...n], [x+Math.cos(c)*w, 0, z+Math.sin(c)*w, ...n], [x+Math.cos(a)*w, 0, z+Math.sin(a)*w, ...n]); } if (!i) continue; const [X, Z] = L[i-1], l = Math.hypot(x-X, z-Z) || 1, p = -(z-Z)/l*w, q = (x-X)/l*w; b.tri([X+p, 0, Z+q, ...n], [x+p, 0, z+q, ...n], [x-p, 0, z-q, ...n]); b.tri([X+p, 0, Z+q, ...n], [x-p, 0, z-q, ...n], [X-p, 0, Z-q, ...n]); } return b.done(); }
let posts = {}; export function signpost(shut) { const k = shut ? 1 : 0; if (posts[k]) return posts[k]; const b = new Builder(); for (const x of [-1.25, 1.25]) { b.box(x, 0, 0, .26, 1.25, .26, 11, .85); b.box(x, 1.25, 0, .36, .12, .36, 14, .8); b.ball([x, 1.48, 0], [.12, .14, .12], 13); } if (shut) { for (const y of [.35, .75]) b.box(0, y, 0, 2.4, .13, .08, 11); b.box(0, .38, .06, .5, .42, .05, 7); } return posts[k] = b.done(); }
// 街。色: 6=白壁 7=赤 9=青 10=黄 11=木 12=葉 13=明かり 14/15=石
export function town(R) {
  const b = new Builder(), solid = [], S = (x, z, r) => solid.push([x, z, r]);
  const roof = (x, y, z, w, h, d, k) => { const n = (a, c) => { const l = Math.hypot(a, c); return [0, a/l, c/l]; }, f = n(d/2, h), g = n(d/2, -h), v = (p, m) => [...p, ...m, k, .5+.5*m[1]], A = [x-w/2, y, z+d/2], B = [x+w/2, y, z+d/2], C = [x+w/2, y+h, z], D = [x-w/2, y+h, z], E = [x-w/2, y, z-d/2], F = [x+w/2, y, z-d/2]; for (const [p, q, r, s, m] of [[A, B, C, D, f], [F, E, D, C, g]]) { b.tri(v(p, m), v(q, m), v(r, m)); b.tri(v(p, m), v(r, m), v(s, m)); } b.tri(v(A, [-1, 0, 0]), v(D, [-1, 0, 0]), v(E, [-1, 0, 0])); b.tri(v(B, [1, 0, 0]), v(F, [1, 0, 0]), v(C, [1, 0, 0])); b.box(x, y+h-.05, z, w+.08, .1, .12, 11); };
  const lamp = (x, z) => { b.box(x, 0, z, .1, 1.25, .1, 11); b.ball([x, 1.36, z], [.13, .16, .13], 13); b.box(x, 1.5, z, .24, .06, .24, 11, .4); S(x, z, .15); };
  // 石積み、柱、2階、窓、花だんのある家
  const house = (x, z, w, k, two, ch) => { const h = two ? 1.75 : 1.1, d = 1.7; b.box(x, 0, z, w+.12, .22, d+.12, 14); b.box(x, .2, z, w, h-.2, d, 6); for (const q of [-1, 1]) for (const e of [-1, 1]) b.box(x+q*w/2, 0, z+e*d/2, .12, h, .12, 11); for (const y of two ? [.95, h-.1] : [h-.1]) b.box(x, y, z+d/2, w, .1, .08, 11); roof(x, h-.04, z, w+.5, .85, d+.7, k); b.box(x-w*.22, 0, z+d/2+.02, .46, .8, .06, 11); b.ball([x-w*.22+.15, .4, z+d/2+.07], [.03, .03, .02], 13);
    const win = (X, Y) => { b.box(X, Y, z+d/2+.02, .42, .4, .04, 11); b.box(X, Y+.05, z+d/2+.045, .32, .3, .03, 13); b.box(X, Y+.05, z+d/2+.06, .03, .3, .03, 11); b.box(X, Y-.09, z+d/2+.09, .46, .1, .14, 11); for (const f of [-.14, 0, .14]) b.ball([X+f, Y+.03, z+d/2+.10], [.06, .05, .05], f ? 7 : 12); }; win(x+w*.24, .42); if (two) { win(x+w*.24, 1.12); win(x-w*.24, 1.12); } if (ch) b.box(x+w*.3, h+.2, z-.25, .26, .8, .26, 14); for (let q = -w/2+.4; q < w/2; q += .7) S(x+q, z, .98); };
  // 工房: 大きな煙突と砥石
  house(-4, -3.8, 2.8, 7, false, false); b.box(-5.1, .9, -4.1, .5, 1.7, .5, 14, .8); b.ball([-5.1, 2.72, -4.1], [.17, .1, .17], 13); b.box(-2.2, 0, -2.5, .5, .28, .32, 15); b.ball([-2.2, .36, -2.5], [.2, .13, .15], 14); S(-2.2, -2.5, .3);
  // 道具屋の屋台
  for (const [x, z] of [[3, -2.7], [5, -2.7], [3, -3.9], [5, -3.9]]) b.box(x, 0, z, .1, 1.5, .1, 11); b.box(4, 0, -2.9, 2, .55, .4, 11); for (let i = 0; i < 6; i++) b.box(3.05+i*.38, 1.45, -3.2, .38, .1, 1.9, i%2 ? 6 : 9); [[3.3, 13], [3.7, 7], [4.1, 10], [4.5, 14], [4.8, 9]].forEach(([x, k]) => b.ball([x, .64, -2.9], [.12, .11, .12], k)); b.box(4, 0, -3.9, 2, 1.2, .08, 11); for (const x of [3.3, 4, 4.7]) S(x, -3.1, .75);
  // 依頼板
  b.box(-5.6, 0, 1.3, .1, 1.3, .1, 11); b.box(-4.6, 0, 1.3, .1, 1.3, .1, 11); b.box(-5.1, .45, 1.3, 1.1, .75, .06, 11); roof(-5.1, 1.24, 1.3, 1.5, .26, .5, 9); [[-5.4, .85], [-5.1, .72], [-4.8, .86], [-5.25, .55]].forEach(([x, y]) => b.box(x, y, 1.345, .2, .22, .02, 6)); S(-5.1, 1.3, .6);
  // 祭りの舞台と大太鼓
  b.box(4.9, 0, 2.6, 2.6, .3, 2.0, 11); b.tube([[4.9, .95, 2.25, .44], [4.9, .95, 2.75, .44]], 7, 18, 1); b.ball([4.9, .95, 3.02], [.38, .38, .06], 6); b.box(4.9, .3, 2.5, .7, .25, .4, 11); for (const x of [3.75, 6.05]) b.box(x, 0, 1.7, .1, 2.0, .1, 11); b.box(4.9, 1.9, 1.7, 2.8, .1, .12, 7); for (let i = 0; i < 5; i++) b.ball([3.9+i*.5, 1.7, 1.7], [.12, .15, .12], i%2 ? 13 : 7); for (const x of [4.2, 5.6]) for (const z of [2.1, 3.1]) S(x, z, .75);
  // 広場の噴水: 恐竜の骨の柱
  b.flat = 1; b.tube([[0, 0, -.8, .98], [0, .08, -.8, .98], [0, .10, -.8, .90], [0, .28, -.8, .90], [0, .30, -.8, .94], [0, .34, -.8, .94]], 14, 28, 1); b.tube([[0, .33, -.8, .80], [0, .352, -.8, .80]], 9, 28, 1); b.tube([[0, .3, -.8, .16], [0, .75, -.8, .10]], 14, 12, 2); b.flat = 0; for (let i = 0; i < 8; i++) { const a = i/8*6.283; b.tube([[Math.cos(a)*.30, .87, -.8+Math.sin(a)*.30, .014], [Math.cos(a)*.45, .82, -.8+Math.sin(a)*.45, .016], [Math.cos(a)*.54, .36, -.8+Math.sin(a)*.54, .022]], 9, 6, 4); } b.ball([0, .80, -.8], [.36, .07, .36], 14); b.ball([0, .86, -.8], [.28, .04, .28], 9); b.cone([0, .86, -.8], [.02, 1.35, -.8], .10, 13, 7); S(0, -.8, 1.0);
  // 家並み
  for (const h of [[-7.6, -4.2, 2.2, 9, 1, 1], [-3.2, -8.0, 2.4, 10, 1, 0], [-6.6, -8.6, 2.0, 7, 0, 1], [3.4, -8.2, 2.2, 7, 1, 1], [6.8, -7.4, 2.4, 9, 0, 1], [8.0, -3.9, 2.0, 10, 1, 0], [-8.2, 3.6, 2.2, 7, 1, 1], [-4.6, 6.0, 2.4, 9, 0, 1], [-8.0, 8.0, 2.0, 10, 0, 0], [8.6, 3.6, 2.2, 7, 0, 1], [4.4, 7.0, 2.4, 10, 1, 1], [8.0, 8.2, 2.0, 9, 1, 0], [0, 10.4, 3.0, 7, 1, 1], [-11.2, -4.0, 2.0, 10, 0, 1], [11.4, -4.2, 2.0, 7, 0, 0]]) house(...h);
  for (const [x, z] of [[-1.3, -3.6], [1.3, -5.6], [-1.3, -9.5], [1.3, -11.5], [6.6, .3], [10, -1.9], [-7, .3], [-10.4, -1.9], [-1.9, 3.4], [1.9, 5.6]]) lamp(x, z);
  // 樽・木箱・花だん
  for (const [x, z] of [[2.5, -3.6], [-2.4, -4.3], [6.4, -3.1], [-6.0, -3.0], [2.7, 6.4]]) { b.flat = 1; b.tube([[x, 0, z, .15], [x, .2, z, .20], [x, .42, z, .15]], 11, 14, 3); for (const y of [.09, .32]) b.tube([[x, y, z, .187], [x, y+.04, z, .187]], 14, 14, 1); b.flat = 0; b.box(x+.36, 0, z+.05, .34, .32, .34, 10); S(x+.15, z, .35); }
  for (let i = 0; i < 26; i++) { const a = i*2.4, d = 1.7+(i%3)*.12, x = Math.cos(a)*d, z = -.8+Math.sin(a)*d; if (Math.abs(x) < .75 || Math.abs(z+.8) < .75) continue; b.ball([x, .06, z], [.10, .08, .10], 12); b.ball([x, .15, z], [.045, .04, .045], [7, 10, 6][i%3]); }
  // 街を囲む木
  for (let i = 0; i < 46; i++) { const a = i/46*6.283, d = R+1.2+(i%3)*1.1, x = Math.cos(a)*d, z = Math.sin(a)*d, s = 1.15+(i*7%5)*.14; if ((Math.abs(x) < 2 && z < 0) || (Math.abs(z+.8) < 2)) continue; b.tube([[x, 0, z, .12*s], [x, .8*s, z, .08*s]], 11, 7, 1); b.ball([x, 1.25*s, z], [.68*s, .62*s, .68*s], 12); b.ball([x+.35*s, 1.0*s, z+.3*s], [.42*s, .38*s, .42*s], 12); }
  return { mesh: b.done(), solid };
}
