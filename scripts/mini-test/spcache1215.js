// 12-15：图片缓存按张作废。第一次打开等图片存好、对上清单；然后假装服务器换了版本、其中一张图变了，
// 第二次打开应该只扔掉那一张，其余的改记成新版本号继续用
// node scripts/mini-test/spcache1215.js   （本机测试服务器 8788 要开着）
const { execSync } = require('child_process');
const { open } = require('./lib');
const KEY = 'garden-guard-sprite-cache2';
const stat = (t) => t.call((k) => { const x = wx.getStorageSync(k) || { files: {} }; const f = x.files || {}; const ks = Object.keys(f); return { v: x.v, n: ks.length, hashed: ks.filter((r) => f[r].includes(':')).length, sample: ks.slice(0, 2).map((r) => [r, f[r]]) }; }, KEY);
(async () => {
  let t = await open('spcache1215');
  await t.wait(45000); // 图片下完 + 20 秒后补拿清单
  const s1 = await stat(t);
  console.log('第一次打开', s1);
  const target = await t.call((k) => {
    const x = wx.getStorageSync(k); const f = x.files;
    const ks = Object.keys(f).filter((r) => f[r].includes(':'));
    const tg = ks[0];
    for (const r of Object.keys(f)) { const [, h] = f[r].split(':'); f[r] = `old:${r === tg ? 'deadbeef' : h || ''}`; }
    x.v = 'old'; wx.setStorageSync(k, x); return tg;
  }, KEY);
  await t.wait(3000);
  console.log('改成旧版本、让一张图变了：', target, await stat(t));
  await t.mp.disconnect();
  execSync('pkill -9 -f "wechatwebdevtools.app/Contents" || true');
  await new Promise((r) => setTimeout(r, 3000));
  t = await open('spcache1215');
  await t.wait(8000);
  const s2 = await t.call((k, tg) => { const x = wx.getStorageSync(k); const f = x.files; const ks = Object.keys(f); return { v: x.v, n: ks.length, stillOld: ks.filter((r) => f[r].startsWith('old')).length, newTag: ks.filter((r) => f[r].startsWith(`${x.v}:`)).length, target: f[tg] || '(已扔掉)' }; }, KEY, target);
  console.log('第二次打开', s2);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
