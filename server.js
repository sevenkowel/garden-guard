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
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const CSV_FILE = path.join(DATA_DIR, '记录.csv');
const IMG_DIR = path.join(DATA_DIR, 'images'); // 家长上传的皮肤图片（和数据放一起，一起备份）
const MAX_IMAGE = 2 * 1024 * 1024;
const KEEP_BACKUPS = 30;
const HUB = require('./ai-hub.js')({ dataDir: DATA_DIR, root: ROOT }); // 所有 AI 请求走这里：选模型、记用量、看预算
const PAPER = require('./paper-ai.js')({ hub: HUB, dataDir: DATA_DIR, root: ROOT, dayFile: path.join(DATA_DIR, 'paper-day.json') });
// 拍题讲解：开没开、每天几道是家长定的（settings.askOn / askMax，单独给某个孩子调的写成 askOn@孩子）
const ASK = require('./ask-ai.js')({ hub: HUB, dataDir: DATA_DIR, rule: (kid) => { const s = getState().settings || {}; const v = (k) => s[`${k}@${kid}`] ?? s[k]; return { on: v('askOn') !== false, max: v('askMax') ?? 10 }; } });
const USE = require('./use-store.js')(DATA_DIR); // 使用统计：哪一页有人用、哪里报错
const MAX_BODY = 5 * 1024 * 1024;
const BACKUP_EVERY = 10 * 60_000; // 当天备份最多多久重写一次
const fsp = fs.promises;
const startedAt = Date.now();
const syncStat = { at: 0, ok: 0, fail: 0 }; // 开机到现在同步了几次，给管理后台看

fs.mkdirSync(BACKUP_DIR, { recursive: true });
fs.mkdirSync(IMG_DIR, { recursive: true });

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
let M = null;
const loadMerge = () => import(pathToFileURL(path.join(PUBLIC_DIR, 'js', 'merge.mjs')).href);

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// 写文件：先写临时文件并刷到磁盘，再改名替换，断电也不会写坏
function writeFileAtomic(file, content) {
  const tmp = file + '.tmp';
  const fd = fs.openSync(tmp, 'w');
  try {
    fs.writeSync(fd, content);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, file);
}
// 同上，但写的时候不卡住别的请求（同步、对战轮询、图片都照常回）。临时文件另起名字，和上面那个不会撞
async function writeFileAtomicAsync(file, content) {
  const tmp = file + '.tmp-a';
  const fh = await fsp.open(tmp, 'w');
  try {
    await fh.writeFile(content);
    await fh.sync();
  } finally {
    await fh.close();
  }
  await fsp.rename(tmp, file);
}

function newestBackup() {
  const files = fs.readdirSync(BACKUP_DIR).filter((f) => f.endsWith('.json')).sort().reverse();
  for (const f of files) {
    try {
      return { state: JSON.parse(fs.readFileSync(path.join(BACKUP_DIR, f), 'utf8')), file: f };
    } catch { /* 这份也坏了，试下一份 */ }
  }
  return null;
}

// 读硬盘上的整份数据。只有「内容坏了」（解析不出来）才走恢复；
// 读不了（没权限、硬盘出错、打开的文件太多）直接报错：文件多半是好的，不能把它改名、更不能当成空数据
function readState() {
  let text;
  try {
    text = fs.readFileSync(STATE_FILE, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return { state: M.emptyState(), onDisk: false };
    throw err;
  }
  try {
    const state = JSON.parse(text);
    if (!state || typeof state !== 'object' || Array.isArray(state)) throw new Error('不是一份数据');
    if (!Array.isArray(state.events)) state.events = [];
    return { state, onDisk: true };
  } catch (err) {
    // 文件坏了：留一份现场，然后从最新的备份恢复，绝不当成空数据
    const broken = `${STATE_FILE}.corrupt-${Date.now()}`;
    try { fs.renameSync(STATE_FILE, broken); } catch { /* ignore */ }
    const b = newestBackup();
    console.warn(`⚠️ state.json 损坏（${err.message}），已另存为 ${path.basename(broken)}，${b ? `从备份 ${b.file} 恢复` : '没有可用备份'}`);
    // 从备份恢复：换一个批次号，客户端会把本机的记录整份重传一遍（备份之后记的不会丢）
    if (b) b.state.epoch = newEpoch();
    return { state: b ? b.state : M.emptyState(), onDisk: false, recovered: !!b };
  }
}
function newEpoch() { return crypto.randomBytes(6).toString('hex'); }

// ---------- 整份数据放在内存里（2026-12-27） ----------
// 以前每次同步都把 state.json 整个读一遍、解析一遍，有变化再写三份（数据、带缩进的备份、CSV），每份都卡住别的请求。
// 现在：这个程序是唯一写 state.json 的，所以启动时读一次，之后都用内存里的 STATE。
// 写盘的规矩（孩子的真实数据，宁可慢不能丢）：
//   · 先写到硬盘（fsync + 改名）成功了，才回「同步成功」。没有「回了成功、其实还没写」的时间窗，程序这时崩了也不丢。
//   · 写的时候不卡住别的请求；写的过程中又来的同步排在后面，合成一次写（不会一个同步写一遍）。
//   · 写失败：这些同步都回 500，客户端下次会再传；内存里的先留着，下次有同步时再写。
//   · 收到停止信号（发布时的重启、关窗口）：内存里有还没写到硬盘的，立刻写完再退。
// ⚠️ 服务开着的时候不要用别的工具直接改 state.json：这里不会重新读，下一次写盘会把改动盖掉。要改就先停服务。
let STATE = null; // 内存里的整份数据
let stateOnDisk = false; // 硬盘上有没有一份好的 state.json（没有、或者刚从备份恢复：下次同步一定写）
let memVer = 0; let diskVer = 0; // 内存里改到第几版 / 硬盘上是第几版
let saving = null; let queued = null; // 正在写的那一次 / 排着的下一次
let saveFailed = false; // 上一次写盘没成（硬盘满了之类）：下次同步哪怕没变化也再写一次
function getState() {
  if (!STATE) {
    const r = readState();
    // 刚从备份恢复的：马上写回硬盘（不等下一次同步；不然这时重启，硬盘上没有 state.json，会当成空数据）
    if (r.recovered) { try { writeFileAtomic(STATE_FILE, JSON.stringify(r.state)); r.onDisk = true; } catch (err) { console.warn('⚠️ 恢复的数据没写回硬盘：', err.message); } }
    STATE = r.state; stateOnDisk = r.onDisk;
  }
  return STATE;
}
async function writeOnce() {
  const v = memVer; const state = STATE;
  try { await writeFileAtomicAsync(STATE_FILE, JSON.stringify(state)); } catch (err) { saveFailed = true; throw err; }
  diskVer = v; stateOnDisk = true; saveFailed = false;
  // 备份和 CSV 失败（比如 CSV 正被 Excel 打开）不能影响同步
  try { await backupMaybe(state, v); } catch (err) { console.warn('⚠️ 备份失败：', err.message); }
  // CSV 只在家里电脑上（没设家庭密钥）写到硬盘，方便直接用 Excel 打开；云上要看就点「导出」，/api/csv 是现算的
  if (!FAMILY_KEY) { try { await writeFileAtomicAsync(CSV_FILE, buildCsv(state)); } catch (err) { console.warn('⚠️ CSV 没更新（是不是正在用 Excel 打开？）：', err.code || err.message); } }
}
// 把内存里的数据写到硬盘；返回的 Promise 在「包含了调用这一刻的数据」的那次写完成后才结束
function saveState() {
  const run = () => { saving = writeOnce().finally(() => { saving = null; }); return saving; };
  if (!saving) return run();
  if (!queued) queued = saving.catch(() => {}).then(() => { queued = null; return run(); });
  return queued;
}

// 当天的备份：每天第一次有变化时写，之后最多 10 分钟重写一次（以前每次同步都重写，还带缩进）；到点了还有没备份的会自己补上
let backupDay = ''; let backupAt = 0; let backupTimer = null; let backupVer = -1;
async function backupMaybe(state, v) {
  const now = Date.now();
  if (backupDay !== today() || now - backupAt >= BACKUP_EVERY) return backupNow(state, v, false);
  if (!backupTimer) {
    backupTimer = setTimeout(() => {
      backupTimer = null;
      if (STATE && backupVer !== memVer) backupNow(STATE, memVer, false).catch((err) => console.warn('⚠️ 备份失败：', err.message));
    }, BACKUP_EVERY - (now - backupAt));
    backupTimer.unref();
  }
}
// v：这份数据是内存里的第几版（用来判断退出前要不要再补一份）
async function backupNow(state, v, sync) {
  const file = path.join(BACKUP_DIR, `${today()}.json`);
  // 先记下时间：写的过程中又来的同步不会再触发一次
  backupDay = today(); backupAt = Date.now();
  if (sync) writeFileAtomic(file, JSON.stringify(state)); else await writeFileAtomicAsync(file, JSON.stringify(state));
  backupVer = v;
  const files = fs.readdirSync(BACKUP_DIR).filter((f) => f.endsWith('.json')).sort();
  for (const f of files.slice(0, Math.max(0, files.length - KEEP_BACKUPS))) {
    fs.unlinkSync(path.join(BACKUP_DIR, f));
  }
}
// 要退出了：内存里有没写到硬盘的，马上写完（同步写，写完才退）；当天备份也补成最新的
function flushOnExit() {
  if (!STATE) return;
  try {
    if (memVer !== diskVer) { writeFileAtomic(STATE_FILE, JSON.stringify(STATE)); diskVer = memVer; stateOnDisk = true; saveFailed = false; }
    if (stateOnDisk && backupVer !== memVer && backupVer !== -1) backupNow(STATE, memVer, true).catch((err) => console.error('⚠️ 退出前备份失败：', err.message)); // sync=true 时里面没有等待，这一行走完就已经写好了
  } catch (err) { console.error('⚠️ 退出前写盘失败：', err.message); }
}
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
const EVENT_MAX = 8 * 1024; const EVENT_MAX_BY_TYPE = { paper: 256 * 1024, lesson: 64 * 1024, dg_run: 64 * 1024, chess: 64 * 1024 };
function goodEvent(e) {
  return M.validEvent(e) && !Array.isArray(e) && e.id.length <= 64 && e.type.length > 0 && e.type.length <= 32
    && Buffer.byteLength(JSON.stringify(e)) <= (EVENT_MAX_BY_TYPE[e.type] || EVENT_MAX);
}

const TYPE_NAME = {
  task: '任务', exercise: '运动', reps: '运动(未通关)', zombie: '捣蛋虫', redeem: '赶走捣蛋虫', spend: '兑换',
  approve: '确认', reject: '这次不算', undo: '撤销', bonus: '奖励', card: '夸夸卡', restday: '休息日', plan: '今日计划',
  wish: '心愿', wish_price: '心愿定价', wish_decline: '心愿暂不行', boss: '每周 Boss', graduate: '任务毕业',
  ask: '拍题讲解', fusion: '植物融合', adventure: '冒险', upgrade: '植物升级', raid: '夜袭', battle: '每日对战', sport: '运动打卡', skin: '买皮肤', activate: '激活卡牌', gift: '送种子', growth: '成长记录',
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

const digest = (v) => crypto.createHash('sha256').update(String(v)).digest();
const KEY_DIGEST = FAMILY_KEY ? digest(FAMILY_KEY) : null;
const failures = new Map(); // ip -> { n: 试过几个不同的错密钥, until: 锁到什么时候, tried: 试过的错密钥（摘要） }
// 输对密钥后发给浏览器的「通行证」：由密钥算出来，不是密钥本身；服务器换了密钥，旧通行证自动失效
const SESSION = FAMILY_KEY ? crypto.createHmac('sha256', FAMILY_KEY).update('garden-guard-session-v1').digest('hex') : '';
const SESSION_COOKIE = 'gg_session';
// 没有通行证也能拿的文件：只有图标和应用信息（装到主屏幕时浏览器会不带通行证来取），没有任何内容
// sw.js 也放行：它只是文件清单；挡住的话，只靠密钥头同步的设备（没有通行证）永远收不到新版本
const OPEN_FILES = new Set(['/sw.js', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png', '/fonts/kuaile2.woff2']);

function hasSession(req) {
  if (!SESSION) return true;
  const m = String(req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([a-f0-9]{64})`));
  return !!m && crypto.timingSafeEqual(Buffer.from(m[1]), Buffer.from(SESSION));
}

function sessionCookie(req) {
  const https = req.headers['x-forwarded-proto'] === 'https';
  return `${SESSION_COOKIE}=${SESSION}; Path=/; Max-Age=${365 * 864e2}; HttpOnly; SameSite=Lax${https ? '; Secure' : ''}`;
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

const LOGIN_HTML = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>小园丁习惯打卡</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#8fd16a;font-family:-apple-system,"PingFang SC","Noto Sans SC",sans-serif;color:#3a2a14}
form{box-sizing:border-box;background:#fff8e7;border:5px solid #7a4b22;border-radius:22px;padding:24px;width:min(340px,calc(100vw - 48px));box-shadow:0 8px 0 rgba(0,0,0,.2)}
h1{font-size:22px;margin:0 0 6px}p{margin:0 0 14px;color:#6e5a3a;font-size:15px}
input{box-sizing:border-box;width:100%;font-size:18px;padding:12px;border:3px solid #7a4b22;border-radius:12px;margin-bottom:12px}
button{width:100%;font-size:18px;font-weight:800;padding:12px;border:0;border-radius:12px;background:#43a047;color:#fff;cursor:pointer}
#err{color:#c62828;font-size:15px;min-height:20px;margin-top:10px}
.logo{display:block;width:96px;height:96px;margin:0 auto 6px;border-radius:24px;box-shadow:0 4px 0 rgba(0,0,0,.15)}.app{text-align:center;font-size:20px;font-weight:900;color:#7a4b22;margin-bottom:14px}</style></head>
<body><form id="f"><img class="logo" src="/icon.svg" alt=""><div class="app">小园丁习惯打卡</div><h1>🔐 请输入家庭密钥</h1><p>这台设备输入一次，以后就不用再输了。</p>
<input id="k" type="password" autocomplete="current-password" autofocus required><button>进入</button><div id="err"></div></form>
<script>(async()=>{let k='';try{k=localStorage.getItem('garden-guard-family-key')||''}catch(_){}
if(!k||sessionStorage.getItem('gg-auto-login'))return;sessionStorage.setItem('gg-auto-login','1');
try{const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:k})});if(r.ok)location.replace('/')}catch(_){}})();
document.getElementById('f').onsubmit=async(e)=>{e.preventDefault();const k=document.getElementById('k').value.trim();const err=document.getElementById('err');err.textContent='';
try{const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:k})});
if(r.ok){try{localStorage.setItem('garden-guard-family-key',k)}catch(_){}location.replace('/');return}
err.textContent=r.status===429?'错太多次了，请 15 分钟后再试':'密钥不对，请再检查一下'}catch(_){err.textContent='连不上，请检查网络'}}</script></body></html>`;

function clientIp(req) {
  // 只有请求来自本机（也就是 Caddy 转发过来的）才相信 X-Forwarded-For
  const remote = req.socket.remoteAddress || '';
  const local = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
  return (local && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || remote;
}

// 返回 null 表示通过；否则返回要回给客户端的状态码
// 防猜密钥（2026-12-03 改）：同一个 IP 试过 10 个「不同的」错密钥，锁 15 分钟。
// 以前每个被拒的请求都算一次：手机上存着旧密钥 / 还没输密钥时，后台每 5 秒问一次「有没有人邀请一起打」、下载皮肤图，
// 不到一分钟就把全家（同一个 WiFi 出口 IP）锁住，家长再输对的密钥也只看到「错太多次」。
// 现在：没带密钥的请求不算猜；同一个错密钥重复发也只算一次。
// 2026-12-27：先看密钥 / 通行证对不对，对的直接放行，再看这个地址是不是被锁着。
// 以前先看锁：手机流量是很多人共用一个出口地址，陌生人输错 10 次，这个地址下自己家的设备带着对的密钥也被挡 15 分钟。
function checkKey(req) {
  if (!KEY_DIGEST) return null;
  const ip = clientIp(req);
  const now = Date.now();
  const given = req.headers['x-family-key'];
  const d = given ? digest(given) : null;
  if ((d && crypto.timingSafeEqual(d, KEY_DIGEST)) || (!given && hasSession(req))) {
    failures.delete(ip);
    return null;
  }
  const rec = failures.get(ip) || { n: 0, until: 0, tried: new Set(), at: now };
  if (rec.until > now) return 429;
  if (!d) return 401;
  const h = d.toString('hex');
  if (!rec.tried.has(h)) {
    rec.tried.add(h); rec.n++; rec.at = now;
    if (rec.n >= 10) { rec.n = 0; rec.tried = new Set(); rec.until = now + 15 * 60_000; }
    failures.set(ip, rec);
  }
  return 401;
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

// ---------- 兄弟合作对战：房间放在内存里，两边每秒问一次（不用长连接，小程序也不用配 socket 域名） ----------
// 一个房间两个孩子（发起的 host、被邀请的 guest）：共用家的心和 Boss 血量；送卡放在 log 里给对方取
// 房间 30 分钟没人动就删；服务器重启房间就没了，客户端 30 秒问不到会自己变成单人局
const rooms = new Map();
const ROOM_IDLE = 30 * 60_000;
const INVITE_TTL = 45_000; // 发起的人 45 秒没动静（关掉了 / 断网 / 锁屏太久），邀请就不再显示
const clampNum = (v, min, max, def) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
const str = (v, n = 40) => String(v ?? '').slice(0, n);

function coopPlayer(body, now) {
  return { name: str(body.name, 16), avatar: str(body.avatar), extra: clampNum(body.extra, 0, 3, 0), hard: clampNum(body.hard, 1, 3, 1), seen: now, me: {}, ack: 0, left: false, done: null };
}
// 只收认识的字段：这一边打到第几波、守住几波、开局选完没有、在不在选卡、还剩几只、几只快到家了……
function coopMe(m) {
  const n = (v, max) => clampNum(v, 0, max, 0);
  return { wave: n(m.wave, 10), cleared: n(m.cleared, 10), started: !!m.started, picking: !!m.picking, left: n(m.left, 99), danger: n(m.danger, 99), level: n(m.level, 99) };
}
function coopView(r, kid, since = 0) {
  return {
    id: r.id, status: r.status, why: r.why || '', host: r.host, guest: r.guest, hearts: r.hearts, maxHearts: r.maxHearts, hard: r.hard, map: r.map || '', now: Date.now(),
    players: Object.fromEntries(Object.entries(r.players).map(([k, p]) => [k, { name: p.name, avatar: p.avatar, seen: p.seen, me: p.me, left: p.left, done: p.done }])),
    boss: r.boss, ack: r.players[kid]?.ack || 0, seq: r.seq,
    log: r.log.filter((e) => e.seq > since && e.from !== kid),
  };
}
function coopOp(r, kid, op) {
  const p = r.players[kid];
  const w = String(clampNum(op.w, 1, 10, 1));
  if (op.t === 'hurt' && r.status === 'play') {
    r.hearts = Math.max(0, r.hearts - clampNum(op.n, 0, 10, 0));
    if (r.hearts <= 0) { r.status = 'end'; r.why = 'lost'; }
  } else if (op.t === 'heal' && r.status === 'play') {
    r.hearts = Math.min(r.maxHearts, r.hearts + clampNum(op.n, 0, 10, 0));
  } else if (op.t === 'boss') {
    // 这一边对第 w 波 Boss 一共打了多少（累计值，重发也不会算两遍）
    const b = (r.boss[w] ||= { dmg: {}, gone: '' });
    b.dmg[kid] = Math.max(b.dmg[kid] || 0, clampNum(op.dmg, 0, 1e7, 0));
  } else if (op.t === 'bossGone') {
    const b = (r.boss[w] ||= { dmg: {}, gone: '' });
    if (!b.gone) b.gone = kid;
  } else if (op.t === 'gift') {
    r.log.push({ seq: ++r.seq, from: kid, t: 'gift', o: { kind: str(op.o?.kind, 10), key: str(op.o?.key, 40) } });
    if (r.log.length > 100) r.log = r.log.slice(-100);
  } else if (op.t === 'quit') {
    p.left = true;
  } else if (op.t === 'done') {
    p.done = { won: !!op.won, cleared: clampNum(op.cleared, 0, 10, 0) };
    if (Object.values(r.players).every((q) => q.done || q.left)) { r.status = 'end'; r.why ||= 'done'; }
  }
}
// 返回 [状态码, 内容]
function coopAction(body) {
  const now = Date.now();
  for (const [id, r] of rooms) if (now - r.updated > ROOM_IDLE) rooms.delete(id);
  const kid = str(body.kid);
  if (!kid) return [400, { ok: false, error: '缺少孩子' }];
  const a = body.action;
  if (a === 'create') {
    const mate = str(body.mate);
    if (!mate || mate === kid) return [400, { ok: false, error: '要邀请另一个孩子' }];
    // 这两个孩子之前没打完的房间都作废
    for (const r of rooms.values()) if (r.status !== 'end' && [r.host, r.guest].some((k) => k === kid || k === mate)) { r.status = 'end'; r.why = 'replaced'; r.updated = now; }
    if (rooms.size > 40) rooms.delete(rooms.keys().next().value);
    const r = { id: crypto.randomBytes(6).toString('hex'), host: kid, guest: mate, status: 'wait', why: '', created: now, updated: now,
      heartsBase: clampNum(body.heartsBase, 1, 20, 6), hearts: 0, maxHearts: 0, hard: 1, map: str(body.map, 16), players: { [kid]: coopPlayer(body, now) }, boss: {}, log: [], seq: 0 };
    rooms.set(r.id, r);
    return [200, { ok: true, room: coopView(r, kid) }];
  }
  if (a === 'invites') {
    const r = [...rooms.values()].find((x) => x.status === 'wait' && x.guest === kid && now - x.players[x.host].seen < INVITE_TTL);
    return [200, { ok: true, room: r ? coopView(r, kid) : null }];
  }
  const r = rooms.get(str(body.room));
  if (!r || ![r.host, r.guest].includes(kid)) return [404, { ok: false, error: '房间不在了' }];
  r.updated = now;
  if (a === 'join') {
    if (r.status !== 'wait' || kid !== r.guest) return [409, { ok: false, error: '邀请已经失效了' }];
    r.players[kid] = coopPlayer(body, now);
    const ps = Object.values(r.players);
    r.maxHearts = r.heartsBase + Math.max(...ps.map((p) => p.extra));
    r.hearts = r.maxHearts;
    r.hard = Math.round((ps.reduce((x, p) => x + p.hard, 0) / ps.length) * 100) / 100;
    r.status = 'play';
    return [200, { ok: true, room: coopView(r, kid) }];
  }
  if (a === 'decline' || a === 'cancel') {
    if (r.status !== 'end') { r.status = 'end'; r.why = a; }
    return [200, { ok: true, room: coopView(r, kid) }];
  }
  if (a === 'poll') {
    const p = r.players[kid];
    if (!p) return [409, { ok: false, error: '还没加入' }];
    p.seen = now;
    if (body.me && typeof body.me === 'object') p.me = coopMe(body.me);
    // 每条操作带递增的 id：重发的（上次其实已经收到了）跳过，心不会扣两次
    for (const op of Array.isArray(body.ops) ? body.ops.slice(0, 60) : []) {
      const oid = Number(op?.id) || 0;
      if (oid <= p.ack) continue;
      p.ack = oid;
      coopOp(r, kid, op);
    }
    return [200, { ok: true, room: coopView(r, kid, Number(body.since) || 0) }];
  }
  return [400, { ok: false, error: '不认识的操作' }];
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');

  if (url.pathname === '/api/ping') {
    // 只告诉客户端要不要密钥，不暴露别的信息
    return send(res, 200, { ok: true, auth: !!KEY_DIGEST, time: Date.now(), ...(KEY_DIGEST ? {} : { server: os.hostname() }) });
  }

  // 输入家庭密钥：对了就发一年有效的通行证
  if (url.pathname === '/api/login' && req.method === 'POST') {
    if (!KEY_DIGEST) return send(res, 200, { ok: true });
    let key = '';
    try { key = String(JSON.parse(await readBody(req, { limit: 1024 })).key || ''); } catch { /* 太大（超过 1KB）或者不是 JSON：当成空密钥 */ }
    req.headers['x-family-key'] = key || '-';
    const bad = checkKey(req);
    if (bad) return send(res, bad, { ok: false });
    return send(res, 200, { ok: true }, undefined, { 'Set-Cookie': sessionCookie(req) });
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

  if (url.pathname.startsWith('/api/')) {
    const bad = checkKey(req);
    if (bad) return send(res, bad, { ok: false, error: bad === 429 ? '密钥错太多次，请 15 分钟后再试' : '需要家庭密钥' });
  }

  if (url.pathname === '/api/sync' && req.method === 'POST') {
    let incoming;
    try {
      incoming = JSON.parse(await readBody(req));
    } catch (err) {
      return send(res, err.message === '数据太大' ? 413 : 400, { ok: false, error: err.message });
    }
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) incoming = {};
    // 从这里到「STATE = merged」中间没有等待，两个同步不会交叉
    const current = getState();
    // 增量同步（2026-12-12 夜）：每条记录编一个递增的号 sq，state 里记 seq（编到几号）和 epoch（这一批号的批次）。
    // 第一次（老数据还没编号）全部按顺序编上；从备份恢复时 readState 会换 epoch，客户端发现批次变了就整份重传
    let seq = Number(current.seq) || 0;
    let epoch = current.epoch || '';
    let renumbered = false;
    if (!epoch || (!seq && (current.events || []).length)) {
      epoch ||= newEpoch(); seq = 0; renumbered = true;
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
    if (renumbered || added || !M.sameState(current, merged) || !stateOnDisk) {
      STATE = merged; memVer++;
      await saveState();
    } else if (saveFailed) {
      await saveState(); // 上一次没写成：这次补上
    }
    syncStat.at = Date.now(); syncStat.ok++;
    const headers = { 'X-Server-Time': String(Date.now()), ...(dropped ? { 'X-Dropped': String(dropped) } : {}) };
    // 新客户端（incr）：只回 since 之后的记录（不含它刚传上来的），再回它传上来的记录各编了几号；批次不对、号超了就从头给
    if (incoming && incoming.incr === 1) {
      let since = Number(incoming.since) || 0;
      if (incoming.epoch !== epoch || since > seq || since < 0) since = 0;
      const sentIds = new Set(incoming.events.map((e) => e.id));
      const sqOf = new Map(merged.events.map((e) => [e.id, e.sq]));
      return send(res, 200, {
        incr: 1, epoch, cursor: seq, total: merged.events.length, dropped,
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
    return (await USE.add(b)) ? send(res, 200, { ok: true }) : send(res, 400, { ok: false });
  }

  if (url.pathname === '/api/csv') {
    return send(res, 200, buildCsv(getState()), 'text/csv; charset=utf-8', {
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
    const file = path.join(IMG_DIR, name);
    if (!fs.existsSync(file)) writeFileAtomic(file, buf);
    return send(res, 200, { ok: true, id: name });
  }

  // 兄弟合作对战的房间
  if (url.pathname === '/api/coop' && req.method === 'POST') {
    let body;
    try { body = JSON.parse(await readBody(req, { limit: 16 * 1024 })); } catch { return send(res, 400, { ok: false, error: '请求不对' }); }
    const [status, out] = coopAction(body || {});
    return send(res, status, out);
  }

  // 试卷错题识别（paper-ai.js）：照片只在内存里过一下，不存盘
  if (url.pathname.startsWith('/api/paper/')) {
    let out;
    try { out = await PAPER.handle(req.method, url.pathname.slice(11), { raw: (limit) => readBody(req, { raw: true, limit }), json: async () => JSON.parse(await readBody(req, { limit: 64 * 1024 })), query: url.searchParams }); } catch (err) { out = [400, { ok: false, error: err.message === '数据太大' ? '照片太大了' : '请求不对' }]; }
    if (url.pathname === '/api/paper/state') out[1].locked = !!KEY_DIGEST; // 忘了家长密码时用：能走到这里又带着密钥，就是输对了；没设密钥的家没法这样验
    return send(res, ...out);
  }

  // 拍题讲解（ask-ai.js）：照片同样只在内存里
  if (url.pathname.startsWith('/api/ask/')) {
    let out; const kids = Object.keys(getState().kids || {});
    try { out = await ASK.handle(req.method, url.pathname.slice(9), { raw: (limit) => readBody(req, { raw: true, limit }), json: async () => JSON.parse(await readBody(req, { limit: 32 * 1024 })), query: url.searchParams, kids }); } catch (err) { out = [400, { ok: false, error: err.message === '数据太大' ? '照片太大了' : '请求不对' }]; }
    return send(res, ...out);
  }

  if (url.pathname.startsWith('/api/')) return send(res, 404, { ok: false });

  // 皮肤图片（和页面一样，需要家庭密钥）
  if (url.pathname.startsWith('/img/')) {
    if (!hasSession(req) && checkKey(req)) return send(res, 401, 'unauthorized', 'text/plain');
    const name = url.pathname.slice(5);
    if (!IMG_NAME.test(name)) return send(res, 404, 'not found', 'text/plain');
    return fs.readFile(path.join(IMG_DIR, name), (err, buf) => {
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
  const keyHeaderOk = !!req.headers['x-family-key'] && !checkKey(req);
  // 对战素材（/sprites/）是公开的通用美术：小程序画布加载网络图片带不了密钥请求头
  if (!hasSession(req) && !keyHeaderOk && !OPEN_FILES.has(url.pathname) && !url.pathname.startsWith('/sprites/')) {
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
  handle(req, res).catch((err) => {
    console.error('请求出错：', err); USE.oops(err);
    if (String(req.url).startsWith('/api/sync')) syncStat.fail++;
    if (!res.headersSent) send(res, 500, { ok: false });
    else res.destroy();
  });
});

loadMerge().then((mod) => {
  M = mod;
  // 先把数据读进内存（读不了不拦着启动：页面照样能开，同步时会再试、再报错）
  try { getState(); } catch (err) { console.error('⚠️ 数据文件读不了：', err.message); }
  if (process.env.ADMIN_SOCK) require('./admin-data.js').listen({ sock: process.env.ADMIN_SOCK, getState, today, dataDir: DATA_DIR, backupDir: BACKUP_DIR, publicDir: PUBLIC_DIR, startedAt, sync: syncStat, use: USE, hub: HUB });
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
