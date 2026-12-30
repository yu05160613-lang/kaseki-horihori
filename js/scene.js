// 物語の演出: こだま掘り、波紋、章の題字、借用書、せりふの選択
import { sound, $, wait } from './fx.js';
const modal = $('#modal'), BEAT = [0, 350, 1150]; // コン、コン……コン
const show = (cls, html) => { modal.innerHTML = html; modal.className = 'show '+cls; }, hide = () => { modal.onclick = null; modal.className = ''; modal.innerHTML = ''; };
export const knockSound = () => { sound.tone(210, .16, 'sine', .55, 85); sound.noise(.05, 520, .35); };
// 暗い画面や場面の上に、音に合わせて三つの波紋を出す(音が消えていても見てわかる)
export async function knock() { const e = document.createElement('div'); e.id = 'rip'; e.innerHTML = '<i></i><i></i><i></i><p>コン、コン……コン</p>'; document.body.append(e); BEAT.forEach((t, k) => setTimeout(() => { e.children[k].className = 'on'; knockSound(); navigator.vibrate?.(18); }, 250+t)); await wait(2350); e.remove(); }
export async function card(a, b = '') { show('card', `<div><h2>${a}</h2>${b ? `<p>${b}</p>` : ''}</div>`); await new Promise(r => { const t = setTimeout(r, 2800); setTimeout(() => modal.onclick = () => { clearTimeout(t); r(); }, 500); }); hide(); }
export async function paper(tx, sign) {
  await new Promise(r => { show('paper', '<button class="fold" aria-label="紙を調べる"><i></i><b>紙を調べる</b></button>'); $('.fold', modal).onclick = () => { sound.brush(); r(); }; });
  await new Promise(r => { show('paper', `<div class="iou"><h2>借用書</h2><p>${tx}</p><p class="sg">${sign}</p><button class="main">読んだ</button></div>`); $('button', modal).onclick = () => { sound.tap(); r(); }; }); hide();
}
export async function ask(name, text, opts) { return new Promise(r => { show('say', `<div class="talk ask"><b>${name}</b>${text ? `<p>${text}</p>` : ''}<div class="row">${opts.map((o, i) => `<button class="${i ? 'sub' : 'main'}" data-i="${i}">${o}</button>`).join('')}</div></div>`); const t = Date.now(); modal.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { if (Date.now()-t < 250) return; sound.tap(); hide(); r(+b.dataset.i); }); }); }
export async function input(title, note, ph) { return new Promise(r => { show('', `<div class="box"><h2>${title}</h2><p>${note}</p><input id="nk" maxlength="8" placeholder="${ph}"><div class="row"><button class="main" id="no">決まり！</button></div></div>`); $('#no').onclick = () => { const v = $('#nk').value.trim().slice(0, 8); sound.tap(); hide(); r(v); }; }); }
// こだま掘り: お手本を見て、同じ間隔で3回たたく。2回失敗したらミミと一緒に。いつでも飛ばせる
export async function rhythm() {
  let miss = 0; return new Promise(end => {
    let taps = [], ready = false, run = 0, tm = []; const later = (f, t) => tm.push(setTimeout(f, t)), clear = () => { tm.forEach(clearTimeout); tm = []; };
    show('rhy', '<div class="rh"><h2>こだま掘り</h2><p id="rt"></p><div class="bt"><i></i><i class="g"></i><i></i></div><button id="rp"><b>岩をたたく</b></button><div class="row"><button class="sub" id="ra">もう一度聞く</button><button class="sub" id="rs">自動で成功</button></div></div>');
    const O = [...modal.querySelectorAll('.bt i')], say = t => $('#rt').innerHTML = t, pad = $('#rp'), lit = k => { O[k].classList.remove('on'); void O[k].offsetWidth; O[k].classList.add('on'); };
    const fin = () => { run++; clear(); ready = false; say('岩が、返事をした！'); O.forEach((_, k) => later(() => { lit(k); knockSound(); }, 260+BEAT[k])); sound.found(); setTimeout(() => { hide(); end(); }, 2100); pad.disabled = $('#ra').disabled = $('#rs').disabled = true; };
    const play = () => { const me = ++run; clear(); taps = []; const help = miss >= 2; ready = help; pad.disabled = !help; say(help ? 'ミミと一緒に！　光に合わせて<b>3回</b>たたこう' : 'よく聞いて、よく見て……'); const from = help ? 900 : 500; BEAT.forEach((t, k) => later(() => { lit(k); knockSound(); }, from+t)); later(() => { if (me !== run) return; if (help) { later(() => taps.length < 3 && play(), 1600); return; } ready = true; pad.disabled = false; say('同じ間隔で<b>3回</b>たたこう'); }, from+1500); };
    const judge = () => { const a = taps[1]-taps[0], b = taps[2]-taps[1]; if (miss >= 2 || (b > a*1.25 && a < 1000 && b > 330 && b < 2600)) return fin(); miss++; ready = false; pad.disabled = true; say(b <= a*1.25 ? 'おしい！　最後の1回は、<b>少し待ってから</b>' : 'おしい！　もう一度聞いてみよう'); later(play, 1500); };
    pad.onpointerdown = e => { e.preventDefault(); if (!ready) return; const t = performance.now(); if (taps.length && t-taps.at(-1) < 80) return; lit(Math.min(2, taps.length)); knockSound(); navigator.vibrate?.(15); taps.push(t); if (taps.length === 3) judge(); else if (miss < 2) { const n = taps.length; later(() => { if (ready && taps.length === n) { taps = []; say('とちゅうで止まったみたい。はじめから<b>3回</b>どうぞ'); } }, 3200); } };
    pad.onclick = e => { if (e.detail === 0 && ready) pad.onpointerdown({ preventDefault() {} }); }; $('#ra').onclick = () => { sound.tap(); play(); }; $('#rs').onclick = () => { sound.tap(); fin(); }; play();
  });
}
// 相棒の三拍の足ぶみ: 始まってからの秒数で、とびはねる高さ
export const hop = t => { for (const b of BEAT) { const p = (t-b/1000)/.24; if (p > 0 && p < 1) return Math.sin(p*Math.PI)*.13; } return 0; };

export function quake(short) { document.body.classList.add('qk'); sound.noise(short ? .7 : 1.4, 170, .9); sound.tone(58, short ? .6 : 1.3, 'sine', .5, 30); navigator.vibrate?.(short ? 120 : [160, 60, 220]); return wait(short ? 750 : 1450).then(() => document.body.classList.remove('qk')); }
// 連打で押す・掘る。連打が苦手でも、待っていれば少しずつ進んで必ず成功する
export function mash(title, label) { return new Promise(end => {
  show('rhy', `<div class="rh"><h2>${title}</h2><p>ボタンを<b>何度も</b>押そう！</p><div class="mb"><i></i></div><button id="rp"><b>${label}</b></button></div>`); let v = 0, done = false, last = 0; const bar = $('.mb i', modal), pad = $('#rp');
  const add = x => { if (done) return; v = Math.min(1, v+x); bar.style.width = v*100+'%'; if (v >= 1) { done = true; clearInterval(tm); pad.disabled = true; sound.crack(); sound.found(); navigator.vibrate?.(60); setTimeout(() => { hide(); end(); }, 650); } }, tm = setInterval(() => add(.008), 100);
  const hit = () => { const t = performance.now(); if (t-last < 45) return; last = t; sound.chip(); navigator.vibrate?.(12); pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); add(.075); }; pad.onpointerdown = e => { e.preventDefault(); hit(); }; pad.onclick = e => { if (e.detail === 0) hit(); };
}); }
