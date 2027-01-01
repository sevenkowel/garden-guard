// 素材盘点用：借 check-ui.mjs 走遍每一页，存截图，并记下每张图在手机上多大、在哪一页、有没有左右翻过来
//   node scripts/art-audit/ui.mjs [--size=390x844] 页名…  → out/audit/ui/<看法>-<页>.jpg 和 .json。画布里画的也记
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = fileURLToPath(new URL('..', import.meta.url)); const OUT = path.join(HERE, 'mini-test/out/audit/ui'); fs.mkdirSync(OUT, { recursive: true });
const REC = String.raw`(()=>{const R=window.__R={};const inner=new WeakMap();const P=CanvasRenderingContext2D.prototype;const o=P.drawImage;let deep=0,k=0;
const pathOf=(s)=>{s=decodeURIComponent(String(s||''));const i=s.indexOf('/sprites/');return i<0?'':s.slice(i+9).split('?')[0].replace(/["')]+$/,'')};
const add=(p,w,h,f,sq)=>{const r=R[p]||(R[p]={n:0,w:0,h:0,l:0,r:0,sq:9});r.n++;if(w*h>r.w*r.h){r.w=Math.round(w*10)/10;r.h=Math.round(h*10)/10}r[f?'l':'r']++;r.sq=Math.min(r.sq,sq)};
const note=(c,im,a)=>{const isC=im instanceof HTMLCanvasElement||(window.OffscreenCanvas&&im instanceof OffscreenCanvas);const src=isC?inner.get(im):pathOf(im.src);if(!src||(isC&&!src.size))return;const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;const [sw,sh,dw,dh]=a.length>=8?[a[2],a[3],a[6],a[7]]:a.length>=4?[iw,ih,a[2],a[3]]:[iw,ih,iw,ih];const t=c.getTransform();const sx=Math.hypot(t.a,t.b),sy=Math.hypot(t.c,t.d);const f=(t.a*t.d-t.b*t.c)*Math.sign(dw||1)*Math.sign(dh||1)<0;const W=Math.abs(dw)*sx,H=Math.abs(dh)*sy;if(!W||!H)return;const sq=(W/Math.abs(sw||1))/(H/Math.abs(sh||1));const cv=c.canvas;
const main=cv.isConnected;if(!main){let m=inner.get(cv);if(!m)inner.set(cv,m=new Map());if(!isC){if(m.size<60)m.set(src,[W,H,f,sq])}else for(const [p,v] of src)if(m.size<60)m.set(p,[v[0]*W/Math.abs(sw),v[1]*H/Math.abs(sh),v[2]!==f,v[3]*sq]);return}
const css=cv.width/(cv.offsetWidth||cv.width);if(!isC)add(src,W/css,H/css,f,sq);else for(const [p,v] of src)add(p,v[0]*W/Math.abs(sw)/css,v[1]*H/Math.abs(sh)/css,v[2]!==f,v[3]*sq)};
P.drawImage=function(im,...a){if(!deep){k++;if(k<6000||k%4===0){try{note(this,im,a)}catch(e){}}}deep++;try{return o.call(this,im,...a)}finally{deep--}};
window.__collect=()=>{const D={};const put=(p,w,h,f,how)=>{if(!p||w<1||h<1)return;const r=D[p]||(D[p]={n:0,w:0,h:0,l:0,r:0,how});r.n++;r[f?'l':'r']++;if(w*h>r.w*r.h){r.w=Math.round(w*10)/10;r.h=Math.round(h*10)/10}};
const flip=(e)=>{let s=1;for(let x=e;x&&x!==document.body;x=x.parentElement){const t=getComputedStyle(x).transform;if(t&&t!=='none'){const m=new DOMMatrix(t);if(m.a*m.d-m.b*m.c<0)s=-s}}return s<0};
for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.width<1||r.height<1)continue;const cs=getComputedStyle(e);if(cs.visibility==='hidden')continue;
if(e.tagName==='IMG'){let w=r.width,h=r.height;if(cs.objectFit==='contain'&&e.naturalWidth){const k=Math.min(w/e.naturalWidth,h/e.naturalHeight);w=e.naturalWidth*k;h=e.naturalHeight*k}put(pathOf(e.currentSrc||e.src),w,h,flip(e),'图')}
if(e.tagName==='image')put(pathOf(e.href&&e.href.baseVal),r.width,r.height,flip(e),'图');
for(const ps of [null,'::before','::after']){const c=ps?getComputedStyle(e,ps):cs;if(ps&&(c.content==='none'||c.content==='normal'))continue;for(const v of [c.backgroundImage,c.borderImageSource,c.maskImage||c.webkitMaskImage])if(v&&v.includes('/sprites/'))for(const m of v.matchAll(/url\(([^)]+)\)/g))put(pathOf(m[1]),ps?parseFloat(c.width)||r.width:r.width,ps?parseFloat(c.height)||r.height:r.height,false,v===c.borderImageSource?'边框':'底图')}}
const cc=JSON.parse(JSON.stringify(R));for(const k in R)delete R[k];return {dom:D,cv:cc}};})()`;
let s = fs.readFileSync(path.join(HERE, 'check-ui.mjs'), 'utf8'); const must = (a, b) => { if (!s.includes(a)) throw new Error(`check-ui.mjs 里没有这一段了：${a.slice(0, 60)}`); s = s.replace(a, () => b); };
must("'scripts/mini-test/out/ui') : ''", "'scripts/mini-test/out/audit/ui') : ''");
must("source: seed(v) });\n  // 打开网页", "source: seed(v) }); await t.cmd('Page.addScriptToEvaluateOnNewDocument', { source: globalThis.__REC });\n  // 打开网页");
must("if (SHOTS) { const s = await t.cmd('Page.captureScreenshot'", "{ const col = await js('window.__collect()'); if (col) fs.writeFileSync(path.join(SHOTS, `${v.key}-${k}.json`), JSON.stringify(col)); }\n    if (SHOTS) { const s = await t.cmd('Page.captureScreenshot'");
must("const r = await js(`(${probe})(${v.tap || 44}, ${MAXFS})`);", "total.pages++; continue; const r = null;");
s = s.replace(/split: \d+/g, 'split: 2').replace("{ args: ['--hide-scrollbars'] }", "{ args: ['--hide-scrollbars'], keepCache: false }").replace("const args = process.argv.slice(2);", `globalThis.__REC = ${JSON.stringify(REC)};\nconst args = ['--shots', ...process.argv.slice(2)];`);
const f = path.join(HERE, `.audit-ui-${process.pid}.mjs`); fs.writeFileSync(f, s);
must('const bad = only.filter((k) => !PAGES[k]);', 'const bad = [];'); /* 没有的页跳过 */ fs.writeFileSync(f, s);
let r; try { r = spawnSync(process.execPath, [f, ...process.argv.slice(2)], { stdio: 'inherit' }); } finally { fs.rmSync(f, { force: true }); } process.exit(r.status ?? 1);
