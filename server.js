// 花园保卫战 · 数据中心（家里电脑或云服务器都能跑）
// 零依赖：只需要 Node.js。运行：node server.js
// 作用：1) 提供游戏页面  2) 接收同步并保存到 data/  3) 每天自动备份 + 导出 CSV
//
// 环境变量（云服务器上用，家里电脑不用设）：
//   FAMILY_KEY  家庭密钥。设置后，没输过密钥的设备什么都看不到（页面、图片、数据都不给），只显示输入密钥的页面（公网必须设置）
//   HOST        监听地址，云上配合 Caddy 用 127.0.0.1（默认 0.0.0.0）
//   PORT        端口（默认 8787）
//   DATA_DIR    数据目录（默认 ./data）
//   ADMIN_SOCK  给管理后台要数据用的本机通道（一个文件路径，见 admin-data.js）；不设就不开
//   REQUIRE_KEY 设成 1：没有 FAMILY_KEY 就不启动（云上用：配置文件被误改成空的，不会变成谁都能进）

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const zlib = require('zlib');
const { pathToFileURL } = require('url');

const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || '0.0.0.0';
const FAMILY_KEY = process.env.FAMILY_KEY || '';
if (process.env.REQUIRE_KEY === '1' && !FAMILY_KEY) {
  console.error('✗ 设了 REQUIRE_KEY=1，但没有 FAMILY_KEY（家庭密钥）：不启动。请检查 /etc/garden-guard.env');
  process.exit(1);
}
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const CSV_FILE = path.join(DATA_DIR, '记录.csv');
const MAX_IMAGE = 2 * 1024 * 1024;
const HUB = require('./ai-hub.js')({ dataDir: DATA_DIR, root: ROOT }); // 所有 AI 请求走这里：选模型、记用量、看预算
// 几个家庭（families.js）：我家（密钥是 FAMILY_KEY，存档就在 DATA_DIR）和后台开的别的家（各在 DATA_DIR/families/<编号>/）
const SW = require('./switches.js')({ dataDir: DATA_DIR }); // 总开关：哪个大游戏先收起来，跟着同步送到所有设备
const FAMS = require('./families.js')({ dataDir: DATA_DIR, homeKey: FAMILY_KEY });
const makeStore = require('./family-store.js'); const { writeFileAtomic } = makeStore;
const homes = new Map(); // 编号 → 这一家的存档、使用统计、试卷、拍题、合作对战的房间
function homeOf(id) {
  if (homes.has(id)) return homes.get(id);
  const dir = FAMS.dirOf(id); const store = makeStore({ dir, merge: () => M, today, buildCsv, csvFile: id === 'home' && !FAMILY_KEY ? CSV_FILE : '' });
  const hub = HUB.forFam(id, () => FAMS.cap(id));
  // 拍题讲解：没设过就是关着；开没开、每天几道是家长定的（settings.askOn / askMax，单独给某个孩子调的写成 askOn@孩子）
  const rule = (kid) => { const s = store.get().settings || {}; const v = (k) => s[`${k}@${kid}`] ?? s[k]; return { on: v('askOn') === true, max: v('askMax') ?? 10 }; };
  const h = { id, store, use: require('./use-store.js')(dir), paper: require('./paper-ai.js')({ hub, dataDir: dir, root: ROOT, dayFile: path.join(dir, 'paper-day.json') }), ask: require('./ask-ai.js')({ hub, dataDir: dir, rule }), coop: require('./coop-rooms.js')(), make: require('./make-cli.js')({ dir, store, digest: FAMS.digest, today, lib: () => MAKE }) };
  homes.set(id, h); return h;
}
const MAX_BODY = 5 * 1024 * 1024;
const startedAt = Date.now();
const syncStat = { at: 0, ok: 0, fail: 0 }; // 开机到现在同步了几次，给管理后台看
const SEEN = require('./seen.js')(); // 哪台设备来过：默认关着，只在内存里
const METER = require('./meter.js')(); // 每分钟来了几次、多快，也是给管理后台看
const PULSE = require('./pulse.js')(Date.now, require('./admin-data.js').PLAY_NAME); // 最近半分钟的访问、谁在用，给后台的大屏看；只在内存里


// 图片按内容起名（同一张图在每台设备上名字都一样）；只认 PNG / WebP / JPEG
function imageExt(buf) {
  if (buf.length > 8 && buf.readUInt32BE(0) === 0x89504e47) return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  return null;
}
const IMG_NAME = /^[a-f0-9]{20}\.(png|webp|jpg)$/;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.task': 'application/octet-stream',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.woff2': 'font/woff2',
};

// 合并规则和平板共用一份代码
let M = null; let MAKE = null; // MAKE：我的创作的规矩（命令行上传要查）
const loadMerge = () => import(pathToFileURL(path.join(PUBLIC_DIR, 'js', 'merge.mjs')).href);

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// 要退出了：每一家还没写到硬盘的都马上写完
const flushOnExit = () => { for (const h of homes.values()) h.store.flush(); };
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { flushOnExit(); process.exit(0); });
process.on('beforeExit', flushOnExit);

// ---------- 同步进来的数据先过一遍（2026-12-27） ----------
// 设备自己报的时间不能全信：平板的时间被调到 2030 年，它改过的设置（家长密码、兑换比例）以后在别的设备上怎么改都改不回来。
// 设置 / 档案的时间最多比服务器快 5 分钟，记录最多快 1 天，超了就压回上限。记录不丢（孩子的打卡不能因为平板时间错了就没了），「哪一天」也不动
const CLOCK_SLACK = 5 * 60_000; const EVENT_SLACK = 864e5;
function clampTimes(incoming, now) {
  const top = now + CLOCK_SLACK;
  const fix = (o) => {
    if (!o || typeof o !== 'object') return;
    if (Number.isFinite(o.updatedAt) && o.updatedAt > top) o.updatedAt = top;
    if (o._at && typeof o._at === 'object') for (const k of Object.keys(o._at)) if (Number.isFinite(o._at[k]) && o._at[k] > top) o._at[k] = top;
  };
  fix(incoming.settings); fix(incoming.profile);
  if (incoming.kids && typeof incoming.kids === 'object') for (const k of Object.values(incoming.kids)) fix(k);
  const evTop = now + EVENT_SLACK;
  for (const e of incoming.events) if (e.ts > evTop) e.ts = evTop;
}
// 记录的形状不对就不收：不是对象、没有编号、时间不是数字、没有类型、单条太大。已经存着的老记录不动。
// 单条上限 8KB；几种本来就大的单独放宽（按 store.js 里各自的字数上限估的）：
//   paper 试卷错题：最多 25 道 × 7 题，算下来最多 150KB 左右；lesson 课堂（带 5 道错题原文）、dg_run 地下城（带装备）、chess 棋局（带棋盘）
const EVENT_MAX = 8 * 1024; const EVENT_MAX_BY_TYPE = { paper: 256 * 1024, lesson: 64 * 1024, dg_run: 64 * 1024, chess: 64 * 1024, mk: 24 * 1024 }; // mk 我的创作：10 道题写满约 12KB
function goodEvent(e) {
  return M.validEvent(e) && !Array.isArray(e) && e.id.length <= 64 && e.type.length > 0 && e.type.length <= 32
    && Buffer.byteLength(JSON.stringify(e)) <= (EVENT_MAX_BY_TYPE[e.type] || EVENT_MAX);
}

const TYPE_NAME = {
  task: '任务', exercise: '运动', reps: '运动(未通关)', zombie: '捣蛋虫', redeem: '赶走捣蛋虫', spend: '兑换',
  approve: '确认', reject: '这次不算', undo: '撤销', bonus: '奖励', card: '夸夸卡', restday: '休息日', plan: '今日计划',
  wish: '心愿', wish_price: '心愿定价', wish_decline: '心愿暂不行', boss: '每周 Boss', graduate: '任务毕业',
  ask: '拍题讲解', mk: '我的创作', fusion: '植物融合', adventure: '冒险', upgrade: '植物升级', raid: '夜袭', battle: '每日对战', sport: '运动打卡', skin: '买皮肤', activate: '激活卡牌', gift: '送种子', growth: '成长记录',
};

function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function buildCsv(state) {
  const header = ['日期', '时间', '孩子', '类型', '项目', '阳光', '备注', '设备'];
  const p = (n) => String(n).padStart(2, '0');
  // 老记录没有 kid 字段，算第一个孩子 k1
  const kidName = (id) => state.kids?.[id]?.nickname || (id === 'k1' ? state.profile?.nickname : '') || id;
  const rows = state.events.map((e) => {
    const d = new Date(e.ts);
    return [
      e.day,
      `${p(d.getHours())}:${p(d.getMinutes())}`,
      kidName(e.kid || 'k1'),
      TYPE_NAME[e.type] || e.type,
      e.type === 'redeem' ? String(e.label || '').replace(/(匹诺曹)?僵尸/g, (_, a) => `${a ? '长鼻子' : ''}捣蛋虫`) : e.label || e.key || '', // 老记录里存着旧叫法
      e.sun || 0,
      e.note || (e.pending ? '待家长确认' : ''),
      e.device || '',
    ].map(csvCell).join(',');
  });
  // 带 BOM，Excel 打开中文不乱码
  return '﻿' + [header.join(','), ...rows].join('\r\n');
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

// 内容安全策略（2026-12-27）：只有网页（HTML）带。先用「只报告」的头（Report-Only）：不合规矩的浏览器只在控制台里记一笔，不拦，
// 观察一阵没有误报再把头的名字改成 Content-Security-Policy 转正。
// 和实际对过：index.html 没有写在页面里的脚本；动作识别（learn/cam.js）的脚本、wasm、模型都从自己的 /vendor/mediapipe/ 拿，
// wasm 要 'wasm-unsafe-eval'；页面里有 <style> 和 style="…"，所以样式要 'unsafe-inline'；图片预览、录音用 blob: / data:
// 输密钥的页面、缓存检查页各有一段写在页面里的脚本：按那段脚本内容的指纹单独放行（htmlCsp），不用放开 'unsafe-inline'
const csp = (script = '') => `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'${script}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self'; font-src 'self' data:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`;
const CSP_HEADER = 'Content-Security-Policy-Report-Only';
const CSP = csp();
const cspMemo = new Map();
function htmlCsp(html) {
  let v = cspMemo.get(html);
  if (!v) {
    v = csp([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => ` 'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`).join(''));
    if (cspMemo.size > 20) cspMemo.clear();
    cspMemo.set(html, v);
  }
  return v;
}

function send(res, status, body, type = 'application/json; charset=utf-8', extra = {}) {
  if (type.startsWith('text/html') && !extra[CSP_HEADER]) extra = { ...extra, [CSP_HEADER]: typeof body === 'string' ? htmlCsp(body) : CSP };
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...SECURITY_HEADERS, ...extra });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

// 超过上限：马上报「数据太大」，剩下的收了就扔（这样对方能看到 413，而不是连接突然断掉）；再多出 8MB 还在传就直接断开
function readBody(req, { raw = false, limit = MAX_BODY } = {}) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let over = false;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        if (!over) { over = true; chunks.length = 0; reject(new Error('数据太大')); }
        if (size > limit + 8 * 1024 * 1024) req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => { if (!over) resolve(raw ? Buffer.concat(chunks) : Buffer.concat(chunks).toString('utf8')); });
    req.on('error', reject);
  });
}

// ---------- 家庭密钥 ----------

const failures = new Map(); // ip -> { n: 试过几个不同的错密钥, until: 锁到什么时候, tried: 试过的错密钥（摘要） }
// 输对密钥后发给浏览器的「通行证」：由密钥算出来，不是密钥本身；换了密钥，旧通行证自动失效（见 families.js）
const SESSION_COOKIE = 'gg_session';
// 没有通行证也能拿的文件：只有图标和应用信息（装到主屏幕时浏览器会不带通行证来取），没有任何内容
// sw.js 也放行：它只是文件清单；挡住的话，只靠密钥头同步的设备（没有通行证）永远收不到新版本
const OPEN_FILES = new Set(['/sw.js', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png', '/fonts/kuaile2.woff2']);

// 通行证是哪一家的；没有、不认识返回 null
function sessionFam(req) {
  if (!FAMILY_KEY) return FAMS.home;
  const m = String(req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([a-f0-9]{64})`));
  return m ? FAMS.bySession(m[1]) : null;
}

function sessionCookie(req, fam) {
  const https = req.headers['x-forwarded-proto'] === 'https';
  return `${SESSION_COOKIE}=${FAMS.session(fam.id)}; Path=/; Max-Age=${365 * 864e2}; HttpOnly; SameSite=Lax${https ? '; Secure' : ''}`;
}

// 没输密钥时看到的唯一页面：不加载任何别的文件
const FIX_HTML = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>缓存检查</title>
<style>body{font-family:system-ui,sans-serif;background:#fff8e7;color:#3a2a14;margin:0;padding:20px;line-height:1.6}h1{font-size:22px;margin:0 0 12px}
.box{background:#fff;border-radius:14px;padding:14px 16px;margin:12px 0;box-shadow:0 3px 0 rgba(0,0,0,.08);font-size:15px;word-break:break-all}
b{color:#2e7d32}.bad{color:#c62828}button{width:100%;font-size:19px;font-weight:800;padding:14px;border:0;border-radius:14px;background:#43a047;color:#fff;margin-top:8px}</style></head>
<body><h1>🩺 缓存检查</h1>
<div class="box">服务器上的最新版本：<b>__VER__</b></div>
<div class="box" id="out">检查中…</div>
<button id="fix">清除缓存，打开最新版</button>
<div class="box" style="font-size:13px;color:#6e5a3a">这一页不受离线缓存影响。清除缓存不会删游戏记录（记录在服务器上，也存在这台设备的另一个地方）。</div>
<script>
(async () => {
  const lines = []; const rep = { ua: navigator.userAgent, server: '__VER__' };
  rep.sw = 'serviceWorker' in navigator; rep.cachesApi = 'caches' in window;
  lines.push('浏览器：' + (/MicroMessenger/i.test(navigator.userAgent) ? '微信' : '其他') + (/iPhone|iPad/i.test(navigator.userAgent) ? '（苹果）' : /Android/i.test(navigator.userAgent) ? '（安卓）' : ''));
  lines.push('支持离线缓存（Service Worker）：' + (rep.sw ? '是' : '<span class="bad">否</span>'));
  if (rep.sw) {
    const regs = await navigator.serviceWorker.getRegistrations();
    rep.regs = regs.map((r) => ({ active: r.active && r.active.state, waiting: !!r.waiting, installing: !!r.installing }));
    lines.push('已安装的离线缓存程序：' + regs.length + ' 个' + (regs.some((r) => r.waiting) ? '（<span class="bad">有新版本卡在等待中</span>）' : ''));
  }
  if (rep.cachesApi) {
    rep.caches = await caches.keys();
    lines.push('设备上的缓存：' + (rep.caches.join('、') || '无'));
    const cur = rep.caches.filter((k) => /garden-guard-v\\d+/.test(k));
    lines.push(cur.includes('__VER__') ? '<b>缓存版本和服务器一致</b>' : cur.length ? '<span class="bad">缓存还是旧版本：' + cur.join('、') + '</span>' : '没有页面缓存');
  }
  document.getElementById('out').innerHTML = lines.join('<br>');
  fetch('/api/fix', { method: 'POST', body: JSON.stringify(rep) }).catch(() => {});
})();
document.getElementById('fix').onclick = async () => {
  try { for (const r of (await navigator.serviceWorker?.getRegistrations()) || []) await r.unregister(); } catch (e) {}
  try { for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
  fetch('/api/fix', { method: 'POST', body: JSON.stringify({ action: 'cleared', ua: navigator.userAgent }) }).catch(() => {});
  location.replace('/?fresh=' + Date.now());
};
</script></body></html>`;

// 没登录看到的密钥页：花园门口（public/door.css，12-30）。这时还拿不到别的文件，样式抄进页面里；图和字体在 /sprites/login/（本来就不用登录）。结构和 js/door.js 一样，要一起改
let DOOR_CSS = ''; try { DOOR_CSS = fs.readFileSync(path.join(ROOT, 'public', 'door.css'), 'utf8').replace(/\/\*[^]*?\*\//g, '').replace(/\n+/g, '\n'); } catch { /* 没有样式也能输密钥 */ }
let DOOR_JS = ''; try { DOOR_JS = `${fs.readFileSync(path.join(ROOT, 'public', 'door.js'), 'utf8').replace(/^\/\/.*\n/gm, '')}\n`; } catch { /* 没有画也能输密钥 */ } // 早上、白天、傍晚、夜里各一套画
const LOGIN_HTML = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#6b4220"><title>小园丁习惯打卡</title>
<link rel="icon" href="/icon-192.png" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="preload" as="font" type="font/woff2" crossorigin href="/sprites/login/door.woff2">
<style>@font-face{font-family:"GG Door";src:url(/sprites/login/door.woff2) format("woff2");font-display:swap}
html,body{height:100%;margin:0;overflow:hidden;background:#6d8244}.dr{font-family:"PingFang SC","HarmonyOS Sans SC","MiSans","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif}
${DOOR_CSS}</style></head>
<body><div class="dr" id="door"><div class="dr-sc"></div><div class="dr-ray"></div><div class="dr-lf"><i></i><i></i><i></i><i></i><i></i><i></i></div>
<div class="dr-col"><div class="dr-logo"><div class="dr-w"><i>小<u>小</u></i><i>园<u>园</u></i><i>丁<u>丁</u></i></div><span class="dr-s">习惯打卡</span></div>
<div class="dr-panel dr-key" id="box"><form class="dr-card" id="f"><div class="dr-h"><img src="/sprites/ui/ui_lock_s_v2.webp" alt="">请输入家庭密钥</div><div class="dr-p">这台设备输入一次，以后就不用再输了。</div>
<input class="dr-in" id="k" type="password" autocomplete="current-password" placeholder="家庭密钥" aria-label="家庭密钥" required><div class="dr-er" id="err" role="alert"></div><button class="dr-btn" id="go">进入</button></form></div></div></div>
<script>${DOOR_JS}const $=(i)=>document.getElementById(i),door=$('door'),login=(k)=>{const c=new AbortController();setTimeout(()=>c.abort(),15000);return fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:k}),signal:c.signal})};
(async()=>{let k='';try{k=localStorage.getItem('garden-guard-family-key')||''}catch(_){}
if(!k||sessionStorage.getItem('gg-auto-login'))return;sessionStorage.setItem('gg-auto-login','1');
try{const r=await login(k);if(r.ok)location.replace('/')}catch(_){}})();
let busy=0;const say=(t)=>{$('err').textContent=t;$('box').classList.toggle('dr-bad',!!t)};
$('f').onsubmit=async(e)=>{e.preventDefault();const k=$('k').value.trim();if(!k||busy)return;const b=$('go');busy=1;say('');b.disabled=true;b.textContent='正在进入…';
try{const r=await login(k);
if(r.ok){try{localStorage.setItem('garden-guard-family-key',k)}catch(_){}location.replace('/');return}
const j=await r.json().catch(()=>({}));say(r.status===403&&j.error?j.error:r.status===429?'错太多次了，请 15 分钟后再试':r.status>=500?'服务器出了点问题，过一会儿再试':'密钥不对，请再检查一下')}catch(_){say('连不上，请检查网络')}busy=0;b.disabled=false;b.textContent='进入'};
// 键盘弹出：框停在键盘上面（和 js/door.js 的 doorTune 一样）
const vv=window.visualViewport,full={};const tune=()=>{const H=innerHeight,s=innerWidth>H?'w':innerWidth,ty=document.activeElement===$('k');if(!ty||!full[s])full[s]=Math.max(H,ty?full[s]||0:0);const kb=vv&&vv.scale<1.05?Math.max(0,Math.round(H-vv.height-vv.offsetTop)):0,on=ty&&(kb>80||full[s]-H>120);
document.documentElement.style.setProperty('--kb',(on?kb:0)+'px');door.classList.toggle('dr-kb',on);door.classList.toggle('dr-low',on&&H-kb<420)};
tune();addEventListener('resize',tune);addEventListener('focusin',tune);addEventListener('focusout',()=>setTimeout(tune,60));if(vv){vv.addEventListener('resize',tune);vv.addEventListener('scroll',tune)}
if(matchMedia('(pointer: fine)').matches)$('k').focus({preventScroll:true});
// 手机慢：光和多出来的叶子不动了
let n=0,t0=0;const slow=(t)=>{if(!t0)t0=t;if(++n<40)return requestAnimationFrame(slow);if(t-t0>40*34)door.classList.add('dr-calm')};setTimeout(()=>requestAnimationFrame(slow),1200);if((navigator.deviceMemory||8)<=2)door.classList.add('dr-calm');</script></body></html>`;

function clientIp(req) {
  // 只有请求来自本机（也就是 Caddy 转发过来的）才相信 X-Forwarded-For
  const remote = req.socket.remoteAddress || '';
  const local = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
  // 取最后一个：那是我们自己的 Caddy 写的，前面的对方可以乱写（2027-01-02 以前取第一个，入口设置一变就能拿来躲开「猜错锁 15 分钟」）
  return (local && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || remote;
}

// 这个请求是哪一家的：{ fam } 或者 { status: 401 | 429 | 403 }。403 = 密钥对，但是到期了或者停用了（不算猜密钥）
// 防猜密钥（2026-12-03 改）：同一个 IP 试过 10 个「不同的」错密钥，锁 15 分钟。
// 以前每个被拒的请求都算一次：手机上存着旧密钥 / 还没输密钥时，后台每 5 秒问一次「有没有人邀请一起打」、下载皮肤图，
// 不到一分钟就把全家（同一个 WiFi 出口 IP）锁住，家长再输对的密钥也只看到「错太多次」。
// 现在：没带密钥的请求不算猜；同一个错密钥重复发也只算一次。
// 2026-12-27：先看密钥 / 通行证对不对，对的直接放行，再看这个地址是不是被锁着。
// 以前先看锁：手机流量是很多人共用一个出口地址，陌生人输错 10 次，这个地址下自己家的设备带着对的密钥也被挡 15 分钟。
function whoIs(req) {
  if (!FAMILY_KEY) return { fam: FAMS.home };
  const ip = clientIp(req);
  const now = Date.now();
  const given = req.headers['x-family-key'];
  const fam = given ? FAMS.byKey(given) : sessionFam(req);
  // 只有我家的密钥能把错的次数清零：不然别家的人拿自己的对密钥清零，就能一直猜我家的
  if (fam) { if (fam.id === 'home') failures.delete(ip); const shut = FAMS.shut(fam); return shut ? { status: 403, fam, ...shut } : { fam }; }
  const rec = failures.get(ip) || { n: 0, until: 0, tried: new Set(), at: now };
  if (rec.until > now) return { status: 429, error: '密钥错太多次，请 15 分钟后再试' };
  if (!given) return { status: 401, error: '需要家庭密钥' };
  return wrongKey(ip, given, '需要家庭密钥');
}
// 记一次猜错；创作密钥也算在一起
function wrongKey(ip, given, error) {
  const now = Date.now(); const rec = failures.get(ip) || { n: 0, until: 0, tried: new Set(), at: now }; const no = { status: 401, error };
  const h = FAMS.digest(given);
  if (!rec.tried.has(h)) {
    rec.tried.add(h); rec.n++; rec.at = now;
    if (rec.n >= 10) { rec.n = 0; rec.tried = new Set(); rec.until = now + 15 * 60_000; }
    failures.set(ip, rec);
  }
  return no;
}
// 创作密钥（make-cli.js）：只能走 /api/make/，是哪一家、哪个孩子的看密钥
function whoMakes(req) {
  const given = String(req.headers['x-make-key'] || ''); const ip = clientIp(req); if (!given) return { status: 401, error: '要带创作密钥' };
  for (const f of FAMS.list()) { let x = null; try { x = homeOf(f.id).make.byKey(given); } catch { /* 那一家的存档读不了：跳过 */ } if (!x) continue; const shut = FAMS.shut(f); if (shut) return { status: 403, ...shut }; if (!homeOf(f.id).make.live(x)) return { status: 403, error: '创作密钥到期了，去家长中心再开一把' }; return { H: homeOf(f.id), x }; }
  if ((failures.get(ip)?.until || 0) > Date.now()) return { status: 429, error: '密钥错太多次，请 15 分钟后再试' };
  return wrongKey(ip, given, '创作密钥不对，或者已经关掉、换过了');
}
// 缓存检查页的上报（不用密钥）：同一个地址一分钟最多 5 次，不然可以拿来刷日志
const fixHits = new Map(); // ip -> { n, at: 这一分钟从什么时候算起 }
function fixAllowed(ip) {
  const now = Date.now();
  let rec = fixHits.get(ip);
  if (!rec || now - rec.at >= 60_000) { rec = { n: 0, at: now }; fixHits.set(ip, rec); }
  return ++rec.n <= 5;
}
// 每小时清一次过期的记录（以前只加不删，被人扫一遍地址就一直占着内存）：锁已经到期、而且一小时内没再输错的删掉
setInterval(() => {
  const now = Date.now();
  for (const [ip, rec] of failures) if (rec.until <= now && now - (rec.at || 0) > 3600_000) failures.delete(ip);
  for (const [ip, rec] of fixHits) if (now - rec.at >= 60_000) fixHits.delete(ip);
}, 3600_000).unref();

// 记一次「哪台设备来过」（seen.js）：关着时什么都不做；记不成也不许影响同步。回要不要设备带上编号
function sawIt(req, fam, b, kids) { try { if (!SEEN.on()) return false; SEEN.hit({ fam: fam.id, ip: clientIp(req), ua: req.headers['user-agent'], b, kids: [...new Set(kids())] }); return true; } catch { return false; } }

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');

  if (url.pathname === '/api/ping') {
    // 只告诉客户端要不要密钥，不暴露别的信息
    return send(res, 200, { ok: true, auth: !!FAMILY_KEY, time: Date.now(), ...(FAMILY_KEY ? {} : { server: os.hostname() }) });
  }

  // 输入家庭密钥：对了就发一年有效的通行证
  if (url.pathname === '/api/login' && req.method === 'POST') {
    if (!FAMILY_KEY) return send(res, 200, { ok: true });
    let key = '';
    try { key = String(JSON.parse(await readBody(req, { limit: 1024 })).key || ''); } catch { /* 太大（超过 1KB）或者不是 JSON：当成空密钥 */ }
    req.headers['x-family-key'] = key || '-';
    const w = whoIs(req);
    if (w.status) return send(res, w.status, { ok: false, error: w.error });
    return send(res, 200, { ok: true }, undefined, { 'Set-Cookie': sessionCookie(req, w.fam) });
  }

  // 缓存诊断 / 修复页（不需要密钥：页面里没有任何家庭数据）：/api/ 下的请求离线缓存一律不管，所以这一页永远是服务器上最新的
  // 微信等浏览器卡在旧版本时，打开 https://域名/api/fix 看原因，点按钮清掉缓存
  if (url.pathname === '/api/fix') {
    if (req.method === 'POST') {
      if (!fixAllowed(clientIp(req))) return send(res, 429, { ok: false });
      try { console.log('🩺 缓存诊断：', (await readBody(req, { limit: 4096 })).replace(/\s+/g, ' ').slice(0, 1500)); } catch { /* 忽略 */ }
      return send(res, 200, { ok: true });
    }
    let ver = '?';
    try { ver = (fs.readFileSync(path.join(PUBLIC_DIR, 'sw.js'), 'utf8').match(/garden-guard-v\d+/) || ['?'])[0]; } catch { /* 忽略 */ }
    return send(res, 200, FIX_HTML.replaceAll('__VER__', ver), 'text/html; charset=utf-8');
  }

  // 命令行传作品：认的是创作密钥，不认家庭密钥，也碰不到下面任何一个接口
  if (url.pathname.startsWith('/api/make/')) {
    const w = whoMakes(req); if (w.status) return send(res, w.status, { ok: false, error: w.error }); let out;
    try { out = await w.H.make.cli(w.x, req.method, url.pathname.slice(10), { q: Object.fromEntries(url.searchParams), json: async () => JSON.parse(await readBody(req, { limit: 32 * 1024 })) }); } catch (err) { if (err.message !== '数据太大' && !(err instanceof SyntaxError)) throw err; out = [400, { ok: false, error: err.message === '数据太大' ? '这件作品太大了' : '传来的不是 JSON' }]; }
    return send(res, ...out);
  }

  let H = null; let fam = null; // 这个请求是哪一家的：下面所有数据都从 H 里拿，别的家碰不到
  if (url.pathname.startsWith('/api/')) {
    const w = whoIs(req);
    if (w.status) return send(res, w.status, { ok: false, error: w.error, ...(w.code ? { code: w.code } : {}) });
    fam = w.fam; H = homeOf(fam.id);
  }

  if (url.pathname === '/api/sync' && req.method === 'POST') {
    let incoming;
    try {
      incoming = JSON.parse(await readBody(req));
    } catch (err) {
      return send(res, err.message === '数据太大' ? 413 : 400, { ok: false, error: err.message });
    }
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) incoming = {};
    // 这台设备上是另一家的记录（换了密钥）：一条都不收，让家长先选。新客户端自己报是哪一家（fam）；老客户端看它带来的批次号是不是别家的
    // 都没带的，看它的记录编号是不是在别家里
    const ids = !incoming.fam && !incoming.epoch && Array.isArray(incoming.events) ? new Set(incoming.events.map((e) => e?.id)) : null; const others = FAMS.list().filter((f) => f.id !== fam.id).map((f) => { try { return homeOf(f.id).store.get(); } catch { return null; } }).filter(Boolean); // 别家的存档读不了，不能连累这一家
    const mix = (typeof incoming.fam === 'string' && incoming.fam && incoming.fam !== fam.id) || (incoming.epoch && others.some((o) => o.epoch === incoming.epoch))
      || (ids?.size > 0 && others.some((o) => o.events.some((e) => ids.has(e.id))));
    if (mix) return send(res, 409, { ok: false, code: 'other', error: '这台设备上是另一家的记录，没有合在一起' });
    // 从这里到「store.put」中间没有等待，两个同步不会交叉
    const store = H.store; const current = store.get();
    // 增量同步（2026-12-12 夜）：每条记录编一个递增的号 sq，state 里记 seq（编到几号）和 epoch（这一批号的批次）。
    // 第一次（老数据还没编号）全部按顺序编上；从备份恢复时 readState 会换 epoch，客户端发现批次变了就整份重传
    let seq = Number(current.seq) || 0;
    let epoch = current.epoch || '';
    let renumbered = false;
    if (!epoch || (!seq && (current.events || []).length)) {
      epoch ||= store.newEpoch(); seq = 0; renumbered = true;
      current.events = (current.events || []).map((e) => ({ ...e, sq: ++seq }));
    }
    const known = new Set(current.events.map((e) => e.id));
    // 进来的记录先过一遍形状，再把超前的时间压回来（见 goodEvent / clampTimes）。
    // 服务器上已经有的（老客户端每次整份传）不用再查：合并时本来就以服务器存的那条为准
    const sent = Array.isArray(incoming.events) ? incoming.events : [];
    incoming.events = sent.filter((e) => (e && typeof e === 'object' && typeof e.id === 'string' && known.has(e.id)) || goodEvent(e));
    const dropped = sent.length - incoming.events.length;
    if (dropped) console.warn(`⚠️ 同步：有 ${dropped} 条记录形状不对，没收（一共传来 ${sent.length} 条）`);
    clampTimes(incoming, Date.now());
    const merged = M.mergeState(current, incoming);
    // 新来的记录编号（客户端带来的 sq 不算数：可能是上一批的号）
    let added = 0;
    merged.events = merged.events.map((e) => (known.has(e.id) ? e : (added++, { ...e, sq: ++seq })));
    merged.seq = seq; merged.epoch = epoch;
    // 只有数据真的变了才写盘；写到硬盘上了才往下走（回成功）。写失败会抛出去，回 500，客户端下次再传
    if (renumbered || added || !M.sameState(current, merged) || !store.onDisk) {
      await store.put(merged);
    } else if (store.failed) {
      await store.save(); // 上一次没写成：这次补上
    }
    syncStat.at = Date.now(); syncStat.ok++; if (added) PULSE.sync(fam.id, incoming.events.filter((e) => !known.has(e.id)));
    const see = sawIt(req, fam, incoming, () => incoming.events.filter((e) => e?.id && !known.has(e.id)).map((e) => e.kid || 'k1'));
    const headers = { 'X-Server-Time': String(Date.now()), ...(dropped ? { 'X-Dropped': String(dropped) } : {}) };
    // 网页上换了家：通行证也跟着换（图片是靠它认的）
    if (FAMILY_KEY && req.headers['x-family-key'] && /gg_session=/.test(req.headers.cookie || '') && sessionFam(req)?.id !== fam.id) headers['Set-Cookie'] = sessionCookie(req, fam);
    // 新客户端（incr）：只回 since 之后的记录（不含它刚传上来的），再回它传上来的记录各编了几号；批次不对、号超了就从头给
    if (incoming && incoming.incr === 1) {
      let since = Number(incoming.since) || 0;
      if (incoming.epoch !== epoch || since > seq || since < 0) since = 0;
      const sentIds = new Set(incoming.events.map((e) => e.id));
      const sqOf = new Map(merged.events.map((e) => [e.id, e.sq]));
      return send(res, 200, {
        incr: 1, epoch, cursor: seq, total: merged.events.length, dropped, fam: { id: fam.id, until: fam.until || 0 }, off: SW.off(), ...(see ? { see: 1 } : {}),
        version: merged.version, profile: merged.profile, kids: merged.kids, settings: merged.settings,
        events: merged.events.filter((e) => e.sq > since && !sentIds.has(e.id)),
        sqs: [...sentIds].filter((id) => sqOf.has(id)).map((id) => [id, sqOf.get(id)]),
      }, undefined, headers);
    }
    // 老客户端：照旧整份回去
    return send(res, 200, merged, undefined, headers);
  }

  // 使用统计（public/js/usage.js）：只有次数和秒数，和存档分开放
  if (url.pathname === '/api/use' && req.method === 'POST') {
    let b; try { b = JSON.parse(await readBody(req, { limit: 128 * 1024 })); } catch (err) { return send(res, err.message === '数据太大' ? 413 : 400, { ok: false }); }
    sawIt(req, fam, b, () => Object.values(b?.days || {}).flatMap((d) => Object.keys(d || {})));
    if (!await H.use.add(b)) return send(res, 400, { ok: false }); PULSE.use(fam.id, b, today()); return send(res, 200, { ok: true });
  }

  if (url.pathname === '/api/csv') {
    return send(res, 200, buildCsv(H.store.get()), 'text/csv; charset=utf-8', {
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(`花园记录-${today()}.csv`)}`,
    });
  }

  // 上传皮肤图片：返回图片名，写进设置里同步给每台设备
  if (url.pathname === '/api/image' && req.method === 'POST') {
    let buf;
    try { buf = await readBody(req, { raw: true, limit: MAX_IMAGE }); } catch (err) { return send(res, 413, { ok: false, error: '图片太大（最多 2MB）' }); }
    const ext = imageExt(buf);
    if (!ext) return send(res, 400, { ok: false, error: '只支持 PNG、WebP、JPEG 图片' });
    const name = `${crypto.createHash('sha256').update(buf).digest('hex').slice(0, 20)}.${ext}`;
    const file = path.join(H.store.imgDir, name);
    if (fam.id !== 'home' && !fs.existsSync(file) && fs.readdirSync(H.store.imgDir).length >= 300) return send(res, 413, { ok: false, error: '图片存满了（最多 300 张）' });
    if (!fs.existsSync(file)) writeFileAtomic(file, buf);
    return send(res, 200, { ok: true, id: name });
  }

  // 兄弟合作对战的房间
  if (url.pathname === '/api/coop' && req.method === 'POST') {
    let body;
    try { body = JSON.parse(await readBody(req, { limit: 16 * 1024 })); } catch { return send(res, 400, { ok: false, error: '请求不对' }); }
    const [status, out] = H.coop(body || {});
    return send(res, status, out);
  }

  // 试卷错题识别（paper-ai.js）：照片只在内存里过一下，不存盘
  if (url.pathname.startsWith('/api/paper/')) {
    let out;
    try { out = await H.paper.handle(req.method, url.pathname.slice(11), { raw: (limit) => readBody(req, { raw: true, limit }), json: async () => JSON.parse(await readBody(req, { limit: 64 * 1024 })), query: url.searchParams }); } catch (err) { out = [400, { ok: false, error: err.message === '数据太大' ? '照片太大了' : '请求不对' }]; }
    if (url.pathname === '/api/paper/state') out[1].locked = !!FAMILY_KEY; // 忘了家长密码时用：能走到这里又带着密钥，就是输对了；没设密钥的家没法这样验
    return send(res, ...out);
  }

  // 拍题讲解（ask-ai.js）：照片同样只在内存里
  if (url.pathname.startsWith('/api/ask/')) {
    let out; const kids = Object.keys(H.store.get().kids || {});
    try { out = await H.ask.handle(req.method, url.pathname.slice(9), { raw: (limit) => readBody(req, { raw: true, limit }), json: async () => JSON.parse(await readBody(req, { limit: 32 * 1024 })), query: url.searchParams, kids }); } catch (err) { out = [400, { ok: false, error: err.message === '数据太大' ? '照片太大了' : '请求不对' }]; }
    return send(res, ...out);
  }

  // 家长中心：开、换、关创作密钥
  if (url.pathname.startsWith('/api/mkkey/') && req.method === 'POST') {
    let b; try { b = JSON.parse(await readBody(req, { limit: 64 * 1024 })); } catch { return send(res, 400, { ok: false, error: '请求不对' }); }
    return send(res, ...H.make.home(url.pathname.slice(11), b));
  }

  if (url.pathname.startsWith('/api/')) return send(res, 404, { ok: false });

  // 皮肤图片（和页面一样，需要家庭密钥）
  if (url.pathname.startsWith('/img/')) {
    const w = whoIs(req); if (w.status) return send(res, w.status === 403 ? 403 : 401, 'unauthorized', 'text/plain');
    const name = url.pathname.slice(5);
    if (!IMG_NAME.test(name)) return send(res, 404, 'not found', 'text/plain');
    return fs.readFile(path.join(homeOf(w.fam.id).store.imgDir, name), (err, buf) => {
      if (err) return send(res, 404, 'not found', 'text/plain');
      const type = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg' }[name.split('.').pop()];
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'private, max-age=31536000, immutable', ...SECURITY_HEADERS });
      res.end(buf);
    });
  }

  // 素材版本号（公开）：小程序把看过的美术图存在手机上，这个号变了才重新下载。
  // 只由 /sprites/ 下文件的名字、大小、修改时间算出来，图没变就不变；10 分钟重算一次（部署会重启服务，也会重算）
  if (url.pathname === '/sprites/_v.json') return send(res, 200, { v: spritesVersion() });
  // 每张图的版本清单（12-15）：{ v: 总版本号, f: { 相对路径: 内容指纹 } }。小程序 / 网页版只在总版本号变了时拿一次，
  // 对照清单只扔掉真正变了的图（以前总版本号一变，手机上存的图全部作废、全部重下）。语音不在里面（不存手机）
  if (url.pathname === '/sprites/_m.json') {
    const m = spritesManifest();
    const gz = /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    return send(res, 200, gz ? m.gz : m.json, 'application/json; charset=utf-8', gz ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : { Vary: 'Accept-Encoding' });
  }

  // 没有通行证：除了图标，什么都不给看（小程序没有 cookie，带着家庭密钥请求头也算有通行证）
  // 到期、停用的家庭页面照样打得开（页面里没有数据）：孩子能接着玩，记录先留在设备上，续上以后再补传
  const seen = OPEN_FILES.has(url.pathname) || url.pathname.startsWith('/sprites/') || !!sessionFam(req) || (!!req.headers['x-family-key'] && !!whoIs(req).fam);
  // 对战素材（/sprites/）是公开的通用美术：小程序画布加载网络图片带不了密钥请求头
  if (!seen) {
    const wantsPage = req.method === 'GET' && (String(req.headers.accept || '').includes('text/html') || url.pathname === '/' || url.pathname.endsWith('.html'));
    return wantsPage ? send(res, 401, LOGIN_HTML, 'text/html; charset=utf-8') : send(res, 401, 'unauthorized', 'text/plain');
  }

  // sw.js（2026-12-12 夜）：把页面代码的指纹拼进 CACHE 名字。脚本在 Service Worker 里是「同一版本缓存优先」，
  // 代码改了 sw.js 就跟着变，浏览器才会换新缓存；发布时忘了改版本号也不会一直停在旧版
  if (url.pathname === '/sw.js') {
    let src;
    try { src = fs.readFileSync(path.join(PUBLIC_DIR, 'sw.js'), 'utf8'); } catch { return send(res, 404, 'not found', 'text/plain'); }
    const out = src.replace(/(const CACHE = 'garden-guard-v\d+)'/, `$1-${codeVersion()}'`);
    const etag = `W/"sw-${crypto.createHash('sha1').update(out).digest('hex').slice(0, 16)}"`;
    const head = { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache', ETag: etag, ...SECURITY_HEADERS };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); return res.end(); }
    res.writeHead(200, head);
    return res.end(out);
  }

  // 静态文件
  let rel;
  try {
    rel = decodeURIComponent(url.pathname);
  } catch {
    return send(res, 400, 'bad url', 'text/plain');
  }
  if (rel.includes('\0')) return send(res, 400, 'bad url', 'text/plain');
  let file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, 'forbidden', 'text/plain');
  if (file === PUBLIC_DIR || (fs.existsSync(file) && fs.statSync(file).isDirectory())) {
    file = path.join(PUBLIC_DIR, 'index.html');
  }
  // ETag（大小 + 修改时间）：内容没变时只回 304，不用整个文件再传一遍。
  // /sprites/ 公开美术：带 ?v=版本号 的（小程序按素材版本号请求）内容和地址一一对应，长期缓存；
  // 不带的和页面、脚本一样每次都先确认（没变只回 304）。以前给的是「缓存 1 天 + 过期后 7 天内先用旧的」，
  // 图换了以后手机上还会拿到旧图（12-12 发 2.0.22 时觉醒图卡在旧图），所以改了
  fs.stat(file, (serr, st) => {
    if (serr || !st.isFile()) return send(res, 404, 'not found', 'text/plain');
    const type = MIME[path.extname(file)] || 'application/octet-stream';
    const etag = `W/"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
    const cache = url.pathname.startsWith('/sprites/') && url.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'no-cache';
    const head = { 'Content-Type': type, 'Cache-Control': cache, ETag: etag, ...SECURITY_HEADERS, ...(type.startsWith('text/html') ? { [CSP_HEADER]: CSP } : {}) };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); return res.end(); }
    fs.readFile(file, (err, buf) => {
      if (err) return send(res, 404, 'not found', 'text/plain');
      res.writeHead(200, head);
      res.end(buf);
    });
  });
}

// 页面代码的指纹：public 下除了 sprites / audio / vendor / fonts / img 以外所有文件的名字、大小、修改时间。5 秒重算一次
let codeVer = { v: '', at: 0 };
function codeVersion() {
  if (codeVer.v && Date.now() - codeVer.at < 5000) return codeVer.v;
  const h = crypto.createHash('sha1');
  const skip = new Set(['sprites', 'audio', 'vendor', 'fonts', 'img', '_mock']);
  const walk = (dir, rel) => {
    let names = [];
    try { names = fs.readdirSync(dir).sort(); } catch { return; }
    for (const n of names) {
      if (!rel && skip.has(n)) continue;
      if (n === 'sw.js' && !rel) continue;
      const full = path.join(dir, n);
      let st; try { st = fs.statSync(full); } catch { continue; }
      if (st.isDirectory()) walk(full, `${rel}${n}/`);
      else h.update(`${rel}${n}:${st.size}:${Math.floor(st.mtimeMs)}\n`);
    }
  };
  walk(PUBLIC_DIR, '');
  codeVer = { v: h.digest('hex').slice(0, 10), at: Date.now() };
  return codeVer.v;
}

let spritesVer = { v: '', at: 0 };
// 每张图的内容指纹：总版本号变了才重算（只读变了的文件：按 名字 + 大小 + 修改时间 记住上次的指纹）
let spritesMan = { v: '', json: '', gz: null };
const spriteHash = new Map();
function spritesManifest() {
  const v = spritesVersion();
  if (spritesMan.v === v) return spritesMan;
  const f = {};
  const walk = (dir, rel) => {
    let names = [];
    try { names = fs.readdirSync(dir).sort(); } catch { return; }
    for (const n of names) {
      if (n.startsWith('.') || n.startsWith('_')) continue;
      const full = path.join(dir, n);
      let st; try { st = fs.statSync(full); } catch { continue; }
      if (st.isDirectory()) { if (!(rel === '' && n === 'voice')) walk(full, `${rel}${n}/`); continue; }
      const key = `${st.size}:${Math.floor(st.mtimeMs)}`;
      let hit = spriteHash.get(rel + n);
      if (!hit || hit.key !== key) {
        try { hit = { key, h: crypto.createHash('sha1').update(fs.readFileSync(full)).digest('hex').slice(0, 8) }; } catch { continue; }
        spriteHash.set(rel + n, hit);
      }
      f[rel + n] = hit.h;
    }
  };
  walk(path.join(PUBLIC_DIR, 'sprites'), '');
  const json = JSON.stringify({ v, f });
  spritesMan = { v, json, gz: zlib.gzipSync(json) };
  return spritesMan;
}
function spritesVersion() {
  if (spritesVer.v && Date.now() - spritesVer.at < 10 * 60 * 1000) return spritesVer.v;
  const h = crypto.createHash('sha1');
  const walk = (dir, rel) => {
    let names = [];
    try { names = fs.readdirSync(dir).sort(); } catch { return; }
    for (const n of names) {
      const full = path.join(dir, n);
      let st; try { st = fs.statSync(full); } catch { continue; }
      if (st.isDirectory()) walk(full, `${rel}${n}/`);
      else h.update(`${rel}${n}:${st.size}:${Math.floor(st.mtimeMs)}\n`);
    }
  };
  walk(path.join(PUBLIC_DIR, 'sprites'), '');
  spritesVer = { v: h.digest('hex').slice(0, 12), at: Date.now() };
  return spritesVer.v;
}

const server = http.createServer((req, res) => {
  METER.on(req, res); PULSE.on(req, res);
  handle(req, res).catch((err) => {
    console.error('请求出错：', err); homeOf('home').use.oops(err);
    if (String(req.url).startsWith('/api/sync')) syncStat.fail++;
    if (!res.headersSent) send(res, 500, { ok: false });
    else res.destroy();
  });
});

loadMerge().then(async (mod) => {
  M = mod; const made = (n) => import(pathToFileURL(path.join(PUBLIC_DIR, 'js', n)).href); MAKE = { R: await made('cls/mk-rule.js'), L: await made('make-log.mjs') };
  // 先把数据读进内存（读不了不拦着启动：页面照样能开，同步时会再试、再报错）
  for (const f of FAMS.list()) { try { homeOf(f.id).store.get(); } catch (err) { console.error(`⚠️ 数据文件读不了（${f.id}）：`, err.message); } }
  const write = (id, e) => homeOf(id).store.append({ device: 'admin', ...e }); // 后台下架、恢复作品
  if (process.env.ADMIN_SOCK) require('./admin-data.js').listen({ write, makes: MAKE.L.makes, sock: process.env.ADMIN_SOCK, fams: FAMS, sw: SW, homeOf, forget: (id) => { homes.delete(id); SEEN.forget(id); }, seen: SEEN, today, dataDir: DATA_DIR, publicDir: PUBLIC_DIR, startedAt, sync: syncStat, meter: METER, pulse: PULSE, hub: HUB });
  server.listen(PORT, HOST, () => {
    // 云上 systemd 收紧以后（RestrictAddressFamilies）可能查不了网卡：查不到就不列，不能因为这个起不来
    let ips = [];
    try {
      ips = Object.values(os.networkInterfaces())
        .flat()
        .filter((i) => i && i.family === 'IPv4' && !i.internal)
        .map((i) => i.address);
    } catch { /* 不列平板地址 */ }
    console.log('');
    console.log('🌱 小园丁习惯打卡 · 数据中心已启动');
    console.log('');
    console.log(`   本机打开：  http://localhost:${PORT}`);
    for (const ip of ips) console.log(`   平板打开：  http://${ip}:${PORT}`);
    console.log('');
    console.log(`   数据保存在：${DATA_DIR}`);
    console.log(FAMILY_KEY ? '   🔐 已开启家庭密钥保护' : '   （家庭局域网模式：没有设置家庭密钥）');
    console.log('   平板会自动同步，这个窗口开着就行。关闭窗口 = 停止。');
    console.log('');
  });
}).catch((err) => {
  console.error('启动失败：', err);
  process.exit(1);
});
