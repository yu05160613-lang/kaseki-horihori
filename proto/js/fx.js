// 効果音とBGM(すべてその場で合成)、振動、セーブ
import { music } from './music.js';
let ac, master, on = true;
export const sound = {
  start() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createGain(); master.gain.value = on ? .5 : 0; master.connect(ac.destination); music.bind(ac, master); } if (ac.state !== 'running') ac.resume(); },
  set(v) { on = v; if (master) master.gain.value = v ? .5 : 0; }, get on() { return on; },
  tone(f, d = .15, type = 'triangle', v = .3, to = f, at = 0) { if (!ac || !on) return; const t = ac.currentTime+at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t+d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t+d); o.connect(g).connect(master); o.start(t); o.stop(t+d); },
  noise(d = .1, f = 900, v = .4) { if (!ac || !on) return; const n = ac.sampleRate*d|0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random()*2-1)*(1-i/n); const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(master); s.start(); },
  tap() { this.tone(620, .07, 'triangle', .18, 820); }, chip() { this.noise(.07, 1800, .45); this.tone(170, .07, 'square', .08, 90); }, brush() { this.noise(.05, 2800, .10); }, crack() { this.noise(.18, 700, .6); this.tone(120, .2, 'sawtooth', .2, 50); },
  ping() { this.tone(880, .5, 'sine', .25, 440); }, found() { [660, 880, 1175].forEach((f, i) => this.tone(f, .18, 'triangle', .25, f, i*.09)); }, hit(p = 1) { this.noise(.08, 3200, .35); this.noise(.2+.14*p, 500+500*p, .6); this.tone(150, .22+.1*p, 'sawtooth', .25, 45); if (p > 1) this.tone(64, .5, 'sine', .5, 30); }, whoosh(d = .28) { this.noise(d, 1500, .22); this.tone(260, d, 'sine', .08, 700); },
  roar(k = 1) { // k: 声の高さ。小さい恐竜ほど高い
    this.tone(170*k, .7, 'sawtooth', .25, 60*k); this.tone(118*k, .8, 'square', .12, 48*k); this.noise(.6, 420*k, .35); }, win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .3, 'triangle', .28, f, i*.13)); }, lose() { [392, 330, 262].forEach((f, i) => this.tone(f, .35, 'triangle', .25, f*.97, i*.2)); },
  music(mood, land) { music.go(mood, land); },
};
import { migrate } from './grow.js'; import { GACHA } from './tune.js';
const KEY = 'kaseki-proto-v1', OLD = 'kaseki-horihori-v1'; // 試作版のセーブ。元のゲームのセーブ(OLD)は、読むだけで書きかえない
export const fresh = () => ({ v: 1, dinos: {}, team: [], seen: {}, amber: 0, gold: 60, bag: [], stock: {}, up: {}, st: {}, qs: [], qd: 0, fest: 0, me: null, site: 0, open: 0, beat: {}, clear: 0, mute: 0, tut: {}, sc: { done: {}, stone: 'none' }, gem: GACHA.start, cap: [], spl: {}, cid: 0 });
// sc = 物語の進行。done: 終わった出来事 / pick: 選んだ化石 / dig: 発掘地点 / skull: 頭骨の仕上がり / pet: 最初の相棒 / stone: 黒い石(none,have,lab,stolen) / duel: 初戦の結果 / card: 新人証を受け取った / old: 物語が変わる前からのセーブ
function check(s, raw) {
  if (!s || s.v !== 1 || !s.dinos || !Array.isArray(s.team) || !s.team.every(t => s.dinos[t])) return null;
  if (!s.sc) { if (!s.team.length) return null; try { if (raw && !localStorage.getItem(KEY+'-before-story')) localStorage.setItem(KEY+'-before-story', raw); } catch { /* 複製できなくても続ける */ } // 前の物語のセーブは複製して残し、恐竜と持ち物をそのまま引きつぐ
    const pet = s.dinos.d1 ? 'd1' : s.team[0]; s.sc = { done: s.me ? { P00: 1 } : {}, stone: 'none', old: 1, pick: pet, pet }; }
  const f = fresh(); return migrate({ ...f, ...s, sc: { ...f.sc, ...s.sc } });
}
const read = k => { try { const raw = localStorage.getItem(k); return raw ? check(JSON.parse(raw), k === KEY && raw) : null; } catch { return null; } };
export const load = () => read(KEY), loadOld = () => { try { const r = localStorage.getItem(OLD); return r ? check(JSON.parse(r)) : null; } catch { return null; } };
// 手動セーブ 1〜3 と、「さいしょから」の前に自動で残す p
export const slot = { get(i) { try { const q = JSON.parse(localStorage.getItem(`${KEY}-slot-${i}`)); return q && q.s ? { t: q.t, s: check(q.s) } : null; } catch { return null; } }, set(i, s) { try { localStorage.setItem(`${KEY}-slot-${i}`, JSON.stringify({ t: Date.now(), s })); return true; } catch { return false; } } };
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export const $ = (q, r = document) => r.querySelector(q);
export const wait = ms => new Promise(r => setTimeout(r, ms));
