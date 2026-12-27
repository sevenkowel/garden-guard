// 动作识别试验页（2026-12-23）：看这台手机用微信自带的人体识别，数动作准不准、快不快。准了再接进冒险
// 入口：开发版的「设置 → 动作识别试验」（platform.js 的 openMotionLab），体验版里没有
// 打开摄像头、认人在 engine.js（游戏里也用它），数数在 bench.js。画面只在手机上算，不上传、不保存
import { MOVES, Run, verdict, packTrace } from './bench.js';
import { core, initCam, CAM0, sysOff } from './engine.js';
import { fullBody, drawSkeleton } from '../lib/pose.js';
import { camSay, camWarm, sayMs } from '../lib/camsay.js';
import { makeCoach, coachKeys, introOf } from '../lib/camcoach.js';

const SIZES = ['small', 'medium', 'large']; const SIZE_NAME = { small: '小（最快）', medium: '中', large: '大（最清楚）' };
const SEENS = [0.3, 0.5, 0.15]; const SEEN_NAME = { 0.3: '一般', 0.5: '严一点', 0.15: '松一点' };
const SHORT = { small: '小', medium: '中', large: '大', 0.3: '一般', 0.5: '严', 0.15: '松' };
// 屏幕上的提示 → 说哪一句（人站在 2 米外看不清字）
const SAY = { '往后退，全身都要进画面': 'back', '再退后一点，脚也要看得见': 'feet', '再退后一点，手举起来也要在画面里': 'reach', '看到你了，站好别动': 'seen', '看不见你啦！退后一点': 'lost', '两只手都要在画面里': 'hands' };
Page({
  ...core,
  data: { ...CAM0, frame: '', running: false, phase: '', cd: 0, count: 0, moves: MOVES, mode: 'jack', tip: MOVES[0].tip, size: 'small', sizeName: SIZE_NAME.small, seenName: SEEN_NAME[0.3], rows: [], last: null, info: '', logs: '', data: '', open: false, boxW: 300, boxH: 400 },

  onLoad() {
    const w = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    Object.assign(initCam(this), { win: w, log: [], conf: null, runs: [], sel: -1 });
    this.fit(3, 4);
  },
  onReady() {
    wx.createSelectorQuery().select('#skel').fields({ node: true }).exec((r) => { if (r && r[0] && r[0].node) { this.cv = r[0].node; this.ctx = this.cv.getContext('2d'); } });
  },
  onShow() {
    this.wake(); this.back();
    if (this.data.needSet === 'sys' && !sysOff()) this.setData({ needSet: '' }); // 从手机设置回来，已经打开了
  },
  onHide() { this.sleep(); if (this.run) this.cancel(); },
  onUnload() {
    this.shut();
    try { this.ac && this.ac.close(); } catch (e) { /* 已经关了 */ }
  },
  // engine.js 的钩子
  locked() { return !!this.run && this.run.phase !== 'find'; },
  drop() { this.run = null; return { running: false, phase: '', warn: false, last: this.data.rows[this.sel] || null }; },
  sound() { this.beep(0); },
  ready() { return { hint: '选一个动作，点「开始」' }; },
  size(w, h) { this.fit(w, h); this.setData({ frame: `${w}×${h}` }); },
  pose(lm, now, lost) { if (this.run) this.step(this.run.feed(lm, now, lost)); },
  note(s) { this.log.push(s); if (this.log.length > 12) this.log.shift(); this.setData({ logs: this.log.join('\n') }); },

  step(ev) {
    const r = this.run; if (!r) return;
    if (ev === 'cd3') this.pace.rest(Date.now());
    if (ev === 'intro') camSay(introOf(r.mode), { now: true, gap: 0 }); else if (ev[0] === 'c') camSay(`n${ev[2]}`, { now: true, gap: 0 }); else if (ev === 'go') camSay('go', { now: true, gap: 0 }); else if (ev === 'done') camSay('over', { now: true, gap: 0 }); else if (SAY[r.hint] && (r.phase === 'find' || (r.lost && r.count < r.target))) camSay(SAY[r.hint], { gap: 5000 });
    if (ev[0] === 'c') this.beep(520); else if (ev === 'go') this.beep(1040, 0.35); else if (ev === 'rep') this.beep(880); else if (ev === 'lost') this.beep(220, 0.3);
    if (ev === 'done') { this.finish(); return; }
    const d = { phase: r.phase, cd: r.cd > 3 ? '' : r.cd, count: r.count, hint: r.hint, warn: !!r.lost && /退后|两只手/.test(r.hint) }; const p = {};
    for (const k in d) if (d[k] !== this.data[k]) p[k] = d[k];
    if (Object.keys(p).length) this.setData(p);
  },

  everySec() {
    const now = Date.now(); const s = (now - this.sec.at) / 1000 || 1; const camF = Math.round(this.sec.cam / s); const det = Math.round((this.sec.det * 10) / s) / 10; this.sec = { cam: 0, det: 0, at: now };
    this.watch(now);
    if (this.run) { this.step(this.run.tick(now)); return; }
    const avg = this.pace.typ() || '-';
    let dev = {}; try { dev = wx.getDeviceInfo ? wx.getDeviceInfo() : wx.getSystemInfoSync(); } catch (e) { /* 拿不到 */ }
    const info = [`${dev.brand || ''} ${dev.model || ''}，${dev.system || ''}，基础库 ${this.sdk}`, `画面 ${this.fw || '?'}×${this.fh || '?'}，${this.turn > 0 ? `转了 ${this.turn * 90} 度` : '没转'}，摄像头每秒 ${camF} 帧，识别每秒 ${det} 次，一次 ${avg} 毫秒`, this.np ? `${this.np} 个点，坐标${this.px ? '是像素' : '是 0～1'}，信心 ${this.conf.map((x) => x.toFixed(2)).join('～')}` : '还没认到人'].join('\n');
    if (info !== this.data.info) this.setData({ info });
  },

  // ---------- 一次测试 ----------
  pick(e) { const mode = e.currentTarget.dataset.k; this.setData({ mode, tip: MOVES.find((m) => m.key === mode).tip }); },
  go() {
    if (!this.data.vkOk || !this.data.live || this.run) return;
    this.turn = -1; this.votes = []; // 刚才可能还拿在手里，重新看朝向
    this.awake(); this.beep(660); const mode = this.data.mode; camWarm(coachKeys(mode, 10)); // 先把声音下好
    this.run = new Run(mode, 10, { lead: sayMs(introOf(mode)) + 150, coach: makeCoach(mode, camSay, { target: 10 }) });
    this.setData({ running: true, last: null, phase: 'find', count: 0, hint: this.run.hint, warn: false });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },
  cancel() { this.run = null; this.setData({ running: false, phase: '', warn: false, hint: '选一个动作，点「开始」', last: this.data.rows[this.sel] || null }); },
  finish() {
    const run = this.run; this.run = null; this.pace.rest(Date.now()); this.beep(1320, 0.5);
    this.runs.push({ id: this.runs.length + 1, run, real: 10, size: this.data.size, fw: this.fw, fh: this.fh, sn: this.seen, turn: Math.max(0, this.turn) }); this.sel = this.runs.length - 1;
    this.setData({ running: false, phase: '', warn: false, hint: `数到 ${run.count} 个` }); this.table();
  },
  choose(e) { if (this.run) return; this.sel = Number(e.currentTarget.dataset.i); this.table(); },
  real(e) { const r = this.runs[this.sel]; if (!r) return; r.real = Math.max(0, Math.min(99, r.real + Number(e.currentTarget.dataset.d))); this.table(); },
  table() {
    const rows = this.runs.map(({ id, run, real, size, sn }) => { const x = run.result(real); return { id, name: MOVES.find((m) => m.key === run.mode).name, ...x, ...verdict(x), why: run.why(), set: `${SHORT[size]}/${SHORT[sn]}` }; });
    this.setData({ rows, sel: this.sel, last: rows[this.sel], data: this.data.open ? this.export() : '' });
  },
  // 动作 实际 画面大小/宽x高/多清楚/转向 数据（test-pose.mjs --replay 认这个格式）
  export() { const r = this.runs[this.sel]; return r ? `${r.run.mode} ${r.real} ${r.size}/${r.fw}x${r.fh}/${r.sn}/${r.turn} ${packTrace(r.run.trace)}` : ''; },

  toggle() { const open = !this.data.open; this.setData({ open, data: open ? this.export() : '' }); },
  // 画面大小只在摄像头刚装上时生效，要拆掉重装；微信要等上一个拆完才让装新的
  setSize() {
    if (this.run) return; const size = SIZES[(SIZES.indexOf(this.data.size) + 1) % 3]; this.setData({ size, sizeName: SIZE_NAME[size] });
    if (!this.data.cam) return;
    this.setData({ frame: '' }); this.remount(500);
  },
  setSeen() { if (this.run) return; this.seen = SEENS[(SEENS.indexOf(this.seen) + 1) % 3]; this.setData({ seenName: SEEN_NAME[this.seen] }); },

  // ---------- 画面和声音 ----------
  // 框的宽高比跟着画面走，骨架才对得上人；高度给下面的按钮留地方
  fit(w, h) { const maxW = this.win.windowWidth - 24; const maxH = Math.max(320, this.win.windowHeight - 250); const [a, b] = w > h ? [h, w] : [w, h]; const k = Math.min(maxW / a, maxH / b); this.setData({ boxW: Math.round(a * k), boxH: Math.round(b * k) }); },
  draw(a, lm) {
    const { ctx, cv } = this; if (!ctx) return;
    const W = 360; const H = Math.round((W * this.data.boxH) / this.data.boxW);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.clearRect(0, 0, W, H);
    if (!a || !lm) return;
    // 前置摄像头显示出来是左右反的，骨架也反过来画；lm 的左右按网页版比例缩过，这里还原
    drawSkeleton(ctx, lm.map((q) => ({ ...q, x: 0.5 - (q.x - 0.5) / this.k })), W, H);
    if (!this.run && this.data.vkOk) { const hint = fullBody(lm) ? '看到你的全身了' : '再退后一点，全身都要进画面'; if (hint !== this.data.hint && !this.data.running && !this.data.last) this.setData({ hint }); }
  },
  // 来过电话、切过后台，声音会停在暂停状态，要叫醒
  wake() { try { const a = this.ac; if (a && a.state && a.state !== 'running' && a.state !== 'closed' && a.resume) { const p = a.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* 没声音也能测 */ } },
  beep(f, len = 0.14) {
    try {
      if (!this.ac || this.ac.state === 'closed') this.ac = wx.createWebAudioContext();
      this.wake(); if (!f) return;
      const o = this.ac.createOscillator(); const g = this.ac.createGain(); const t = this.ac.currentTime;
      o.frequency.value = f; g.gain.setValueAtTime(0.5, t); g.gain.linearRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(this.ac.destination); o.start(t); o.stop(t + len + 0.02);
    } catch (e) { /* 没声音也能测 */ }
  },
});
