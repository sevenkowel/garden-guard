// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 结果页上「这一组还换来」：学习钥匙、对战局数这些（2.30）。算在 ../today.js，这里只画
import { gained } from '../../web/today.js';
import { uiIcon, artIcon } from '../../web/art.js';
const IC = { key: () => artIcon('ui_key_study', 'key', 24), battle: () => uiIcon('sword', 24), big: () => uiIcon('map', 24), mini: () => uiIcon('gamepad', 24), card: () => uiIcon('lock', 24), exp: () => uiIcon('compass', 24) };
export function gainHtml(was) {
  const l = gained(was); if (!l.length) return '';
  return `<div class="gain-box"><b>这一组还换来</b><div class="ms-got">${l.map((x) => `<span>${IC[x.k]()}<b>${x.text}</b></span>`).join('')}</div></div>`;
}
