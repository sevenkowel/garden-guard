// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, screen } from '../dom/globals.js';
// 界面特效：撒彩带、金币飞溅、飘字、闪光。全部用一次性的 DOM 元素 + CSS 动画，播完自己删掉
// 系统设置了「减少动态效果」时一律不播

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

// 撒彩带：从屏幕上方落下
export function confetti(n = 70) {
  if (reduced()) return;
  const root = layer();
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = `confetti s${i % 3}`;
    p.style.left = `${Math.random() * 100}vw`;
    p.style.background = COLORS[i % COLORS.length];
    p.style.setProperty('--dx', `${(Math.random() - 0.5) * 30}vw`);
    p.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
    p.style.animationDuration = `${1.8 + Math.random() * 1.4}s`;
    p.style.animationDelay = `${Math.random() * 0.4}s`;
    root.append(p);
    setTimeout(() => p.remove(), 3800);
  }
}

const BURST_IMG = { sun: 'res_sun', star: 'ui_star_gold' };
// 从 (x, y) 炸开一圈小东西：金币、星星、花瓣
export function burst(x, y, { n = 12, kind = 'sun', spread = 90 } = {}) {
  if (reduced()) return;
  const root = layer();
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
    root.append(p);
    setTimeout(() => p.remove(), 900);
  }
}

// 在 (x, y) 飘起一段字，比如「+15」
export function floatText(x, y, text, cls = '') {
  const root = layer();
  const p = document.createElement('div');
  p.className = `float-text ${cls}`;
  p.textContent = text;
  p.style.left = `${x}px`; p.style.top = `${y}px`;
  root.append(p);
  setTimeout(() => p.remove(), 1300);
}

// 全屏一闪（融合、打倒 Boss）
export function flash(color = '#fff') {
  if (reduced()) return;
  const p = document.createElement('div');
  p.className = 'screen-flash';
  p.style.background = color;
  layer().append(p);
  setTimeout(() => p.remove(), 700);
}

// 元素中心点
export function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
