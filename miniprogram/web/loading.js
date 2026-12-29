// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, Image, getComputedStyle } from '../dom/globals.js';
// 公用加载页（2026-12-25）：花园背景 + 石台上的角色 + 木牌 + 木槽进度条。所有要等的地方都用它，只换角色和两句话（LOADS）。
// 12-27（用户：loading 完了进去，图还在一张张往外冒）：加载页收掉之前，先看一眼它后面真正画出来的那一屏，缺哪张等哪张，都到了才收
//   · 页面：看得见的 <img> 和样式里的背景图；画布游戏：raid-ui.js 的 makeStage 自己报（盖着的时候游戏停着，不会偷偷开始）；自己 new Image 的用 watchImg 包一下
//   · 最多等 LIMIT 毫秒（从代码到了算起），坏图、弱网不卡人。所以新游戏不登记图也不会露馅；登记了（imgs）能早点开始下
//   · 进度条按真的下好的张数走。自测：node scripts/check-ui.mjs --load
// 三种样子：整屏（进游戏、进大页面）、mini（弹框类：只有中间一块，后面的页面不变色）、loadBlock（页面里那一块还没好时放着）

import { cover, isMini } from './platform.js';
import { ownArt } from './redraw.js';

const P = '/sprites/'; export const LIMIT = 8000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// [大字, 小字, 角色图]；角色也可以由 pic 传进来（图片地址，或 plantArt 那种一段 HTML）
export const LOADS = {
  boot: ['小园丁', '花园开门啦', `${P}plants/sunflower.webp`],
  page: ['马上就好', '正在摆东西', `${P}plants/sunflower.webp`],
  battle: ['正在进入战场', '植物们在排队', `${P}plants/pea.webp`],
  adv: ['冒险出发', '先活动活动手脚', `${P}plants/pea.webp`],
  sport: ['准备运动', '站到宽一点的地方', `${P}plants/pea.webp`],
  dg: ['走进地下城', '带好装备，跟紧队友', `${P}dungeon/hero_boy_idle.webp`],
  tower: ['开始爬塔', '一层比一层高', `${P}dungeon/hero_boy_idle.webp`],
  make: ['我的创作', '把纸和笔摆好', `${P}plants/sunflower.webp`],
  dig: ['青青世界', '带上小锤子出发', `${P}icons/eq_weapon_hammer.webp`],
  evo: ['万象进化', '打得越多，变得越厉害', `${P}plants/sprout.webp`],
  dun: ['迷雾森林', '握紧剑，往雾里走', `${P}dun/face.webp`],
  tale: ['木剑传说', '拿上木剑，进雾里打怪', `${P}plants/sakura.webp`],
  raid: ['花园行动', '干员正在集合', `${P}raid/op_assault.webp`],
  chess: ['棋局', '正在摆棋盘', `${P}plants/nut.webp`],
  lab: ['实验室', '坩埚正在加热', `${P}room/lab.webp`],
  study: ['课堂', '猫头鹰老师在翻书', `${P}study/owl_teacher_think.webp`],
  workshop: ['花园工坊', '正在搬工具', `${P}study/owl_teacher_explain.webp`],
  play: ['小游戏屋', '正在开机', `${P}plants/pea.webp`],
  exp: ['派遣打工', '看看谁回来了', `${P}plants/nut.webp`],
  bank: ['阳光银行', '小猪在数阳光', `${P}bank/pig.webp`],
  road: ['等级之路', '小路铺好了', `${P}plants/sunflower.webp`],
  parent: ['家长中心', '正在打开', `${P}study/owl_teacher_idle.webp`],
};
const wideNow = () => window.innerWidth > window.innerHeight;
const inner = (kind, { pic, title, sub } = {}, w = 6) => {
  const [t, s, p] = LOADS[kind] || LOADS.page; const who = ownArt(pic || p);
  return `<div class="ld-box"><div class="ld-who"><img class="ld-stage" src="${P}ui/ob_stage.webp" alt="" draggable="false"><div class="ld-pl">${who.startsWith('<') ? who : `<img src="${who}" alt="" data-fill="contain" draggable="false">`}</div></div>
    <div class="ld-sign"><img class="ld-sign-bg" data-fill src="${P}base/ui_sign_big.webp" alt="" draggable="false"><b class="ld-t">${title || t}</b><span class="ld-s">${sub || s}</span></div>
    <div class="ld-bar"><img class="ld-trough" data-fill src="${P}ui/tg_track.webp" alt="" draggable="false"><span class="ld-in"><span class="ld-fill" style="width:${w}%"></span></span></div></div>`;
};
// 页面里那一块还没好：直接放这段（进度条自己来回走）
export const loadBlock = (kind, o) => `<div class="ld-in-page">${inner(kind, o, 40)}</div>`;

export const loadBg = () => `${P}${wideNow() ? 'base/bg_landscape' : 'ui/ob_bg'}.webp`;

// 图下好了没有：onStep(好了几张 / 一共)。最多等 ms；坏的图也算好了，不能把孩子卡在加载页
const got = new Set(); // 这次打开里下好过的，不再问
const bad = new WeakSet(); // 打不开的图：不等它
export const imgBusy = (im) => !(im.complete || bad.has(im));
export const onBad = (im) => { if (im.addEventListener) im.addEventListener('error', () => bad.add(im)); else im.onbad = () => bad.add(im); return im; }; // onbad：小程序的 Image（dom/bom.js）
export function waitImgs(urls, { ms = LIMIT, onStep } = {}) {
  const list = [...new Set(urls.filter(Boolean))].filter((u) => !got.has(u)); if (!list.length) return Promise.resolve();
  return new Promise((ok) => {
    let n = 0; const timer = setTimeout(ok, ms);
    for (const u of list) {
      const im = new Image(); let hit = false;
      const one = (good) => { if (hit) return; hit = true; if (good) got.add(u); n++; onStep?.(n / list.length); if (n === list.length) { clearTimeout(timer); ok(); } };
      im.onload = () => one(true); im.onerror = () => one(false); im.src = ownArt(u); if (im.complete && im.width > 0) one(true);
    }
  });
}

// ---------- 现在盖着的加载页 ----------
const live = [];
export const covered = () => live.length > 0;
// 自己 new Image 的地方包一下：加载页盖着时建的图，都到了才收
export const watchImg = (im) => { onBad(im); live[live.length - 1]?.imgs.add(im); return im; };
// 还差几张自己数（画布舞台用）：fn() → 还没好的张数
export const waitOn = (fn) => live[live.length - 1]?.asks.add(fn);
// 加载到一半要问孩子话（今天的局数用完了）：加载页让开，不然弹框被它盖住点不到
export const dropLoad = () => { for (const l of [...live]) l.drop(); };

// 后面那一屏里看得见、还没下好的图。小程序的由 render.js 数（盖着时先下到手机上再显示，cover.left）
const cssImg = new Map();
const onScreen = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth; };
// 整屏的页是从右边推进来的，推的头几下还在屏幕外面，数不到它的图：等它推完再说
const sliding = () => !!document.getAnimations?.().some((a) => a.animationName === 'cpPush' && a.playState === 'running');
function domLeft(deep) {
  if (isMini) return cover.left();
  let n = 0; for (const i of document.images) if (!i.complete && !i.closest('.ld') && onScreen(i)) n++;
  if (n || !deep) return n;
  for (const e of document.body.querySelectorAll('*')) {
    if (e.closest('.ld,svg') || !onScreen(e)) continue;
    for (const p of [null, '::before', '::after']) {
      const c = getComputedStyle(e, p); if (p && c.content === 'none') continue; const t = c.backgroundImage + c.borderImageSource; if (!t.includes('/sprites/')) continue;
      for (const [, u] of t.matchAll(/url\("([^"]+)"\)/g)) { let im = cssImg.get(u); if (!im) { im = onBad(new Image()); im.src = u; cssImg.set(u, im); } if (imgBusy(im)) n++; }
    }
  }
  return n;
}

// 打开加载页。delay：过这么久还没好才出现（很快就好的不闪一下）；返回 { set(0~1), done(换好页面的函数) }
//   ms：代码到了以后最多等多久。done：等后面那一屏的图齐了再收（fn 在收掉那一刻叫）；drop：马上收，什么都不等
export function startLoad(kind, { delay = 0, mini = false, quiet = false, ms = LIMIT, ...o } = {}) {
  let el = null; let bar = null; let iv = 0; let born = 0; let over = false; let ending = false; let to = 0.03; let at = 0.03; let shown = -1; let end = 0; const imgs = new Set(); const asks = new Set();
  const draw = () => { const v = Math.round(at * 100); if (v !== shown && bar) { shown = v; bar.style.width = `${v}%`; } };
  const open = () => {
    if (over || el) return; born = Date.now(); el = document.createElement('div'); el.className = mini ? 'ld ld-mini' : 'ld';
    el.innerHTML = `${mini ? '' : `<img class="ld-bg" data-fill="cover" src="${loadBg()}" alt="" draggable="false">`}${inner(kind, o, Math.round(at * 100))}`;
    document.body.append(el); if (!mini) cover.up++; bar = el.querySelector('.ld-fill'); draw();
    // 条只往真的进度追；下代码那一小段量不出来，自己慢慢爬，最多到一成
    iv = setInterval(() => { if (to < 0.1) to += 0.002; at = Math.min(to, at + Math.max(0.01, (to - at) * 0.35)); draw(); }, 120);
  };
  let timer = 0; let giveUp = null; const L = { imgs, asks };
  // quiet：平时不出现、也不管后面缺不缺图（多半有别的加载页或 loadBlock 在管），只有没下到时才出来
  const begin = () => { over = ending = false; to = at = 0.03; shown = -1; end = 0; live.push(L); cover.on = live.length; };
  if (!quiet) { begin(); if (delay) timer = setTimeout(open, delay); else open(); } else over = true;
  const quit = () => { over = true; const i = live.indexOf(L); if (i >= 0) live.splice(i, 1); cover.on = live.length; if (el && !mini) cover.up--; if (!live.length) cover.done?.(); clearTimeout(timer); clearInterval(iv); };
  const hide = () => { if (!el) return; const x = el; x.classList.add('ld-out'); setTimeout(() => x.remove(), 240); };
  L.drop = () => { if (over) return; quit(); hide(); el = null; giveUp?.(false); };
  const left = (deep) => { let n = 0; for (const i of imgs) if (imgBusy(i)) n++; else imgs.delete(i); for (const f of asks) n += f() || 0; return n + domLeft(deep && !n); };
  // 等后面那一屏：连着两次都不缺才算齐（第一批到了，画出来可能又要几张）
  const settle = async () => {
    let calm = 0; let most = 0; const from = to; end ||= Date.now() + ms; await sleep(0);
    while (!over) {
      const n = left(true); most = Math.max(most, n);
      if (n || (!isMini && sliding())) { calm = 0; if (n && !el) open(); if (n) L.set(from + (1 - from) * (1 - n / most)); } else if (++calm >= (isMini ? 3 : 2)) return;
      if (Date.now() >= end) return; await sleep(n ? 60 : 24);
    }
  };
  Object.assign(L, {
    // 没下到：木牌上改成「没加载出来」，进度条换成按钮；返回 true 是再试一次
    fail: (must) => new Promise((ok) => {
      clearTimeout(timer); if (over) { el = null; begin(); } if (!el) open(); clearInterval(iv); const box = el.querySelector('.ld-box'); box.classList.add('ld-bad');
      box.querySelector('.ld-t').textContent = '没加载出来'; box.querySelector('.ld-s').textContent = '看看网络，再试一次';
      const row = document.createElement('div'); row.className = 'ld-btns'; row.innerHTML = `<button class="btn big block sun" data-ld="1">再试一次</button>${must ? '' : '<button class="btn block ghost" data-ld="0">先不去了</button>'}`; box.append(row);
      giveUp = (again) => { giveUp = null; ok(again); };
      row.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b || !giveUp) return; const again = b.dataset.ld === '1';
        if (again) { quit(); el.remove(); el = null; begin(); open(); }
        giveUp(again);
      });
    }),
    set: (f) => { if (f >= 0.1) end ||= Date.now() + ms; to = Math.max(to, Math.min(1, f)); },
    // 代码到了：从这里开始算 LIMIT。还能等多久
    clock: () => { end ||= Date.now() + ms; return Math.max(0, end - Date.now()); },
    done: (fn) => {
      if (over || ending) return; ending = true;
      settle().then(() => {
        if (over) { fn?.(); return; } if (!el) { quit(); fn?.(); return; }
        clearInterval(iv); at = 1; draw(); // 出来了就至少看得清一眼，别闪
        setTimeout(() => { if (!over) quit(); fn?.(); hide(); }, Math.max(200, 420 - (Date.now() - born)));
      });
    },
  });
  return L;
}
// 等一件事（多半是 import）做完再继续；imgs(结果)：先开始下哪些图。返回那件事的结果
//   返回以后马上打开的页面、游戏也算在内：加载页会多盖一会儿，等它第一屏的图齐。打开时自己还要再 import 别的（小游戏、小节课、银行）就写 open(结果)，返回的是 open 的结果
// 没下到（2.30）：就在加载页上写清楚，给「再试一次」，点了重新下；点「先不去了」才往外抛（e.quit），调用的地方不用再弹提示。
//   quiet：平时不出现加载页，只有没下到时才出来；must：没有别的地方可退（第一次建档），只有「再试一次」
export async function withLoad(kind, job, { imgs, open, ms = LIMIT, delay = 160, quiet = false, must = false, ...o } = {}) {
  const ld = startLoad(kind, { delay, ms, quiet, ...o });
  for (;;) {
    try {
      let m = await job(); ld.set(0.1);
      if (imgs) await waitImgs(imgs(m) || [], { ms: Math.min(ms, ld.clock()), onStep: (f) => ld.set(0.1 + f * 0.75) });
      if (open) m = await open(m);
      ld.done(); return m;
    } catch (e) {
      console.error(e); if (await ld.fail(must)) continue;
      ld.drop(); throw Object.assign(new Error('先不去了'), { quit: true });
    }
  }
}
// 已经打开了一页：第一屏缺图就盖上，齐了再露出来；都有就什么也不出现
export const coverTill = (kind, o) => startLoad(kind, { delay: LIMIT, ...o }).done();
// 一整页图多的（大厅、花园、收藏屋）：第一次进来图没下好就先盖着加载页，图齐了一起出来；进过的不再等
const seen = new Set();
export function pageLoad(key, kind, root, sel, o = {}) {
  if (seen.has(key) || !root) return; const first = !seen.size; seen.add(key); // 打开后的第一页：接着启动画面，不留空当
  const urls = [...root.querySelectorAll(sel)].map((i) => i.getAttribute('src')).filter((u) => u && u.startsWith(P)).slice(0, 24);
  withLoad(kind, () => Promise.resolve(), { imgs: () => urls, delay: first ? 0 : 120, ...o });
}
// 加载页自己的图先下好，不然加载页自己也要等；地下城的主角按男孩女孩换
export const warmLoad = () => waitImgs([loadBg(), `${P}ui/ob_stage.webp`, `${P}base/ui_sign_big.webp`, `${P}ui/tg_track.webp`, ...Object.values(LOADS).map((x) => x[2])]);
