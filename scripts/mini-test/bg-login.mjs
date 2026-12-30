// 小程序的登录前后几页：node scripts/mini-test/bg-login.mjs（约 10 秒）。启动画面、正在连接、填密钥（错、锁、没网、到期、对）、键盘弹出、选孩子、起名字时键盘；数据都是编的
import { boot, sleep, testState } from './bg-lib.mjs';
import fs from 'node:fs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const until = async (f, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms;) { try { const v = f(); if (v) return v; } catch { /* 还没画出来 */ } await sleep(50); } return null; };
const real = { getAccountInfoSync: () => ({ miniProgram: { envVersion: 'release' } }) }; // 当成正式版：开发版不同步，走不到密钥这一步
let mode = [401, { error: '需要家庭密钥' }]; const sent = [];
const home = () => { const s = JSON.parse(testState()['garden-guard-state-v1']); s.kids.k2 = { ...s.kids.k1, nickname: '爱吃西瓜的小刺猬将军呀', avatar: 'sunflower', createdAt: s.kids.k1.createdAt + 1 }; return { ...s, incr: 1, epoch: 'e', cursor: 1, total: s.events.length, sqs: [], fam: { id: 'home' } }; };
const wxMore = (wx) => { const req = wx.request; return { ...real, request(o) { if (!o.url.includes('/api/sync')) return req(o); sent.push(o.header['X-Family-Key'] || ''); setTimeout(() => (mode === 'off' ? o.fail?.({ errMsg: 'request:fail timeout' }) : o.success({ statusCode: mode[0], header: {}, data: JSON.stringify(mode[1]) })), 60); return { abort() {} }; } }; };
// 界面树里找一个节点（wxml 里真的会画的那棵）
const find = (n, f) => { if (!n) return null; if (f(n)) return n; for (const k of Array.isArray(n.k) ? n.k : []) { const r = find(k, f); if (r) return r; } return null; };
const wxss = fs.readFileSync(new URL('../../miniprogram/web/web.wxss', import.meta.url), 'utf8'); ok([1, 2, 3, 4, 5, 6, 7].every((n) => n === 1 || wxss.includes(`.pk-n${n}`)), '几个孩子的排法都在小程序样式里（没被当成没用的删掉）');
try {
  let m = await boot({ storage: {}, wxMore, platform: 'ios' }); const kb = (h) => m.wx._kb.forEach((f) => f({ height: h }));
  ok(await until(() => m.$('#fk')), '新手机：走到填密钥那一页'); ok(!!m.$('.dr .dr-hero') && !m.$('.dr picture'), '还是花园门口（小程序不认 picture，直接放竖的那张）'); ok(await until(() => !m.$$('.ld').length), '加载页收掉了');
  ok(m.page.data.lock === true, '这一页不能上下滚'); m.page.flush(); const inp = find(m.page.prev, (n) => n.n === 'in'); ok(inp && inp.ap === false, '填密钥的框：不让微信自己把整页顶上去');
  const go = async (k) => { m.$('#fk').value = k; await m.tap('#fk-go'); await until(() => m.$('.dr-er').textContent || m.$('.pk-card')); return m.$('.dr-er')?.textContent; };
  ok(await go('wrong-1') === '密钥不对，请再检查一下', '填错：说密钥不对'); ok(m.$('#fk').value === 'wrong-1' && m.$('.dr-key').classList.contains('dr-bad'), '填的字还在，框变红');
  mode = [429, { error: '密钥错太多次，请 15 分钟后再试' }]; ok(await go('wrong-2') === '错太多次了，请 15 分钟后再试', '错太多次：说等多久'); mode = 'off'; let t = await go('wrong-3'); ok(t === '连不上，请检查网络', `没网：说中文（${t}）`); mode = [403, { error: '家庭密钥到期了，请联系管理员续期' }]; t = await go('wrong-4'); ok(/到期/.test(t), `到期：${t}`);
  kb(300); await sleep(60); const root = m.$('.dr'); ok(root.classList.contains('dr-kb') && /300px/.test(m.doc.documentElement.style.getPropertyValue('--kb')), '键盘弹出：框让开 300'); kb(0); await sleep(60); ok(!root.classList.contains('dr-kb'), '键盘收起：回到原来');
  ok(sent.filter((x) => x.startsWith('wrong')).length === 4, `点一次只问一次服务器（${sent.length} 次）`);
  mode = [200, home()]; await go('right-key'); ok(await until(() => m.$$('.pk-card').length === 2), '填对了：到选孩子'); ok(!!m.$('.pk-sign.two') && m.$$('.pk-sign b')[1].textContent === '爱吃西瓜的小刺猬将军呀', '长名字整个写出来'); ok(!!m.$('.picker.dr .dr-bg'), '选孩子也在门口'); ok(m.store.get('garden-guard-family-key') === 'right-key', '密钥记住了');
  const keep = Object.fromEntries(m.store); m.report(ok);
  m = await boot({ storage: keep, wxMore, platform: 'ios' }); ok(await until(() => m.$$('.pk-card').length === 2) && !m.$('#fk'), '第二次打开：不用再输密钥'); await m.tap('#pk-parent'); ok(!!m.$('.dr-mb .dr-pin .pinpad'), '家长中心先输密码'); m.report(ok);
  m = await boot({ storage: {}, wxMore: { getDeviceBenchmarkInfo: (o) => setTimeout(() => o.success({ benchmarkLevel: 8, modelLevel: 3 }), 3) } }); ok(await until(() => m.$('#f-nick')), '开发版没有家里的数据：起名字'); ok(await until(() => m.$('.dr.dr-calm')), '慢手机：会动的变少'); m.wx._kb.forEach((f) => f({ height: 420 })); await sleep(60); ok(m.$('.dr').classList.contains('dr-kb'), '起名字时键盘弹出也让开'); m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
