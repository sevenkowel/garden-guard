// 离线缓存（public/sw.js）实测（12-27）：真的起服务、起浏览器，把「第一次装、断网打开、换版等孩子闲下来、装不全不换版」走一遍。约 40 秒
//   node scripts/test-sw.mjs [public 目录]     不写就测仓库里的 public；也可以测压缩好的那份：node scripts/test-sw.mjs dist/public
// 做法：把 server.js 和 public 里的代码复制到临时文件夹（图、声音这些大的只做链接），在那边改文件来「发新版」，仓库里的文件一个都不动；
// 数据也在临时文件夹里（不碰 data/），FAMILY_KEY 为空。浏览器的找法和 check-ui.mjs 一样（CHROME=路径 可以指定）
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import net from 'node:net'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PUB = path.resolve(ROOT, process.argv[2] || 'public');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const K = process.env.CI ? 2 : 1; // GitHub 的机器慢：等的时间翻倍
if (!fs.existsSync(path.join(PUB, 'sw.js'))) { console.log(`✗ ${PUB} 里没有 sw.js`); process.exit(1); }

// ---------- 临时的一份 ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-sw-')); const pub = path.join(tmp, 'public'); fs.mkdirSync(pub);
for (const f of ['server.js', 'paper-ai.js']) fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
for (const e of fs.readdirSync(PUB, { withFileTypes: true })) {
  if (e.name === '.DS_Store' || e.name === '_mock') continue;
  if (e.isDirectory() && e.name !== 'js') fs.symlinkSync(path.join(PUB, e.name), path.join(pub, e.name)); // sprites audio vendor fonts：不复制
  else fs.cpSync(path.join(PUB, e.name), path.join(pub, e.name), { recursive: true });
}
// 「发新版」：在临时那份里给 app.js 末尾加一句（服务器按文件大小、修改时间算指纹，sw.js 的 CACHE 跟着变）
const release = (n) => fs.appendFileSync(path.join(pub, 'js/app.js'), `\nwindow.__ver = ${n};\n`);

// ---------- 起服务、起浏览器 ----------
const freePort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
function findChrome() {
  const dir = `${os.homedir()}/Library/Caches/ms-playwright`; const list = [process.env.CHROME];
  if (fs.existsSync(dir)) for (const d of fs.readdirSync(dir).filter((x) => x.startsWith('chromium_headless_shell')).sort().reverse()) for (const s of ['chrome-mac', 'chrome-headless-shell-mac-arm64', 'chrome-mac-arm64']) list.push(`${dir}/${d}/${s}/headless_shell`, `${dir}/${d}/${s}/chrome-headless-shell`);
  list.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
  return list.find((p) => p && fs.existsSync(p));
}
const chrome = findChrome();
if (!chrome) { console.log('✗ 没找到浏览器：装 Chrome，或者用 CHROME=路径 指定'); process.exit(1); }
const port = await freePort(); const cport = await freePort(); const base = `http://127.0.0.1:${port}`;
let srv = null;
const up = async (u) => { for (let i = 0; i < 100; i++) { try { await fetch(u); return true; } catch { await sleep(100); } } return false; };
const serverOn = async () => { srv = spawn(process.execPath, ['server.js'], { cwd: tmp, stdio: 'ignore', env: { ...process.env, PORT: port, HOST: '127.0.0.1', DATA_DIR: path.join(tmp, 'data'), FAMILY_KEY: '' } }); return up(`${base}/sw.js`); };
const serverOff = async () => { const p = srv; srv = null; if (!p) return; await new Promise((r) => { p.once('exit', r); p.kill(); }); };
const br = spawn(chrome, ['--headless', `--remote-debugging-port=${cport}`, `--user-data-dir=${path.join(tmp, 'prof')}`, '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const stop = () => { srv?.kill(); br.kill(); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* 留着也没事，在系统临时文件夹里 */ } };
process.on('exit', stop); process.on('SIGINT', () => process.exit(1));
if (!(await serverOn()) || !(await up(`http://127.0.0.1:${cport}/json/version`))) { console.log('✗ 本机服务或浏览器没起来'); process.exit(1); }

function conn(url) {
  return new Promise((ok, no) => {
    const ws = new WebSocket(url); let id = 0; const wait = new Map(); const on = [];
    ws.onerror = no;
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)?.(d.result || {}); wait.delete(d.id); } else on.forEach((f) => f(d)); };
    ws.onopen = () => ok({ on: (f) => on.push(f), cmd: (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (wait.delete(i)) r({}); }, 30000); }) });
  });
}
const root = await conn((await (await fetch(`http://127.0.0.1:${cport}/json/version`)).json()).webSocketDebuggerUrl);
const errs = []; let loads = 0;
async function openTab(url) {
  const { targetId } = await root.cmd('Target.createTarget', { url: 'about:blank' });
  const t = await conn(`ws://127.0.0.1:${cport}/devtools/page/${targetId}`);
  t.on((d) => {
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text || '').split('\n')[0]);
    if (d.method === 'Page.loadEventFired') loads++;
  });
  for (const x of ['Page', 'Runtime']) await t.cmd(`${x}.enable`);
  await t.cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 1, mobile: true });
  const js = async (e) => (await t.cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
  if (url) await t.cmd('Page.navigate', { url });
  return { t, js, close: () => root.cmd('Target.closeTarget', { targetId }) };
}
const until = async (f, ms, step = 200) => { const end = Date.now() + ms * K; for (;;) { const v = await f(); if (v) return v; if (Date.now() > end) return v; await sleep(step); } };

// ---------- 一步一步查 ----------
let bad = 0; let stepNo = 0;
const ok = (pass, what, more = '') => { stepNo++; if (!pass) bad++; console.log(`${pass ? '✓' : '✗'} ${stepNo}. ${what}${more ? `：${more}` : ''}`); return pass; };
// 页面里看到的情况：谁在管页面、有没有在等的新版、缓存有哪些、这一版缓存里存了几个
const STATE = `(async()=>{const r=await navigator.serviceWorker.getRegistration();const keys=(await caches.keys()).sort();const code=keys.filter((k)=>/^garden-guard-v\\d/.test(k));
  const n={};for(const k of code)n[k]=(await (await caches.open(k)).keys()).length;const as=(await (await caches.open('garden-guard-assets-v1')).keys()).map((q)=>new URL(q.url).pathname);
  return {ctl:!!navigator.serviceWorker.controller,active:r?.active?.state||'',waiting:!!r?.waiting,installing:!!r?.installing,code,n,assets:as,ver:window.__ver||0,mark:window.__mark||0,shown:!document.getElementById('boot')&&document.querySelector('#view').children.length>0}})()`;
const src = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
const listOf = (name) => [...src.split(`const ${name} = [`)[1].split('\n];')[0].replace(/\/\/.*$/gm, '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
const CORE = listOf('CORE').length;

const p = await openTab(`${base}/`);
const state = async () => (await p.js(STATE)) || { code: [], n: {}, assets: [] }; // 页面正在刷新、没回话时给个空的，后面照样能报哪一步没过
// 1 第一次打开：直接接管，页面不用刷新，清单全存上
await until(() => p.js(`!document.getElementById('boot')`), 15000); await p.js('window.__mark=1');
let s = await until(async () => { const x = await state(); return x && x.ctl && x.code.length === 1 && x.n[x.code[0]] >= CORE ? x : null; }, 30000) || await state();
ok(s.ctl && s.mark === 1 && loads === 1, '第一次打开：离线缓存直接接管，页面没有刷新', `打开了 ${loads} 次`);
ok(s.code.length === 1 && /^garden-guard-v\d+-[0-9a-f]{10}$/.test(s.code[0]) && s.n[s.code[0]] >= CORE, '清单全存上了，缓存名字带着代码指纹', `${s.code[0]} 存了 ${s.n[s.code[0]]} 个（清单 ${CORE} 个）`);
const v1 = s.code[0];
s = await until(async () => { const x = await state(); return x.assets.some((a) => a.endsWith('/audio/sa/boom.mp3')) && x.assets.some((a) => a.endsWith('/audio/bgm.mp3')) ? x : null; }, 30000) || await state();
ok(s.assets.some((a) => a.endsWith('/audio/sa/boom.mp3')) && !s.assets.some((a) => a.includes('/vendor/')), '大文件在后台补：在用的音效存了，动作识别模型没有预先下', `${s.assets.length} 个`);

// 2 断网（把服务关掉）再打开
await serverOff(); const before = loads;
await p.t.cmd('Page.reload'); await until(() => loads > before, 10000);
s = await until(async () => { const x = await state(); return x && x.shown ? x : null; }, 15000) || await state();
ok(!!s.shown, '服务关掉以后刷新：首页照样出来', errs.length ? `报错 ${errs[0]}` : '');
const dyn = await p.js(`import('/js/learn/arena.js').then(()=>import('/js/play/house.js')).then(()=>'ok',(e)=>String(e))`);
ok(dyn === 'ok', '断网时对战、小游戏屋的代码也取得到', dyn === 'ok' ? '' : dyn);

// 3 发新版，孩子正在玩（isBusy）：新版装好以后等着，不接管；顺便删掉一个不是必需的文件，看装不全拦不拦
release(2); fs.rmSync(path.join(pub, 'js/play/high.js'));
await serverOn(); await p.js(`document.body.dataset.exercising='1';window.__mark=2`); const l3 = loads;
await p.js(`navigator.serviceWorker.getRegistration().then((r)=>r.update()).then(()=>1,()=>0)`);
s = await until(async () => { const x = await state(); return x.waiting ? x : null; }, 30000) || await state();
ok(s.waiting, '新版装好了，在等着', `缓存 ${s.code.join(' ')}`);
await sleep(5000 * K); s = await state(); // 比 sw.js 里等页面回话的 3 秒长
const oldCode = await p.js(`fetch('/js/app.js').then((r)=>r.text()).then((x)=>!x.includes('window.__ver = 2'))`);
ok(s.waiting && s.mark === 2 && loads === l3 && s.ver === 0, '孩子在玩的时候：新版一直等着，页面没有刷新', `又等了 ${5 * K} 秒`);
ok(s.code.includes(v1) && s.n[v1] >= CORE && oldCode, '等的时候旧缓存还在，页面要代码拿到的还是旧版（不混用）');
const v2 = s.code.find((k) => k !== v1);
ok(!!v2 && s.n[v2] === CORE - 1, '新版缓存里只少了被删掉的那一个：不是必需的，不拦着装', v2 ? `${s.n[v2]} / ${CORE}` : '');

// 4 孩子闲下来：接管，页面刷新一次
await p.js(`delete document.body.dataset.exercising`);
await until(() => loads > l3, 12000); await sleep(2500 * K);
s = await until(async () => { const x = await state(); return x && x.shown ? x : null; }, 15000) || await state();
ok(loads === l3 + 1 && s.ver === 2 && s.mark === 0, '闲下来以后：新版接管，页面刷新了一次，用的是新代码', `刷新 ${loads - l3} 次`);
ok(!s.waiting && s.code.length === 1 && s.code[0] === v2, '旧缓存删掉了，只剩新版', (s.code || []).join(' '));

// 5 必需的文件取不到：不换版
release(3); fs.renameSync(path.join(pub, 'js/foes.js'), path.join(pub, 'js/foes.js.bak')); await sleep(5200); // 服务器 5 秒重算一次指纹
const l5 = loads;
const st = await p.js(`new Promise(async(done)=>{const r=await navigator.serviceWorker.getRegistration();setTimeout(()=>done('没反应'),${25000 * K});
  r.addEventListener('updatefound',()=>{const w=r.installing;w.addEventListener('statechange',()=>{if(w.state==='redundant'||w.state==='activated')done(w.state)})});r.update().catch(()=>done('update 失败'))})`);
s = await state();
ok(st === 'redundant' && !s.waiting && s.ctl && s.code.includes(v2) && s.n[v2] >= CORE - 1 && loads === l5, '必需的文件少一个：新版装不上，接着用旧版，旧缓存没动', `新版状态 ${st}`);
fs.renameSync(path.join(pub, 'js/foes.js.bak'), path.join(pub, 'js/foes.js'));

// 6 页面不认识「等一等」（老版本的页面、页面坏了）：3 秒没人回话，新版照旧直接接管，不会卡在旧版
await p.close(); const q = await openTab(`${base}/api/fix`); await sleep(800);
release(4); await sleep(5200);
await q.js(`navigator.serviceWorker.getRegistration().then((r)=>r.update()).then(()=>1,()=>0)`);
s = await until(async () => { const x = await q.js(`(async()=>{const r=await navigator.serviceWorker.getRegistration();const keys=(await caches.keys()).filter((k)=>/^garden-guard-v\\d/.test(k));return {waiting:!!r.waiting,installing:!!r.installing,keys}})()`); return x && !x.waiting && !x.installing && x.keys.length === 1 && x.keys[0] !== v2 ? x : null; }, 30000);
ok(!!s, '没有页面回话：新版自己接管，旧缓存删掉', s ? s.keys[0] : '30 秒了还没接管');

if (errs.length) { bad++; console.log(`✗ 页面报错 ${errs.length} 处：${[...new Set(errs)].slice(0, 5).join('；')}`); }
console.log(bad ? `✗ 离线缓存实测 ${bad} 项没过` : `✓ 离线缓存实测 ${stepNo} 项都过了（${path.relative(ROOT, PUB) || '.'}）`);
process.exit(bad ? 1 : 0);
