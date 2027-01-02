// BGM。曲はここに書いてある音の並びを、その場で鳴らす。数字は「もとの音」からの半音の数、- はのばす、. は休み(8つで1小節)
const SONG = {
  calm: { bpm: 100, key: 60, ch: ['C', 'G', 'Am', 'Em', 'F', 'C', 'Dm', 'G', 'F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'C'], lead: '7 - 4 7 12 - 11 9|7 - - - 2 4 7 -|9 - 12 - 11 9 7 4|7 - - - . . 4 7|9 - 5 9 12 - 14 12|7 - 4 - 0 - 4 7|5 - 9 - 7 5 4 2|2 - 7 - - - . .|12 - 9 12 17 - 16 14|14 - 11 - 7 - 11 14|16 - 14 11 7 - 11 -|12 - - - 9 11 12 -|14 - 12 9 5 - 9 12|11 - 14 - 12 11 9 7|7 - 4 7 12 - - -|12 - - - . . . .', drum: '', wave: 'triangle' },
  dig: { bpm: 112, key: 57, root: 9, ch: ['Am', 'C', 'G', 'D', 'Am', 'F', 'G', 'Am', 'F', 'G', 'Am', 'Am', 'F', 'G', 'E', 'E'], lead: '0 . 0 3 7 - 5 3|3 - 7 - 10 - 7 -|10 - 5 - 2 - 5 -|9 - 5 - 7 5 3 2|0 . 0 3 7 - 10 12|12 - 8 - 7 - 5 -|5 - 2 - 5 - 7 -|0 - - - . . . .|8 - 12 - 15 - 12 -|10 - 14 - 17 - 14 -|12 - 15 - 19 - 15 -|12 - - - 10 - 7 -|8 - 12 15 12 - 8 -|10 - 14 17 14 - 10 -|11 - 14 - 11 - 8 -|7 - - - . . . .', drum: 'k.h.s.h.', wave: 'triangle' },
  battle: { bpm: 156, key: 64, root: 4, ch: ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'C', 'B', 'G', 'D', 'Am', 'Em', 'C', 'D', 'B', 'B'], lead: '0 0 3 - 7 - 5 3|0 - 7 - 10 - 7 -|8 - 12 - 15 - 12 -|14 - 10 - 9 - 7 -|0 0 3 - 7 - 5 3|12 - 10 - 7 - 3 -|8 - 7 - 5 - 3 -|11 - - - 7 - 11 -|15 - 14 - 10 - 7 -|14 - 17 - 14 - 10 -|12 - 8 - 12 - 15 -|19 - - - 15 - 12 -|15 - 12 - 8 - 12 -|17 - 14 - 10 - 14 -|11 - 14 - 17 - 14 -|11 - - - . . 7 11', drum: 'k.hks.hh', wave: 'square', push: 1 },
  boss: { bpm: 144, key: 60, ch: ['Cm', 'C#', 'Cm', 'A#m', 'G#', 'Fm', 'G', 'G'], lead: '0 - 0 1 0 - 7 -|8 - 7 5 1 - - -|0 - 0 1 3 - 7 -|10 - 13 - 10 - 8 -|12 - 15 - 12 - 8 -|8 - 12 - 8 - 5 -|11 - 14 - 17 - 14 -|11 - - - 7 - - -', drum: 'kkh.s.hk', wave: 'sawtooth', push: 1 },
  fest: { bpm: 134, key: 67, root: 7, ch: ['G', 'C', 'D', 'G', 'Em', 'C', 'D', 'G'], lead: '0 4 7 - 9 7 4 -|9 - 12 - 9 7 - -|7 - 9 - 14 - 9 -|7 - - - 4 2 0 -|12 - 9 12 16 - 12 -|9 - 12 - 9 7 4 -|2 - 4 - 7 - 9 -|7 - - - . . . .', drum: 'k.kks.k.', wave: 'square', push: 1 },
};
const NOTE = { C: 0, 'C#': 1, D: 2, E: 4, F: 5, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }, hz = m => 440*Math.pow(2, (m-69)/12);
for (const s of Object.values(SONG)) { s.bars = s.lead.split('|').map(b => b.split(' ')); s.chord = s.ch.map(c => { const mi = c.endsWith('m'), r = NOTE[mi ? c.slice(0, -1) : c]; return [r, r+(mi ? 3 : 4), r+7]; }); }
// 土地ごとに、高さと速さを少し変える
const LAND = [[0, 1], [-3, .92], [2, 1], [5, .9], [-2, 1.06], [3, .86], [0, 1.04], [4, 1.02], [-4, 1.08], [2, .98]];
let ac, out, bus, cur, tm, step, next, nb;
function note(f, t, d, type, v, to) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t+d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t+.012); g.gain.exponentialRampToValueAtTime(.0008, t+d); o.connect(g).connect(bus); o.start(t); o.stop(t+d+.02); }
function beat(t, f, d, v, hp) { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate*.3|0, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random()*2-1; } const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; q.type = hp ? 'highpass' : 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t+d); s.connect(q).connect(g).connect(bus); s.start(t); s.stop(t+d+.02); }
function play(i, t, e8) { // 8分音符1つぶん
  const s = cur.s, n = s.bars.length*8, k = i%n, pass = Math.floor(i/n), bar = k>>3, q = k&7, tr = cur.tr, c = s.chord[bar], B = s.bars[bar], v = s.wave === 'triangle' ? .15 : s.wave === 'square' ? .045 : .04;
  if (pass%3 !== 2 || s.push) { const x = B[q]; if (x !== '-' && x !== '.') { let L = 1; for (let j = k+1; j < n && s.bars[j>>3][j&7] === '-'; j++) L++; const m = s.key+tr+ +x; note(hz(m), t, e8*L*.96+.05, s.wave, v); if (pass%2) note(hz(m+12), t, e8*L*.7, 'sine', .035); } } // 3回に1回は、旋律を休ませる
  const lo = c[0]+tr+(c[0] > 6 ? 36 : 48)-12; if (s.push ? q%2 === 0 || q === 7 : q === 0 || q === 4 || (q === 7 && bar%2)) note(hz(lo+(q === 4 ? 7 : 0)), t, e8*(s.push ? .9 : 2.6), 'triangle', s.push ? .17 : .16);
  const a = c[[0, 1, 2, 1][(q>>(s.push ? 0 : 0))%4]]+tr+(c[0] > 6 ? 48 : 60); note(hz(a), t, e8*1.3, 'sine', s.push ? .045 : .06); if (q === 0) for (const h of c) note(hz(h+tr+(h > 6 ? 48 : 60)), t, e8*7.4, 'triangle', .022);
  const d = s.drum[q]; if (d === 'k') note(130, t, .16, 'sine', .26, 42); if (d === 's') beat(t, 1900, .13, .13); if (d === 'h') beat(t, 7000, .04, .045, 1);
}
function tick() { if (!cur) return; if (document.hidden || ac.state !== 'running') { next = 0; return; } const e8 = 30/(cur.s.bpm*cur.k); if (!next || next < ac.currentTime) next = ac.currentTime+.06; while (next < ac.currentTime+.24) { play(step++, next, e8); next += e8; } }
export const music = {
  bind(a, m) { ac = a; out = m; if (cur) this.go(cur.name, cur.land, 1); }, // はじめて画面にさわった時に、音の出口をもらう
  go(name, land = 0, force) { // 同じ曲なら、とぎれずに続ける
    if (!force && cur && cur.name === name && cur.land === land) return; if (bus) { const b = bus, t = ac.currentTime; b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t+.35); setTimeout(() => b.disconnect(), 700); bus = null; }
    clearInterval(tm); if (!SONG[name]) { cur = null; return; } const [tr, k] = name === 'dig' ? LAND[land] || LAND[0] : [0, 1]; cur = { name, land, s: SONG[name], tr, k }; if (!ac) return;
    bus = ac.createGain(); bus.gain.setValueAtTime(0, ac.currentTime); bus.gain.linearRampToValueAtTime(.95, ac.currentTime+.5); bus.connect(out); step = 0; next = 0; tm = setInterval(tick, 70);
  }, song: SONG, render(a, m, name, sec, land = 0) { ac = a; out = m; bus = a.createGain(); bus.gain.value = .95; bus.connect(m); const [tr, k] = name === 'dig' ? LAND[land] : [0, 1]; cur = { name, s: SONG[name], tr, k }; nb = null; const e8 = 30/(SONG[name].bpm*k); for (let i = 0; i*e8 < sec; i++) play(i, i*e8, e8); cur = null; bus = null; }, // 確認用に書き出す
};
