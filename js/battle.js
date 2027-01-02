// 3対3の陣形バトル。全員の「熱」を分けあい、前衛・後衛と間合いを変えながら戦う
import { artItem, artOf } from './rig.js'; import { M } from './gl.js'; import { dinoMesh, palette, reso } from './models.js';
import { get, skills, stat, adv, TYPES, FX, RANGE, trait, supText, nSkills } from './data.js'; import { sound, $, wait } from './fx.js'; import { Vfx } from './vfx.js';
const STILL = matchMedia('(prefers-reduced-motion: reduce)'), lerp = (a, b, k) => a.map((v, i) => v+(b[i]-v)*k), voice = sp => Math.max(.62, Math.min(1.7, 1.55-.0052*sp.hp)); // 体が大きいほど低い声
const GLOW = { N: [.45, .3, .7], W: [.2, .4, .6], G: [.2, .45, .2], F: [.6, .25, .1] }, CAP = 16;
export function actor(sp) { return { sp, pal: palette(sp.c), glow: sp.glow ? GLOW[sp.type].map(x => x*sp.glow*1.6) : [0, 0, 0] }; }
export class Battle {
  constructor(app, root, team, foes, o, end) {
    Object.assign(this, { app, root, o, end, t: 0, over: false, busy: true, shake: 0, sel: null, tgt: null });
    const mk = (u, foe) => { const s = stat(u), sp = get(u.id), b = o.boss && foe && sp.id === o.boss ? 1.2 : 1, [eh, ea] = (foe && o.ease) || [1, 1]; return { u, sp, nm: u.nick || sp.n, foe, max: s.hp*b*eh, hp: s.hp*b*eh, atk: s.atk*ea, def: s.def, tr: trait(sp), sk: skills(sp).slice(0, nSkills(u)), a: actor(sp), px: 0, pz: 0, set: false, lx: 0, lz: 0, up: 0, fl: 0, al: 1, guard: 0, back: 0, down: 0, bleed: 0, rage: 0, did: false }; };
    this.side = [team.map(u => mk(u, false)), foes.map(u => mk(u, true))]; this.form = [1, foes.length > 2 && !o.boss ? 2 : 1]; this.heat = o.heat ? [...o.heat] : [6, 6];
    if (o.boss) { const k = this.side[1].findIndex(q => q.sp.id === o.boss); this.side[1].unshift(...this.side[1].splice(k, 1)); }
    root.innerHTML = `<canvas id="vfx"></canvas><div class="bat"><div class="chips foe" id="c1"></div><div class="log" id="blog"></div><div id="ring" class="ring hide"><i></i><b>タップ!</b></div><div id="pops"></div><div id="cut"></div><div class="bot"><div class="hbar"><b id="hh"></b><span id="ff"></span></div><div class="chips" id="c0"></div><div class="cmds" id="cmds"></div></div></div>`;
    this.fx = new Vfx($('#vfx', root)); this.place(1); this.intro();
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
  at(q, y = .42) { // 恐竜の、画面の上での位置(px)
    const v = this.vp, x = q.px+q.lx, z = q.pz+q.lz; if (!v) return [innerWidth/2, innerHeight*.45]; const w = v[3]*x+v[7]*y+v[11]*z+v[15]; return [((v[0]*x+v[4]*y+v[8]*z+v[12])/w+1)/2*innerWidth, (1-(v[1]*x+v[5]*y+v[9]*z+v[13])/w)/2*innerHeight]; }
  popAt(q, t, c = '', dx = 0, dy = 0) { const [x, y] = this.at(q, .62); this.pop(t, Math.max(12, Math.min(88, (x+dx)/innerWidth*100)), Math.max(16, Math.min(66, (y+dy)/innerHeight*100)), c); }
  cutin(c, s) { const e = $('#cut', this.root); if (e) e.innerHTML = `<div class="ci ${c.foe ? 'foe' : ''}" style="--t:${TYPES[c.sp.type].c}"><small>${c.nm}</small><b>${s.n}</b></div>`; setTimeout(() => { const d = e?.firstChild; d && d.remove(); }, 1500); }
  say(s) { const e = $('#blog', this.root); if (e) e.textContent = s; }
  place(k) { [0, 1].forEach(i => { const L = this.live(i), f = this.front(i), b = this.back(i), d = i ? -1 : 1; L.forEach(q => { const fr = f.includes(q), g = fr ? f : b, n = g.length, j = g.indexOf(q), x = n > 1 ? (j-.5)*1.16 : (!fr ? .55*d : 0), z = (fr ? .62 : 1.62)*d; q.px += (x-q.px)*k; q.pz += (z-q.pz)*k; }); }); }
  hud() {
    [0, 1].forEach(i => { $('#c'+i, this.root).innerHTML = this.side[i].map((q, k) => { const T = TYPES[q.sp.type], fr = this.isFront(q); return `<button data-k="${k}" class="${q.hp <= 0 ? 'ko' : fr ? 'fr' : ''} ${this.sel === q || this.tgt === q ? 'sel' : ''} ${q.did && !i ? 'did' : ''}"><em style="background:${T.c}">${T.n}</em><b>${q.nm}</b><span class="hp"><i style="width:${Math.max(0, q.hp/q.max*100)}%;${q.hp/q.max < .3 ? 'background:#ef5a4a' : ''}"></i></span><small>${q.hp <= 0 ? 'たおれた' : `${fr ? '前衛' : '後衛'} ${Math.ceil(q.hp)}${q.guard ? '🛡' : ''}${q.back ? '↩' : ''}${q.down ? '⬇' : ''}${q.bleed ? '🩸' : ''}${q.rage ? '💢' : ''}${q.sp.core && this.live(1).some(b => b.sp.reso) ? '🛡共鳴中' : ''}`}</small></button>`; }).join(''); $('#c'+i, this.root).querySelectorAll('button').forEach(b => b.onclick = () => this.chip(i, this.side[i][+b.dataset.k])); });
    $('#hh', this.root).textContent = `🔥 熱 ${this.heat[0]}/${CAP}`; $('#ff', this.root).textContent = `相手 🔥${this.heat[1]}`;
  }
  chip(i, q) { if (this.busy || q.hp <= 0) return; sound.tap(); if (i) { this.tgt = q; } else this.sel = q; this.menu(); }
  async intro() { this.hud(); this.say(this.o.boss ? `${this.side[1][0].nm}があらわれた!` : `${this.o.name}が勝負をしかけてきた!`); this.play(this.side[1][0], 'roar', 1.5); sound.roar(voice(this.side[1][0].sp)); this.shot = { k: 'act', c: this.side[1][0], far: 1 }; this.shake = this.o.boss ? .5 : .2; await wait(1300); this.shot = null; if (this.over) return; const sp = i => this.side[i].reduce((s, q) => s+q.tr.spd, 0)/this.side[i].length, first = sp(0) >= sp(1); this.say(first ? 'こちらが先手!' : '相手のほうがすばやい!'); await wait(800); if (this.over) return; first ? this.begin() : this.foe(); }
  async bleedOut(i) { // きず: 自分の番のはじめに体力がへる(これだけではたおれない)
    const L = this.live(i).filter(q => q.bleed); if (!L.length) return; await wait(150); for (const q of L) { q.bleed--; const v = Math.max(0, Math.min(Math.ceil(q.hp)-1, Math.round(q.max*.06))); if (!v) continue; q.hp -= v; q.fl = .5; this.popAt(q, v, 'bl'); this.fx.sparks(...this.at(q), 'F', 7, .6); } this.say('きずが痛む…'); sound.tone(190, .25, 'sawtooth', .16, 90); this.hud(); await wait(550); L.forEach(q => q.fl = 0);
  }
  async begin() { await this.bleedOut(0); if (this.over) return; this.side[0].forEach(q => { q.did = false; q.guard = q.back = 0; }); this.sel = this.front(0)[0]; this.tgt = this.front(1)[0]; this.busy = false; this.menu(); }
  menu() {
    const F = this.live(1); if (!F.includes(this.tgt)) this.tgt = this.front(1)[0]; if (this.sel.hp <= 0) this.sel = this.front(0)[0]; const c = this.sel, e = this.tgt, r = this.rng(c, e), ad = adv(c.sp.type, e.sp.type); this.hud();
    this.say(`${c.nm} → ${e.nm}`); const box = $('#cmds', this.root), n = this.live(0).length;
    box.innerHTML = `<p class="mt"><span class="${ad > 1.05 ? 'g' : ad < .95 ? 'b' : ''}">相性${ad > 1.05 ? '◎' : ad < .95 ? '△' : '○'}</span> <span class="${r > 1 ? 'g' : r < 1 ? 'b' : ''}">間合い${r > 1 ? '◎' : r < 1 ? '△' : '○'}</span> 得意:${RANGE[c.tr.range]}<br>後衛の応援: ${supText(c.tr.sup)}</p>`+c.sk.map((s, i) => `<button data-s="${i}" class="${this.o.sig === i ? 'sig' : ''}" ${s.c > this.heat[0] || c.did ? 'disabled' : ''}><b>${s.n}</b><small>🔥${s.c} 威力${s.p}${s.hits > 1 ? `(${s.hits}連)` : ''}${s.e ? '<br>'+FX[s.e] : ''}</small></button>`).join('')+(c.sk.length < 3 ? `<button disabled><b>???</b><small>部位をそろえると使える</small></button>` : '')+(c.sk.length < 2 ? '<button disabled><b>???</b></button>' : '')+`<button class="sub" data-x="rot" ${n < 2 || this.heat[0] < 1 ? 'disabled' : ''}><b>↻ 回す</b><small>🔥1</small></button><button class="sub" data-x="form" ${n < 3 || this.heat[0] < 1 ? 'disabled' : ''}><b>${this.form[0] === 1 ? '二枚岩へ' : '一本槍へ'}</b><small>🔥1 ${this.form[0] === 1 ? '前衛2' : '前衛1'}</small></button><button class="sub end" data-x="end"><b>番を終える</b><small>熱を残す</small></button>`;
    box.querySelectorAll('button').forEach(b => b.onclick = async () => {
      if (this.busy) return; sound.tap(); const x = b.dataset.x; if (x === 'end') return this.foe(); this.busy = true;
      if (x) { this.heat[0]--; this.shift(0, x); await wait(350); } else { box.innerHTML = ''; c.did = true; await this.attack(c, e, c.sk[+b.dataset.s]); if (this.over || await this.check()) return; }
      const ready = this.live(0).filter(q => !q.did && q.sk[0].c <= this.heat[0]); if (!ready.length) { await wait(250); return this.over || this.foe(); } if (c.did) this.sel = ready[0]; this.busy = false; this.menu();
    });
  }
  shift(i, x) { if (x === 'form') this.form[i] = 3-this.form[i]; else { const L = this.live(i); L.push(L.shift()); this.side[i] = [...L, ...this.side[i].filter(q => q.hp <= 0)]; } sound.tone(300, .2, 'triangle', .2, 520); this.hud(); }
  async foe() {
    this.busy = true; this.sel = this.tgt = null; $('#cmds', this.root).innerHTML = ''; this.side[1].forEach(q => { q.did = false; q.guard = q.back = 0; }); this.say('相手の番'); this.hud(); await wait(600); await this.bleedOut(1);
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
    if (s.sig && !c.foe) this.sig = 1;
    const i = +c.foe, big = s.c >= 6, ty = c.sp.type; this.heat[i] -= s.c; this.sel = c; this.tgt = d; this.hud(); this.say(`${c.nm}の「${s.n}」!`);
    if (big) { this.play(c, 'roar', 1.1); sound.roar(voice(c.sp)); this.shot = { k: 'act', c }; this.cutin(c, s); this.fx.lines(ty); await wait(880); if (this.over) return; this.shot = { k: 'hit', d, c }; await wait(120); } else { this.shot = { k: 'near', d, c }; await wait(260); }
    const r = await this.ring(i === 1); if (this.over) return; const T = s.e === 'all' ? this.front(1-i) : [d], dx = d.px-c.px, dz = (d.pz-c.pz)*(1-.75/Math.max(.8, Math.abs(d.pz-c.pz)));
    if (big) { this.play(c, 'slash', 1.12); await wait(artOf(c.sp) ? 300 : 0); } else this.play(c, s.c >= 4 ? 'charge' : 'bite', .76); if (this.over) return;
    await this.tween(150, p => { c.lx = -dx*.08*p; c.lz = -dz*.1*p; }); sound.whoosh(); await this.tween(170, p => { const v = -.09+1.09*p*p; c.lx = dx*v; c.lz = dz*v; });
    const DM = T.map(e => { const R = this.rate(c, e), pc = s.e === 'pierce'; let dm = s.p*(c.atk*this.mod(c, 'atk')*(c.rage ? 1.3 : 1)/(e.def*(pc && !e.sp.core ? Math.min(1, this.mod(e, 'def')) : this.mod(e, 'def'))*(e.down ? .72 : 1)))*R*(.94+Math.random()*.12)*(i ? (1-.4*r)*.60 : (1+.4*r)*.83)*(1+.07*(c.u.lv-1)); if (!pc) { if (e.guard) dm *= .5; if (e.back) dm *= .7; } if (e.down) e.down--; return [e, Math.max(1, Math.round(dm)), R]; }); if (c.rage) c.rage--;
    let sum = 0; const n = s.hits || 1, ad = adv(ty, d.sp.type); if (ad > 1.05) this.say('相性バツグン!'); else if (this.rng(c, d) < 1) this.say('間合いが合わない…');
    for (let h = 0; h < n && !this.over; h++) { // 何回かに分けて当てる
      const last = h === n-1, pw = (big ? 1.25 : .5+s.c*.1)*(last ? 1 : .7);
      for (const [e, dm, R] of DM) { const v = last ? dm-Math.floor(dm/n)*(n-1) : Math.floor(dm/n); e.hp = Math.max(0, e.hp-v); sum += v; e.fl = 1; this.popAt(e, v, R > 1.2 || (big && last) ? 'big' : '', n > 1 ? (h-(n-1)/2)*46 : 0, n > 1 ? -h*14 : 0); const [x, y] = this.at(e); this.burst(c, x, y, s, pw, e); if (e.hp > 0) this.play(e, 'hurt', .6); }
      if (r > .85 && last) { this.fx.flash('#fff2c0', .5); } else if (big && last) this.fx.flash('#fff', .42); sound.hit(big ? 1.5 : s.c/5); navigator.vibrate?.(s.c*8); this.shake = Math.max(this.shake, (.12+s.c*.05)*(last ? 1 : .6)); this.hud(); this.stop = performance.now()+(big ? 110 : 55); await wait(big ? 110 : 55); if (!last) await wait(105);
    }
    for (const [e] of DM) if (e.back && e.hp > 0 && s.e !== 'pierce') { e.back = 0; const rb = Math.max(1, Math.round(sum/T.length*.9)); c.hp = Math.max(0, c.hp-rb); this.popAt(c, rb, 'big'); this.fx.sparks(...this.at(c), e.sp.type, 18); this.say(`${e.nm}がはね返した!`); }
    const lx = c.lx, lz = c.lz; await this.tween(260, p => { c.lx = lx*(1-p); c.lz = lz*(1-p); T.forEach(e => { e.lz = (i ? 1 : -1)*(big ? .32 : .2)*Math.sin(p*3.14); e.fl = 1-p; }); }); c.lx = c.lz = 0; T.forEach(e => e.lz = e.fl = 0); this.shot = null;
    const heal = (q, v) => { v = Math.round(Math.min(q.max-q.hp, v)); q.hp += v; if (v > 0) { this.popAt(q, '+'+v, 'hl'); this.fx.rise(...this.at(q)); sound.tone(520, .3, 'sine', .25, 880); } };
    if (s.e === 'heal') this.live(i).forEach(q => heal(q, q.max*.14)); if (s.e === 'drain') heal(c, sum*.5); if (s.e === 'guard') this.front(i).forEach(q => q.guard = 1); if (s.e === 'down' && d.hp > 0) d.down = 2; if (s.e === 'back') c.back = 1; if (s.e === 'rage') { c.rage = 2; this.fx.rise(...this.at(c), '#ff8a4a'); } if (s.e === 'bleed') T.forEach(e => { if (e.hp > 0) e.bleed = 2; }); if (s.e === 'cool') { this.heat[1-i] = Math.max(0, this.heat[1-i]-2); this.say(i ? 'こちらの熱がさがった…' : '相手の熱をうばった!'); } if (s.e === 'down' && d.hp > 0) this.say(`${d.nm}の守りがくずれた!`);
    if (s.e === 'push' && d.hp > 0 && this.isFront(d) && this.back(1-i).length) { const L = this.live(1-i); L.splice(L.indexOf(d), 1); L.push(d); this.side[1-i] = [...L, ...this.side[1-i].filter(q => q.hp <= 0)]; this.say(`${d.nm}は後ろへ押しだされた!`); }
    this.hud(); await wait(420);
  }
  burst(c, x, y, s, pw, e) { // 体の使い方と属性で、光り方を変える
    const f = this.fx, t = c.sp.type, big = s.c >= 6, claw = (c.sp.o?.claw || 0) >= 1.2 || ['bleed', 'rage'].includes(s.e), pl = c.sp.plan, [, gy] = this.at(e, 0);
    f.sparks(x, y, t, Math.round(12+14*pw), .7+.4*pw); if (big || s.c >= 4) f.motes(x, y, t, big ? 18 : 9);
    if (pl === 'quad' || pl === 'long') { f.ring(x, y, t, 60+50*pw); f.chips(x, gy, Math.round(6+8*pw), .7+.4*pw); if (s.e === 'all') f.ring(x, gy, t, 200, 1); }
    else if (pl === 'wing') f.slash(x, y, t, big ? 3 : 1, 120); else if (big && claw) { f.slash(x, y, t, 3, 130); f.ring(x, y, t, 90); } else if (pl === 'duck') f.ring(x, y, t, 60+50*pw); else f.fang(x, y, t, 54+30*pw); if (big) { f.ring(x, gy, t, 170, 1); f.chips(x, gy, 12, 1.1); }
  }
  async check() { // たおれた恐竜の処理。勝負がついたらtrue
    for (const i of [1, 0]) for (const c of this.side[i]) if (c.hp <= 0 && c.al === 1) { this.say(c.sp.reso ? (this.live(i).some(q => q.sp.reso) ? '共鳴が弱まった! ガルドの守りが下がった!' : '共鳴が止まった! 今なら本体に効くぞ!') : `${c.nm}はたおれた!`); if (c.sp.reso) sound.crack(); sound.lose(); { const [x, y] = this.at(c, 0); setTimeout(() => this.over || this.fx.chips(x, y, 12, .8), artOf(c.sp) ? 620 : 100); } if (c.sp.reso) await wait(700); if (artOf(c.sp)) { this.play(c, 'ko', 1.1); await wait(1250); if (this.over) return true; } await this.tween(600, p => { c.al = Math.min(.99, 1-p*.98); c.up = artOf(c.sp) ? 0 : -p*.25; }); }
    for (const i of [1, 0]) if (!this.live(i).length) { await this.finish(i === 1); return true; } this.hud(); return false;
  }
  play(c, n, s) { c.act = { n, t0: performance.now(), d: s*1000 }; }
  async finish(win) { this.busy = true; this.live(win ? 0 : 1).forEach(c => this.play(c, 'win', 2.2)); if (win) { const q = this.live(0)[0]; this.shot = { k: 'act', c: q, far: 1 }; setTimeout(() => this.fx.rise(innerWidth/2, innerHeight*.55, '#ffd84a', 40), 200); } this.say(win ? '勝利!' : 'まけてしまった…'); win ? sound.win() : 0; await wait(1100); if (this.over) return; this.over = true; this.end(win); }
  camera(dt) { // ふだんは味方のななめ後ろ。大技ではほえる顔、当たる時は相手へ寄る
    const w = Math.max(1, .56/(innerWidth/innerHeight)), q = STILL.matches ? null : this.shot, sw = Math.sin(this.t*.25)*.10; let c = { eye: [-1.0+sw, 2.35*w, 5.35*w], at: [.06, .02, -.02], fov: .66 }, cut = 0;
    if (q?.k === 'act') { const a = q.c, f = a.foe ? 1 : -1, z = Math.min(1.45, a.sp.scale)*(q.far ? 1.35 : 1.12); c = { eye: [a.px+.95*z*f*(a.foe ? 1 : 1), .62*z, a.pz+1.85*z*f], at: [a.px, .16*z, a.pz+.05*f], fov: .84 }; cut = 1; }
    else if (q) { const d = q.d, k = q.k === 'hit' ? 1 : .45, n = { eye: [d.px*.7-.95, 1.25, d.pz+3.05*w], at: [d.px*.8+.04, .22, d.pz-.05], fov: .66 }; c = { eye: lerp(c.eye, n.eye, k), at: lerp(c.at, n.at, k), fov: .66 }; cut = this.cam0 === 'act'; }
    const o = this.cam, k = !o || cut && this.cam0 !== q.k ? 1 : Math.min(1, dt*(q ? 7 : 4.5)); this.cam = o ? { eye: lerp(o.eye, c.eye, k), at: lerp(o.at, c.at, k), fov: o.fov+(c.fov-o.fov)*k } : c; if (!q && this.cam0 === 'act') this.cam = c; if (this.cam0 !== q?.k) $('.bat', this.root)?.classList.toggle('cine', q?.k === 'act'); this.cam0 = q?.k; const j = () => (Math.random()-.5)*this.shake*.16; return { ...this.cam, eye: this.cam.eye.map(v => v+j()) };
  }
  scene(dt) {
    const frozen = this.stop && performance.now() < this.stop; if (frozen) dt = 0; this.t += dt; this.shake = Math.max(0, this.shake-dt); this.place(Math.min(1, dt*7)); const items = [], R = this.app.R, solo = !STILL.matches && this.shot?.k === 'act' ? this.shot.c : null;
    if (this.stop) for (const c of this.side.flat()) if (c.act && frozen && !c.act.hold) c.act.hold = performance.now(); else if (c.act?.hold && !frozen) { c.act.t0 += performance.now()-c.act.hold; c.act.hold = 0; } // 当たった一瞬、動きを止める
    [0, 1].forEach(i => this.side[i].forEach((c, k) => { if (c.al <= .05 || (solo && c !== solo && (this.shot.far ? c.foe !== solo.foe : 1))) return; const s = Math.min(1.45, c.sp.scale)*.94, on = !this.busy && (c === this.sel || c === this.tgt); const T0 = this.t+i*1.7+k, q = c.act && ((c.act.hold || performance.now())-c.act.t0)/c.act.d; if (q >= 1 && c.act.n !== 'ko') c.act = null; items.push({ ...(artOf(c.sp) ? artItem(c.sp, { t: T0, seed: i*3+k, act: c.act && { n: c.act.n, p: Math.min(1, q) } }) : { mesh: c.sp.prop ? reso() : dinoMesh(c.sp, R), pal: c.a.pal }), mark: c.sp.mark, glow: on ? (i ? [.8, .3, .1] : [.7, .6, .2]) : c.rage ? [.7, .2, .05] : c.a.glow, time: this.t+i*1.7+k, walk: Math.abs(c.lz) > .3 ? 1 : 0, outline: .0035, shadow: c.al > .9, alpha: c.al, flash: Math.min(1, c.fl)*.8, m: M.trs(c.px+c.lx, c.up, c.pz+c.lz, i ? -.42 : Math.PI-.42, s) }); }));
    const shot = STILL.matches ? '' : this.shot?.k, cam = this.camera(dt); this.vp = M.mul(M.persp(cam.fov, innerWidth/innerHeight, .05, 90), M.look(cam.eye, cam.at)); this.fx.step(frozen ? dt*.2 : dt || .001); return { items, cam, solo, near: shot === 'hit' || shot === 'near' };
  }
}
