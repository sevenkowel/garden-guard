// 小园丁习惯打卡（小程序）：界面和规则都是网页版的同一份代码（miniprogram/web/，从 public/js 同步），
// 由 miniprogram/dom/ 的迷你浏览器环境运行；pages/web 负责把它画出来
App({
  onLaunch() {
    // 有新版本（上传了新的体验版 / 发布了新版）：微信在后台下好以后马上重启换成新的。
    // 不加这个的话，手机第一次打开还是缓存里的旧版，要彻底关掉再开一次才是新的（2026-12-03）
    try {
      const um = wx.getUpdateManager();
      um.onUpdateReady(() => {
        wx.showModal({ title: '小园丁更新啦', content: '新版本已经准备好，马上换上。', showCancel: false, confirmText: '好的', complete: () => um.applyUpdate() });
      });
    } catch (e) { /* 老基础库没有 */ }
  },
});
