// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 动作识别的计数规则（2026-12-23 从 exercise.js 抽出来）：纯计算，不碰摄像头、不碰界面
// 网页版（MediaPipe，exercise.js / adv-run.js）和小程序试验页（微信自带的人体识别，miniprogram/learn/motion/）共用这一份
// 自测：node scripts/test-pose.mjs

// 点的编号统一用 MediaPipe 的 33 点；x、y 是 0～1 的小数，y 向下
export const L = { ls: 11, rs: 12, lw: 15, rw: 16, lh: 23, rh: 24, lk: 25, rk: 26, la: 27, ra: 28 };
export const vis = (p) => !!p && (p.visibility ?? 1) > 0.5;

// 位置在画面里，但可能看不清（on 是小程序给的；网页版直接看坐标）
const at = (p) => !!p && (p.on ?? (p.x > -0.03 && p.x < 1.03 && p.y > -0.03 && p.y < 1.03));

// 全身都在画面里：肩、髋、膝、踝都要看得见（坐着挥手、躺着弯腿都不算）
export function fullBody(lm) {
  return !!lm && [L.ls, L.rs, L.lh, L.rh, L.lk, L.rk, L.la, L.ra].every((i) => vis(lm[i]));
}

// 举手的动作还要给手留地方：肩膀往上一条胳膊长（约等于肩到髋的 1.1 倍）不能出画面
export const headroom = (lm) => { const s = (lm[L.ls].y + lm[L.rs].y) / 2; return s - ((lm[L.lh].y + lm[L.rh].y) / 2 - s) * 1.1 >= 0; };

// 快动作在屏幕上只有几帧，等两帧才算会漏：每秒认得少于这么多帧时，一帧就算
const QUICK = { knee: 18, cross: 14 };
export const steadyFor = (mode, fps) => (fps < (QUICK[mode] || 11) ? 1 : 2);
// 哪些动作手会举过头（要给手留地方）、哪些动作要看得见手
export const NEED_TOP = { jack: 1, arms: 1, rise: 1 };
const WIDE = 4 / 3; // 点的 x 按画面宽算、y 按画面高算（4:3），量斜着的距离要先换成一样长

// lenient：新手档判定放宽一点，宁可多算，不要少算
// steady：连续几帧一致才算换了姿势（过滤抖动）；识别慢的手机一秒没几帧，可以传函数随时调
export function makeCounter(mode, { lenient = false, steady = 2 } = {}) {
  let phase = 'up'; // 开合跳：up=收拢；深蹲：up=站立
  let stable = 0;
  let pendingPhase = null;
  let torso = 0; // 新动作用：站直时肩到髋多长，当尺子量别的距离，远近高矮都一样
  const touch = { l: false, r: false }; // 手碰膝：这次抬腿碰到了没有，左右各记各的
  const need = typeof steady === 'function' ? steady : () => steady;
  const settle = (next) => {
    if (next === pendingPhase) stable++; else { pendingPhase = next; stable = 1; }
    const jump = phase !== 'up' && next !== 'up'; // 从一条腿直接跳到另一条：多半是左右认反了一帧，至少看两帧
    if (stable >= Math.max(need(), jump ? 2 : 1) && next !== phase) {
      const prev = phase;
      phase = next;
      return prev;
    }
    return null;
  };

  // 深蹲、蹲起举手（12-24 按真机结果重写）：看胯和肩膀一起降了多少，不看膝盖角度（正面、并着腿蹲，看不出膝盖弯）
  // 蹲下去时腿挡在前面，手机常常看不清腿、甚至认不到人：脚没动就用站着时的位置，正往下蹲时不见了就当他蹲到了
  let ref = null; let drop = 0; let gone = 0;
  const deep = lenient ? 0.18 : 0.24; const tall = lenient ? 0.13 : 0.12; // 降了腿长的多少算蹲到、回到多少算站直
  const mid = (lm, a, b) => (lm[a].y + lm[b].y) / 2;
  const squat = (lm) => {
    const body = fullBody(lm); const out = (more = {}) => ({ ok: true, rep: false, down: phase === 'down', part: Math.max(0, Math.min(1, drop / deep)), hint: phase === 'down' ? (mode === 'rise' ? '站起来，两手举高！' : '站起来！') : drop > deep * 0.45 ? '再蹲低一点！' : '往下蹲～', ...more });
    const lose = { ok: false, rep: false, hint: '看不见你啦！退后一点' };
    if (!body && !ref) return lose;
    if (!lm || !vis(lm[L.ls]) || !vis(lm[L.rs])) {
      if (++gone > 60 || (phase === 'up' && drop < deep * 0.5)) { if (gone > 60) { phase = 'up'; drop = 0; } return lose; }
      if (phase === 'up') settle('down'); return out();
    }
    gone = 0;
    const feet = vis(lm[L.la]) && vis(lm[L.ra]); const hips = at(lm[L.lh]) && at(lm[L.rh]); const sy = mid(lm, L.ls, L.rs); const hy = hips ? mid(lm, L.lh, L.rh) : 0; const ay = feet ? Math.max(lm[L.la].y, lm[L.ra].y) : ref.ay;
    if (!ref) ref = { ay, hy, sy, q: 0 };
    // 站着时一直量身高：腿和身子的比例没变才算站着（走远走近比例不变，蹲下去会变）
    const q = hips ? (ay - hy) / Math.max(0.01, hy - sy) : 0;
    if (body && phase === 'up' && q > ref.q * 0.9) { const k = ay - hy > ref.ay - ref.hy ? 0.3 : 0.05; ref.ay += (ay - ref.ay) * k; ref.hy += (hy - ref.hy) * k; ref.sy += (sy - ref.sy) * k; if (q > ref.q) ref.q = ref.q ? ref.q + (q - ref.q) * 0.1 : q; }
    const leg = Math.max(0.02, ref.ay - ref.hy); const dropS = (sy - ref.sy - (ay - ref.ay)) / leg; drop = hips ? (leg - (ay - hy)) / leg : dropS;
    if (phase === 'up' && drop < 0.1 && !(at(lm[L.la]) && at(lm[L.ra]))) return lose; // 站着却没有脚：太近了
    const ax = lm[L.la]; const bx = lm[L.ra]; const gap = feet ? Math.abs(ax.x - bx.x) : 0;
    const lunge = hips && (gap * WIDE) / Math.max(0.02, ref.hy - ref.sy) > 1.2 && Math.abs((lm[L.lh].x + lm[L.rh].x - ax.x - bx.x) / 2) > gap * 0.14; // 身子歪到一边的是侧弓步
    let next = phase; let hands = true;
    if (!lunge && drop > deep && dropS > deep * 0.6) next = 'down';
    else if (drop < tall) {
      if (mode === 'rise') { const top = sy - Math.max(0.02, ref.hy - ref.sy) * (lenient ? 0.15 : 0.3); hands = vis(lm[L.lw]) && vis(lm[L.rw]) && lm[L.lw].y < top && lm[L.rw].y < top; } // 蹲起举手：站直 + 两只手举过头（肩膀往上三成，差不多是耳朵）才算
      if (hands) next = 'up';
    }
    const prev = settle(next);
    return out({ rep: prev === 'down' && phase === 'up', hands });
  };

  return (lm) => {
    if (mode === 'squat' || mode === 'rise') return squat(lm);
    if (!fullBody(lm)) return { ok: false, rep: false, hint: '看不见你啦！退后一点' };
    if (mode === 'jack') {
      if (!vis(lm[L.lw]) || !vis(lm[L.rw])) return { ok: false, rep: false, hint: '两只手都要在画面里' };
      const shoulderY = (lm[L.ls].y + lm[L.rs].y) / 2;
      const upLine = lenient ? shoulderY + 0.03 : shoulderY - 0.02;
      const armsUp = lm[L.lw].y < upLine && lm[L.rw].y < upLine;
      const armsDown = lm[L.lw].y > shoulderY + 0.08 && lm[L.rw].y > shoulderY + 0.08;
      const hipW = Math.abs(lm[L.lh].x - lm[L.rh].x) || 0.01;
      const ankleW = Math.abs(lm[L.la].x - lm[L.ra].x);
      const legsOpen = ankleW > hipW * (lenient ? 1.3 : 1.5);
      const legsClosed = ankleW < hipW * 1.25;
      let next = phase;
      if (armsUp && legsOpen) next = 'open';
      else if (armsDown && (lenient || legsClosed)) next = 'up';
      const prev = settle(next);
      // 打开 → 收回 记 1 次
      return { ok: true, rep: prev === 'open' && phase === 'up', down: phase === 'open', part: (armsUp ? 0.5 : 0) + (legsOpen ? 0.5 : 0), hint: phase === 'open' ? '收回来！' : '跳！手举高、脚打开！' };
    }
    if (mode === 'arms') {
      // 举手挥臂：双脚并拢站好，两只手一起举过头再放下（脚分开就算开合跳，不算这个）
      if (!vis(lm[L.lw]) || !vis(lm[L.rw])) return { ok: false, rep: false, hint: '两只手都要在画面里' };
      const shoulderY = (lm[L.ls].y + lm[L.rs].y) / 2;
      const upLine = lenient ? shoulderY + 0.02 : shoulderY - 0.04;
      const armsUp = lm[L.lw].y < upLine && lm[L.rw].y < upLine;
      const armsDown = lm[L.lw].y > shoulderY + 0.08 && lm[L.rw].y > shoulderY + 0.08;
      const hipW = Math.abs(lm[L.lh].x - lm[L.rh].x) || 0.01;
      const legsClosed = Math.abs(lm[L.la].x - lm[L.ra].x) < hipW * 1.35;
      let next = phase;
      if (armsUp && legsClosed) next = 'raised';
      else if (armsDown) next = 'up';
      const prev = settle(next);
      return { ok: true, rep: prev === 'raised' && phase === 'up', down: phase === 'raised', part: lm[L.lw].y < shoulderY + 0.03 || lm[L.rw].y < shoulderY + 0.03 ? 0.6 : 0, hint: phase === 'raised' ? '放下来！' : '两手举高！' };
    }
    if (mode === 'knee' || mode === 'cross' || mode === 'side') { const t = (lm[L.lh].y + lm[L.rh].y - lm[L.ls].y - lm[L.rs].y) / 2; torso = !torso ? t : t > torso ? torso + (t - torso) * 0.3 : torso * 0.998; if (torso < 0.03) return { ok: true, rep: false, down: false, hint: '站直，正对着手机' }; }
    if (mode === 'knee' || mode === 'cross') {
      // 高抬腿：一边膝盖比另一边高出一截，再放下，左右各算一个；手碰膝：抬着的时候，对面的手碰到过它
      const up = (lm[L.rk].y - lm[L.lk].y) / torso; // 正的是左腿抬着，负的是右腿
      const line = lenient ? 0.36 : 0.45; let next = phase;
      if (up > line) next = 'l'; else if (up < -line) next = 'r'; else if (Math.abs(up) < 0.2) next = 'up';
      const near = (w, k) => vis(lm[w]) && Math.hypot((lm[w].x - lm[k].x) * WIDE, lm[w].y - lm[k].y) / torso < (lenient ? 0.66 : 0.52); // 碰膝盖的是手掌，看得见的是手腕，差着一只手长
      if (up > 0.25 && near(L.rw, L.lk)) touch.l = true; else if (up < -0.25 && near(L.lw, L.rk)) touch.r = true;
      const prev = settle(next); const done = prev === 'l' || prev === 'r'; // 放下，或者直接换了另一条腿
      const rep = done && (mode === 'knee' || touch[prev]); const lone = done && !rep; if (done) touch[prev] = false;
      const high = phase !== 'up'; if (!high && Math.abs(up) < 0.1) touch.l = touch.r = false; // 腿没抬起来，碰一下不算
      return { ok: true, rep, down: high && (mode === 'knee' || touch[phase]), part: Math.min(1, Math.abs(up) / line), hint: mode === 'knee' ? (high ? '换另一条腿！' : '膝盖抬高！') : lone || (high && !touch[phase]) ? '用对面的手碰膝盖' : high ? '碰到了，换一边！' : '抬膝盖，对面的手碰它' };
    }
    if (mode === 'side') {
      // 侧弓步：两脚拉得很开，身子移到一边，那边的腿弯着、另一边直着；两条腿又一样长了算收回来（不用并脚）
      const len = (h, a) => Math.hypot((lm[h].x - lm[a].x) * WIDE, lm[h].y - lm[a].y); const l = len(L.lh, L.la); const r = len(L.rh, L.ra);
      const ax = lm[L.la].x; const bx = lm[L.ra].x; const wide = (Math.abs(ax - bx) * WIDE) / torso; const k = Math.min(l, r) / (Math.max(l, r) || 1);
      const off = ((lm[L.lh].x + lm[L.rh].x - ax - bx) / 2 / ((ax - bx) || 0.01)) * (l < r ? 1 : -1); // 身子往弯着的那条腿挪了多少（占两脚距离）
      let next = phase;
      if (wide > (lenient ? 1 : 1.2) && off > (lenient ? 0.1 : 0.14) && k < (lenient ? 0.88 : 0.83)) next = l < r ? 'l' : 'r'; else if (k > 0.92) next = 'up';
      const prev = settle(next);
      return { ok: true, rep: prev === 'l' || prev === 'r', down: phase !== 'up', part: phase === 'up' && (wide > 0.8 || k < 0.9) ? 0.6 : 0, hint: phase !== 'up' ? '收回来！' : wide > 1.2 ? '往一边蹲下去！' : '往旁边迈一大步！' };
    }
    return { ok: false, rep: false, hint: '' };
  };
}

// 要看见手才数得准的动作
export const HANDS = new Set(['jack', 'arms', 'cross', 'rise']);
export function makeMultiCounter(moves, opts = {}) {
  const needHands = moves.some((m) => HANDS.has(m));
  const counters = Object.fromEntries(moves.map((m) => [m, makeCounter(m, opts)]));
  let lastRep = 0;
  return (lm) => {
    const now = Date.now(); const got = moves.map((m) => counters[m](lm));
    if (!fullBody(lm) && !got.some((r) => r.ok)) return { ok: false, reps: [], hint: '看不见你啦！退后一点' }; // 正蹲着看不清腿的，深蹲那边会说「还在」
    const reps = []; const hands = !lm || (vis(lm[L.lw]) && vis(lm[L.rw])); // 手出了画面：深蹲照样数，另外提醒
    got.forEach((r, i) => { if (r.rep && now - lastRep > 600) { reps.push(moves[i]); lastRep = now; } });
    return { ok: true, reps, hint: '', hands: hands || !needHands, by: Object.fromEntries(moves.map((m, i) => [m, got[i]])) };
  };
}

const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
export function drawSkeleton(ctx, lm, w, h) {
  ctx.lineWidth = 5; ctx.strokeStyle = '#7ed957'; ctx.lineCap = 'round';
  for (const [a, b] of BONES) {
    if (!vis(lm[a]) || !vis(lm[b])) continue;
    ctx.beginPath(); ctx.moveTo(lm[a].x * w, lm[a].y * h); ctx.lineTo(lm[b].x * w, lm[b].y * h); ctx.stroke();
  }
  ctx.fillStyle = '#ffd23f';
  for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
    if (!vis(lm[i])) continue;
    ctx.beginPath(); ctx.arc(lm[i].x * w, lm[i].y * h, 6, 0, Math.PI * 2); ctx.fill();
  }
}
