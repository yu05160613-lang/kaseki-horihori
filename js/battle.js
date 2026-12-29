// 3対3のターン制バトル。熱をためてわざを出し、タイミングよくタップすると強くなる
import { M } from './gl.js'; import { dinoMesh, palette } from './models.js';
import { get, skills, stat, adv, TYPES, FX } from './data.js'; import { sound, $, wait } from './fx.js';
const GLOW = { N: [.45, .3, .7], W: [.2, .4, .6], G: [.2, .45, .2], F: [.6, .25, .1] };
export function actor(sp) { return { sp, mesh: null, pal: palette(sp.c), glow: sp.glow ? GLOW[sp.type].map(x => x*sp.glow*1.6) : [0, 0, 0] }; }
export class Battle {
  // team: 味方の個体 / foes: 相手の個体 / o: {name, boss}
  constructor(app, root, team, foes, o, end) {
    Object.assign(this, { app, root, o, end, t: 0, over: false, busy: true, shake: 0 });
    const mk = (u, foe) => { const s = stat(u), sp = get(u.id); return { u, sp, foe, max: s.hp*(o.boss && foe ? 1.2 : 1), hp: s.hp*(o.boss && foe ? 1.2 : 1), atk: s.atk, def: s.def, sk: skills(sp), a: actor(sp), x: 0, up: 0, fl: 0, al: 1, guard: 0, down: 0 }; };
    this.side = [team.map(u => mk(u, false)), foes.map(u => mk(u, true))]; this.cur = [0, 0]; this.heat = [4, 3];
    root.innerHTML = `<div class="bat"><div class="hud foe" id="h1"></div><div class="log" id="blog"></div><div id="ring" class="ring hide"><i></i><b>タップ!</b></div><div id="pops"></div><div class="bot"><div class="hud" id="h0"></div><div class="cmds" id="cmds"></div></div></div>`;
    this.intro();
  }
  get me() { return this.side[0][this.cur[0]]; } get en() { return this.side[1][this.cur[1]]; }
  say(s) { $('#blog', this.root).textContent = s; }
  hud() {
    [0, 1].forEach(i => { const c = this.side[i][this.cur[i]], T = TYPES[c.sp.type]; $('#h'+i, this.root).innerHTML = `<div class="hn"><span class="ty" style="background:${T.c}">${T.n}</span><b>${c.sp.n}</b><small>Lv${c.u.lv}</small></div><div class="hp"><i style="width:${Math.max(0, c.hp/c.max*100)}%;${c.hp/c.max < .3 ? 'background:#ef5a4a' : ''}"></i></div><div class="hs"><span>${Math.max(0, Math.ceil(c.hp))} / ${Math.ceil(c.max)}${c.guard ? ' 🛡' : ''}${c.down ? ' ⬇防御' : ''}</span><span class="dots">${this.side[i].map(q => `<i class="${q.hp > 0 ? 'on' : ''}"></i>`).join('')}</span><span class="heat">🔥${this.heat[i]}</span></div>`; });
  }
  async intro() { this.hud(); this.say(this.o.boss ? `${this.en.sp.n}があらわれた!` : `${this.o.name}が勝負をしかけてきた!`); sound.roar(); this.shake = this.o.boss ? .5 : .2; await wait(1300); if (this.over) return; this.turn(); }
  turn() {
    const c = this.me; this.busy = false; this.say('どうする?'); this.hud(); const e = this.en.sp;
    const a = x => x > 1.05 ? '<em class="g">相性◎</em>' : x < .95 ? '<em class="b">相性△</em>' : '', box = $('#cmds', this.root);
    box.innerHTML = c.sk.map((s, i) => `<button data-s="${i}" ${s.c > this.heat[0] ? 'disabled' : ''}><b>${s.n}</b><small>🔥${s.c} 威力${s.p} ${a(adv(c.sp.type, e.type))}${s.e ? '<br>'+FX[s.e] : ''}</small></button>`).join('')+`<button class="sub" data-x="rest"><b>ためる</b><small>熱+3 / 守り</small></button><button class="sub" data-x="swap" ${this.side[0].filter(q => q.hp > 0).length < 2 ? 'disabled' : ''}><b>交代</b><small>仲間を選ぶ</small></button>`;
    box.querySelectorAll('button').forEach(b => b.onclick = () => { if (this.busy) return; sound.tap(); if (b.dataset.s) this.round(() => this.attack(0, c.sk[+b.dataset.s])); else if (b.dataset.x === 'rest') this.round(() => this.rest(0)); else this.pick(false); });
  }
  pick(force) {
    const box = $('#cmds', this.root); this.busy = false; this.say(force ? '次の恐竜を選ぼう!' : 'だれに交代する?');
    box.innerHTML = this.side[0].map((q, i) => `<button data-i="${i}" ${q.hp <= 0 || i === this.cur[0] ? 'disabled' : ''}><b>${q.sp.n}</b><small>${TYPES[q.sp.type].n} HP${Math.max(0, Math.ceil(q.hp))}</small></button>`).join('')+(force ? '' : '<button class="sub" data-b="1"><b>もどる</b></button>');
    box.querySelectorAll('button').forEach(b => b.onclick = () => { if (this.busy) return; sound.tap(); if (b.dataset.b) return this.turn(); this.cur[0] = +b.dataset.i; const go = async () => { this.say(`いけ、${this.me.sp.n}!`); sound.roar(); this.hud(); await wait(700); }; if (force) { this.busy = true; box.innerHTML = ''; go().then(() => this.over || this.turn()); } else this.round(go); });
  }
  async round(act) {
    this.busy = true; $('#cmds', this.root).innerHTML = ''; await act(); if (this.over) return;
    if (this.en.hp <= 0) { await this.down(1); if (this.over) return; } else { await wait(350); await this.ai(); if (this.over) return; if (this.me.hp <= 0) { await this.down(0); if (this.over) return; this.heat = this.heat.map(h => Math.min(10, h+3)); this.hud(); return this.pick(true); } }
    this.heat = this.heat.map(h => Math.min(10, h+3)); this.turn();
  }
  async rest(i) { const c = this.side[i][this.cur[i]]; this.heat[i] = Math.min(10, this.heat[i]+3); c.guard = 1; this.say(`${c.sp.n}は熱をためて身がまえた!`); sound.tone(220, .5, 'triangle', .25, 520); this.hud(); await wait(750); }
  async ai() {
    const c = this.en, ok = c.sk.filter(s => s.c <= this.heat[1]), others = this.side[1].map((q, i) => i).filter(i => i !== this.cur[1] && this.side[1][i].hp > 0), bad = adv(this.me.sp.type, c.sp.type) > 1.05;
    if (bad && others.length && Math.random() < .25) { this.cur[1] = others[0]; this.say(`相手は${this.en.sp.n}に交代した!`); sound.roar(); this.hud(); return wait(800); }
    if (!ok.length || (this.heat[1] < 7 && Math.random() < .22)) return this.rest(1);
    await this.attack(1, Math.random() < .68 ? ok[ok.length-1] : ok[Math.random()*ok.length|0]);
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
  async attack(i, s) {
    const c = this.side[i][this.cur[i]], d = this.side[1-i][this.cur[1-i]]; this.heat[i] -= s.c; this.hud(); this.say(`${c.sp.n}の「${s.n}」!`); if (s.c >= 6) { sound.roar(); this.cine = i ? -1 : 1; await wait(500); } else await wait(260);
    const r = await this.ring(i === 1); if (this.over) return;
    await this.tween(150, p => c.x = -.18*p); await this.tween(140, p => c.x = -.18+1.05*p*p);
    const ad = adv(c.sp.type, d.sp.type); let dm = s.p*(c.atk/(d.def*(d.down ? .72 : 1)))*ad*(.94+Math.random()*.12)*(i ? 1-.4*r : 1+.4*r)*(i ? .80 : .98); dm *= 1+.07*(c.u.lv-1); if (d.guard) dm *= .5; if (d.down) d.down--; d.guard = 0; dm = Math.max(1, Math.round(dm)); d.hp = Math.max(0, d.hp-dm);
    sound.hit(s.c/5); navigator.vibrate?.(s.c*8); this.shake = .12+s.c*.05; d.fl = 1; this.pop(dm, i ? 30 : 68, i ? 52 : 30, ad > 1.05 ? 'big' : ''); if (ad > 1.05) this.say('相性バツグン!'); else if (ad < .95) this.say('相性がわるい…'); this.hud();
    await this.tween(260, p => { c.x = .87*(1-p); d.x = -.25*Math.sin(p*3.14); d.fl = 1-p; }); c.x = d.x = d.fl = 0; this.cine = 0;
    const heal = v => { v = Math.round(Math.min(c.max-c.hp, v)); c.hp += v; if (v > 0) { this.pop('+'+v, i ? 68 : 30, i ? 34 : 56, 'hl'); sound.tone(520, .3, 'sine', .25, 880); } };
    if (s.e === 'heal') heal(c.max*.22); if (s.e === 'drain') heal(dm*.5); if (s.e === 'guard') c.guard = 1; if (s.e === 'down' && d.hp > 0) d.down = 2; if (s.e === 'cool') this.heat[1-i] = Math.max(0, this.heat[1-i]-2);
    this.hud(); await wait(420);
  }
  async down(i) {
    const c = this.side[i][this.cur[i]]; this.say(`${c.sp.n}はたおれた!`); sound.lose(); await this.tween(650, p => { c.al = 1-p*.98; c.up = -p*.25; }); if (this.over) return;
    const n = this.side[i].findIndex(q => q.hp > 0); if (n < 0) return this.finish(i === 1); if (i === 1) { this.cur[1] = n; this.say(`相手は${this.en.sp.n}をくり出した!`); sound.roar(); this.hud(); await wait(800); }
  }
  async finish(win) { this.busy = true; this.say(win ? '勝利!' : 'まけてしまった…'); win ? sound.win() : 0; await wait(1100); if (this.over) return; this.over = true; this.end(win); }
  scene(dt) {
    this.t += dt; this.shake = Math.max(0, this.shake-dt); const items = [], R = this.app.R;
    [0, 1].forEach(i => {
      const c = this.side[i][this.cur[i]]; const k = c.sp.scale, dx = i ? -1 : 1, px = i ? .58+.1*(k-1) : -.44, pz = i ? -.75 : .62, a = i ? -.72 : 2.42, l = Math.hypot(1.24, 1.37);
      items.push({ mesh: dinoMesh(c.sp, R), pal: c.a.pal, mark: c.sp.mark, glow: c.a.glow, time: this.t+i*1.7, walk: c.x > 0 ? 1 : 0, outline: .0035, shadow: c.al > .9, alpha: c.al, flash: c.fl*.8, m: M.trs(px+dx*1.24/l*c.x, c.up+(c.guard ? .0 : 0), pz-dx*1.37/l*c.x, a, k) });
    });
    const s = this.shake, j = () => (Math.random()-.5)*s*.14, big = Math.max(1, this.en.sp.scale*.82), sw = Math.sin(this.t*.25)*.12, z = this.cine ? .86 : 1;
    return { items, cam: { eye: [(-1.05+sw)*big*z+j(), 1.25*big*z+j(), 4.0*big*z], at: [(this.cine || 0)*.12+j(), .30*big, -.1], fov: .74 } };
  }
}
