// クリーニング: 岩を削って骨を出す
import { sound, $ } from './fx.js'; import { ROCK } from './data.js';
const N = 200, TIME = 75;
function bones(sp, S, part) { // 部位だけを描き、画面いっぱいに合わせる
  if (part === 'amber' || part === 'gem') return stone(S, part);
  const T = 240, t = raw(sp, T, part, [T/100, 0, 0]), a = t.getContext('2d').getImageData(0, 0, T, T).data; let x0 = T, y0 = T, x1 = 0, y1 = 0;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) if (a[(y*T+x)*4+3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const z = Math.min(3.4, T*.84/Math.max(x1-x0, y1-y0, 1)), u = S/100*z, q = S/T; return raw(sp, S, part, [u, S/2-(x0+x1)/2*q*z, S/2-(y0+y1)/2*q*z]);
}
function stone(S, k) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.scale(S/100, S/100); const am = k === 'amber', r = g.createRadialGradient(42, 38, 3, 50, 50, 36); r.addColorStop(0, am ? '#ffe79a' : '#e9fbff'); r.addColorStop(1, am ? '#d9771e' : '#3aa6d8'); g.fillStyle = r; g.beginPath(); const P = am ? [[50, 14], [74, 24], [84, 50], [70, 78], [44, 86], [20, 68], [17, 40], [30, 20]] : [[30, 22], [70, 22], [88, 44], [50, 88], [12, 44]]; if (am) { g.moveTo(62, 19); P.forEach((p, i) => { const n = P[(i+1)%8]; g.quadraticCurveTo(...(i ? p : [50, 14]), (p[0]+n[0])/2, (p[1]+n[1])/2); }); } else P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); g.strokeStyle = '#fff9'; g.lineWidth = 1.5; if (!am) for (const l of [[12, 44, 88, 44], [30, 22, 38, 44], [70, 22, 62, 44], [38, 44, 50, 88], [62, 44, 50, 88]]) { g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke(); } return c; }
function raw(sp, S, part, tf) { // 体型データから骨格の絵を描く
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), o = sp.o || {}, p = sp.plan, on = k => part === undefined || part === k;
  g.lineCap = g.lineJoin = 'round'; g.translate(tf[1], tf[2]); g.scale(tf[0], tf[0]); g.translate(50, 50); g.rotate(-.10); g.translate(-50, -50);
  const seg = (a, b, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); for (const q of [a, b]) { g.beginPath(); g.arc(...q, w*.78, 0, 7); g.fill(); } };
  const shape = pts => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); };
  g.strokeStyle = g.fillStyle = '#efe2c2';
  const nk = p === 'long' ? (o.neck || 1)*20 : p === 'swim' ? (o.neck ?? 1)*14 : p === 'quad' ? 0 : 9+(o.neck || .06)*40;
  const hx = p === 'long' ? 20 : 25, hy = Math.max(14, 47-nk), sp1 = []; // 左向き
  const C = [[hx+5, hy+2], [36, 46], [62, 44], [94, 56-(o.tail || .5)*8]];
  for (let i = 0; i <= 26; i++) { const t = i/26, m = 1-t; sp1.push([0, 1].map(e => m*m*m*C[0][e]+3*m*m*t*C[1][e]+3*m*t*t*C[2][e]+t*t*t*C[3][e])); }
  if (on(1)) { sp1.forEach((q, i) => { const r = 2.5-1.7*Math.max(0, (i-14)/12); g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fill(); if (i%2 && i < 22) { g.lineWidth = 1.2; g.beginPath(); g.moveTo(...q); g.lineTo(q[0]+.6, q[1]-4); g.stroke(); } });
  g.lineWidth = 1.3; g.beginPath(); sp1.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke();
  for (let i = 8; i < 16; i++) { const q = sp1[i], L = 17*Math.sin((i-6)/11*3.14)*(o.fat ? .75+.25*o.fat : 1); g.lineWidth = 1.7; g.beginPath(); g.moveTo(...q); g.quadraticCurveTo(q[0]-5, q[1]+L*.6, q[0]+1, q[1]+L); g.stroke(); } }
  const S1 = sp1[8], H = sp1[17], G = 82;
  if (p === 'wing') { if (on(2)) { seg(S1, [44, 24], 2.3); seg([44, 24], [66, 13], 1.9); seg([66, 13], [92, 22], 1.4); seg(S1, [28, 66], 2); seg([28, 66], [46, 84], 1.6); seg([46, 84], [72, 90], 1.2); } if (on(3)) { seg(H, [66, 66], 1.6); seg([66, 66], [62, 76], 1.3); } }
  else if (p === 'swim') { for (const [q, d, k] of [[S1, -4, 2], [H, 3, 3]]) { if (!on(k)) continue; seg(q, [q[0]+d, 64], 2.6); for (let i = -2; i < 3; i++) seg([q[0]+d+i*1.7, 67], [q[0]+d+i*4+5, 82-Math.abs(i)*2], 1.2); } }
  else {
    const leg = (q, k, w) => { seg(q, [q[0]-3*k, q[1]+(G-q[1])*.42], w); seg([q[0]-3*k, q[1]+(G-q[1])*.42], [q[0]+4*k, G-7], w*.8); for (let i = -1; i < 2; i++) seg([q[0]+4*k-1, G-6], [q[0]+4*k-6+i*3, G], w*.5); };
    if (on(3)) { leg(H, 1.2, 3.3); leg([H[0]+7, H[1]+1], .4, 2.8); }
    if (on(2)) {
    if (p === 'quad' || p === 'long') { leg(S1, .5, 3); leg([S1[0]+7, S1[1]+1], -.3, 2.6); } else { const a = (o.arm || 1)*9; seg([S1[0], S1[1]+5], [S1[0]+2, S1[1]+7+a], 1.9); seg([S1[0]+2, S1[1]+7+a], [S1[0]-6, S1[1]+9+a*1.4], 1.5); for (let i = -1; i < 2; i++) seg([S1[0]-6, S1[1]+9+a*1.4], [S1[0]-9+i*2, S1[1]+12+a*1.4+(o.claw || 1)*2], .9); }
    }
  }
  // 頭
  const k = Math.min(1.5, .75+(o.head || 1)*.4)*(p === 'long' ? .72 : 1), s2 = o.snout ?? (p === 'spino' ? 1.6 : 1), X = hx+4, Y = hy, h = (a, b) => [X+a*k, Y+b*k];
  const jaw = p === 'duck' || p === 'quad' || p === 'long' ? 11 : 9+7*s2;
  if (on(0)) { if (o.frill) { shape(Array.from({ length: 14 }, (_, i) => { const a = -.4+i/13*2.6; return h(4+Math.cos(a-.6)*13*o.frill, -2-Math.sin(a+.2)*12*o.frill); }).concat([h(0, 4)])); }
  shape([h(4, -5), h(-3, -7), h(-8, -4), h(-jaw, -.5), h(-jaw, 3), h(-5, 3), h(3, 4)]); shape([h(3, 5), h(-5, 5.2), h(-jaw+1, 5), h(-jaw+1, 7.2), h(-3, 9), h(3, 8)]);
  if (p === 'ther' || p === 'spino' || p === 'swim') for (let i = 0; i < 6; i++) { const x = -jaw+1+i*(jaw-4)/6; shape([h(x, 2), h(x+1.6, 2), h(x+.8, 5.4)]); }
  if (p === 'wing') shape([h(-6, -3), h(-26, 3), h(-6, 4)]);
  if (o.brow) { shape([h(-2, -6), h(2, -7), h(-13-5*o.brow, -12-5*o.brow)]); } if (o.nose) shape([h(-8, -3), h(-11, -1), h(-12, -7-5*o.nose)]); if (o.crest) shape([h(-3, -6), h(3, -4), h(14+7*o.crest, -10-4*o.crest)]); if (o.dome) { g.beginPath(); g.arc(...h(-1, -6), 5*k, 0, 7); g.fill(); } if (o.headhorn) shape([h(-3, -6), h(1, -7), h(-3, -11-5*o.headhorn)]); if (o.twin) shape([h(-9, -4), h(1, -6), h(-3, -14)]);
  }
  if (on(1)) { const sl = p === 'spino' ? 1.1 : o.sail; if (sl) for (let i = 7; i < 19; i++) { const q = sp1[i]; seg(q, [q[0]+(i-13)*.6, q[1]-26*sl*Math.sin((i-6)/13*3.14)], 1); }
  if (o.spines) for (let i = 5; i < 20; i++) { const q = sp1[i]; shape([[q[0]-1, q[1]], [q[0]+1, q[1]], [q[0]+3, q[1]-9*o.spines]]); }
  if (o.plates) for (let i = 5; i < 23; i += 2) { const q = sp1[i], z = 13*o.plates*Math.sin((i-3)/22*3.14); shape([[q[0]-3, q[1]-3], [q[0]-3.5, q[1]-z*.6], [q[0], q[1]-z-2], [q[0]+3.5, q[1]-z*.6], [q[0]+3, q[1]-3]]); }
  if (o.armor) for (let i = 6; i < 23; i++) { const q = sp1[i]; g.beginPath(); g.arc(q[0], q[1]-4, 2.3, 0, 7); g.fill(); } if (o.club) { g.beginPath(); g.arc(...C[3], 5*o.club, 0, 7); g.fill(); } if (o.tailspike) for (const i of [23, 25]) seg(sp1[i], [sp1[i][0]+5, sp1[i][1]-10], 1); }
  if (on(0)) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(...h(-2.5, -2.6), 1.9*k, 0, 7); g.fill(); g.beginPath(); g.arc(...h(-jaw+4, .3), .9*k, 0, 7); g.fill(); }
  return c;
}
export class Cleaning {
  constructor(root, sp, rock, up, end) {
    const whole = rock.kind === 'big' || rock.kind === 'flip'; this.k = rock.kind; this.r = rock.r || 0; this.up = up; this.sp = sp; this.end = end; this.t = TIME+(rock.kind === 'big' ? 40 : rock.kind === 'flip' ? 50 : 0)+(up.clock || 0)*8; this.fi = 0; this.tool = 'chisel'; this.dead = false; this.dmg = 0; this.scan = 3; this.scanT = 0; this.parts = [];
    root.innerHTML = `<div class="clean"><div class="chead"><b>${rock.r ? `${'★'.repeat(rock.r)} 未鑑定の化石` : `${ROCK[rock.kind][0]} ${ROCK[rock.kind][1]}`}</b><span id="ctime"></span></div><div class="cbar"><i id="cb"></i><em></em></div><div class="cinfo"><span>出た骨 <b id="cp">0</b>%</span><span>キズ <b id="cd">0</b>%</span></div><canvas id="rock" width="600" height="600"></canvas><p id="ctip">黒い岩は「タガネ」、骨の近くは「ヤスリ」でやさしく。</p><div class="tools"><button data-t="chisel" class="sel">⛏<span>タガネ<small>タップで大きく</small></span></button><button data-t="file">🪥<span>ヤスリ<small>なぞって細かく</small></span></button><button data-t="scan">🔦<span>すかす<small>のこり <b id="cs">3</b></small></span></button></div>${rock.kind === 'flip' ? '<button id="cflip">🔄 裏返す(おもて)</button>' : ''}<button id="cend" class="main">完成にする</button></div>`;
    this.cv = $('#rock', root); this.g = this.cv.getContext('2d'); this.root = root;
this.faces = (rock.kind === 'flip' ? [0, 1] : [0]).map(fi => { this.bone = bones(sp, 600, rock.kind === 'amber' || rock.kind === 'gem' ? rock.kind : whole ? undefined : rock.part); if (fi) { const m = document.createElement('canvas'); m.width = m.height = 600; const q = m.getContext('2d'); q.translate(600, 0); q.scale(-1, 1); q.drawImage(this.bone, 0, 0); this.bone = m; }
    const t = document.createElement('canvas'); t.width = t.height = N; const tg = t.getContext('2d', { willReadFrequently: true }); tg.drawImage(this.bone, 0, 0, N, N); const a = tg.getImageData(0, 0, N, N).data;
    this.mask = new Uint8Array(N*N); this.nb = 0; for (let i = 0; i < N*N; i++) if (a[i*4+3] > 120) { this.mask[i] = 1; this.nb++; }
    const seed = Math.random()*99, R = (x, y) => { const s = Math.sin(x*127.1+y*311.7+seed)*43758.5; return s-Math.floor(s); }, no = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x-i, g = y-j; f = f*f*(3-2*f); g = g*g*(3-2*g); return (R(i, j)*(1-f)+R(i+1, j)*f)*(1-g)+(R(i, j+1)*(1-f)+R(i+1, j+1)*f)*g; };
    this.d = new Float32Array(N*N); this.hard = new Uint8Array(N*N); this.gr = new Float32Array(N*N); this.hurt = new Uint8Array(N*N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y*N+x, h = no(x/26, y/26); this.gr[i] = no(x/4, y/4)*.6+R(x, y)*.4; this.hard[i] = no(x/17+40, y/17) > .72 ? 1 : 0; this.d[i] = 4.2+h*2.6+this.gr[i]*.7+(this.hard[i] ? 1.3 : 0); }
    const { bone, mask, nb, d, hard, gr, hurt } = this, crack = document.createElement('canvas'); crack.width = crack.height = 600; return { bone, mask, nb, d, hard, gr, hurt, crack, pc: 0, dmg: 0 }; });
    this.rock = document.createElement('canvas'); this.rock.width = this.rock.height = N; this.rg = this.rock.getContext('2d'); this.im = this.rg.createImageData(N, N);
    this.face(0); const fb = $('#cflip', root); if (fb) fb.onclick = () => { sound.brush(); this.count(); this.face(1-this.fi); this.count(); fb.textContent = `🔄 裏返す(${this.fi ? 'うら' : 'おもて'})`; };
    root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t; sound.tap(); if (k === 'scan') { if (this.scan > 0 && this.scanT <= 0) { this.scan--; this.scanT = 2.5; $('#cs', root).textContent = this.scan; sound.ping(); } return; } this.tool = k; root.querySelectorAll('[data-t]').forEach(q => q.classList.toggle('sel', q === b)); });
    $('#cend', root).onclick = () => this.finish();
    const at = e => { const r = this.cv.getBoundingClientRect(); return [(e.clientX-r.left)/r.width*N, (e.clientY-r.top)/r.height*N]; }; let last = null;
    this.cv.onpointerdown = e => { e.preventDefault(); try { this.cv.setPointerCapture(e.pointerId); } catch { /* なし */ } last = at(e); this.use(...last, true); };
    this.cv.onpointermove = e => { if (!last || this.tool !== 'file') return; const p = at(e), L = Math.hypot(p[0]-last[0], p[1]-last[1]), n = Math.min(30, Math.floor(L/4)); if (!n) return; for (let i = 1; i <= n; i++) this.use(last[0]+(p[0]-last[0])*i/n, last[1]+(p[1]-last[1])*i/n); last = p; };
    this.cv.onpointerup = this.cv.onpointercancel = () => last = null; this.count();
  }
  face(i) { const f = this.faces[this.fi]; f.pc = this.pc || 0; f.dmg = this.dmg || 0; this.fi = i; Object.assign(this, this.faces[i]); this.kg = this.crack.getContext('2d'); this.dirty = true; }
  use(X, Y) {
    if (this.dead) return; const ch = this.tool === 'chisel', z = this.k === 'big' ? .68 : 1, r = (ch ? 21 : 13)*z, pw = ch ? 3.6+(this.up.chisel || 0)*.6 : .44+(this.up.file || 0)*.09; let bad = 0;
    for (let y = Math.max(0, Math.ceil(Y-r)); y <= Math.min(N-1, Y+r); y++) for (let x = Math.max(0, Math.ceil(X-r)); x <= Math.min(N-1, X+r); x++) {
      const q = Math.hypot(x-X, y-Y)/r; if (q > 1) continue; const i = y*N+x, f = 1-q*q*q; if (ch && this.mask[i] && this.d[i] <= .4 && q < .6 && !this.hurt[i]) { this.hurt[i] = 1; bad++; }
      this.d[i] = Math.max(0, this.d[i]-pw*f*(this.hard[i] && !ch ? .45 : 1)*(.8+.4*this.gr[i]));
    }
    this.dirty = true; ch ? sound.chip() : Math.random() < .3 && sound.brush();
    if (bad > 60*z*z) { sound.crack(); navigator.vibrate?.(40); const g = this.kg; g.save(); g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(70,35,25,.85)'; g.lineWidth = 3; for (let k = 0; k < 5; k++) { let a = Math.random()*6.28, x = X*3, y = Y*3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { a += Math.random()-.5; x += Math.cos(a)*9; y += Math.sin(a)*9; g.lineTo(x, y); } g.stroke(); } g.restore(); $('#ctip', this.root).textContent = '骨にキズが! 骨の上はヤスリを使おう。'; }
    if (ch) for (let k = 0; k < 9; k++) this.parts.push({ x: X*3, y: Y*3, vx: (Math.random()-.5)*420, vy: -Math.random()*330, r: 2+Math.random()*7, l: .6 });
  }
  count() { let c = 0, h = 0; for (let i = 0; i < N*N; i++) if (this.mask[i]) { if (this.d[i] <= .4) c++; h += this.hurt[i]; } this.pc = Math.min(100, c/this.nb*102); this.dmg = h/this.nb*100; $('#cp', this.root).textContent = Math.floor(this.pc); $('#cd', this.root).textContent = Math.round(this.dmg); $('#cb', this.root).style.width = this.pc+'%'; }
  frame(dt) {
    if (this.dead) return this.shine(dt); this.t -= dt; this.scanT -= dt; $('#ctime', this.root).textContent = '⏱ '+Math.max(0, Math.ceil(this.t));
    if (this.dirty) {
      const D = this.im.data, d = this.d, B = [[[92, 68, 58], [150, 104, 72], [186, 140, 92], [118, 92, 84]], [[92, 80, 70], [141, 122, 102], [196, 174, 146], [120, 104, 92]], [[52, 76, 118], [70, 122, 186], [134, 186, 232], [62, 104, 164]], [[128, 84, 34], [206, 142, 44], [244, 200, 96], [176, 118, 40]]][this.r]; // ガチャの化石は、レア度で岩の色がちがう
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y*N+x, h = d[i], n = (d[y > 1 ? i-2*N : i]-h)+(d[x > 1 ? i-2 : i]-h), L = Math.max(.5, Math.min(1.5, 1-n*.22+(this.gr[i]-.5)*.30)), b = this.hard[i] ? [70, 62, 72] : B[Math.min(3, h/1.7|0)], j = i*4; D[j] = b[0]*L; D[j+1] = b[1]*L; D[j+2] = b[2]*L; D[j+3] = h <= 0 ? 0 : Math.min(255, 70+h*420); }
      this.rg.putImageData(this.im, 0, 0); this.dirty = false; this.count(); if (this.pc >= 98) { const o = this.faces.length > 1 && this.faces[1-this.fi]; if (!o || o.pc >= 98) { this.finish(); return; } this.faces[this.fi].pc = this.pc; }
    }
    const g = this.g; g.globalAlpha = 1; g.fillStyle = '#4d372c'; g.fillRect(0, 0, 600, 600); g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 12; g.shadowOffsetY = 6; g.drawImage(this.bone, 0, 0); g.restore();
    g.drawImage(this.crack, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(this.rock, 0, 0, 600, 600);
    if (this.scanT > 0) { g.globalAlpha = Math.min(1, this.scanT)*.55; g.drawImage(this.bone, 0, 0); g.globalAlpha = 1; }
    g.fillStyle = '#b98b60'; this.parts = this.parts.filter(p => { p.l -= dt; p.vy += 1500*dt; p.x += p.vx*dt; p.y += p.vy*dt; g.fillRect(p.x, p.y, p.r, p.r); return p.l > 0; });
    if (this.t <= 0) this.finish();
  }
  finish() { if (this.dead) return; this.dead = true; this.count(); const f = this.faces[this.fi]; f.pc = this.pc; f.dmg = this.dmg; const q = Math.max(0, Math.round(this.faces.reduce((s, f) => s+f.pc-f.dmg*1.2, 0)/this.faces.length)); this.res = { ok: this.r > 0 || q >= 50, q: Math.min(100, q) }; this.fin = 0; this.root.querySelectorAll('button').forEach(b => b.disabled = true); if (this.res.ok) { sound.ping(); setTimeout(() => sound.found(), 350); } else sound.crack(); }
  shine(dt) { // できあがり: 残った岩がくずれ落ちて、骨が光る
    if (this.fin === undefined) return; const t = this.fin += dt, g = this.g, ok = this.res.ok, k = Math.min(1, t/.55); g.globalAlpha = 1; g.fillStyle = '#4d372c'; g.fillRect(0, 0, 600, 600); g.save(); if (ok) { const r = g.createRadialGradient(300, 300, 20, 300, 300, 330); r.addColorStop(0, `rgba(255,214,120,${.75*k})`); r.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 600, 600); } g.shadowColor = ok ? 'rgba(255,240,190,.95)' : 'rgba(0,0,0,.6)'; g.shadowBlur = ok ? 10+26*k : 12; g.drawImage(this.bone, 0, 0); g.restore(); g.drawImage(this.crack, 0, 0);
    g.globalAlpha = 1-k; g.drawImage(this.rock, 0, 90*k*k, 600, 600); g.globalAlpha = 1; if (ok && t > .3) { const x = -200+(t-.3)*1500; g.save(); g.globalCompositeOperation = 'source-atop'; g.globalCompositeOperation = 'overlay'; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x+90, 0); g.lineTo(x-90, 600); g.lineTo(x-180, 600); g.fill(); g.restore(); for (let i = 0; i < 7; i++) { const q = (t*1.4+i*.31)%1, a = i*2.4+1, X = 300+Math.cos(a)*(110+i*22), Y = 300+Math.sin(a)*(90+i*24), s = 15*Math.sin(q*3.14); g.fillStyle = '#fff'; g.beginPath(); for (let n = 0; n < 8; n++) { const b = n*.785, l = n%2 ? s*.28 : s; g.lineTo(X+Math.cos(b)*l, Y+Math.sin(b)*l); } g.fill(); } }
    if (t > 1.15) { this.fin = undefined; this.end(this.res); } }
}
