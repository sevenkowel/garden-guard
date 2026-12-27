// ⚠️ 自动生成：从 public/js/dig 复制过来，不要在这里改
// 手指：左边按下去就是摇杆，右边拖一拖转着看；两个手指捏一捏拉远拉近；「自己盖」那块地里点一下（没拖动）放一块。网页、小程序、示意页都用这一份
import { S, inPlot } from './play.js'; import { cam, tapAt, turn, zoomTo } from './view.js';
const R = 44, TAP = 10; let joy = null, eye = null, two = null; // two：两个手指捏着的时候 [[号, x, y], [号, x, y], 刚捏时的距离, 那时的远近]
const gap = () => Math.max(20, Math.hypot(two[0][1] - two[1][1], two[0][2] - two[1][2])); const pinch = (a, id, x, y) => { two = [[a.id, a.x, a.y], [id, x, y]]; two[2] = gap(); two[3] = S.cz || 1; cam.hold = false; if (a !== joy) { eye = null; return; } joy = null; knob.x = knob.y = 0; if (S.in) S.in.x = S.in.y = 0; };
// 左下角是摇杆的地方，按那儿总是要走路，不算捏；左边那个手指按在上半边、还没推，第二个手指在右边下来才算捏
export const knob = { x: 0, y: 0 };
export function down(id, x, y, w, h) { if (two) return; if (eye && id !== eye.id && (joy || !(x / w < 0.45 && y / h > 0.4))) { pinch(eye, id, x, y); return; } if (joy && joy.up && id !== joy.id && Math.hypot(knob.x, knob.y) < 0.3 && x / w >= 0.3) { pinch(joy, id, x, y); return; } const a = x / w, b = y / h, plot = cam.h > 0.5 && inPlot(); if (!joy && (plot ? a < 0.24 && b > 0.5 : a < 0.45)) joy = { id, x, y, up: b < 0.5 }; else if (!eye) eye = { id, x, y, x0: x, y0: y, w, h, plot, far: 0 }; }
export function move(id, x, y) {
  if (two) { const f = two[0][0] === id ? two[0] : two[1][0] === id ? two[1] : null; if (f) { f[1] = x; f[2] = y; zoomTo(two[3] * two[2] / gap()); } return; }
  if (joy && joy.id === id) { let a = (x - joy.x) / R, b = (y - joy.y) / R; const n = Math.hypot(a, b); if (n > 1) { a /= n; b /= n; joy.x = x - a * R; joy.y = y - b * R; } knob.x = a; knob.y = b; S.in.x = a; S.in.y = -b; return; }
  if (eye && eye.id === id) { const dx = x - eye.x, dy = y - eye.y; eye.x = x; eye.y = y; eye.far = Math.max(eye.far, Math.hypot(x - eye.x0, y - eye.y0)); if (eye.far < TAP) return; cam.hold = true; const q = 7 / (eye.w + eye.h); turn(dx * q, dy * q * 1.1); }
}
// now：现在还按着的手指。有的手机来电话、弹通知时不说「抬起来了」，不清掉就会一直往前走、摇杆也推不动了
export function only(now) { if (two && !(now.includes(two[0][0]) && now.includes(two[1][0]))) two = null; if (joy && !now.includes(joy.id)) lift(joy.id); if (eye && !now.includes(eye.id)) lift(eye.id); }
export function lift(id) {
  if (two && (id === undefined || two[0][0] === id || two[1][0] === id)) two = null; // 抬起一个就算捏完，剩下那个手指不再管，免得画面猛地一转
  if (joy && (id === undefined || joy.id === id)) { joy = null; knob.x = knob.y = 0; if (S.in) S.in.x = S.in.y = 0; }
  if (eye && (id === undefined || eye.id === id)) { const e = eye; eye = null; cam.hold = false; if (id !== undefined && e.plot && e.far < TAP && inPlot()) tapAt(e.x / e.w * 2 - 1, 1 - e.y / e.h * 2); }
}
