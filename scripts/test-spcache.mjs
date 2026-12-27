// 小程序图片缓存自测（node scripts/test-spcache.mjs，约 3 秒）：miniprogram/platform.js 里「存了哪些图、多大、哪天用过、超了删最久没用的」那一段
// 假的 wx、假的文件系统（只记每个文件多大）：老格式的清单能读、超了会删、这次打开用到的不删、没超不删、量不到大小时按估的算
import { fileURLToPath } from 'node:url';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const MINI = fileURLToPath(new URL('../miniprogram/', import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-spcache-'));
for (const f of ['platform.js', 'bigstore.js', 'next-list.js']) fs.copyFileSync(MINI + f, path.join(dir, f));
fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
const ok = (name, cond) => { console.log(cond ? '✓' : '✗ 不对', name); if (!cond) process.exitCode = 1; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MB = 1024 * 1024; const KEY = 'garden-guard-sprite-cache2'; const USER = '/user'; const SP = `${USER}/sp2`; const BASE = 'https://mylearing.site';
const today = Math.floor(Date.now() / 864e5);
const fileOf = (rel) => `${SP}/${rel.replace(/[^\w.-]/g, '_')}`;

// 开一次「小程序」：files = 手机上已有的文件（路径 → 字节），index = 存着的清单；opt.old：老微信，没有异步的 readdir / stat
let n = 0;
async function open({ files = {}, index = null, old = false, remote = {} } = {}) {
  const disk = new Map(Object.entries(files)); const store = new Map(); if (index) store.set(KEY, index);
  const log = { access: 0, unlink: [], readdir: 0, statAll: 0, down: [] };
  const names = (d) => [...disk.keys()].filter((f) => f.startsWith(`${d}/`) && !f.slice(d.length + 1).includes('/')).map((f) => f.slice(d.length + 1));
  const fsm = {
    readdirSync: (d) => names(d), mkdirSync: () => {}, rmdirSync: () => {}, writeFileSync: (f, d) => disk.set(f, String(d).length), readFileSync: () => '',
    accessSync: (f) => { log.access++; if (!disk.has(f)) throw new Error('no such file'); },
    unlinkSync: (f) => { if (!disk.has(f)) throw new Error('no such file'); disk.delete(f); log.unlink.push(f); },
  };
  if (!old) {
    fsm.readdir = (o) => { log.readdir++; setTimeout(() => o.success?.({ files: names(o.dirPath) }), 5); };
    fsm.stat = (o) => setTimeout(() => {
      if (o.recursive) { log.statAll++; o.success?.({ stats: [{ path: '/', stats: { size: 0 } }, ...names(o.path).map((f) => ({ path: `/${f}`, stats: { size: disk.get(`${o.path}/${f}`) } }))] }); }
      else if (disk.has(o.path)) o.success?.({ stats: { size: disk.get(o.path) } }); else o.fail?.({});
    }, 5);
  }
  const noop = () => {};
  globalThis.wx = new Proxy({
    env: { USER_DATA_PATH: USER }, getDeviceInfo: () => ({ platform: 'ios' }), getSystemInfoSync: () => ({ platform: 'ios' }), getWindowInfo: () => ({}), getAccountInfoSync: () => ({ miniProgram: { envVersion: 'trial' } }),
    getStorageSync: (k) => (store.has(k) ? store.get(k) : ''), setStorageSync: (k, v) => store.set(k, v), removeStorageSync: (k) => store.delete(k), getStorageInfoSync: () => ({ keys: [...store.keys()] }),
    getFileSystemManager: () => fsm, request: noop,
    downloadFile: (o) => setTimeout(() => { const rel = o.url.split('/sprites/')[1].split('?')[0]; log.down.push(rel); if (remote[rel]) { disk.set(o.filePath, remote[rel]); o.success?.({ statusCode: 200 }); } else o.success?.({ statusCode: 404 }); o.complete?.(); }, 5),
  }, { get: (t, k) => (k in t ? t[k] : noop) });
  const P = await import(`${path.join(dir, 'platform.js')}?n=${++n}`);
  const trim = (...a) => new Promise((r) => P.spTrim(r, ...a));
  return { P, disk, store, log, trim, src: (rel) => P.remoteImage(`${BASE}/sprites/${rel}`) };
}
// 造一批图：i 越小越久没用
const make = (count, size, { meta = true, day = (i) => today - count + i } = {}) => {
  const files = {}; const index = { v: '7', files: {} }; if (meta) index.m = {};
  for (let i = 0; i < count; i++) { const rel = `plants/p${i}.webp`; files[fileOf(rel)] = size; index.files[rel] = `7:h${i}`; if (meta) index.m[rel] = [size, day(i)]; }
  return { files, index };
};

{ // 一、老版本存的清单（没有大小和日子）照样能读；列过一次文件夹以后不再一张一张问文件系统
  const a = make(50, 40 * 1024, { meta: false }); const m = await open(a);
  ok('老格式：存过的图直接用手机上的文件', m.src('plants/p0.webp') === fileOf('plants/p0.webp'));
  ok('文件夹还没列完：照旧问一次文件系统', m.log.access === 1 && m.log.readdir === 1);
  await sleep(30); const n0 = m.log.access;
  ok('列完以后：查内存里的表，不再问文件系统', m.src('plants/p1.webp') === fileOf('plants/p1.webp') && m.src('plants/p2.webp') === fileOf('plants/p2.webp') && m.log.access === n0);
  m.disk.delete(fileOf('plants/p9.webp')); const m2 = await open({ files: Object.fromEntries(m.disk), index: JSON.parse(JSON.stringify(a.index)) }); await sleep(30);
  ok('清单里有、文件其实没了：走网络地址，重新排队下载', m2.src('plants/p9.webp') === `${BASE}/sprites/plants/p9.webp?v=7`);
  ok('没超：一张不删', (await m.trim()) === 0 && m.log.unlink.length === 0 && m.log.statAll === 0);
  ok('用过的记上了今天', m.P.spStat.files === 50 && JSON.stringify(a.index.m['plants/p1.webp']) === JSON.stringify([0, today]));
}
{ // 二、超了：删最久没用的，删到 120MB 以下；这次打开用到的不删
  const a = make(200, MB); a.files[fileOf('fonts/kuaile-ui.woff2')] = MB; a.index.files['fonts/kuaile-ui.woff2'] = '7:f'; a.index.m['fonts/kuaile-ui.woff2'] = [MB, today - 999];
  const m = await open(a); await sleep(30);
  for (let i = 0; i < 5; i++) m.src(`plants/p${i}.webp`); // 最久没用的 5 张，这次正好用上了
  const cut = await m.trim();
  const left = Object.keys(a.index.files); const total = left.length * MB;
  ok(`201MB 超了上限：删了 ${cut} 张，剩 ${total / MB}MB`, cut === 81 && total <= 120 * MB && total > 118 * MB);
  ok('这次打开用到的 5 张都还在（清单和文件）', [0, 1, 2, 3, 4].every((i) => a.index.files[`plants/p${i}.webp`] && m.disk.has(fileOf(`plants/p${i}.webp`))));
  ok('删的是最久没用的那些（第 5～85 张）', Array.from({ length: 81 }, (_, i) => i + 5).every((i) => !a.index.files[`plants/p${i}.webp`] && !m.disk.has(fileOf(`plants/p${i}.webp`))) && !!a.index.files['plants/p86.webp']);
  ok('字体不删（哪怕很久没记过）', !!a.index.files['fonts/kuaile-ui.woff2'] && m.disk.has(fileOf('fonts/kuaile-ui.woff2')));
  ok('删掉的大小、日子也不记了', !a.index.m['plants/p5.webp'] && Object.keys(a.index.m).length === left.length);
  ok('被删的图再用到：走网络地址（下次再存）', m.src('plants/p50.webp') === `${BASE}/sprites/plants/p50.webp?v=7`);
  ok('已经定下用本地文件的图没被动过', m.src('plants/p3.webp') === fileOf('plants/p3.webp'));
  ok('再清一次：已经在线下了，不再删', (await m.trim()) === 0);
  await sleep(1700); ok('清单存回去了', Object.keys(m.store.get(KEY).files).length === left.length);
}
{ // 三、老格式又超了：先把整个文件夹量一次，再按真实大小删；没记过日子的从今天算起（上限调小了跑，省时间）
  const a = make(300, 100 * 1024, { meta: false }); const m = await open(a); await sleep(30);
  for (let i = 0; i < 30; i++) m.src(`plants/p${i * 7}.webp`);
  const cut = await m.trim(20 * MB, 16 * MB); const left = Object.keys(a.index.files).length;
  ok(`老格式 300 张、每张其实 100KB（上限 20MB）：量了一次文件夹，删了 ${cut} 张，剩 ${(left * 100 / 1024).toFixed(1)}MB`, m.log.statAll === 1 && left * 100 * 1024 <= 16 * MB && left * 100 * 1024 > 15.8 * MB);
  ok('这次用到的 30 张都还在', Array.from({ length: 30 }, (_, i) => `plants/p${i * 7}.webp`).every((r) => a.index.files[r] && m.disk.has(fileOf(r))));
  ok('大小记下来了', a.index.m['plants/p0.webp'][0] === 100 * 1024);
}
{ // 四、老微信（没有异步列文件夹、量大小的接口）：照旧一张一张问；大小按 30KB 估
  const a = make(600, 30 * 1024, { meta: false }); const m = await open({ ...a, old: true }); await sleep(30);
  ok('没有 readdir：还是问文件系统', m.src('plants/p0.webp') === fileOf('plants/p0.webp') && m.log.access === 1);
  const cut = await m.trim(15 * MB, 12 * MB); const left = Object.keys(a.index.files).length;
  ok(`量不了大小：按估的算（600 张约 17.6MB，上限 15MB），删了 ${cut} 张`, cut > 0 && left * 30 * 1024 <= 12 * MB && !!a.index.files['plants/p0.webp']);
}
{ // 五、新下的图：记下大小和今天；清单是坏的也不出事
  const m = await open({ index: { v: '7', files: {} }, remote: { 'plants/new.webp': 54321 } }); await sleep(30);
  ok('没存过的图先用网络地址', m.src('plants/new.webp') === `${BASE}/sprites/plants/new.webp?v=7`);
  await sleep(1000);
  const idx = m.store.get(KEY) || {}; await sleep(1700); const idx2 = m.store.get(KEY) || idx;
  ok('后台下好了：记了版本、大小、今天', m.log.down.join() === 'plants/new.webp' && idx2.files?.['plants/new.webp'] === '7' && JSON.stringify(idx2.m?.['plants/new.webp']) === JSON.stringify([54321, today]));
  const bad = await open({ index: { v: '7', files: { 'plants/x.webp': '7:h' }, m: 'oops' }, files: { [fileOf('plants/x.webp')]: 10 } }); await sleep(30);
  ok('清单里的 m 是坏的：当成没有，照样能用、能清', bad.src('plants/x.webp') === fileOf('plants/x.webp') && (await bad.trim()) === 0);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(process.exitCode ? '有没过的' : '全部通过'); process.exit(process.exitCode || 0);
