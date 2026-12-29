import { Renderer, M, hex } from './gl.js'; import { loadRaws, dinoMesh, palette, ground, scenery, marker, person, personPal, loadHero, mimi, hero as heroModel, pickaxe, town, road, signpost } from './models.js';
import * as D from './data.js'; import * as T from './story.js'; import { sound, load, save, fresh, wipe, $, wait } from './fx.js'; import { Cleaning } from './clean.js'; import { Battle, actor } from './battle.js';
const ui = $('#ui'), modal = $('#modal'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); const app = { mode: 'title' }; let S = load() || fresh(), hadSave = !!load(), R, F = null, C = null, B = null, V = null, last = 0, time = 0;
const put = () => save(S), type = t => `<span class="ty" style="background:${D.TYPES[t].c}">${D.TYPES[t].n}</span>`, stars = n => '★'.repeat(n);
const KIND = { n: '', e: '進化', b: 'エリアの主', l: '最後の主', p: '幻' };
const seen = id => S.seen[id] = 1, own = id => S.dinos[id], pick = a => a[Math.random()*a.length|0];
const TOWN = { n: 'ツチナミの街', sky: ['#5fb3dc', '#e9f3d8'], fog: '#dcebcf', g: '#8fb35e', leaf: '#4f9a4f', crystal: '#ffcf5a' }, bgs = i => i === 'town' ? TOWN : D.SITES[i];
const bg = i => { const s = bgs(i); app.bg = i; document.body.style.background = `linear-gradient(${s.sky[0]},${s.fog} 24%)`; };
function dialog(html, btns) { return new Promise(r => { modal.innerHTML = `<div class="box">${html}<div class="row">${btns.map((b, i) => `<button class="${i ? 'sub' : 'main'}" data-i="${i}">${b}</button>`).join('')}</div></div>`; modal.className = 'show'; modal.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { sound.tap(); modal.className = ''; r(+b.dataset.i); }); }); }
const me = () => S.me?.n || '見習い';
// ミミの表情。会話の行に3つ目の値('angry'など)を書くと指定でき、なければ言葉から選ぶ
const mood = { mimi: 'normal' };
const guess = t => /ちがうよ|止めてるんだ/.test(t) ? 'angry' : /弱い|止まりかけ|さむい|消えちゃう|こわがって|熱い|じめじめ/.test(t) ? 'trouble' : /あれ|え、|こわれる…|何か、/.test(t) ? 'surprise' : /気になる|伝えなきゃ|杭の気配|にごった音|しずめよう|なかった/.test(t) ? 'serious' : /聞こえるの|見えるよ|近づいて/.test(t) ? 'normal' : 'smile';
// ミミが話すあいだ、カメラがミミの正面へ寄る(近くにいる時だけ)
const cu = { on: false, k: 0 }, calm = matchMedia('(prefers-reduced-motion: reduce)');
const cuWho = () => app.mode === 'field' && F ? F.npc.find(q => q.per === 'mimi' && Math.hypot(q.x-F.x, q.z-F.z) < 5) : null;
const mix = (a, b, k) => a.map((v, i) => v+(b[i]-v)*k);
async function talk(key, extra) { // 会話ウィンドウ
  const L = extra || T.STORY[key]; if (!L) return; if (drag) up({ pointerId: drag.id });
  for (const [who, tx, ex] of L) await new Promise(r => { if (who === 'mimi') mood.mimi = ex || guess(tx); cu.on = !!cuWho() && (who === 'mimi' || (cu.on && who === 'me')); modal.innerHTML = `<div class="talk"><b>${esc(T.NAME[who] || who)}</b><p>${esc(tx.replaceAll('{me}', me()))}</p><i>▼</i></div>`; modal.className = 'show say'; sound.tone(T.NAME[who] === 'ミミ' ? 520 : 300, .06, 'triangle', .12); const t = Date.now(); modal.onclick = () => { if (Date.now()-t < 220) return; modal.onclick = null; sound.tap(); r(); }; });
  modal.className = ''; modal.innerHTML = ''; mood.mimi = 'smile'; cu.on = false;
}
const once = async k => { if (S.st[k]) return; S.st[k] = 1; put(); await talk(k); };
function hero() { // 主人公の名前と見た目
  return new Promise(r => { let c = S.me?.c || 0, hh = S.me?.h || 0; const V0 = V, m0 = app.mode; modal.className = 'show low'; V = { list: [], yaw: 0, spin: 0, portrait: 1 }; app.mode = 'portrait'; ui.style.visibility = 'hidden'; const live = () => S.me = { ...(S.me || {}), n: S.me?.n || 'ホリ', c, h: hh }; live(); modal.innerHTML = `<div class="box"><h2>あなたのことを教えて</h2><p>名前</p><input id="nm" maxlength="8" value="${esc(S.me?.n || 'ホリ')}"><p>服の色</p><div class="row lk">${T.LOOKS.map((l, i) => `<button data-c="${i}" style="background:${['#f97a1c', '#349e8a', '#c4344e', '#7a5cbe'][i]}" aria-label="服の色${i+1}"></button>`).join('')}</div><div class="row"><button class="main" id="hd">これで決まり!</button></div></div>`;
    const mark = () => modal.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('sel', +b.dataset.c === c)); const mh = () => modal.querySelectorAll('[data-h]').forEach(b => b.classList.toggle('sel', +b.dataset.h === hh)); mark(); mh(); modal.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { sound.tap(); c = +b.dataset.c; live(); mark(); }); modal.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { sound.tap(); hh = +b.dataset.h; live(); mh(); });
    $('#hd').onclick = () => { S.me = { n: $('#nm').value.trim().slice(0, 8) || 'ホリ', c, h: hh }; V = V0; app.mode = m0; ui.style.visibility = ''; put(); sound.found(); modal.className = ''; modal.innerHTML = ''; r(); }; });
}
const setMode = m => { app.mode = m; ui.className = m; };

// タイトル
function title() {
  F = B = C = null; setMode('title'); bg(0); sound.music('calm'); V = { list: ['d1'], yaw: .8, spin: .25, hero: 1 };
  ui.innerHTML = `<div class="ttl"><h1><span>カセキ</span>ホリホリ</h1><p>掘って、削って、よみがえれ!</p></div><div class="tbtn"><button class="main" id="go">${hadSave ? 'つづきから' : 'はじめる'}</button>${hadSave ? '<button class="sub" id="nw">さいしょから</button>' : ''}</div>`;
  $('#go').onclick = async () => { sound.start(); sound.set(!S.mute); sound.tap(); if (!hadSave) { hadSave = true; put(); } base(); };
  const n = $('#nw'); if (n) n.onclick = async () => { if (await dialog('<h2>さいしょから始める?</h2><p>今のセーブは消えて、元に戻せません。</p>', ['やめる', '消して始める']) === 1) { wipe(); S = fresh(); hadSave = false; title(); } };
}
// 街: 歩いて人に話しかける
const at = { x: 0, z: 2.6, a: Math.PI };
const WAY = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }, ROADS = { town: { N: 0, E: 1, W: 2 }, 0: { S: 'town', N: 4 }, 1: { W: 'town' }, 2: { E: 'town', N: 3 }, 3: { S: 2 }, 4: { S: 0, N: 5 }, 5: { S: 4 } };
const placeName = k => k === 'town' ? TOWN.n : D.SITES[k].n, shut = k => k !== 'town' && k > S.open;
const gatePos = (k, d) => { const R = k === 'town' ? 15 : 13, [x, z] = WAY[d]; return [x*R, z*R+(k === 'town' && x ? -.8 : 0)]; };
function exits(k) { return Object.entries(ROADS[k]).map(([d, to]) => { const [x, z] = gatePos(k, d); return { x, z, d, to, label: `${{ N: '↑', S: '↓', E: '→', W: '←' }[d]} ${shut(to) ? '？？？' : placeName(to)}`, exit: 1 }; }); }
function arrive(k, from) { const d = Object.keys(ROADS[k]).find(q => ROADS[k][q] === from), [x, z] = gatePos(k, d), [u, v] = WAY[d]; return { x: x-u*2.6, z: z-v*2.6, a: Math.atan2(-u, -v) }; }
async function travel(to) { // 門や道の先へ歩いて移動
  if (app.move) return; app.move = 1; const from = F.town ? 'town' : F.i, f = $('#fade'); f.className = 'on'; sound.noise(.35, 700, .18); await wait(330); drag = null; const p = arrive(to, from);
  if (to === 'town') { Object.assign(at, p); base(); } else field(to, null, p); await wait(120); f.className = ''; app.move = 0; const t = document.createElement('div'); t.className = 'place'; t.textContent = placeName(to); ui.append(t); setTimeout(() => t.remove(), 1900);
}
function npc(key, x, z, a, label, btn, fn) { return { x, z, a, a0: a, per: key, label, btn, fn }; }
let townMesh, townRoad;
async function base() {
  B = C = null; const first = !S.me; setMode('field'); bg('town'); sound.music('calm'); V = null; const keepAt = { ...at };
  const sc = townMesh ||= town(15); townRoad ||= road([[[0, -.8], [0, -8], [.3, -12], [0, -19]], [[0, -.8], [8, -.8], [19, -.8]], [[0, -.8], [-8, -.8], [-19, -.8]], [[0, -.8], [0, 4], [.2, 8.6]], [[0, 5.2], [-4, 7.6], [-7, 6.4]], [[0, 5.2], [4, 8.8], [7.4, 6.4]]], .85);
  F = { town: 1, s: TOWN, rad: 15, ...keepAt, w: 0, sc, road: townRoad, ex: exits('town'), ping: [0, 0, 99, 0], spots: [], npc: [], pal: palette(['#fff', '#fff', '#fff', '#fff', '#fff', '#fff', '#fff', '#4a7fb0', '#f0bd45', TOWN.crystal]) }; F.rp = F.pal.slice(); for (let k = 0; k < 9; k += 3) F.rp.set(hex('#cdb58c'), k);
  F.pal.set(hex(TOWN.leaf), 36); F.pal.set(hex('#a9a39a'), 42); F.pal.set(hex('#6f6a70'), 45); F.gp = F.pal.slice(); for (let k = 0; k < 9; k += 3) F.gp.set(hex(TOWN.g), k); follow(1);
  const T2 = () => sound.tap(), step = S.beat.b5 ? 6 : S.open;
  F.npc = [
    npc('donga', -3.4, -2.2, .3, '🔨 工房', '🔨 岩を削る', async () => { if (!S.tut.d || !S.bag.length) { S.tut.d = 1; put(); await talk(0, [['donga', S.bag.length ? '持ち帰った岩はここで削るんだ。さあ、腕を見せてみろ!' : pick(T.TIPS)]]); } if (S.bag.length) shop.work(); }),
    npc('charin', 4, -2.1, 0, '🛒 道具屋', '🛒 買い物', async () => { if (!S.tut.sh) { S.tut.sh = 1; put(); await talk(0, [['charin', 'いらっしゃい! いい道具は、いい化石を呼ぶのよ。ちゃりんとお代はいただくけどね。']]); } shop.open(); }),
    npc('yorozu', -4.0, 1.9, .6, '📜 依頼', '📜 依頼を見る', quests), npc('banzuke', 3.2, 3.0, -.4, '🥁 地鳴り祭', '🥁 祭りに出る', festival),
    npc('mimi', 1.5, .9, 0, 'ミミ', '💬 話す', () => talk(0, [['mimi', T.HINT[step]]])), ...F.ex,
  ]; if (S.beat.b4 && S.beat.b5) F.npc.push(npc('shijima', -1.9, 3.4, .5, 'シジマ博士', '💬 話す', () => talk(0, [['shijima', pick(['ゆれに強い家の図面を描いている。…今度は、守るための研究だ。', '君の恐竜の足音を聞くと、不思議と落ち着くよ。'])]])));
  ui.innerHTML = `<div class="top"><b>${TOWN.n}</b><span>💰${S.gold} 🟠${S.amber} 🎒${S.bag.length}</span><button id="mu">${S.mute ? '🔇' : '🔊'}</button></div><p class="hint" id="ht">画面をなぞって歩く</p><div id="labs"></div><button id="mn" class="ping">📖<small>手帳</small></button><button id="act" class="main act hide"></button><div id="stick" class="hide"><i></i></div>`; labels();
  $('#mu').onclick = () => { S.mute = S.mute ? 0 : 1; sound.start(); sound.set(!S.mute); put(); $('#mu').textContent = S.mute ? '🔇' : '🔊'; }; $('#act').onclick = () => { if (F?.near && !modal.className) { T2(); act(F.near); } }; $('#mn').onclick = () => { T2(); notebook(); };
  if (first) { await hero(); } if (!S.st.open) await once('open');
}
function labels() { const l = $('#labs'); if (l) l.innerHTML = F.npc.map(q => q.label ? `<span class="${q.boss ? 'bs' : ''}">${esc(q.label)}</span>` : '<span></span>').join(''); }
async function notebook() {
  const k = await dialog(`<h2>${esc(me())}の手帳</h2><p class="note">復活 ${Object.keys(S.dinos).length}/${D.DINOS.length}体・依頼 ${S.qd}件・祭り ${S.fest ? T.FEST[S.fest-1]+' 優勝' : 'これから'}</p>`, ['チーム', '図鑑', '服と名前', 'とじる']); if (k === 0) team(); if (k === 1) dex(); if (k === 2) hero();
}
// 依頼: いつでも3つ。手帳のかわりに掲示板で進み具合を見る
function newQuest() { const used = S.qs.map(q => q.i), i = pick(T.QUEST.map((_, i) => i).filter(i => !used.includes(i))); return { i, c: 0 }; }
function progress(t, o = {}) { for (const q of S.qs) { const d = T.QUEST[q.i]; if (d.t === t && q.c < d.n && (d.m === undefined || o.q >= d.m) && (d.k === undefined || o.part === d.k)) q.c++; } }
async function quests() {
  while (S.qs.length < 3) S.qs.push(newQuest()); put(); if (!S.tut.q) { S.tut.q = 1; put(); await talk(0, [['yorozu', 'ひっひっ、村の頼みごとは、このヨロズ婆におまかせ。かなえてやれば、お礼がもらえるよ。']]); }
  setMode('list'); V = null; const pay = d => 70+S.open*35+(d.amber ? 30 : 0);
  ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>📜 依頼板</b><span>${S.qd}件達成</span></div><div class="sheet full"><div class="shop">${S.qs.map((q, i) => { const d = T.QUEST[q.i], ok = q.c >= d.n; return `<div><p><b>${d.who}</b><br>「${d.x.replace('{n}', d.n).replace('{m}', d.m)}」<br><small>${q.c}/${d.n} ・お礼 💰${pay(d)}${d.amber ? ' 🟠1' : ''}</small></p><button data-i="${i}" class="${ok ? 'main' : 'sub'}">${ok ? '報告' : 'やめる'}</button></div>`; }).join('')}</div></div>`;
  $('#bk').onclick = () => { sound.tap(); base(); }; ui.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => { const i = +b.dataset.i, q = S.qs[i], d = T.QUEST[q.i], nq = newQuest(); if (q.c >= d.n) { S.gold += pay(d); if (d.amber) S.amber++; S.qd++; S.qs[i] = nq; put(); sound.win(); await dialog(`<h2>依頼達成!</h2><p>${d.who}「ありがとう!」</p><p>💰+${pay(d)}${d.amber ? ' 🟠+1' : ''}</p>`, ['どういたしまして']); } else { sound.tap(); if (await dialog('<p>この依頼をやめて、別の依頼に変えますか?</p>', ['変える', 'つづける'])) return; S.qs[i] = nq; put(); } quests(); });
}
// 地鳴り祭: 3連戦の勝ち抜き
async function festival() {
  if (!S.beat.b0) return talk(0, [['banzuke', 'もうすぐ「地鳴り祭」がはじまるよ! 赤岩の谷の主に認められたら、出場させてあげよう。']]); const open = Math.min(5, S.beat.b5 ? 5 : S.open-1), k = Math.min(S.fest, open);
  if (S.fest > open && S.fest < 6) return talk(0, [['banzuke', `次は${T.FEST[S.fest]}! 新しい土地の主を倒したら、またおいで。`]]); if (!S.tut.fs) { S.tut.fs = 1; put(); await talk(0, [['banzuke', 'さあさあ、大地に足音をひびかせる地鳴り祭! 3人抜きできたら優勝だ!'], ['hayate', 'おれはハヤテ。どの部でも、決勝で待ってるぜ!']]); }
  if (await dialog(`<h2>🥁 ${T.FEST[k]}</h2><p>3連戦の勝ち抜きです。1戦ごとに恐竜は元気になります。</p><p class="note">目安 Lv${D.SITES[k].lv+4}</p>`, ['出場する!', 'やめる'])) return; const home = F, s = D.SITES[k];
  for (let i = 0; i < 3; i++) {
    const names = [...T.FESTERS[k], 'ハヤテ'], foes = s.pool.slice().sort(() => Math.random()-.5).slice(0, Math.min(3, 2+i)).map(id => ({ id, lv: s.lv+2+i, q: 70+k*3 })); if (i === 2) await talk(0, [['hayate', pick(['来たな、{me}! 手かげんなしだぜ!', '今日こそ勝つ! いくぞ、{me}!'])]]);
    if (!await arena({ name: names[i], foes, per: i === 2 ? 'hayate' : 'r'+i }, home)) { S.team.forEach(id => gain(S.dinos[id], 8+s.lv)); put(); await dialog(`<h2>${i+1}戦目で敗退…</h2><p>いい勝負だった! 少しだけけいけんを得た。</p>`, ['また来よう']); return base(); }
    S.team.forEach(id => gain(S.dinos[id], 12+s.lv*3)); progress('win'); put(); if (i < 2) await dialog(`<h2>${i+1}人抜き!</h2><p>あと${2-i}人で優勝です。</p>`, ['次の試合へ']);
  }
  const first = S.fest <= k, g = (150+k*110)*(first ? 1 : .5); S.gold += g; if (first) { S.fest = k+1; S.amber += 2; } put(); sound.win(); await talk(0, [['hayate', first ? 'くーっ、やられた! 次の部でまた勝負だ、{me}!' : 'つえーなあ。もっときたえてくる!']]); await dialog(`<h2>🏆 ${T.FEST[k]} 優勝!</h2><p>賞金 💰+${g}${first ? '、🟠+2' : ''}</p>${first && k === 5 ? '<p><b>全部門せいは! あなたは地鳴り祭の大横綱です。</b></p>' : ''}`, ['やった!']); base();
}
function arena(n, home) { return new Promise(r => { n.foes.forEach(f => seen(f.id)); F = home; setMode('battle'); sound.music('battle'); B = new Battle(app, ui, S.team.map(id => S.dinos[id]), n.foes, { name: n.name, per: n.per }, w => { B = null; r(w); }); }); }
function team() {
  setMode('list'); V = { list: S.team, yaw: .7, spin: 0 }; const all = Object.values(S.dinos).sort((a, b) => b.lv-a.lv);
  ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>チーム (${S.team.length}/3)</b><span></span></div><div class="sheet tall"><p class="note">タップでくわしく。先頭の恐竜が最初に戦います。</p><div class="cards">${all.map(u => { const s = D.get(u.id), k = S.team.indexOf(u.id); return `<button data-d="${u.id}" class="${k >= 0 ? 'in' : ''}" style="--c:${s.c[1]};--e:${s.c[4]}"><i class="sw"></i><b>${s.n}</b><small>Lv${u.lv} ${type(s.type)}</small>${k >= 0 ? `<em>${k+1}</em>` : ''}${s.evo && !own(s.evo) && u.lv >= D.EVO_LV ? '<em class="ev">進化可</em>' : ''}</button>`; }).join('')}</div></div>`;
  $('#bk').onclick = () => { sound.tap(); base(); }; ui.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { sound.tap(); detail(b.dataset.d, team); });
}
function dex() {
  setMode('list'); V = null; ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>恐竜図鑑</b><span>${Object.keys(S.dinos).length}/${D.DINOS.length}</span></div><div class="sheet full"><div class="cards">${D.DINOS.map(s => { const h = own(s.id), e = S.seen[s.id]; return `<button data-d="${s.id}" class="${h ? 'in' : ''} ${h || e ? '' : 'unk'}" style="--c:${h || e ? s.c[1] : '#555'};--e:${h || e ? s.c[4] : '#444'}"><i class="sw"></i><b>${h || e ? s.n : '???'}</b><small>No.${s.no} ${KIND[s.kind] || stars(s.rare)}</small></button>`; }).join('')}</div></div>`;
  $('#bk').onclick = () => { sound.tap(); base(); }; ui.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const id = b.dataset.d; if (own(id) || S.seen[id]) { sound.tap(); detail(id, dex); } });
}
function detail(id, back) {
  const s = D.get(id), u = own(id); setMode('detail'); V = { list: [id], yaw: .8, spin: .5, drag: true }; const st = D.stat(u || { id, lv: 1, q: 60 }), i = S.team.indexOf(id), e = s.evo && D.get(s.evo), site = D.SITES.filter(q => q.i <= S.open && q.pool.includes(id)).map(q => q.n).join('、');
  ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>No.${s.no}</b><span>${KIND[s.kind] || stars(s.rare)}</span></div><div class="sheet"><h2>${s.n} ${type(s.type)}</h2>${u ? `<p class="note">Lv${u.lv} けいけん ${u.xp}/${D.xpNeed(u.lv)} 仕上がり ${D.quality(u)}%</p>${parts(u.pt || D.ALL(D.quality(u)))}` : `<p class="note">まだ復活していません。${site ? '見つかる場所: '+site : ''}</p>${S.stock[id] ? parts(S.stock[id]) : ''}`}<p class="note">得意な間合い: <b>${D.RANGE[D.trait(s).range]}</b> / 後衛の応援: <b>${D.supText(D.trait(s).sup)}</b></p><div class="st"><span>HP<b>${st.hp}</b></span><span>攻撃<b>${Math.round(st.atk)}</b></span><span>防御<b>${Math.round(st.def)}</b></span></div><div class="sk">${D.skills(s).map((k, j) => `<div ${u && j >= D.nSkills(u) ? 'style="opacity:.45"' : ''}><b>${u && j >= D.nSkills(u) ? '🔒' : ''}${k.n}</b><small>🔥${k.c} 威力${k.p} ${k.e ? D.FX[k.e] : ''}</small></div>`).join('')}</div>${u ? `<div class="row"><button class="${i < 0 ? 'main' : 'sub'}" id="tg">${i < 0 ? 'チームに入れる' : 'チームから外す'}</button>${i > 0 ? '<button class="sub" id="ld">先頭にする</button>' : ''}</div>` : ''}${u && e && !own(e.id) ? `<button class="main evo" id="ev" ${u.lv < D.EVO_LV || !S.amber ? 'disabled' : ''}>進化する (Lv${D.EVO_LV}・こはく1)</button>` : ''}</div>`;
  $('#bk').onclick = () => { sound.tap(); back(); };
  const g = $('#tg'); if (g) g.onclick = async () => { sound.tap(); if (i >= 0) { if (S.team.length === 1) return dialog('<p>チームには1体以上必要です。</p>', ['OK']); S.team.splice(i, 1); } else if (S.team.length >= 3) { const k = await dialog('<h2>だれと入れかえる?</h2>', [...S.team.map(t => D.get(t).n), 'やめる']); if (k === 3) return; S.team[k] = id; } else S.team.push(id); put(); detail(id, back); };
  const l = $('#ld'); if (l) l.onclick = () => { sound.tap(); S.team.splice(i, 1); S.team.unshift(id); put(); detail(id, back); };
  const v = $('#ev'); if (v) v.onclick = async () => { if (await dialog(`<h2>${s.n}を進化させる?</h2><p>姿と強さが変わります。元の姿には戻せません。</p>`, ['進化させる', 'やめる'])) return; S.amber--; delete S.dinos[id]; S.dinos[e.id] = { ...u, id: e.id, pt: u.pt || D.ALL(D.quality(u)) }; seen(e.id); S.team = S.team.map(t => t === id ? e.id : t); put(); reveal(e.id, `${s.n}は${e.n}に進化した!`, () => detail(e.id, team), id); };
}
// 復活・進化の演出
function reveal(id, msg, next, from) { setMode('reveal'); sound.music(); bg(5); V = { list: [from || id], yaw: .8, spin: 3, white: 1, from, to: id, t: 0 }; ui.innerHTML = `<div class="rv"><h2></h2></div>`; sound.tone(110, 2, 'sine', .3, 880); setTimeout(() => { if (app.mode !== 'reveal') return; V.list = [id]; V.spin = .5; V.done = 1; V.t = 0; sound.roar(); sound.win(); navigator.vibrate?.(80); const s = D.get(id); $('.rv').innerHTML = `<div>${type(s.type)} ${KIND[s.kind] || stars(s.rare)}</div><h2>${msg}</h2><button class="main" id="ok">つぎへ</button>`; $('#ok').onclick = () => { sound.tap(); next(); }; }, 2100); }

const parts = pt => `<div class="pts">${D.PARTS.map((n, i) => `<span class="${pt[i] ? 'on' : ''}">${n}<b>${pt[i] ? pt[i] : '―'}</b></span>`).join('')}</div>`;
const bagMax = () => 8+(S.up.bag || 0)*4;
const shop = {
  work() { // 工房: 持ち帰った岩を削る
    setMode('list'); V = null; bg('town'); F = null; ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>🔨 工房</b><span>${S.bag.length}/${bagMax()}</span></div><div class="sheet full"><p class="note">${S.bag.length ? '削る岩を選ぼう。<b>頭</b>があると復活でき、胴・腕・脚がそろうと強くなり、わざも増えます。' : '岩がありません。発掘に行って持ち帰ろう!'}</p><div class="cards">${S.bag.map((r, i) => `<button data-i="${i}" class="rk"><b style="font-size:30px">${D.ROCK[r.kind][0]}</b><b>${D.ROCK[r.kind][1]}</b><small>${D.SITES[r.s].n}</small></button>`).join('')}</div></div>`;
    $('#bk').onclick = () => { sound.tap(); base(); }; ui.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { sound.tap(); shop.clean(+b.dataset.i); });
  },
  async clean(i) {
    const r = S.bag[i]; setMode('clean'); V = null; sound.music('dig'); const c = new Cleaning(ui, D.get(r.id), r, S.up, q => { C = null; S.bag.splice(S.bag.indexOf(r), 1); result(r, q); });
    if (r.kind === 'big') $('#ctip').textContent = '全身が入った大岩。道具が小さく感じるほど大きい!'; if (r.kind === 'flip') $('#ctip').textContent = '表と裏の両方に骨がある。裏返して両面を削ろう!';
    if (!S.tut.w) { S.tut.w = 1; put(); await dialog('<h2>クリーニング</h2><p><b>タガネ</b>で岩を大きく割り、骨が見えたら<b>ヤスリ</b>でなぞって仕上げよう。骨をタガネでたたくとキズがつきます。</p><p><b>50%以上</b>で成功です。</p>', ['はじめる']); } C = c;
  },
  open() {
    setMode('list'); V = null; const cost = q => q.p*((S.up[q.k] || 0)+1); ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>🛒 道具屋</b><span>💰${S.gold}</span></div><div class="sheet full"><p class="note">お金は勝負、宝石岩、重なった化石で手に入ります。</p><div class="shop">${D.SHOP.map((q, i) => { const l = S.up[q.k] || 0; return `<div><p><b>${q.n}</b> ${'●'.repeat(l)}${'○'.repeat(q.max-l)}<br><small>${q.t}</small></p><button data-i="${i}" class="main" ${l >= q.max || S.gold < cost(q) ? 'disabled' : ''}>${l >= q.max ? '完成' : '💰'+cost(q)}</button></div>`; }).join('')}</div></div>`;
    $('#bk').onclick = () => { sound.tap(); base(); }; ui.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const q = D.SHOP[+b.dataset.i]; S.gold -= cost(q); S.up[q.k] = (S.up[q.k] || 0)+1; put(); sound.found(); shop.open(); });
  },
};
async function result(r, res) { // クリーニングの結果
  put(); const s = D.get(r.id), back = () => { sound.music('calm'); S.bag.length ? shop.work() : base(); }, q = res.q;
  if (!res.ok) { sound.lose(); await dialog(`<h2>仕上がり ${q}%</h2><p>失敗…。化石はくずれてしまった。50%以上をめざそう。</p>`, ['つぎへ']); return back(); }
  progress('clean', { q }); if (r.kind === 'gem') { progress('gem'); const g = Math.round(q*(1+r.s*.5)); S.gold += g; put(); sound.found(); await dialog(`<h2>宝石を掘り出した!</h2><p>仕上がり ${q}% → 💰+${g}</p>`, ['やった!']); return back(); }
  if (r.kind === 'amber') { S.amber++; put(); sound.found(); await dialog(`<h2>こはくを手に入れた!</h2><p>仕上がり ${q}%<br>Lv${D.EVO_LV}以上の決まった恐竜を進化させられます。</p>`, ['やった!']); return back(); }
  progress(r.kind === 'normal' ? 'part' : 'whole', { part: r.part }); const whole = r.kind !== 'normal', idx = whole ? [0, 1, 2, 3] : [r.part], u = own(r.id) || Object.values(S.dinos).find(d => D.get(d.id).from === r.id), pt = u ? (u.pt ||= D.ALL(D.quality(u))) : (S.stock[r.id] ||= [0, 0, 0, 0]); let up = 0, gold = 0; const n0 = pt.filter(Boolean).length;
  for (const i of idx) if (q > pt[i]) { if (pt[i]) gold += 15; pt[i] = q; up++; } else gold += 20; S.gold += gold; seen(r.id); const nm = whole ? '全身' : D.PARTS[r.part], gt = gold ? `<br>重なった分は 💰+${gold}` : '';
  if (u) { const n1 = pt.filter(Boolean).length, x = gain(u, 10+u.lv*2); put(); sound.found(); await dialog(`<h2>${s.n}の${nm}</h2><p>仕上がり ${q}%${up ? '<br>'+D.get(u.id).n+'が強くなった!' : ''}${n1 > n0 && (n1 === 2 || n1 === 4) ? '<br><b>新しいわざを使えるようになった!</b>' : ''}${x ? `<br>Lv${u.lv}になった!` : ''}${gt}</p>${parts(pt)}`, ['つぎへ']); return back(); }
  if (!pt[0]) { put(); sound.found(); await dialog(`<h2>${s.n}の${nm}</h2><p>仕上がり ${q}%<br><b>頭</b>の化石が見つかれば復活できます。</p>${parts(pt)}`, ['つぎへ']); return back(); }
  progress('revive'); S.dinos[r.id] = { id: r.id, lv: Math.max(1, D.SITES[r.s].lv-1), xp: 0, pt }; delete S.stock[r.id]; const joined = S.team.length < 3; if (joined) S.team.push(r.id); put(); reveal(r.id, `${s.n}がよみがえった!<small>仕上がり ${q}%${joined ? ' / チームに入った' : ''}</small>`, back);
}

// フィールド探索
const RAD = 13;
async function field(i, keep, from) {
  const s = D.SITES[i]; S.site = i; put(); setMode('field'); bg(i); sound.music('dig'); V = B = C = null;
  if (keep) F = keep; else {
    const gaps = Object.keys(ROADS[i]).map(d => WAY[d]), sc = scenery(s.kind, 77+i*31, RAD, gaps); F = { i, s, rad: RAD, ...(from || arrive(i, Object.values(ROADS[i])[0])), w: 0, sc, ex: exits(i), road: road(gaps.map(([x, z]) => Array.from({ length: 26 }, (_, k) => { const t = k*.78, w = Math.sin(t*.52)*Math.min(1, t/3)*Math.max(0, 1-t/12)*1.1; return [x*t+z*w, z*t+x*w]; })), .8), ping: [0, 0, 99, 0], spots: [], npc: [], found: 0, pal: palette(['#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff',s.crystal]), gp: null, mk: marker() };
    F.pal.set(hex(s.leaf), 36); F.gp = F.pal.slice(); for (let k = 0; k < 9; k += 3) F.gp.set(hex(s.g), k); F.rp = F.gp.slice(); for (let k = 0; k < 9; k++) F.rp[k] = s.i === 3 ? F.rp[k]*.86 : Math.min(1, F.rp[k]*(s.i > 3 ? 1.35 : 1.22)+.03); F.pal.set(hex(s.i === 3 ? '#c3d5e2' : s.i > 3 ? '#4a3f48' : '#a58b74'), 42); F.pal.set(hex(s.i === 3 ? '#93adc4' : s.i > 3 ? '#352c38' : '#7b675a'), 45);
    for (let k = 0; k < 5; k++) spot(); rivals(); follow(1);
  }
  ui.innerHTML = `<div class="top"><button id="bk">🏠 帰る</button><b>${s.n}</b><span id="bn">🎒${S.bag.length}/${bagMax()}</span></div><p class="hint" id="ht">画面をなぞって歩く</p><div id="labs"></div><button id="pg" class="ping">📡<small>音波</small></button><button id="act" class="main act hide"></button><div id="stick" class="hide"><i></i></div>`;
  $('#bk').onclick = () => { sound.tap(); at.x = 0; at.z = 2.6; at.a = Math.PI; base(); }; $('#pg').onclick = ping; $('#act').onclick = () => F?.near && !modal.className && act(F.near); F.near = null; labels();
  await once('f'+i);
}
function free() { for (let k = 0; k < 60; k++) { const a = Math.random()*6.283, d = 3+Math.random()*(RAD-4), x = Math.cos(a)*d, z = Math.sin(a)*d; if (!F.sc.solid.some(q => Math.hypot(q[0]-x, q[1]-z) < 1.2+q[2]) && ![...F.spots, ...F.npc].some(q => Math.hypot(q.x-x, q.z-z) < 2.2)) return { x, z }; } return { x: 3, z: 3 }; }
function spot() { const s = F.s, ph = S.beat['b'+F.i] && !own(s.phantom) && !F.spots.some(q => q.ph) && Math.random() < .12; const w = s.pool.flatMap(id => Array([0, 6, 4, 2][D.get(id).rare]*(own(id) ? 2 : 3)).fill(id)), x = Math.random(), kind = ph ? pick(['big', 'flip']) : x < .74 ? 'normal' : x < .82 ? 'gem' : x < .88 ? 'amber' : x < .94 ? 'big' : 'flip'; let id = ph ? s.phantom : pick(w); const st = Object.keys(S.stock).filter(k => s.pool.includes(k)); if (kind === 'normal' && st.length && Math.random() < .3) id = pick(st);
  const have = (own(id)?.pt) || S.stock[id] || [0, 0, 0, 0], miss = [0, 1, 2, 3].filter(k => !have[k]); F.spots.push({ ...free(), id, ph, kind, on: 0, part: miss.includes(0) && Math.random() < .55 ? 0 : miss.length && Math.random() < .7 ? pick(miss) : pick([0, 1, 2, 3]) }); }
function rivals() {
  F.npc = []; const s = F.s, i = F.i, u = (id, lv) => ({ id, lv, q: 70 }), some = n => s.pool.slice().sort(() => Math.random()-.5).slice(0, n);
  [0, 1].forEach(k => F.npc.push({ ...free(), a: Math.random()*6, name: D.RIVALS[i][k], label: D.RIVALS[i][k], per: 'r'+k, foes: some(Math.min(3, 1+k+i)).map(id => u(id, s.lv+k*2)), key: 'r'+i+k }));
  if (S.beat['r'+i+0] && !S.beat['m'+i] && !S.beat['b'+i]) F.npc.push({ ...free(), a: 0, name: i > 3 ? 'シジマ博士' : '無音堂の隊員', label: i > 3 ? '❗シジマ博士' : '❗無音堂', per: i > 3 ? 'shijima' : 'muon', wedge: 1, foes: some(Math.min(3, 2+i)).map(id => u(id, s.lv+2)), key: 'm'+i });
  if (S.beat['b'+i] || S.beat['m'+i]) { const l = s.lv+4, b = [u(s.pool[0], l-2)]; if (i > 0) b.unshift(u(s.pool[3], l-1)); b.push(u(s.boss, l)); F.npc.push({ x: 6.2, z: -6.6, a: -.5, name: D.get(s.boss).n, label: '👑 '+D.get(s.boss).n, foes: b, key: 'b'+i, boss: 1 }); } F.ex = exits(i); F.npc.push(...F.ex); if (app.mode === 'field') labels();
}
function ping() { if (!F || F.ping[3] > .05) return; sound.start(); sound.ping(); F.ping = [F.x, F.z, 0, .8]; }
async function act(n) {
  if (n.fn) return n.fn(); if (n.wedge && !S.st['m'+F.i]) { await once('m'+F.i); if (app.mode !== 'field') return; }
  if (n.foes) {
    const l = Math.max(...n.foes.map(f => f.lv)); const k = await dialog(n.boss ? `<h2>${n.name}</h2><p>${F.i === 5 ? '時のはてで目をさました、すべてのはじまりの恐竜。' : s6()+'の主が、しずかにこちらを見ている…'}</p><p>Lv${l} / ${n.foes.length}体</p>` : `<h2>${n.name}</h2><p>「いい恐竜だね。ひと勝負どう?」</p><p>Lv${l} / ${n.foes.length}体</p>`, ['勝負する!', 'あとで']); if (k || app.mode !== 'field') return; fight(n);
  } else { // 掘って岩をかばんに入れる
    if (S.bag.length >= bagMax()) return dialog('<h2>かばんがいっぱい!</h2><p>街の工房で岩を削ろう。</p>', ['OK']).then(() => 0);
    F.spots.splice(F.spots.indexOf(n), 1); S.bag.push({ id: n.id, part: n.part, kind: n.kind, s: F.i }); spot(); progress('dig'); put(); F.dig = .75; sound.chip(); setTimeout(() => sound.chip(), 160); setTimeout(() => sound.found(), 330); navigator.vibrate?.(30); $('#bn').textContent = `🎒${S.bag.length}/${bagMax()}`; $('#ht').textContent = n.ph ? 'ふしぎな岩を手に入れた…!' : `${D.ROCK[n.kind][0]} ${D.ROCK[n.kind][1]}を手に入れた!`;
  }
}
const s6 = () => F.s.n;
function gain(u, x) { u.xp += x; let up = 0; while (u.lv < D.MAX_LV && u.xp >= D.xpNeed(u.lv)) { u.xp -= D.xpNeed(u.lv); u.lv++; up++; } if (u.lv >= D.MAX_LV) u.xp = 0; return up; }
async function fight(n) {
  if (!S.tut.b) { S.tut.b = 1; put(); await dialog('<h2>勝負のコツ</h2><p>🔥<b>熱</b>はチーム全員で分けあいます。1体につき1回まで動けます。</p><p><b>前衛</b>は後衛の応援で強くなり、<b>後衛</b>は間合いが遠くなります。恐竜ごとに得意な間合いがあるので、「回す」や陣形の変更で合わせよう。</p><p>名前をタップすると、動く恐竜とねらう相手を選べます。</p>', ['わかった']); if (app.mode !== 'field') return; }
  const keep = F; n.foes.forEach(f => seen(f.id)); setMode('battle'); if (keep.i !== undefined) bg(keep.i); sound.music(n.boss ? 'boss' : 'battle');
  const go = () => { B = new Battle(app, ui, S.team.map(id => S.dinos[id]), n.foes, { name: n.name, per: n.per, boss: n.boss && n.foes.at(-1).id }, async win => {
    B = null; const l = Math.max(...n.foes.map(f => f.lv));
    if (!win) { S.team.forEach(id => gain(S.dinos[id], 6+l)); put(); await dialog('<h2>まけてしまった…</h2><p>少しだけけいけんを得た。相性・間合い・部位を見直して、また挑もう。</p>', ['もどる']); return field(keep.i, keep); }
    const x = Math.round((14+l*5)*(n.boss ? 2 : 1)), ups = S.team.map(id => { const u = S.dinos[id], k = gain(u, x); return k ? `${D.get(id).n} Lv${u.lv}!` : ''; }).filter(Boolean), first = !S.beat[n.key]; let am = 0; if (first || Math.random() < .3) am = n.boss ? 2 : 1; S.amber += am; const gd = Math.round((25+l*6)*(n.boss ? 3 : 1)); S.gold += gd; S.beat[n.key] = 1; progress('win'); F = keep; let note = '';
    if (n.boss && first) { if (keep.i < 5) { S.open = Math.max(S.open, keep.i+1); note = `<p><b>${D.SITES[keep.i+1].n}</b>への道が開いた!</p>`; } if (!own(n.foes.at(-1).id)) S.dinos[n.foes.at(-1).id] = { id: n.foes.at(-1).id, lv: l, xp: 0, q: 75 }; note += `<p>${n.name}が仲間になった!</p><p class="note">この地で、まれに幻の反応が出るようになった。</p>`; }
    rivals(); if (first && n.wedge) note = '<p><b>地面がゆれている…エリアの奥に主があらわれた!</b></p>'; else if (first && keep.npc.some(q => q.wedge) && n.key[0] === 'r') note = '<p><b>あやしい黒服の人影が見える…!</b></p>'; put();
    await dialog(`<h2>勝利!</h2><p>けいけん +${x}、💰+${gd}${am ? `、こはく +${am}` : ''}</p>${ups.length ? `<p>${ups.join('<br>')}</p>` : ''}${note}`, ['やった!']);
    if (first && n.wedge) await once('w'+keep.i); if (first && n.boss) { await once('b'+keep.i); if (keep.i === 5) { S.clear = 1; put(); await dialog('<h2>めでたし、めでたし</h2><p>大地の鼓動はもどり、ツチナミ大陸にしずかな朝がきた。発掘の旅は、まだまだつづく。</p><p class="note">図鑑のコンプリートと、地鳴り祭の全部門せいはを目指そう!</p>', ['ありがとう!']); return base(); } }
    field(keep.i, keep);
  }); app.battle = B; }; go();
}
// 操作: なぞって移動 / 回して見る
let drag = null; const cv = $('#gl');
cv.addEventListener('pointerdown', e => { sound.start(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY }; const k = $('#stick'); if (k && F && app.mode === 'field') { k.className = ''; k.style.left = e.clientX+'px'; k.style.top = e.clientY+'px'; } });
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; if (V?.drag) { V.yaw += (e.clientX-drag.cx)*.012; V.spin = 0; } drag.cx = e.clientX; drag.cy = e.clientY; });
const up = e => { if (drag && e.pointerId === drag.id) { drag = null; const k = $('#stick'); if (k) k.className = 'hide'; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, e => e.preventDefault());

const item = (id, x, y, z, a, k, o = {}) => { const s = D.get(id), A = actors[id] ||= actor(s); return { mesh: dinoMesh(s, R), pal: A.pal, mark: s.mark, glow: A.glow, time, outline: .0035, shadow: true, m: M.trs(x, y, z, a, k), ...o }; }; const actors = {}; let floor, fp;
function follow(now) { // 先頭の恐竜がついてくる
  if (now || !F.pet) { F.pet = { x: F.x-Math.sin(F.a)*1.1+.5, z: F.z-Math.cos(F.a)*1.1, a: F.a, w: 0 }; return; } }
function pet(dt) { const p = F.pet, dx = F.x-p.x, dz = F.z-p.z, l = Math.hypot(dx, dz), v = l > 1.15 ? Math.min(4.6, (l-1.15)*5) : 0; p.w += ((v > .3 ? 1 : 0)-p.w)*Math.min(1, dt*8); if (v) { p.x += dx/l*v*dt; p.z += dz/l*v*dt; let d = Math.atan2(dx, dz)-p.a; d = Math.atan2(Math.sin(d), Math.cos(d)); p.a += d*Math.min(1, dt*7); } for (const q of F.sc.solid) { const X = p.x-q[0], Z = p.z-q[1], m = Math.hypot(X, Z), r = q[2]+.3; if (m < r && m) { p.x = q[0]+X/m*r; p.z = q[1]+Z/m*r; } } }
const pals = {}; let heroPal; const human = (k, x, z, a, o = {}) => { if (k === 'mimi') return { ...mimi(mood.mimi, time), pal: heroPal ||= palette(Array(10).fill('#4a2f2a')), time, outline: .0026, shadow: true, m: M.trs(x, 0, z, a, 1.10), ...o };
  if (k === 'me') return { ...heroModel(S.me?.c || 0, time+.9), pal: heroPal ||= palette(Array(10).fill('#4a2f2a')), time, outline: .0026, shadow: true, m: M.trs(x, 0, z, a, 1.10, o.pitch || 0), ...o }; const d = T.PEOPLE[k], mine = k === 'me', c = mine ? T.LOOKS[S.me?.c || 0] : d.c, h = mine ? T.HAIRS[S.me?.h || 0][0] : d.hair, id = k+c[2]; return { mesh: person(k+h, { ...d, hair: h, fringe: mine ? [0, 1, 1, 2][S.me?.h || 0] : d.fringe }), pal: pals[id] ||= personPal(c), face: [d.tall || 1, ...d.face], iris: hex(c[7]), time, outline: .0034, shadow: true, m: M.trs(x, 0, z, a, 1.10, o.pitch || 0), ...o }; };
function stepField(dt) {
  let dx = 0, dz = 0; if (drag && !modal.className) { dx = drag.cx-drag.x; dz = drag.cy-drag.y; const l = Math.hypot(dx, dz), m = Math.min(1, l/55); const i = $('#stick i'); if (i && l) i.style.transform = `translate(${dx/l*m*34}px,${dz/l*m*34}px)`; if (l < 8) dx = dz = 0; else { dx = dx/l*m; dz = dz/l*m; } }
  const sp = Math.hypot(dx, dz); F.w += (sp-F.w)*Math.min(1, dt*10); if (sp > .05) { let d = Math.atan2(dx, dz)-F.a; d = Math.atan2(Math.sin(d), Math.cos(d)); F.a += d*Math.min(1, dt*9); F.x += dx*dt*3.4; F.z += dz*dt*3.4; }
  for (const q of F.sc.solid) { const X = F.x-q[0], Z = F.z-q[1], l = Math.hypot(X, Z), r = q[2]+.24; if (l < r && l) { F.x = q[0]+X/l*r; F.z = q[1]+Z/l*r; } } const r = Math.hypot(F.x, F.z); if (r > F.rad) { F.x *= F.rad/r; F.z *= F.rad/r; }
  for (const q of F.ex) if (!app.move && Math.hypot(q.x-F.x, q.z-F.z) < 1.25) { if (shut(q.to)) { const [u, v] = WAY[q.d]; F.x -= u*.25; F.z -= v*.25; const h = $('#ht'); if (h) h.textContent = `🚧 この先は、${D.SITES[q.to-1].n}の主を倒すと通れる`; } else { travel(q.to); return; } }
  if (F.ping[3] > 0) { F.ping[2] += dt*7; F.ping[3] = Math.max(0, .8*(1-F.ping[2]/(5.5+(S.up.lens || 0)*3))); for (const q of F.spots) if (Math.abs(Math.hypot(q.x-F.ping[0], q.z-F.ping[1])-F.ping[2]) < .25 && q.on <= 14) { if (q.on <= 0) { sound.found(); const h = $('#ht'); if (h) h.textContent = q.ph ? 'ふしぎな反応がある…!' : '岩の反応だ! 近づいて掘ろう'; } q.on = 20; } }
  let near = null; for (const q of F.spots) { q.on = Math.max(0, q.on-dt); if (q.on > 0 && Math.hypot(q.x-F.x, q.z-F.z) < 1.1) near = q; } for (const q of F.npc) if (!q.exit && Math.hypot(q.x-F.x, q.z-F.z) < (q.r || (q.boss ? 2.3 : 1.35)) && (!near || q.label)) near = q; pet(dt); F.dig = Math.max(0, (F.dig || 0)-dt); if (F.town) { at.x = F.x; at.z = F.z; at.a = F.a; }
  if (near !== F.near) { F.near = near; const b = $('#act'); if (b) { b.className = 'main act'+(near ? '' : ' hide'); if (near) b.textContent = near.btn ? near.btn : near.foes ? (near.boss ? '⚔ 主にいどむ' : '⚔ '+near.name) : '⛏ 掘る'; } }
}
const swing = () => Math.pow(Math.abs(Math.sin(F.dig*Math.PI/.25)), 1.4); // 3回ふりおろす
function tags(cam) { // 人や店の名札を頭の上に出す
  const l = $('#labs'); if (!l || l.children.length !== F.npc.length) return; const W = innerWidth, H = innerHeight, vp = M.mul(M.persp(cam.fov, W/H, .05, 90), M.look(cam.eye, cam.at));
  F.npc.forEach((q, i) => { const e = l.children[i], y = q.boss ? 1.5 : q.per ? .98 : 1.75, w = vp[3]*q.x+vp[7]*y+vp[11]*q.z+vp[15], x = (vp[0]*q.x+vp[4]*y+vp[8]*q.z+vp[12])/w, v = (vp[1]*q.x+vp[5]*y+vp[9]*q.z+vp[13])/w, on = w > .5 && Math.abs(x) < 1.1 && Math.abs(v) < .86 && Math.hypot(q.x-F.x, q.z-F.z) < 12; e.style.display = on ? '' : 'none'; if (on) e.style.transform = `translate(-50%,-100%) translate(${(x+1)/2*W}px,${(1-v)/2*H}px)`; });
}
function draw(dt) {
  const env = { fog: hex(bgs(app.bg || 0).fog), range: [11.5, 23] }, its = [];
  if (app.mode === 'battle' && B) { const q = B.scene(dt); its.push({ mesh: floor, pal: F ? F.gp : fp, ground: 1, m: M.trs(0, 0, 0, 0, 1) }, ...q.items); if (B?.o.per) its.push(human(B.o.per, .9, -2.75, -.35)); its.push(human('me', -.98, .75, Math.PI-.5)); if (F) its.push({ mesh: F.sc.mesh, pal: F.pal, m: M.trs(0, 0, -19, 0, .75) }); env.range = [8, 24]; return R.draw(its, q.cam, env); }
  if (app.mode === 'field' && F) {
    if (!modal.className) stepField(dt); const cq = cuWho(); if (!cq) cu.on = false; cu.k = calm.matches ? +cu.on : Math.max(0, Math.min(1, cu.k+(cu.on ? dt : -dt)/.55)); const ck = cq ? cu.k*cu.k*(3-2*cu.k) : 0, fade = 1-Math.min(1, ck*1.8); ui.classList.toggle('near', ck > .02);
    its.push({ mesh: floor, pal: F.gp, ground: 1, m: M.trs(0, 0, 0, 0, 1) }, { mesh: F.road, pal: F.rp, ground: 1, m: M.trs(0, .012, 0, 0, 1) }, ...F.ex.map(q => ({ mesh: signpost(shut(q.to)), pal: F.pal, shadow: true, outline: .008, m: M.trs(q.x, 0, q.z, WAY[q.d][0] ? Math.PI/2 : 0, 1) })), { mesh: F.sc.mesh, pal: F.pal, shadow: true, outline: .008, m: M.trs(0, 0, 0, 0, 1) }, ...(fade > .02 ? [human('me', F.x, F.z, F.a, { walk: F.w, pitch: F.dig ? swing()*.28 : 0, alpha: fade, shadow: fade > .5 })] : []), ...(F.dig ? [{ mesh: pickaxe(), pal: F.pal, outline: .004, shadow: true, m: M.trs(F.x+Math.sin(F.a)*.20+Math.cos(F.a)*.10, .32, F.z+Math.cos(F.a)*.20-Math.sin(F.a)*.10, F.a, 1.25, -.75+swing()*2.0) }] : []), ...(fade > .02 ? [item(S.team[0], F.pet.x, 0, F.pet.z, F.pet.a, 1.15, { walk: F.pet.w, alpha: fade, shadow: fade > .5 })] : []));
    for (const q of F.spots) if (q.on > 0) { its.push({ mesh: F.mk, pal: q.ph ? markP : F.pal, outline: .008, m: M.trs(q.x, .04+Math.sin(time*3)*.04, q.z, time*1.6, .9) }); }
    for (const q of F.npc) { const l = Math.hypot(q.x-F.x, q.z-F.z), k = q.boss ? D.get(q.foes.at(-1).id).scale*1.15 : 1.1; if (q.a !== undefined) { let d = (cu.on && q === cq ? .16 : l < 3.2 ? Math.atan2(F.x-q.x, F.z-q.z) : q.a0 ?? q.a)-q.a; d = Math.atan2(Math.sin(d), Math.cos(d)); q.a += d*Math.min(1, dt*4); } if (q.exit || l > 18) continue; if (q.per) its.push(human(q.per, q.x, q.z, q.a)); if (q.foes) its.push(item(q.boss ? q.foes.at(-1).id : q.foes[0].id, q.x+(q.boss ? 0 : .85), 0, q.z-(q.boss ? 0 : .35), q.a, k)); if (q.wedge) its.push({ mesh: F.mk, pal: wedP, outline: .01, shadow: true, m: M.trs(q.x-.7, 0, q.z-.3, 0, 1.5) }); }
    env.ping = F.ping; const cam = { eye: [F.x, 4.45, F.z+5.6], at: [F.x, .4, F.z-.8], fov: .82 }; if (ck) { cam.eye = mix(cam.eye, [cq.x+.12, .84, cq.z+1.62], ck); cam.at = mix(cam.at, [cq.x, .60, cq.z], ck); cam.fov += (.62-cam.fov)*ck; } R.draw(its, cam, env); return tags(cam);
  }
  if (V?.portrait) { its.push({ mesh: floor, pal: F ? F.gp : fp, ground: 1, m: M.trs(0, 0, 0, 0, 1) }, human('me', 0, 0, Math.sin(time*.7)*.55)); return R.draw(its, { eye: [0, .68, 2.2], at: [0, .16, 0], fov: .78 }, env); }
  if (!V || app.mode === 'clean') return R.draw([], { eye: [0, 1, 3], at: [0, 0, 0] }, env);
  V.yaw += V.spin*dt; if (V.t !== undefined) V.t += dt; const L = V.list.length, f = V.white ? (V.done ? Math.max(0, 1-V.t*1.6) : Math.min(1, V.from ? V.t*.8 : 1)) : 0; const one = L === 1, k = one ? 1/Math.max(1, D.get(V.list[0]).scale*.8) : .9;
  its.push({ mesh: floor, pal: fp, ground: 1, m: M.trs(0, 0, 0, 0, 1) }); V.list.forEach((id, i) => { const q = i-(L-1)/2; its.push(item(id, q*.72+(V.hero && one ? .16 : 0), 0, -Math.abs(q)*.4-(V.hero && one ? .35 : 0), V.yaw+q*-.5, k*Math.min(1.25, D.get(id).scale), { flash: f })); });
  if (V.hero) its.push(human('me', one ? -.37 : -.52, one ? .5 : .8, .3)); const hi = app.mode === 'title' ? .30 : app.mode === 'reveal' ? .30 : -.28; R.draw(its, { eye: [0, 1.0, one ? 3.6 : 4.3], at: [0, hi, 0], fov: .72 }, env);
}
let markP, wedP, bad = 0;
function loop(t) { const dt = Math.min(.05, (t-last)/1000 || 0); last = t; time += dt; try { if (C) C.frame(dt); draw(dt); bad = 0; } catch (e) { console.error(e); if (++bad > 30) return fail(e); } requestAnimationFrame(loop); }
function fail(e) { ui.innerHTML = `<div class="ttl"><h1>エラー</h1><p>${esc(e.message)}</p><button class="main" onclick="location.reload()">読み直す</button></div>`; }
(async () => { try { R = new Renderer(cv); await Promise.all([loadRaws(), loadHero()]); floor = ground(40); fp = palette(['#d2a878','#d2a878','#d2a878','#fff','#fff','#fff','#fff','#fff','#fff','#fff']); markP = palette(['#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#d38bff']); wedP = palette(['#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#4a4f78']); title(); requestAnimationFrame(loop); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { console.error(e); fail(e); } })();
if (location.hostname === 'localhost') window.__g = { get S() { return S; }, set S(v) { S = v; }, get F() { return F; }, get C() { return C; }, get B() { return B; }, app, base, field, detail, dex, team, D, act, put, shop, result, travel, quests, festival, T, get modal() { return modal.className; } };
