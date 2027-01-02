// バトルの光・火花・しぶき。3D画面の上に重ねた2Dの画面に描く
const R = (a, b) => a+Math.random()*(b-a), C = { F: ['#ffd84a', '#ff7a2a', '#e5311d'], W: ['#e8fbff', '#62cdf7', '#2a7fd0'], G: ['#f1ffb0', '#8fdc4a', '#3f9a45'], N: ['#ffffff', '#d9a8ff', '#8a5cf0'] };
export class Vfx {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.P = []; this.size(); }
  size() { const d = Math.min(2, devicePixelRatio || 1); this.W = innerWidth; this.H = innerHeight; if (this.cv.width !== Math.round(this.W*d)) { this.cv.width = Math.round(this.W*d); this.cv.height = Math.round(this.H*d); this.g.setTransform(d, 0, 0, d, 0, 0); } }
  add(o) { if (this.P.length < 420) this.P.push({ t: 0, life: .5, vx: 0, vy: 0, g: 0, a: 1, r: 4, rot: 0, vr: 0, ...o }); }
  sparks(x, y, type, n = 16, pw = 1) { const c = C[type]; for (let i = 0; i < n; i++) { const a = R(0, 6.283), v = R(90, 420)*pw; this.add({ k: 'spark', x, y, vx: Math.cos(a)*v, vy: Math.sin(a)*v-60, g: 520, life: R(.25, .6), r: R(2, 5)*pw, c: c[i%3] }); } }
  chips(x, y, n = 10, pw = 1) { for (let i = 0; i < n; i++) this.add({ k: 'chip', x: x+R(-14, 14), y, vx: R(-190, 190)*pw, vy: R(-380, -120)*pw, g: 900, life: R(.5, .9), r: R(3, 8)*pw, rot: R(0, 6), vr: R(-9, 9), c: ['#8a6a4a', '#b08a5c', '#5d4534'][i%3] }); for (let i = 0; i < n/2; i++) this.add({ k: 'dust', x: x+R(-30, 30), y: y+R(-4, 10), vx: R(-90, 90)*pw, vy: R(-50, -8), life: R(.5, 1), r: R(14, 34)*pw, c: '#f0dfbd', a: .38 }); }
  motes(x, y, type, n = 14) { // 属性ごとの飛びちり方: 火の粉・しぶき・葉・星
    const c = C[type]; for (let i = 0; i < n; i++) this.add({ k: { F: 'ember', W: 'drop', G: 'leaf', N: 'star' }[type], x: x+R(-40, 40), y: y+R(-20, 20), vx: R(-140, 140), vy: type === 'F' ? R(-240, -60) : R(-300, -40), g: type === 'F' ? -60 : type === 'G' ? 160 : 620, life: R(.6, 1.1), r: R(3, 8), rot: R(0, 6), vr: R(-7, 7), c: c[i%3] }); }
  ring(x, y, type, r = 90, flat = 0) { this.add({ k: 'ring', x, y, r, flat, life: .42, c: C[type][1] }); this.add({ k: 'ring', x, y, r: r*.66, flat, life: .32, c: '#fff' }); }
  slash(x, y, type, n = 1, size = 110) { for (let i = 0; i < n; i++) this.add({ k: 'slash', x: x+(i-(n-1)/2)*24, y: y+R(-8, 8), r: size*R(.85, 1.1), rot: -.9+R(-.15, .15), life: .28+i*.05, c: C[type][1], wait: i*.05 }); }
  fang(x, y, type, size = 70) { this.add({ k: 'fang', x, y, r: size, life: .36, c: C[type][1] }); }
  lines(type) { this.add({ k: 'lines', life: .75, c: C[type][0], seed: R(0, 99) }); }
  flash(c = '#fff', a = .55, life = .18) { this.add({ k: 'flash', c, a, life }); }
  rise(x, y, c = '#a8f08a', n = 12) { for (let i = 0; i < n; i++) this.add({ k: 'ember', x: x+R(-46, 46), y: y+R(0, 40), vy: R(-150, -60), life: R(.6, 1.1), r: R(3, 6), c }); }
  step(dt) {
    this.size(); const g = this.g; g.clearRect(0, 0, this.W, this.H); if (!this.P.length) return;
    for (const p of this.P) {
      if (p.wait > 0) { p.wait -= dt; continue; } p.t += dt; const q = p.t/p.life; if (q >= 1) continue; p.vy += p.g*dt; p.x += p.vx*dt; p.y += p.vy*dt; p.rot += p.vr*dt; const o = 1-q; g.globalAlpha = p.a*Math.min(1, o*1.8); g.fillStyle = g.strokeStyle = p.c; g.save(); if (p.x !== undefined) g.translate(p.x, p.y);
      if (p.k === 'spark') { g.lineWidth = p.r*o; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-p.vx*.055, -p.vy*.055); g.stroke(); }
      else if (p.k === 'chip') { g.rotate(p.rot); g.beginPath(); g.moveTo(-p.r, -p.r*.6); g.lineTo(p.r*.8, -p.r*.8); g.lineTo(p.r, p.r*.7); g.lineTo(-p.r*.6, p.r); g.fill(); }
      else if (p.k === 'dust') { g.globalAlpha = p.a*o; g.beginPath(); g.arc(0, 0, p.r*(.6+q), 0, 7); g.fill(); }
      else if (p.k === 'ember' || p.k === 'drop') { g.beginPath(); g.arc(0, 0, p.r*(p.k === 'ember' ? o : 1), 0, 7); g.fill(); if (p.k === 'drop') { g.fillStyle = '#fff'; g.beginPath(); g.arc(-p.r*.3, -p.r*.3, p.r*.3, 0, 7); g.fill(); } }
      else if (p.k === 'leaf') { g.rotate(p.rot); g.beginPath(); g.ellipse(0, 0, p.r*1.5, p.r*.6, 0, 0, 7); g.fill(); }
      else if (p.k === 'star') { g.rotate(p.rot); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i*.785, r = i%2 ? p.r*.4 : p.r*1.4; g.lineTo(Math.cos(a)*r, Math.sin(a)*r); } g.fill(); }
      else if (p.k === 'ring') { const e = 1-Math.pow(o, 3); g.scale(1, p.flat ? .36 : 1); g.lineWidth = 13*o; g.beginPath(); g.arc(0, 0, p.r*e, 0, 7); g.stroke(); }
      else if (p.k === 'slash') { const e = Math.min(1, q*3); g.rotate(p.rot); g.scale(1, .32); for (const [w, c] of [[1, p.c], [.5, '#fff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(-p.r, 0); g.quadraticCurveTo(0, -34*w*o*2, -p.r+2*p.r*e, 0); g.quadraticCurveTo(0, 34*w*o*2, -p.r, 0); g.fill(); } }
      else if (p.k === 'fang') { const e = Math.max(0, 1-q*3.2), n = 5; for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.strokeStyle = p.c; g.lineWidth = 4; for (let i = 0; i < n; i++) { const x = (i-(n-1)/2)*p.r*.36, h = p.r*(.62-.10*Math.abs(i-2)), y = s*(p.r*.62*e+4); g.beginPath(); g.moveTo(x-p.r*.16, y+s*h); g.lineTo(x, y); g.lineTo(x+p.r*.16, y+s*h); g.closePath(); g.stroke(); g.fill(); } } }
      else if (p.k === 'lines') { g.setTransform(g.getTransform()); const cx = this.W/2, cy = this.H*.45, L = Math.hypot(cx, cy)*1.2; g.globalAlpha = .55*Math.min(1, q*6)*Math.min(1, o*3); for (let i = 0; i < 46; i++) { const a = i*.1366+Math.sin(i*7+p.seed+Math.floor(p.t*22))*.05, r0 = L*(.50+.22*Math.abs(Math.sin(i*3.7+Math.floor(p.t*22)))), w = .010+.012*Math.abs(Math.sin(i*5)); g.beginPath(); g.moveTo(cx+Math.cos(a)*r0, cy+Math.sin(a)*r0); g.lineTo(cx+Math.cos(a-w)*L, cy+Math.sin(a-w)*L); g.lineTo(cx+Math.cos(a+w)*L, cy+Math.sin(a+w)*L); g.fill(); } }
      else if (p.k === 'flash') { g.globalAlpha = p.a*o; g.fillRect(0, 0, this.W, this.H); }
      g.restore();
    }
    g.globalAlpha = 1; this.P = this.P.filter(p => p.t < p.life);
  }
}
