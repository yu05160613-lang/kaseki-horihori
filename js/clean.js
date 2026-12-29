// クリーニング: 岩を削って骨を出す
import { sound, $ } from './fx.js';
const N = 200, TIME = 75;
function bones(sp, S) { // 体型データから骨格の絵を描く
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), o = sp.o || {}, p = sp.plan, u = S/100;
  g.lineCap = g.lineJoin = 'round'; g.scale(u, u); g.translate(50, 50); g.rotate(-.10); g.translate(-50, -50);
  const seg = (a, b, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); for (const q of [a, b]) { g.beginPath(); g.arc(...q, w*.78, 0, 7); g.fill(); } };
  const shape = pts => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); };
  g.strokeStyle = g.fillStyle = '#efe2c2';
  const nk = p === 'long' ? (o.neck || 1)*20 : p === 'swim' ? (o.neck ?? 1)*14 : p === 'quad' ? 0 : 9+(o.neck || .06)*40;
  const hx = p === 'long' ? 20 : 25, hy = Math.max(14, 47-nk), sp1 = []; // 左向き
  const C = [[hx+5, hy+2], [36, 46], [62, 44], [94, 56-(o.tail || .5)*8]];
  for (let i = 0; i <= 26; i++) { const t = i/26, m = 1-t; sp1.push([0, 1].map(e => m*m*m*C[0][e]+3*m*m*t*C[1][e]+3*m*t*t*C[2][e]+t*t*t*C[3][e])); }
  sp1.forEach((q, i) => { const r = 2.5-1.7*Math.max(0, (i-14)/12); g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fill(); if (i%2 && i < 22) { g.lineWidth = 1.2; g.beginPath(); g.moveTo(...q); g.lineTo(q[0]+.6, q[1]-4); g.stroke(); } });
  g.lineWidth = 1.3; g.beginPath(); sp1.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke();
  for (let i = 8; i < 16; i++) { const q = sp1[i], L = 17*Math.sin((i-6)/11*3.14)*(o.fat ? .75+.25*o.fat : 1); g.lineWidth = 1.7; g.beginPath(); g.moveTo(...q); g.quadraticCurveTo(q[0]-5, q[1]+L*.6, q[0]+1, q[1]+L); g.stroke(); }
  const S1 = sp1[8], H = sp1[17], G = 82;
  if (p === 'wing') { seg(S1, [44, 24], 2.3); seg([44, 24], [66, 13], 1.9); seg([66, 13], [92, 22], 1.4); seg(S1, [28, 66], 2); seg([28, 66], [46, 84], 1.6); seg([46, 84], [72, 90], 1.2); seg(H, [66, 66], 1.6); seg([66, 66], [62, 76], 1.3); }
  else if (p === 'swim') { for (const [q, d] of [[S1, -4], [H, 3]]) { seg(q, [q[0]+d, 64], 2.6); for (let i = -2; i < 3; i++) seg([q[0]+d+i*1.7, 67], [q[0]+d+i*4+5, 82-Math.abs(i)*2], 1.2); } }
  else {
    const leg = (q, k, w) => { seg(q, [q[0]-3*k, q[1]+(G-q[1])*.42], w); seg([q[0]-3*k, q[1]+(G-q[1])*.42], [q[0]+4*k, G-7], w*.8); for (let i = -1; i < 2; i++) seg([q[0]+4*k-1, G-6], [q[0]+4*k-6+i*3, G], w*.5); };
    leg(H, 1.2, 3.3); leg([H[0]+7, H[1]+1], .4, 2.8);
    if (p === 'quad' || p === 'long') { leg(S1, .5, 3); leg([S1[0]+7, S1[1]+1], -.3, 2.6); } else { const a = (o.arm || 1)*9; seg([S1[0], S1[1]+5], [S1[0]+2, S1[1]+7+a], 1.9); seg([S1[0]+2, S1[1]+7+a], [S1[0]-6, S1[1]+9+a*1.4], 1.5); for (let i = -1; i < 2; i++) seg([S1[0]-6, S1[1]+9+a*1.4], [S1[0]-9+i*2, S1[1]+12+a*1.4+(o.claw || 1)*2], .9); }
  }
  // 頭
  const k = Math.min(1.5, .75+(o.head || 1)*.4)*(p === 'long' ? .72 : 1), s2 = o.snout ?? (p === 'spino' ? 1.6 : 1), X = hx+4, Y = hy, h = (a, b) => [X+a*k, Y+b*k];
  if (o.frill) { shape(Array.from({ length: 14 }, (_, i) => { const a = -.4+i/13*2.6; return h(4+Math.cos(a-.6)*13*o.frill, -2-Math.sin(a+.2)*12*o.frill); }).concat([h(0, 4)])); }
  const jaw = p === 'duck' || p === 'quad' || p === 'long' ? 11 : 9+7*s2;
  shape([h(4, -5), h(-3, -7), h(-8, -4), h(-jaw, -.5), h(-jaw, 3), h(-5, 3), h(3, 4)]); shape([h(3, 5), h(-5, 5.2), h(-jaw+1, 5), h(-jaw+1, 7.2), h(-3, 9), h(3, 8)]);
  if (p === 'ther' || p === 'spino' || p === 'swim') for (let i = 0; i < 6; i++) { const x = -jaw+1+i*(jaw-4)/6; shape([h(x, 2), h(x+1.6, 2), h(x+.8, 5.4)]); }
  if (p === 'wing') shape([h(-6, -3), h(-26, 3), h(-6, 4)]);
  if (o.brow) { shape([h(-2, -6), h(2, -7), h(-13-5*o.brow, -12-5*o.brow)]); } if (o.nose) shape([h(-8, -3), h(-11, -1), h(-12, -7-5*o.nose)]); if (o.crest) shape([h(-3, -6), h(3, -4), h(14+7*o.crest, -10-4*o.crest)]); if (o.dome) { g.beginPath(); g.arc(...h(-1, -6), 5*k, 0, 7); g.fill(); } if (o.headhorn) shape([h(-3, -6), h(1, -7), h(-3, -11-5*o.headhorn)]); if (o.twin) shape([h(-9, -4), h(1, -6), h(-3, -14)]);
  const sl = p === 'spino' ? 1.1 : o.sail; if (sl) for (let i = 7; i < 19; i++) { const q = sp1[i]; seg(q, [q[0]+(i-13)*.6, q[1]-26*sl*Math.sin((i-6)/13*3.14)], 1); }
  if (o.spines) for (let i = 5; i < 20; i++) { const q = sp1[i]; shape([[q[0]-1, q[1]], [q[0]+1, q[1]], [q[0]+3, q[1]-9*o.spines]]); }
  if (o.plates) for (let i = 5; i < 23; i += 2) { const q = sp1[i], z = 13*o.plates*Math.sin((i-3)/22*3.14); shape([[q[0]-3, q[1]-3], [q[0]-3.5, q[1]-z*.6], [q[0], q[1]-z-2], [q[0]+3.5, q[1]-z*.6], [q[0]+3, q[1]-3]]); }
  if (o.armor) for (let i = 6; i < 23; i++) { const q = sp1[i]; g.beginPath(); g.arc(q[0], q[1]-4, 2.3, 0, 7); g.fill(); } if (o.club) { g.beginPath(); g.arc(...C[3], 5*o.club, 0, 7); g.fill(); } if (o.tailspike) for (const i of [23, 25]) seg(sp1[i], [sp1[i][0]+5, sp1[i][1]-10], 1);
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(...h(-2.5, -2.6), 1.9*k, 0, 7); g.fill(); g.beginPath(); g.arc(...h(-jaw+4, .3), .9*k, 0, 7); g.fill();
  return c;
}
export class Cleaning {
  constructor(root, sp, end) {
    this.sp = sp; this.end = end; this.t = TIME; this.tool = 'chisel'; this.dead = false; this.dmg = 0; this.scan = 3; this.scanT = 0; this.parts = [];
    root.innerHTML = `<div class="clean"><div class="chead"><b>化石クリーニング</b><span id="ctime"></span></div><div class="cbar"><i id="cb"></i><em></em></div><div class="cinfo"><span>出た骨 <b id="cp">0</b>%</span><span>キズ <b id="cd">0</b>%</span></div><canvas id="rock" width="600" height="600"></canvas><p id="ctip">黒い岩は「タガネ」、骨の近くは「ヤスリ」でやさしく。</p><div class="tools"><button data-t="chisel" class="sel">⛏<span>タガネ<small>タップで大きく</small></span></button><button data-t="file">🪥<span>ヤスリ<small>なぞって細かく</small></span></button><button data-t="scan">🔦<span>すかす<small>のこり <b id="cs">3</b></small></span></button></div><button id="cend" class="main">完成にする</button></div>`;
    this.cv = $('#rock', root); this.g = this.cv.getContext('2d'); this.root = root;
    this.bone = bones(sp, 600); const t = document.createElement('canvas'); t.width = t.height = N; const tg = t.getContext('2d', { willReadFrequently: true }); tg.drawImage(this.bone, 0, 0, N, N); const a = tg.getImageData(0, 0, N, N).data;
    this.mask = new Uint8Array(N*N); this.nb = 0; for (let i = 0; i < N*N; i++) if (a[i*4+3] > 120) { this.mask[i] = 1; this.nb++; }
    const seed = Math.random()*99, R = (x, y) => { const s = Math.sin(x*127.1+y*311.7+seed)*43758.5; return s-Math.floor(s); }, no = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x-i, g = y-j; f = f*f*(3-2*f); g = g*g*(3-2*g); return (R(i, j)*(1-f)+R(i+1, j)*f)*(1-g)+(R(i, j+1)*(1-f)+R(i+1, j+1)*f)*g; };
    this.d = new Float32Array(N*N); this.hard = new Uint8Array(N*N); this.gr = new Float32Array(N*N); this.hurt = new Uint8Array(N*N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y*N+x, h = no(x/26, y/26); this.gr[i] = no(x/4, y/4)*.6+R(x, y)*.4; this.hard[i] = no(x/17+40, y/17) > .72 ? 1 : 0; this.d[i] = 4.2+h*2.6+this.gr[i]*.7+(this.hard[i] ? 1.3 : 0); }
    this.rock = document.createElement('canvas'); this.rock.width = this.rock.height = N; this.rg = this.rock.getContext('2d'); this.im = this.rg.createImageData(N, N);
    this.crack = document.createElement('canvas'); this.crack.width = this.crack.height = 600; this.kg = this.crack.getContext('2d');
    this.dirty = true; root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t; sound.tap(); if (k === 'scan') { if (this.scan > 0 && this.scanT <= 0) { this.scan--; this.scanT = 2.5; $('#cs', root).textContent = this.scan; sound.ping(); } return; } this.tool = k; root.querySelectorAll('[data-t]').forEach(q => q.classList.toggle('sel', q === b)); });
    $('#cend', root).onclick = () => this.finish();
    const at = e => { const r = this.cv.getBoundingClientRect(); return [(e.clientX-r.left)/r.width*N, (e.clientY-r.top)/r.height*N]; }; let last = null;
    this.cv.onpointerdown = e => { e.preventDefault(); try { this.cv.setPointerCapture(e.pointerId); } catch { /* なし */ } last = at(e); this.use(...last, true); };
    this.cv.onpointermove = e => { if (!last || this.tool !== 'file') return; const p = at(e), L = Math.hypot(p[0]-last[0], p[1]-last[1]), n = Math.min(30, Math.floor(L/4)); if (!n) return; for (let i = 1; i <= n; i++) this.use(last[0]+(p[0]-last[0])*i/n, last[1]+(p[1]-last[1])*i/n); last = p; };
    this.cv.onpointerup = this.cv.onpointercancel = () => last = null; this.count();
  }
  use(X, Y) {
    if (this.dead) return; const ch = this.tool === 'chisel', r = ch ? 21 : 13, pw = ch ? 3.6 : .44; let bad = 0;
    for (let y = Math.max(0, Math.ceil(Y-r)); y <= Math.min(N-1, Y+r); y++) for (let x = Math.max(0, Math.ceil(X-r)); x <= Math.min(N-1, X+r); x++) {
      const q = Math.hypot(x-X, y-Y)/r; if (q > 1) continue; const i = y*N+x, f = 1-q*q*q; if (ch && this.mask[i] && this.d[i] <= .4 && q < .6 && !this.hurt[i]) { this.hurt[i] = 1; bad++; }
      this.d[i] = Math.max(0, this.d[i]-pw*f*(this.hard[i] && !ch ? .45 : 1)*(.8+.4*this.gr[i]));
    }
    this.dirty = true; ch ? sound.chip() : Math.random() < .3 && sound.brush();
    if (bad > 60) { sound.crack(); navigator.vibrate?.(40); const g = this.kg; g.save(); g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(70,35,25,.85)'; g.lineWidth = 3; for (let k = 0; k < 5; k++) { let a = Math.random()*6.28, x = X*3, y = Y*3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { a += Math.random()-.5; x += Math.cos(a)*9; y += Math.sin(a)*9; g.lineTo(x, y); } g.stroke(); } g.restore(); $('#ctip', this.root).textContent = '骨にキズが! 骨の上はヤスリを使おう。'; }
    if (ch) for (let k = 0; k < 9; k++) this.parts.push({ x: X*3, y: Y*3, vx: (Math.random()-.5)*420, vy: -Math.random()*330, r: 2+Math.random()*7, l: .6 });
  }
  count() { let c = 0, h = 0; for (let i = 0; i < N*N; i++) if (this.mask[i]) { if (this.d[i] <= .4) c++; h += this.hurt[i]; } this.pc = Math.min(100, c/this.nb*102); this.dmg = h/this.nb*100; $('#cp', this.root).textContent = Math.floor(this.pc); $('#cd', this.root).textContent = Math.round(this.dmg); $('#cb', this.root).style.width = this.pc+'%'; }
  frame(dt) {
    if (this.dead) return; this.t -= dt; this.scanT -= dt; $('#ctime', this.root).textContent = '⏱ '+Math.max(0, Math.ceil(this.t));
    if (this.dirty) {
      const D = this.im.data, d = this.d, B = [[92, 68, 58], [150, 104, 72], [186, 140, 92], [118, 92, 84]];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y*N+x, h = d[i], n = (d[y > 1 ? i-2*N : i]-h)+(d[x > 1 ? i-2 : i]-h), L = Math.max(.5, Math.min(1.5, 1-n*.22+(this.gr[i]-.5)*.30)), b = this.hard[i] ? [70, 62, 72] : B[Math.min(3, h/1.7|0)], j = i*4; D[j] = b[0]*L; D[j+1] = b[1]*L; D[j+2] = b[2]*L; D[j+3] = h <= 0 ? 0 : Math.min(255, 70+h*420); }
      this.rg.putImageData(this.im, 0, 0); this.dirty = false; this.count(); if (this.pc >= 98) { this.finish(); return; }
    }
    const g = this.g; g.globalAlpha = 1; g.fillStyle = '#4d372c'; g.fillRect(0, 0, 600, 600); g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 12; g.shadowOffsetY = 6; g.drawImage(this.bone, 0, 0); g.restore();
    g.drawImage(this.crack, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(this.rock, 0, 0, 600, 600);
    if (this.scanT > 0) { g.globalAlpha = Math.min(1, this.scanT)*.55; g.drawImage(this.bone, 0, 0); g.globalAlpha = 1; }
    g.fillStyle = '#b98b60'; this.parts = this.parts.filter(p => { p.l -= dt; p.vy += 1500*dt; p.x += p.vx*dt; p.y += p.vy*dt; g.fillRect(p.x, p.y, p.r, p.r); return p.l > 0; });
    if (this.t <= 0) this.finish();
  }
  finish() { if (this.dead) return; this.dead = true; this.count(); const q = Math.max(0, Math.round(this.pc-this.dmg*1.2)); this.end({ ok: q >= 50, q: Math.min(100, q) }); }
}
export const boneArt = bones;
