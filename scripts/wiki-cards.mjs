// 素材库里的「卡片和边框」：node scripts/wiki-cards.mjs（约 20 秒），拍完再跑 node scripts/wiki.mjs
// 自己起空数据的本机服务，用无界面浏览器打开真的游戏，把每一种卡单独拍下来，存 public/_mock/wiki/cards/；顺便记下这张卡用了哪些边框图
// 加新卡：在下面 JOBS 里加一段，用 add(分组, 名字, 说明, 元素) 登记
import { lean } from './open-chrome.mjs'; import { own } from './tidy.mjs'; import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = path.join(ROOT, 'public/_mock/wiki/cards');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const appSrc = fs.readFileSync(path.join(ROOT, 'public/js/app.js'), 'utf8');
const FRAME_ART = /const FRAME_ART = (\{[\s\S]*?\n\});/.exec(appSrc)[1];

// ---------- 每种卡怎么摆出来（在游戏页面里执行） ----------
const PRE = `const app=await import('/js/app.js'),K=await import('/js/kit.js'),ST=await import('/js/store.js'),A=await import('/js/art.js'),D=await import('/js/data.js');
const P=D.PLANTS,RAR=['普通','稀有','史诗','传说','限定'],one=(r,n=0)=>Object.keys(P).filter((k)=>P[k].rarity===r)[n]||Object.keys(P).find((k)=>P[k].rarity===r);
const d0=ST.derive();await document.fonts.load('16px "GG Kuaile"','豆');
const box=(html,css='')=>{const b=document.createElement('div');b.className='wc-box';b.style.cssText='display:grid;gap:18px;padding:18px;position:relative;'+css;b.innerHTML=html;document.querySelector('#view').prepend(b);return b};
const add=(group,name,note,el)=>{if(!el){miss.push(group+' · '+name);return}el.dataset.wc=out.length;out.push({group,name,note})};const out=[],miss=[];`;
const JOBS = {
  plant: { full: true, js: `go('plants');await S(300);tapT('我的伙伴');await S(500);
    const aw=['phoenix','ice_dragon','dragon_fire'].filter((k)=>P[k]);
    const d={...d0,awakened:new Set(aw),plantLevels:{...d0.plantLevels},stars:{...d0.stars},lab:{...d0.lab,shiny:new Set()}};
    const list=RAR.map((r,i)=>{const k=one(r,r==='传说'?2:0);d.plantLevels[k]=1+i;d.stars[k]=i;return [k,r]});
    const b=box(list.map(([k])=>app.plantCard(k,d)).join(''),'grid-template-columns:repeat(2,160px)');
    list.forEach(([k,r],i)=>add('植物卡 · 五种品质',r+'（'+K.rqOf(k)+'）','卡册里的样子：卡框颜色和盾牌是品质，盾牌里是等级，星星只画拿到的',b.children[i]));
    const e=box(aw.map((k)=>app.plantCard(k,d)).join(''),'grid-template-columns:repeat(2,160px)');aw.forEach((k,i)=>add('植物卡 · 特殊状态','觉醒','身后是元素光圈，名字换成紫金名牌',e.children[i]));
    const sd={...d,lab:{...d.lab,shiny:new Set(['sunflower'])}};const f=box(app.plantCard('sunflower',sd),'grid-template-columns:repeat(2,160px)');add('植物卡 · 特殊状态','闪光版','实验室里得到的，身后金光、身前闪光点',f.children[0]);
    const lk={...d,unlockedPlants:new Set(['pea']),activated:new Set()};const g=box(app.plantCard('phoenix',lk)+app.plantCard('pea',lk),'grid-template-columns:repeat(2,160px)');add('植物卡 · 特殊状态','还没得到','灰色加锁',g.children[0]);add('植物卡 · 特殊状态','等着翻开','剪影加问号',g.children[1]);
    const h=box('<div>'+app.plantCard('phoenix',{...d,awakened:new Set()},{big:true})+'</div>','grid-template-columns:260px');add('植物卡 · 特殊状态','大卡','点开卡片详情时的大图',h.children[0].children[0]);` },
  small: { full: true, js: `go('me');await S(500);const d={...d0,plantLevels:{...d0.plantLevels},stars:{...d0.stars},awakened:new Set(['phoenix'])};const ks=RAR.map((r)=>one(r,1));ks.forEach((k,i)=>{d.plantLevels[k]=i+2;d.stars[k]=i});
    const w='grid-template-columns:repeat(3,96px)';const b=box(ks.map((k)=>K.cardTile(k,d)).join(''),w);ks.forEach((k,i)=>add('小卡 · 选出战植物',RAR[i],'对战、地下城、棋局、派遣都用这一套',b.children[i]));
    const c=box(K.cardTile('phoenix',d)+K.cardTile('pea',d,{mark:true,cls:'in-deck'})+K.emptyCard('',''),w);add('小卡 · 选出战植物','已觉醒','右上角的觉醒徽记',c.children[0]);add('小卡 · 选出战植物','选中','底边正中的小对号',c.children[1]);add('小卡 · 选出战植物','空卡位','还没放植物',c.children[2]);` },
  lab: { full: true, js: `go('plants');await S(300);tapT('实验室');await S(600);q('[data-labsec=book]');await S(400);q('[data-booktab=all]');await S(500);
const got={};for(const fm of [...document.querySelectorAll('[data-bookfam]')].map((x)=>x.dataset.bookfam)){q('[data-bookfam="'+fm+'"]');await S(260);q('[data-booktab=all]');await S(260);for(const r of RAR){const el=document.querySelector('.rcp.rq-'+r);if(el&&!got[r]){got[r]=el.cloneNode(true)}}}
    const b=box('','grid-template-columns:repeat(2,170px)');for(const r of RAR)if(got[r]){b.append(got[r]);add('实验室 · 配方卡',r+' · '+(got[r].querySelector('.rcp-foot')?.textContent||''),'品质卡框 + 两个原料圆环 + 加号',got[r])}` },
  lab2: { full: true, js: `go('plants');await S(300);tapT('实验室');await S(900);
    add('实验室 · 坩埚房','整间屋子','上面大锅和四个入口，下面选植物',document.querySelector('.rm.lbr'));` },
  labhid: { full: true, js: `go('plants');await S(300);tapT('实验室');await S(500);q('[data-labsec=hidden]');await S(500);const l=[...document.querySelectorAll('.lab-hc')];
    add('实验室 · 秘境卡','已经得到','隐藏植物',l.find((x)=>x.classList.contains('on')))` },
  labstage: { full: true, js: `go('plants');await S(300);tapT('实验室');await S(500);q('[data-labsec=book]');await S(400);q('[data-booktab=all]');await S(500);
const got={},cl=[];for(const fm of [...document.querySelectorAll('[data-bookfam]')].map((x)=>x.dataset.bookfam)){q('[data-bookfam="'+fm+'"]');await S(260);q('[data-booktab=all]');await S(260);for(const r of RAR){const el=document.querySelector('.rcp.rq-'+r);if(!el||got[r])continue;got[r]=1;el.click();await S(500);const s=[...document.querySelectorAll('.modal-bg')].pop()?.querySelector('.lab-stage');if(s){cl.push([r,s.cloneNode(true)])}await closeAll()}}const b=box('','grid-template-columns:330px');for(const [r,c] of cl){b.append(c);add('实验室 · 配方详情的展台',r,'点开配方后上面的那一块',c)}` },
  labnew: { full: false, js: `go('plants');await S(300);tapT('实验室');await S(600);q('[data-labsec=book]');await S(400);q('[data-booktab=all]');await S(500);const seen=new Set();
    for(const el of document.querySelectorAll('.rcp')){const t=(el.querySelector('.rcp-foot')?.textContent||'').trim();if(seen.has(t))continue;seen.add(t);add('实验室 · 配方卡',t,'新孩子看到的样子',el)}
    q('[data-plback]');await S(500);const m=document.querySelector('.lab-mys');if(m)add('实验室 · 坩埚','本周神秘配方','每周一条线索',m);` },
  labegg: { full: false, js: `go('plants');await S(300);tapT('实验室');await S(500);q('[data-labsec=hidden]');await S(500);add('实验室 · 秘境卡','没得到','魔法蛋',document.querySelector('.lab-hc:not(.on)'));` },
  dex: { full: true, js: `go('plants');await S(300);tapT('怪物图鉴');await S(700);const seen=new Set();
    for(const el of document.querySelectorAll('.zcard')){const c=[...el.classList];const r=c.find((x)=>x.startsWith('rarity-')).slice(7);const t=c.includes('boss')?'Boss':'小怪';const k=t+r;if(seen.has(k))continue;seen.add(k);add('怪物卡 · 图鉴',t+(r==='none'?'':' · '+r),el.querySelector('b').textContent,el)}` },
  dexnew: { full: false, js: `go('plants');await S(300);tapT('怪物图鉴');await S(700);add('怪物卡 · 图鉴','还没见过','剪影和问号',document.querySelector('.zcard.unknown'));` },
  ...Object.fromEntries([0, 1, 2, 3].map((i) => [`md${i}`, { full: true, js: `go('plants');await S(300);tapT('怪物图鉴');await S(700);const by={};for(const el of document.querySelectorAll('.zcard')){const g=el.dataset.zdex.split(':')[0]+[...el.classList].find((x)=>x.startsWith('rarity-'));by[g]||=el}
    const pickd=Object.values(by).filter((x)=>/^(mob|adv2|boss2|week)/.test(x.dataset.zdex));const want=[pickd.find((x)=>x.dataset.zdex.startsWith('mob')),pickd.find((x)=>x.dataset.zdex.startsWith('adv2')),pickd.find((x)=>x.dataset.zdex.startsWith('boss2')),pickd.find((x)=>x.dataset.zdex.startsWith('week'))][${i}];
    const nm=want?.querySelector('b').textContent;want?.click();await S(1200);const m=[...document.querySelectorAll('.modal-bg')].pop();add('怪物卡 · 详情大卡',['地下城小怪','冒险新怪','冒险 Boss','每周 Boss'][${i}],nm+'：背景、蜡封、档案纸、属性图标',m?.querySelector('.modal')||m?.firstElementChild);` }])),
  shop: { full: true, js: `go('shop','reward');await S(900);for(const [t,n] of [['small','小奖励（木框）'],['mid','中奖励（银框）'],['big','大奖励（金框）']]){const el=document.querySelector('.shop-card.tier-'+t);if(el)add('商店 · 奖励卡',n,'框按价格分三档',el)}const g=document.querySelector('.shop-card.game-card');if(g)add('商店 · 奖励卡','游戏时间','换游戏时长',g);` },
  skin: { full: true, js: `go('shop','skin');await S(700);q('[data-skintheme=west]');await S(700);const l=[...document.querySelectorAll('.sw-grid > *')];l.slice(0,2).forEach((x)=>add('商店 · 皮肤卡',x.querySelector('b')?.textContent||'皮肤','西游神话',x));` },
  badge: { full: true, js: `go('badges');await S(700);const s=new Set();for(const el of document.querySelectorAll('.medal-card')){const t=[...el.classList].find((x)=>x.startsWith('tier-')).slice(5)+(el.classList.contains('got')?' · 已拿到':' · 没拿到');if(s.has(t))continue;s.add(t);add('勋章卡',t,el.textContent.trim().replace(/\\s+/g,' ').slice(0,20),el)}` },
  gear: { full: true, js: `go('me');await S(500);const G=await import('/js/gear.js'),E=await import('/js/learn/dgequip.js');const n=G.RARITY.length;const b=box(Array.from({length:n},(_,r)=>'<div>'+E.itemCard(G.rollItem({lv:10,rar:r}),r*2)+'</div>').join(''),'grid-template-columns:330px');for(let r=0;r<n;r++)add('地下城 · 装备卡',G.RARITY[r].name,'边框和底色按品质换',b.children[r].children[0]);` },
  up: { full: true, js: `go('me');await S(500);const mk=(kind,tag,k,desc)=>'<button class="bt-opt kind-'+kind+(k?' rq-'+K.rqOf(k):'')+'"><span class="bt-tag">'+tag+'</span>'+(k?K.qCard(k,64,'bt-ck'):A.sunSvg(56)+'<b>阳光加油</b>')+'<span class="bt-desc">'+desc+'</span></button>';
    const b=box('<div class="bt-opts">'+mk('new','新植物',one('史诗'),'种下一株新的')+mk('up','强化',one('稀有'),'<b class="bt-up-nm">更疼</b><span class="bt-up-tx">伤害 +40%</span>')+mk('all','全局','','所有植物打得更快 +15%')+'</div>','grid-template-columns:350px');[...b.querySelectorAll('.bt-opt')].forEach((x,i)=>add('每日对战 · 三选一卡',['新植物','强化','全局'][i],'升级时选一张',x));` },
  frame: { full: true, js: `go('me');await S(500);const FA=(${FRAME_ART});const nm=Object.fromEntries([...D.FRAMES,...D.ACH_FRAMES,...D.LV_FRAMES].map((f)=>[f.key,f.name]));const ks=Object.keys(FA);
    const b=box(ks.map((k)=>{const a=FA[k];return '<span class="lfa" style="width:140px;height:154px"><span class="lfa-av" style="left:'+a.h[0]+'%;top:'+a.h[1]+'%;width:'+a.h[2]+'%;height:'+(a.h[2]*290/320).toFixed(1)+'%">'+A.plantSvg('pea',84)+'</span><img class="lfa-fr" src="/sprites/ui/frame_'+(a.f||k)+'.webp"></span>'}).join(''),'grid-template-columns:repeat(2,150px)');ks.forEach((k,i)=>add('头像框',nm[k]||k,(D.ACH_FRAMES.find((f)=>f.key===k)?.desc)||(D.FRAMES.find((f)=>f.key===k)?'拿到 '+D.FRAMES.find((f)=>f.key===k).need+' 枚勋章':'升到 '+D.LV_FRAMES.find((f)=>f.key===k)?.lv+' 级'),b.children[i]));` },
};

// ---------- 起服务、起浏览器 ----------
const freePort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-cards-'));
const port = await freePort(); const cport = await freePort();
const srv = spawn(process.execPath, ['server.js'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, PORT: port, HOST: '127.0.0.1', DATA_DIR: path.join(tmp, 'data'), FAMILY_KEY: '' } });
const br = own(spawn(chrome, ['--headless=new', `--remote-debugging-port=${cport}`, `--user-data-dir=${path.join(tmp, 'prof')}`, '--hide-scrollbars', '--mute-audio', ...lean(), 'about:blank'], { stdio: 'ignore' }), tmp);
process.on('exit', () => { srv.kill(); br.kill(); });
const up = async (u) => { for (let i = 0; i < 100; i++) { try { await fetch(u); return true; } catch { await sleep(100); } } return false; };
if (!(await up(`http://127.0.0.1:${port}/`)) || !(await up(`http://127.0.0.1:${cport}/json/version`))) { console.log('✗ 本机服务或浏览器没起来'); process.exit(1); }
const conn = (url) => new Promise((ok, no) => {
  const ws = new WebSocket(url); let id = 0; const wait = new Map(); ws.onerror = no;
  ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result || {}); wait.delete(d.id); };
  ws.onopen = () => ok((method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (wait.delete(i)) r({}); }, 25000); }));
});
const root = await conn((await (await fetch(`http://127.0.0.1:${cport}/json/version`)).json()).webSocketDebuggerUrl);

const now = Date.now(); const day = new Date(now + 8 * 36e5).toISOString().slice(0, 10);
const { NEWS } = await import('../public/js/changelog.js');
function seed(full) { // 假存档，和 check-ui.mjs 同一套：全解锁用「体验包」
  const values = { rate: 2, dailyCap: 60, preGateCap: 20, penaltyCap: 30, zombieCapCut: 10, zombieCutMax: 20, familyNight: 5 };
  const kid = (nickname, avatar) => ({ createdAt: now - 9e8, nickname, avatar, birthday: '', grade: '四年级', gender: 'boy', agreedRules: { values, at: now }, updatedAt: now, battleDeck: ['pea'] });
  const events = full ? [{ id: 'a', ts: now - 36e5, day, device: '自测', kid: 'k1', sun: 99999, type: 'testpack', label: '体验包' }] : [];
  const state = { version: 1, profile: null, kids: { k1: kid('测试豆', 'pea'), k2: kid('小测', 'sunflower') }, settings: { _at: { pinHash: 1 }, pinHash: '3daef02a', updatedAt: 1 }, events };
  const guides = ['tour20', 'tasks', 'shop', 'plants', 'me', 'lab', 'battle', 'dg', 'chess', 'study', 'sport', 'how_battle', 'how_coop', 'how_adv', 'how_dg', 'how_chess'];
  return `if(!sessionStorage.s){sessionStorage.s=1;localStorage.setItem('garden-guard-test-state-v1',${JSON.stringify(JSON.stringify(state))});for(const n of ['garden-guard-test','garden-guard']){localStorage.setItem(n+'-guide-k1',${JSON.stringify(JSON.stringify(guides))});localStorage.setItem(n+'-kid','k1');localStorage.setItem(n+'-news',${JSON.stringify(NEWS[0].id)})}{const d=new Date();localStorage.setItem('gg-bt-intro-k1',d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate())}}`;
}
const HELP = `window.S=(n)=>new Promise(r=>setTimeout(r,n));
window.closeAll=async()=>{for(let i=0;i<12;i++){const m=[...document.querySelectorAll('.modal-bg')].pop();if(!m)break;(m.querySelector('.cp-back,[data-a="ok"],[data-a="no"],[data-h="ok"],.m-x')||m.querySelector('button'))?.click();await S(330)}};
window.q=(s)=>{const e=document.querySelector(s);if(!e)throw new Error('找不到 '+s);e.click()};window.tabTo=(k)=>q('#tabbar [data-tab="'+k+'"]');
window.go=(k,sec)=>{const b=document.createElement('button');if(sec)b.dataset.shopsec=sec;else b.dataset.go=k;document.querySelector('#view').append(b);b.click()};
window.tapT=(s)=>{const b=[...document.querySelectorAll('#view button')].find(x=>x.textContent.trim().startsWith(s));if(!b)throw new Error('找不到按钮「'+s+'」');b.click()};1`;
// 这张卡用到的边框图：里面的图、背景图、边框图，植物怪物本身不算
const USED = `(el)=>{const s=new Set();const put=(u)=>{const m=/\\/sprites\\/((?:cards|ui|lab|dungeon|icons|shop)\\/[^?"')]+\\.webp)/.exec(u||'');if(m&&!/^dungeon\\/(mob|boss)_/.test(m[1]))s.add(m[1])};
  for(const e of [el,...el.querySelectorAll('*')]){if(e.tagName==='IMG')put(e.getAttribute('src'));for(const p of [null,'::before','::after']){const c=getComputedStyle(e,p);if(p&&c.content==='none')continue;put(c.backgroundImage);put(c.borderImageSource)}}return [...s]}`;

const all = {}; const bad = [];
async function run(key) {
  const job = JOBS[key]; const { browserContextId } = await root('Target.createBrowserContext'); const { targetId } = await root('Target.createTarget', { url: 'about:blank', browserContextId });
  const cmd = await conn(`ws://127.0.0.1:${cport}/devtools/page/${targetId}`); let err = '';
  const js = async (e) => { const r = await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); err = r.exceptionDetails?.exception?.description || r.exceptionDetails?.text || ''; return r.result?.value; };
  await cmd('Page.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 1100, deviceScaleFactor: 2, mobile: true });
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: seed(job.full) }); await cmd('Page.navigate', { url: `http://127.0.0.1:${port}/?nosync` });
  for (let i = 0; i < 80 && !(await js(`!!document.querySelector('.pk-card,#tabbar button')`)); i++) await sleep(100);
  await js(`document.querySelector('.pk-card')?.click()`); await sleep(900); await js(HELP); await js('closeAll()'); await sleep(400); await js('closeAll()');
  const r = await js(`(async()=>{${PRE}${job.js};return {out,miss}})()`);
  if (!r?.out) { bad.push(`${key}：${err.split('\n')[0] || '没有回应'}`); return; }
  if (!r.out.length) bad.push(`${key}：一张也没拍到`);
  bad.push(...r.miss.map((x) => `没找到 ${x}`));
  await js(`document.querySelectorAll('.confetti,.toast').forEach((x)=>{x.style.display='none'});const st=document.createElement('style');st.textContent='*,*::before,*::after{animation-play-state:paused!important;transition:none!important}#tabbar{visibility:hidden!important}';document.head.append(st);1`);
  await sleep(500); all[key] = [];
  for (let i = 0; i < r.out.length; i++) {
    const b = await js(`(async()=>{const e=document.querySelector('[data-wc="${i}"]');e.scrollIntoView({block:'center'});await S(120);await Promise.all([...e.querySelectorAll('img')].map((x)=>x.decode?.().catch(()=>0)));const r=e.getBoundingClientRect();const m=6;return {x:Math.max(0,r.left-m)+scrollX,y:r.top-m+scrollY,w:Math.min(innerWidth,r.right+m)-Math.max(0,r.left-m),h:r.height+m*2,used:(${USED})(e)}})()`);
    if (!b || b.w < 20 || b.h < 20) { bad.push(`${r.out[i].name} 拍不到 ${err.split('\n')[0]}`); continue; }
    const s = await cmd('Page.captureScreenshot', { format: 'webp', quality: 88, clip: { x: b.x, y: Math.max(0, b.y), width: b.w, height: b.h, scale: 1 }, captureBeyondViewport: b.h > 1000 });
    if (!s.data) { bad.push(`${r.out[i].name} 没拍成`); continue; }
    const f = `${key}_${i}.webp`; fs.writeFileSync(path.join(OUT, f), Buffer.from(s.data, 'base64')); all[key].push({ ...r.out[i], f, w: Math.round(b.w), h: Math.round(b.h), used: b.used });
  }
  await root('Target.disposeBrowserContext', { browserContextId });
}
const t0 = Date.now(); const only = process.argv.slice(2); const keys = Object.keys(JOBS).filter((k) => !only.length || only.includes(k)); const queue = [...keys];
await Promise.all(Array.from({ length: 6 }, async () => { for (let k; (k = queue.shift());) await run(k); }));
const idx = path.join(OUT, 'index.json'); const old = only.length && fs.existsSync(idx) ? JSON.parse(fs.readFileSync(idx, 'utf8')) : {};
fs.writeFileSync(idx, JSON.stringify({ ...old, ...all }));
console.log(`${Object.values(all).flat().length} 张卡，${((Date.now() - t0) / 1000).toFixed(0)} 秒${bad.length ? `\n✗ ${bad.join('\n✗ ')}` : ''}`);
process.exit(bad.length ? 1 : 0);
