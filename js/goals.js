// きょうの目標とメダル。数えるのは main.js の progress() から
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// [数える物, 回数, 文, 条件] 条件は S を見て、まだできないことを出さないためのもの
const DAILY = [['dig', 5, '岩を5つ掘る'], ['dig', 8, '岩を8つ掘る'], ['clean', 3, '化石を3つきれいにする'], ['fine', 2, '仕上がり85%以上で2つ仕上げる'], ['fine', 1, '仕上がり85%以上で1つ仕上げる'], ['win', 2, '勝負に2回勝つ'], ['win', 3, '勝負に3回勝つ'], ['pat', 3, '恐竜を3体なでる', S => Object.keys(S.dinos).length > 3], ['pat', 1, '恐竜をなでる'], ['part', 2, '部位の化石を2つ仕上げる'], ['lv', 2, '恐竜のレベルを2つ上げる'], ['big', 1, '大わざを決めて勝つ']];
const hash = s => { let h = 7; for (const c of s) h = (h*33 ^ c.charCodeAt(0)) >>> 0; return h; };
export function daily(S) { // きょうの3つ。日付で決まり、日がかわると新しくなる
  const d = today(); if (S.day?.d !== d) { const L = DAILY.map((q, i) => i).filter(i => !DAILY[i][3] || DAILY[i][3](S)), out = []; let h = hash(d); while (out.length < 3) { h = hash(String(h)); const i = L[h%L.length]; if (!out.some(j => DAILY[j][0] === DAILY[i][0])) out.push(i); } S.day = { d, q: out, c: {}, got: [0, 0, 0], all: 0 }; }
  return S.day.q.map((i, k) => { const [t, n, x] = DAILY[i] || DAILY[0]; return { x, n, c: Math.min(n, S.day.c[t] || 0), got: S.day.got[k] }; });
}
export const DAY_GOLD = S => 40+S.open*15;
const cnt = k => S => S.n?.[k] || 0;
// メダル: [記号, 名前, 数えかた, 段, 説明]
export const MEDALS = {
  dig: ['⛏', '掘り屋', cnt('dig'), [10, 50, 150, 400], '岩を掘った数'], fine: ['✨', 'みがき名人', cnt('fine'), [5, 25, 80, 200], '85%以上で仕上げた数'], best: ['💎', 'かんぺき', cnt('best'), [1, 10, 40, 100], '95%以上で仕上げた数'],
  win: ['⚔', '勝負師', cnt('win'), [5, 25, 80, 200], '勝負に勝った数'], boss: ['👑', '主をこえた者', cnt('boss'), [1, 3, 6, 15], '土地の主に勝った数'], fest: ['🥁', '地鳴りの星', S => S.fest, [1, 3, 5, 6], '地鳴り祭で優勝した部'],
  dex: ['📖', '恐竜はかせ', S => Object.keys(S.dinos).length, [5, 20, 50, 80], '復活させた恐竜の数'], full: ['🦴', '全身そろえ', S => Object.values(S.dinos).filter(u => u.pt?.every(Boolean)).length, [1, 8, 25, 60], '4つの部位がそろった恐竜の数'],
  evo: ['🌟', '進化の目撃者', cnt('evo'), [1, 4, 8, 15], '進化させた数'], lv: ['💪', '育て上手', S => Math.max(0, ...Object.values(S.dinos).map(u => u.lv)), [10, 20, 30, 40], 'いちばん高いレベル'], pal: ['❤', '大のなかよし', S => Object.values(S.dinos).filter(u => hearts(u) >= 3).length, [1, 5, 15, 40], 'ハート3つ以上の恐竜の数'], day: ['🎯', '毎日こつこつ', cnt('day'), [1, 7, 30, 100], '「きょうの目標」を全部やった日数'],
};
export const MEDAL_GOLD = [80, 200, 500, 1200], RANKS = ['銅', '銀', '金', '虹'];
export const medal = (S, k) => { const [, , f, L] = MEDALS[k], v = f(S), got = S.md?.[k] || 0; return { v, got, next: L[got], can: got < L.length && v >= L[got] }; };
export const claimable = S => daily(S).filter(q => q.c >= q.n && !q.got).length+(S.day.got.every(Boolean) && !S.day.all ? 1 : 0)+Object.keys(MEDALS).filter(k => medal(S, k).can).length;
export function count(S, t, k = 1) { const q = daily(S), a = q.filter(e => e.c >= e.n).length; S.n ||= {}; S.n[t] = (S.n[t] || 0)+k; S.day.c[t] = (S.day.c[t] || 0)+k; const b = daily(S); return b.filter(e => e.c >= e.n).length > a ? b.find((e, i) => e.c >= e.n && q[i].c < q[i].n).x : ''; } // 達成した目標の文を返す
// なかよし: 一緒に勝つと1、1日1回なでると2ふえる
const HE = [3, 8, 16, 30, 50]; export const hearts = u => HE.filter(n => (u.fr || 0) >= n).length, heartText = u => '❤'.repeat(hearts(u))+'♡'.repeat(5-hearts(u)), friend = (u, k) => { const a = hearts(u); u.fr = (u.fr || 0)+k; return hearts(u) > a; };
