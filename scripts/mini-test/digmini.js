// 青青世界的小程序页（12-26）：在开发者工具里真的打开，点镜头按钮、五片地图，看样子和点击范围。node scripts/mini-test/digmini.js（约 40 秒，用 9421 端口另开一个窗口，不动正开着的那个）
const path = require('path'), fs = require('fs'); const automator = require('miniprogram-automator'); const wait = (n) => new Promise((r) => setTimeout(r, n));
const OUT = path.join(__dirname, 'out', 'digmini'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const mp = process.env.REUSE ? await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9421' }) : await automator.launch({ cliPath: '/Applications/wechatwebdevtools.app/Contents/MacOS/cli', projectPath: path.resolve(__dirname, '../..'), port: 9421, timeout: 90000 });
  let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; mp.on('exception', (e) => { bad++; console.log('[异常]', e.message, (e.stack || '').slice(0, 300)); });
  const page = await mp.reLaunch('/dig/game/game'); for (let i = 0; i < 60 && !(await page.data('ready')); i++) await wait(500); ok(await page.data('ready'), '打开了'); await wait(1500);
  const pics = []; const shot = async (n) => { await wait(500); pics.push([n, await mp.screenshot()]); }; const call = (f, d) => mp.evaluate(new Function(`getCurrentPages()[0].${f}({ currentTarget: { dataset: ${JSON.stringify(d || {})} } })`)); // 截图最后一起写：写进工程文件夹，开发者工具会重新编译、把页面冲掉
  await shot('1玩'); const zb = await page.$$('.zb'); ok(zb.length === 3, '镜头三个按钮'); for (const z of zb) { const s = await z.size(); if (s.width < 44 || s.height < 44) ok(false, `按钮只有 ${s.width}×${s.height}`); }
  await call('tapView', { z: '-1' }); await call('tapView', { z: '-1' }); await wait(900); await shot('2拉近'); await call('tapView', { z: '0' }); await wait(600); ok((await page.data('h')).lk, '锁住了'); await shot('3锁住'); await call('tapView', { z: '0' });
  await page.setData({ cvs: 'left:-3000px' }); await shot('4按钮'); await call('openMap'); await wait(600); /* 截图时画布会盖住别的东西，先挪开 */ const wt = await page.$$('.wt'); ok(wt.length === 5, `地图左边 ${wt.length} 片`);
  for (let i = 0; i < wt.length; i++) { await call('tapWorld', { w: i }); await shot('地图' + (i + 1)); const s = await wt[i].size(); if (s.height < 44) ok(false, `第 ${i + 1} 片的按钮只有 ${s.height} 高`); }
  await call('shutMap'); ok(!(await page.data('map')), '关得上'); await page.setData({ cvs: '' }); for (const [n, d] of pics) fs.writeFileSync(path.join(OUT, n + '.png'), Buffer.from(d, 'base64')); console.log(bad ? `${bad} 处不对` : '全部通过'); await mp.disconnect(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
