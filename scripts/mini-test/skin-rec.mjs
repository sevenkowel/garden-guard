// 录皮肤的动作（2027-01-01）：真 Chrome（看不见的）里打真的对战、冒险，时间由脚本一格一格往前拨，每秒 30 格，手机竖屏 390×844
//   先开静态服务 python3 -m http.server 8821 -d public，再 URL=http://localhost:8821 node scripts/mini-test/skin-rec.mjs [段名,段名…]（一段约 15 秒；段名在下面 SEG，不写就全录）
//   存到 out/skinrec/：<段>.mp4 整屏录像；<段>-逐格.jpg 从出手前 3 格起连着 36 格，只截植物和怪那一块；<段>-整屏.jpg 几张整屏
//   SEC=录几秒；FPS=1 只量一帧画多久，不录（和旧版比：旧代码另开一个端口）
import { film, sheet } from '../film.mjs'; import { openChrome } from '../open-chrome.mjs'; import { newDir, quit } from '../tidy.mjs'; import { testState } from './bg-lib.mjs'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const SEG = { // 皮肤：种哪株、穿哪件；many：一屏很多株
  日常_飞板手: [['pea', 'shades']], 日常_海盗: [['giant_shroom', 'pirate']], 日常_圣诞: [['sunflower', 'santa']], 日常_宇航员: [['nut', 'astronaut']],
  专属_冰川巨兽: [['ice_pea', 'glacierbeast']], 专属_双炉炮手: [['blaze_pea', 'twinforge']], 专属_星盘乐手: [['muse_star', 'orbitmusic']], 专属_彩虹邮局: [['rainbow_flower', 'rainbowpost']],
  满屏: [['pea', 'shades'], ['giant_shroom', 'pirate'], ['sunflower', 'santa'], ['ice_pea', 'glacierbeast'], ['blaze_pea', 'twinforge'], ['muse_star', 'orbitmusic'], ['rainbow_flower', 'rainbowpost'], ['star', 'cloudhammer']],
  冒险: [['pea', 'shades']] };
const want = (process.argv[2] || Object.keys(SEG).join(',')).split(','); const U = process.env.URL || 'http://localhost:8821'; const OUT = fileURLToPath(new URL('./out/skinrec/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true });
const w = (m) => new Promise((r) => setTimeout(r, m)); const FPS = 30; const SEC = +(process.env.SEC || 8);
const o = await openChrome('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', newDir('gg-skinrec-'), { keepCache: false }); if (!o) process.exit(1); setTimeout(() => { console.log('✗ 超时'); process.exit(1); }, 280000).unref();
const L = await fetch(`http://127.0.0.1:${o.cport}/json`).then((r) => r.json()); const ws = new WebSocket(L.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let id = 0; const cb = {}; let bad = 0;
const err = (t) => { bad++; if (bad < 8) console.log('✗', String(t).slice(0, 500)); };
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) { cb[d.id]?.(d); delete cb[d.id]; } else if (d.method === 'Runtime.exceptionThrown') err(d.params.exceptionDetails.exception?.description); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') err(d.params.args.map((a) => a.description || a.value).join(' ')); };
const S = (method, params = {}) => new Promise((r) => { cb[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const J = async (x) => { const r = await S('Runtime.evaluate', { expression: `(async()=>{const w=(m)=>new Promise((r)=>setTimeout(r,m));${x}})()`, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) err(r.result.exceptionDetails.exception?.description); return r.result.result?.value; };
const shot = async (clip) => Buffer.from((await S('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) })).result.data, 'base64');
await S('Runtime.enable'); await S('Page.enable'); await S('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await S('Emulation.setTouchEmulationEnabled', { enabled: true });
// __hold 以后时间停住，__tick(毫秒) 才往前走一格：录得再慢，动作也是真实的快慢
await S('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const P=performance.now.bind(performance),D=Date.now.bind(Date),R=window.requestAnimationFrame.bind(window),C=window.cancelAnimationFrame.bind(window);let on=0,v=0,v0=0,d0=0,q=[],n=1e6;
performance.now=()=>on?v:P();Date.now=()=>on?Math.round(d0+v-v0):D();window.requestAnimationFrame=(f)=>on?(q.push([++n,f]),n):R((t)=>{if(on)q.push([++n,f]);else f(t);});window.cancelAnimationFrame=(i)=>{q=q.filter((x)=>x[0]!==i);C(i);};
window.__hold=()=>{v=v0=P();d0=D();on=1;};window.__free=()=>{on=0;const l=q;q=[];l.forEach((x)=>R(x[1]));};window.__tick=(ms)=>{v+=ms;const l=q;q=[];for(const x of l)x[1](v);};})()` });
const store = testState(); const SK = 'garden-guard-state-v1'; const st = JSON.parse(store[SK]); const e0 = st.events[0]; Object.values(SEG).flat().forEach(([, k], i) => st.events.push({ ...e0, id: `sr${i}`, type: 'skin', kind: undefined, key: k, label: k, sun: 0 })); st.events.push({ ...e0, id: 'srt', type: 'testpack', kind: undefined, label: '体验包', sun: 99999 });
const res = {};
for (const name of want) {
  const list = SEG[name]; const t0 = Date.now(); st.kids.k1.skins = Object.fromEntries(list); store[SK] = JSON.stringify(st);
  await S('Page.navigate', { url: `${U}/_mock/none.txt?x` }); await w(150); await J(`localStorage.clear();const o=${JSON.stringify(store)};for(const k in o){localStorage.setItem(k,o[k]);localStorage.setItem(k.replace('garden-guard','garden-guard-test'),o[k]);}`);
  await S('Page.navigate', { url: `${U}/?nosync&s=${want.indexOf(name)}` }); await w(1200);
  const on = await J(`for(let i=0;i<60&&!document.querySelector('.hm-map,.base-map,main,#app *');i++)await w(100);const S=await import('/js/store.js');await S.loadWardrobe();window.S=S;return ${JSON.stringify(list)}.map(([p,k])=>S.skinOf(p)===k||p+' 穿的是 '+S.skinOf(p));`); if (on?.some((x) => x !== true)) err(`${name} 没穿上：${on}`);
  if (name === '冒险') {
    await J(`document.querySelectorAll('.modal-bg').forEach((x)=>x.remove()); S.setProfile({mainPlant:'pea'}); const D=await import('/js/data.js'); const {runLevel}=await import('/js/learn/adv-run.js'); runLevel(D.LEVELS.find((l)=>l.id==='night-3'),{manual:true,mode:'normal'}); for(let i=0;i<80&&!(window.__advTest?.zombies||[]).length;i++)await w(100); await w(1200); __hold(); let last=-9e9;
      window.__go=()=>{const T=window.__advTest;const z=(T?.zombies||[]).filter((q)=>!q.dead&&q.hp-q.incoming>0).sort((a,b)=>a.x-b.x)[0];if(z&&performance.now()-last>900){last=performance.now();document.querySelector('[data-move="'+(z.shield>0?z.shieldMove:z.boss?z.phases[0]:z.mv)+'"]')?.click();window.__shots=(window.__shots||0)+1;}return window.__shots||0;}; window.__box=()=>null;`);
  } else {
    await J(`document.querySelectorAll('.modal-bg').forEach((x)=>x.remove()); const L=${JSON.stringify(list)}; const deck=L.map((x)=>x[0]); const {runBattle}=await import('/js/learn/arena.js'); const st={...S.battleStatus(S.derive()),night:false,bonusPicks:0,map:'meadow'}; runBattle({deck,st,onEnd(){}}); for(let i=0;i<100&&!window.__battleTest?.ultNow;i++)await w(50);
      const b=window.__battle,T=window.__battleTest; window.go=()=>{const s=b.state;if(s.placing)b.slot(0);else if(s.pendingPicks&&document.querySelector('#bt-overlay .bt-opt'))b.pick(0);else if(s.paused)(document.querySelector('[data-a="introok"]')||document.querySelector('.modal-bg .m-x')||document.querySelector('.nq [data-quit]')||document.querySelector('#bt-overlay [data-a="foeok"]'))?.click();};
      for(let i=0;i<200&&b.state.clock<300;i++){window.go();await w(40);} const all=T.slots(); all.forEach((q,i)=>{if(q.k)T.clear?.(i);}); const ord=all.map((q,i)=>[q.y,i,q.k]).filter((q)=>!q[2]).sort((x,y)=>x[0]-y[0]).map((q)=>q[1]).filter((_,i)=>i%2); const at=deck.map((k,i)=>ord[deck.length===1?2:i]);
      window.go(); deck.forEach((k,i)=>T.put(at[i],k)); T.wipe(); at.forEach((a,i)=>T.pin(a,['normal','cone','bucket'][i%3],${list.length > 1 ? 3 : 2},0.16)); T.tough(60); await w(1600); window.go(); __hold(); let n=0;
      window.__go=()=>{if(++n%10===0){window.go();T.heal();}const g=T.gl();return g[5]+T.mvs().length*100+(window.__battle.state.kids.length?0:0);};
      window.__box=()=>{const c=document.querySelector('canvas.game').getBoundingClientRect();const D=T.dims();const k=c.width/D.w;const q=T.slots()[at[0]];const f=window.__battle.state.foes.map((z)=>[z.x,z.y]).sort((a,b2)=>Math.hypot(a[0]-q.x*D.unit*k,a[1]-c.top-q.y*D.unit*k)-Math.hypot(b2[0]-q.x*D.unit*k,b2[1]-c.top-q.y*D.unit*k))[0]||[0,0];return {px:c.left+(q.x*D.unit)*k,py:c.top+((c.height/k-D.h)/2+q.y*D.unit)*k,f};};`);
  }
  if (process.env.FPS) {
    await J('__free();await w(300);'); await S('Emulation.setCPUThrottlingRate', { rate: +(process.env.SLOW || 6) }); res[name] = await J(`const f=[];let p=performance.now();const t0=p;const d0=window.__battle?.state;while(performance.now()-t0<9000){await new Promise((q)=>requestAnimationFrame(q));const t=performance.now();f.push(t-p);p=t;window.__go();} const l=f.slice(15).sort((a,b)=>a-b);const d1=window.__battle?.state;return{帧:l.length,平均毫秒:+(l.reduce((a,b)=>a+b,0)/l.length).toFixed(1),中间:+l[l.length>>1].toFixed(1),最慢百分之五:+l[Math.floor(l.length*.95)].toFixed(1),只算画:d1?+((d1.drawT-d0.drawT)/Math.max(1,d1.drawN-d0.drawN)).toFixed(2):0};`); await S('Emulation.setCPUThrottlingRate', { rate: 1 }); console.log(name, JSON.stringify(res[name])); continue;
  }
  const v = film({ out: `${OUT}${name}.mp4`, fps: FPS, args: ['-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'] }); const fr = []; const ns = [];
  const N = SEC * FPS; const bx = await J('return window.__box();');
  for (let i = 0; i < N; i++) { ns.push(await J(`__tick(${1000 / FPS});return window.__go();`)); const b = await shot(); fr.push(b); await v.add(b); }
  await v.end(); fs.writeFileSync(`${OUT}${name}.json`, JSON.stringify({ bx, ns }));
  let s = ns.findIndex((q, i) => i > 20 && q && !ns[i - 1]); if (name === '冒险') s = ns.findIndex((q, i) => i > 20 && q > ns[i - 1]); if (s < 0) { s = 30; console.log(`· ${name}：没看到子弹飞出去，从第 1 秒开始截`); } s = Math.max(0, Math.min(N - 36, s - (name === '冒险' ? 3 : 12)));
  const cut = bx ? (() => { const cx = (bx.px + bx.f[0]) / 2; const cy = (bx.py + bx.f[1]) / 2; const h = Math.max(170, Math.hypot(bx.px - bx.f[0], bx.py - bx.f[1]) + 130); return { x: Math.max(0, Math.min(390 - h, cx - h / 2)), y: Math.max(0, cy - h / 2), h }; })() : null;
  fs.mkdirSync(`${OUT}t`, { recursive: true }); const part = fr.slice(s, s + 36); fs.writeFileSync(`${OUT}t/${name}.cut.json`, JSON.stringify({ s, cut }));
  crop(part, cut, `${OUT}${name}-逐格.jpg`, s); sheet([20, 60, 100, 140, 180, 220].map((i) => fr[Math.min(N - 1, i)]), { out: `${OUT}${name}-整屏.jpg`, cw: 390, ch: 844, cols: 6 });
  console.log(`✓ ${name}：${N} 格，${Math.round((Date.now() - t0) / 1000)} 秒，逐格从第 ${s} 格起`);
}
fs.rmSync(`${OUT}t`, { recursive: true, force: true }); console.log(bad ? `✗ ${bad} 处报错` : `✓ 存到 ${OUT}`); await quit(o.br); process.exit(bad ? 1 : 0);
// 每格只留植物和怪那一块，6 列排开，左上角写第几格
function crop(list, c, out, s) { const h = Buffer.alloc(0); const data = Buffer.concat([h, ...list.flatMap((b) => { const q = Buffer.alloc(4); q.writeUInt32LE(b.length); return [q, b]; })]);
  const py = `import sys,io,struct\nfrom PIL import Image,ImageDraw\nr=sys.stdin.buffer;L=[]\nwhile True:\n h=r.read(4)\n if not h:break\n L.append(r.read(struct.unpack('<I',h)[0]))\nW,H=${c ? '330,330' : '260,563'}\nn=${c ? 6 : 9}\no=Image.new('RGB',(W*n,H*-(-len(L)//n)))\nd=ImageDraw.Draw(o)\nfor i,b in enumerate(L):\n m=Image.open(io.BytesIO(b)).convert('RGB')\n ${c ? `m=m.crop((${Math.round(c.x * 2)},${Math.round(c.y * 2)},${Math.round((c.x + c.h) * 2)},${Math.round((c.y + c.h) * 2)}))` : 'pass'}\n o.paste(m.resize((W-3,H-3),Image.LANCZOS),(i%n*W,i//n*H)); d.text((i%n*W+6,i//n*H+4),str(${s}+i),fill=(255,255,255),stroke_width=2,stroke_fill=(0,0,0))\no.save(sys.argv[1],quality=90)`;
  execFileSync('python3', ['-c', py, out], { input: data, stdio: ['pipe', 'inherit', 'inherit'], maxBuffer: 1e8 }); }
