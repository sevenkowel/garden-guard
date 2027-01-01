// 加载页过了以后图齐不齐（12-27，用户嫌「loading 完了进去，图还在一张张往外冒」）：node scripts/check-ui.mjs --load [入口…]
//   故意让每张图慢一拍（默认 700 毫秒，--load=1500 可以改），一个入口一个入口地真的点进去；加载页消失那一刻起看 1 秒：
//   · 页面上看得见的 <img>、样式里的背景图、边框图，还没下完的
//   · 画布想画、但还没下完的（读了 complete 是 false，或者拿没下完的图去画，隔开两帧以上都这样才算）
//   有一张就是 ✗。新游戏不用登记图：小游戏名单从 rules.js 现读，大厅海报从页面上现读，海报上有、下面 ENTRIES 里没有的会报「没登记」
//   --load --table 打印整张表；--late：图一直下不来，看最多等多久放行、放行以后是不是白板（截图 out/ui/late-<入口>.jpg）
import fs from 'node:fs';
import path from 'node:path';

const HOUSE = `(await import('/js/play/house.js'))`; const STUDY = `(await import('/js/study.js'))`;
const tab = (t, sub, sel) => `q('[data-tab=${t}]')${sub ? `;await S(60);${sel || `q('[data-${t}sec=${sub}]')`}` : ''}`;
// 入口 → [怎么点开, [接着点的那一步, 怎么点]…]。那一步也要：盖着加载页（或者还停在原来那一页），等图齐了再露出来
export const ENTRIES = {
  home: [`location.hash=''`],
  tasks: [tab('tasks')], taskday: [tab('tasks', 'today', `q('[data-tasksec=today]')`)],
  study: [tab('study')],
  lobby: [tab('sport')], make: [`q('[data-tab=sport]');await S(60);q('[data-act=make]')`],
  shop: [tab('shop')], reward: [tab('shop', 'reward', `q('[data-shopsec=reward]')`)], skins: [tab('shop', 'skin', `q('[data-shopsec=skin]')`)],
  room: [`q('[data-bm=cards]')`], me: [`go('me')`],
  bank: [tab('shop', 'bank', `q('[data-bank]')`)],
  workshop: [`${STUDY}.openWorkshop(()=>{})`],
  exped: [`q('[data-tab=sport]');await S(60);q('[data-act=expedition]')`],
  playhouse: [`q('[data-tab=sport]');await S(60);q('[data-act=playhouse]')`],
  hangar: [`const H=await import('/js/play/house.js');H.openFor('plane');await S(500);q('.ph-one [data-a=hangar]')`],
  battle: [`q('[data-tab=sport]');await S(60);q('[data-act=battle]')`, ['开打', `document.querySelector('.modal-bg [data-a=go]').click()`]],
  adv: [tab('sport', 'adv', `q('[data-sportsec=adv]')`), ['世界', `q('[data-openworld=day]')`], ['开打', `(await import('/js/adventure.js')).runLevel((await import('/js/data.js')).LEVELS[0],{manual:true,mode:'normal'})`]],
  exercise: [`const b=document.createElement('button');b.dataset.ex='jack';document.querySelector('#view').append(b);b.click()`],
  dg: [tab('sport', 'dg', `q('[data-sportsec=dg]')`), ['开打', `window.__openRun({mode:'dungeon',theme:'ice'})`]],
  tower: [`window.__openRun({mode:'tower',floor:3})`],
  chess: [tab('sport', 'chess', `q('[data-sportsec=chess]')`)],
  raid: [`q('[data-tab=sport]');await S(60);q('[data-raid]')`],
  dig: [`q('[data-tab=sport]');await S(60);q('[data-dig]')`],
  evo: [`q('[data-tab=sport]');await S(60);q('[data-evo]')`, ['开打', `window.__evo.begin()`]],
  tale: [`q('[data-tab=sport]');await S(60);q('[data-tale]')`, ['出发', `window.__tale.begin()`]],
  dun: [`q('[data-tab=sport]');await S(60);q('[data-dun]')`, ['出发', `window.__dun.start('f1')`]],
};
// 量具自己有没有睡着：故意做两个「加载页收了图才开始下」的假入口（一个是页面上的图，一个画在画布里），量不出来就是量具坏了
const GONE = `(await import('/js/loading.js')).withLoad('page',()=>S(300),{delay:0});for(;;){if(!document.querySelector('.ld:not(.ld-out)'))break;await new Promise(r=>requestAnimationFrame(r))}`;
const TRAPS = {
  _trap1: [`${GONE};document.body.insertAdjacentHTML('beforeend','<img src="/sprites/skins/theme2_sea.webp?x" style="position:fixed;left:0;top:0;width:200px;height:200px;z-index:999">')`],
  _trap2: [`${GONE};const c=document.createElement('canvas').getContext('2d');const i=new Image();i.src='/sprites/skins/theme2_dino.webp?x';(function f(){if(i.complete)return;c.drawImage(i,0,0);requestAnimationFrame(f)})()`],
};
export async function allEntries(ROOT) {
  const { GAMES } = await import(path.join(ROOT, 'public/js/play/rules.js')).catch(() => ({ GAMES: [] })); const E = { ...ENTRIES };
  const keys = GAMES.length ? GAMES.map((g) => g.key) : [...fs.readFileSync(path.join(ROOT, 'public/js/play/rules.js'), 'utf8').matchAll(/^ {2}\{ key: '(\w+)', name: '/gm)].map((m) => m[1]);
  for (const k of keys) E[`mg_${k}`] = [`${HOUSE}.start('${k}',1)`];
  const ls = /const LOAD = \{([\s\S]+?)\};/.exec(fs.readFileSync(path.join(ROOT, 'public/js/cls/shell.js'), 'utf8')); for (const k of [...[...ls[1].matchAll(/(\w+): \(\) =>/g)].map((m) => m[1]), '1a2', 'e1a1', 'c2a1', 'e3b1', 'spoon', 'quake']) E[`les_${k}`] = [`${STUDY}.openLessonPage('${k}')`]; // 小节课：单独写了文件的那几节，再加几节走模板的
  return E;
}

// 放进页面里的量具：要在页面自己的脚本之前跑
export const PROBE = `(()=>{const L=window.__L={t0:0,T:0,seen:0,want:new Map(),born:new Map()};const now=()=>performance.now();performance.setResourceTimingBufferSize?.(9000);
const P=HTMLImageElement.prototype;const c=Object.getOwnPropertyDescriptor(P,'complete').get;const nw=Object.getOwnPropertyDescriptor(P,'naturalWidth').get;
const cut=(u)=>{try{const x=new URL(u,location.href);return x.protocol==='data:'?'':decodeURI(x.pathname)}catch{return ''}};
const miss=(i)=>{if(!L.T||i.isConnected)return;const u=cut(i.src);if(!u)return;const t=now();const w=L.want.get(u);if(w)w[1]=t;else L.want.set(u,[t,t])};
Object.defineProperty(P,'complete',{configurable:true,get(){const v=c.call(this);if(!v)miss(this);return v}});
const D=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(i,...a){if(i instanceof HTMLImageElement&&!c.call(i))miss(i);return D.call(this,i,...a)};
const cover=()=>{if(window.__dun&&window.__dun.page==='go')return document.body;const l=[...document.querySelectorAll('.ld:not(.ld-out),.ld-in-page')].pop();return l||null};
const tick=()=>{if(L.t0){const n=now();if(cover()){L.seen||=n;L.T=0;L.want.clear();L.dom=null}else if(!L.T&&(L.seen||n-L.t0>150)){L.T=n;L.dom=scan();L.dom2=null}else if(L.T&&!L.dom2&&n-L.T>400)L.dom2=scan()}requestAnimationFrame(tick)};requestAnimationFrame(tick);
const scan=()=>{const got=new Set(performance.getEntriesByType('resource').map(e=>cut(e.name)));const out=new Set();const see=(e)=>{const r=e.getBoundingClientRect();if(r.width<3||r.height<3||r.right<2||r.bottom<2||r.left>innerWidth-2||r.top>innerHeight-2)return false;const x=Math.max(1,Math.min(innerWidth-2,r.left+r.width/2));const y=Math.max(1,Math.min(innerHeight-2,r.top+r.height/2));const top=document.elementsFromPoint(x,y);const own=top.indexOf(e);if(own<0&&getComputedStyle(e).pointerEvents!=='none')return false;for(const t of top){if(t===e||e.contains(t)||t.contains(e))break;if(t.matches('canvas.rd-cv,.arena'))return false}return e.checkVisibility?e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}):true};
for(const i of document.images)if(!i.closest('.ld,.toast')&&i.getAttribute('src')&&!c.call(i)&&see(i))out.add(cut(i.src));
for(const e of document.body.querySelectorAll('*')){if(e.closest('.ld,.toast,svg'))continue;let l='';for(const p of [null,'::before','::after']){const s=getComputedStyle(e,p);if(p&&s.content==='none')continue;l+=s.backgroundImage+s.borderImageSource}if(!l.includes('url('))continue;const us=[...l.matchAll(/url\\("([^"]+)"\\)/g)].map(m=>cut(m[1])).filter(u=>u.startsWith('/sprites/')&&!got.has(u));if(us.length&&see(e))us.forEach(u=>out.add(u))}
return [...out].filter(Boolean)};
L.go=()=>{L.t0=now();L.T=0;L.seen=0;L.want.clear();L.dom=L.dom2=null;L.n0=performance.getEntriesByType('resource').length};
L.end=()=>{const w=[...L.want].filter(([,[a,b]])=>b-a>40&&a-L.T<1000).map(([u])=>u);const all=performance.getEntriesByType('resource').slice(L.n0).filter(e=>/sprites/.test(e.name));return{T:Math.round(L.T-L.t0),seen:L.seen?Math.round(L.seen-L.t0):0,cv:w,dom:[...new Set([...(L.dom||[]),...(L.dom2||[])])],before:all.filter(e=>e.responseEnd<=L.T).length,after:all.filter(e=>e.responseEnd>L.T).length}}})()`;

export async function loadRun({ root, conn, cport, port, V, seed, dir, ROOT, lag, only, table, late }) {
  fs.mkdirSync(dir, { recursive: true }); const E = await allEntries(ROOT); if (!only.length && !late && !table) Object.assign(E, TRAPS); const names = only.length ? only.filter((k) => E[k]) : Object.keys(E); const rows = []; const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let posters = null;
  const one = async (k) => {
    const { browserContextId } = await root.cmd('Target.createBrowserContext'); const { targetId } = await root.cmd('Target.createTarget', { url: 'about:blank', browserContextId });
    const t = await conn(`ws://127.0.0.1:${cport}/devtools/page/${targetId}`); const errs = []; let slow = 0; let flying = 0;
    const js = async (e) => (await t.cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
    t.on((d) => {
      if (d.method === 'Fetch.requestPaused') { flying++; const go = () => { flying--; t.cmd('Fetch.continueRequest', { requestId: d.params.requestId }); }; const pic = /\/sprites\//.test(d.params.request.url); if (slow) setTimeout(go, !pic ? 60 : late ? 60000 : slow); else go(); }
      if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception?.description || '').slice(0, 200));
    });
    for (const x of ['Page', 'Runtime', 'Network']) await t.cmd(`${x}.enable`);
    await t.cmd('Emulation.setDeviceMetricsOverride', { width: V.w, height: V.h, deviceScaleFactor: 1, mobile: true });
    await t.cmd('Page.addScriptToEvaluateOnNewDocument', { source: seed(V) }); await t.cmd('Page.addScriptToEvaluateOnNewDocument', { source: PROBE });
    await t.cmd('Fetch.enable', { patterns: [{ urlPattern: '*/sprites/*' }, { urlPattern: '*/js/*' }] });
    await t.cmd('Page.navigate', { url: `http://127.0.0.1:${port}/?nosync` });
    for (let i = 0; i < 150 && !(await js(`!!document.querySelector('.pk-card,#tabbar button')`)); i++) await sleep(100);
    await js(`(async()=>{window.S=(n)=>new Promise(r=>setTimeout(r,n));window.q=(s)=>{const e=document.querySelector(s);if(!e)throw new Error('找不到 '+s);e.click()};window.go=(k)=>{const b=document.createElement('button');b.dataset.go=k;document.querySelector('#view').append(b);b.click();b.remove()}})()`);
    const steps = [['', E[k][0]], ...E[k].slice(1)];
    const act = async (label, code, first) => {
      slow = lag; if (!(first && k === 'home')) await js(`__L.go()`);
      await js(`(async()=>{window.__e='';(async()=>{${code}})().catch(e=>{window.__e=String(e&&e.message||e)})})()`);
      const t1 = Date.now(); const max = late ? 20000 : 25000; while (Date.now() - t1 < max) { const s = await js(`__L.T?performance.now()-__L.T:-1`); if (s > 1150) break; await sleep(100); }
      const r = await js(`__L.end()`); const e = await js(`window.__e||''`); if (e) errs.push(e);
      const s = await t.cmd('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); const nm = `${k}${label ? `-${label}` : ''}`; if (s.data) fs.writeFileSync(path.join(dir, `${late ? 'late' : 'load'}-${nm}.jpg`), Buffer.from(s.data, 'base64'));
      rows.push({ k: nm, ...r, errs: errs.splice(0) }); slow = 0;
    };
    // 开门：先正常进到首页，加载页自己的图下好，再开始慢
    if (k === 'home') { slow = lag; await js(`__L.go()`); }
    await js(`document.querySelector('.pk-card')?.click()`);
    if (k !== 'home') { await sleep(2500); await js(`document.querySelectorAll('.modal-bg').forEach(m=>(m.querySelector('.m-x,[data-a="ok"],[data-h="ok"]')||m.querySelector('button'))?.click())`); await sleep(500); errs.length = 0; }
    if (k === 'lobby') posters = 1;
    for (let i = 0; i < steps.length; i++) { if (i) { for (let n = 0; n < 60 && flying; n++) await sleep(100); await sleep(700); } await act(steps[i][0], steps[i][1], !i); }
    if (k === 'lobby') posters = await js(`[...document.querySelectorAll('#view .lb [data-dig],#view .lb [data-raid],#view .lb [data-tale],#view .lb [data-evo],#view .lb [data-dun],#view .lb button')].map(b=>b.dataset.sportsec||(b.dataset.act)||Object.keys(b.dataset).find(x=>!['i'].includes(x))||b.className)`);
    await root.cmd('Target.disposeBrowserContext', { browserContextId });
  };
  const q = [...names]; await Promise.all(Array.from({ length: Number(process.env.JOBS) || (process.env.CI ? 3 : 8) }).map(async () => { while (q.length) { const k = q.shift(); try { await one(k); } catch (e) { rows.push({ k, errs: [String(e)], cv: [], dom: [] }); } } }));
  const ord = (r) => names.indexOf(r.k.split('-')[0]); rows.sort((a, b) => ord(a) - ord(b)); let bad = 0; const short = (l) => l.map((u) => u.replace('/sprites/', '').replace('.webp', '')).join(' ');
  for (const r of rows) {
    if (TRAPS[r.k]) { if (!((r.cv?.length || 0) + (r.dom?.length || 0))) { bad++; console.log(`✗ 量具坏了：故意缺图的假入口 ${r.k} 没量出来`); } continue; }
    const n = (r.cv?.length || 0) + (r.dom?.length || 0); const wrong = late ? !(r.T > 0) || r.T > 11000 : n || !(r.T > 0); if (wrong || r.errs.length) bad++;
    if (table) console.log(`| ${r.k} | ${r.seen ? '有' : '没有'} | ${r.before} | ${n} | ${r.after} | ${short([...(r.dom || []), ...(r.cv || [])]).slice(0, 160)} |`);
    else console.log(`${wrong || r.errs.length ? '✗' : '✓'} ${r.k}：${r.seen ? `加载页 ${r.seen}～${r.T} 毫秒` : `没有加载页（量的是第 ${r.T} 毫秒）`}，等好了 ${r.before} 张，进去以后还缺 ${n} 张${n ? `：${short([...(r.dom || []), ...(r.cv || [])]).slice(0, 400)}` : ''}${r.errs.length ? `；报错 ${r.errs[0]}` : ''}`);
  }
  if (process.env.WHY) console.log('大厅海报：', posters); const KNOWN = new Set([...names, 'expedition', 'act']); if (Array.isArray(posters)) for (const p of posters) if (!KNOWN.has(p) && !Object.values(ENTRIES).some((e) => e[0].includes(`data-${p}`) || e[0].includes(`=${p}]`))) { bad++; console.log(`✗ 大厅海报「${p}」没登记：在 scripts/check-load.mjs 的 ENTRIES 里加一行怎么点开`); }
  return bad;
}
