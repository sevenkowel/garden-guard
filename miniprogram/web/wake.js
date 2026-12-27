// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document, navigator, screen, MutationObserver } from '../dom/globals.js';
// 运动关卡时屏幕保持常亮：孩子在跳的时候不碰屏幕，手机 30 秒就会锁屏，摄像头识别就断了
// 只要页面上有运动场景（.arena）就申请常亮，场景关掉就释放；切到后台再回来会重新申请

let lock = null;
let want = false;

async function acquire() {
  if (lock || !want || document.hidden || !('wakeLock' in navigator)) return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
  } catch { lock = null; /* 省电模式等情况下会被拒绝，不影响游戏 */ }
}

function release() {
  lock?.release().catch(() => {});
  lock = null;
}

function check() {
  const on = !!document.querySelector('.arena');
  if (on === want) return;
  want = on;
  if (on) acquire(); else release();
}

// 没有常亮接口（小程序、老浏览器）就不装监听：它每批页面改动都要查一遍整棵树，对战时每帧都有改动
if ('wakeLock' in navigator) new MutationObserver(check).observe(document.body, { childList: true, subtree: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) acquire(); });
