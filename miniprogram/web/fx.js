// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, screen } from '../dom/globals.js';
// 界面特效：撒彩带、金币飞溅、飘字、闪光。全部用一次性的 DOM 元素 + CSS 动画，播完自己删掉
// 系统设置了「减少动态效果」时一律不播
import { fxScale, fxMax } from './platform.js';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = ['#ff5252', '#ffd23f', '#43a047', '#29b6f6', '#ab47bc', '#ff8a65', '#fff59d'];

function layer() {
  let el = document.getElementById('fx-layer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'fx-layer';
    document.body.append(el);
  }
  return el;
}

// 特效播完怎么收（12-27）：小程序里节点的编号按「在页面上的位置」算，把前面的删掉，后面的每一个都往前挪一格、全算「变了」
// （几批彩带叠着时一次改几百处，整页重建，孩子从小游戏回来卡的就是这一下）。所以：
//   · 一批彩带 / 一圈小东西装在一个盒子里（.fx-batch），整批只用一个定时器、只收这一个盒子
//   · 到点了先藏起来不删；等排在它后面的也都播完了，再从最后面往前一起删 —— 后面的不用挪位置
function batch(root) {
  const box = document.createElement('div');
  box.className = 'fx-batch';
  root.append(box);
  return box;
}
function gone(el) {
  el._gone = true;
  el.style.display = 'none';
  const root = el.parentNode;
  while (root && root.lastChild && root.lastChild._gone) root.lastChild.remove();
}

// 撒彩带：从屏幕上方落下。小程序里每片都是一个真节点，片数按 fxScale 减（最多 fxMax 片，platform.js）
export function confetti(n = 70) {
  if (reduced()) return;
  n = Math.max(1, Math.min(fxMax, Math.round(n * fxScale)));
  const box = batch(layer());
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = `confetti s${i % 3}`;
    p.style.left = `${Math.random() * 100}vw`;
    p.style.background = COLORS[i % COLORS.length];
    p.style.setProperty('--dx', `${(Math.random() - 0.5) * 30}vw`);
    p.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
    p.style.animationDuration = `${1.8 + Math.random() * 1.4}s`;
    p.style.animationDelay = `${Math.random() * 0.4}s`;
    box.append(p);
  }
  setTimeout(() => gone(box), 3800);
}

const BURST_IMG = { sun: 'res_sun', star: 'ui_star_gold' };
// 从 (x, y) 炸开一圈小东西：金币、星星、花瓣
export function burst(x, y, { n = 12, kind = 'sun', spread = 90 } = {}) {
  if (reduced()) return;
  const box = batch(layer());
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = `burst ${kind}`;
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const d = spread * (0.6 + Math.random() * 0.6);
    p.style.left = `${x}px`; p.style.top = `${y}px`;
    p.style.setProperty('--tx', `${Math.cos(a) * d}px`);
    p.style.setProperty('--ty', `${Math.sin(a) * d - 20}px`);
    if (kind === 'petal') p.style.background = COLORS[i % COLORS.length];
    // 2026-12-09：小太阳、小星星用现成的图（以前是 CSS 渐变圆点 / 裁出来的星形）；小程序里 CSS 背景图不能指向 /sprites，所以放 <img>
    else if (BURST_IMG[kind]) p.innerHTML = `<img src="/sprites/icons/${BURST_IMG[kind]}.webp" alt="" draggable="false">`;
    box.append(p);
  }
  setTimeout(() => gone(box), 900);
}

// 在 (x, y) 飘起一段字，比如「+15」
export function floatText(x, y, text, cls = '') {
  const root = layer();
  const p = document.createElement('div');
  p.className = `float-text ${cls}`;
  p.textContent = text;
  p.style.left = `${x}px`; p.style.top = `${y}px`;
  root.append(p);
  setTimeout(() => gone(p), 1300);
}

// 全屏一闪（融合、打倒 Boss）
export function flash(color = '#fff') {
  if (reduced()) return;
  const p = document.createElement('div');
  p.className = 'screen-flash';
  p.style.background = color;
  layer().append(p);
  setTimeout(() => gone(p), 700);
}

// 元素中心点
export function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
