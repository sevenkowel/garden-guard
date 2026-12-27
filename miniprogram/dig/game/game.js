// 青青世界（12-26）：真 3D 挖墙 + 坐车 + 盖房子。入口在游戏大厅（web 里的 learn/dig-gate.js 把进度、局数放在 getApp().dig）；扫开发码直接进的没有它，当试玩，不限时
// 这里只管画布、手指、按钮；玩法和画面在 dig/lib（sync-core.sh 从 public/js/dig 复制，别手改），网页版的外壳是 public/js/dig/web.js
import { open, tick, hud, S, cam, pack, PICKS, atlas, worldNow, tapMap, zoomStep, lockView, jump, jumpUp, free, slim, lost } from '../lib/main.js';
import { act } from '../lib/play.js';
import { down, move, lift, only, knob } from '../lib/touch.js';
import { wakeSound, closeSound, volume, setVolume } from '../lib/sound.js';
const KEY = 'dig-save-1', LOG = 'dig-exit';
// 每次怎么退出的记一笔，只存在这台手机上：没有正常退出的，开发版下次打开时写在加载页上，方便查是哪儿崩的
const dev = () => { try { return wx.getAccountInfoSync().miniProgram.envVersion === 'develop'; } catch (e) { return false; } }; const readLog = () => { try { return wx.getStorageSync(LOG) || null; } catch (e) { return null; } };
Page({
  data: { ready: false, p: 4, err: '', L: 14, T: 8, R: 110, jx: 0, jy: 0, picks: [...PICKS, 'dig'], h: {}, map: null, guard: false, ask: false, end: null, old: '' },
  onLoad() { const o = getApp().dig; if (o) { this.o = o; this.setData({ pic: o.pic, tip: o.tip }); }
    const l = readLog(); if (l && (!l.how || l.how === '返回重试') && dev()) this.setData({ old: `上次没有正常退出：玩了 ${Math.round(l.s / 60)} 分钟，在${l.at}，每帧 ${l.ms} 毫秒${l.low ? `，内存不够 ${l.low} 次` : ''}${l.err ? `，${l.err}` : ''}` });
    this.low = 0; this.onLow = () => { this.low++; this.note(''); if (this.data.ready) { slim(); this.shrink(); } }; if (wx.onMemoryWarning) wx.onMemoryWarning(this.onLow); },
  note(how) { if (!this.t0) return; try { wx.setStorageSync(LOG, { how, s: Math.round((Date.now() - this.t0) / 1000), at: (this.data.end ? '牌子上 ' : '') + (S.ride ? `坐${S.ride.id}` : ['地面', '天上', '地下'][S.k < 270 ? 0 : S.k < 425 ? 1 : 2] + ` ${Math.round(S.x)},${Math.round(S.k)}`), ms: Math.round(getApp().digMs || 0), low: this.low, err: this.bug || '' }); } catch (e) { /* 记不下就算了 */ } },
  shrink() { if (this.scale <= 1) return; this.scale = Math.max(1, this.scale * 0.8); this.cv.width = Math.round(this.w * this.scale); this.cv.height = Math.round(this.h * this.scale); },
  onReady() { this.find(0); },
  // 手机转成横屏要一小会儿：等画布真的横过来再量；一直没转的就按竖屏玩
  find(n) {
    wx.createSelectorQuery().select('#cv').fields({ node: true, size: true }).exec((r) => {
      if (this.gone) return; const q = r && r[0];
      if (!q || !q.node || (q.width < q.height && n < 20)) { if (n < 40) setTimeout(() => this.find(n + 1), 80); else this.setData({ err: '这台手机打不开 3D 画面' }); return; }
      this.cv = q.node; this.size(q.width, q.height); this.boot();
    });
  },
  size(w, h) {
    const I = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync(), land = w > h; let cap = null; try { cap = wx.getMenuButtonBoundingClientRect(); } catch (e) { /* 没有胶囊 */ }
    this.w = w; this.h = h; this.scale = this.scale || Math.min(2, I.pixelRatio || 2); this.cv.width = Math.round(w * this.scale); this.cv.height = Math.round(h * this.scale); cam.up = !land;
    const sa = I.safeArea || {}, ok = cap && cap.width && cap.left > 0 && cap.right <= w + 1; const L = Math.max(14, land ? Math.max(sa.left || 0, w - (sa.right || w)) : 14); // 刘海可能在左也可能在右，两边都让
    this.setData({ L, land, nar: w < 790, T: land ? 10 : ok ? cap.bottom + 8 : 50, R: land ? Math.max(ok ? w - cap.left + 10 : 110, L) : 10 });
  },
  onResize(e) { const s = e && e.size; if (this.cv && s && s.windowWidth) this.size(s.windowWidth, s.windowHeight); },
  boot() {
    const gl = this.cv.getContext('webgl', { antialias: false, alpha: false }); if (!gl) { this.setData({ err: '这台手机打不开 3D 画面' }); return; }
    let audio = null; try { audio = wx.createWebAudioContext && wx.createWebAudioContext(); } catch (e) { /* 没声音也能玩 */ }
    const o = this.o; let save = o ? o.save : null; if (!o) try { save = wx.getStorageSync(KEY) || null; } catch (e) { /* 读不到就从头玩 */ }
    const img = this.cv.createImage(); img.onerror = () => this.setData({ err: '图没有打开，退出去再进一次' });
    img.onload = () => { const it = open({ gl, canvas: wx.createOffscreenCanvas({ type: '2d', width: 40, height: 40 }), tiles: img, audio, save, ...(o || { learned: true }) });
      const go = () => { if (this.gone) return; let r; try { r = it.next(); } catch (e) { console.error(e); this.setData({ err: '没有打开，退出去再进一次' }); return; } if (r.done) { this.setData({ ready: true, guard: true }); this.t0 = Date.now(); this.note(''); if (o) o.start(); this.start(); } else { this.setData({ p: Math.round(r.value * 100) }); setTimeout(go); } }; go(); };
    img.src = '/dig/img/tiles.png';
  },
  start() { if (this.on || this.gone || !this.cv || this.hid) return; this.on = true; this.last = 0; this.slow = this.cnt = 0; const loop = () => { if (!this.on) return; this.raf = this.cv.requestAnimationFrame(loop); this.frame(); }; this.raf = this.cv.requestAnimationFrame(loop); },
  stop() { this.on = false; if (this.cv && this.raf) this.cv.cancelAnimationFrame(this.raf); },
  frame() {
    const t = Date.now(), ms = this.last ? t - this.last : 16; this.last = t; try { tick(Math.min(0.05, ms / 1000), this.cv.width, this.cv.height); } catch (e) { if (!this.bug) { console.error(e); this.bug = String(e && e.message).slice(0, 80); this.note(''); } }
    // 连着两秒都慢（不到 35 帧）就把画面缩小一档，宁可糊一点也别卡
    if (ms < 200) { this.slow += ms; if (++this.cnt >= 90) { const a = this.slow / this.cnt; getApp().digMs = a; if (a > 28) this.shrink(); this.slow = this.cnt = 0; } }
    if (t - (this.ht || 0) > 120) { this.ht = t; const h = hud(); if (h.bye && !this.data.end) { this.over('night'); } this.go = h.go; const s = JSON.stringify(h); if (s !== this.hs) { this.hs = s; const d = { h }; if (h.goal !== this.gl0) { this.gl0 = h.goal; d.gk = !this.data.gk; } this.setData(d); } }
    if (t - (this.lt || 0) > 1000) { this.lt = t; if (lost()) { this.again(); return; } } if (t - (this.st || 0) > 10000) { if (this.st) { this.save(); this.note(''); } this.st = t; }
  },
  save(end) { if (!this.data.ready) return; try { if (this.o) this.o.keep(pack(), S.rest, !!end); else wx.setStorage({ key: KEY, data: pack() }); } catch (e) { if (!this.bug) { console.error(e); this.bug = `存档 ${String(e && e.message).slice(0, 70)}`; } } }, // 存不下也不能挡住退出
  // 画面被手机收走了（切出去太久、内存紧张）：存好，重新打开这一页接着玩
  again() { if (this.redo || this.leaving) return; this.redo = true; this.note('画面被收走'); this.save(true); this.stop(); const o = this.o; if (o) { o.save = pack(); o.rest = S.rest; } const go = () => wx.redirectTo({ url: '/dig/game/game', fail: () => { this.redo = false; this.back('画面被收走'); } }); this.setData({ guard: false }, () => setTimeout(go, 80)); },
  // 左边是摇杆，右边拖着转；规则在 public/js/dig/touch.js
  ts(e) { if (!this.data.ready) return; wakeSound(); only((e.touches || e.changedTouches).map((q) => q.identifier)); for (const q of e.changedTouches) down(q.identifier, q.clientX, q.clientY, this.w, this.h); },
  tm(e) { for (const q of e.changedTouches) move(q.identifier, q.clientX, q.clientY); const t = Date.now(); if (t - (this.jt || 0) > 45) { this.jt = t; this.stick(); } },
  te(e) { for (const q of e.changedTouches) lift(q.identifier); this.stick(); },
  stick() { const jx = Math.round(knob.x * 28), jy = Math.round(knob.y * 28); if (jx !== this.data.jx || jy !== this.data.jy) this.setData({ jx, jy }); },
  // 跳：按下就跳，空中再按一次连跳，学会滑翔以后按住慢慢飘
  jd() { if (!this.data.ready) return; wakeSound(); jump(); }, ju() { jumpUp(); },
  // 镜头：拉近、拉远、锁住；锁住以后手指滑、捏都不动
  tapView(e) { if (!this.data.ready) return; const z = +e.currentTarget.dataset.z; wakeSound(); if (z) zoomStep(z); else lockView(); this.ht = 0; },
  // 地图：左边一列五片（从高到低），点一片右边铺满那一片；看地图时游戏停着，做完的地标点一下飞过去，没做的带路
  openMap() { lift(); this.stick(); S.pause = true; this.setData({ sk: '', vl: volume(), wn: Math.max(0, worldNow()), map: atlas() }); }, tapWorld(e) { this.setData({ wn: +e.currentTarget.dataset.w, sk: '' }); },
  // 按钮一律直接听手指：真手机上，外层截住了手指动作，微信就不发「点一下」（tap），地图上的地标、天黑的牌子都按不动
  b0(e) { const q = e.changedTouches[0]; this.bt = { i: q.identifier, x: q.clientX, y: q.clientY, f: e.currentTarget.dataset.f }; },
  b1(e) { const q = e.changedTouches[0], b = this.bt; this.bt = null; if (b && b.i === q.identifier && b.f === e.currentTarget.dataset.f && Math.hypot(q.clientX - b.x, q.clientY - b.y) < 30) this[b.f](e); },
  // 声音大小：和外面设置里的「音效」是同一个，点一下大一档，最大再点是关
  vol() { const n = (volume() + 1) % 5; wakeSound(); setVolume(n); if (this.o && this.o.setVol) this.o.setVol(n); this.setData({ vl: n }); },
  shutMap() { S.pause = false; this.setData({ map: null }); }, tapMark(e) { const { m, s } = e.currentTarget.dataset; if (s === 'far') { this.setData({ sk: '' }, () => this.setData({ sk: m })); return; } this.shutMap(); tapMap(m); },
  pick(e) { S.pick = e.currentTarget.dataset.p; this.ht = 0; }, // 右下角的「下来」按下就算：另一只手还按着摇杆时，微信不发「点一下」。「回家」「去学」要离开这儿，先问一句
  act() { if (this.data.end) return; if (this.go) this.over(this.go === 'learn' ? 'learn' : 'home'); else { act(); this.ht = 0; } }, noop() {},
  over(k) { lift(); this.stick(); S.pause = true; this.save(true); this.learn = k === 'learn'; this.setData({ map: null, ask: false, end: k === 'learn' ? { t: '去课堂学一学？', s: '学会了回来就能换大方锤，东西都存着', ok: '去学', no: '接着玩' } : { t: '天黑啦，这一局玩完了', s: '挖到的、盖好的都存着，下次接着玩', ok: '回花园', no: k === 'home' ? '再玩一会儿' : '' } }); },
  stay() { this.learn = false; S.pause = false; this.setData({ end: null }); this.ht = 0; },
  // 返回键就在地图键旁边，容易碰到：要点两下。地图开着时先关地图
  tapBack() { if (this.data.map) { this.shutMap(); return; } if (this.data.ask) { this.back('按返回'); return; } this.setData({ ask: true }); clearTimeout(this.at); this.at = setTimeout(() => { if (!this.gone) this.setData({ ask: false }); }, 3500); },
  goHome() { this.back(this.learn ? '去学' : '到点回家'); },
  // 手机自带的返回（从屏幕边往里滑、安卓返回键）：推摇杆时很容易滑出去，由 page-container 接住，不退出，只提醒点两下返回键
  held() { if (this.leaving || this.gone) return; if (this.data.end) { this.goHome(); return; } /* 牌子出来了还按手机的返回：就是想走 */ this.setData({ guard: false }, () => setTimeout(() => { if (!this.gone && !this.leaving) this.setData({ guard: true }); }, 60)); if (this.data.ready && !this.data.end) { this.setData({ ask: true }); clearTimeout(this.at); this.at = setTimeout(() => { if (!this.gone) this.setData({ ask: false }); }, 3500); } },
  back(how) { if (this.leaving) return; this.leaving = true; this.note(typeof how === 'string' ? how : '返回'); this.stop(); let n = 0; const out = () => wx.reLaunch({ url: '/pages/web/web' }); const go = () => { if (this.gone) return; if (++n > 1) { this.bug = `第 ${n - 1} 次返回没走成`; this.note('返回重试'); } if (n > 3 || getCurrentPages().length < 2) { out(); return; } wx.navigateBack({ fail: out }); setTimeout(go, 900); }; /* 有的手机上，那层拦返回的还没收好，第一次返回会被它吃掉：没走成就再来，不能停在这儿不动 */ if (this.data.guard) this.setData({ guard: false }, () => setTimeout(go, 80)); else go(); },
  onHide() { this.hid = true; this.save(true); if (!this.leaving) this.note('切到后台'); this.stop(); lift(); this.setData({ jx: 0, jy: 0 }); }, onShow() { this.hid = false; if (this.data.ready) { this.note(''); this.start(); wakeSound(); } },
  onUnload() { S.pause = false; lift(); if (!this.redo) this.save(true); this.gone = true; clearTimeout(this.at); this.stop(); if (this.t0) { const l = readLog(); if (l && !l.how) this.note('页面关了'); } if (wx.offMemoryWarning) wx.offMemoryWarning(this.onLow); closeSound(); free(); if (this.cv) { this.cv.width = this.cv.height = 1; this.cv = null; } const o = this.o; if (o && !this.redo) { getApp().dig = null; setTimeout(() => o.leave(this.learn), 60); } },
});
