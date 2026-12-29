import { Renderer, M, hex } from './gl.js'; import { loadSpino, dinoMesh, palette, ground, scenery, marker } from './models.js';
import * as D from './data.js'; import { sound, load, save, fresh, wipe, $, wait } from './fx.js'; import { Cleaning, boneArt } from './clean.js'; import { Battle, actor } from './battle.js';
const ui = $('#ui'), modal = $('#modal'), esc = s => String(s); const app = { mode: 'title' }; let S = load() || fresh(), hadSave = !!load(), R, F = null, C = null, B = null, V = null, last = 0, time = 0;
const put = () => save(S), type = t => `<span class="ty" style="background:${D.TYPES[t].c}">${D.TYPES[t].n}</span>`, stars = n => '★'.repeat(n);
const KIND = { n: '', e: '進化', b: 'エリアの主', l: '最後の主', p: '幻' };
const seen = id => S.seen[id] = 1, own = id => S.dinos[id], pick = a => a[Math.random()*a.length|0];
const bg = i => { const s = D.SITES[i]; app.bg = i; document.body.style.background = `linear-gradient(${s.sky[0]},${s.fog} 24%)`; };
function dialog(html, btns) { return new Promise(r => { modal.innerHTML = `<div class="box">${html}<div class="row">${btns.map((b, i) => `<button class="${i ? 'sub' : 'main'}" data-i="${i}">${b}</button>`).join('')}</div></div>`; modal.className = 'show'; modal.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { sound.tap(); modal.className = ''; r(+b.dataset.i); }); }); }
const setMode = m => { app.mode = m; ui.className = m; };

// タイトル
function title() {
  F = B = C = null; setMode('title'); bg(0); sound.music('calm'); V = { list: ['d1'], yaw: .8, spin: .25 };
  ui.innerHTML = `<div class="ttl"><h1><span>カセキ</span>ホリホリ</h1><p>掘って、削って、よみがえれ!</p></div><div class="tbtn"><button class="main" id="go">${hadSave ? 'つづきから' : 'はじめる'}</button>${hadSave ? '<button class="sub" id="nw">さいしょから</button>' : ''}</div>`;
  $('#go').onclick = async () => { sound.start(); sound.set(!S.mute); sound.tap(); if (!hadSave) { hadSave = true; put(); await dialog('<h2>ようこそ、発掘屋さん</h2><p>この大陸には、100体をこえる恐竜がねむっています。<b>スピノ</b>といっしょに化石を掘り、各地の<b>主</b>に会いに行こう。</p>', ['出発!']); } base(); };
  const n = $('#nw'); if (n) n.onclick = async () => { if (await dialog('<h2>さいしょから始める?</h2><p>今のセーブは消えて、元に戻せません。</p>', ['やめる', '消して始める']) === 1) { wipe(); S = fresh(); hadSave = false; title(); } };
}
// 拠点
function base() {
  F = B = C = null; setMode('base'); bg(S.site); sound.music('calm'); V = { list: S.team, yaw: .7, spin: 0 }; const got = Object.keys(S.dinos).length;
  ui.innerHTML = `<div class="top"><b>発掘キャンプ</b><span>🟠こはく ${S.amber}</span><button id="mu">${S.mute ? '🔇' : '🔊'}</button></div><div class="sheet"><div class="tabs"><button id="tm">チーム</button><button id="dx">図鑑 ${got}/${D.DINOS.length}</button></div><h3>発掘に行く</h3><div class="sites">${D.SITES.map(s => `<button data-i="${s.i}" ${s.i > S.open ? 'disabled' : ''} style="--a:${s.sky[0]};--b:${s.g}"><b>${s.i > S.open ? '???' : s.n}</b><small>${s.i > S.open ? '前のエリアの主を倒すと開く' : 'Lv'+s.lv+'〜'+(S.beat['b'+s.i] ? ' 主を撃破!' : '')}</small></button>`).join('')}</div></div>`;
  $('#mu').onclick = () => { S.mute = S.mute ? 0 : 1; sound.start(); sound.set(!S.mute); put(); $('#mu').textContent = S.mute ? '🔇' : '🔊'; }; $('#tm').onclick = () => { sound.tap(); team(); }; $('#dx').onclick = () => { sound.tap(); dex(); };
  ui.querySelectorAll('.sites button').forEach(b => b.onclick = () => { sound.tap(); field(+b.dataset.i); });
}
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
  ui.innerHTML = `<div class="top"><button id="bk">‹ もどる</button><b>No.${s.no}</b><span>${KIND[s.kind] || stars(s.rare)}</span></div><div class="sheet"><h2>${s.n} ${type(s.type)}</h2>${u ? `<p class="note">Lv${u.lv} けいけん ${u.xp}/${D.xpNeed(u.lv)} 仕上がり ${u.q}%</p>` : `<p class="note">まだ仲間にしていません。${site ? '見つかる場所: '+site : ''}</p>`}<div class="st"><span>HP<b>${st.hp}</b></span><span>攻撃<b>${Math.round(st.atk)}</b></span><span>防御<b>${Math.round(st.def)}</b></span></div><div class="sk">${D.skills(s).map(k => `<div><b>${k.n}</b><small>🔥${k.c} 威力${k.p} ${k.e ? D.FX[k.e] : ''}</small></div>`).join('')}</div>${u ? `<div class="row"><button class="${i < 0 ? 'main' : 'sub'}" id="tg">${i < 0 ? 'チームに入れる' : 'チームから外す'}</button>${i > 0 ? '<button class="sub" id="ld">先頭にする</button>' : ''}</div>` : ''}${u && e && !own(e.id) ? `<button class="main evo" id="ev" ${u.lv < D.EVO_LV || !S.amber ? 'disabled' : ''}>進化する (Lv${D.EVO_LV}・こはく1)</button>` : ''}</div>`;
  $('#bk').onclick = () => { sound.tap(); back(); };
  const g = $('#tg'); if (g) g.onclick = async () => { sound.tap(); if (i >= 0) { if (S.team.length === 1) return dialog('<p>チームには1体以上必要です。</p>', ['OK']); S.team.splice(i, 1); } else if (S.team.length >= 3) { const k = await dialog('<h2>だれと入れかえる?</h2>', [...S.team.map(t => D.get(t).n), 'やめる']); if (k === 3) return; S.team[k] = id; } else S.team.push(id); put(); detail(id, back); };
  const l = $('#ld'); if (l) l.onclick = () => { sound.tap(); S.team.splice(i, 1); S.team.unshift(id); put(); detail(id, back); };
  const v = $('#ev'); if (v) v.onclick = async () => { if (await dialog(`<h2>${s.n}を進化させる?</h2><p>姿と強さが変わります。元の姿には戻せません。</p>`, ['進化させる', 'やめる'])) return; S.amber--; delete S.dinos[id]; S.dinos[e.id] = { ...u, id: e.id }; seen(e.id); S.team = S.team.map(t => t === id ? e.id : t); put(); reveal(e.id, `${s.n}は${e.n}に進化した!`, () => detail(e.id, team), id); };
}
// 復活・進化の演出
function reveal(id, msg, next, from) { setMode('reveal'); sound.music(); bg(5); V = { list: [from || id], yaw: .8, spin: 3, white: 1, from, to: id, t: 0 }; ui.innerHTML = `<div class="rv"><h2></h2></div>`; sound.tone(110, 2, 'sine', .3, 880); setTimeout(() => { if (app.mode !== 'reveal') return; V.list = [id]; V.spin = .5; V.done = 1; V.t = 0; sound.roar(); sound.win(); navigator.vibrate?.(80); const s = D.get(id); $('.rv').innerHTML = `<div>${type(s.type)} ${KIND[s.kind] || stars(s.rare)}</div><h2>${msg}</h2><button class="main" id="ok">つぎへ</button>`; $('#ok').onclick = () => { sound.tap(); next(); }; }, 2100); }

// フィールド探索
const RAD = 13;
function field(i, keep) {
  const s = D.SITES[i]; S.site = i; put(); setMode('field'); bg(i); sound.music('dig'); V = B = C = null;
  if (keep) F = keep; else {
    const sc = scenery(s.kind, 77+i*31, RAD); F = { i, s, x: 0, z: 0, a: 0, w: 0, sc, ping: [0, 0, 99, 0], spots: [], npc: [], found: 0, pal: palette(['#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff',s.crystal]), gp: null, mk: marker() };
    F.pal.set(hex(s.leaf), 36); F.gp = F.pal.slice(); for (let k = 0; k < 9; k += 3) F.gp.set(hex(s.g), k); F.pal.set(hex(s.i === 3 ? '#c3d5e2' : s.i > 3 ? '#4a3f48' : '#a58b74'), 42); F.pal.set(hex(s.i === 3 ? '#93adc4' : s.i > 3 ? '#352c38' : '#7b675a'), 45);
    for (let k = 0; k < 5; k++) spot(); rivals();
  }
  ui.innerHTML = `<div class="top"><button id="bk">‹ キャンプ</button><b>${s.n}</b><span>🟠${S.amber}</span></div><p class="hint" id="ht">画面をなぞって歩く</p><button id="pg" class="ping">📡<small>音波</small></button><button id="act" class="main act hide"></button><div id="stick" class="hide"><i></i></div>`;
  $('#bk').onclick = () => { sound.tap(); base(); }; $('#pg').onclick = ping; $('#act').onclick = () => F.near && act(F.near); F.near = null;
  if (!S.tut.f) { S.tut.f = 1; put(); dialog(`<h2>${s.n}</h2><p>${s.t}</p><p>📡で音波を出すと、近くの化石が光ります。光った場所まで歩いて掘ろう。立っている恐竜に近づくと勝負できます。</p>`, ['わかった']); }
}
function free() { for (let k = 0; k < 60; k++) { const a = Math.random()*6.283, d = 3+Math.random()*(RAD-4), x = Math.cos(a)*d, z = Math.sin(a)*d; if (!F.sc.solid.some(q => Math.hypot(q[0]-x, q[1]-z) < 1.2+q[2]) && ![...F.spots, ...F.npc].some(q => Math.hypot(q.x-x, q.z-z) < 2.2)) return { x, z }; } return { x: 3, z: 3 }; }
function spot() { const s = F.s, ph = S.beat['b'+F.i] && !own(s.phantom) && !F.spots.some(q => q.ph) && Math.random() < .12; const w = s.pool.flatMap(id => Array([0, 6, 4, 2][D.get(id).rare]*(own(id) ? 1 : 2)).fill(id)); F.spots.push({ ...free(), id: ph ? s.phantom : pick(w), ph, on: 0 }); }
function rivals() {
  F.npc = []; const s = F.s, u = (id, lv) => ({ id, lv, q: 70 }); [0, 1].forEach(k => { const n = Math.min(3, 1+k+(F.i > 0 ? 1 : 0)), l = s.lv+k*2, pool = s.pool.slice().sort(() => Math.random()-.5); F.npc.push({ ...free(), a: Math.random()*6, name: D.RIVALS[F.i][k], foes: pool.slice(0, n).map(id => u(id, l)), key: 'r'+F.i+k }); });
  if (S.beat['r'+F.i+0] && S.beat['r'+F.i+1]) { const l = s.lv+4, b = [u(s.boss, l)]; if (F.i > 0) b.unshift(u(s.pool[0], l-1)); if (F.i > 2) b.unshift(u(s.pool[3], l-1)); F.npc.push({ x: 0, z: -9, a: 0, name: D.get(s.boss).n, foes: b, key: 'b'+F.i, boss: 1 }); }
}
function ping() { if (!F || F.ping[3] > .05) return; sound.start(); sound.ping(); F.ping = [F.x, F.z, 0, .8]; }
async function act(n) {
  if (n.foes) {
    const l = Math.max(...n.foes.map(f => f.lv)); const k = await dialog(n.boss ? `<h2>${n.name}</h2><p>${F.i === 5 ? '時のはてで目をさました、すべてのはじまりの恐竜。' : s6()+'の主が、しずかにこちらを見ている…'}</p><p>Lv${l} / ${n.foes.length}体</p>` : `<h2>${n.name}</h2><p>「いい恐竜だね。ひと勝負どう?」</p><p>Lv${l} / ${n.foes.length}体</p>`, ['勝負する!', 'あとで']); if (k || app.mode !== 'field') return; fight(n);
  } else { const keep = F; F.spots.splice(F.spots.indexOf(n), 1); setMode('clean'); V = null; const first = !S.tut.c; C = new Cleaning(ui, D.get(n.id), r => { C = null; cleaned(n, r, keep); }); if (n.ph) $('#ctip').textContent = 'この反応は…見たことのない化石だ!'; if (first) { S.tut.c = 1; put(); const c = C; C = null; await dialog('<h2>クリーニング</h2><p><b>タガネ</b>で岩を大きく割り、骨が見えたら<b>ヤスリ</b>でなぞって仕上げよう。骨をタガネでたたくとキズがつきます。</p><p><b>50%以上</b>で復活できます。</p>', ['はじめる']); C = c; } }
}
const s6 = () => F.s.n;
async function cleaned(n, r, keep) {
  F = keep; spot(); const s = D.get(n.id), back = () => field(keep.i, keep);
  if (!r.ok) { sound.lose(); await dialog(`<h2>仕上がり ${r.q}%</h2><p>復活には50%以上が必要です。もう少し岩を落とすか、キズを減らそう。</p>`, ['もどる']); return back(); }
  const u = own(n.id); if (u) { const up = r.q > u.q; u.q = Math.max(u.q, r.q); const x = gain(u, 14+keep.s.lv*3); put(); sound.found(); await dialog(`<h2>仕上がり ${r.q}%</h2><p>${s.n}はもう仲間です。${up ? '仕上がりが上がり、' : ''}けいけんを${14+keep.s.lv*3}もらった!${x ? `<br><b>Lv${u.lv}になった!</b>` : ''}</p>`, ['もどる']); return back(); }
  const lv = Math.max(1, keep.s.lv-1); S.dinos[n.id] = { id: n.id, lv, xp: 0, q: r.q }; seen(n.id); const joined = S.team.length < 3; if (joined) S.team.push(n.id); put();
  reveal(n.id, `${s.n}がよみがえった!<small>仕上がり ${r.q}%${joined ? ' / チームに入った' : ''}</small>`, back);
}
function gain(u, x) { u.xp += x; let up = 0; while (u.lv < D.MAX_LV && u.xp >= D.xpNeed(u.lv)) { u.xp -= D.xpNeed(u.lv); u.lv++; up++; } if (u.lv >= D.MAX_LV) u.xp = 0; return up; }
function fight(n) {
  const keep = F; n.foes.forEach(f => seen(f.id)); setMode('battle'); bg(keep.i); sound.music(n.boss ? 'boss' : 'battle');
  const go = () => { B = new Battle(app, ui, S.team.map(id => S.dinos[id]), n.foes, { name: n.name, boss: n.boss }, async win => {
    B = null; const l = Math.max(...n.foes.map(f => f.lv));
    if (!win) { S.team.forEach(id => gain(S.dinos[id], 6+l)); put(); await dialog('<h2>まけてしまった…</h2><p>少しだけけいけんを得た。相性や仕上がりを見直して、また挑もう。</p>', ['もどる']); return field(keep.i, keep); }
    const x = Math.round((14+l*5)*(n.boss ? 2 : 1)), ups = S.team.map(id => { const u = S.dinos[id], k = gain(u, x); return k ? `${D.get(id).n} Lv${u.lv}!` : ''; }).filter(Boolean), first = !S.beat[n.key]; let am = 0; if (first || Math.random() < .3) am = n.boss ? 2 : 1; S.amber += am; S.beat[n.key] = 1; F = keep; let note = '';
    if (n.boss && first) { if (keep.i < 5) { S.open = Math.max(S.open, keep.i+1); note = `<p><b>${D.SITES[keep.i+1].n}</b>への道が開いた!</p>`; } if (!own(n.foes.at(-1).id)) S.dinos[n.foes.at(-1).id] = { id: n.foes.at(-1).id, lv: l, xp: 0, q: 75 }; note += `<p>${n.name}が仲間になった!</p><p class="note">この地で、まれに幻の反応が出るようになった。</p>`; }
    rivals(); if (!n.boss && !note && first && keep.npc.some(q => q.boss)) note = '<p><b>地面がゆれている…エリアの奥に主があらわれた!</b></p>'; put();
    await dialog(`<h2>勝利!</h2><p>けいけん +${x}${am ? `、こはく +${am}` : ''}</p>${ups.length ? `<p>${ups.join('<br>')}</p>` : ''}${note}`, ['やった!']);
    if (n.boss && keep.i === 5 && !S.clear) { S.clear = 1; put(); await dialog('<h2>めでたし、めでたし</h2><p>創世の恐竜はねむりにつき、大陸にしずかな朝がきた。発掘の旅は、まだまだつづく。</p><p class="note">図鑑のコンプリートを目指そう!</p>', ['ありがとう!']); return base(); }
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
function stepField(dt) {
  let dx = 0, dz = 0; if (drag && !modal.className) { dx = drag.cx-drag.x; dz = drag.cy-drag.y; const l = Math.hypot(dx, dz), m = Math.min(1, l/55); const i = $('#stick i'); if (i && l) i.style.transform = `translate(${dx/l*m*34}px,${dz/l*m*34}px)`; if (l < 8) dx = dz = 0; else { dx = dx/l*m; dz = dz/l*m; } }
  const sp = Math.hypot(dx, dz); F.w += (sp-F.w)*Math.min(1, dt*10); if (sp > .05) { let d = Math.atan2(dx, dz)-F.a; d = Math.atan2(Math.sin(d), Math.cos(d)); F.a += d*Math.min(1, dt*9); F.x += dx*dt*3.4; F.z += dz*dt*3.4; }
  for (const q of F.sc.solid) { const X = F.x-q[0], Z = F.z-q[1], l = Math.hypot(X, Z), r = q[2]+.35; if (l < r && l) { F.x = q[0]+X/l*r; F.z = q[1]+Z/l*r; } } const r = Math.hypot(F.x, F.z); if (r > RAD) { F.x *= RAD/r; F.z *= RAD/r; }
  if (F.ping[3] > 0) { F.ping[2] += dt*7; F.ping[3] = Math.max(0, .8*(1-F.ping[2]/9)); for (const q of F.spots) if (Math.abs(Math.hypot(q.x-F.ping[0], q.z-F.ping[1])-F.ping[2]) < .25 && q.on <= 14) { if (q.on <= 0) { sound.found(); const h = $('#ht'); if (h) h.textContent = q.ph ? 'ふしぎな反応がある…!' : '化石の反応だ! 近づいて掘ろう'; } q.on = 20; } }
  let near = null; for (const q of F.spots) { q.on = Math.max(0, q.on-dt); if (q.on > 0 && Math.hypot(q.x-F.x, q.z-F.z) < 1.1) near = q; } for (const q of F.npc) if (Math.hypot(q.x-F.x, q.z-F.z) < (q.boss ? 2.3 : 1.6)) near = q;
  if (near !== F.near) { F.near = near; const b = $('#act'); if (b) { b.className = 'main act'+(near ? '' : ' hide'); if (near) b.textContent = near.foes ? (near.boss ? '⚔ 主にいどむ' : '⚔ '+near.name) : '⛏ 掘る'; } }
}
function draw(dt) {
  const env = { fog: hex(D.SITES[app.bg || 0].fog), range: [9, 19] }, its = [];
  if (app.mode === 'battle' && B) { const q = B.scene(dt); its.push({ mesh: floor, pal: F ? F.gp : fp, ground: 1, m: M.trs(0, 0, 0, 0, 1) }, ...q.items); if (F) its.push({ mesh: F.sc.mesh, pal: F.pal, m: M.trs(0, 0, -18, 0, .75) }); env.range = [8, 24]; return R.draw(its, q.cam, env); }
  if (app.mode === 'field' && F) {
    if (!modal.className) stepField(dt); its.push({ mesh: floor, pal: F.gp, ground: 1, m: M.trs(0, 0, 0, 0, 1) }, { mesh: F.sc.mesh, pal: F.pal, shadow: true, outline: .008, m: M.trs(0, 0, 0, 0, 1) }, item(S.team[0], F.x, 0, F.z, F.a, 1, { walk: F.w }));
    for (const q of F.spots) if (q.on > 0) { its.push({ mesh: F.mk, pal: q.ph ? markP : F.pal, outline: .008, m: M.trs(q.x, .04+Math.sin(time*3)*.04, q.z, time*1.6, .9) }); }
    for (const q of F.npc) { const l = Math.hypot(q.x-F.x, q.z-F.z); if (l < 5) { let d = Math.atan2(F.x-q.x, F.z-q.z)-q.a; d = Math.atan2(Math.sin(d), Math.cos(d)); q.a += d*Math.min(1, dt*3); } if (l < 14) its.push(item(q.boss ? q.foes.at(-1).id : q.foes[0].id, q.x, 0, q.z, q.a, q.boss ? D.get(q.foes.at(-1).id).scale : 1)); }
    env.ping = F.ping; return R.draw(its, { eye: [F.x, 3.5, F.z+4.3], at: [F.x, .35, F.z-.7], fov: .82 }, env);
  }
  if (!V || app.mode === 'clean') return R.draw([], { eye: [0, 1, 3], at: [0, 0, 0] }, env);
  V.yaw += V.spin*dt; if (V.t !== undefined) V.t += dt; const L = V.list.length, f = V.white ? (V.done ? Math.max(0, 1-V.t*1.6) : Math.min(1, V.from ? V.t*.8 : 1)) : 0; const one = L === 1, k = one ? 1/Math.max(1, D.get(V.list[0]).scale*.8) : .9;
  its.push({ mesh: floor, pal: fp, ground: 1, m: M.trs(0, 0, 0, 0, 1) }); V.list.forEach((id, i) => { const q = i-(L-1)/2; its.push(item(id, q*.72, 0, -Math.abs(q)*.4, V.yaw+q*-.5, k*Math.min(1.25, D.get(id).scale), { flash: f })); });
  const hi = app.mode === 'title' ? .22 : app.mode === 'reveal' ? .30 : -.28; R.draw(its, { eye: [0, 1.0, one ? 3.6 : 4.3], at: [0, hi, 0], fov: .72 }, env);
}
let markP, bad = 0;
function loop(t) { const dt = Math.min(.05, (t-last)/1000 || 0); last = t; time += dt; try { if (C) C.frame(dt); draw(dt); bad = 0; } catch (e) { console.error(e); if (++bad > 30) return fail(e); } requestAnimationFrame(loop); }
function fail(e) { ui.innerHTML = `<div class="ttl"><h1>エラー</h1><p>${esc(e.message)}</p><button class="main" onclick="location.reload()">読み直す</button></div>`; }
(async () => { try { R = new Renderer(cv); await loadSpino(); floor = ground(40); fp = palette(['#d2a878','#d2a878','#d2a878','#fff','#fff','#fff','#fff','#fff','#fff','#fff']); markP = palette(['#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#fff','#d38bff']); title(); requestAnimationFrame(loop); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { console.error(e); fail(e); } })();
if (location.hostname === 'localhost') window.__g = { get S() { return S; }, set S(v) { S = v; }, get F() { return F; }, get C() { return C; }, get B() { return B; }, app, base, field, detail, dex, team, D, act, put };
