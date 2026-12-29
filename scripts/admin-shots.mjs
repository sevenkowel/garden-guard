// 管理后台看画面（2026-12-29，约 15 秒）：真的开浏览器，从绑定走到每一页，电脑、手机、深色各拍一遍，存到 scripts/mini-test/out/admin/
// 顺便查：有没有报错、有没有超出屏幕、按钮够不够 44 高。node scripts/admin-shots.mjs
import fs from 'node:fs'; import path from 'node:path'; import { startLab, code, PW, ROOT } from './admin-lab.mjs'; import { openChrome } from './open-chrome.mjs';
const OUT = path.join(ROOT, 'scripts/mini-test/out/admin'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const L = await startLab(); const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'; const c = await openChrome(chrome, L.dir, { args: ['--hide-scrollbars'] }); let bad = 0;
if (!c) { L.stop(); console.log('✗ 浏览器没起来'); process.exit(1); }
try {
  const tab = (await (await fetch(`http://127.0.0.1:${c.cport}/json`)).json()).find((t) => t.type === 'page'); const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let id = 0; const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)?.(d.result || d.error); return; } if (d.method === 'Runtime.exceptionThrown') { bad++; console.log('✗ 页面报错：', d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); } if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && !/40[13]|400/.test(d.params.entry.text)) { bad++; console.log('✗ 控制台：', d.params.entry.text); } };
  const cmd = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }); const ev = async (e) => (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
  const till = async (e, what) => { for (let i = 0; i < 60; i++) { if (await ev(e)) return true; await new Promise((r) => setTimeout(r, 100)); } bad++; console.log(`✗ 没等到：${what}`); return false; };
  await cmd('Runtime.enable'); await cmd('Log.enable'); await cmd('Page.enable');
  const size = (w, h) => cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const shot = async (name) => {
    const r = await ev(`(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('左右超出屏幕');for(const b of document.querySelectorAll('button,.side a,input[type=text]:not([hidden]),input[type=password]')){const h=b.getBoundingClientRect().height;if(h&&h<43.5)o.push('太矮：'+(b.textContent||b.name)+' '+h)}return o.join('；')})()`); if (r) { bad++; console.log(`✗ ${name}：${r}`); }
    const full = await ev('Math.max(innerHeight, document.documentElement.scrollHeight)'); const w = await ev('innerWidth'); const p = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80, captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(full, 2600), scale: 1 } }); fs.writeFileSync(path.join(OUT, `${name}.jpg`), Buffer.from(p.data, 'base64')); };
  const fill = (o) => ev(`(()=>{for(const [k,v] of Object.entries(${JSON.stringify(o)}))document.querySelector('[name='+k+']').value=v;document.querySelector('form .go').click()})()`);
  await size(1180, 800); await cmd('Page.navigate', { url: L.url }); await till("document.body.textContent.includes('还没有绑定管理员')", '没绑定的页面'); await shot('1-没绑定');
  await cmd('Page.navigate', { url: 'about:blank' }); await cmd('Page.navigate', { url: L.bind() }); await till("!!document.querySelector('.qr svg')", '二维码'); const secret = await ev("document.querySelector('form .key').textContent"); await shot('2-绑定');
  if (await ev('location.hash')) { bad++; console.log('✗ 绑定号码还留在地址栏'); }
  await fill({ code: code(secret), password: PW, again: 'x'.repeat(12) }); await till("document.querySelector('.err').textContent.includes('不一样')", '两遍不一样的提示'); await fill({ code: code(secret), password: PW, again: PW }); await till("document.querySelectorAll('.codes li').length===8", '备用码'); await shot('3-备用码');
  await ev("document.querySelector('[data-act=enter]').click()"); await till("!!document.querySelector('.chart')", '总览');
  for (const [n, w, h, dark] of [['电脑', 1180, 800], ['手机', 390, 844], ['深色', 1180, 800, true]]) {
    await size(w, h); await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] });
    for (const [p, sel] of [['home', '.chart'], ['family', '.chart'], ['wiki', 'iframe'], ['log', 'table'], ['account', 'table']]) { await ev(`location.hash='${p}'`); await till(`document.querySelector('main').dataset.p==='${p}'&&!!document.querySelector('main ${sel}')`, p); await new Promise((r) => setTimeout(r, 250)); await shot(`${n}-${p}`); }
  }
  // 菜单收起、展开，刷新以后还记得
  await size(1180, 800); await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }); await ev("location.hash='home'"); await till("!!document.querySelector('.chart')", '总览'); const wide = () => ev("Math.round(document.querySelector('.side').getBoundingClientRect().width)"); const w0 = await wide();
  await ev("document.querySelector('.foldbtn').click()"); await new Promise((r) => setTimeout(r, 350)); const w1 = await wide(); await ev("document.querySelector('.side a[data-p=wiki]').dispatchEvent(new PointerEvent('pointerover',{bubbles:true}))"); await shot('菜单收起'); const say = await ev("document.getElementById('tip').hidden ? '' : document.getElementById('tip').textContent");
  await cmd('Page.reload'); await till("!!document.querySelector('.chart')", '刷新'); const w2 = await wide(); await ev("document.querySelector('.foldbtn').click()"); await new Promise((r) => setTimeout(r, 350)); const w3 = await wide(); if (!(w0 === 200 && w1 === 70 && w2 === 70 && w3 === 200 && say === 'Wiki')) { bad++; console.log(`✗ 菜单收起不对：${[w0, w1, w2, w3, say]}`); }
  await ev("location.hash='home'"); await till("!!document.querySelector('[data-span=\"30\"]')", '切换天数'); await ev("document.querySelector('[data-span=\"30\"]').click()"); await till("document.querySelectorAll('.chart g').length===30", '30 天的图'); await shot('30天');
  await cmd('Emulation.setEmulatedMedia', { features: [] }); await ev("location.hash='account'"); await till("!!document.querySelector('[data-act=logout]')", '账号页'); await ev("document.querySelector('[data-act=logout]').click()"); await till("!!document.querySelector('#login')", '退出以后回登录页'); await shot('4-登录');
  await fill({ password: 'wrong-wrong-1', code: '000000' }); await till("document.querySelector('.err').textContent.includes('不对')", '输错的提示'); await fill({ password: PW, code: code(secret, 1) }); await till("!!document.querySelector('.shell .chart, .shell table')", '重新登录');
} finally { c.br.kill('SIGKILL'); L.stop(); }
console.log(bad ? `✗ ${bad} 处要看` : `画面都拍好了：${path.relative(ROOT, OUT)}`); process.exit(bad ? 1 : 0);
