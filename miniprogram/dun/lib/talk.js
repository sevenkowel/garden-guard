// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 镇上的人说话（12-29 用户要的）：pass 走过去时说的，hi 点开时说的；声音是 node scripts/gen-voice-dun.mjs 用豆包生成的 → public/sprites/voice/dun/<谁>_<pass|hi><第几句>.mp3
//   每句不超过 16 个字；VOICED 是生成好的名单（脚本写在 talk-voice.js），不在名单里的只出字、不出声
import { VOICED } from './talk-voice.js'; import { playVoice, preloadVoice } from '../../web/platform.js';
export const TALK = {
  guard: { pass: ['木桩不会还手，尽管打', '我没睡，我在听你的脚步', '脚下站稳，剑才有力气'], hi: ['来，先热热身！', '今天想练哪一招？'] },
  sage: { pass: ['心静下来，剑就快了', '多打几趟，点数就有了', '你的步子，比昨天稳'], hi: ['坐下，慢慢挑一招', '退点不收东西，大胆试'] },
  captain: { pass: ['风正好，去哪儿？', '雾又往前走了一点', '缆绳都解开了，就等你！'], hi: ['上船！地图在这儿', '说吧，咱们往哪边开？'] },
  keeper: { pass: ['每件装备都有来历', '还差几件，我都替你记着', '轻一点，架子上很老了'], hi: ['缺哪件，我告诉你去哪儿找', '来，看看你的收藏'] },
  smith: { pass: ['来，把家伙给我！', '听，这一声多脆！', '敲坏了算我的，不会碎'], hi: ['哈哈！想把哪件敲亮？', '炉子正热，快拿来！'] },
  chief: { pass: ['大雾的事，就靠你了', '今天的三件小事，做了吗？', '好样的，挺起胸来！'], hi: ['你做的事，我都记着', '来，领你的奖！'] },
  trader: { pass: ['旧东西别扔，给我！', '药水带两瓶，心里踏实', '走过路过，看一看嘛！'], hi: ['都是好东西，看看？', '算盘一响，给你便宜！'] },
  maker: { pass: ['有图纸，我就做得出来', '旧装备升一升，还能穿', '量两遍，再下锯子'], hi: ['拿来，我看看怎么改', '想做什么？我给你画'] },
  gem: { pass: ['慢一点，宝石怕吓着', '你听，它在轻轻响', '光从这边照，最好看'], hi: ['三颗小的，合成一颗大的', '挑一颗你喜欢的颜色吧'] },
  granny: { pass: ['慢点走，别踩着小草', '听，草丛里有动静', '小家伙们都认得脚步声'], hi: ['来，看看你的小伙伴', '它今天吃得可香了'] },
  witch: { pass: ['乌鸦说，你带了卡来', '别怕，它们不咬人', '今晚的星星，很安静'], hi: ['把怪的本事，贴到装备上', '伸手，选一张吧'] },
};
const url = (k) => `/sprites/voice/dun/${k}.mp3`;
// 走过去：同一个人隔 25 秒以上才再说，谁刚说完 3 秒内别人不插话
export function makeTalk({ now = () => Date.now(), quiet = () => false } = {}) {
  const last = {}; const nth = {}; let any = -1e9;
  const pick = (k, kind) => { const l = TALK[k]?.[kind]; if (!l) return null; const id = `${k}_${kind}`; nth[id] = nth[id] == null ? Math.floor(Math.random() * l.length) : (nth[id] + 1) % l.length; const name = `${id}${nth[id] + 1}`; any = last[k] = now(); if (VOICED.includes(name) && !quiet()) playVoice(url(name)); return l[nth[id]]; };
  return { pass: (k) => (now() - (last[k] ?? -1e9) < 25000 || now() - any < 3000 ? null : pick(k, 'pass')), hi: (k) => pick(k, 'hi'), warm: () => preloadVoice(VOICED.map(url)) };
}
