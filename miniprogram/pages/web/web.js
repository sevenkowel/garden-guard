// 唯一的页面：把网页版界面（web/app.js，在迷你 DOM 里运行）渲染出来，并把点击、输入转成网页事件
import { document, globals, onDomChange, setScrollY, fireWindowEvent, setRects, setScrollIntoViewHook, nav, flushRaf, setRafPump } from '../../dom/bom.js';
import { elementByUid, resetUidMap, makeEvent, Element } from '../../dom/dom.js';
import { build, diff, compact, setRedraw, allImages, HSCROLL } from '../../dom/render.js';
import { loadGameFonts, svgStat, remoteImage, apiBase, camHub, land, idlePacks, packStat, spStat, cover } from '../../platform.js';

import { bootArt } from '../../web/door.js';

const [bt, bp, bh] = bootArt();
let started = false;
// 性能记录（2026-12-03）：getApp().perf = { boot: 启动时加载网页代码花了几毫秒, flushes: 最近 60 次重画 [算树, 比较, 发给界面到画完, 改了几处] }
// cvFix：对战画布自检发现位置不对、重新放画布的记录（最近 20 次）
// whole：整棵树重发了几次（12-27；刚打开那一次算 1，再多就是有哪一下改动太散、整页重建了，会卡）；sub：改动太多、只整块换了几棵子树的次数
// packs：空闲时预先下好的分包；sp：手机上存的图片一共多大、这次打开清掉了几张（platform.js）
const perf = { boot: 0, flushes: [], svg: svgStat, cvFix: [], whole: 0, sub: 0, packs: packStat, sp: spStat };
try { getApp().perf = perf; } catch (e) { /* 还没有 App */ }

Page({
  // bt、bp、bh：启动画面的时间（早上、白天、傍晚、夜里）、门和小园丁（和网页的 js/door.js 一样），手机上存过的直接读本地文件
  data: { bt, bp: remoteImage(apiBase + bp), bh: remoteImage(apiBase + bh), camv: null, r: null, img: {}, hs: '', nav: nav.css, nt: true, lock: false, ori: 'portrait' },

  onLoad() {
    camHub.page = this; land.hold = false;
    this.cvTimer = setInterval(() => this.checkCanvas(), 2000);
    this.prev = null;
    this.setData({ img: allImages() }); // 页面重新创建（reLaunch）时，之前转好的图片也要给新页面
    // 12-13：导航栏铺顶栏木板（ui/topwood，和网页版顶栏同一张图）；手机上存过的就读本地文件
    this.setData({ nbg: [remoteImage(`${apiBase}/sprites/ui/topwood.webp`)] });
    this.canvases = new Map();
    this.offDom = onDomChange(() => this.flush());
    // 私有图片下载好了要重画：短时间里好几张一起好，只画一次
    setRedraw(() => { clearTimeout(this.redrawTimer); this.redrawTimer = setTimeout(() => this.flush(), 50); });
    setScrollIntoViewHook((el) => {
      wx.createSelectorQuery().selectViewport().scrollOffset().select(`#n${el._ri}`).boundingClientRect().exec((res) => {
        const [vp, r] = res;
        if (vp && r) wx.pageScrollTo({ scrollTop: Math.max(0, vp.scrollTop + r.top - 120), duration: 200 });
      });
    });
    if (!started) {
      started = true;
      loadGameFonts(); // 拆好的小字体包，存在手机上（platform.js）
      const t0 = Date.now();
      require('../../web/app.js');
      perf.boot = Date.now() - t0;
    }
    this.flush();
  },

  flush() {
    if (this.dead) return;
    const t0 = Date.now();
    const { tree, map, imgs } = build(document.body);
    const t1 = Date.now();
    resetUidMap(map);
    this.uidMap = map;
    const raw = diff(this.prev, tree, 'r');
    const patch = compact(raw, tree);
    if ('r' in patch) perf.whole++; else if (patch !== raw) perf.sub++;
    this.prev = tree;
    for (const k in imgs) patch[`img.${k}`] = imgs[k];
    const hs = document.documentElement._style ? document.documentElement.style.cssText : '';
    if (hs !== this.data.hs) patch.hs = hs;
    // 导航栏：顶栏（头像 / 阳光 / 设置）没显示的页面，显示小程序名字
    const tb = document.getElementById('topbar');
    const nt = !tb || tb.hidden;
    if (nt !== this.data.nt) patch.nt = nt;
    if (nav.css !== this.data.nav) patch.nav = nav.css;
    // 铺满一屏的页面（花园、收藏屋、门口）：整页锁住，手指划不动
    const v = document.getElementById('view'); const lock = !!v && [...v.children].some((e) => /^(rm|hm-scene|dr)( |$)/.test(e.getAttribute('class') || ''));
    if (lock !== this.data.lock) patch.lock = lock;
    const n = Object.keys(patch).length; const t2 = Date.now();
    if (n) this.setData(patch, () => { perf.flushes.push([t1 - t0, t2 - t1, Date.now() - t2, n]); if (perf.flushes.length > 60) perf.flushes.shift(); this.afterRender(); idlePacks(() => document.hidden); /* 首页画出来了：过 3 秒开始预先下其余分包（只会开始一次） */ });
  },

  // 渲染完：接上画布；量一下需要尺寸的元素（冒险地图、战斗场地等）
  // uidMap 的键是位置编号（render.js），同一个位置可能换成了另一个画布元素：按元素对，不对就重接
  afterRender() {
    for (const [ri, c] of this.canvases) if (this.uidMap.get(ri) !== c.el) { c.stop = true; this.canvases.delete(ri); }
    for (const [ri, el] of this.uidMap) {
      if (el.localName === 'canvas' && !this.canvases.has(ri)) this.attachCanvas(ri, el);
    }
    clearTimeout(this.measureTimer);
    this.measureTimer = setTimeout(() => this.measure(), 60);
    this.centerActive();
  },

  // 横向滚动的一排（分类胶囊、皮肤系列、家长中心导航）：选中项变了就滚到中间（网页版 app.js 的 revealActive）
  centerActive() {
    this.hsActive ||= new Map();
    const seen = new Set();
    for (const [uid, el] of this.uidMap) {
      if (el.localName !== 'div' || !HSCROLL.test(el.getAttribute('class') || '')) continue;
      seen.add(uid);
      const a = el.querySelector('button.on, button.active, button.sel, button[aria-selected="true"]');
      if (!a) continue;
      const known = this.hsActive.has(uid);
      if (this.hsActive.get(uid) === a._ri) continue; // 选中项没变：留在孩子自己滑到的位置
      this.hsActive.set(uid, a._ri);
      wx.createSelectorQuery()
        .select(`#hs${uid}`).fields({ node: true, rect: true, size: true, scrollOffset: true })
        .select(`#n${a._ri}`).boundingClientRect()
        .exec(([row, r]) => {
          if (!row || !r || !row.node || !row.node.scrollTo) return;
          if (r.left >= row.left + 4 && r.right <= row.left + row.width - 4 && known) return; // 已经整个看得见
          const left = Math.max(0, row.scrollLeft + (r.left - row.left) - (row.width - r.width) / 2);
          row.node.scrollTo({ left, animated: known });
        });
    }
    for (const uid of this.hsActive.keys()) if (!seen.has(uid)) this.hsActive.delete(uid);
  },

  // done：量完叫一声（platform.js 的 setLand 等着用新尺寸）
  measure(done) {
    wx.createSelectorQuery().selectAll('.mm').fields({ dataset: true, rect: true, size: true }).exec((res) => {
      const list = res[0] || [];
      const rects = new Map();
      let changed = false;
      this.lastRects ||= new Map();
      for (const r of list) {
        // 小程序节点上的编号是位置编号，网页那边按元素自己的 uid 查尺寸
        const el = this.uidMap && this.uidMap.get(Number(r.dataset.i));
        if (!el) continue;
        const v = { left: r.left, top: r.top, width: r.width, height: r.height };
        const o = this.lastRects.get(el.uid);
        if (!o || Math.abs(o.width - v.width) > 1 || Math.abs(o.height - v.height) > 1) changed = true;
        rects.set(el.uid, v);
        this.lastRects.set(el.uid, v);
      }
      setRects(rects);
      if (changed) fireWindowEvent('resize');
      done?.();
    });
  },

  attachCanvas(uid, el) {
    const entry = { stop: false, el };
    this.canvases.set(uid, entry);
    wx.createSelectorQuery().select(`#cv${uid}`).fields({ node: true, size: true }).exec((res) => {
      const node = res[0] && res[0].node;
      if (!node || entry.stop) return;
      const ctx = node.getContext('2d');
      entry.last = -1; // 现在贴着的是第几帧；-2 = 被加载页擦掉了
      setRafPump(entry, true);
      const loop = () => {
        if (entry.stop) { setRafPump(entry, false); return; }
        // 12-12 夜：先跑网页那边排着的 requestAnimationFrame（游戏算一步、画进离屏画布），紧接着贴上来：同一帧里算完就显示
        flushRaf(entry);
        // 画布可能是原生层，盖在加载页上面：加载页出来时先擦干净，不往上贴（12-27）
        if (cover.up) { if (entry.last !== -2) { entry.last = -2; ctx.clearRect(0, 0, node.width, node.height); } } else if (el._off && el._frame !== entry.last) {
          entry.last = el._frame;
          if (node.width !== el.width) node.width = el.width;
          if (node.height !== el.height) node.height = el.height;
          ctx.clearRect(0, 0, node.width, node.height);
          try { ctx.drawImage(el._off, 0, 0, node.width, node.height); } catch (e) { /* 画布还没准备好 */ }
        }
        node.requestAnimationFrame(loop);
      };
      loop();
    });
  },

  // ---------- 事件 ----------

  // 长按（2026-12-02 棋局拖棋子；12-07 起棋局、对战画布都是长按看卡）：在按住的元素上发 longpress；之后手指移动、抬起 → window 上发 dragmove / dragend
  // 网页那边处理了 longpress（event.preventDefault()）才进入拖动状态，不然手指移动照常只是滚动
  lp(e) {
    // 12-17：每个节点都绑了 bindlongpress，长按会从最里面一层层冒上来，每层都调一次 lp。
    // 只认最里面那一下（同一次长按 timeStamp 一样），不然网页那边收到好几次 longpress（选卡长按会叠开好几张卡片页）
    if (e.timeStamp === this.lpTs) return;
    this.lpTs = e.timeStamp;
    const el = this.el(e);
    if (!el) return;
    const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || {};
    let y = t.clientY || 0;
    // 画布（对战长按看植物）：和 tap 一样，页面滚下去以后开发者工具里 clientY 带着滚动，减掉
    const sy = this.scrollTop || 0;
    if (el.localName === 'canvas' && sy > 0 && t.pageY != null && t.clientY === t.pageY) y = t.pageY - sy;
    const ev = makeEvent('longpress', { bubbles: true, clientX: t.clientX || 0, clientY: y });
    el.dispatchEvent(ev);
    this.dragging = ev.defaultPrevented;
  },
  // 按下：记住按在哪个元素上（e.target 是最里面那个节点，文字节点没有编号就往上找不到，算了）
  tdown(e) {
    const t = (e.touches && e.touches[0]) || {};
    const i = e.target && e.target.dataset && e.target.dataset.i;
    this.touch0 = i ? { i: Number(i), x: t.clientX || 0, y: t.clientY || 0, fired: false } : null;
  },
  tm(e) {
    // 还没在拖：手指滑出 8 像素，就在按下的元素上发一次 touchdrag（棋局用它拿起棋子；没人接就当普通滑动）
    if (!this.dragging && this.touch0 && !this.touch0.fired) {
      const t = (e.touches && e.touches[0]) || {};
      if (Math.hypot((t.clientX || 0) - this.touch0.x, (t.clientY || 0) - this.touch0.y) > 8) {
        this.touch0.fired = true;
        const el = elementByUid(this.touch0.i);
        if (el) { const ev = makeEvent('touchdrag', { bubbles: true, clientX: t.clientX || 0, clientY: t.clientY || 0 }); el.dispatchEvent(ev); this.dragging = ev.defaultPrevented; }
      }
    }
    if (!this.dragging) return;
    const t = (e.touches && e.touches[0]) || {};
    const now = Date.now();
    if (now - (this.dragT || 0) < 32) return; // 一秒最多 30 次
    this.dragT = now;
    fireWindowEvent('dragmove', { clientX: t.clientX || 0, clientY: t.clientY || 0 });
  },
  te(e) {
    this.touch0 = null;
    if (!this.dragging) return;
    this.dragging = false;
    const t = (e.changedTouches && e.changedTouches[0]) || {};
    fireWindowEvent('dragend', { clientX: t.clientX || 0, clientY: t.clientY || 0 });
  },


  // 画布自己接手指（12-22 花园行动：左手摇杆右手开火，几根手指一起按）：写了 data-touch 的画布，按下、移动、抬起都发 mtouch，带手指编号；页面不跟着滚
  mt(e) {
    const el = this.el(e); if (!el) return;
    const phase = e.type === 'touchstart' ? 'down' : e.type === 'touchmove' ? 'move' : 'up';
    for (const t of e.changedTouches || []) el.dispatchEvent(makeEvent('mtouch', { clientX: t.clientX ?? t.x ?? 0, clientY: t.clientY ?? t.y ?? 0, detail: { id: t.identifier || 0, phase } }));
  },

  el(e) { return elementByUid(Number(e.currentTarget.dataset.i)); },

  fire(el, type) { el.dispatchEvent(makeEvent(type, { bubbles: true })); },

  tap(e) {
    const el = this.el(e);
    if (!el) return;
    // 第一次点屏幕：网页版在这时加载音效
    const pd = document._listeners.pointerdown;
    if (pd && pd.length) document.dispatchEvent(makeEvent('pointerdown'));
    // 禁用的按钮里面点了也不算
    if (el.closest('button[disabled], [disabled] button, fieldset[disabled]') || (el.localName === 'input' && el.disabled)) return;
    if (el.localName === 'input' && (el.type === 'checkbox' || el.type === 'radio')) { this.toggle(el); return; }
    if (el.localName === 'input' && el.type === 'file') { this.chooseFile(el); return; }
    // 画布：带上点的位置（对战里在战场上点坑、点 ✓ ✗ 要用）
    if (el.localName === 'canvas' || el.closest('[data-xy]')) {
      const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]) || {};
      const x = t.clientX != null ? t.clientX : (e.detail && e.detail.x) || 0;
      let y = t.clientY != null ? t.clientY : (e.detail && e.detail.y) || 0;
      // 页面滚下去以后，开发者工具里点的 clientY 和 pageY 一样（把滚动也算进去了）：减掉滚动，换回屏幕上的位置
      const sy = this.scrollTop || 0;
      if (sy > 0 && t.pageY != null && t.clientY === t.pageY) y = t.pageY - sy;
      el.dispatchEvent(makeEvent('click', { bubbles: true, clientX: x, clientY: y }));
      return;
    }
    const label = el.closest('label');
    if (label) {
      const ctl = label.getAttribute('for') ? document.getElementById(label.getAttribute('for')) : label.querySelector('input');
      if (ctl && ctl !== el && ctl.localName === 'input' && (ctl.type === 'checkbox' || ctl.type === 'radio')) { el.click(); this.toggle(ctl); return; }
      if (ctl && ctl.localName === 'input' && ctl.type === 'file' && !ctl.disabled) { this.chooseFile(ctl); return; } // 选图框藏在按钮里的（传卷子、商店换图片）
    }
    const summary = el.closest('summary');
    el.click();
    if (summary && summary.parentNode && summary.parentNode.localName === 'details') {
      const d = summary.parentNode;
      d.open = !d.open;
      d.dispatchEvent(makeEvent('toggle'));
    }
  },

  toggle(el) {
    if (el.type === 'radio') el.checked = true; else el.checked = !el.checked;
    el.click();
    this.fire(el, 'input');
    this.fire(el, 'change');
  },

  chooseFile(el) {
    const accept = el.getAttribute('accept') || '';
    this.fire(el, 'click'); // 和网页一样：先有 click（家长中心靠它知道要去相册了，别自动锁）
    const fail = () => this.fire(el, 'cancel');
    const done = (path, name, type, size) => {
      const F = globals.File;
      el._files = [new F([], name, { type, _path: path })];
      el._files[0].size = size || 0;
      this.fire(el, 'change');
    };
    if (/image/.test(accept)) {
      wx.chooseMedia({ count: 1, mediaType: ['image'], sizeType: [el.hasAttribute('data-full') ? 'original' : 'compressed'], fail, success: (r) => { const f = r.tempFiles[0]; done(f.tempFilePath, 'image.jpg', 'image/jpeg', f.size); } });
    } else {
      wx.chooseMessageFile({ count: 1, type: 'file', fail, success: (r) => { const f = r.tempFiles[0]; done(f.path, f.name, /\.json$/i.test(f.name) ? 'application/json' : '', f.size); } });
    }
  },

  inp(e) {
    const el = this.el(e);
    if (!el) return;
    el._value = e.detail.value; // 直接改值，不触发重画，免得光标乱跳
    this.fire(el, 'input');
  },
  chg(e) { const el = this.el(e); if (el) this.fire(el, 'change'); },
  pick(e) {
    const el = this.el(e);
    if (!el) return;
    const opt = el.querySelectorAll('option')[Number(e.detail.value)];
    if (opt) el.value = opt.value;
    this.fire(el, 'input');
    this.fire(el, 'change');
  },
  date(e) { const el = this.el(e); if (!el) return; el.value = e.detail.value; this.fire(el, 'input'); this.fire(el, 'change'); },

  // 摄像头（12-23）：<camera> 的三个事件交给正在用的人（learn/motion/cam.js）
  camReady() { if (camHub.user) camHub.user.camReady(); },
  camError(e) { if (camHub.user) camHub.user.camError(e); },
  camStop() { if (camHub.user) camHub.user.camStop(); },

  // ---------- 页面生命周期 → 网页事件 ----------

  onPageScroll(e) { if (land.hold) return; this.scrollTop = e.scrollTop; setScrollY(e.scrollTop); },
  // 滑到底（卡册接着加载下一批，网页版那边听 window 的 reachbottom）
  onReachBottom() { fireWindowEvent('reachbottom'); },
  onShow() { if (document.hidden) { document.hidden = false; document.visibilityState = 'visible'; document.dispatchEvent(makeEvent('visibilitychange')); fireWindowEvent('focus'); } },
  // 页面被关掉（reLaunch 等）：旧页面别再收改动，不然新转好的图片会被旧页面领走
  onUnload() { if (camHub.page === this) camHub.page = null; if (this.offDom) this.offDom(); this.dead = true; clearInterval(this.cvTimer); },
  // 对战画布自检（2026-12-07）：量一下画布和战场区域的真实位置，对不上就把画布拆下来重新放一次，记进 getApp().perf.cvFix
  // 12-06 见过对战里画布整体往下掉一截、盖住底栏、点不中坑，开发者工具里没复现出来
  checkCanvas() {
    if (this.dead) return;
    // 12-13：不在对战里就不用全树找画布（以前每 2 秒找一次）
    if (document.body.dataset.exercising !== '1') return;
    const cv = document.querySelector('.battle-arena canvas.game');
    const box = cv && cv.parentNode;
    if (!cv || cv._ri == null || !box || box._ri == null) return;
    wx.createSelectorQuery().select(`#cv${cv._ri}`).boundingClientRect().select(`#n${box._ri}`).boundingClientRect().exec((res) => {
      const [a, b] = res || [];
      if (!a || !b || this.dead) return;
      const off = Math.max(Math.abs(a.top - b.top), Math.abs(a.bottom - b.bottom), Math.abs(a.left - b.left), Math.abs(a.right - b.right));
      if (off <= 3) return;
      // 同一块画布最多重放 2 次：再对不上说明是样式本身的问题，一直重放只会每 2 秒闪一下
      cv._reseats = (cv._reseats || 0) + 1;
      if (cv._reseats > 2) { if (cv._reseats === 3) console.warn('[画布自检] 重放 2 次还是对不上，不再重放'); return; }
      perf.cvFix.push({ t: Date.now(), cv: [a.top, a.bottom, a.left, a.right], box: [b.top, b.bottom, b.left, b.right], sy: this.scrollTop || 0 });
      if (perf.cvFix.length > 20) perf.cvFix.shift();
      console.warn('[画布自检] 画布位置和战场对不上，重新放一次', JSON.stringify(perf.cvFix[perf.cvFix.length - 1]));
      cv._reseat = true; // render.js：这次先不画画布，下次再接回来（等于新建一个画布，按现在的位置放）
      this.flush();
      setTimeout(() => { this.flush(); fireWindowEvent('resize'); }, 80);
    });
  },

  onHide() { document.hidden = true; document.visibilityState = 'hidden'; document.dispatchEvent(makeEvent('visibilitychange')); },
  onResize(res) {
    if (land.hold) { land.size = res && res.size; for (const ms of [0, 160, 500]) setTimeout(() => { if (!this.dead) this.measure(); }, ms); return; } // 横过来了：只重新量画布，有的手机量早了还是老尺寸，多量两次
    if (nav.css !== this.data.nav) this.setData({ nav: nav.css }); fireWindowEvent('resize');
  },
});
