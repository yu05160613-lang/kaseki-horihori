// 登場人物・依頼・大会(すべてこのゲームのオリジナル)。物語の台本は scenario.js
// 見た目: 肌, 髪, 上着, ズボン, くつ, ぼうし・荷物, さし色
export const LOOKS = [['#f7d0ab', '#7a3f22', '#e0793a', '#46536b', '#5a3a2c', '#2f6f73', '#fbeed0', '#2f8a7a'], ['#fbdcc2', '#2b3350', '#3f8f86', '#5b4a43', '#3d3432', '#c94f3d', '#f6d67a', '#4a78c9'], ['#d49a6c', '#231c22', '#b23f52', '#3b4468', '#4a342a', '#e0a63c', '#f7ead2', '#a86a2a'], ['#96603f', '#ead9ac', '#6a55a3', '#46513f', '#33292a', '#4fa08c', '#f3e3c0', '#5fa84a']];
export const HAIRS = [['messy', 'ショート'], ['pony', 'ポニーテール'], ['spiky', 'ツンツン'], ['long', 'ロング']];
// face: [まゆの角度, 口の曲がり, 口を開くか]
export const PEOPLE = {
  me: { hat: 'lamp', pack: 1, scarf: 1, pouch: 1, face: [-.10, .9, 0], c: LOOKS[0] },
  mimi: { face: [0, 0, 0], c: LOOKS[1] }, // 見た目は models/mimi.dat と tex/mimi.jpg
  donga: { hat: 'cap', beard: 1, wide: 1.45, big: 1.35, tall: 1.10, shorts: 0, pouch: 1, face: [.34, .3, 0], c: ['#d99a72', '#f0ebe2', '#8a5a3e', '#4b4f5c', '#3a2c2a', '#a8412f', '#e8c98a', '#5a4030'] },
  charin: { hat: 'turban', hair: 'long', fringe: 2, skirt: 1, apron: 1, face: [-.18, 1.1, 1], c: ['#c58a62', '#35243a', '#c25a86', '#8d3f73', '#5a3046', '#efc044', '#fff0c4', '#a04a8a'] },
  yorozu: { hair: 'bun', fringe: 2, skirt: 1, apron: 1, tall: .84, face: [-.35, .8, 0], c: ['#f0c9aa', '#dcdae6', '#66619a', '#54507a', '#3a3344', '#54507a', '#efe0c4', '#6a5a80'] },
  banzuke: { hat: 'crown', hair: 'spiky', wide: 1.2, big: 1.15, scarf: 1, face: [.22, 1, 1], c: ['#eab88e', '#43302c', '#cf4636', '#2f3a55', '#2a242c', '#f0c040', '#fff0cf', '#a85a2a'] },
  // 物語の人物(絵ができるまでの仮の姿)
  ganza: { hair: 'short', fringe: 2, coat: 1, sleeve: 1, tall: 1.17, wide: 1.06, face: [.36, -.4, 0], c: ['#d9ab86', '#3a3034', '#2b2a33', '#25242c', '#1b1a20', '#4a3a3c', '#6a2f36', '#8a5a3a'] },
  mugi: { hat: 'straw', fringe: 1, scarf: 1, pouch: 1, wide: 1.12, big: 1.15, tall: 1.05, face: [-.05, 1, 1], c: ['#cf9468', '#5a3a28', '#e8dcc0', '#4f6c98', '#5a3f2e', '#e8cc7e', '#26232b', '#5a7a3a'] },
  ren: { hair: 'spiky', fringe: 1, scarf: 1, shorts: 1, face: [.30, .5, 0], c: ['#f8cda6', '#c8402f', '#2d3a5c', '#e9e2d2', '#7a2c26', '#2d3a5c', '#f29a3a', '#c86a1f'] },
  shocho: { hair: 'messy', fringe: 0, beard: 1, coat: 1, sleeve: 1, face: [-.12, .7, 0], c: ['#efc9a8', '#f3f1ee', '#f6f4ee', '#6f7892', '#4a4038', '#3f8f86', '#4fa7b8', '#4a78a0'] },
  sara: { hat: 'turban', hair: 'long', fringe: 2, pouch: 1, scarf: 1, face: [.10, 1, 1], c: ['#b9794f', '#2c1f24', '#2f8f97', '#e6d3a6', '#7a4a2c', '#f0c558', '#fff0cf', '#3f7f5a'] },
  konoha: { hat: 'cap', hair: 'short', shorts: 1, pack: 1, tall: .90, face: [-.30, -.2, 0], c: ['#f3cda8', '#7b5a34', '#5f9a4a', '#6e5a42', '#54402c', '#3f7a48', '#f3e6b8', '#5a8a3a'] },
  sena: { hair: 'long', fringe: 1, coat: 1, tall: 1.10, face: [-.05, 1.2, 1], c: ['#f6d6bd', '#dfe6f2', '#f4f6fb', '#3d5fa8', '#2e3a5c', '#e0b84a', '#4f86d8', '#4f86d8'] },
  nagi: { hair: 'pony', fringe: 2, coat: 1, sleeve: 1, tall: 1.06, face: [-.18, .3, 0], c: ['#f1cfb2', '#4a5568', '#7c94a8', '#4c5a70', '#4a3a34', '#7c94a8', '#e9e2d0', '#5a7f8a'] },
  pon: { hat: 'cap', hair: 'short', fringe: 1, wide: 1.5, big: 1.25, tall: .92, scarf: 1, face: [-.20, .8, 1], c: ['#f0c096', '#3a2a24', '#4a4458', '#37324a', '#2c2433', '#4a4458', '#e0574a', '#6a4a2a'] },
  kotsu: { hat: 'cap', hair: 'messy', fringe: 0, sleeve: 1, wide: .86, tall: 1.20, scarf: 1, face: [-.35, -.2, 0], c: ['#efcfae', '#8a7a5a', '#4a4458', '#37324a', '#2c2433', '#4a4458', '#5fb3a2', '#4a6a8a'] },
  papa: { hair: 'messy', fringe: 0, scarf: 1, pouch: 1, sleeve: 0, tall: 1.18, wide: 1.12, big: 1.1, face: [-.08, 1.1, 1], c: ['#f1c79f', '#7a3f22', '#c9632e', '#4b5468', '#54382a', '#b98f4a', '#f6e6c4', '#2f8a7a'] },
  r0: { hat: 'straw', fringe: 1, pack: 1, shorts: 1, face: [-.15, 1, 1], c: ['#f0c096', '#6a4028', '#7fa348', '#7a6248', '#5a3f2e', '#e8cc7e', '#fbeed0', '#6a8a3a'] },
  r1: { hat: 'cap', hair: 'short', pouch: 1, wide: 1.12, face: [.20, .7, 0], c: ['#d49a6c', '#2f2422', '#4a7db3', '#54525e', '#3d302c', '#dd7a36', '#f7ead2', '#5a4632'] },
};
export const NAME = { mimi: 'ミミ', donga: 'ドンガ親方', charin: 'チャリン', yorozu: 'ヨロズ婆', banzuke: '番付のタイコ', sailor: '船員', ganza: '黒い服の男', mugi: 'ムギ', ren: 'レン', shocho: '所長', sara: 'サラ', konoha: 'コノハ', sena: 'セナ', nagi: 'ナギ', pon: 'ポン', kotsu: 'コツ', r0: '', r1: '', tape: '', tape2: '', papa: '父' }
// せりふの表情 → [まゆの角度, 口の曲がり, 口を開くか]
export const EXP = { smile: [-.15, 1.2, 1], trouble: [-.42, -.5, 0], surprise: [-.35, .2, 1], angry: [.45, -.7, 0], serious: [.26, -.1, 0] };
export const TIPS = ['頭の化石があれば復活できる。胴・腕・脚もそろえりゃ、わざが増えるぞ。', '黒くてかたい岩はタガネ、骨のそばはヤスリだ。あわてるなよ。', '両面岩は裏返すのを忘れるな。片面だけじゃ半分の出来だ。', 'こはくがあれば、鍛えた恐竜が姿を変えることがある。Lv8が目安だ。'];
export const FEST = ['土の部', '石の部', '銅の部', '鉄の部', '銀の部', '金の部'];
export const FESTERS = [['干物屋のサンゴ', 'まき割りのダン'], ['笛吹きのスズ', '橋大工のカン'], ['薬草つみのヨモギ', '鐘つきのゴン'], ['毛皮商のユキ', 'そり使いのソウ'], ['花火師のヒバナ', '炭焼きのクロ'], ['星読みのナナ', '石工のイワオ']];
// 依頼のひな形: 種類・必要数・文
export const QUEST = [
  { t: 'dig', n: 5, who: '見習いのポッケ', x: '岩が足りないんだ。{n}個掘ってきて!' }, { t: 'clean', n: 2, m: 85, who: '骨みがきのツヤ', x: 'きれいな骨が見たいの。仕上がり{m}%以上を{n}回お願い。' }, { t: 'clean', n: 1, m: 95, who: '目利きのキワ', x: '完ぺきな一品を。仕上がり{m}%以上を{n}回たのむ。', amber: 1 },
  { t: 'win', n: 3, who: '観戦好きのワア', x: '熱い勝負が見たい! {n}回勝って!' }, { t: 'gem', n: 1, who: '細工師のキララ', x: '首かざりに使う宝石を{n}つ掘り出して。' }, { t: 'part', n: 2, k: 1, who: '学者のメモル', x: '胴の化石を{n}つ調べたいのです。' }, { t: 'part', n: 2, k: 3, who: '走り屋のダット', x: '速さのひみつは脚だろ? 脚の化石を{n}つ!' }, { t: 'part', n: 2, k: 2, who: '料理人のジュウ', x: '腕のいい料理には腕の化石…なんてな。{n}つ頼む。' }, { t: 'whole', n: 1, who: '見世物屋のドン', x: '大岩か両面岩を{n}つ仕上げてくれ。店に飾りたい!', amber: 1 }, { t: 'revive', n: 1, who: '子どものチビタ', x: '新しい恐竜が見たい! {n}体よみがえらせて!' },
];
