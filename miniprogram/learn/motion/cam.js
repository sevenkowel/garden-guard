// 游戏里用的摄像头（小程序版，2026-12-23）：接口和网页版 public/js/learn/cam.js 一样（同步时 lib/cam.js 会指到这里），认人在 engine.js
// <camera> 是微信的原生组件，一页只能有一个，挪位置、重画都可能重装：所以不放进迷你 DOM 的树里，单独放在 pages/web/web.wxml 末尾，由 platform.js 的 camHub 管
// 画面只在手机上算，不上传、不保存
import { core, initCam, CAM0, sysOff } from './engine.js';
import { drawSkeleton } from '../lib/pose.js';
import { camHub } from '../../platform.js';
import { document } from '../../dom/globals.js';

export function makeCam({ onStep, onLive, onPose, onFail, onSize }) {
  let lock = false; let up = false; let css = ''; let ar = 288 / 352; let tip = ''; let ctx = null; let cv = null; let box = [1, 1]; let mood = 'warn';
  const show = () => camHub.show(c.data.cam && !c.dead ? { on: c.data.camOn, st: mood, tip, css } : null);
  const c = {
    ...core, data: { ...CAM0 }, setData(d, cb) { Object.assign(this.data, d); if ('cam' in d || 'camOn' in d) show(); if (!up && this.data.vkOk && this.data.live) { up = true; onLive(); } if (cb) cb(); },
    note(s) { if (typeof getApp === 'function') { const g = getApp(); if (g && g.perf) { (g.perf.cam ||= []).push(s); if (g.perf.cam.length > 20) g.perf.cam.shift(); } } },
    locked: () => lock, everySec() { this.watch(Date.now()); },
    pose(lm, now, lost) { if (!this.dead) onPose(lm, lost); },
    size(w, h) { ar = Math.min(w, h) / Math.max(w, h); onSize?.(); },
    draw(a, lm) {
      if (!ctx) return; const W = 240; const H = Math.round((W * box[1]) / box[0]); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      ctx.clearRect(0, 0, W, H); if (a && lm) drawSkeleton(ctx, lm.map((q) => ({ ...q, x: 0.5 - (q.x - 0.5) / this.k })), W, H); // 前置画面左右是反的，骨架也反过来
    },
  };
  const { fail, camReady, open: start } = core;
  c.open = function () { up = false; onStep('open'); return start.call(this); }; // 从权限页回来是引擎自己再开的，也要走这里
  c.fail = function (err, tip, need) { if (this.dead) return; fail.call(this, err, tip, need); up = false; ctx = null; onFail({ title: err, tip, need: need || '' }); };
  c.camReady = function () { camReady.call(this); camHub.canvas((node) => { if (this.dead || !node) return; cv = node; ctx = node.getContext('2d'); }); };
  // 小程序只有竖屏，b 一定有；打不开时是空的，画面本来就拆掉了
  function place(b, r) {
    if (!b) return; box = [b.width, b.height];
    const next = `left:${Math.round(r.left + b.left)}px;top:${Math.round(r.top + b.top)}px;width:${b.width}px;height:${b.height}px`; if (next !== css) { css = next; show(); }
  }
  const vis = () => {
    if (document.hidden) { c.sleep(); return; }
    c.back(); if (c.data.needSet === 'sys' && !sysOff()) open(); // 从手机设置里打开权限回来了：直接接着开
  };
  initCam(c); camHub.use(c); document.addEventListener('visibilitychange', vis);
  const open = () => c.open();
  return {
    open, place, ar: () => ar,
    fix() { if (c.data.needSet) c.openSet(); else open(); },
    lock(v) { lock = v; if (!v) { c.turn = -1; c.votes = []; } }, // 重新找人时，手机可能换了个方向拿
    state(s, t = '') { if (s !== mood || t !== tip) { mood = s; tip = t; show(); } },
    stop() { c.shut(); document.removeEventListener('visibilitychange', vis); camHub.use(null); camHub.show(null); },
  };
}
