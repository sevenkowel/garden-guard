// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document, requestAnimationFrame, performance } from '../../dom/globals.js';
// 圣诞平安活动（2026-12-19）：首页左边「圣诞活动」按钮点开（app.js 的 openXmas）；袜子是 store.js derive().xmas（作业全写完 / 今日计划达成的日子）
// 样式直接写在这里（行内），不放 styles.css：小程序样式只能放主包，主包快满了
import { XMAS, PLANTS } from '../../web/data.js';
import * as S from '../../web/store.js';
import { plantSvg } from '../../web/art.js';
import { isMini } from '../../web/platform.js';
import { ownArt } from '../../web/redraw.js';

const md = (x) => `${+x.slice(5, 7)}月${+x.slice(8)}日`;
const C = '#c62828'; const BR = '#8a6a48';

const skill = (img, t, d) => `<div style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:12px;background:rgba(255,255,255,.7)"><img src="${img}" alt="" data-fill="contain" style="flex:none;width:30px;height:30px;object-fit:contain"><span><b style="color:${C}">${t}</b> ${d}</span></div>`;

// 特技演示：用战斗里的真图（怪物、苹果弹、护盾、小屋）拼一个 8 秒循环的小动画，前半段演苹果弹、后半段演护盾
// 12-20：小程序的迷你 DOM 不认 <style>（render.js 的 SKIP），所以样式全写行内，动画用脚本每帧改行内样式（两边同一套）
const SP = '/sprites/battle/';
const ABS = 'position:absolute;pointer-events:none';
// 关键帧：[[百分比, 值], …]，中间线性插值
const at = (tr, p) => {
  if (p <= tr[0][0]) return tr[0][1];
  for (let i = 1; i < tr.length; i++) if (p <= tr[i][0]) { const [a, va] = tr[i - 1]; const [b, vb] = tr[i]; return b === a ? vb : va + (vb - va) * (p - a) / (b - a); }
  return tr[tr.length - 1][1];
};
// 某个时间点之后出现、到 t2 消失（百分比），给晕星星和飘字用
const show = (t1, t2) => ({ op: [[0, 0], [t1 - 0.5, 0], [t1, 1], [t2, 1], [t2 + 2, 0], [100, 0]], y: [[0, 4], [t1 - 0.5, 4], [t1, 0], [100, 0]] });
const ZS = [[40, 17], [59, 25], [78, 33]];
const TRACK = {
  a: { op: [[0, 1], [46, 1], [49, 0], [97, 0], [100, 1]] },
  b: { op: [[0, 0], [47, 0], [50, 1], [96, 1], [99, 0], [100, 0]] },
  ...Object.fromEntries(ZS.map(([, t], i) => [`s${i}`, show(t, 46)])),
  t0: show(25, 40), t1: show(73, 90), s3: show(78, 95),
  ap: { op: [[0, 0], [5, 0], [6, 1], [33, 1], [38, 0], [100, 0]],
    l: [[0, 14], [6, 14], [12, 30], [17, 44], [21, 54], [25, 63], [29, 72], [33, 81], [38, 96], [100, 96]],
    t: [[0, 48], [6, 48], [12, 8], [17, 46], [21, 16], [25, 46], [29, 16], [33, 46], [38, 0], [100, 0]],
    r: [[0, 0], [5, 0], [38, 1440], [100, 1440]] },
  zw: { l: [[0, 84], [50, 84], [71, 26], [74, 46], [78, 58], [100, 62]], r: [[0, 0], [71, 0], [74, 14], [78, 0], [100, 0]] },
  sh: { op: [[0, 0], [70, 0], [72, 1], [86, 1], [92, 0], [100, 0]], sc: [[0, 0.4], [70, 0.4], [72, 1.15], [76, 1], [100, 1]] },
};
function demoHtml() {
  const zImg = ['zombie_normal', 'zombie_cone', 'zombie_bucket'];
  const zst = `${ABS};bottom:6px;width:74px;height:74px;object-fit:contain`; const FIT = 'data-fill="contain"';
  const cap = (t) => `<span style="position:absolute;left:6px;top:6px;padding:2px 8px;border-radius:10px;background:rgba(90,40,10,.72);color:#fff;font-size:12px;font-weight:800;white-space:nowrap">${t}</span>`;
  const tx = 'position:absolute;font-size:15px;font-weight:900;color:#ff5a7a;text-shadow:0 0 3px #fff,0 0 3px #fff;opacity:0';
  const star = (k, x) => `<img data-xd="${k}" src="${SP}emo_dizzy.webp" alt="" data-fill="contain" style="${ABS};left:${x}%;margin-left:24px;top:44px;width:28px;height:28px;opacity:0">`;
  return `<div class="xd-st" style="position:relative;align-self:stretch;height:150px;border-radius:14px;overflow:hidden;box-shadow:inset 0 0 0 2px rgba(120,80,30,.35)">
    <img src="${SP}bg2_meadow.webp" alt="" data-fill="cover" style="${ABS};left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 62%">
    <div data-xd="a" style="position:absolute;left:0;top:0;right:0;bottom:0">
      <img src="/sprites/plants/peace_apple.webp" alt="" ${FIT} style="${ABS};left:2%;bottom:6px;width:72px;height:72px">
      ${ZS.map(([x], i) => `<img data-xd="z" data-ph="${i * 200}" src="${ownArt(`${SP}${zImg[i]}.webp`)}" alt="" ${FIT} style="${zst};left:${x}%">${star(`s${i}`, x)}`).join('')}
      <img data-xd="ap" src="${SP}fx_peace_apple_v2.webp" alt="" ${FIT} style="${ABS};width:34px;height:30px;left:14%;top:48%;opacity:0">
      <span data-xd="t0" style="${tx};left:56%;top:26px">嘻嘻~</span>
      ${cap('① 笑脸苹果弹：弹着砸 3 只')}</div>
    <div data-xd="b" style="position:absolute;left:0;top:0;right:0;bottom:0;opacity:0">
      <img src="/sprites/base/b_house.webp" alt="" ${FIT} style="${ABS};left:0;bottom:2px;width:92px;height:103px">
      <img data-xd="sh" src="${SP}fx_apple_shield.webp" alt="" ${FIT} style="${ABS};left:-6px;bottom:0;width:112px;height:110px;opacity:0">
      <span data-xd="zw" style="position:absolute;left:84%;bottom:6px;width:74px;height:74px"><img data-xd="z" data-ph="0" src="${ownArt(`${SP}zombie_normal.webp`)}" alt="" ${FIT} style="${ABS};left:0;bottom:0;width:74px;height:74px;object-fit:contain"></span>
      ${star('s3', 58)}
      <span data-xd="t1" style="${tx};left:30%;top:22px;font-size:18px;color:${C}">平安!</span>
      ${cap('② 平安护盾：到家门口的弹回去')}</div>
  </div>`;
}
// 弹框画出来以后开始动；弹框关掉（演示区不在页面上了）就停。小程序每次改样式都要重画，所以那边每秒只动 15 次
function startDemo() {
  const st = document.querySelector('.xd-st'); if (!st) return;
  const els = [...st.querySelectorAll('[data-xd]')].map((el) => [el, el.dataset.xd, +(el.dataset.ph || 0)]);
  const hero = document.querySelector('.xd-hero');
  const t0 = performance.now(); let last = 0;
  const tick = (now) => {
    if (!st.isConnected) return;
    if (now - last >= (isMini ? 66 : 0)) {
      last = now; const ms = now - t0; const p = (ms % 8000) / 80;
      for (const [el, k, ph] of els) {
        if (k === 'z') { const w = (1 - Math.cos((ms + ph) / 600 * 2 * Math.PI)) / 2; el.style.transform = `translateY(${(-3 * w).toFixed(1)}px) rotate(${(-2 * w).toFixed(1)}deg)`; continue; }
        const tr = TRACK[k]; if (!tr) continue;
        if (tr.op) el.style.opacity = at(tr.op, p).toFixed(2);
        if (tr.l) el.style.left = `${at(tr.l, p).toFixed(1)}%`;
        if (tr.t) el.style.top = `${at(tr.t, p).toFixed(1)}%`;
        const f = [];
        if (tr.y) f.push(`translateY(${at(tr.y, p).toFixed(1)}px)`);
        if (tr.r) f.push(`rotate(${at(tr.r, p).toFixed(0)}deg)`);
        if (tr.sc) f.push(`scale(${at(tr.sc, p).toFixed(2)})`);
        if (f.length) el.style.transform = f.join(' ');
      }
      if (hero) hero.style.transform = `translateY(${(-6 * (1 - Math.cos(ms / 2400 * 2 * Math.PI)) / 2).toFixed(1)}px)`;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
export function xmasHtml() {
  setTimeout(startDemo, 60);
  const d = S.derive(); const n = Math.min(XMAS.need, d.xmas.length); const p = PLANTS[XMAS.plant];
  const left = Math.round((Date.parse(XMAS.to) - Date.parse(d.day)) / 864e5);
  const got = d.xmas.includes(d.day);
  const socks = Array.from({ length: XMAS.need }, (_, i) => {
    const on = i < n;
    return `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;width:76px;padding:8px 0 6px;border-radius:14px;${on ? 'background:#fff3c4;box-shadow:inset 0 0 0 2px #f5b800' : 'background:rgba(140,90,40,.12)'}">
      <img src="/sprites/ui/ui_stocking.webp" alt="" data-fill="contain" style="width:48px;height:52px;object-fit:contain;${on ? '' : 'filter:grayscale(1);opacity:.35'}">
      <small style="font-size:12px;font-weight:800;color:${BR}">${on ? md(d.xmas[i]) : '还没有'}</small></div>`;
  }).join('');
  const b = (t) => `<b style="color:${C}">${t}</b>`;
  const state = n >= XMAS.need ? `${b('集齐啦！')}平安果已经送给你，去「我的伙伴」收下它吧`
    : got ? `今天的袜子拿到啦，明天再来！还差 ${b(XMAS.need - n)} 只` : `今天把作业全写完，就能再得 1 只！还差 ${b(XMAS.need - n)} 只`;
  return `<div style="display:flex;flex-direction:column;gap:10px;color:#6d4320">
    <div style="align-self:center;padding:2px 12px;border-radius:12px;background:#fde7e7;color:${C};font-size:13px;font-weight:800">${md(XMAS.from)} ～ ${md(XMAS.to)} · ${left > 0 ? `还剩 ${left + 1} 天` : '今天是最后一天'}</div>
    <div style="display:flex;justify-content:center;gap:12px">${socks}</div>
    <div style="text-align:center;font-size:14px;font-weight:800">${state}</div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 12px 14px;border:2px solid #f0c060;border-radius:18px;background:radial-gradient(circle at 50% 22%,#fffdf5 0,#fff8e1 40%,#ffe3e3 100%);text-align:center">
      <em style="font-style:normal;padding:2px 12px;border-radius:12px;background:${C};color:#fff;font-size:12px;font-weight:800">集齐 ${XMAS.need} 只送 · 圣诞限定 UR</em>
      <button data-card="${XMAS.plant}" class="xd-hero" style="position:relative;width:176px;height:176px;margin:-2px 0 -6px;padding:0;border:0;background:radial-gradient(circle,rgba(255,236,150,.85) 0,rgba(255,236,150,0) 68%)">${plantSvg(XMAS.plant, 176)}</button>
      <b style="font-family:var(--game-font);font-weight:400;font-size:28px;line-height:1.1">${p.name}</b>
      <small style="font-size:12px;font-weight:800;color:${BR}">光属性 · 攻守平衡</small>
      ${demoHtml()}
      <div style="align-self:stretch;display:flex;flex-direction:column;gap:6px;text-align:left;font-size:13px;line-height:1.45">
        ${skill('/sprites/battle/fx_peace_apple_v2.webp', '笑脸苹果弹', '弹着砸 3 只怪物，砸中的笑晕一下')}
        ${skill('/sprites/battle/fx_apple_shield.webp', '平安护盾', '每波最先到家门口的 2 只被弹回去（Boss 挡不住）')}</div>
      <button data-card="${XMAS.plant}" style="margin-top:2px;padding:6px 18px;border:0;border-radius:16px;background:#f5b800;color:#5a3410;font-size:14px;font-weight:800;box-shadow:0 3px 0 #c78f00">看卡片详情 ›</button>
    </div>
    <div style="padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.55);font-size:13px;line-height:1.5"><b style="font-size:14px">活动规则</b>
      <ol style="margin:4px 0 0;padding-left:18px">
      <li>活动这几天里，「作业全部写完」或「今日计划达成」的那天，得 1 只圣诞袜（一天最多 1 只）。</li>
      <li>不用连着做，${md(XMAS.from)}到${md(XMAS.to)}攒够 ${XMAS.need} 只就行。</li>
      <li>集齐 ${XMAS.need} 只，圣诞限定「${p.name}」就送给你。</li>
      <li>${md(XMAS.to)}过完活动结束，这个入口就不见了；拿到的平安果一直是你的。</li>
      </ol></div>
  </div>`;
}
