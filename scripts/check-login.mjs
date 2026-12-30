// 登录前后几页自测（12-30，TAI-67）：载入、密钥、建档、选孩子、输密码、第一次连上家里的数据。真的起服务、开浏览器，一种状态一种屏幕地走
//   node scripts/check-login.mjs [名字…]     全部约 1 分钟；名字见下面 T 的第一格（key shut offline steps kids pin two nopic slow old…）
//   截图都在 scripts/mini-test/out/login/<名字>-<屏幕>.jpg
// 每张画面量：框、按钮有没有出屏幕、被键盘挡住；字、框有没有压到小园丁的脸；手是不是贴着门；有没有露出英文；字小不小；能不能滚动
// 数据全是编的（临时文件夹、本机随机端口），不碰 data/，不连外网。小程序的在 mini-test/bg-login.mjs，断网、换版在 test-sw.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { freePort, openChrome, up } from './open-chrome.mjs'; import { tidy } from './tidy.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url)); const OUT = path.join(ROOT, 'scripts/mini-test/out/login'); fs.mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2).filter((a) => !a.startsWith('-')); const K = process.env.CI ? 2 : 1;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let fails = 0; let seen = 0;
const ok = (c, m) => { if (!c) { fails++; console.log(`✗ ${m}`); } return c; };
const KEY = 'test-family-key-0001'; const SIZES = { p844: [390, 844], p667: [375, 667], p640: [360, 640], l844: [844, 390], l667: [667, 375], t1180: [1180, 820], t768: [768, 1024] };
const V4 = ['p844', 'l844', 't1180', 'p640']; const ALL = Object.keys(SIZES);

// ---------- 临时服务 ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-login-')); const procs = [];
const NAMES = ['豆豆队长', '小满', '爱吃西瓜的小刺猬将军呀', '阿木', '花花', 'SuperGarden1', '米粒', '团子'];
const hashPin = (pin, pre = 'garden:') => { let h = 2166136261; for (const c of pre + pin) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(16); };
const family = (n) => { const kids = {}; const at = Date.now() - 9e8; for (let i = 0; i < n; i++) kids[`k${i + 1}`] = { createdAt: at + i, updatedAt: at + i, nickname: NAMES[i], avatar: ['nut', 'sunflower', 'pea', 'broom', 'star'][i % 5], grade: '三年级', gender: i % 2 ? 'girl' : 'boy', birthday: '', battleDeck: ['pea'], agreedRules: { values: {}, at } }; return { version: 1, profile: null, kids, settings: { _at: { pinHash: 1 }, pinHash: hashPin('1234'), updatedAt: 1 }, events: [{ id: 'e1', ts: at, day: '2026-12-01', type: 'task', key: 'read', kid: 'k1', sun: 5, label: '自测', device: '自测' }] }; };
const servers = {};
const server = (name, o = {}) => (servers[name] ||= serverOn(name, o)); // 几页同时跑，同一个服务只起一次
async function serverOn(name, { key = '', kids = 0 }) {
  const port = await freePort(); const dir = path.join(tmp, name); fs.mkdirSync(dir);
  const p = spawn(process.execPath, ['server.js'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, PORT: port, HOST: '127.0.0.1', DATA_DIR: dir, FAMILY_KEY: key, REQUIRE_KEY: '', ARK_KEY: '', ADMIN_SOCK: '' } }); procs.push(p); const base = `http://127.0.0.1:${port}`;
  if (!(await up(`${base}/icon-192.png`))) { console.log('✗ 本机服务没起来'); process.exit(1); }
  if (kids) { const r = await fetch(`${base}/api/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Family-Key': key } : {}) }, body: JSON.stringify(family(kids)) }); if (!r.ok) console.log('✗ 编的家庭没存进去', r.status); }
  return { base, dir };
}

// ---------- 浏览器 ----------
function findChrome() {
  const dir = `${os.homedir()}/Library/Caches/ms-playwright`; const list = [process.env.CHROME];
  if (fs.existsSync(dir)) for (const d of fs.readdirSync(dir).filter((x) => x.startsWith('chromium_headless_shell')).sort().reverse()) for (const s of ['chrome-mac', 'chrome-headless-shell-mac-arm64', 'chrome-mac-arm64']) list.push(`${dir}/${d}/${s}/headless_shell`, `${dir}/${d}/${s}/chrome-headless-shell`);
  list.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'); return list.find((p) => p && fs.existsSync(p));
}
const chrome = findChrome(); if (!chrome) { console.log('✗ 没找到浏览器：装 Chrome，或者用 CHROME=路径 指定'); process.exit(1); }
const op = await openChrome(chrome, tmp, { args: ['--hide-scrollbars'] }); if (!op) { console.log('✗ 浏览器没起来（试了 3 次）'); process.exit(1); }
const conn = (url) => new Promise((yes, no) => { const ws = new WebSocket(url); let id = 0; const wait = new Map(); const on = []; ws.onerror = no; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)?.(d.result || {}); wait.delete(d.id); } else on.forEach((f) => f(d)); }; ws.onopen = () => yes({ on: (f) => on.push(f), end: () => ws.close(), cmd: (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (wait.delete(i)) r({}); }, 30000); }) }); });
const root = await conn((await (await fetch(`http://127.0.0.1:${op.cport}/json/version`)).json()).webSocketDebuggerUrl);

// 键盘：假的「看得见的那一块」；api：拦下接口，按写好的回
const INIT = `(()=>{const vv=new EventTarget();let kb=0;Object.defineProperties(vv,{height:{get:()=>innerHeight-kb},width:{get:()=>innerWidth},offsetTop:{get:()=>0},offsetLeft:{get:()=>0},scale:{get:()=>1}});Object.defineProperty(window,'visualViewport',{get:()=>vv,configurable:true});
window.__kb=(h)=>{kb=h;vv.dispatchEvent(new Event('resize'))};const F=window.fetch;window.fetch=(u,o)=>{const s=String(u.url||u);for(const [k,v] of Object.entries(window.__api||{}))if(s.includes(k)){if(v==='off')return Promise.reject(new TypeError('Failed to fetch'));if(v==='hang')return new Promise((_,no)=>o?.signal?.addEventListener('abort',()=>no(new DOMException('The operation was aborted.','AbortError'))));return Promise.resolve(new Response(JSON.stringify(v[1]),{status:v[0],headers:{'Content-Type':'application/json'}}))}return F(u,o)};
window.S=(n)=>new Promise(r=>setTimeout(r,n*${K}));window.till=async(f,ms=9000)=>{const t=Date.now();while(Date.now()-t<ms*${K}){try{const v=f();if(v)return v}catch{}await new Promise(r=>setTimeout(r,60))}return null}})()`;
async function tab(size, { init = '', ctx } = {}) {
  const browserContextId = ctx || (await root.cmd('Target.createBrowserContext')).browserContextId; const { targetId } = await root.cmd('Target.createTarget', { url: 'about:blank', browserContextId });
  const t = await conn(`ws://127.0.0.1:${op.cport}/devtools/page/${targetId}`); const logs = []; const [w, h] = SIZES[size] || size; await Promise.all(['Page', 'Runtime', 'Network'].map((x) => t.cmd(`${x}.enable`)));
  t.on((d) => { if (d.method === 'Runtime.exceptionThrown') logs.push((d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).split('\n')[0]); });
  await t.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await t.cmd('Emulation.setTouchEmulationEnabled', { enabled: true }); await t.cmd('Page.addScriptToEvaluateOnNewDocument', { source: INIT + ';' + init });
  const ev = async (code) => { const r = await t.cmd('Runtime.evaluate', { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) logs.push(`脚本：${r.exceptionDetails.exception?.description?.split('\n')[0]}`); return r.result?.value; };
  const wait = async (f, ms = 15000) => { const at = Date.now(); while (Date.now() - at < ms * K) { const r = await t.cmd('Runtime.evaluate', { expression: `(()=>{try{return ${f}}catch{return null}})()`, returnByValue: true }); if (r.result?.value) return r.result.value; await sleep(100); } return null; }; // 正在换页面时从外面反复看
  return { ...t, wait, w, h, size, logs, ctx: browserContextId, ev, go: (u) => t.cmd('Page.navigate', { url: u }), close: async (keep) => { await root.cmd('Target.closeTarget', { targetId }); t.end(); if (!keep) await root.cmd('Target.disposeBrowserContext', { browserContextId }); } };
}
// 量画面
const PROBE = `const kb=parseFloat(document.documentElement.style.getPropertyValue('--kb'))||0;const W=innerWidth,H=innerHeight-(window.__kbNow||0);const out=[];const vis=(e)=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&getComputedStyle(e).visibility!=='hidden'};
const top=[...document.querySelectorAll('.modal-bg')].pop()||[...document.querySelectorAll('.dr')].pop();if(!top)return ['不在花园门口'];const $=(s)=>[...top.querySelectorAll(s)].filter(vis);const box=(e)=>e.getBoundingClientRect();
for(const b of $('.pk-sign b')){const g=document.createRange();g.selectNodeContents(b);const r=g.getBoundingClientRect(),q=box(b.parentElement);if(r.height>q.height*.82||r.width>q.width*.76)out.push('名字撑出木牌 '+b.textContent+' '+[r.width/q.width,r.height/q.height].map(x=>x.toFixed(2)))}
const list=$('button,input:not([type=date]),.dr-card,.ob-card,.dr-er,.ld-box,.dr-logo,.pk-top h1,.pk-top span,.modal');const scr=(e)=>e.closest('.pk-n7 .pk-grid');
for(const e of list){const r=box(e);if(scr(e))continue;if(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1){if(e.closest('.modal')&&!e.matches('.modal')&&top.querySelector('.modal').scrollHeight>top.querySelector('.modal').clientHeight+2)out.push('弹框要滚动 '+e.textContent.trim().slice(0,8));else out.push('出屏幕或被键盘挡住 '+(e.className||e.id)+' '+[r.left,r.top,r.right,r.bottom].map(Math.round))}}
const btn=$('button').filter(e=>!scr(e));for(let i=0;i<btn.length;i++)for(let j=i+1;j<btn.length;j++){const a=box(btn[i]),b=box(btn[j]);if(a.left<b.right-3&&b.left<a.right-3&&a.top<b.bottom-3&&b.top<a.bottom-3)out.push('按钮叠在一起 '+(btn[i].className||btn[i].id)+' / '+(btn[j].className||btn[j].id))}
const hero=$('.dr-hero')[0];if(hero){const r=box(hero),s=box($('.dr-sc')[0]);const wide=W>innerHeight&&W>=560;const gx=(r.left-s.left)/s.width,want=wide?.218:.297;if(Math.abs(gx-want)>.012)out.push('手没贴着门 '+gx.toFixed(3));
 const f={left:r.left+r.width*.22,right:r.left+r.width*.72,top:r.top+r.height*.05,bottom:r.top+r.height*.40};for(const e of $('.dr-card,.ld-box,.dr-w,.dr-s,button')){const a=box(e);if(a.left<f.right-2&&f.left<a.right-2&&a.top<f.bottom-2&&f.top<a.bottom-2)out.push('挡住脸 '+(e.className||e.tagName))}}
const wk=document.createTreeWalker(top,NodeFilter.SHOW_TEXT);while(wk.nextNode()){const n=wk.currentNode,p=n.parentElement;const t=n.textContent.trim();if(!t||!vis(p)||p.closest('style,script'))continue;const g=document.createRange();g.selectNodeContents(n);const r=g.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;const fs=parseFloat(getComputedStyle(p).fontSize)*(p.currentCSSZoom||1);if(fs<11.9)out.push('字太小 '+t+' '+fs);if(/[A-Za-z]{4,}/.test(t)&&!/SuperGarden/.test(t))out.push('露出英文 '+t);
 const c=p.closest('button,.dr-card,.pk-sign,.dr-panel');if(c&&!p.closest('.ob-rule')){const q=box(c.querySelector?.('.pk-sign')&&p.closest('.pk-sign')?p.closest('.pk-sign'):c);if(r.left<q.left-2||r.right>q.right+2||r.top<q.top-3||r.bottom>q.bottom+3)out.push('字出框 '+t)}}
const sc=$('.dr-sc')[0];if(sc&&kb){const r=box(sc),g=getComputedStyle(sc,'::after');if(r.bottom<innerHeight&&(g.content==='none'||r.top+parseFloat(g.top)+parseFloat(g.height)<innerHeight))out.push('画的底边露出来了')}
const ps=top.querySelector('.dr-modal [data-a=server]')?$('.dr-modal .muted,.dr-modal .banner'):[];if(new Set(ps.map(e=>getComputedStyle(e).textAlign.replace('start','left'))).size>1)out.push('几段话没对齐');
for(const e of ps){const g=document.createRange();g.selectNodeContents(e);const q=[...g.getClientRects()].filter(x=>x.width>1),b=Math.max(...q.map(x=>x.bottom)),l=q.filter(x=>x.bottom>b-8),n=(Math.max(...l.map(x=>x.right))-Math.min(...l.map(x=>x.left)))/parseFloat(getComputedStyle(e).fontSize);if(n<3)out.push('最后一行只剩 '+n.toFixed(1)+' 个字')}
const pg=$('.ob-page')[0];const md=top.querySelector('.dr-modal');if(md&&md.scrollHeight>md.clientHeight+2)out.push('弹框要滚动 '+(md.scrollHeight-md.clientHeight)+(window.__dbg?JSON.stringify([...md.children].map(e=>{const c=getComputedStyle(e),r=box(e);return [e.className,Math.round(r.height),c.marginTop,c.marginBottom,c.paddingBottom]}))+getComputedStyle(md).padding+getComputedStyle(md).maxHeight:''));for(const e of $('.pk-sign b')){if(scr(e))continue;const g=document.createRange();g.selectNodeContents(e);const r=g.getBoundingClientRect(),q=box(e.parentElement);if(r.left<q.left+q.width*.11||r.right>q.right-q.width*.11||r.top<q.top||r.bottom>q.bottom)out.push('名字压到木牌边 '+e.textContent)}const lk=$('.pk-lock,.pk-top span').filter(e=>!scr(e));for(let i=0;i<lk.length;i++)for(let j=i+1;j<lk.length;j++){const a=box(lk[i]),b=box(lk[j]);if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)out.push('小牌叠在一起 '+i+'/'+j)}
if(pg&&pg.scrollHeight>pg.clientHeight+2)out.push('建档页要滚动 '+(pg.scrollHeight-pg.clientHeight));if(document.scrollingElement.scrollWidth>W+1)out.push('页面能左右滚');return [...new Set(out)]`;
async function look(t, name, { kb = 0 } = {}) {
  seen++; if (kb) await t.ev(`window.__kbNow=${kb};__kb(${kb})`); else await t.ev('window.__kbNow=0'); await sleep(350 * K);
  const bad = (await t.ev(PROBE)) || ['量不了']; ok(!bad.length, `${name}（${t.size}）${bad.join('；')}`); ok(!t.logs.length, `${name}（${t.size}）报错 ${t.logs.splice(0).join('；')}`);
  const r = await t.cmd('Page.captureScreenshot', { format: 'jpeg', quality: 86 }); if (r.data) fs.writeFileSync(path.join(OUT, `${name}-${t.size}.jpg`), Buffer.from(r.data, 'base64'));
  if (kb) await t.ev('window.__kbNow=0;__kb(0);document.activeElement?.blur()');
}
const type = (id, v) => `const i=document.querySelector('${id}');i.focus();i.value='${v}';i.dispatchEvent(new Event('input',{bubbles:true}))`;
const KB = { p844: 336, p667: 260, p640: 270, l844: 209, l667: 200, t1180: 398, t768: 330 };
const pic = `await till(()=>[...document.images].filter(i=>i.getBoundingClientRect().width).every(i=>i.complete));await document.fonts.ready`;
const err = (t) => t.ev(`return document.querySelector('.dr-er')?.textContent`);

const T = [
  ['key', V4.concat('p667', 'l667', 't768'), async (z) => { // 没登录的密钥页：样子、键盘、填错、别的错、填对了进去选孩子
    const { base } = await server('two', { key: KEY, kids: 2 }); const t = await tab(z); await t.go(`${base}/`); await t.ev(`await till(()=>document.querySelector('#k'));${pic}`); await look(t, 'key');
    await t.ev(`document.querySelector('#k').focus()`); await look(t, 'key-kb', { kb: KB[z] }); await t.ev(`document.querySelector('#k').focus()`); await look(t, 'key-kblow', { kb: Math.round(KB[z] * .55) }); // 矮键盘、升到一半
    await t.ev(`${type('#k', 'wrong-key')};document.querySelector('#go').click();await till(()=>document.querySelector('.dr-er').textContent)`); ok(await err(t) === '密钥不对，请再检查一下', `填错密钥（${z}）写的是「${await err(t)}」`); ok(await t.ev(`return document.querySelector('#k').value`) === 'wrong-key', '填错以后，框里填的字没了'); await look(t, 'keybad'); await t.ev(`document.querySelector('#k').focus()`); await look(t, 'keybad-kb', { kb: KB[z] });
    for (const [n, api, say] of [['keyoff', 'off', '连不上，请检查网络'], ['keymany', [429, { error: 'x' }], '错太多次了，请 15 分钟后再试'], ['keyshut', [403, { code: 'expired', error: '家庭密钥到期了，请联系管理员续期' }], '家庭密钥到期了，请联系管理员续期']]) { await t.ev(`window.__api={'/api/login':${JSON.stringify(api)}};document.querySelector('#go').click();await till(()=>document.querySelector('.dr-er').textContent)`); ok(await err(t) === say, `${n}（${z}）写的是「${await err(t)}」`); if (V4.includes(z)) await look(t, n); }
    await t.ev(`window.__api={};${type('#k', KEY)};document.querySelector('#go').click()`); ok(await t.wait(`document.querySelectorAll('.pk-card').length===2`), `填对密钥（${z}）没走到选孩子`); await t.ev(`await till(()=>!document.querySelector('.ld'));${pic}`); await look(t, 'pick');
    await t.go(`${base}/`); await sleep(500); ok(await t.wait(`document.querySelectorAll('.pk-card').length===2&&!document.querySelector('#k,#fk')`), `登录过的设备（${z}）又要输密钥`); await t.close();
  }],
  ['boot', V4.concat('p667', 'l667', 't768'), async (z) => { // 启动画面、正在连接、建档里的密钥卡：门和人不许动
    const { base } = await server('none'); const t = await tab(z, { init: `window.__api={'/api/sync':'hang'}` }); await t.cmd('Fetch.enable', { patterns: [{ urlPattern: '*/js/app.js*' }] }); const held = []; t.on((d) => { if (d.method === 'Fetch.requestPaused') held.push(d.params.requestId); });
    await t.go(`${base}/`); await sleep(700 * K); await t.ev(`await till(()=>document.querySelector('.dr-hero')?.complete);await document.fonts.ready`); await look(t, 'boot'); const where = `const r=document.querySelector('.dr-hero').getBoundingClientRect();const b=document.querySelector('.dr-w').getBoundingClientRect();return [r.left,r.top,r.width,b.left,b.top].map(x=>Math.round(x*2)/2).join()`; await t.ev(`document.head.insertAdjacentHTML('beforeend','<style>.dr-who{animation:none!important}</style>')`); const a = await t.ev(where);
    for (const id of held) await t.cmd('Fetch.continueRequest', { requestId: id }); await t.cmd('Fetch.disable'); await t.ev(`await till(()=>document.querySelector('.dr-home')&&!document.querySelector('.ld'))`); await look(t, 'conn'); const b = await t.ev(where); ok(a === b, `从启动画面到正在连接，人或者名字跳了一下（${z}）${a} → ${b}`); await t.close();
  }],
  ['appkey', V4.concat('p667', 'l667'), async (z) => { // 进来以后才要密钥（小程序、存过旧密钥的设备走的也是这一页）
    const { base } = await server('none'); const t = await tab(z, { init: `window.__api={'/api/sync':[401,{error:'需要家庭密钥'}]}` }); await t.go(`${base}/`); await t.ev(`await till(()=>document.querySelector('#fk'));await till(()=>!document.querySelector('.ld'));${pic}`); await look(t, 'appkey'); await t.ev(`document.querySelector('#fk').focus()`); await look(t, 'appkey-kb', { kb: KB[z] });
    for (const [n, api, say] of [['appbad', [401, { error: '需要家庭密钥' }], '密钥不对，请再检查一下'], ['appmany', [429, { error: '密钥错太多次，请 15 分钟后再试' }], '错太多次了，请 15 分钟后再试'], ['appoff', 'off', '连不上，请检查网络'], ['appshut', [403, { error: '家庭密钥到期了，请联系管理员续期' }], '家庭密钥到期了，请联系管理员续期'], ['app500', [500, {}], '服务器出了点问题，过一会儿再试']]) { await t.ev(`window.__api={'/api/sync':${JSON.stringify(api)}};${type('#fk', 'made-up-key')};document.querySelector('#fk-go').click();await till(()=>document.querySelector('.dr-er').textContent)`); ok(await err(t) === say, `${n}（${z}）写的是「${await err(t)}」`); ok(await t.ev(`return document.querySelector('#fk').value`) === 'made-up-key', `${n} 以后填的字没了`); if (n !== 'app500') await look(t, n); }
    await t.close();
  }],
  ['steps', V4.concat('p667', 'l667', 't768'), async (z) => { // 建档四屏
    const { base } = await server('none'); const t = await tab(z); await t.go(`${base}/?nosync`); await t.ev(`await till(()=>document.querySelector('#f-nick'));await till(()=>!document.querySelector('.ld'));${pic}`); await look(t, 'name'); await t.ev(`document.querySelector('#f-nick').focus()`); await look(t, 'name-kb', { kb: KB[z] });
    await t.ev(`${type('#f-nick', '豆豆队长')};document.querySelector('#next').click();await S(300);document.querySelector('[data-g=boy]').click();document.querySelector('[data-grade="六年级"]').click();${pic}`); await look(t, 'who'); await t.ev(`document.querySelector('#next').click();await S(300);${pic}`); await look(t, 'setpin');
    await t.ev(`for(let r=0;r<2;r++){for(const n of '1234'){document.querySelector('.ob-pin [data-n="'+n+'"]').click();await S(40)}await S(500)}${pic}`); await look(t, 'pact'); await t.ev(`document.querySelector('#next').click();await S(200);document.querySelector('#next').click();await S(200);${pic}`); await look(t, 'pact3');
    await t.ev(`document.querySelector('#kid-ok').click();await S(150);document.querySelector('#parent-ok').click();await S(500)`); await look(t, 'pactpin'); await t.ev(`for(const n of '1234'){[...document.querySelectorAll('.modal .pinpad [data-n="'+n+'"]')].pop().click();await S(40)}await S(400)`); await look(t, 'sealed'); await t.close();
  }],
  ['kids', ALL, async (z) => { // 一个到八个孩子、很长的名字
    for (const n of [3, 4, 5, 6, 8]) { const { base } = await server(`n${n}`, { kids: n }); const t = await tab(z); await t.go(`${base}/`); ok(await t.ev(`return !!await till(()=>document.querySelectorAll('.pk-card').length===${n},15000)`), `${n} 个孩子没画全（${z}）`); await t.ev(`await till(()=>!document.querySelector('.ld'));${pic}`); await look(t, `kids${n}`); if (n === 8) { ok(await t.ev(`const g=document.querySelector('.pk-grid');g.scrollTop=9999;await S(200);const r=[...document.querySelectorAll('.pk-card')].pop().getBoundingClientRect(),p=document.querySelector('.pk-parent').getBoundingClientRect();return r.bottom<=innerHeight+1&&!(r.bottom>p.top&&r.left<p.right&&p.left<r.right&&r.top<p.bottom)`), `八个孩子，最后一个滑到底也看不全（${z}）`); } await t.close(); }
  }],
  ['pin', V4.concat('l667', 't768'), async (z) => { // 点孩子输密码、家长中心、忘了密码
    const { base } = await server('pinned', { kids: 2 }); const t = await tab(z); await t.go(`${base}/`); await t.ev(`await till(()=>document.querySelector('.pk-card'));await till(()=>!document.querySelector('.ld'));const Z=await import('/js/store.js');Z.setKidPin('k2','5678');await S(200);${pic};document.querySelector('[data-pick=k2]').click();await till(()=>document.querySelector('.dr-pin .pinpad'));${pic}`); await look(t, 'pin');
    await t.ev(`for(const n of '1111'){document.querySelector('.modal [data-n="'+n+'"]').click();await S(30)}await S(500)`); ok(await t.ev(`return document.querySelectorAll('.modal .pin-dots i.on').length===0&&!!document.querySelector('.pk-card')`), '密码填错也进去了'); await look(t, 'pin-bad'); await t.ev(`for(let i=0;i<5;i++){for(const n of '1111'){document.querySelector('.modal [data-n="'+n+'"]')?.click();await S(20)}await S(450)}`); await look(t, 'pin-lock'); await t.ev(`document.querySelector('.modal [data-act=cancel]').click();await S(400);document.querySelector('#pk-parent').click();await till(()=>document.querySelector('.modal .pinpad'))`); await look(t, 'pin-parent'); await t.close();
  }],
  ['two', V4.concat('p667', 'l667'), async (z) => { // 第一次连上：选哪份数据、另一家的密钥、补填密钥
    const { base } = await server('n3', { kids: 3 }); const old = JSON.stringify({ ...family(2), events: [1, 2, 3].map((i) => ({ id: `o${i}`, ts: Date.now() - i * 9e6, day: '2026-12-20', type: 'task', key: 'read', kid: 'k1', sun: 1, label: '自测', device: '旧' })) });
    const seed = (more = '') => `if(!sessionStorage.s){sessionStorage.s=1;localStorage.setItem('garden-guard-state-v1',${JSON.stringify(old)});${more}}`; const t = await tab(z, { init: seed() }); await t.go(`${base}/`); ok(await t.ev(`return !!await till(()=>document.querySelector('.dr-modal [data-a=server]'),12000)`), `没问用哪份数据（${z}）`); await t.ev(`await till(()=>!document.querySelector('.ld'));${pic}`); await look(t, 'two'); await t.ev(`document.querySelector('.dr-modal [data-a=server]').click()`); ok(await t.ev(`return !!await till(()=>document.querySelectorAll('.pk-card').length===3)`), '选了家里的数据，没换过去'); await t.close();
    const f = await tab(z, { init: seed(`localStorage.setItem('garden-guard-last-sync','5');localStorage.setItem('garden-guard-family-id','other-fam')`) }); await f.go(`${base}/`); if (ok(await f.ev(`return !!await till(()=>/另一家/.test(document.querySelector('.dr-modal')?.textContent),12000)`), `没提醒是另一家的密钥（${z}）`)) { await f.ev(`await till(()=>!document.querySelector('.ld'));${pic}`); await look(f, 'other'); } await f.close();
    const k = await tab(z, { init: `${seed()}window.__api={'/api/sync':[401,{error:'需要家庭密钥'}]}` }); await k.go(`${base}/`); if (ok(await k.ev(`return !!await till(()=>document.querySelector('#fc-key'),12000)`), `没有补填密钥的框（${z}）`)) { await k.ev(`await till(()=>!document.querySelector('.ld'));${pic};${type('#fc-key', 'wrong')};document.querySelector('.dr-modal [data-a=key]').click();await till(()=>document.querySelector('.dr-er').textContent)`); ok(await err(k) === '密钥不对，请再检查一下', `补填密钥填错写的是「${await err(k)}」`); await look(k, 'fckey'); await k.ev(`document.querySelector('#fc-key').focus()`); await look(k, 'fckey-kb', { kb: KB[z] }); } await k.close();
  }],
  ['nopic', V4, async (z) => { // 画一直不到：框和按钮先出来，画到了也不跳
    const { base } = await server('two', { key: KEY, kids: 2 }); const t = await tab(z); await t.cmd('Fetch.enable', { patterns: [{ urlPattern: '*/sprites/*' }] }); const held = []; t.on((d) => { if (d.method === 'Fetch.requestPaused') held.push(d.params.requestId); }); const t0 = Date.now(); await t.go(`${base}/`); await t.ev(`await till(()=>document.querySelector('#k'))`); ok(Date.now() - t0 < 1500 * K, `图不到的时候，框过了 ${Date.now() - t0} 毫秒才出来`); await sleep(400); await look(t, 'nopic-key'); const at = `return ['#k','#go','.dr-w'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round).join()}).join('|')`; const a = await t.ev(at);
    for (const id of held.splice(0)) await t.cmd('Fetch.continueRequest', { requestId: id }); await t.cmd('Fetch.disable'); await t.ev(pic); await sleep(300); const b = await t.ev(at); const far = (x, y) => x.split('|').some((q, i) => q.split(',').some((n, j) => Math.abs(n - y.split('|')[i].split(',')[j]) > (i === 2 ? 14 : 1))); ok(!far(a, b), `画到了以后框跳了（${z}）${a} → ${b}`); await t.close();
    const n = await server('n3', { kids: 3 }); const k = await tab(z); await k.cmd('Fetch.enable', { patterns: [{ urlPattern: '*/sprites/*' }] }); await k.go(`${n.base}/`); ok(await k.ev(`return !!await till(()=>document.querySelector('.pk-card')&&!document.querySelector('.ld'),20000)`), `图一直不到，进不去选孩子（${z}）`); await look(k, 'nopic-pick'); await k.close();
  }],
  ['calm', ['p844'], async (z) => { // 系统设了少动、手机慢
    const { base } = await server('two', { key: KEY, kids: 2 }); const t = await tab(z); await t.cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await t.go(`${base}/`); await t.ev(`await till(()=>document.querySelector('#k'));${pic}`); ok((await t.ev(`return document.getAnimations().length`)) === 0, '系统设了减少动态效果，还有东西在动'); await t.close();
    const s = await tab(z, { init: `Object.defineProperty(navigator,'deviceMemory',{get:()=>1})` }); await s.go(`${base}/`); await s.ev(`await till(()=>document.querySelector('#k'));${pic}`); ok(await s.ev(`return document.querySelector('.dr').classList.contains('dr-calm')&&[...document.querySelectorAll('.dr-lf i')].filter(e=>getComputedStyle(e).display!=='none').length===2`), '慢手机上叶子没变少'); await s.close();
  }],
  ['slow', ['p844', 'l844'], async (z) => { // 网慢：家里的数据 5 秒才回来，也不能先叫孩子起名字
    const { base } = await server('n3', { kids: 3 }); const t = await tab(z, { init: `const F=window.fetch;window.fetch=(u,o)=>String(u).includes('/api/sync')?new Promise(r=>setTimeout(r,5000)).then(()=>F(u,o)):F(u,o)` }); await t.go(`${base}/`); const r = await t.ev(`return await till(()=>document.querySelector('#f-nick')?'起名字':document.querySelector('.pk-card')?'选孩子':'',20000)`); ok(r === '选孩子', `网慢时走到了「${r}」`); await t.close();
  }],
  ['old', ['p844'], async (z) => { // 老页面还开着、还存在缓存里：它要的图标、样式都还在；锁着时能拿的文件没变多
    const { base } = await server('two', { key: KEY, kids: 2 }); const code = async (u) => (await fetch(base + u, { redirect: 'manual' })).status; for (const u of ['/icon.svg', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/icon-maskable-512.png', '/sprites/picker/bg_day_tall.webp', '/sprites/ui/ob_bg.webp', '/sprites/ui/ob_welcome.webp', '/sprites/base/home_scene.webp', '/sprites/login/door_tall.webp', '/sprites/login/door_wide.webp', '/sprites/login/boy.webp', '/sprites/login/door.woff2']) ok(await code(u) === 200, `没登录拿不到 ${u}（${await code(u)}）`); for (const u of ['/door.css', '/js/door.js', '/js/app.js', '/styles.css']) ok(await code(u) === 401, `没登录不该拿到 ${u}（${await code(u)}）`); seen++;
  }],
];
// 一个浏览器里几页一起跑（一页一个干净的环境，互不影响）；GitHub 上机器小，少开两页
const jobs = T.filter(([n]) => !only.length || only.includes(n)).flatMap(([name, sizes, fn]) => sizes.filter((z) => !process.env.SIZE || process.env.SIZE === z).map((z) => ({ name, z, fn }))); const t0 = Date.now(); const all = jobs.length;
await Promise.all(Array.from({ length: Number(process.env.JOBS) || (process.env.CI ? 3 : 6) }, async () => { for (let j; (j = jobs.shift());) { const t1 = Date.now(); try { await j.fn(j.z); } catch (e) { ok(false, `${j.name}（${j.z}）自测自己断了 ${e.message}`); } if (process.env.TIME) console.log(`  ${j.name} ${j.z} ${((Date.now() - t1) / 1000).toFixed(1)} 秒`); } }));
console.log(`· ${all} 组，${((Date.now() - t0) / 1000).toFixed(0)} 秒`);
await tidy(tmp, ...procs, op.br); console.log(fails ? `✗ ${fails} 处有问题（截图 scripts/mini-test/out/login/）` : `✓ 登录前后几页都好：${seen} 张画面`); process.exit(fails ? 1 : 0);
