// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../dom/globals.js';
// 整屏游戏的门口和计时（12-28）：所有整屏游戏一个办法。名单在 data.js 的 PLAYS，算还剩几分钟在 store.js 的 playCap / playLeft
//   进门：每个游戏开始前调 enter(玩法, 小游戏)——家长关了的、今天玩够了的，说清楚原因，返回 false
//   计时：每 5 秒看一眼 body 下面有没有整屏的游戏画面；对战、冒险、棋局有自己的类名，别的都是 rd-arena，记成刚进的那个（没登记的也先记着，不会漏）
//   做题时盖着答题页的不算。青青世界在小程序里是单独一页，画面看不到，按它自己的倒计时算（learn/dig-gate.js 的 digUsed）
//   正在玩的不打断：时间到了只提醒一句，玩完这一局进不去下一局
import * as S from './store.js';
import { PLAYS } from './data.js';
import { confirmBox, toast } from './app.js';
import { beat } from './usage.js';

const NAME = Object.fromEntries(PLAYS.map((p) => [p.key, p.name]));
const CLS = [['chess', 'chs'], ['battle', 'battle-arena'], ['adventure', 'adv-arena']];
let last = { mode: '', sub: '', name: '' }; // 刚进的是哪个
let live = null; // 正在计的这一段：{ mode, sub, name, kid, sec, root }
const label = new WeakMap(); // 整屏画面 → 是哪个游戏

// 只记一下「正要去哪个」，不拦（比如点开地下城的大厅，还没开打）
export const near = (mode, sub = '', name = '') => { last = { mode, sub, name }; };
// 现在为什么不能开始：总开关收起来了、家长关了、今天的时间用完了。能玩是 null。游戏里面再开一局（雾海出发）也问这里
export function whyNot(mode) {
  const d = S.derive(); const box = (title, body) => ({ title, body, ok: '知道了', cancel: '' });
  if (!S.gameOn(mode)) return box(`${NAME[mode]}先歇一阵`, '它在修整，修好了会再打开。你的等级、装备都好好留着');
  if (!S.isPlayOn(mode)) return box(`${NAME[mode]}没有开`, '这个游戏爸爸妈妈先关掉了。想玩的话，去跟他们商量');
  if (S.playOver(d)) { const cap = S.playCap(d); return box('今天的游戏时间用完啦', `${cap ? `今天玩满 ${cap} 分钟了` : '今天没有游戏时间'}。课堂、任务、日常运动照样能做，明天再来玩`); }
  return null;
}
export function enter(mode, sub = '', name = '') {
  const no = whyNot(mode); if (no) { confirmBox(no); return false; }
  near(mode, sub, name); return true;
}
function now() {
  const layers = document.body.children; let hit = null;
  for (let i = 0; i < layers.length; i++) {
    const el = layers[i]; const c = el.classList; if (!c) continue;
    if (c.contains('modal-bg') && el.firstElementChild?.classList?.contains('nq')) return null; // 在答题
    if (hit) continue;
    for (const [mode, cls] of CLS) if (c.contains(cls)) hit = { mode, sub: '', root: el };
    if (!hit && c.contains('rd-arena')) { if (!label.has(el)) label.set(el, last); const l = label.get(el); hit = { mode: NAME[l.mode] ? l.mode : 'other', sub: l.sub, name: l.name, root: el }; }
  }
  return hit;
}
export function flushPlay() {
  const x = live; live = null; S.setLivePlay('', 0);
  if (x && x.sec) try { S.logPlay(x.mode, x.sec, { sub: x.sub, name: x.name, kid: x.kid }); } catch { /* 记不上就算了 */ }
}
let warned = ''; // 哪天、哪个孩子提醒过了
export function tick(step = 5) {
  if (document.hidden) return;
  const n = now(); const kid = S.currentKid(); beat(step, n);
  if (live && (!n || n.root !== live.root || kid !== live.kid)) flushPlay();
  if (!n) return;
  if (!live) live = { ...n, kid, sec: 0 };
  live.sec += step; S.setLivePlay(kid, live.sec);
  if (live.sec % 30 === 0 && S.playOver()) { const k = `${kid}${S.derive().day}`; if (warned !== k) { warned = k; toast('今天的游戏时间到了，玩完这一局就休息'); } }
}
export function startClock() {
  setInterval(tick, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushPlay(); });
}
