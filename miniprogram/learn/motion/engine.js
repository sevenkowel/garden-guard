// 摄像头 + 微信自带人体识别的引擎（2026-12-23 从试验页抽出来，真机上试准了）：打开、授权、收画面、认人、断了重连、说清楚哪里不行
// 前置 <camera> 每来一帧 → VKSession.detectBody 认出 23 个点 → 换成网页版的点（bench.js 的 toLm）→ this.pose(lm, now, lost)
// 只在手机上算：画面用完就丢，不上传、不保存（隐私指引里就是这么写的）
// 谁用：试验页 motion.js（混进 Page）、游戏里的 cam.js。用的人要有 data / setData，还可以写这些钩子：
//   pose(lm, now, lost) 认完一帧；locked() 开始倒数以后画面朝向就不再变；drop() 出错、被打断时收拾，返回要一起改的 data；
//   everySec() 每秒一次（里面要调 watch）；sound() 点按钮那一下叫醒声音；size(w, h) 画面多大；draw(a, lm) 画骨架；note(s) 记录
import { readAnchor, turnOf, toLm, Pace } from './bench.js';

// VKSession.start 的错误码（官方文档）
const VK_ERR = {
  104: ['没有同意用摄像头', '再点一次，在弹出的框里点「同意」'],
  112: ['隐私指引还没通过审核', '等小程序后台「用户隐私保护指引」审核通过，再来试'],
  1025: ['摄像头被微信停用了', '去小程序后台看隐私接口的状态'],
  2000002: ['这台手机不支持', '微信的人体识别在这台手机上用不了'], 2000004: ['这台手机不支持', '微信的人体识别在这台手机上用不了'],
  2000003: ['手机系统不支持', '升级手机系统或微信后再试'],
  2003000: ['识别没启动起来', '关掉别的正在用摄像头的程序，再试一次'],
  2003001: ['手机没让微信用摄像头', '去手机的「设置 → 微信」里打开摄像头'],
  2003002: ['没打开摄像头权限', '去小程序设置里打开'],
};
const call = (name, arg = {}) => new Promise((ok, no) => { wx[name]({ ...arg, success: ok, fail: no }); });
const codeOf = (e) => Number(e && (e.errno ?? e.errCode)) || 0;
const undeclared = (e) => codeOf(e) === 112 || /not declared/i.test((e && e.errMsg) || '');
// 手机系统没给微信摄像头：要去手机设置里开，小程序自己的权限页开不了
export const sysOff = (e) => { if (Number(e && e.errno) === 3 || /system permission/i.test((e && e.errMsg) || '')) return true; try { return wx.getAppAuthorizeSetting().cameraAuthorized === 'denied'; } catch (x) { return false; } };
export const base = () => { try { return (wx.getAppBaseInfo ? wx.getAppBaseInfo() : wx.getSystemInfoSync()).SDKVersion || ''; } catch (e) { return ''; } };
const newer = (v, need) => { const a = v.split('.').map(Number); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== need[i]) return (a[i] || 0) > need[i]; return true; };


export const CAM0 = { cam: false, camOn: false, live: false, opening: false, vkOk: false, err: '', errTip: '', needSet: '', hint: '', warn: false };
export const initCam = (o) => Object.assign(o, { seen: 0.3, turn: -1, votes: [], pace: new Pace(), sec: { cam: 0, det: 0, at: Date.now() }, sdk: base(), dead: false, hidden: false });

export const core = {
  awake() { try { wx.setKeepScreenOn({ keepScreenOn: true }); } catch (e) { /* 老版本没有 */ } }, // 离开微信再回来就失效，要重新说
  fail(err, errTip, needSet = '') {
    this.unlisten(); clearTimeout(this.camT); clearInterval(this.timer); this.closeVK(); this.remade = false;
    this.setData({ cam: false, camOn: false, live: false, opening: false, vkOk: false, err, errTip, needSet, ...(this.drop ? this.drop() : {}) }); this.note(`${err}｜${errTip}`);
  },
  // 全关掉（退出时）
  shut() { this.dead = true; this.unlisten(); clearTimeout(this.camT); clearInterval(this.timer); this.closeVK(); try { wx.setKeepScreenOn({ keepScreenOn: false }); } catch (e) { /* 老版本没有 */ } },
  sleep() { this.hidden = true; this.unlisten(); },
  back() {
    this.hidden = false; if (this.data.cam) { this.awake(); this.vkAt = this.camAt = Date.now(); } // 在后台的时间不算进等待
    if (this.data.camOn) this.listen();
  },

  // ---------- 打开 ----------
  async open() {
    if (this.data.opening) return;
    this.setData({ opening: true, err: '', needSet: '' });
    if (this.sound) this.sound(); // 点按钮时先把声音打开，后面才放得出来
    if (!wx.createVKSession || !newer(this.sdk, [2, 28, 0])) { this.fail('微信版本太低', '把微信升到最新，再来试'); return; }
    if (wx.requirePrivacyAuthorize) {
      try { await call('requirePrivacyAuthorize'); } catch (e) { const c = codeOf(e); const m = undeclared(e) ? VK_ERR[112] : VK_ERR[c] || VK_ERR[104]; this.note(`隐私授权 ${c} ${(e && e.errMsg) || ''}`); this.fail(m[0], m[1]); return; }
    }
    try { await call('authorize', { scope: 'scope.camera' }); } catch (e) {
      const c = codeOf(e); this.note(`摄像头授权 ${c} ${(e && e.errMsg) || ''}`);
      this.denied(e);
      return;
    }
    if (this.dead) return;
    this.awake();
    this.turn = -1; this.votes = []; this.pace = new Pace(); this.vkAt = this.camAt = Date.now(); this.camOk = false;
    this.setData({ cam: true, camOn: true, live: false, opening: false, hint: '正在准备识别…', warn: false });
    this.startVK();
    clearInterval(this.timer); this.timer = setInterval(() => this.everySec(), 1000);
  },
  // 没权限：分清是小程序没开，还是手机系统没给微信
  denied(e) {
    if (undeclared(e)) this.fail(...VK_ERR[112]);
    else if (sysOff(e) || this.setTried) this.fail(...VK_ERR[2003001], 'sys'); // 小程序里明明开着还是不行，就是手机系统没开
    else this.fail('没打开摄像头权限', '点下面的按钮，把「摄像头」打开', 'app');
  },
  openSet() {
    if (this.data.needSet === 'sys') { if (wx.openAppAuthorizeSetting) wx.openAppAuthorizeSetting({ fail: (e) => this.note(`打不开手机设置 ${(e && e.errMsg) || ''}`) }); return; }
    wx.openSetting({ success: (r) => { if (r.authSetting && r.authSetting['scope.camera']) { this.setTried = true; this.open(); } } });
  },

  startVK() {
    this.closeVK();
    let vk;
    try { vk = wx.createVKSession({ track: { body: { mode: 2 } } }); } catch (e) { this.fail('识别没启动起来', (e && (e.errMsg || e.message)) || ''); return; }
    this.vk = vk;
    vk.on('updateAnchors', (list) => { if (this.vk === vk) this.onBody(list && list[0]); });
    vk.on('removeAnchors', () => { if (this.vk === vk) this.onBody(null); });
    vk.start((code) => {
      if (this.vk !== vk || this.dead) return;
      if (code) { const m = VK_ERR[code] || ['识别没启动起来', `错误码 ${code}`]; this.note(`识别启动 ${code}`); this.fail(m[0], m[1], code === 2003001 ? 'sys' : code === 2003002 ? 'app' : ''); return; }
      this.note('识别已启动'); this.setData({ vkOk: true, ...(this.ready ? this.ready() : {}) });
    });
  },
  closeVK() { const vk = this.vk; this.vk = null; if (!vk) return; try { vk.stop && vk.stop(); } catch (e) { /* 没启动 */ } try { vk.destroy(); } catch (e) { /* 已经关了 */ } },

  camReady() { this.camOk = true; this.retried = false; this.listen(); },
  camError(e) { const m = (e.detail && e.detail.errMsg) || ''; if (/auth|deny|permission/i.test(m) || sysOff(e.detail)) this.denied(e.detail); else this.again('摄像头打不开', m || '关掉别的正在用摄像头的程序，再试一次'); },
  // 先重装一次，还不行再说打不开
  again(err, tip) { if (this.remade || !this.data.cam) { this.fail(err, tip); return; } this.remade = true; this.note(`${err}，重装一次`); this.remount(); },
  camStop() { this.note('摄像头被系统停了一下'); if (this.drop) this.setData(this.drop()); if (this.data.camOn) this.listen(); }, // 还是没画面的话，everySec 会说

  // ---------- 每一帧 ----------
  listen() {
    this.unlisten(); if (this.hidden || this.dead) return;
    this.frameAt = Date.now(); this.badAt = 0;
    try { this.ear = wx.createCameraContext().onCameraFrame((f) => this.onFrame(f)); this.ear.start({ fail: (e) => this.note(`取不到画面 ${(e && e.errMsg) || ''}`) }); } catch (e) { this.note(`取不到画面 ${(e && (e.errMsg || e.message)) || ''}`); }
  },
  unlisten() { try { this.ear && this.ear.stop(); } catch (e) { /* 已经停了 */ } this.ear = null; },

  onFrame(f) {
    if (!this.ear) return;
    const now = Date.now(); this.sec.cam++; this.frameAt = now; this.retried = false;
    if (f.width !== this.fw || f.height !== this.fh) { this.fw = f.width; this.fh = f.height; this.turn = -1; this.votes = []; if (this.size) this.size(f.width, f.height); }
    if (!this.data.live) { this.setTried = false; this.liveAt = now; this.setData({ live: true }); } else if (this.remade && now - this.liveAt > 10000) this.remade = false; // 好好地跑了 10 秒，下次断了还能再重装
    if (!this.vk || !this.data.vkOk) return;
    const can = this.pace.can(now); // 上一帧还没认完就跳过这帧，不排队
    if (!can) return;
    if (can === 'lost') this.onPose(null, now, true);
    if (!this.vk) return;
    this.pace.send(now);
    try { this.vk.detectBody({ frameBuffer: f.data.slice(0), width: f.width, height: f.height, scoreThreshold: this.locked() ? 0.3 : 0.5, sourceType: 0 }); this.badAt = 0; } catch (e) { this.pace.t = 0; this.bad = (e && (e.errMsg || e.message)) || ''; this.badAt ||= now; }
  },

  onBody(anchor) {
    const now = Date.now();
    if (!this.pace.reply(now)) return; // 迟到的回话：只记用了多久
    this.sec.det++; this.onPose(anchor, now);
  },

  onPose(anchor, now, lost = false) {
    const a = readAnchor(anchor, this.fw, this.fh); let lm = null;
    if (a) {
      this.px = a.px; this.np = a.n; const cs = a.p.filter(Boolean).map((q) => q.c); this.conf = [Math.min(...cs), Math.max(...cs)];
      // 画面朝哪边：按最近 9 帧里多数的来；开始倒数以后就不再变（弯腰、摔倒别当成画面转了）
      if (!this.locked() || this.turn < 0 || this.votes.length < 5) { // 玩到一半重开摄像头：方向还不知道，照样要认
        const v = turnOf(a.p, this.fw, this.fh, this.seen); if (v >= 0) { this.votes.push(v); if (this.votes.length > 9) this.votes.shift(); }
        const n = [0, 0, 0, 0]; for (const x of this.votes) n[x]++; if (this.votes.length) this.turn = n.indexOf(Math.max(...n));
      }
      const t = Math.max(0, this.turn);
      this.k = (t % 2 ? this.fh / this.fw : this.fw / this.fh) * 0.75;
      lm = toLm(a.p, this.fw, this.fh, t, this.locked() ? this.seen * 0.5 : this.seen); // 站好认准了以后放宽一半：蹲下、抬腿时腿会看不太清
    }
    if (this.draw) this.draw(a, lm);
    this.pose(lm, now, lost);
  },

  // 画面断了、识别一直报错：说清楚，别让孩子一直往后退
  watch(now) {
    if (!this.data.cam || this.hidden) return;
    if (!this.data.vkOk) { if (now - this.vkAt > 20000) this.fail('识别没启动起来', '等了 20 秒没反应，再试一次'); return; }
    if (this.badAt && now - this.badAt > 3000) { this.fail('识别出错', this.bad || '再试一次'); return; }
    if (!this.data.camOn) return;
    if (!this.camOk) { if (now - this.camAt > 15000) this.again('摄像头打不开', '关掉别的正在用摄像头的程序，再试一次'); return; }
    if (now - this.frameAt < 2500) return;
    if (this.retried) this.again('取不到摄像头画面', '关掉别的正在用摄像头的程序，再试一次'); else { this.retried = true; this.listen(); }
  },

  // 拆掉重装：画面大小只在摄像头刚装上时生效；打不开、没画面时也重装一次试试。微信要等上一个拆完才让装新的
  remount(ms = 600) {
    this.unlisten(); clearTimeout(this.camT); this.setData({ camOn: false, live: false }); this.pace.rest(Date.now()); this.retried = false;
    this.camT = setTimeout(() => { if (!this.dead && this.data.cam) { this.camAt = this.frameAt = Date.now(); this.camOk = false; this.setData({ camOn: true }); } }, ms);
  },
};
