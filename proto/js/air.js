// 空気: 雪・葉・火の粉・雨・ほたるなどを、3D画面の上に重ねた2Dの画面に描く。時刻による色の変化もここ
const R = (a, b) => a+Math.random()*(b-a), T = Math.PI*2;
// 土地ごとの [種類, 数]。番号は data.js の SITES の順
const LAND = [['dust', 16], ['mist', 14], ['leaf', 16], ['snow', 52], ['ember', 30], ['star', 30], ['sand', 30], ['gleam', 16], ['rain', 70], ['petal', 14]];
export const phase = (h = new Date().getHours()) => h < 5 || h >= 19 ? 'night' : h < 7 ? 'dawn' : h < 16 ? 'day' : 'dusk';
export class Air {
  constructor(cv, tint) { this.cv = cv; this.g = cv.getContext('2d'); this.tint = tint; this.P = []; this.t = 0; this.bolt = 6; }
  set(land, sky, still) { // land: 'town' か番号か null / sky: 時刻の色を付けるか
    const ph = sky ? phase() : 'day', key = `${land}${ph}${still}`; if (key === this.key) return; this.key = key; this.tint.className = ph; this.night = ph === 'night'; this.P = []; this.px = undefined;
    let [k, n] = land === null ? ['', 0] : land === 'town' ? (this.night ? ['fly', 14] : ['petal', 11]) : LAND[land] || ['', 0]; if (still) n = 0; this.k = k; for (let i = 0; i < n; i++) this.P.push(this.make(k, 1)); if (k === 'mist' && !still) for (let i = 0; i < 8; i++) this.P.push(this.make('fly', 1));
    this.stars = this.night && sky ? Array.from({ length: 34 }, () => [Math.random(), Math.random()*.15, R(.6, 1.7), R(0, 6)]) : []; this.g.clearRect(0, 0, this.W || 0, this.H || 0);
  }
  make(k, any) { const W = innerWidth, H = innerHeight, p = { k, x: R(-20, W+20), y: any ? R(0, H) : -12, r: R(2, 4.5), a: R(0, T), s: R(.7, 1.3), q: R(0, T) }; if (k === 'ember' || k === 'star') p.y = any ? R(0, H) : H+10; if (k === 'sand' && !any) { p.x = W+40; p.y = R(H*.15, H); } if (k === 'mist') { p.r = R(70, 150); p.y = R(H*.15, H*.9); } return p; }
  size() { const d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; if (this.W !== W || this.H !== H || this.cv.width !== Math.round(W*d)) { this.W = W; this.H = H; this.cv.width = Math.round(W*d); this.cv.height = Math.round(H*d); this.g.setTransform(d, 0, 0, d, 0, 0); } }
  step(dt, cx, cz) { // cx, cz: 主人公の位置。歩くと、空気も後ろへ流れる
    this.size(); const g = this.g, { W, H } = this; if (!this.P.length && !this.stars.length) return; this.t += dt; const t = this.t, mx = this.px === undefined ? 0 : (this.px-cx)*46, mz = this.px === undefined ? 0 : (this.pz-cz)*34; this.px = cx; this.pz = cz; g.clearRect(0, 0, W, H);
    g.fillStyle = '#fff'; for (const [x, y, r, q] of this.stars) { g.globalAlpha = .45+.4*Math.sin(t*1.7+q); g.beginPath(); g.arc(x*W, y*H, r, 0, T); g.fill(); }
    for (let i = 0; i < this.P.length; i++) {
      const p = this.P[i], k = p.k; p.x += mx*p.s; p.y += mz*p.s; p.q += dt; g.save();
      if (k === 'snow') { p.y += 46*p.s*dt; p.x += Math.sin(p.q*1.3)*16*dt; g.globalAlpha = .85; g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, p.r*.8, 0, T); g.fill(); }
      else if (k === 'leaf' || k === 'petal') { p.y += 34*p.s*dt; p.x += (Math.sin(p.q*1.6)*30-12)*dt; g.translate(p.x, p.y); g.rotate(p.a+Math.sin(p.q*2)*.9); g.scale(1, .35+.5*Math.abs(Math.sin(p.q*1.9))); g.globalAlpha = .85; g.fillStyle = k === 'leaf' ? ['#8fc05a', '#5f9c48', '#d8c25a'][i%3] : ['#ffd9e2', '#fff', '#ffe8a8'][i%3]; g.beginPath(); g.ellipse(0, 0, p.r*1.7, p.r*.9, 0, 0, T); g.fill(); }
      else if (k === 'ember' || k === 'star') { p.y -= (k === 'ember' ? 42 : 17)*p.s*dt; p.x += Math.sin(p.q*2)*14*dt; g.globalAlpha = .35+.5*Math.abs(Math.sin(p.q*2.3)); g.fillStyle = k === 'ember' ? '#ff9a3c' : ['#c8b4ff', '#8ff0ff'][i%2]; g.beginPath(); g.arc(p.x, p.y, p.r*.62, 0, T); g.fill(); }
      else if (k === 'dust') { p.x -= 15*p.s*dt; p.y += Math.sin(p.q)*5*dt; g.globalAlpha = .34; g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(p.x, p.y, p.r*.7, 0, T); g.fill(); }
      else if (k === 'sand') { p.x -= 210*p.s*dt; p.y += Math.sin(p.q*3)*9*dt; g.globalAlpha = .30; g.strokeStyle = '#fff0cc'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x+24*p.s, p.y-2); g.stroke(); }
      else if (k === 'rain') { p.y += 660*p.s*dt; p.x -= 90*p.s*dt; g.globalAlpha = .34; g.strokeStyle = '#d5e4ff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x+2.6, p.y-19); g.stroke(); }
      else if (k === 'mist') { p.x += 9*p.s*dt; const c = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); c.addColorStop(0, 'rgba(232,246,240,.20)'); c.addColorStop(1, 'rgba(232,246,240,0)'); g.fillStyle = c; g.fillRect(p.x-p.r, p.y-p.r, p.r*2, p.r*2); }
      else if (k === 'fly' || k === 'gleam') { p.x += Math.sin(p.q*.9+p.a)*17*dt; p.y += Math.cos(p.q*.7+p.a)*13*dt; const v = Math.max(0, Math.sin(p.q*(k === 'fly' ? 1.5 : 2.4))), c = k === 'fly' ? '#e6ff8a' : '#ffffff'; g.fillStyle = c; g.globalAlpha = v*.25; g.beginPath(); g.arc(p.x, p.y, p.r*2.3, 0, T); g.fill(); g.globalAlpha = v*.95; g.beginPath(); g.arc(p.x, p.y, p.r*.6, 0, T); g.fill(); }
      g.restore(); const m = k === 'mist' ? p.r : 50; if (p.y > H+m || p.y < -m || p.x < -m || p.x > W+m) { if (mx || mz || k === 'mist' || k === 'fly' || k === 'gleam' || k === 'dust') { p.x = p.x < -m ? W+m*.8 : p.x > W+m ? -m*.8 : p.x; p.y = p.y < -m ? H+m*.8 : p.y > H+m ? -m*.8 : p.y; } else this.P[i] = this.make(k); }
    }
    g.globalAlpha = 1; if (this.k === 'rain' && (this.bolt -= dt) < .35) { g.fillStyle = `rgba(225,235,255,${Math.max(0, this.bolt > .2 ? (this.bolt-.2)*1.4 : this.bolt*1.1)})`; g.fillRect(0, 0, W, H); if (this.bolt <= 0) { this.bolt = R(7, 16); this.boom?.(); } }
  }
}
