// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document, sessionStorage } from '../dom/globals.js';
// 早上、白天、傍晚、夜里（2026-12-30 从 art.js 挪出来，花园门口也要用）：看设备自己的时间
import { query } from './platform.js';

const KINDS = ['morning', 'day', 'dusk', 'night'];
export function timeOfDay(date = new Date()) {
  // 想提前看看别的时间的样子：地址后面加 ?tod=morning / day / dusk / night（只改画面，不影响任何数据）
  const tod = query('tod');
  if (KINDS.includes(tod)) return tod;
  const h = date.getHours();
  if (h >= 5 && h < 8) return 'morning';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 19) return 'dusk';
  return 'night';
}

// 花园门口现在是什么时间：载入、填密钥、起名字、选孩子、输密码要是同一个。开着的时候跨了时间不换；离开门口 20 分钟以上，下次来再重新看
//   记在 sessionStorage 的 gg-tod（「哪个时间,几点看的」）。密钥页和启动画面那时还拿不到这个文件，用的是 public/door.js 里一样的一小段，要一起改
const KEEP = 20 * 60e3; let mem = '';
// 放下 20 分钟以上再拿起来（一直停在选孩子那页过了一夜）：下次画的时候重新看。返回要不要重画
export function wakeTod(away) { if (away < KEEP) return false; mem = ''; try { sessionStorage.removeItem('gg-tod'); } catch (e) { /* 本来就没存 */ } return true; }
export function doorTod() {
  let [t, at] = mem.split(',');
  try { [t, at] = (sessionStorage.getItem('gg-tod') || mem).split(','); } catch (e) { /* 存不了就只记在内存里 */ }
  const want = query('tod');
  if (KINDS.includes(want)) t = want;
  else if (!KINDS.includes(t) || !(document.querySelector?.('.dr') || Math.abs(Date.now() - at) < KEEP)) t = timeOfDay();
  mem = `${t},${Date.now()}`;
  try { sessionStorage.setItem('gg-tod', mem); } catch (e) { /* 同上 */ }
  return t;
}

// 选孩子那页的问候：白天再分上午、中午、下午
export function hello(tod, h = new Date().getHours()) {
  if (tod !== 'day') return { morning: '早上好！', dusk: '傍晚好！', night: '晚上好！' }[tod];
  return h < 11 ? '上午好！' : h < 13 ? '中午好！' : '下午好！';
}
