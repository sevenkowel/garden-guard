// 登录前后几页在开发者工具里的真实排版：node scripts/mini-test/login.js（约 1 分半，截图 out/login-mini/）。前面整套是夜里（TOD=6|10|18|21 换成几点），最后早上、白天、傍晚各拍载入、选孩子、输密码
// 自己起本机服务（8788 要空着）、自己复制一份小程序，本机存储的名字前面都加 lt:，不碰原来的档案；数据全是编的。不出二维码、不上传
const path = require('path'); const fs = require('fs'); const os = require('os'); const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'); const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-login-mini-')); const KEY = 'test-family-key-0001';
fs.cpSync(path.join(ROOT, 'miniprogram'), path.join(tmp, 'miniprogram'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'project.config.json'), path.join(tmp, 'project.config.json'));
for (const f of ['bigstore.js', 'platform.js', 'dom/bom.js']) { const p = path.join(tmp, 'miniprogram', f); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/wx\.(get|set|remove)StorageSync\(/g, "wx.$1StorageSync('lt:' + ")); }
{ const p = path.join(tmp, 'miniprogram/web/tod.js'); const t = fs.readFileSync(p, 'utf8'); fs.writeFileSync(p, t.replace('date.getHours()', `(getApp().__h ?? ${Number(process.env.TOD) || 21})`)); } // 假的几点钟
process.env.MINI_PROJECT = tmp; process.env.WXPORT ||= '9451'; const { open, wait } = require('./lib');
const srv = spawn(process.execPath, ['server.js'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, PORT: 8788, HOST: '127.0.0.1', DATA_DIR: path.join(tmp, 'data'), FAMILY_KEY: KEY, ARK_KEY: '', ADMIN_SOCK: '' } });
process.on('uncaughtException', (e) => { console.log('✗ 开发者工具没接上，再跑一遍：', e.message); srv.kill(); process.exit(1); }); // 工具启动太慢时会从这里出来，别把服务留在后台
const hash = (pin) => { let h = 2166136261; for (const c of 'garden:' + pin) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(16); };
const NAMES = ['豆豆队长', '爱吃西瓜的小刺猬将军呀', '阿木', '花花', '米粒'];
const family = (n) => { const kids = {}; const at = Date.now() - 9e8; NAMES.slice(0, n).forEach((nickname, i) => { kids[`k${i + 1}`] = { createdAt: at + i, updatedAt: at + i, nickname, avatar: ['nut', 'sunflower', 'pea', 'broom', 'star'][i], grade: '三年级', gender: i % 2 ? 'girl' : 'boy', birthday: '', battleDeck: ['pea'], agreedRules: { values: {}, at } }; }); return { version: 1, profile: null, kids, settings: { _at: { pinHash: 1 }, pinHash: hash('1234'), updatedAt: 1 }, events: [] }; };
const put = (n) => fetch('http://127.0.0.1:8788/api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Family-Key': KEY }, body: JSON.stringify(family(n)) }).then((r) => { if (!r.ok) throw new Error(`编的家庭没存进去 ${r.status}`); });
(async () => {
  await wait(1200); if (srv.exitCode !== null) throw new Error('8788 被占着，先关掉那边的服务');
  const t = await open('login-mini'); const has = async (s, ms = 12000) => { for (const at = Date.now(); Date.now() - at < ms;) { if (await t.get(`!!document.querySelector('${s}')`)) return true; await wait(300); } console.log(`✗ 没等到 ${s}`); process.exitCode = 1; return false; };
  try {
    await has('#fk'); for (let i = 0; i < 40 && await t.get(`!!document.querySelector('.ld')`); i++) await wait(300); await t.shot('1_密钥', 1500);
    await t.run(`$('#fk').value = 'wrong-key'; $('#fk-go').click()`); await t.shot('2_密钥填错', 1500);
    await t.run(`document.documentElement.style.setProperty('--kb', '300px'); $('.dr').classList.add('dr-kb')`); await t.shot('3_密钥键盘弹出', 900); await t.run(`$('.dr').classList.remove('dr-kb')`);
    await t.run(`document.documentElement.style.setProperty('--kb', '180px'); $('.dr').classList.add('dr-kb')`); await t.shot('3b_矮键盘', 900); await t.run(`$('.dr').classList.remove('dr-kb')`);
    await put(2); await t.run(`$('#fk').value = '${KEY}'; $('#fk-go').click()`); await has('.pk-card'); await t.shot('4_两个孩子', 1800);
    await t.run(`$('#pk-parent').click()`); await t.shot('5_输密码', 1200); await t.closeModals();
    await put(5); await t.call(new Function(`require('web/store.js').syncNow && require('web/store.js').syncNow()`)); await has('.pk-n5'); await t.shot('6_五个孩子', 1800);
    for (const [h, n] of [[6, '早上'], [10, '白天'], [18, '傍晚'], [21, '夜里']]) { // 四个时间：放下很久再拿起来，门口换成新的时间
      await t.call(new Function('h', `getApp().__h = h; require('web/tod.js').wakeTod(9e9); require('web/app.js').render()`), h); await t.shot(`t_${n}_选孩子`, 1800); await t.run(`$('#pk-parent').click()`); await t.shot(`t_${n}_输密码`, 900); await t.closeModals();
      await t.call(new Function(`getApp().__ld = require('web/loading.js').startLoad('boot', {})`)); await t.shot(`t_${n}_载入`, 1500); await t.call(new Function(`require('web/loading.js').dropLoad()`)); await wait(400);
    }
    await t.call(new Function(`require('web/loading.js').bootHold && 0; const { document } = require('dom/globals.js'); const { doorHtml } = require('web/door.js'); return typeof doorHtml`));
    await t.call(new Function(`const S = require('web/store.js'); S.profile = () => null; S.kids = () => []; require('web/app.js').render()`)); await wait(2500); await t.shot('7_起名字', 900);
    // 第一次连上：选哪份数据、另一家的密钥（只借 getSyncStatus 摆出这两张卡，不真的同步）
    for (const [n, other] of [['8_家里已经有数据了', false], ['9_另一家的密钥', true]]) {
      await t.call(new Function('other', `const S = require('web/store.js'); S.getSyncStatus = () => ({ firstSync: { other, local: { events: 3, kids: ['豆豆队长', '小满'] }, remote: { events: 12, kids: ['豆豆队长', '小满', '爱吃西瓜的小刺猬将军呀'] } } }); require('web/app.js').firstConnect({ force: true })`), other); await has('.dr-modal [data-a=server]'); await t.shot(n, 1500); await t.run(`$('.dr-modal [data-a=later]').click()`); await wait(500);
    }
  } finally { await t.call(new Function(`const i = wx.getStorageInfoSync().keys; i.filter((k) => k.startsWith('lt:')).forEach((k) => wx.removeStorageSync(k)); return 'ok'`)); await (process.env.KEEP ? t.mp.disconnect() : t.mp.close()); }
})().catch((e) => { console.log('✗ 失败', e.message); process.exitCode = 1; }).finally(async () => { srv.kill(); await wait(500); if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); process.exit(); });
