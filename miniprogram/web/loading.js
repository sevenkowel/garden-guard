// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, Image } from '../dom/globals.js';
// 公用加载页（2026-12-25）：花园背景 + 石台上的角色 + 木牌 + 木槽进度条。所有要等的地方都用它，只换角色和两句话（LOADS）。
// 三种样子：整屏（进游戏、进大页面）、mini（弹框类：只有中间一块，后面的页面不变色）、loadBlock（页面里那一块还没好时放着）

import { ownArt } from './redraw.js';
const P = '/sprites/';
// [大字, 小字, 角色图]；角色也可以由 pic 传进来（图片地址，或 plantArt 那种一段 HTML）
export const LOADS = {
  boot: ['小园丁', '花园开门啦', `${P}plants/sunflower.webp`],
  page: ['马上就好', '正在摆东西', `${P}plants/sunflower.webp`],
  battle: ['正在进入战场', '植物们在排队', `${P}plants/pea.webp`],
  adv: ['冒险出发', '先活动活动手脚', `${P}plants/pea.webp`],
  sport: ['准备运动', '站到宽一点的地方', `${P}plants/pea.webp`],
  dg: ['走进地下城', '带好装备，跟紧队友', `${P}dungeon/hero_boy_idle.webp`],
  tower: ['开始爬塔', '一层比一层高', `${P}dungeon/hero_boy_idle.webp`],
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

// 图下好了没有：onStep(好了几张 / 一共)。最多等 ms；坏的图也算好了，不能把孩子卡在加载页
const got = new Set(); // 这次打开里下好过的，不再问
export function waitImgs(urls, { ms = 6000, onStep } = {}) {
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

// 打开加载页。delay：过这么久还没好才出现（很快就好的不闪一下）；返回 { set(0~1), done(换好页面的函数) }
export function startLoad(kind, { delay = 0, mini = false, ...o } = {}) {
  let el = null; let bar = null; let iv = 0; let born = 0; let over = false; let to = 0.08; let at = 0.06; let shown = -1;
  const draw = () => { const v = Math.round(at * 100); if (v !== shown && bar) { shown = v; bar.style.width = `${v}%`; } };
  const open = () => {
    if (over) return; born = Date.now(); el = document.createElement('div'); el.className = mini ? 'ld ld-mini' : 'ld';
    el.innerHTML = `${mini ? '' : `<img class="ld-bg" data-fill="cover" src="${P}${wideNow() ? 'base/bg_landscape' : 'ui/ob_bg'}.webp" alt="" draggable="false">`}${inner(kind, o)}`;
    document.body.append(el); bar = el.querySelector('.ld-fill'); draw();
    // 进度没动时自己慢慢往前爬，不会像卡住
    iv = setInterval(() => { to = Math.min(0.92, to + 0.004); at = Math.min(to, at + Math.max(0.008, (to - at) * 0.3)); draw(); }, 120);
  };
  let timer = delay ? setTimeout(open, delay) : 0; if (!delay) open();
  return {
    // 没下到：木牌上改成「没加载出来」，进度条换成按钮；返回 true 是再试一次
    fail: (must) => new Promise((ok) => {
      clearTimeout(timer); if (!el) open(); clearInterval(iv); const box = el.querySelector('.ld-box'); box.classList.add('ld-bad');
      box.querySelector('.ld-t').textContent = '没加载出来'; box.querySelector('.ld-s').textContent = '看看网络，再试一次';
      const row = document.createElement('div'); row.className = 'ld-btns'; row.innerHTML = `<button class="btn big block sun" data-ld="1">再试一次</button>${must ? '' : '<button class="btn block ghost" data-ld="0">先不去了</button>'}`; box.append(row);
      row.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return; const again = b.dataset.ld === '1';
        if (again) { el.remove(); el = null; to = 0.08; at = 0.06; shown = -1; open(); }
        ok(again);
      });
    }),
    set: (f) => { to = Math.max(to, Math.min(0.97, f)); },
    done: (fn) => {
      if (over) return; over = true; clearTimeout(timer); clearInterval(iv); if (!el) { fn?.(); return; }
      at = 1; draw(); // 出来了就至少看得清一眼，别闪
      setTimeout(() => { fn?.(); el.classList.add('ld-out'); setTimeout(() => el.remove(), 240); }, Math.max(200, 420 - (Date.now() - born)));
    },
  };
}
// 等一件事（多半是 import）做完再继续；imgs(结果)：还要等哪些图。返回那件事的结果
// 没下到（2.30）：就在加载页上写清楚，给「再试一次」，点了重新下；点「先不去了」才往外抛（e.quit），调用的地方不用再弹提示。
//   quiet：平时不出现加载页，只有没下到时才出来；must：没有别的地方可退（第一次建档），只有「再试一次」
export async function withLoad(kind, job, { imgs, ms, delay = 160, quiet = false, must = false, ...o } = {}) {
  const ld = startLoad(kind, { delay: quiet ? 1e9 : delay, ...o });
  for (;;) {
    try {
      const m = await job(); ld.set(0.4);
      if (imgs) await waitImgs(imgs(m) || [], { ms, onStep: (f) => ld.set(0.4 + f * 0.55) });
      ld.done(); return m;
    } catch (e) {
      console.error(e); if (await ld.fail(must)) continue;
      ld.done(); throw Object.assign(new Error('先不去了'), { quit: true });
    }
  }
}
// 一整页图多的（大厅、花园、收藏屋）：第一次进来图没下好就先盖着加载页，图齐了一起出来；进过的不再等
const seen = new Set();
export function pageLoad(key, kind, root, sel, o = {}) {
  if (seen.has(key) || !root) return; const first = !seen.size; seen.add(key); // 打开后的第一页：接着启动画面，不留空当
  const urls = [...root.querySelectorAll(sel)].map((i) => i.getAttribute('src')).filter((u) => u && u.startsWith(P)).slice(0, 24);
  if (urls.length) withLoad(kind, () => Promise.resolve(), { imgs: () => urls, ms: 5000, delay: first ? 0 : 120, ...o });
}
// 加载页自己的图先下好，不然加载页自己也要等；地下城的主角按男孩女孩换
export const warmLoad = () => waitImgs([`${P}${wideNow() ? 'base/bg_landscape' : 'ui/ob_bg'}.webp`, `${P}ui/ob_stage.webp`, `${P}base/ui_sign_big.webp`, `${P}ui/tg_track.webp`, ...Object.values(LOADS).map((x) => x[2])]);
