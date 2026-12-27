// 动作识别试验（2026-12-23）：一次测试的规则，纯计算，不碰微信接口（自测：node scripts/test-pose.mjs）
// 微信的 23 个点 → 网页版计数器认识的 33 点；站好 → 倒数 → 数数 → 结论
import { L, fullBody, headroom, makeCounter, steadyFor, NEED_TOP } from '../lib/pose.js';

export const MOVES = [
  { key: 'jack', name: '开合跳', tip: '手举高、脚打开，再收回来' },
  { key: 'squat', name: '深蹲', tip: '蹲下去，再站直' },
  { key: 'arms', name: '举手', tip: '脚并拢，两手举高再放下' },
  // 冒险困难、噩梦要用的（2026-12-24），真机试准了才进游戏
  { key: 'knee', name: '高抬腿', tip: '膝盖抬到肚子高再放下，左右轮着来，抬一次算一个' },
  { key: 'side', name: '侧弓步', tip: '往旁边迈一大步蹲下，再收回来，左右都行。两边各留一大步的地方' },
  { key: 'cross', name: '手碰膝', tip: '抬起膝盖，用对面的手碰它，左右轮着来，碰一次算一个' },
  { key: 'rise', name: '蹲起举手', tip: '蹲到底，站起来时两手举过头，再放下手接着蹲' },
];
const SLOW = { squat: 2200, side: 2600, rise: 3000, cross: 1500 }; // 一个动作最多算多久（推算该做完的时候用）

// 微信 VisionKit 人体 23 点（官方文档的图）里用得到的 → MediaPipe 编号
const FROM = { 5: L.ls, 6: L.rs, 7: 13, 8: 14, 9: L.lw, 10: L.rw, 11: L.lh, 12: L.rh, 13: L.lk, 14: L.rk, 15: L.la, 16: L.ra };
const ORDER = [L.ls, L.rs, L.lw, L.rw, L.lh, L.rh, L.lk, L.rk, L.la, L.ra]; // 动作数据里存的 10 个点

// 识别结果 → 12 个点，坐标统一成「占画面的 0～1」。文档没写 points 的单位、写法，几种都认
export function readAnchor(a, w, h) {
  if (!a || !a.points) return null;
  const raw = Array.from(a.points); let pts = raw;
  if (raw.length && typeof raw[0] === 'number') { pts = []; for (let i = 0; i + 1 < raw.length; i += 2) pts.push({ x: raw[i], y: raw[i + 1] }); }
  if (pts.length < 17) return null;
  const px = pts.some((p) => Math.abs(p.x) > 3 || Math.abs(p.y) > 3);
  const cf = a.confidence; const one = typeof a.score === 'number' ? a.score : 1;
  const conf = (i) => { const c = typeof cf === 'number' ? cf : cf && cf[i]; return typeof c === 'number' && !Number.isNaN(c) ? c : one; };
  const out = [];
  for (const k of Object.keys(FROM)) {
    const p = pts[k]; if (!p) continue;
    out[FROM[k]] = { x: px ? p.x / w : p.x, y: px ? p.y / h : p.y, c: conf(k) };
  }
  return { p: out, px, n: pts.length };
}

// 有些手机给的画面是横着的：看肩到髋朝哪边。0 正着，1 头在左，2 倒着，3 头在右；看不清返回 -1
export function turnOf(p, w, h, seen = 0) {
  const q = [L.ls, L.rs, L.lh, L.rh].map((i) => p[i]);
  if (q.some((x) => !x || x.c < seen || x.x < 0 || x.x > 1 || x.y < 0 || x.y > 1)) return -1;
  const dx = (q[2].x + q[3].x - q[0].x - q[1].x) * w; const dy = (q[2].y + q[3].y - q[0].y - q[1].y) * h;
  if (Math.abs(dy) > Math.abs(dx) * 1.3) return dy > 0 ? 0 : 2;
  if (Math.abs(dx) > Math.abs(dy) * 1.3) return dx > 0 ? 1 : 3;
  return -1;
}
const TURN = [(p) => [p.x, p.y], (p) => [1 - p.y, p.x], (p) => [1 - p.x, 1 - p.y], (p) => [p.y, 1 - p.x]];

// 转正，并把左右换算成网页版摄像头（4:3 横画面）的比例：膝盖角度、阈值才和网页版一样
// seen：信心多少算看得见（微信的信心数值多大文档没写，页面上能调）
export function toLm(p, w, h, turn = 0, seen = 0.3) {
  const [W, H] = turn % 2 ? [h, w] : [w, h]; const k = (W / H) * 0.75; const lm = [];
  p.forEach((q, i) => {
    if (!q) return;
    const [x, y] = TURN[turn](q);
    const inside = x > -0.03 && x < 1.03 && y > -0.03 && y < 1.03;
    lm[i] = { x: 0.5 + (x - 0.5) * k, y, visibility: inside && q.c >= seen ? 1 : 0, on: inside };
  });
  return lm;
}

const BODY = [L.ls, L.rs, L.lh, L.rh, L.lk, L.rk, L.la, L.ra];
const mid = (a) => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : 0);

// 送图和回话对账：微信的回话不带编号，没人的时候可能干脆不回话，慢的手机又会晚回话，两种要分开
//   can(now) 现在能不能送下一帧；'lost' 是等太久、当作没人；reply(now) 回话来了，true 表示这个姿势能用
export class Pace {
  constructor() { this.t = 0; this.owed = []; this.ms = []; this.k = 2; this.odd = null; this.sure = false; this.miss = 0; this.quiet = 0; }
  typ() { return mid(this.ms.slice(-9)); }
  // 等多久算没回话：最近偏慢那几次的 2 倍（刚超时过就 3.5 倍）；还不知道快慢时等 2.5 秒，第一次要装识别模型
  limit() { if (this.ms.length < 3) return 2500; const a = this.ms.slice(-15).sort((x, y) => x - y); return Math.min(2500, Math.max(this.ms.length < 10 ? 400 : 120, a[Math.floor(a.length * 0.8)] * this.k)); }
  // 停送一会儿，等排着队的旧回话都回完，账就清了（倒数时做一次；连着两次没回话以后也做）
  rest(now) { this.t = 0; this.odd = null; this.gapQ = Math.max(100, this.typ() * 1.5); this.quiet = now + this.gapQ; }
  can(now) {
    if (this.quiet) { if (now < this.quiet) return ''; this.quiet = 0; this.owed = []; }
    if (!this.t) return 'yes';
    // 上次那个快得离谱的回话后面再没动静：不是迟到，是手机真的变快了
    if (this.odd && now - this.odd.at > Math.max(80, this.typ() * 1.2)) { this.note(this.odd.d); this.owed = this.sure ? [] : [this.t]; this.sure = !this.sure; this.t = 0; return 'yes'; } // 头一回还留个心眼：可能只是回得更晚
    if (now - this.t < this.limit()) return '';
    this.owed.push(this.t); this.t = 0; this.k = 3.5; this.sure = false; this.miss++; return 'lost';
  }
  note(d) { if (d < 2500) this.ms.push(d); if (this.ms.length > 30) this.ms.shift(); this.odd = null; }
  send(now) { this.t = now; this.odd = null; this.owed = this.owed.filter((x) => now - x < 5000); }
  reply(now) {
    if (this.quiet) { this.quiet = now + this.gapQ; return true; }
    if (!this.t) return false;
    if (this.miss > 1) { this.miss = 0; this.rest(now); return true; }
    this.miss = 0;
    const d = now - this.t;
    // 欠着一个没回的，新的又回得快得离谱：多半是上一个迟到了。再等一小会儿，看后面还有没有
    if (this.owed.length && !this.odd && d < this.typ() * 0.5) { this.odd = { at: now, d, x: now - this.owed[0] }; return true; }
    if (this.odd) { this.owed.shift(); this.note(this.odd.x); }
    this.t = 0; this.note(d); this.k = Math.max(2, this.k * 0.8);
    return true;
  }
}

// 一次测试：find 找人（全身出现 1 秒）→ ready 倒数 3 秒 → go 数 → done
export class Run {
  // lead：站好以后先留多久说「准备做什么」再倒数；coach：语音教练（camcoach.js）
  constructor(mode, target = 10, { lead = 0, coach = null } = {}) {
    Object.assign(this, { mode, target, phase: 'find', count: 0, hint: '往后退，全身都要进画面', cd: 0, seen: 0, lost: 0, log: [], reps: [], trace: [], lead, coach, blur: { all: 0, none: 0, at: {} }, t0: 0, tick0: 0, last: 0, gap: [] });
    this.hands = !!NEED_TOP[mode];
    this.counter = makeCounter(mode, { steady: () => steadyFor(mode, this.fps()) }); // 手机认得慢、动作又快时，等两帧会漏
  }

  // 最近几帧的识别速度
  fps() { const g = this.gap; return g.length < 4 ? 15 : (1000 * g.length) / g.reduce((a, b) => a + b, 0); }

  // 每识别完一帧喂一次（没人传 null）。返回发生的事：'cd3' 'cd2' 'cd1' 'go' 'rep' 'lost' 'done' 或 ''
  // lost：等不到回话才当作没人的（算看不见，不算进手机快慢）
  feed(lm, now, lost = false) {
    const body = fullBody(lm);
    if (this.last) { this.gap.push(now - this.last); if (this.gap.length > 12) this.gap.shift(); }
    this.last = now;
    if (this.phase === 'find') {
      const fit = body && (!this.hands || headroom(lm));
      if (!fit) {
        this.lost ||= now; if (!this.seen || now - this.lost > 500) { this.seen = 0; this.hint = body ? '再退后一点，手举起来也要在画面里' : lm ? '再退后一点，脚也要看得见' : '往后退，全身都要进画面'; } // 偶尔丢一帧不重来
        return '';
      }
      this.lost = 0; this.seen ||= now; this.hint = '看到你了，站好别动';
      if (now - this.seen < 1000) return '';
      this.phase = 'ready'; this.tick0 = now + this.lead; this.cd = this.lead ? 4 : 3; this.hint = '准备';
      return this.lead ? 'intro' : 'cd3';
    }
    if (this.phase === 'ready' || this.phase === 'done') { if (this.phase === 'ready') this.counter(lm); return this.tick(now); } // 倒数时站直，顺便记下深蹲的身高
    const r = this.counter(lm); const t = now - this.t0;
    if (!lost) { const b = this.blur; b.all++; if (!lm) b.none++; else for (const i of BODY) if (!lm[i]?.visibility) b.at[i] = (b.at[i] || 0) + 1; }
    if (this.coach) this.coach.feed(r, now);
    this.log.push([t, r.ok ? 1 : 0, body && !r.ok ? 1 : 0, lost]); // 时间、数得了吗、是不是只差手、是不是没等到回话
    if (this.trace.length < 2700) this.trace.push([t, ORDER.reduce((a, i, k) => a + (lm && lm[i] && lm[i].visibility ? 2 ** k : 0), 0), ...ORDER.flatMap((i) => (lm && lm[i] && lm[i].on !== false ? [lm[i].x, lm[i].y] : [-1, -1]))]);
    let ev = '';
    if (r.ok) {
      this.lost = 0; this.hint = r.hint;
      if (r.rep) { this.count++; this.reps.push(t); ev = 'rep'; }
    } else {
      this.lost ||= now;
      if (now - this.lost > 700) { if (this.hint !== r.hint) ev = 'lost'; this.hint = r.hint; }
    }
    return ev || this.tick(now);
  }

  // 没有新画面也要走的时间（倒数、超时）
  tick(now) {
    if (this.phase === 'ready') {
      if (now < this.tick0) return '';
      const cd = 3 - Math.floor((now - this.tick0) / 1000);
      if (cd <= 0) { this.phase = 'go'; this.t0 = now; this.cd = 0; this.lost = 0; this.hint = '开始！'; return 'go'; }
      if (cd !== this.cd) { this.cd = cd; return `cd${cd}`; }
    } else if (this.phase === 'go') {
      const t = now - this.t0; const since = t - (this.reps[this.reps.length - 1] || 0);
      // 数够了再等 2.5 秒：看会不会多数；停下 6 秒没新的就算做完；最长 90 秒
      if ((this.count >= this.target && since > 2500) || since > (this.count ? 6000 : 12000) || t > 90000) { this.phase = 'done'; this.end = now; return 'done'; }
    }
    return '';
  }

  // 哪里看不清：给调规则的人看（12-24 深蹲一蹲下去就看不清腿，光看「看得见」猜不出原因）
  why() {
    const { all, none, at } = this.blur; if (!all) return ''; const pc = (v) => Math.round((v * 100) / all); const list = [];
    if (pc(none) >= 5) list.push(`认不到人 ${pc(none)}%`);
    for (const [name, a, b] of [['肩', L.ls, L.rs], ['胯', L.lh, L.rh], ['膝盖', L.lk, L.rk], ['脚', L.la, L.ra]]) { const v = pc(Math.max(at[a] || 0, at[b] || 0)); if (v >= 5) list.push(`${name} ${v}%`); }
    return list.length ? `看不清：${list.join('，')}` : '全程都看得清';
  }

  // real：实际做了几个（家长可以改）
  // 做完走过来看手机的那几秒不算进「看得见」：按第一个的时间 + 每个多久，推出该做完的时候；中途真走开的还是算
  result(real = this.target) {
    const R = this.reps; const each = R.slice(1).map((x, i) => x - R[i]).sort((x, y) => x - y);
    const pace = Math.min(each[each.length >> 2] || Infinity, SLOW[this.mode] || 1100); // 漏数时间隔会变长，封个顶
    const end = R.length > 1 ? Math.max(R[R.length - 1], R[0] + (real - 1) * pace) + 800 : Infinity;
    const log = this.log.filter((x) => x[0] <= end); const gaps = []; let ok = 0; let hand = 0; let all = 0;
    log.forEach((x, i) => { const g = x[0] - (i ? log[i - 1][0] : 0); if (i && !x[3]) gaps.push(g); all += g; if (x[1]) ok += g; if (x[2]) hand += g; }); // 按时间算，不按帧数算：等不到回话的空档也算
    const pc = (v) => (all ? Math.round((v * 100) / all) : 0); const g = mid(gaps);
    return { mode: this.mode, real, count: this.count, fps: g ? Math.round(10000 / g) / 10 : 0, seen: pc(ok), hand: pc(hand) };
  }
}

// 结论：先看手机够不够快，再看差几个；差得多时说清是哪儿的问题
export function verdict(r) {
  const miss = Math.abs(r.count - r.real);
  if (!r.real && r.count) return { ok: 0, text: '没做也数了' };
  if (r.fps && r.fps < 6) return { ok: 0, text: '手机认得太慢' };
  if (miss <= (r.real < 4 ? 0 : Math.max(1, Math.round(r.real * 0.1)))) return { ok: 2, text: miss ? '基本准' : '全对' };
  if (r.hand > 10) return { ok: 0, text: '手出了画面' };
  if (r.seen < 70) return { ok: 0, text: '经常看不见人' };
  return miss <= Math.floor(r.real * 0.25) ? { ok: 1, text: '差一点，要调' } : { ok: 0, text: '不准' };
}

// 动作数据 ↔ 短文字：每个数 2 位 36 进制：隔了多久、哪几个点看得清（二进制）、10 个点的位置。只有点的位置，没有画面；拿来在电脑上重放、调规则
const two = (v) => Math.max(0, Math.min(1295, v)).toString(36).padStart(2, '0');
export function packTrace(trace) {
  return trace.map((f, i) => two(Math.round((f[0] - (i ? trace[i - 1][0] : 0)) / 2)) + two(f[1]) + f.slice(2).map((v) => (v < -0.5 ? 'zz' : two(Math.round((v + 0.15) * 990)))).join('')).join('.');
}
export function unpackTrace(s) {
  let t = 0;
  return s.trim().split('.').map((row) => {
    const n = row.match(/../g).map((x) => (x === 'zz' ? null : parseInt(x, 36)));
    t += n[0] * 2; const lm = []; const old = n.length < 22; const mask = old ? 1023 : n[1]; const at = old ? 1 : 2; // 12-24 以前录的没有「看得清」那一格
    ORDER.forEach((id, i) => { const x = n[at + i * 2]; const y = n[at + 1 + i * 2]; if (x != null && y != null) lm[id] = { x: x / 990 - 0.15, y: y / 990 - 0.15, visibility: Math.floor(mask / 2 ** i) % 2, on: true }; });
    return { t, lm };
  });
}
