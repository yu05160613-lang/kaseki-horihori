import { hearts } from './goals.js'; import { PLUS } from './tune.js';
import { MOVES } from './moves.js';
// 図鑑データ。恐竜を足すときは LIST に1行加える
export const TYPES = { F: { n: 'マグマ', c: '#e2552f', win: 'G' }, G: { n: 'コケ', c: '#4c9a4a', win: 'W' }, W: { n: 'シズク', c: '#2f86c9', win: 'F' }, N: { n: 'ホシ', c: '#8a63d2', win: '' } };
export const adv = (a, d) => TYPES[a].win === d ? 1.4 : TYPES[d].win === a ? .7 : a === 'N' && d !== 'N' ? 1.1 : 1;

// 名前|体型|属性|レア度(1-3)|特徴
const LIST = `
ティラノ|ther|F|3|head:1.45,arm:.5,fat:1.15,mark:1
アロ|ther|F|2|head:1.15,headhorn:.5,mark:0
カルノタウルス|ther|F|2|headhorn:1.3,arm:.4,snout:.7,mark:2
ケラトサウルス|ther|W|2|nosehorn:1.2,headhorn:.5,mohawk:.5,mark:3
ディロフォ|ther|G|1|twin:1.3,fat:.8,head:.95,mark:1
バリオニクス|ther|W|2|snout:1.7,claw:1.8,mark:3
スコミムス|ther|W|2|snout:1.8,sail:.35,mark:0
アクロカント|ther|G|3|sail:.55,head:1.3,fat:1.1,mark:1
カルカロドン|ther|F|3|head:1.35,snout:1.3,fat:1.1,mark:2
ギガノト|ther|G|3|head:1.4,fat:1.2,snout:1.2,mark:3
メガロサウルス|ther|G|1|head:1.2,mark:0
モノロフォ|ther|W|1|nosehorn:.7,snout:1.2,fat:.85,mark:3
ヴェロキラプトル|ther|F|1|fat:.68,head:.8,claw:1.7,arm:1.4,mark:1
デイノニクス|ther|G|1|fat:.75,head:.85,claw:1.9,arm:1.4,mohawk:.4,mark:3
ユタラプトル|ther|W|2|fat:.9,head:.95,claw:2,arm:1.4,mark:1
トロオドン|ther|W|1|fat:.6,head:.8,neck:.10,snout:.8,mark:2
コンプソグナトゥス|ther|G|1|fat:.55,head:.7,neck:.09,mark:3
テリジノ|ther|G|3|claw:4,arm:1.7,neck:.20,head:.65,fat:1.2,mark:0
オヴィラプトル|duck|F|1|dome:.9,fat:.75,claw:1.2,neck:.12,mark:1
ガリミムス|duck|G|1|fat:.65,neck:.20,head:.75,mark:0
デイノケイルス|duck|W|3|sail:.4,arm:1.8,claw:2,fat:1.25,mark:3
クリョロフォ|ther|W|2|twin:.8,mohawk:.4,mark:1
マジュンガ|ther|F|2|snout:.6,headhorn:.3,fat:1.1,arm:.4,mark:2
コンカヴェナトル|ther|F|2|sail:.3,claw:1.3,mark:3
トリケラ|quad|G|2|frill:1.1,brow:1.2,nose:.8,mark:0
スティラコ|quad|F|2|frill:1,nose:1.8,spike:3,mark:1
カスモ|quad|W|2|frill:1.45,brow:.6,nose:.4,wave:1,mark:2
ペンタケラ|quad|F|3|frill:1.5,brow:1.4,nose:.8,spike:1.2,mark:3
プロトケラ|quad|G|1|frill:.75,fat:.85,mark:0
セントロ|quad|W|1|frill:.9,nose:1.5,spike:.8,mark:3
パキリノ|quad|F|2|frill:1,nose:.35,brow:.25,fat:1.2,spike:1.5,mark:2
トロサウルス|quad|G|3|frill:1.6,brow:1.3,nose:.5,mark:1
エイニオ|quad|G|2|frill:.9,nose:1.2,spike:2,brow:.2,mark:1
コスモケラ|quad|W|3|frill:1.3,brow:1,nose:.6,spike:2.2,wave:1,mark:2
ステゴ|quad|G|2|plates:1.2,tailspike:1.2,head:.75,tall:1.15,mark:0
ケントロ|quad|F|1|plates:.7,tailspike:1.7,head:.75,mark:1
ファヤンゴ|quad|W|1|plates:.8,tailspike:.9,head:.8,pn:10,mark:3
トゥオジャンゴ|quad|F|2|plates:1.05,tailspike:1.4,head:.75,pn:10,mark:2
ミラガイア|quad|W|2|plates:.85,tailspike:1,neck:1.4,head:.7,pn:11,mark:1
レクソヴィ|quad|G|1|plates:.6,tailspike:2,head:.75,mark:2
アンキロ|quad|F|2|armor:1,club:1.2,fat:1.2,tall:.8,mark:0
エウオプロ|quad|G|2|armor:1.4,club:1.1,fat:1.15,tall:.8,mark:2
サイカニア|quad|W|2|armor:1.8,club:1,fat:1.1,tall:.8,mark:3
ピナコ|quad|F|1|armor:.7,club:.9,tall:.8,mark:1
ガストニア|quad|G|2|armor:2.4,fat:1.1,tall:.8,mark:0
エドモントニア|quad|W|1|armor:1.6,fat:1.1,tall:.85,mark:1
ポラカントゥス|quad|F|1|armor:2,tall:.8,mark:2
ノドサウルス|quad|G|1|armor:.5,fat:1.1,tall:.85,mark:3
アマルガ|long|W|2|spines:1.8,fat:.85,neck:.8,mark:1
ブラキオ|long|G|3|neck:1.35,fat:1.15,dome:1,hip:.31,mark:0
アパト|long|W|2|fat:1.2,neck:1,mark:3
ディプロドクス|long|G|2|fat:.8,neck:1.15,tail:.8,spines:.4,mark:1
カマラ|long|F|1|neck:.75,fat:1.1,head:1.35,mark:2
サルタ|long|F|2|neck:.7,fat:1.2,spines:.6,mark:2
マメンチ|long|G|2|neck:1.8,fat:.85,mark:3
アルゼンチノ|long|F|3|neck:1.25,fat:1.4,hip:.31,mark:0
シュノ|long|W|1|neck:.8,fat:.95,mark:1
ニジェール|long|W|1|neck:.65,fat:.9,sail:.35,head:1.3,mark:3
オウラノ|duck|F|2|sail:.6,mark:1
パラサウロロフス|duck|G|2|crest:1.3,mark:3
コリト|duck|W|1|dome:1.7,mark:1
ランベオ|duck|F|1|dome:1.2,crest:.5,mark:2
エドモント|duck|G|1|fat:1.1,mark:0
マイア|duck|W|1|dome:.5,mark:2
イグアノドン|duck|G|1|claw:1.8,fat:1.1,mark:3
パキケファロ|duck|F|2|dome:1.9,fat:.8,head:1,mohawk:.25,mark:0
スティギモロク|duck|W|2|dome:1.5,headhorn:1.1,fat:.75,mark:1
プテラノドン|wing|W|2|crest:1.5,mark:0
ケツァルコアトルス|wing|F|3|span:1.3,snout:1.7,crest:.5,head:1.2,mark:1
ランフォリンクス|wing|G|1|span:.8,fat:.8,snout:.8,mark:3
ディモルフォドン|wing|F|1|span:.8,head:1.5,snout:.4,mark:2
タペジャラ|wing|G|2|crest:2.2,span:.95,mark:1
エラスモ|swim|W|2|neck:1.6,head:.75,mark:0
プレシオ|swim|W|1|neck:1.1,head:.8,mark:3
モササウルス|swim|F|3|neck:.15,head:1.7,snout:1.5,fat:1.1,mark:1
クロノ|swim|G|2|neck:.1,head:1.6,snout:1.6,mark:2
イクチオ|swim|G|1|neck:.05,head:1.1,snout:1.8,sail:.5,mark:0`.trim().split('\n');

// 腹,体,背,帆1,帆2,帆3,目,甲,ツノ,結晶
const PAL = [
  ['#f3dfb4','#c8502f','#5a2430','#ffcf5a','#f08a35','#8f2f37','#ffc93c','#8a5a44','#ead9b0','#ff9d4d'],
  ['#f6e6c0','#e08a35','#6b3b2a','#fbe08a','#d9603a','#5e2f3a','#7ad04a','#a3643b','#f0dcae','#ffd166'],
  ['#e9d8c4','#8f3b4a','#33222f','#f2a65a','#c8504f','#52283c','#ffd23f','#6d4a4c','#e8d2b2','#ff6b6b'],
  ['#f8e9b8','#d9a62e','#4b4036','#ff8c42','#c94f3d','#6a2d3b','#e4572e','#8c7240','#fff0cf','#ffb703'],
  ['#efe0c8','#b5653a','#40322f','#79c7a4','#3f8f86','#2d4f5a','#ffe066','#7c5a45','#e6d3b0','#ffa552'],
  ['#e8efc5','#6a9a3b','#2f4d33','#f4d35e','#d98e32','#7a4a2c','#ff8c42','#7a7a45','#efe3bd','#a7e34b'],
  ['#f2ecc8','#3f8f63','#1f4a44','#f7b267','#e0704a','#7d3444','#ffd166','#5f7f5c','#f0e2b8','#7bf1a8'],
  ['#eee6cf','#9aa644','#55502e','#c65f86','#8d3f73','#4a2850','#e94f37','#8b8150','#eadfbd','#d4e157'],
  ['#dff0d8','#4fae8c','#4a3a63','#f3e37c','#7bc47f','#3a7a6a','#ff7b54','#6a8f7d','#f2ead0','#64dfdf'],
  ['#f4e8cf','#7d8f55','#3a3a30','#e8a5a0','#b9596a','#64324a','#8ce04a','#6e6a4e','#ede0bf','#c5e86c'],
  ['#e6f1ee','#3f93b5','#274466','#ffd9a0','#ee8f6a','#9a4662','#ffcb47','#5f8299','#f3ead2','#7fe3ff'],
  ['#f1ead9','#5d79b8','#34305c','#a8e0d1','#4fa3a5','#2f5f73','#ff9f1c','#7480a0','#efe3c6','#9db4ff'],
  ['#e4efe4','#2f8f97','#23424f','#ffb4a2','#d9667b','#733b63','#ffe14d','#567f83','#f0e5c9','#5ce1e6'],
  ['#f5e6e8','#7a68ae','#3b2c58','#ffd670','#e07a5f','#8a3b52','#9be564','#7d6e94','#f1e4cc','#c8a2ff'],
  ['#e9eef2','#8296a8','#38465a','#f28f79','#c44f5c','#5b2a45','#ffc857','#8a94a0','#f2ead6','#b8e1ff'],
];
const pal = (t, i) => PAL[{ F: 0, G: 5, W: 10 }[t] + i%5];
const po = s => { const o = {}; s.split(',').forEach(x => { const [k, v] = x.split(':'); o[k] = +v; }); return o; };

export const DINOS = [];
const ST = { ther: [104, 29, 18], duck: [116, 24, 20], quad: [126, 23, 26], long: [150, 22, 20], wing: [96, 28, 17], swim: [112, 26, 20], spino: [116, 27, 20] };
const add = d => { d.no = DINOS.length+1; d.id = 'd'+d.no; const b = ST[d.plan], m = d.mul || 1; d.hp = Math.round(b[0]*m); d.atk = Math.round(b[1]*m); d.def = Math.round(b[2]*m); d.scale = d.scale || 1; DINOS.push(d); return d; };
// 作者オリジナルの相棒
add({ n: 'スピノ', plan: 'spino', type: 'W', rare: 3, mark: 1, mul: 1.06, kind: 'n', c: ['#f4e6c3','#1f9c8f','#2b2f52','#ffd27a','#f0783c','#a5304b','#ffb52e','#4f7f86','#efe0bb','#6ff0dc'] });
const cnt = { F: 0, G: 0, W: 0 };
for (const l of LIST) { const [n, plan, type, r, s] = l.split('|'), o = po(s); add({ n, plan, type, rare: +r, o, mark: o.mark, mul: .92+r*.05, c: pal(type, cnt[type]++), kind: 'n' }); }
// 作者オリジナルのモデルを使う恐竜: 名前 → [モデル, 模様, 色]
const MINE = { トリケラ: ['tricera', 2, ['#f3e2b8','#b87438','#3d5a45','#f6dfa0','#2f9a94','#24405e','#ffc93c','#3b3f4c','#f0e2bf','#7bf1c0']], ステゴ: ['stego', 1, ['#ece4c0','#7f9446','#3f4a3a','#5b2f45','#d8596a','#f6cf8a','#ffb52e','#4a3b3a','#f0e2bf','#b6f27a']] };
for (const d of DINOS) if (MINE[d.n]) [d.raw, d.mark, d.c] = MINE[d.n];
const ARTS = { トリケラ: 'tricera', ステゴ: 'stego', カルノタウルス: 'carno', ヴェロキラプトル: 'veloci', アンキロ: 'ankylo', ティラノ: 'tyranno', ディロフォ: 'dilopho', パキケファロ: 'pachy', デイノニクス: 'deinony', テリジノ: 'therizino', アマルガ: 'amarga', パラサウロロフス: 'parasauro', モササウルス: 'mosa', ケラトサウルス: 'cerato', スティギモロク: 'stygi', ケントロ: 'kentro', スコミムス: 'sucho', タペジャラ: 'tape', アクロカント: 'acro', シュノ: 'shuno', プロトケラ: 'proto', ランフォリンクス: 'rampho', オヴィラプトル: 'ovi', オウラノ: 'ourano', エドモントニア: 'edmonto', イクチオ: 'ichthyo', ガリミムス: 'galli', アパト: 'apato', マメンチ: 'mamen', クリョロフォ: 'cryo', アロ: 'allo', ディモルフォドン: 'dimor', ペンタケラ: 'penta', モノロフォ: 'mono', ランベオ: 'lambeo', クロノ: 'krono', ミラガイア: 'mira', エラスモ: 'elasmo', カマラ: 'camara', デイノケイルス: 'deinoch', セントロ: 'centro', コンカヴェナトル: 'conca', トロオドン: 'troo', ノドサウルス: 'nodo', ファヤンゴ: 'fayan', カルカロドン: 'carcha', トロサウルス: 'toro', コンプソグナトゥス: 'compso', エウオプロ: 'euoplo' }; for (const d of DINOS) if (ARTS[d.n]) d.art = ARTS[d.n]; // 五面図から作った新しいモデル
export const byName = n => DINOS.find(d => d.n === n);

// 進化: 「こはく」とレベルで姿が変わる
const EVO = [['スピノ','スピノガイア',{}],['ティラノ','ティラノゴウカ',{ crystal: 1, headhorn: .8, mohawk: .8 }],['トリケラ','トリケラジュカイ',{ crystal: 1, spike: 2, brow: 1.7 }],['ステゴ','ステゴリンネ',{ plates: 1.6, tailspike: 2, crystal: .7 }],['アンキロ','アンキロヨウガン',{ armor: 2.6, club: 1.7, crystal: .7 }],['ブラキオ','ブラキオセンジュ',{ spines: 1.4, crystal: 1.2 }],['ヴェロキラプトル','ラプトルシデン',{ mohawk: 1, claw: 2.6, crystal: .7, fat: .78 }],['プテラノドン','プテラアマツ',{ crest: 2.4, span: 1.3, crystal: .6 }],['モササウルス','モササウズシオ',{ sail: 1.3, crystal: 1 }],['パラサウロロフス','パラサウコダマ',{ crest: 2.1, crystal: .8, mohawk: .4 }],['アロ','アロカグツチ',{ headhorn: 1.5, mohawk: .7, crystal: .9 }],['アマルガ','アマルガミナモ',{ spines: 3, crystal: .9 }],['テリジノ','テリジノカマイタチ',{ claw: 5.5, mohawk: .7, crystal: .8 }],['エラスモ','エラスモシンカイ',{ sail: 1.1, crystal: 1 }]];
const deep = c => { const c2 = c.slice(); c2[1] = c[2]; c2[2] = c[1]; c2[7] = c[9]; c2[8] = '#fff3c4'; return c2; };
for (const [from, n, x] of EVO) { const b = byName(from); const d = add({ n, plan: b.plan, raw: b.raw, art: b.art, type: b.type, rare: 4, o: { ...b.o, ...x }, mark: b.mark, mul: (b.mul)*1.24, c: deep(b.c), kind: 'e', stage: 1, scale: 1.12, from: b.id, glow: .25 }); b.evo = d.id; }

// エリアの主(ボス)・ラスボス・幻
const B = (n, plan, type, o, c, x = {}) => add({ n, plan, type, rare: 5, o, mark: o.mark ?? 1, mul: 1.3, c, kind: 'b', scale: 1.4, glow: .3, ...x });
export const BOSS = [
  B('ガンセキドウジ', 'quad', 'G', { armor: 2.2, club: 1.8, fat: 1.35, crystal: 1, mark: 2 }, ['#d9c7a3','#8a7355','#3f352e','#e0b050','#a86a3a','#4f3a35','#ff5d3a','#6b5b4c','#f2e2bd','#ffb347']),
  B('ヌマノオオヌシ', 'swim', 'W', { neck: .3, head: 1.8, snout: 1.4, sail: 1.2, fat: 1.25, crystal: .8, mark: 2 }, ['#cfe0c0','#3e6b5c','#1d2f3a','#c9e265','#6aa84f','#2b5d50','#f9e547','#48685c','#e7e3bf','#9dff70']),
  B('モリノツカサ', 'quad', 'G', { frill: 1.7, brow: 2, nose: 1.4, spike: 3, wave: 1, plates: .6, fat: 1.2, mark: 3 }, ['#efe7bd','#54823c','#28402c','#ffdf80','#e58a3c','#87403a','#ff9340','#6f7f49','#fff1c9','#8ff27a']),
  B('ヒョウガノツバサ', 'wing', 'W', { span: 1.5, crest: 2, head: 1.3, crystal: 1.2, mark: 0 }, ['#f2fbff','#8fc3dd','#3d5f8a','#dff7ff','#8ecbe8','#4b7fb5','#ff7aa8','#a9c9dc','#ffffff','#b5f3ff']),
  B('カザンノミカド', 'ther', 'F', { head: 1.6, fat: 1.35, headhorn: 1.8, mohawk: 1.3, crystal: 1.2, arm: .9, mark: 1 }, ['#ffb35a','#5b2a2c','#1f1518','#ffd23f','#ff7a29','#a81f24','#fff04d','#3a2526','#ffd9a0','#ff5a1f']),
];
export const LAST = B('ソウセイノコア', 'ther', 'N', { head: 1.5, fat: 1.3, headhorn: 2, neck: .12, claw: 2.2, arm: 1.5, sail: .8, crystal: 1.6, halo: 1, wings: 1, mark: 1 }, ['#f5d6ff','#2b2350','#0f0c22','#7df9ff','#b05cff','#ff5fa8','#7df9ff','#4a3d80','#fff6d8','#9be8ff'], { kind: 'l', mul: 1.55, scale: 1.7, glow: .6 });
const P = (n, plan, type, o, c) => add({ n, plan, type, rare: 5, o: { crystal: .7, ...o }, mark: o.mark ?? 0, mul: 1.28, c, kind: 'p', scale: 1.1, glow: .5 });
export const PHANTOM = [
  P('オボロヅキ', 'ther', 'N', { fat: .8, neck: .10, mohawk: 1.2, claw: 2, mark: 3 }, ['#fdf6ff','#c9c2ee','#6a62a8','#fff','#cdb9ff','#8a7ad6','#ff7ad1','#b7b0e0','#fffbe6','#e0c8ff']),
  P('アサギリ', 'long', 'W', { neck: 1.6, fat: .8, spines: 1.6 }, ['#ffffff','#bfe9e4','#5fa9b8','#fff','#a6e3e9','#5fa8d3','#ff9e6d','#a5cfd2','#fffbe6','#c8fff4']),
  P('コガネムスビ', 'quad', 'G', { frill: 1.4, brow: 1.8, nose: 1, wave: 1, mark: 1 }, ['#fffbe0','#f0c93d','#b0702a','#fff3a8','#ffce3a','#d98324','#4fd1c5','#d3a53a','#fffdf0','#fff27a']),
  P('シラユキ', 'wing', 'W', { span: 1.3, crest: 1.8 }, ['#ffffff','#eef6ff','#9cc3ea','#ffffff','#d6e9ff','#8fb6e8','#e4405f','#d5e4f5','#ffffff','#cfeaff']),
  P('ホムラダマ', 'swim', 'F', { neck: .9, sail: 1.4, mark: 1 }, ['#fff0c2','#ff8a5c','#c2304a','#ffe66d','#ff8f3f','#e0344f','#35e0c0','#e87a55','#fff7dc','#ffd24d']),
  P('ヨルノトバリ', 'ther', 'N', { snout: 1.6, sail: 1, wings: .8, headhorn: 1.2, mark: 2 }, ['#8c7bd0','#241f3d','#0d0b1a','#ff6ad5','#7a3ff2','#241f6d','#ff3d7f','#3a3260','#e9e0ff','#ff8df0']),
];
// 物語の最後の相手。図鑑には入らない。core: 共鳴骨(reso)が残っているあいだ、守りが固い
const RESO = { plan: 'quad', type: 'N', prop: 'reso', reso: 1, hp: 52, atk: 11, def: 12, scale: 1, c: ['#efe6cf','#cbbfa4','#7d728c','#fff','#fff','#fff','#ffd66b','#8c809c','#f4ecd8','#ffd66b'], sk: [['骨のひびき', 2, 11], ['共鳴の輪', 4, 14, 'heal']] };
export const EXTRA = { x1: { id: 'x1', no: 0, n: '震骸ガルド', plan: 'ther', type: 'N', rare: 5, kind: 'x', core: 1, o: { head: 1.5, fat: 1.35, headhorn: 2.2, nosehorn: 1, neck: .12, claw: 2.4, arm: 1.6, mohawk: 1.4, crystal: 1.5 }, mark: 0, hp: 132, atk: 24, def: 19, scale: 1.42, glow: .5, c: ['#fff3d6','#d9ceb4','#6a6078','#fff','#e8dcc0','#8a7f98','#ffd66b','#a99fb4','#fff8e6','#ffd66b'], sk: [['骨のあぎと', 2, 16], ['うなる地面', 4, 20, 'all'], ['十年の震え', 7, 44, 'all']] }, x2: { ...RESO, id: 'x2', no: 1, n: '左の共鳴骨' }, x3: { ...RESO, id: 'x3', no: 2, n: '右の共鳴骨' } };
export const get = id => EXTRA[id] || DINOS[+id.slice(1)-1];

// わざ: 必要な熱・威力・効果
const SK = {
  ther: [['かみつく',2,17],['きりさくツメ',4,32,'down'],['大あごクラッシュ',7,60]], duck: [['しっぽビンタ',2,16],['はげましの歌',4,14,'heal'],['大地ダッシュ',6,50]],
  quad: [['ずつき',2,16],['いわのかまえ',3,12,'guard'],['突進ストーム',7,56,'push']], long: [['ふみつけ',2,16],['地ひびき',4,24,'all'],['大樹おとし',7,58]],
  wing: [['ついばむ',2,17],['風きりばね',4,30,'push'],['急降下ダイブ',6,52]], swim: [['ひれアタック',2,16],['うずしおブレス',4,28,'push'],['深海バイト',7,59]],
  spino: [['ながアゴ',2,17],['帆のかまえ',3,14,'guard'],['地層スプラッシュ',7,62]],
};
export const FX = { heal: '回復', guard: '次のダメージ半減', down: '相手の防御ダウン', cool: '相手の熱−2', all: '前衛すべてに', push: '後ろへ押しだす', back: '次の攻撃をはね返す', drain: '吸収', bleed: 'きず(2回)', rage: '自分の攻撃アップ', pierce: '守りをつらぬく' };
// 効果のおまけが強いほど、威力はひかえめにする
const POW = { all: .76, drain: .86, heal: .78, guard: .9, cool: .92, bleed: .9, rage: .92, pierce: .88, push: .95, down: .95 };
export function skills(sp) {
  if (sp.sk) return sp.sk.map(([n, c, p, e]) => ({ n, c, p, e }));
  const s = SK[sp.plan].map(([n, c, p, e]) => ({ n, c, p, e })); const mv = sp.kind === 'n' || sp.kind === 'e' ? MOVES[sp.kind === 'e' ? get(sp.from).n : sp.n] : null; if (mv) { const b = SK[sp.plan][2], k = s[2]; k.n = mv[0]; k.e = mv[1]; k.hits = mv[3] || 1; k.t = mv[2]; k.p = Math.round((b[3] === 'push' ? 60 : b[2])*(POW[mv[1]] || 1)*.78); k.sig = 1; } if (sp.raw === 'stego') s[1] = { n: 'せいたがえし', c: 3, p: 13, e: 'back' };
  if (sp.kind === 'e') s[2] = { ...s[2], n: '真・'+s[2].n, c: 7, p: Math.round(s[2].p*1.22) }; if (sp.kind === 'p') s[1] = { n: 'まぼろしの光', c: 4, p: 28, e: 'drain' };
  if (sp.kind === 'b') s[2] = { n: '主のいかり', c: 7, p: 50, e: 'all' }; if (sp.kind === 'l') { s[1] = { n: '星をのむ', c: 4, p: 30, e: 'drain' }; s[2] = { n: '創世のひかり', c: 8, p: 60, e: 'all' }; }
  return s;
}
// 土地ごとの相手の手ごわさ [体力, 攻撃] の倍率。1人目・2人目・主の順。tools/release/balance.html で勝率を測って決めた
export const HARD = [[[1, 1], [.9, 1.05], [.9, 1]], [[1.05, 1.7], [1, 1.35], [1, 1.3]], [[1.05, 1.6], [1, 1.5], [1, 1.5]], [[1.05, 1.75], [1, 1.7], [1.2, 1.8]], [[1, 1.7], [.95, 1.3], [.95, 1]], [[1.1, 1.8], [1.05, 1.7], [1, 1.2]], [[.95, 1.65], [.72, 1.55]], [[1.1, 1.5], [1, 1.45]], [[.8, 1.8], [.6, 2]], [[1.1, 1.6], [.95, 1.35]]];
// 部位: 頭があると復活。ほかの部位で能力とわざが増える
export const PARTS = ['頭', '胴', '腕', '脚'], ALL = q => [q, q, q, q];
export const nParts = u => u.pt ? u.pt.filter(x => x > 0).length : 4;
export const quality = u => { if (!u.pt) return u.q || 60; const a = u.pt.filter(x => x > 0); return Math.round(a.reduce((s, x) => s+x, 0)/a.length); };
export const nSkills = u => nParts(u) >= 4 ? 3 : nParts(u) >= 2 ? 2 : 1;
// 得意な間合い(0=近い 1=中くらい 2=遠い)・すばやさ・後ろにいるときの応援
export const RANGE = ['近い', '中くらい', '遠い'];
const TR = { ther: [0, 26, ['own', 'atk', .22], ['foe', 'def', -.15]], spino: [0, 24, ['own', 'atk', .18], ['own', 'atk', .18]], quad: [0, 14, ['own', 'def', .28], ['own', 'def', .28]], duck: [1, 22, ['own', 'atk', .14], ['own', 'def', .2]], swim: [1, 20, ['foe', 'def', -.18], ['foe', 'atk', -.14]], long: [2, 10, ['foe', 'atk', -.2], ['own', 'def', .22]], wing: [2, 32, ['own', 'atk', .16], ['foe', 'def', -.18]] };
export const trait = sp => { const t = TR[sp.plan]; return { range: t[0], spd: t[1]+sp.rare, sup: t[2+sp.no%2] }; };
export const supText = s => `${s[0] === 'own' ? '味方前衛' : '相手前衛'}の${s[1] === 'atk' ? '攻撃' : '防御'}${s[2] > 0 ? '+' : ''}${Math.round(s[2]*100)}%`;
export const ROCK = { normal: ['🪨', 'ふつうの岩'], big: ['⛰️', '大岩(全身)'], flip: ['🔄', '両面岩(全身)'], amber: ['🟠', 'こはく岩'], gem: ['💎', '宝石岩'] };
export const SHOP = [{ k: 'lens', n: '音波レンズ', t: '音波が遠くまで届く', max: 3, p: 120 }, { k: 'bag', n: '発掘かばん', t: '岩を4つ多く持てる', max: 3, p: 100 }, { k: 'chisel', n: 'するどいタガネ', t: '一打の力が上がる', max: 3, p: 160 }, { k: 'file', n: 'こまかいヤスリ', t: '削る速さが上がる', max: 3, p: 160 }, { k: 'clock', n: '職人の砂時計', t: 'クリーニング時間+8秒', max: 3, p: 140 }];
// 品質と部位の数による倍率。よい部位から順に足し、1つ増えるたびに必ず1%以上のびる(平均が下がっても弱くならない)
export const partRate = u => { const f = (q, n) => (.9+.2*q/100)*(.88+.03*n); if (!u.pt) return f(u.q || 60, 4); const a = u.pt.filter(x => x > 0).sort((x, y) => y-x); let k = f(0, 1), s = 0; a.forEach((q, i) => { s += q; const v = f(s/(i+1), i+1); k = i ? Math.max(v, k*1.01) : v; }); return k; };
export const plusRate = (u, k) => 1+(u.pl || []).reduce((a, n, i) => a+n*(PLUS.rate[i][k] || 0), 0); // ＋値による倍率
export const stat = u => { const s = get(u.id), k = (1+.09*(u.lv-1))*partRate(u)*(1+.02*hearts(u)); return { hp: Math.round(s.hp*k*plusRate(u, 'hp')), atk: s.atk*k*plusRate(u, 'atk'), def: s.def*k*plusRate(u, 'def') }; };
export const xpNeed = lv => 18+lv*14;
export const EVO_LV = 8, MAX_LV = 40;

// エリア。出てくる恐竜は番号順に自動で割りふる
const N = DINOS.filter(d => d.kind === 'n' && d.plan !== 'spino');
export const SITES = [
  { n: '赤岩の谷', lv: 2, sky: ['#f6b26b','#fbe3b5'], fog: '#fbe3b5', g: '#cf9560', leaf: '#8a9a48', kind: { tree: .25, palm: 1 }, t: 'まずはここから。かわいた大地にねむる化石をさがそう。' },
  { n: '霧の大沼', lv: 7, sky: ['#7fb0a8','#d5e6d6'], fog: '#cfe2d4', g: '#6f8f62', leaf: '#4b7f55', kind: { tree: .6, palm: 1 }, t: '水辺の恐竜が多く見つかる、しめった沼地。' },
  { n: '巨木の森', lv: 6, sky: ['#69b3e0','#d9efc9'], fog: '#cfe8c4', g: '#6da34d', leaf: '#3f8f4a', kind: { tree: .8, giant: 1 }, t: '巨木がならぶ森。草食恐竜の楽園だった場所。' },
  { n: '氷晶の雪原', lv: 11, sky: ['#7ea6dc','#eaf4fb'], fog: '#e6f1fa', g: '#dce9f2', leaf: '#8fb7b5', kind: { tree: .35, crystal: .3 }, t: '氷の下に、強い恐竜がねむっている。' },
  { n: '灼熱火山', lv: 13, dark: 1, sky: ['#5b2338','#e8763f'], fog: '#b9553c', g: '#6b4038', leaf: '#5d4a3a', kind: { crystal: .35 }, t: '燃える大地。五つ目の主が待つ。' },
  { n: '創世のはざま', lv: 28, dark: 1, sky: ['#120e2e','#6a4aa8'], fog: '#5a4596', g: '#4a3f78', leaf: '#6f5fc0', kind: { crystal: .7 }, t: '主たちの力でひらいた、時のはて。' },
].map((s, i) => ({ ...s, i, crystal: ['#ffb347','#9dff70','#8ff27a','#b5f3ff','#ff5a1f','#9be8ff'][i], pool: i < 5 ? N.filter((d, k) => d.rare === 3 ? k%3+2 === i : k%5 === i).map(d => d.id) : N.filter(d => d.rare === 3).map(d => d.id), boss: (i < 5 ? BOSS[i] : LAST).id, phantom: PHANTOM[i].id }));
// 物語で開く土地。主はいない
for (const s of [
  { n: '夕焼け砂漠', lv: 4, sky: ['#d9663f','#f7c27a'], fog: '#f2b878', g: '#dba25f', leaf: '#6f8f4c', crystal: '#ffd27a', kind: { cactus: .28 }, t: '昼でも空が赤い、砂の海。', pool: ['スピノ','トリケラ','プロトケラ','オヴィラプトル','ガリミムス','コンカヴェナトル','オウラノ','サルタ','カマラ','ピナコ','ポラカントゥス','ケツァルコアトルス'] },
  { n: 'サンゴ海岸', lv: 8, sky: ['#3f9fdc','#dff3ee'], fog: '#d3eef0', g: '#efdcae', leaf: '#5aa860', crystal: '#ff9ab0', sea: 1, kind: { tree: .45, palm: 1, sea: 1 }, t: '白い砂と、サンゴの海。', pool: ['エラスモ','プレシオ','モササウルス','クロノ','イクチオ','プテラノドン','ランフォリンクス','タペジャラ','ユタラプトル','コリト','マイア'] },
  { n: '雷鳴峡谷', lv: 9, dark: 1, sky: ['#2c2f4c','#7f7f9c'], fog: '#6f7090', g: '#5b5668', leaf: '#5d6a5a', crystal: '#9fd0ff', kind: { spire: .6, crystal: .16 }, t: '黒い岩の柱に、雷が落ちつづける谷。', pool: ['ステゴ','スティラコ','ケントロ','アンキロ','パキケファロ','スティギモロク','ディモルフォドン','デイノニクス','パキリノ','エイニオ'] },
  { n: '沖の砂州', lv: 18, sky: ['#4aa8e0','#fdf0d8'], fog: '#f3ead4', g: '#f2dfae', leaf: '#4fae78', crystal: '#7fe3ff', sea: 1, kind: { tree: .3, palm: 1, sea: 1, crystal: .12 }, t: 'ガイアスの足あとの、その先。', pool: [...N.filter(d => d.rare === 3).map(d => d.n), 'スピノ', 'アンキロ', 'エラスモ', 'プテラノドン', 'パラサウロロフス'] },
]) SITES.push({ ...s, i: SITES.length, pool: s.pool.map(byName).filter(Boolean).map(d => d.id) });
for (const n of ['トリケラ', 'スピノ', 'ステゴ']) { const id = byName(n).id; if (!SITES[0].pool.includes(id)) SITES[0].pool.push(id); } // 最初に選ばなかった相棒候補も、あとで掘り出せる
// 1回目に話しかけたときのひとこと
export const RSAY = [['その骨の曲がりぐあい……いいねえ！　うちの子とも比べさせて！', '三十年掘っとるが、いちばんの宝は、こいつと食う昼めしだ。'], ['ぬかるみじゃ、あわてたほうが負けだよ。', 'この長ぐつ、右と左で大きさがちがうんだ。……で、勝負するかい？'], ['森の奥へ行くなら、ぼくに勝ってからにして！', '木は切るが、恐竜は切らん。安心してかかってこい。'], ['ふぶきの中でも、この子の声だけは聞こえるの。', 'データによれば、きみの勝率は……いや、やってみよう。'], ['火口の番は退屈でね。熱いのを、ひとつ頼むよ！', '鉄も恐竜も、打たれて強くなる。そうだろう？'], ['……きみが来る時間は、わかっていたよ。', 'おれの影がふんだら、きみの負け。……うそ。ふつうに勝負しよう。'], ['砂の坂をすべるの、楽しいよ！　負けたら、いっしょにすべろ！', '急ぐ旅かい？　……まあ、一戦しながら話そうじゃないか。'], ['きれいな貝をかけて勝負！　負けても、一個あげるけどね。', '船は波で鍛える。恐竜は勝負で鍛える。いざ！'], ['ひゃっ、今光った！？　……き、気のせい？　じゃあ勝負しよう！', 'あの柱のてっぺんで食べるおにぎりは、最高だぞ。'], ['この先に、まだだれも掘ってない海があるんだって！', '潮が引くまで、あと少し。……それまで、一戦どうだい。']];
export const RIVALS = [['化石好きのナツメ','掘り師のドウザン'],['沼番のミズハ','長ぐつのロク'],['森の案内人コノハ','木こりのタツキ'],['雪かきのフブキ','氷の学者レイ'],['火口守のアカネ','鍛冶屋のゲンテツ'],['時の番人トワ','影のスミ'],['砂すべりのハヤ','ラクダ使いのモク'],['貝ひろいのナギサ','船大工のテツ'],['雷よけのゴロ','石柱のぼりのイワ'],['波のりのミナト','灯台守のアカリ']];
