// 物語の演出: こだま掘り、波紋、章の題字、借用書、せりふの選択
import { sound, $, wait } from './fx.js';
const modal = $('#modal'), BEAT = [0, 350, 1150]; // コン、コン……コン
const show = (cls, html) => { modal.innerHTML = html; modal.className = 'show '+cls; }, hide = () => { modal.onclick = null; modal.className = ''; modal.innerHTML = ''; };
export const knockSound = () => { sound.tone(210, .16, 'sine', .55, 85); sound.noise(.05, 520, .35); };
// 暗い画面や場面の上に、音に合わせて三つの波紋を出す(音が消えていても見てわかる)
export async function knock() { const e = document.createElement('div'); e.id = 'rip'; e.innerHTML = '<i></i><i></i><i></i><p>コン、コン……コン</p>'; document.body.append(e); BEAT.forEach((t, k) => setTimeout(() => { e.children[k].className = 'on'; knockSound(); navigator.vibrate?.(18); }, 250+t)); await wait(2350); e.remove(); }
export async function card(a, b = '') { show('card', `<div><h2>${a}</h2>${b ? `<p>${b}</p>` : ''}</div>`); await new Promise(r => { const t = setTimeout(r, 2800); setTimeout(() => modal.onclick = () => { clearTimeout(t); r(); }, 500); }); hide(); }
export async function paper(tx, sign, title = '借用書') {
  await new Promise(r => { show('paper', '<button class="fold" aria-label="紙を調べる"><i></i><b>紙を調べる</b></button>'); $('.fold', modal).onclick = () => { sound.brush(); r(); }; });
  await new Promise(r => { show('paper', `<div class="iou"><h2>${title}</h2><p>${tx}</p><p class="sg">${sign}</p><button class="main">読んだ</button></div>`); $('button', modal).onclick = () => { sound.tap(); r(); }; }); hide();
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

// 録音機のつまみ合わせ。正しい所に近づくほど、文字がはっきりする
export function tune(tx) { return new Promise(end => {
  const goal = 18+Math.random()*64, C = [...tx], N = [...'ザ…ジ〜・'], w0 = goal > 50 ? 4 : 96; show('rhy', `<div class="rh"><h2>つまみを合わせよう</h2><p class="tx" aria-live="off"></p><input id="kn" type="range" min="0" max="100" step="1" value="${w0}" aria-label="録音機のつまみ"><p id="th">左右に動かして、声をさがそう</p><div class="row"><button class="main" id="ko" disabled>ここだ！</button><button class="sub" id="ka">自動で合わせる</button></div></div>`);
  const k = $('#kn'), out = $('.tx', modal); let last = 0; const see = () => { const d = Math.abs(k.value-goal), q = Math.max(0, 1-d/34); out.textContent = C.map(c => Math.random() < q*1.08 ? c : N[Math.random()*N.length|0]).join(''); out.style.opacity = .45+q*.55; $('#th').textContent = d < 5 ? '聞こえた！' : d < 16 ? 'かなり近い！' : d < 32 ? '声がまじってきた……' : 'ザーーー……'; $('#ko').disabled = d >= 5; return d; };
  const tm = setInterval(see, 170), fin = () => { clearInterval(tm); sound.found(); hide(); end(); }; see(); k.oninput = () => { const d = see(), t = performance.now(); if (t-last > 70) { last = t; sound.noise(.05, 300+d*22, .10+d/500); if (d < 16) sound.tone(300-d*5, .06, 'triangle', .10); } }; $('#ko').onclick = fin; $('#ka').onclick = () => { k.value = goal; see(); sound.tap(); setTimeout(fin, 700); };
}); }
// 揺れの記録の見くらべ。同じ形の線をえらぶ。まちがえても、何度でもえらべる
export function waves() { return new Promise(end => {
  const A = [[.9, .5, 1.6, .7], [.9, .5, 1.6, .7], [.9, 1.5, .6, .7], [.5, .9, .7, 1.5]], X0 = [[18, 32, 62, 86], [18, 32, 62, 86], [18, 40, 62, 86], [14, 38, 58, 72]], line = i => { let d = 'M0 30'; for (let x = 1; x <= 100; x++) { let y = Math.sin(x*1.9)*.8; X0[i].forEach((c, k) => { const t = (x-c)/3.4; y += Math.exp(-t*t)*A[i][k]*15*Math.cos(t*2.4); }); d += `L${x*3} ${(30-y).toFixed(1)}`; } return `<svg viewBox="0 0 300 60" aria-hidden="true"><path d="${d}"/></svg>`; }, O = [2, 1, 3];
  show('rhy', `<div class="rh wv"><h2>同じ揺れはどれ？</h2><div class="w0"><small>研究所の記録</small>${line(0)}</div><p id="th">団の記録から、同じ形の線を選ぼう</p>${O.map((q, i) => `<button data-w="${q}"><small>団の記録 ${'ABC'[i]}</small>${line(q)}</button>`).join('')}</div>`);
  modal.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { if (b.dataset.w === '1') { sound.found(); b.classList.add('ok'); $('#th').textContent = 'ぴったり重なった！'; modal.querySelectorAll('button').forEach(q => q.disabled = true); setTimeout(() => { hide(); end(); }, 1300); } else { sound.lose(); b.disabled = true; $('#th').textContent = b.dataset.w === '2' ? 'おしい！　いちばん高い山の場所がちがう' : 'おしい！　山と山の間がちがう'; } });
}); }
