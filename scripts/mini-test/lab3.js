// 实验室「坩埚房」（12-26）：开发者工具里看真实排版（约 45 秒，不写数据）。node scripts/mini-test/lab3.js（开发者工具已经开着就加 REUSE=1，要先开 8788）
const { open } = require('./lib');
(async () => {
  const t = await open('lab3'); const { run, get, shot, wait, closeModals, mp } = t;
  if (process.env.REUSE) { await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await wait(6000); }
  if (await get(`!!document.querySelector('.pk-grid')`)) { await run(`btn('进入花园').click()`); await wait(2500); } await closeModals();
  // 测试服务器的数据里植物很少：只在这次运行里把 derive 包一层，假装植物都有、种子够（不写数据）
  await run(`const S = require('web/store.js'); const D = require('web/data.js'); const raw = S.derive; S.derive = (...a) => { const d = raw(...a); for (const k of Object.keys(D.PLANTS)) d.unlockedPlants.add(k); for (const k of Object.keys(d.seeds)) d.seeds[k] = 99; return d; };`);
  await run(`const b = document.createElement('button'); b.setAttribute('data-go', 'plants:lab'); $('#view').appendChild(b); b.click()`); await wait(2500); await closeModals();
  await shot('0-empty');
  for (const k of ['cherry', 'fire_pea', 'nut']) { await run(`$('[data-tpk="${k}"]').click()`); await wait(500); } await shot('1-bench3');
  const L = `const L = require('learn/lib/lab.js'); const B = require('learn/lib/lab-brew.js');`;
  await run(`${L} B.brew({ ks: ['fire_pea', 'ice_pea'], rar: '传说' })`); await wait(2100); await shot('2-brew', 0); await wait(3500);
  await run(`${L} L.playReveal({ ks: ['fire_pea', 'ice_pea'], key: 'steam_pea', cost: { pea: 10 }, book: ['配方书', '31 / 80'], skip: true })`); await wait(3500); await shot('3-win'); await closeModals();
  await run(`${L} B.showResult({ kind: 'fail', stage: 'e', art: '<img class="lr-puff" src="/sprites/lab/lab_puff_g.webp" alt="">', title: '差一点点！', left: ['花掉了', '<span>−11</span>'], right: ['拿到了', '<span>+5</span><span>+1</span>'], say: '樱桃弹弹放对了，另一株在「豆子」家族', sub: '植物都还在，没有丢', btns: [['先不试了'], ['换一株再试', null, true]] })`); await wait(900); await shot('4-fail'); await closeModals();
  await (process.env.REUSE ? mp.disconnect() : mp.close());
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
