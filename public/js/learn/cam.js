// 摄像头 + 动作识别（网页版：getUserMedia + MediaPipe，全部在本机运行，画面不上传不保存）
// 小程序里换成 miniprogram/learn/motion/cam.js（微信自带的人体识别），两边接口一样，流程在 camplay.js：
//   makeCam({ root, onStep('open' | 'load'), onLive(), onPose(lm, lost), onFail({ title, tip, need }), onSize() 画面大小变了 })
//   → { open(), stop(), fix() 去开权限, state('ok' | 'warn', 画面里压的字) 框的颜色, ar() 画面宽 ÷ 高, place(放哪儿, 战场的位置)（空 = 横屏，按样式放右下角）, lock(开始倒数了吗) }
import { drawSkeleton } from './pose.js';

const VENDOR = new URL('../../vendor/mediapipe/', import.meta.url).href;
let landmarker = null;
async function loadPose() {
  if (landmarker) return landmarker;
  const { FilesetResolver, PoseLandmarker } = await import(VENDOR + 'vision_bundle.mjs');
  const fileset = await FilesetResolver.forVisionTasks(VENDOR + 'wasm');
  const opts = (delegate) => ({ baseOptions: { modelAssetPath: VENDOR + 'pose_landmarker_lite.task', delegate }, runningMode: 'VIDEO', numPoses: 1 });
  try { landmarker = await PoseLandmarker.createFromOptions(fileset, opts('GPU')); } catch { landmarker = await PoseLandmarker.createFromOptions(fileset, opts('CPU')); }
  return landmarker;
}

export function makeCam({ root, onStep, onLive, onPose, onFail, onSize }) {
  const box = root.querySelector('.cam-box'); const video = box.querySelector('video'); const skel = box.querySelector('canvas'); const sctx = skel.getContext('2d');
  const tip = document.createElement('div'); tip.className = 'cam-tip'; tip.hidden = true; box.append(tip); let ar = 4 / 3;
  let stream = null; let raf = 0; let turn = 0; let dead = false;
  const off = () => { cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); }); stream = null; };
  const fail = (title, tip = '') => { off(); box.hidden = true; onFail({ title, tip, need: '' }); };
  async function open() {
    off(); const my = ++turn; const gone = () => dead || my !== turn; onStep('open');
    if (!navigator.mediaDevices?.getUserMedia) { fail('这个浏览器现在不允许打开摄像头'); return; }
    let s;
    try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }); } catch (err) {
      if (!gone()) fail(err.name === 'NotAllowedError' ? '摄像头权限被拒绝了' : `打不开摄像头（${err.name}）`); return;
    }
    if (gone()) { s.getTracks().forEach((t) => t.stop()); return; } // 等授权的时候孩子已经退出了：立刻关掉
    stream = s; s.getTracks().forEach((t) => { t.onended = () => { if (!gone()) fail('摄像头断开了'); }; });
    video.srcObject = s; try { await video.play(); } catch { /* 部分设备 autoplay 报错但画面正常 */ }
    if (gone()) return;
    if (video.videoWidth) ar = video.videoWidth / video.videoHeight;
    box.hidden = false; onStep('load');
    let pose; try { pose = await loadPose(); } catch (err) { console.error(err); if (!gone()) fail('动作识别没加载出来', '看看网络，再试一次。'); return; }
    if (gone()) return;
    onLive(); let last = -1;
    const loop = () => {
      if (gone()) return; raf = requestAnimationFrame(loop);
      if (video.readyState < 2 || video.currentTime === last) return; last = video.currentTime;
      const lm = pose.detectForVideo(video, performance.now()).landmarks?.[0];
      const k = video.videoWidth / video.videoHeight; if (k > 0 && Math.abs(k - ar) > 0.01) { ar = k; onSize?.(); } // 手机转了个方向
      skel.width = video.videoWidth; skel.height = video.videoHeight; sctx.clearRect(0, 0, skel.width, skel.height); if (lm) drawSkeleton(sctx, lm, skel.width, skel.height);
      onPose(lm || null, false);
    };
    loop();
  }
  return {
    open, fix: open, lock() {},
    stop() { dead = true; off(); box.hidden = true; },
    state(s, t = '') { box.classList.toggle('warn', s === 'warn'); box.classList.toggle('ok', s === 'ok'); tip.textContent = t; tip.hidden = !t; },
    ar: () => ar,
    place(b) { box.classList.toggle('cam-put', !!b); for (const k of ['left', 'top', 'width', 'height']) box.style[k] = b ? `${b[k]}px` : ''; },
  };
}
