// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document } from '../dom/globals.js';
// 花园门口（12-30，TAI-67「花园开门了」）：载入、密钥、建档、选孩子、第一次连上家里的数据，都站在同一扇门前。样子在 public/door.css
//   没登录看到的密钥页在 server.js（那时还拿不到脚本，自己带一份键盘、慢手机的小脚本），启动画面在 index.html 的 #boot、小程序 web.wxml 的 .ld-boot：改这里的结构要一起改
import { isMini, onKeyboard, slowPhone } from './platform.js';
import { doorTod } from './tod.js';

const D = '/sprites/login/';
let calm = false; // 手机慢：少一点会动的
// 四个时间各一套画（早上的是最早那张，名字没有后缀）。白天的小园丁和早上同一张。只下现在这个时间的。类名要整个写出来，不然会被小程序减肥删掉
export const TODS = {
  morning: ['dr-morning', 'door_tall', 'door_wide', 'boy'],
  day: ['dr-day', 'door_day_tall', 'door_day_wide', 'boy'],
  dusk: ['dr-dusk', 'door_dusk_tall', 'door_dusk2_wide', 'boy_dusk'],
  night: ['dr-night', 'door_night_tall', 'door_night_wide', 'boy_night'],
};
export const todCls = () => TODS[doorTod()][0];
// 小程序的启动画面（pages/web/web.js）用的：[类名, 门, 小园丁]
export const bootArt = () => { const [c, tall, , boy] = TODS[doorTod()]; return [c, `${D}${tall}.webp`, `${D}${boy}.webp`]; };
// 门口的画。hero：小园丁推门（下面要放孩子、长卡片的几页不放人）
export const doorScene = (hero = true) => { const [, tall, wide, boy] = TODS[doorTod()]; return `<div class="dr-sc">${isMini ? `<img class="dr-bg" data-fill src="${D}${tall}.webp" alt="" draggable="false">` : `<picture><source media="(orientation: landscape) and (min-width: 560px)" srcset="${D}${wide}.webp"><img class="dr-bg" src="${D}${tall}.webp" alt="" draggable="false"></picture>`}${hero ? `<div class="dr-who"><img class="dr-hero" src="${D}${boy}.webp" alt="" draggable="false"></div>` : ''}</div><div class="dr-ray"></div><div class="dr-lf"><i></i><i></i><i></i><i></i><i></i><i></i></div>`; };
const LOGO = `<div class="dr-logo"><div class="dr-w"><i>小<u>小</u></i><i>园<u>园</u></i><i>丁<u>丁</u></i></div><span class="dr-s">习惯打卡</span></div>`;
// 门口 + 名字 + 一块内容（框、载入的条）
export const doorHtml = (panel, cls = '') => `${doorScene()}<div class="dr-col">${LOGO}<div class="dr-panel ${cls}">${panel}</div></div>`;
export const doorLoad = (t, w, n) => `<div class="ld-box"><b class="ld-t">${t}</b><span class="ld-s"></span><div class="ld-line"><span class="ld-fill" style="width:${w}%"></span></div><span class="ld-n">${n}</span></div>`;
export const doorCls = () => `dr ${todCls()}${calm ? ' dr-calm' : ''}`;

// ---------- 键盘 ----------
// 键盘挡住多高记在 --kb，正在用的门口页、卡片弹框加上 .dr-kb；画面、框自己让开（door.css）
let kb = 0; let hold = false; const full = {};
export function doorTune() {
  const e = document.documentElement; const H = window.innerHeight; const side = window.innerWidth > H ? 'w' : window.innerWidth;
  // 有的安卓浏览器弹键盘时整页变矮，不告诉键盘多高：正在打字、又比平时矮了一大截，也算
  const typing = document.activeElement?.localName === 'input'; if (!typing || !full[side]) full[side] = Math.max(H, typing ? full[side] || 0 : 0);
  hold = kb > 80 || (!isMini && typing && full[side] - H > 120);
  const v = `${hold ? Math.round(kb) : 0}px`; if (e.style.getPropertyValue('--kb') !== v) e.style.setProperty('--kb', v);
  for (const x of document.querySelectorAll('.dr,.dr-mb')) { x.classList.toggle('dr-kb', hold); x.classList.toggle('dr-low', hold && H - kb < 420); x.classList.toggle('dr-calm', calm); }
}
onKeyboard((h) => { kb = h; doorTune(); });
window.addEventListener('resize', () => doorTune());

// ---------- 慢手机 ----------
slowPhone().then((slow) => { if (slow && !calm) { calm = true; doorTune(); } });
