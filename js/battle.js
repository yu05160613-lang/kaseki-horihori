// 3対3の陣形バトル。全員の「熱」を分けあい、前衛・後衛と間合いを変えながら戦う
import { artItem, artOf } from './rig.js'; import { M } from './gl.js'; import { dinoMesh, palette, reso } from './models.js';
import { get, skills, stat, adv, TYPES, FX, RANGE, trait, supText, nSkills } from './data.js'; import { sound, $, wait } from './fx.js';
const GLOW = { N: [.45, .3, .7], W: [.2, .4, .6], G: [.2, .45, .2], F: [.6, .25, .1] }, CAP = 16;
export function actor(sp) { return { sp, pal: palette(sp.c), glow: sp.glow ? GLOW[sp.type].map(x => x*sp.glow*1.6) : [0, 0, 0] }; }
export class Battle {
  constructor(app, root, team, foes, o, end) {
    Object.assign(this, { app, root, o, end, t: 0, over: false, busy: true, shake: 0, sel: null, tgt: null });
    const mk = (u, foe) => { const s = stat(u), sp = get(u.id), b = o.boss && foe && sp.id === o.boss ? 1.2 : 1, [eh, ea] = (foe && o.ease) || [1, 1]; return { u, sp, nm: u.nick || sp.n, foe, max: s.hp*b*eh, hp: s.hp*b*eh, atk: s.atk*ea, def: s.def, tr: trait(sp), sk: skills(sp).slice(0, nSkills(u)), a: actor(sp), px: 0, pz: 0, set: false, lx: 0, lz: 0, up: 0, fl: 0, al: 1, guard: 0, back: 0, down: 0, did: false }; };
    this.side = [team.map(u => mk(u, false)), foes.map(u => mk(u, true))]; this.form = [1, foes.length > 2 && !o.boss ? 2 : 1]; this.heat = o.heat ? [...o.heat] : [6, 6];
    if (o.boss) { const k = this.side[1].findIndex(q => q.sp.id === o.boss); this.side[1].unshift(...this.side[1].splice(k, 1)); }
    root.innerHTML = `<div class="bat"><div class="chips foe" id="c1"></div><div class="log" id="blog"></div><div id="ring" class="ring hide"><i></i><b>タップ!</b></div><div id="pops"></div><div class="bot"><div class="hbar"><b id="hh"></b><span id="ff"></span></div><div class="chips" id="c0"></div><div class="cmds" id="cmds"></div></div></div>`;
    this.place(1); this.intro();
  }
  live(i) { return this.side[i].filter(q => q.hp > 0); }
  front(i) { return this.live(i).slice(0, this.form[i]); }
  back(i) { return this.live(i).slice(this.form[i]); }
  isFront(q) { return this.front(+q.foe).includes(q); }
  // 後衛の応援。前衛が2体なら半分ずつ
  mod(q, k) { if (!this.isFront(q)) return 1; const i = +q.foe, n = this.front(i).length; let m = q.sp.core && k === 'def' ? 1+.8*this.live(i).filter(b => b.sp.reso).length : 1; for (const b of this.back(i)) if (b.tr.sup[0] === 'own' && b.tr.sup[1] === k) m += b.tr.sup[2]/n; for (const b of this.back(1-i)) if (b.tr.sup[0] === 'foe' && b.tr.sup[1] === k) m += b.tr.sup[2]/n; return Math.max(.4, m); }
  dist(a, b) { return (this.isFront(a) ? 0 : 1)+(this.isFront(b) ? 0 : 1); }
  rng(a, b) { return [1.25, 1, .7][Math.abs(a.tr.range-this.dist(a, b))]; }
  rate(a, b) { return adv(a.sp.type, b.sp.type)*this.rng(a, b); }
  say(s) { const e = $('#blog', this.root); if (e) e.textContent = s; }
  place(k) { [0, 1].forEach(i => { const L = this.live(i), f = this.front(i), b = this.back(i), d = i ? -1 : 1; L.forEach(q => { const fr = f.includes(q), g = fr ? f : b, n = g.length, j = g.indexOf(q), x = n > 1 ? (j-.5)*1.16 : (!fr ? .55*d : 0), z = (fr ? .62 : 1.62)*d; q.px += (x-q.px)*k; q.pz += (z-q.pz)*k; }); }); }
  hud() {
    [0, 1].forEach(i => { $('#c'+i, this.root).innerHTML = this.side[i].map((q, k) => { const T = TYPES[q.sp.type], fr = this.isFront(q); return `<button data-k="${k}" class="${q.hp <= 0 ? 'ko' : fr ? 'fr' : ''} ${this.sel === q || this.tgt === q ? 'sel' : ''} ${q.did && !i ? 'did' : ''}"><em style="background:${T.c}">${T.n}</em><b>${q.nm}</b><span class="hp"><i style="width:${Math.max(0, q.hp/q.max*100)}%;${q.hp/q.max < .3 ? 'background:#ef5a4a' : ''}"></i></span><small>${q.hp <= 0 ? 'たおれた' : `${fr ? '前衛' : '後衛'} ${Math.ceil(q.hp)}${q.guard ? '🛡' : ''}${q.back ? '↩' : ''}${q.down ? '⬇' : ''}${q.sp.core && this.live(1).some(b => b.sp.reso) ? '🛡共鳴中' : ''}`}</small></button>`; }).join(''); $('#c'+i, this.root).querySelectorAll('button').forEach(b => b.onclick = () => this.chip(i, this.side[i][+b.dataset.k])); });
    $('#hh', this.root).textContent = `🔥 熱 ${this.heat[0]}/${CAP}`; $('#ff', this.root).textContent = `相手 🔥${this.heat[1]}`;
  }
  chip(i, q) { if (this.busy || q.hp <= 0) return; sound.tap(); if (i) { this.tgt = q; } else this.sel = q; this.menu(); }
  async intro() { this.hud(); this.say(this.o.boss ? `${this.side[1][0].nm}があらわれた!` : `${this.o.name}が勝負をしかけてきた!`); sound.roar(); this.shake = this.o.boss ? .5 : .2; await wait(1300); if (this.over) return; const sp = i => this.side[i].reduce((s, q) => s+q.tr.spd, 0)/this.side[i].length, first = sp(0) >= sp(1); this.say(first ? 'こちらが先手!' : '相手のほうがすばやい!'); await wait(800); if (this.over) return; first ? this.begin() : this.foe(); }
  begin() { this.side[0].forEach(q => { q.did = false; q.guard = q.back = 0; }); this.sel = this.front(0)[0]; this.tgt = this.front(1)[0]; this.busy = false; this.menu(); }
  menu() {
    const F = this.live(1); if (!F.includes(this.tgt)) this.tgt = this.front(1)[0]; if (this.sel.hp <= 0) this.sel = this.front(0)[0]; const c = this.sel, e = this.tgt, r = this.rng(c, e), ad = adv(c.sp.type, e.sp.type); this.hud();
    this.say(`${c.nm} → ${e.nm}`); const box = $('#cmds', this.root), n = this.live(0).length;
    box.innerHTML = `<p class="mt"><span class="${ad > 1.05 ? 'g' : ad < .95 ? 'b' : ''}">相性${ad > 1.05 ? '◎' : ad < .95 ? '△' : '○'}</span> <span class="${r > 1 ? 'g' : r < 1 ? 'b' : ''}">間合い${r > 1 ? '◎' : r < 1 ? '△' : '○'}</span> 得意:${RANGE[c.tr.range]}<br>後衛の応援: ${supText(c.tr.sup)}</p>`+c.sk.map((s, i) => `<button data-s="${i}" class="${this.o.sig === i ? 'sig' : ''}" ${s.c > this.heat[0] || c.did ? 'disabled' : ''}><b>${s.n}</b><small>🔥${s.c} 威力${s.p}${s.e ? '<br>'+FX[s.e] : ''}</small></button>`).join('')+(c.sk.length < 3 ? `<button disabled><b>???</b><small>部位をそろえると使える</small></button>` : '')+(c.sk.length < 2 ? '<button disabled><b>???</b></button>' : '')+`<button class="sub" data-x="rot" ${n < 2 || this.heat[0] < 1 ? 'disabled' : ''}><b>↻ 回す</b><small>🔥1</small></button><button class="sub" data-x="form" ${n < 3 || this.heat[0] < 1 ? 'disabled' : ''}><b>${this.form[0] === 1 ? '二枚岩へ' : '一本槍へ'}</b><small>🔥1 ${this.form[0] === 1 ? '前衛2' : '前衛1'}</small></button><button class="sub end" data-x="end"><b>番を終える</b><small>熱を残す</small></button>`;
    box.querySelectorAll('button').forEach(b => b.onclick = async () => {
      if (this.busy) return; sound.tap(); const x = b.dataset.x; if (x === 'end') return this.foe(); this.busy = true;
      if (x) { this.heat[0]--; this.shift(0, x); await wait(350); } else { box.innerHTML = ''; c.did = true; await this.attack(c, e, c.sk[+b.dataset.s]); if (this.over || await this.check()) return; }
      const ready = this.live(0).filter(q => !q.did && q.sk[0].c <= this.heat[0]); if (!ready.length) { await wait(250); return this.over || this.foe(); } if (c.did) this.sel = ready[0]; this.busy = false; this.menu();
    });
  }
  shift(i, x) { if (x === 'form') this.form[i] = 3-this.form[i]; else { const L = this.live(i); L.push(L.shift()); this.side[i] = [...L, ...this.side[i].filter(q => q.hp <= 0)]; } sound.tone(300, .2, 'triangle', .2, 520); this.hud(); }
  async foe() {
    this.busy = true; this.sel = this.tgt = null; $('#cmds', this.root).innerHTML = ''; this.side[1].forEach(q => { q.did = false; q.guard = q.back = 0; }); this.say('相手の番'); this.hud(); await wait(600);
    for (let k = 0; k < 3 && !this.over; k++) {
      const L = this.live(1), T = this.live(0); if (this.heat[1] > 3 && L.length > 1 && L[0].hp/L[0].max < .35 && Math.random() < .5) { this.heat[1]--; this.shift(1, 'rot'); this.say('相手は陣形を回した!'); await wait(700); }
      let best = null; for (const q of L) if (!q.did) for (const s of q.sk) if (s.c <= this.heat[1]) for (const t of T) { const v = s.p*this.rate(q, t)*(this.isFront(t) ? 1 : .8)*(.6+Math.random()*.8); if (!best || v > best.v) best = { v, q, s, t }; }
      if (!best || (k && Math.random() < .35)) break; best.q.did = true; await this.attack(best.q, best.t, best.s); if (this.over || await this.check()) return; await wait(250);
    }
    if (this.over) return; this.heat = this.heat.map(h => Math.min(CAP, h+5)); this.begin();
  }
  ring(def) { // 輪が的に重なる瞬間にタップ
    return new Promise(res => {
      const el = $('#ring', this.root), T = def ? 760 : 900; el.className = 'ring'+(def ? ' def' : ''); $('b', el).textContent = def ? 'まもれ!' : 'タップ!'; const t0 = performance.now(); let done = false;
      const fin = v => { if (done) return; done = true; removeEventListener('pointerdown', tap, true); el.className = 'ring hide'; if (v > 0) { this.pop(v > .85 ? 'かんぺき!' : v > .4 ? 'いいぞ!' : 'おしい', 50, 44, 'tm'); sound.tone(500+v*600, .12, 'triangle', .3); } res(v); };
      const tap = () => { const d = Math.abs(performance.now()-t0-T*.78)/T; fin(d < .055 ? 1 : d < .14 ? .6 : .15); };
      const step = () => { if (done) return; if (this.over) return fin(0); const p = (performance.now()-t0)/T; if (p >= 1) return fin(0); $('i', el).style.transform = `scale(${1+(.78-p)*2.2})`; requestAnimationFrame(step); };
      addEventListener('pointerdown', tap, true); step();
    });
  }
  pop(s, x, y, c = '') { const e = document.createElement('b'); e.className = 'pop '+c; e.textContent = s; e.style.left = x+'%'; e.style.top = y+'%'; $('#pops', this.root)?.append(e); setTimeout(() => e.remove(), 1000); }
  async tween(ms, f) { const t0 = performance.now(); return new Promise(r => { const s = () => { const p = Math.min(1, (performance.now()-t0)/ms); f(p); p < 1 && !this.over ? requestAnimationFrame(s) : r(); }; s(); }); }
  async attack(c, d, s) {
    const i = +c.foe; this.heat[i] -= s.c; this.sel = c; this.tgt = d; this.hud(); this.say(`${c.nm}の「${s.n}」!`); if (s.c >= 6) { this.play(c, 'roar', 1.1); sound.roar(); this.cine = 1; await wait(500); } else await wait(260);
    const r = await this.ring(i === 1); if (this.over) return; const T = s.e === 'all' ? this.front(1-i) : [d], dx = d.px-c.px, dz = (d.pz-c.pz)*(1-.75/Math.max(.8, Math.abs(d.pz-c.pz)));
    if (s.c >= 6) { this.play(c, 'slash', 1.12); await wait(artOf(c.sp) ? 300 : 0); } else this.play(c, s.c >= 4 ? 'charge' : 'bite', .76); if (this.over) return;
    await this.tween(150, p => { c.lx = -dx*.08*p; c.lz = -dz*.1*p; }); await this.tween(170, p => { const v = -.09+1.09*p*p; c.lx = dx*v; c.lz = dz*v; });
    let sum = 0; T.forEach((e, k) => { const R = this.rate(c, e), ad = adv(c.sp.type, e.sp.type); let dm = s.p*(c.atk*this.mod(c, 'atk')/(e.def*this.mod(e, 'def')*(e.down ? .72 : 1)))*R*(.94+Math.random()*.12)*(i ? (1-.4*r)*.68 : (1+.4*r)*.95)*(1+.07*(c.u.lv-1)); if (e.guard) dm *= .5; if (e.back) dm *= .7; if (e.down) e.down--; dm = Math.max(1, Math.round(dm)); e.hp = Math.max(0, e.hp-dm); sum += dm; if (e.back && e.hp > 0) { e.back = 0; const rb = Math.max(1, Math.round(dm*.9)); c.hp = Math.max(0, c.hp-rb); this.pop(rb, 50+c.px*26, i ? 30 : 50, 'big'); this.say(`${e.nm}がはね返した!`); } this.pop(dm, 50+e.px*26, i ? 50 : 30, R > 1.2 ? 'big' : ''); if (!k) { if (ad > 1.05) this.say('相性バツグン!'); else if (this.rng(c, e) < 1) this.say('間合いが合わない…'); } });
    T.forEach(e => e.hp > 0 && this.play(e, 'hurt', .6)); sound.hit(s.c/5); navigator.vibrate?.(s.c*8); this.shake = .12+s.c*.05; this.hud(); const lx = c.lx, lz = c.lz; await this.tween(260, p => { c.lx = lx*(1-p); c.lz = lz*(1-p); T.forEach(e => { e.lz = (i ? 1 : -1)*.2*Math.sin(p*3.14); e.fl = 1-p; }); }); c.lx = c.lz = 0; T.forEach(e => e.lz = e.fl = 0); this.cine = 0;
    const heal = (q, v) => { v = Math.round(Math.min(q.max-q.hp, v)); q.hp += v; if (v > 0) { this.pop('+'+v, 50+q.px*26, i ? 30 : 54, 'hl'); sound.tone(520, .3, 'sine', .25, 880); } };
    if (s.e === 'heal') this.live(i).forEach(q => heal(q, q.max*.14)); if (s.e === 'drain') heal(c, sum*.5); if (s.e === 'guard') this.front(i).forEach(q => q.guard = 1); if (s.e === 'down' && d.hp > 0) d.down = 2; if (s.e === 'back') c.back = 1;
    if (s.e === 'push' && d.hp > 0 && this.isFront(d) && this.back(1-i).length) { const L = this.live(1-i); L.splice(L.indexOf(d), 1); L.push(d); this.side[1-i] = [...L, ...this.side[1-i].filter(q => q.hp <= 0)]; this.say(`${d.nm}は後ろへ押しだされた!`); }
    this.hud(); await wait(420);
  }
  async check() { // たおれた恐竜の処理。勝負がついたらtrue
    for (const i of [1, 0]) for (const c of this.side[i]) if (c.hp <= 0 && c.al === 1) { this.say(c.sp.reso ? (this.live(i).some(q => q.sp.reso) ? '共鳴が弱まった! ガルドの守りが下がった!' : '共鳴が止まった! 今なら本体に効くぞ!') : `${c.nm}はたおれた!`); if (c.sp.reso) sound.crack(); sound.lose(); if (c.sp.reso) await wait(700); if (artOf(c.sp)) { this.play(c, 'ko', 1.1); await wait(1250); if (this.over) return true; } await this.tween(600, p => { c.al = Math.min(.99, 1-p*.98); c.up = artOf(c.sp) ? 0 : -p*.25; }); }
    for (const i of [1, 0]) if (!this.live(i).length) { await this.finish(i === 1); return true; } this.hud(); return false;
  }
  play(c, n, s) { c.act = { n, t0: performance.now(), d: s*1000 }; }
  async finish(win) { this.busy = true; this.live(win ? 0 : 1).forEach(c => this.play(c, 'win', 2.2)); this.say(win ? '勝利!' : 'まけてしまった…'); win ? sound.win() : 0; await wait(1100); if (this.over) return; this.over = true; this.end(win); }
  scene(dt) {
    this.t += dt; this.shake = Math.max(0, this.shake-dt); this.place(Math.min(1, dt*7)); const items = [], R = this.app.R;
    [0, 1].forEach(i => this.side[i].forEach((c, k) => { if (c.al <= .05) return; const s = Math.min(1.45, c.sp.scale)*.94, on = !this.busy && (c === this.sel || c === this.tgt); const T0 = this.t+i*1.7+k, q = c.act && (performance.now()-c.act.t0)/c.act.d; if (q >= 1 && c.act.n !== 'ko') c.act = null; items.push({ ...(artOf(c.sp) ? artItem(c.sp, { t: T0, seed: i*3+k, act: c.act && { n: c.act.n, p: Math.min(1, q) } }) : { mesh: c.sp.prop ? reso() : dinoMesh(c.sp, R), pal: c.a.pal }), mark: c.sp.mark, glow: on ? (i ? [.8, .3, .1] : [.7, .6, .2]) : c.a.glow, time: this.t+i*1.7+k, walk: Math.abs(c.lz) > .3 ? 1 : 0, outline: .0035, shadow: c.al > .9, alpha: c.al, flash: c.fl*.8, m: M.trs(c.px+c.lx, c.up, c.pz+c.lz, i ? -.42 : Math.PI-.42, s) }); }));
    const j = () => (Math.random()-.5)*this.shake*.14, z = (this.cine ? .9 : 1)*1.16, w = Math.max(1, .56/(innerWidth/innerHeight));
    return { items, cam: { eye: [(-1.0+Math.sin(this.t*.25)*.12)*z+j(), 3.0*z*w+j(), 6.1*z*w], at: [.1+j(), -.12, .25], fov: .68 } };
  }
}
