// 物語の台本と進行条件。章を足すときは CHAPTERS と EVENTS の最後に続きを書く(セーブは自動でつながる)
// 1つの出来事:
//   id    出来事の番号(セーブに残るので、あとから変えない)
//   ch    章
//   need  先に終わっている必要がある出来事。書かなければ1つ前の出来事
//   goal  画面に出す「次の目的」   hint 目的をくわしく見たときの説明
//   at    行き先。map は 'town' かエリア番号、per は話しかける人、spot は調べる場所
//   hold  この目的の間、街の門で引き止めるせりふ(なければ自由に出られる)
//   cast  その目的の間、街(town)やエリア(0〜5)に立つ人
//   run   台本。最後に { save: S => {...}, after: async () => {...} } を返すと、save と進行をまとめて1回で保存する。null を返すと終わっていない扱い
import * as D from './data.js';
export const CHAPTERS = ['プロローグ　海の下からノック', '第1章　土の中の友だち'];
// 最初の相棒。sig は得意技の番号
export const STARTERS = [
  { id: D.byName('トリケラ').id, mark: '角の跡', role: '守り', sig: 1, t: '三本の角で岩をえぐった跡。', art: 'M14 60 Q22 22 34 14 Q34 34 30 60 M44 64 Q50 34 58 30 Q60 46 56 64 M70 60 Q74 22 90 14 Q88 40 84 60' },
  { id: D.byName('スピノ').id, mark: '長い歯の跡', role: '攻撃', sig: 2, t: '細長い歯が、ずらりとならんだ跡。', art: 'M12 20 H90 M18 20 L24 58 L30 20 M34 20 L41 66 L48 20 M52 20 L59 66 L66 20 M70 20 L76 54 L82 20' },
  { id: D.byName('ステゴ').id, mark: '背板の跡', role: '反撃', sig: 1, t: '大きな板が、交互にささった跡。', art: 'M8 62 L20 34 L32 62 Z M30 62 L48 14 L66 62 Z M62 62 L78 30 L92 62 Z' },
];
const GATE = { mugi: ['mugi', .75, -12.5, -.4], ren: ['ren', -1.25, -12.3, .5], mimi: ['mimi', -1.75, -10.9, .8] }, LAB = { shocho: ['shocho', 2.35, -6.55, 0], mimi: ['mimi', 1.45, -7.35, .5] };
const lab = (g, o = {}) => g.stage({ set: 'lab', who: [['shocho', .50, -.35, -.35], ['me', -.54, .28, 2.5], ['mimi', -.40, -.55, .35]], ...o });
export const EVENTS = [
  { id: 'P00', ch: 0, title: '島へ着く', goal: '島へ向かう船の中', log: '船の底から、だれかが三度たたく音がした。', async run(g) {
    await g.dark(); await g.card(CHAPTERS[0]); await g.wait(500); await g.knock();
    await g.say([['', '船の底から、何かが三度、たたいている。'], ['sailor', '港の工事、まだやってんのか？'], ['sailor', 'おーい、新人さん！　島が見えたぞ！']], { skip: 1 });
    await g.hero(); return { after: g.town };
  } },
  { id: 'P01', ch: 1, title: '噴水前の再会', goal: '噴水の前でミミに会おう', hint: '街のまんなかの噴水の前で、おさななじみのミミが待っています。', at: { map: 'town', per: 'mimi' }, hold: 'まずは噴水の前で、ミミに会おう。', log: 'おさななじみのミミと再会した。めざすは、父の写真を超える優勝。',
    cast: { town: [['mimi', 1.35, .95, 0]] }, async run(g) {
      await g.card(CHAPTERS[1]); await g.say([['mimi', '{me}！　こっち、こっち！', 'smile'], ['mimi', '迎えに港まで行ったんだけどさ……', 'trouble']]);
      if (await g.ask('me', '', ['港、反対だよ', '会えてよかった！'])) await g.say([['mimi', 'でしょ？　ここで待ってて正解！', 'smile']]); else await g.say([['mimi', 'うん。海がないから気づいた！', 'smile']]);
      await g.say([['mimi', '今年こそ、あの写真を超えるんでしょ？', 'normal'], ['', '古い写真の中で、父が銀のトロフィーを抱え、口をとがらせている。'], ['mimi', '優勝したら、ちゃんと笑って写りなよ！', 'smile'], ['mimi', '試験は北門の先、赤岩の谷だよ。黒い服の人が目印！', 'normal']]); return {};
    } },
  { id: 'P02', ch: 1, title: '黒い服の人', goal: '北門の先で試験の受付をしよう', hint: '噴水から北へまっすぐ歩くと、北門があります。黒い服の人に話しかけよう。', at: { map: 'town', per: 'ganza' }, gate: 1, log: '黒い服の男に、ハンマーのひびを教えてもらった。本当の試験官は麦わら帽子のムギだった。',
    cast: { town: [['ganza', .6, -12.4, -.2], GATE.mimi] }, async run(g) {
      await g.say([['ganza', '……なんだ。そのハンマー、ちょっと見せろ']]); g.enter('mugi', 5.5, -10.2, 0.1, -11.2); await g.wait(1000);
      await g.say([['mugi', '黒いのは服じゃなくて、帽子の帯！　試験官はおれ！'], ['mimi', '惜しかったね！', 'smile'], ['ganza', '……柄にヒビがある。あとで巻いとけよ']]); g.leave('ganza', 7, -11.5); await g.wait(900); return {};
    } },
  { id: 'P03', ch: 1, title: '追いかける化石', goal: 'ムギに話しかけて、追いかける化石を選ぼう', hint: '北門の前にいる、麦わら帽子のムギに話しかけよう。', at: { map: 'town', per: 'mugi' }, hold: 'まずは、北門の前のムギに話しかけよう。', log: '合格の条件は「相棒と一緒に帰ってくること」。',
    cast: { town: [GATE.mugi, GATE.ren, GATE.mimi] }, async run(g) {
      await g.say([['ren', 'でかいのを掘ったやつが合格だろ？'], ['mugi', 'じゃあ昨日の優勝は、井戸を掘ったばあちゃんだな'], ['mugi', '合格の条件はひとつ。相棒と一緒にここへ帰ってこい']]);
      if (g.S.sc.old) return { after: () => g.go(0) }; // 前から遊んでいる人は、今の相棒をそのまま使う
      const id = await g.choosePartner(); return { save: S => { S.sc.pick = id; S.sc.dig = [1.3, 1.4]; }, after: () => g.go(0) };
    } },
  { id: 'P04', ch: 1, title: 'こだま掘り', goal: '岩の音を聞いて、化石を見つけよう', hint: '北門の先「赤岩の谷」に、光る調査地点があります。近づいて調べよう。', at: { map: 0, spot: 1 }, log: '岩をたたくと返事がした。黒い小石も見つかった。',
    cast: { town: [GATE.mugi, GATE.ren], 0: [['mimi', .1, 2.1, .6]] }, async run(g) {
      const old = g.S.sc.old, s = g.S.sc; await g.say([['mimi', '今、岩の中から聞こえなかった？', 'surprise'], ['mimi', '同じように叩いてみて。コン、コン……コン！', 'normal']]); await g.rhythm(); g.glow();
      let q = 0; if (!old) { await g.say([['mimi', 'この子、もう出たがってるよ！', 'smile']]); await g.dig(); q = await g.clean({ id: s.pick, part: 0, kind: 'normal', s: 0 }); await g.back(); await g.item('🦴', `${D.get(s.pick).n}の頭の化石`, `仕上がり ${q}%。研究所で復活させよう。`); } else await g.dig();
      await g.say([['', 'すき間から、黒い小石がころがり落ちた。']]); await g.item('⚫', '？？？', '手のひらにのる、黒い小石。何の化石かはわからない。'); await g.say([['mimi', '石のほう、まだ鳴ってる……？', 'surprise']]);
      return { save: S => { S.sc.stone = 'have'; if (!old) S.sc.skull = q; } };
    } },
  { id: 'P05', ch: 1, title: '初めての復活', goal: '研究所で化石を復活させよう', goalOld: '研究所で黒い石を見てもらおう', hint: '街の大通りを北へ。右手の「🔬 研究所」の前に、白い上着の所長がいます。', at: { map: 'town', per: 'shocho' }, log: '{pet}が仲間になった。黒い石は研究所に預けた。',
    cast: { town: [LAB.shocho, LAB.mimi, GATE.mugi, GATE.ren], 0: [] }, async run(g) {
      const { sc } = g.S, old = sc.old, id = old ? sc.pet : sc.pick; g.pet(id, old && g.S.dinos[id]?.nick); await lab(g, { stone: 1, dino: old ? id : null });
      let nick = ''; if (!old) {
        await g.say([['shocho', '復活した子が最初に見る顔じゃ。いい顔しとれよ']]); const k = await g.ask('me', '', ['にっこり笑う', '思いきり変な顔をする']);
        await g.revive(id, `${D.get(id).n}がよみがえった！`); await lab(g, { stone: 1, dino: id }); await g.nod(); await g.say([['', k ? '{pet}は首をかしげ、思いきり変な顔を返してきた。' : '{pet}は首をかしげ、そっと頬をすりよせてきた。']]);
      }
      await g.stomp(); await g.say([['', '{pet}が三拍、床をふんだ。机の黒い石が、わずかにゆれる。'], ['shocho', 'おや。そっちの石も調べさせてくれるかい？']]); if (!old) nick = await g.nickname(id); await g.item('⚫', '？？？', '黒い小石を、研究所に預けた。');
      return { save: S => { S.sc.stone = 'lab'; if (old) return; S.seen[id] = 1; S.dinos[id] ||= { id, lv: 3, xp: 0, pt: [sc.skull || 50, 0, 0, 0] }; if (nick) S.dinos[id].nick = nick; if (!S.team.includes(id)) S.team.unshift(id); S.sc.pet = id; delete S.sc.skull; }, after: g.town };
    } },
  { id: 'P06', ch: 1, title: '初めてのバトル', goal: '相棒と一緒にムギのところへ戻ろう', hint: '北門の前で、ムギが待っています。', at: { map: 'town', per: 'mugi' }, log: '合格！　レンと初めての勝負をして、新人証をもらった。',
    cast: { town: [GATE.mugi, GATE.ren, GATE.mimi, LAB.shocho] }, async run(g) {
      const { S } = g; if (!S.sc.wait) await g.say([['mugi', 'おかえり。うん、ちゃんとふたりだ。合格！'], ['ren', '待てよ。最初の対戦相手、もう決めたか？']]); else await g.say([['ren', '準備はいいか？']]);
      if (await g.ask('me', '', ['勝負だ！', '先に準備する'])) { S.sc.wait = 1; g.put(); await g.say([['mugi', 'いつでもいいぞ。準備ができたら、また声をかけな。']]); return null; }
      const win = await g.firstBattle(); await g.town(); if (win) await g.say([['ren', '……今の技、もう一回見せろ。次は絶対止める']]); else await g.say([['ren', '次も俺が勝つ。だから、また来いよ']]);
      await g.say([['', 'レンは帳面を開いて、何かを書きこんでいる。']]); await g.item('🎫', '新人証', '発掘と対戦ができる、新人のあかし。'); await g.say([['mugi', '街でゆっくりしていきな。もう夕方だ。']]);
      return { save: S => { S.sc.card = 1; S.sc.duel = win ? 'win' : 'lose'; delete S.sc.wait; g.gain(S.sc.pet, 24); } };
    } },
  { id: 'P07', ch: 1, title: '最初の事件', goal: '研究所で黒い石の鑑定結果を聞こう', hint: '街の大通りを北へ。右手の「🔬 研究所」に行こう。', at: { map: 'town', per: 'shocho' }, eve: 1, log: '黒い石だけが盗まれた。残されていたのは、ドクロック団の借用書だった。',
    cast: { town: [LAB.shocho, LAB.mimi, GATE.mugi, GATE.ren] }, async run(g) {
      const id = g.S.sc.pet; await lab(g, { night: 1, paper: 1, dino: id }); await g.say([['', '研究所の窓が開いている。高価な化石は、どれも無事だ。'], ['', '黒い石があった場所に、紙が一枚。']]);
      await g.paper('黒い石、一個。<br>島が静かになったら返します。', 'ドクロック団'); await g.say([['mimi', '泥棒なのに……返すつもりなんだ', 'surprise'], ['shocho', '待てよ。あの石、音を通すだけのはずじゃが……']]);
      await g.knock(); g.turn(); await g.say([['', '窓の外で、噴水が三度はねた。{pet}だけが、その方向を向く。'], ['mimi', 'ねえ。今の、誰が叩いたの？', 'serious']]);
      return { save: S => { S.sc.stone = 'stolen'; }, after: async () => { await g.dark(); await g.card('第1章　おわり', '土の中の友だち'); await g.town(true); await g.note('第1章クリア！', 'ここからは自由に遊べます。上の「目的」を押すと、できることを見られます。'); } };
    } },
];
// 章と章のあいだ、または最後まで進んだあとに街にいる人と、ひとこと
export const FREE = { town: [['mimi', 1.35, .95, 0], LAB.shocho, GATE.mugi, ['ren', -1.6, 5.2, .7]] };
export const CHAT = {
  mimi: { P02: '北門は噴水からまっすぐ！　……たぶん、あっち！', P03: '麦わら帽子の人がムギさんだよ。今度は合ってる！', P05: '研究所は右！　あれ、左だっけ。🔬の札が目印だよ！', P06: 'ムギさん、北門で待ってるよ。いっしょに行こう！', P07: '所長さん、もう石のことわかったかな？', free: ['コン、コン……コン。あの音、ノートに書いておいたんだ。', 'また掘りに行くの？　帰り道は、{pet}に聞いたほうがいいかも。', '借用書って、返すときに書くものだよね？　変な泥棒！'] },
  mugi: { P04: '合格の条件は、相棒と一緒に帰ってくることだ。谷で待ってる子がいるぞ。', P05: '化石は研究所へ。白い上着のじいさんが所長だ。', P07: '所長が、石のことで話があるそうだぞ。', free: ['頭だけじゃ、できることは少ない。胴・腕・脚もそろえてやりな。', '黒くてかたい岩はタガネ、骨のそばはヤスリ。あわてるなよ。', '両面岩は、裏返すのを忘れるな。'] },
  ren: { P04: 'おれは、いちばんでかいのを掘るからな。', P05: 'おまえ、もう掘ったのか？　……ふうん。', P07: '次に負けたほうが、そうじ当番な。' },
  shocho: { P06: 'ムギが北門で待っとるぞ。その石は、ゆっくり調べておくからの。', free: ['石を盗んでいくのに、紙はきちんと四つ折りじゃった。', '体の化石がそろうほど、使えるわざも増えるんじゃよ。', '話が長い？　……まだ始めてもおらんのじゃが。'] },
};
export const doneAll = s => EVENTS.every(e => s.done[e.id]);
export function next(s) { return EVENTS.find((e, i) => !s.done[e.id] && (e.need || (i ? [EVENTS[i-1].id] : [])).every(k => s.done[k])) || null; }
