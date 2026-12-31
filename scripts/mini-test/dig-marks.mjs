// 青青世界：假人按跳跃规则真的走、跳、连跳、爬梯子，把每座地标从头做到尾，再坐一趟车、上下一次层；最后看有没有卡进方块里
//   先 python3 public/_mock/方块花园3D/build.py 重出示意页，再 node scripts/mini-test/dig-marks.mjs [地标…]（全部约 1 分钟；new 只跑三片新地图；写 tree:1 是低年级的走法；LOG=1 看每一步）
import { lean } from '../open-chrome.mjs'; import { own } from '../tidy.mjs'; import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path'; import net from 'net'; import { fileURLToPath } from 'url';
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); const PAGE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../public/_mock/方块花园3D/index.html');
if (!fs.existsSync(PAGE)) { console.log('没有示意页，先跑 python3 public/_mock/方块花园3D/build.py'); process.exit(1); }
async function open(w = 980, h = 760, dpr = 1.5) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'digm-')); const port = await new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const n = s.address().port; s.close(() => ok(n)); }); });
  const br = own(spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', ...(process.env.NOJIT ? ['--js-flags=--jitless'] : []), '--use-angle=metal', '--ignore-gpu-blocklist', `--remote-debugging-port=${port}`, `--user-data-dir=${tmp}/p`, '--hide-scrollbars', '--mute-audio', ...lean(), 'about:blank'], { stdio: 'ignore' }), tmp);
  let l; for (let i = 0; i < 60 && !l; i++) { await wait(150); try { l = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
  const ws = new WebSocket(l.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let id = 0; const cb = {}; const errs = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) cb[d.id](d); else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled') errs.push(d.params.args.map((a) => a.value).join(' ')); };
  const send = (method, params = {}) => new Promise((r) => { cb[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: false });
  const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result.result.value; };
  return { send, ev, errs, go: async (u) => { await send('Page.navigate', { url: u }); await wait(1200); }, shot: async (f, sel = '#dev') => { const c = JSON.parse(await ev(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return JSON.stringify({x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1})})()`)); const r = await send('Page.captureScreenshot', { format: 'png', clip: c, captureBeyondViewport: true }); fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); }, close: () => { ws.close(); br.kill(); } };
}
const FN = `window.flood=(sx,sy,sk,box,lim=60000)=>{const {body,under}=G.P,{climb}=G.K,Q=G.Q;const key=(x,y,k)=>x+','+y+','+k;const st=(x,y,k)=>!body(x+.5,y,k+.5)&&y>=0&&(Q.layerOf(k)===1||y>0||Q.hg(x,k)>=0||under(x+.5,y+.01,k+.5,.05)===0&&Q.vox.has(Q.key(x,-1,-k-1)));
const sup=(x,y,k)=>under(x+.5,y+.01,k+.5,.05)!==null; const plat=(x,k)=>G.U.plats.find(p=>G.U.platOn(p)&&p.m.id==='volcano'&&Math.abs(p.x-x-.5)<p.w&&Math.abs(p.k-k-.5)<p.w);
const seen=new Map(),q=[[sx,sy,sk]];seen.set(key(sx,sy,sk),null);const add=(x,y,k,f)=>{const n=key(x,y,k);if(seen.has(n)||x<box[0]||x>box[1]||k<box[2]||k>box[3])return;seen.set(n,f);q.push([x,y,k]);};
for(let i=0;i<q.length&&i<lim;i++){const [x,y,k]=q[i],f=key(x,y,k);const hang=!sup(x,y,k)&&!plat(x,k);
 for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){if(climb.has(Q.key(x+a,y,-(k+b)-1))||climb.has(Q.key(x+a,y+1,-(k+b)-1))){if(!body(x+.5,y+1,k+.5))add(x,y+1,k,f);}}
 if(hang&&!body(x+.5,y-1,k+.5))add(x,y-1,k,f);
 for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){if(!a&&!b)continue;const d=Math.hypot(a,b);if(d>4.2)continue;const nx=x+a,nk=k+b;if(plat(nx,nk)&&y<3&&d<3.6){add(nx,0,nk,f);continue;}
  const up=hang?0:d<2.3?2:d<3.3?1:0;let y1=null;for(let c=y+up;c>=Math.max(0,y-24);c--){if(body(nx+.5,c,nk+.5)){if(c<=y)break;continue;}if(st(nx,c,nk)&&sup(nx,c,nk)){y1=c;break;}}
  if(y1===null)continue;if(y1<y-14&&Q.layerOf(k)===1)continue;const h=Math.max(y,y1)+(d>1.5?.6:0);if(y1>y&&body(x+.5,y1+.1,k+.5))continue;let ok=true;const n=Math.ceil(d*2);for(let j=1;j<=n&&ok;j++){const t=j/n;if(body(x+.5+a*t,h+.02,k+.5+b*t))ok=false;}if(ok)add(nx,y1,nk,f);}
 }return seen;}`;
const BOT = `window.bot=(id,easy)=>{const {S,P,Q,K,U}=G,m=K.byId[id],q=()=>S.q[id];G.P.newGame();S.learned=true;S.tool=4;S.easy=!!easy;for(const j of ['tree','volcano'])if(j!==id)S.q[j].done=1;if(id==='dragon'||id==='wheel'){const c=S.q.city;c.s=[1,1,1];c.done=1;K.apply(K.byId.city,c);}
 let s,box;if(m.L===0){const g=K.gateOf(m);s=[g.near,g.k,0];box=m.c[0]<0?[-63,12,m.c[2]-30,m.c[2]+30]:[52,127,m.c[2]-30,m.c[2]+30];}else if(m.L===1){s=[8.5,312.5,1];box=[-48,63,300,411];}else{s=[32.5,(id==='temple'?526:m.c[2]-12)+.5,0];box=[0,64,436,564];}
 G.go(s[0],s[1],0,s[2]);const T0=S.t,log=[];let falls=0;const cell=()=>[Math.floor(S.x),Math.round(S.y),Math.floor(S.k)];
 const run=n=>{for(let i=0;i<n;i++)P.step(1/60)};
 const walk=(t,r,h,secs,stop)=>{const e=S.t+secs;let path=null,pi=0,stk=0,last=[0,0,0],tk=0;while(S.t<e){if(stop&&stop())return true;if(S.jump||S.ride||S.warp){P.step(1/60);path=null;if(S.jump&&S.jump.t<.05)falls++;continue;}
  const d=Math.hypot(t.x-S.x,t.k-S.k);if(!stop&&d<r&&Math.abs(S.y-t.y)<h&&!S.air)return true;
  if(!path||tk++>400){if(S.air){S.in={x:0,y:0};P.step(1/60);continue;}tk=0;const f=flood(...cell(),box,30000);let b=null,bd=1e9;for(const k of f.keys()){const [x,y,z]=k.split(',').map(Number);if(Math.abs(y-t.y)>h)continue;const v=Math.hypot(x+.5-t.x,z+.5-t.k)+Math.abs(y-t.y)*.2;if(v<bd){bd=v;b=k;}}if(!b)return false;path=[];while(b){path.push(b.split(',').map(Number));b=f.get(b);}path.reverse();pi=1;}
  if(pi>=path.length){const dx=t.x-S.x,dk=t.k-S.k,n=Math.hypot(dx,dk)||1;S.in=n>.3?{x:dx/n,y:dk/n}:{x:0,y:0};P.step(1/60);if(tk>90)path=null;continue;}
  const [x,y,k]=path[pi],[px,py,pk]=path[pi-1];const dx=x+.5-S.x,dk=k+.5-S.k,n=Math.hypot(dx,dk),dist=Math.hypot(x-px,k-pk);if(n<.35&&(S.air?S.y>=y-.1&&P.climbing:Math.abs(S.y-y)<.6)){pi++;stk=0;continue;}
  const ladder=x===px&&k===pk;if(ladder){let L=null;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(K.climb.has(Q.key(x+a,y-1,-(k+b)-1))||K.climb.has(Q.key(x+a,y,-(k+b)-1)))L=[a,b];if(L){S.in={x:L[0],y:L[1]};P.step(1/60);if(S.y>=y-.15){pi++;const nx=path[pi];if(nx&&!(nx[0]===x&&nx[2]===k))for(let j=0;j<40&&(S.air||j<4);j++)P.step(1/60);}if(++stk>300)path=null;continue;}}
  S.in=n>.08?{x:dx/n,y:dk/n}:{x:0,y:0};const need=y>S.y+.3||dist>1.6;if(need&&!S.air&&n>dist-.6-.5&&S.st>=0)P.jump();if(S.air&&S.up2&&S.vy<1.2&&(y>S.y-.3||n>1.4)&&need)P.jump();P.step(1/60);if(++stk>220){path=null;stk=0;}}
  return false;};
 for(let g=0;g<40&&!q().done;g++){let did='';if(S.hold){const it=m.it[S.hold.i],a=S.hold.i;did='送'+a;const t=K.wp(m,it.to);walk(t,1.5,1.9,60,()=>q().s[a]);}
  else if(U.allDone(m)){did='最后';walk(K.wp(m,m.fin.p),1.2,1.9,90,()=>q().done);}
  else{const L=m.it.map((it,i)=>i).filter(i=>!m.it[i].opt&&U.ready(m,i));const i=L.sort((a,b)=>{const A=K.wp(m,m.it[a].p),B=K.wp(m,m.it[b].p);return Math.hypot(A.x-S.x,A.k-S.k)+Math.abs(A.y-S.y)*2-Math.hypot(B.x-S.x,B.k-S.k)-Math.abs(B.y-S.y)*2;})[0],it=m.it[m.id==='crystal'?q().s.indexOf(0):i],ii=m.it.indexOf(it);did='第'+(ii+1)+'件';
   if(it.k==='push'){const o=U.stoneAt(m,ii);walk({x:o.x,y:0,k:o.k-2.2},.5,1,30);S.in={x:0,y:1};for(let j=0;j<600&&!q().s[ii];j++)P.step(1/60);S.in={x:0,y:-1};run(30);}
   else if(it.k==='turn'){walk(K.wp(m,it.p),1.6,1.9,30);S.in={x:0,y:0};run(300);}
   else if(it.k==='take'&&m.dig){const t=K.wp(m,it.p);if(m.id==='mole')walk({x:t.x,y:0,k:t.k-6},.6,1,40);else walk(t,4.2,2,40);const e=S.t+40;while(S.t<e&&!q().s[ii]){const dx=t.x-S.x,dk=t.k-S.k,n=Math.hypot(dx,dk)||1;S.in={x:dx/n,y:dk/n};P.step(1/60);}}
   else walk(K.wp(m,it.p),1.1,1.9,90,()=>it.k==='carry'?!!S.hold:q().s[ii]);}
  log.push(did+' '+(S.t-T0).toFixed(0)+'s'+(q().done?' 完成':'')+' ['+cell()+']');if(log.length>=14)break;}
 S.in={x:0,y:0};let rides='';if(q().done){S.t0=S.t;for(let i=0;i<300;i++)P.step(1/60);for(const [r,mk,b] of K.BOARD)if(mk===id){const w=K.wp(m,b);G.go(w.x,w.k,0,w.y);S.off2=false;run(60);const on=S.ride&&S.ride.id;let n=0;let my=0;while(S.ride&&n++<9000){P.step(1/60);my=Math.max(my,S.y)}run(30);rides+=' 坐'+r+(on?' '+(n/60).toFixed(0)+'秒 最高'+my.toFixed(0):' 没上去')+' 落在 '+cell()+(P.body(S.x,S.y,S.k)?' 卡住!':'');}
 for(const w of K.WARPS)if(w.m===id){G.go(w.x,w.k,0,w.y);S.off2=false;for(let i=0;i<400;i++){P.step(1/60);if(S.warp&&S.warp.t>=1)S.warp.wait=false;}rides+=' '+w.n+'→层'+Q.layerOf(S.k)+' '+cell();G.go(w.b[0],w.b[2],0,w.b[1]);S.off2=false;for(let i=0;i<400;i++){P.step(1/60);if(S.warp&&S.warp.t>=1)S.warp.wait=false;}rides+=' 回来 '+cell()+(P.body(S.x,S.y,S.k)?' 卡住!':'');}}
 return (q().done?'✓ ':'✗ ')+m.n+(easy?'（低年级）':'')+' 用时 '+(S.t-T0).toFixed(0)+' 秒，掉下去 '+falls+' 次；'+log.join('，')+rides;}`;
// 三片新地图（海底、冰雪国、月亮上）：假人像孩子一样，只跟着游戏里的箭头走、照提示按跳，不自己另外找路，这样连带路一起验
const BOT3 = `window.bot3=(id,easy)=>{const {S,P,Q,K,U,D,F}=G,m=K.byId[id],q=()=>S.q[id];G.P.newGame();S.learned=true;S.tool=4;S.easy=!!easy;for(const j of K.MARKS)if(j.id!==id&&j.L!==undefined){S.q[j.id].done=j.L===m.L||j.id==='tree'||j.id==='volcano'||j.id==='ship'||j.id==='city'?1:0;}
 const p0=K.wp(m,m.land);G.go(p0.x,p0.k,0,p0.y);S.warp=null;q().in=1;const T0=S.t,log=[],bad=[];const cell=()=>[S.x.toFixed(0),S.y.toFixed(1),S.k.toFixed(0)].join();let last='',lt=S.t,jt=0,rec=0;
 const go=(secs,stop)=>{const e=S.t+secs;while(S.t<e){if(stop())return true;const w=D.G.way;let tx,tk;
  if(S.ride||S.warp){S.in={x:0,y:0};P.step(1/40);if(S.warp&&S.warp.t>=1)S.warp.wait=false;continue;}
  if(w&&w.length){const n=w[Math.min(w.length-1,D.G.i+1)];let t=n;if(D.G.i>=w.length-1&&S.goal){t=S.goal;}tx=t.x;tk=t.k;}else if(S.goal){tx=S.goal.x;tk=S.goal.k;}else{tx=S.x;tk=S.k;}
  const dx=tx-S.x,dk=tk-S.k,n=Math.hypot(dx,dk);S.in=n>.12?{x:dx/Math.max(n,.6),y:dk/Math.max(n,.6)}:{x:0,y:0};const tip=D.G.tip;jt-=1/40;
  if(m.L===3){let up=tip==='swim';if(w){const a=w[Math.min(w.length-1,D.G.i+2)];if(a&&a.y>S.y+.2)up=true;}else if(S.goal&&(S.goal.y||0)>S.y+.4)up=true;if(up){if(!S.jhold)P.jump();}else if(S.jhold)P.jumpUp();}
  else if((tip==='jump'||tip==='over'||tip==='jump2')&&!S.air&&jt<=0){P.jump();jt=.25;}else if(tip==='again'&&S.air&&S.vy<1.5&&S.up2)P.jump();
  const x0=S.x,y0=S.y,k0=S.k;P.step(1/40);rec=P.body(S.x,S.y,S.k)?rec+1:0;if(rec===12)bad.push('卡进方块 '+cell());if(isNaN(S.x+S.y+S.k))throw Error('NaN '+cell());}return stop();};
 /* 滑雪场：从雪道上随便哪儿出发，跟着箭头都要能走到最上面那只小企鹅 */if(id==='ski'){for(const [x,z] of [[0,-18],[4,-18],[-4,-17],[2,-16],[5,-12],[0,-9],[-3,-3],[3,2]]){const w=K.wp(m,[x,0,z]);let y=24;while(y>0&&!P.body(w.x,y-.02,w.k))y-=.5;q().s=q().s.map((v,i)=>i<2?1:0);S.hold=null;G.go(w.x,w.k,0,Math.round(y));S.vx=S.vk=0;const t1=S.t;if(!go(60,()=>S.hold))bad.push('雪道 '+[x,z]+' 出发卡住，停在 '+cell());}q().s=q().s.map(()=>0);S.hold=null;G.go(p0.x,p0.k,0,p0.y);}
 let t='';while(!q().done&&S.t-T0<900){const c=q().s.reduce((a,b)=>a+(b?1:0),0)+(S.hold?.5:0);if(!go(75,()=>q().done||q().s.reduce((a,b)=>a+(b?1:0),0)+(S.hold?.5:0)!==c)){const g=S.goal;log.push('停在 '+cell()+' 要去 '+(g?[g.t,g.x.toFixed(0),(g.y||0).toFixed(0),g.k.toFixed(0)]:'没有')+' 路 '+(D.G.way?D.G.way.length+(D.G.way.part?'断':'')+' 到第'+D.G.i+' 下一步 '+JSON.stringify(D.G.way[D.G.i+1]):'无')+' '+D.G.tip);break;}log.push(c+'→'+(S.t-T0).toFixed(0)+'s');}
 let more='';const ok=q().done;S.in={x:0,y:0};P.jumpUp();if(ok){for(let i=0;i<160;i++)P.step(1/40);if(P.body(S.x,S.y,S.k))bad.push('做完卡住 '+cell());for(const [r,mk,b] of K.BOARD)if(mk===id){const w=K.wp(m,b);G.go(w.x,w.k,0,w.y);if(P.body(S.x,S.y,S.k))bad.push('上车点在方块里');S.off2=false;for(let i=0;i<50;i++)P.step(1/40);const on=S.ride&&S.ride.id;let n=0,my=0;while(S.ride&&n++<5000){P.step(1/40);my=Math.max(my,S.y);}for(let i=0;i<60;i++)P.step(1/40);more+=' 坐'+r+(on?(n/40).toFixed(0)+'秒 最高'+my.toFixed(0):' 没上去')+' 落在 '+cell()+(P.body(S.x,S.y,S.k)?' 卡住!':'');}
  if(m.perk){const v=S[m.perk];if(!v.on||P.body(v.x,v.y||0,v.k))bad.push('车放在方块里 '+[v.on,v.x,v.y,v.k]);G.go(v.x,v.k-3,0,0);S.offt=0;for(let i=0;i<120&&!S.drive;i++){S.in={x:0,y:1};P.step(1/40);}more+=' 骑'+m.perk+(S.drive?'':' 没上去');for(let i=0;i<200;i++){S.in={x:Math.sin(i/40),y:Math.cos(i/40)};if(i%50===0)P.jump();if(i%50===30)P.jumpUp();P.step(1/40);rec=P.body(S.x,S.y,S.k)?rec+1:0;if(rec===12)bad.push('骑着卡住 '+cell());}S.in={x:0,y:0};P.jumpUp();G.act();for(let i=0;i<60;i++)P.step(1/40);if(S.drive)bad.push('下不来');}}
 return (ok&&!bad.length?'✓ ':'✗ ')+m.n+(easy?'（低年级）':'')+' 用时 '+(S.t-T0).toFixed(0)+' 秒；'+log.join('，')+more+(bad.length?' ‼ '+bad.slice(0,3).join('；'):'');}`;
// 去新地图的三条路 + 六站小火车：真的站上去，看落在哪儿
const ROADS = `(()=>{const {S,P,Q,K}=G,o=[];P.newGame();S.learned=true;for(const m of K.MARKS){const q=S.q[m.id];q.done=1;q.in=1;q.s=q.s.map(()=>1);K.apply(m,q);}for(const g of Q.GATES)g.done=true;const ride=(x,y,k)=>{G.go(x,k,0,y);if(P.body(S.x,S.y,S.k))return'起点在方块里!';const L=Q.layerOf(S.k);S.off2=false;let n=0;for(let i=0;i<400;i++){P.step(1/40);if(S.warp){n=1;if(S.warp.t>=1)S.warp.wait=false;}}return (n?'':'没动! ')+Q.LAYERS[L].n+'→'+Q.LAYERS[Q.layerOf(S.k)].n+' '+[S.x,S.y,S.k].map(v=>v.toFixed(0))+(P.body(S.x,S.y,S.k)?' 卡住!':'')+(P.under(S.x,S.y+.3,S.k,.8)===null&&Q.layerOf(S.k)!==3?' 悬空!':'');};
 for(const w of K.WARPS){o.push(w.n+'：'+ride(w.x,w.y,w.k)+'，'+ride(w.b[0],w.b[1],w.b[2]));}for(const s of K.STOPS)o.push('火车：'+ride(s[1],s[2],s[3]));return o.join(String.fromCharCode(10));})()`;
const NEW = 'coral whale octo atlan icefort mammoth aurora ski base palace crater ring'.split(' ');
const ALL = 'ship city tree mole dragon volcano wheel giant light dino crystal temple'.split(' ').concat(NEW, 'roads'); const list = process.argv.slice(2).length ? process.argv.slice(2).flatMap((v) => (v === 'new' ? [...NEW, 'roads'] : [v])) : ALL; let bad = 0;
await Promise.all([0, 1, 2, 3].map(async () => {
  let p = null; while (list.length) {
    const [id, easy] = list.shift().split(':');
    if (!p) { p = await open(640, 360, 1); await p.go('file://' + encodeURI(PAGE)); for (let i = 0; i < 80 && !await p.ev('!!window.READY'); i++) await wait(250); await p.ev('G.pause(true)'); await p.ev(FN); await p.ev(BOT); await p.ev(BOT3); }
    let r; if (id === 'roads') { r = await p.ev(ROADS); const k = !/!/.test(r); if (!k) bad++; console.log(k ? '✓ 上天入地的路、环线小火车都通' : '✗ 路\n' + r); continue; } try { r = await p.ev(`${NEW.includes(id) ? 'bot3' : 'bot'}('${id}',${easy ? 1 : 0})`); } catch (e) { r = `✗ ${id} ${e.message.slice(0, 200)}`; } const ok = r.startsWith('✓') && !/卡住|没上去/.test(r) && !p.errs.length; if (!ok) bad++;
    console.log((ok ? r.split('；')[0] + (process.env.LOG ? r.split('；')[1] : '') + (r.match(/ (坐|骑|通天藤|矿井).*/)?.[0] || '') : `✗ ${r}`), p.errs.splice(0).slice(0, 2).join(' '));
  } p?.close();
}));
console.log(bad ? `有 ${bad} 座没过 ✗` : '全部通过'); process.exit(bad ? 1 : 0);
