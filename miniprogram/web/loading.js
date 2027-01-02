// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, Image, getComputedStyle } from '../dom/globals.js';
// 公用加载页（2026-12-29 重做，用户：一个脑袋上下浮动吓人；进度条走完了图还在冒）：上面一整张画，下面大字 + 一句话 + 细进度条 +「下载图片 几 / 几」。所有要等的地方都用它，只换画和两句话（LOADS）
//   · 画的是一动不动的整张海报，不放单独的角色、不上下跳。竖屏画在上面、字在下面；横屏画在右边、字在左边
//   · 条按真的下好的张数走；图一直在到就一直等，不拿「等了几秒」当下完。连着 LIMIT 毫秒一张都没到才放行，这时条停在原地，不假装走完
//   · 等过 SKIP 毫秒给一个「不等了，先进去」，网太慢时孩子自己决定
// 收掉之前，先看一眼它后面真正画出来的那一屏，缺哪张等哪张，都到了才收（12-27）：
//   · 页面：看得见的 <img> 和样式里的背景图；画布游戏：raid-ui.js 的 makeStage 自己报（盖着的时候游戏停着，不会偷偷开始）；自己 new Image 的用 watchImg 包一下
//   · 所以新游戏不登记图也不会露馅；登记了（imgs）能早点开始下。自测：node scripts/check-ui.mjs --load
// 三种样子：整屏（进游戏、进大页面）、mini（弹框类：只有中间一张小纸卡）、loadBlock（页面里那一块还没好时放着，一张圆角的画）

import { cover, isMini } from './platform.js';
import { ownArt } from './redraw.js';
import { doorHtml, doorLoad, doorCls } from './door.js';

const P = '/sprites/'; export const LIMIT = 8000; const SKIP = 15000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// [大字, 小字, 画, 底色]。底色照画的颜色挑深的（下半截的字是浅色）；画可以由 art 传进来（每个小游戏、每节小节课用自己的）
//   新画：主角在正中间，大约 3:4，不在最下面 1/4（会被压暗）。现成海报裁出来不对的，写进 scripts/ship-load.py
export const LOADS = {
  boot: ['花园开门啦', '', 'login/door_tall', '#6d8244'], // 打开小园丁、回到花园：站在花园门口（door.js），和登录、选孩子是同一个地方
  page: ['马上就好', '正在摆东西', 'hall1/home_day_v2', '#1f4032'],
  battle: ['正在进入战场', '植物们在排队', 'load/battle_n', '#1d3f22'],
  adv: ['冒险出发', '先活动活动手脚', 'lobby/adv_n', '#1f4420'],
  sport: ['准备运动', '站到宽一点的地方', 'load/sport2', '#234a1f'],
  dg: ['走进地下城', '带好装备，跟紧队友', 'lobby/dg_n', '#25160f'],
  tower: ['开始爬塔', '一层比一层高', 'dungeon/tower_cover', '#24452f'],
  make: ['我的创作', '把纸和笔摆好', 'load/workshop_v2', '#2f3216'],
  dig: ['青青世界', '带上小锤子出发', 'lobby/dig_v2', '#2c1c33'],
  evo: ['万象进化', '打得越多，变得越厉害', 'evo/poster3', '#26331c'],
  dun: ['雾海传说', '握紧武器，准备出发', 'dun/load', '#0d1422'],
  tale: ['木剑传说', '拿上木剑，进雾里打怪', 'load/tale_v2', '#33291f'],
  raid: ['花园行动', '干员正在集合', 'lobby/raid', '#10202b'],
  chess: ['棋局', '正在摆棋盘', 'lobby/chess_v2', '#33200f'],
  lab: ['实验室', '坩埚正在加热', 'load/lab', '#171a33'],
  study: ['课堂', '猫头鹰老师在翻书', 'hall1/hall_review', '#3a2213'],
  workshop: ['花园工坊', '正在搬工具', 'load/workshop_v2', '#2f3216'],
  play: ['小游戏屋', '正在开机', 'load/play', '#3b1f0d'],
  exp: ['派遣打工', '看看谁回来了', 'growth/expedition_river', '#1f4240'],
  bank: ['阳光银行', '小猪在数阳光', 'load/bank_v2', '#1b3f1a'],
  road: ['等级之路', '小路铺好了', 'hall1/home_day_v2', '#1f4032'],
  parent: ['家长中心', '正在打开', 'hall1/home_day_v2', '#1f4032'],
};
// 小字换着说：等得久的才写
const TIPS = { dun: ['按住拔刀斩，蓄满再松手，圈更大', '怪身上闪红光，快点闪避', '闪避能连点两下，闪两次', '砍到一半也能后跳，躲开再打', '大王蓄力的时候狠狠打，能打断它', '在镇上走近一个人，听听他说什么'] };
const wideNow = () => window.innerWidth > window.innerHeight;
const urlOf = (a) => (a.startsWith('/') ? a : `${P}${a}.webp`);
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(', ');
const words = (kind, { title, sub } = {}, w = 6) => { const [t, s] = LOADS[kind] || LOADS.page; return `<b class="ld-t">${title || t}</b><span class="ld-s">${sub || s}</span><div class="ld-line"><span class="ld-fill" style="width:${w}%"></span></div>`; };
const colorOf = (kind) => (LOADS[kind] || LOADS.page)[3];
// 画没下到就只剩底色和字，不露破图
const inner = (kind, o = {}, w = 6) => { if (kind === 'boot') return doorHtml(doorLoad(o.title || LOADS.boot[0], w, '正在准备')); const c = rgb(colorOf(kind)); return `<div class="ld-art"><img class="ld-pic" data-fill="cover" src="${ownArt(urlOf(o.art || (LOADS[kind] || LOADS.page)[2]))}" alt="" draggable="false"><i class="ld-dim" style="background-image:linear-gradient(var(--ld-to, 180deg), rgba(${c}, 0), rgba(${c}, 1) 94%)"></i></div>
  <div class="ld-box">${words(kind, o, w)}<span class="ld-n">正在准备</span></div>`; };
// 页面里那一块还没好：直接放这段（进度条自己来回走）
export const loadBlock = (kind, o) => `<div class="ld-in-page" style="background-color:${colorOf(kind)}">${inner(kind, o, 40)}</div>`;

export const loadBg = () => `${P}${wideNow() ? 'hall1/bg_wide' : 'ui/ob_bg_v2'}.webp`;

// 图下好了没有：onStep(好了几张 / 一共)。最多等 ms；坏的图也算好了，不能把孩子卡在加载页
const got = new Set(); // 这次打开里下好过的，不再问
const bad = new WeakSet(); // 打不开的图：不等它
export const imgBusy = (im) => !(im.complete || bad.has(im));
// 重画过的图叫 <旧名>_v2（2027-01-01，任务、按钮、课堂、小游戏的背景……）：没下到就用旧图顶着，不空一块。返回 true 是换上了
export const oldPic = (im) => { const s = im.getAttribute?.('src') || im.src || ''; const o = s.replace(/(_summer|_autumn|_winter)?_v2(?=[._])/, ''); if (o === s) return false; im.src = o; return true; };
if (!isMini) document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') oldPic(e.target); }, true); // 小程序的在 platform.js 的 oldShot
export const onBad = (im) => { const no = () => { if (!oldPic(im)) bad.add(im); }; if (im.addEventListener) im.addEventListener('error', no); else im.onbad = no; return im; }; // onbad：小程序的 Image（dom/bom.js）
//   ms 是多久没动静才放弃：一直有图在到就接着等，最多等 LONG
export const LONG = 90000;
export function waitImgs(urls, { ms = LIMIT, onStep } = {}) {
  const list = [...new Set(urls.filter(Boolean))].filter((u) => !got.has(u)); if (!list.length) return Promise.resolve(true);
  return new Promise((ok) => {
    let n = 0; let timer = setTimeout(ok, ms); const t0 = Date.now();
    for (const u of list) {
      const im = new Image(); let hit = false;
      const one = (good) => { if (hit) return; hit = true; if (good) got.add(u); n++; onStep?.(n / list.length, n, list.length); if (n === list.length) { clearTimeout(timer); ok(true); } else if (Date.now() - t0 < LONG) { clearTimeout(timer); timer = setTimeout(ok, ms); } };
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
      const re = /url\("([^"]+)"\)/g; for (let q; (q = re.exec(t));) { const u = q[1]; let im = cssImg.get(u); if (!im) { im = onBad(new Image()); im.src = u; cssImg.set(u, im); } if (imgBusy(im)) n++; }
    }
  }
  return n;
}

// 打开加载页。delay：过这么久还没好才出现（很快就好的不闪一下）；返回 { set(0~1), done(换好页面的函数) }
//   ms：多久没有一张图到就放行。done：等后面那一屏的图齐了再收（fn 在收掉那一刻叫）；drop：马上收，什么都不等
export function startLoad(kind, { delay = 0, mini = false, quiet = false, ms = LIMIT, ...o } = {}) {
  let skip = null; let skipped = false; let wait = false; let ending0 = false; let tipT = 0; let tipI = Math.floor(Math.random() * 6); let full = true; const t00 = Date.now();
  let el = null; let bar = null; let iv = 0; let born = 0; let over = false; let ending = false; let to = 0.03; let at = 0.03; let shown = -1; let end = 0; const imgs = new Set(); const asks = new Set();
  const draw = () => { const v = Math.round(at * 100); if (v !== shown && bar) { shown = v; bar.style.width = `${v}%`; } };
  const open = () => {
    if (over || el) return; born = Date.now(); el = document.createElement('div'); el.className = mini ? 'ld ld-mini' : 'ld';
    if (mini) el.innerHTML = `<div class="ld-box">${words(kind, o, Math.round(at * 100))}</div>`; else { if (kind === 'boot') el.className = `ld ${doorCls()}`; else el.style.backgroundColor = colorOf(kind); if (o.art) el.className += ' ld-sq'; el.innerHTML = inner(kind, o, Math.round(at * 100)); for (const im of el.querySelectorAll('.ld-pic,.dr-sc img')) im.addEventListener('error', () => im.remove()); }
    document.body.append(el); if (!mini) cover.up++; bar = el.querySelector('.ld-fill'); draw();
    // 条只往真的进度追；下代码那一小段量不出来，自己慢慢爬，最多到一成
    iv = setInterval(() => { if (to < 0.1) to += 0.002; at = Math.min(to, at + Math.max(0.01, (to - at) * 0.35)); draw(); const tips = !ending0 && TIPS[kind]; if (tips && ++tipT % 30 === 0) { const s = el?.querySelector('.ld-s'); if (s) s.textContent = tips[tipI++ % tips.length]; } if (wait && !ending0 && !skipped && Date.now() - born > SKIP) askSkip(); }, 120);
  };
  // 网太慢：等了一阵还没齐，给一个小按钮，点了马上放人进去
  const askSkip = () => { wait = false; const b = document.createElement('button'); b.className = 'ld-skip'; b.textContent = '不等了，先进去'; el.querySelector('.ld-box').append(b); b.addEventListener('click', () => { skipped = true; b.remove(); skip?.(false); }); };
  let listed = false; let said = ''; let timer = 0; let giveUp = null; const L = { imgs, asks };
  // 有 .ld-n 的样子才写：下好几张、一共几张
  L.count = (n, all) => { const e = el?.querySelector('.ld-n'); const t = `下载图片 ${n} / ${all}，下次进来就快了`; if (e && t !== said) { said = t; e.textContent = t; } };
  // quiet：平时不出现、也不管后面缺不缺图（多半有别的加载页或 loadBlock 在管），只有没下到时才出来
  const begin = () => { ending0 = skipped = wait = false; over = ending = false; to = at = o.at || 0.03; /* at：接着上一条走，不从头来，也不再报一遍张数 */ shown = -1; end = 0; live.push(L); cover.on = live.length; };
  if (!quiet) { begin(); if (delay) timer = setTimeout(open, delay); else open(); } else over = true;
  const quit = () => { over = true; const i = live.indexOf(L); if (i >= 0) live.splice(i, 1); cover.on = live.length; if (el && !mini) cover.up--; if (!live.length) cover.done?.(); clearTimeout(timer); clearInterval(iv); };
  const hide = () => { if (!el) return; const x = el; x.classList.add('ld-out'); setTimeout(() => x.remove(), 240); };
  L.drop = () => { if (over) return; quit(); hide(); el = null; giveUp?.(false); };
  const left = (deep) => { let n = 0; for (const i of imgs) if (imgBusy(i)) n++; else imgs.delete(i); for (const f of asks) n += f() || 0; return n + domLeft(deep && !n); };
  // 等后面那一屏：连着两次都不缺才算齐（第一批到了，画出来可能又要几张）
  const settle = async () => {
    wait = true; let calm = 0; let most = 0; let was = 1e9; const from = to; end ||= Date.now() + ms; await sleep(0);
    while (!over) {
      const n = left(true); most = Math.max(most, n);
      if (n || (!isMini && sliding())) { calm = 0; if (n && !el) open(); if (n) { L.set(from + (1 - from) * (1 - n / most)); if (!listed && !o.at) L.count(most - n, most); } if (was < 1e9 && n < was && Date.now() - t00 < LONG) end = Math.max(end, Date.now() + ms); was = n; } else if (++calm >= (isMini ? 3 : 2)) return;
      if (skipped || Date.now() >= end) { full = !n; if (n && !isMini) for (const i of document.images) if (!i.complete && !i.closest('.ld') && onScreen(i)) oldPic(i); return; } // 等不到了：这一次就用旧图，不再换回来，免得闪一下
      await sleep(n ? 60 : 24);
    }
  };
  Object.assign(L, {
    // 没下到：木牌上改成「没加载出来」，进度条换成按钮；返回 true 是再试一次
    fail: (must) => new Promise((ok) => {
      ending0 = true;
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
    // 等一批图，孩子点了「不等了」就提前结束
    wait: (p) => { wait = true; return Promise.race([p, new Promise((ok) => { skip = ok; })]).finally(() => { skip = null; wait = false; }); },
    set: (f) => { if (f >= 0.1) end ||= Date.now() + ms; to = Math.max(to, Math.min(1, f)); },
    // 代码到了：从这里开始算 LIMIT。还能等多久
    again: () => { listed = true; end = Date.now() + ms; },
    clock: () => { end ||= Date.now() + ms; return Math.max(0, end - Date.now()); },
    done: (fn) => {
      if (over || ending) return; ending = true;
      settle().then(() => {
        if (over) { fn?.(); return; } if (!el) { quit(); fn?.(); return; }
        clearInterval(iv); if (full) at = 1; draw(); // 没等齐就放行的，条不假装走完。出来了就至少看得清一眼，别闪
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
      if (imgs) { const all = await ld.wait(waitImgs(imgs(m) || [], { ms: Math.min(ms, ld.clock()), onStep: (f, n, all) => { ld.set(0.1 + f * 0.86); ld.count(n, all); } })); if (all) ld.again(); }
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
  const real = (i) => [...i.parentElement.querySelectorAll('source')].find((x) => window.matchMedia(x.media).matches)?.getAttribute('srcset') || i.getAttribute('src'); // <picture>：等真的会放出来的那张，不多下一张
  const urls = [...root.querySelectorAll(sel)].map(real).filter((u) => u && u.startsWith(P)).slice(0, 24);
  withLoad(kind, () => Promise.resolve(), { imgs: () => urls, delay: first ? 0 : 120, ...o });
}
// 加载页自己的画先下好，不然加载页自己也要等。只先下公用的和天天进的：别的画多半就是刚点的那张海报，已经在手机上了
export const warmLoad = () => waitImgs([loadBg(), ...['page', 'battle', 'study', 'play'].map((k) => urlOf(LOADS[k][2]))]);
