// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 把界面文字里常见的 emoji 换成项目自己的图标（2026-12-02）
// 孩子端页面、弹框、提示条在写进页面前过一遍；家长自己填的图标（不在表里的 emoji）原样保留
// 只换标签外面的文字，属性值、<option>、<textarea> 里的不动
import { uiIcon, sunSvg, starImg } from './art.js';

const I = (name) => () => uiIcon(name, 18);
// 有现成图的 emoji 直接用图（2026-12-09）
const P = (path) => () => `<img class="ui-ic" src="/sprites/${path}.webp" width="18" height="18" alt="" draggable="false">`;
const MAP = {
  '☀': () => sunSvg(18), '🌞': () => sunSvg(18),
  '⭐': () => starImg(18), '🌟': () => starImg(18), '✨': I('spark'), '🎉': I('spark'), '💡': I('spark'), '🔥': I('spark'),
  '🧟': I('zombie'), '🎁': I('gift'), '👑': I('trophy'), '🏆': I('trophy'), '🏅': I('medal'), '🎖': I('medal'),
  '⚔': I('sword'), '🗡': I('sword'), '🛡': I('shield'), '🎮': I('gamepad'), '🔒': I('lock'), '🔓': I('lock'),
  '🎯': I('target'), '📝': I('pencil'), '✏': I('pencil'), '📋': I('tasks'), '📚': I('book'), '📖': I('book'),
  '🧭': I('compass'), '🌙': I('moon'), '💤': I('moon'), '⏳': I('timer'), '⏰': I('timer'), '⏱': I('timer'),
  '🧩': I('puzzle'), '⬆': I('up'), '🌱': I('plants'), '🌿': I('plants'), '🤝': I('friends'), '👨‍👩‍👧‍👦': I('friends'),
  '📅': I('calendar'), '🗓': I('calendar'), '🎓': I('cap'), '🧪': I('flask'), '💪': I('sport'), '🏃': I('sport'), '🦘': I('sport'),
  '❤': I('heart'), '💖': I('heart'), '🙋': I('heart'), '💰': I('coins'), '🪙': I('coins'), '🎨': I('palette'),
  '🔊': I('sound'), '🔇': I('mute'), '📬': I('mail'), '✉': I('mail'), '💌': I('mail'), '📊': I('chart'), '📈': I('chart'),
  '🗺': I('map'), '🏠': I('home'), '🏡': I('home'), '🛒': I('shop'), '🏪': I('shop'), '🎫': I('ticket'), '🎟': I('ticket'),
  '🎵': I('music'), '🎶': I('music'), '🍦': I('icecream'), '🎒': I('bag'), '🔄': I('sync'), '⚙': I('gear'),
  '💀': P('adventure/mode_nm'), '❄': P('cards/el_ice_v2'), '⚡': P('cards/el_thunder_v2'), '🎲': P('icons/task_boardgame_v2'), '🍄': P('icons/skill_mushroom'),
  '🌳': I('plants'), '🌲': I('plants'),
  '✅': () => '✓', '⬜': () => '○', '⚠': () => '',
};
const KEYS = Object.keys(MAP).sort((a, b) => b.length - a.length);
const RE = new RegExp(`(${KEYS.join('|')})\\uFE0F?( ?)`, 'gu');
const SKIP = /^<(option|textarea|title)\b/i;

export function deEmoji(html) {
  if (typeof html !== 'string' || !html) return html;
  RE.lastIndex = 0;
  if (!RE.test(html)) return html;
  RE.lastIndex = 0;
  let skip = false;
  return html.split(/(<[^>]*>)/).map((seg, i) => {
    if (i % 2) { skip = SKIP.test(seg); return seg; }
    if (skip) return seg;
    return seg.replace(RE, (m, e, sp) => {
      const ic = MAP[e]();
      return ic && ic.startsWith('<') ? `<i class="emo">${ic}</i>${sp}` : ic + (ic ? sp : '');
    });
  }).join('');
}
