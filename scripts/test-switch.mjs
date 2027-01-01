// 总开关和雾海的家长开关自测（2027-01-01，TAI-111）：真的起一个服务器，两台设备各是一个进程、各有各的本机存储，连着它关、开、再关、再开
//   node scripts/test-switch.mjs [--old 旧代码文件夹]（约 3 秒；带上旧代码，就再加一台旧版设备，看它不受影响、记录两边都不丢）
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import readline from 'node:readline'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { quit, drop } from './tidy.mjs'; import { freePort } from './open-chrome.mjs';
const ME = fileURLToPath(import.meta.url); const ROOT = path.resolve(path.dirname(ME), '..'); const KEY = 'Lab-Key-1';

// ---------- 一台设备：真的 store.js，从标准输入收一行代码、跑完回一行结果 ----------
if (process.argv[2] === '--dev') {
  const [, , , root, base, disk] = process.argv; const mem = new Map(fs.existsSync(disk) ? JSON.parse(fs.readFileSync(disk, 'utf8')) : []); const nop = () => {};
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i] ?? null, get length() { return mem.size; } };
  globalThis.document = { addEventListener: nop, hidden: false, body: { dataset: {} }, documentElement: { dataset: {}, style: {} } }; globalThis.window = globalThis; globalThis.addEventListener = nop; globalThis.location = { search: '', href: `${base}/`, hostname: '127.0.0.1', origin: base };
  let net = true; const f0 = fetch; globalThis.fetch = (u, o) => (net ? f0(String(u).startsWith('/') ? base + u : u, o) : Promise.reject(new Error('没网')));
  const S = await import(pathToFileURL(path.join(root, 'public/js/store.js')).href); const T = await import(pathToFileURL(path.join(root, 'public/js/today.js')).href); S.setFamilyKey(KEY);
  const X = { S, T, net: (v) => { net = v; }, sync: async () => { await S.syncNow({ force: true }); return S.getSyncStatus().online; }, save: () => { S.flushSave?.(); fs.writeFileSync(disk, JSON.stringify([...mem])); } }; const Run = Object.getPrototypeOf(async () => {}).constructor;
  for await (const line of readline.createInterface({ input: process.stdin })) { let r; try { r = { v: await new Run('X', 'S', 'T', `return (${line})`)(X, S, T) }; } catch (e) { r = { err: e.stack }; } process.stdout.write(`@@${JSON.stringify(r)}\n`); }
  process.exit(0);
}

let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; const at = process.argv.indexOf('--old'); const OLD = at > 0 ? path.resolve(process.argv[at + 1]) : '';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ggsw-')); const data = path.join(dir, 'data'); const sock = path.join(dir, 's.sock'); const port = await freePort(); const base = `http://127.0.0.1:${port}`; const procs = []; let srv; fs.mkdirSync(data);
const start = (root = ROOT) => new Promise((res) => { srv = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: data, FAMILY_KEY: KEY, REQUIRE_KEY: '1', ARK_KEY: '', ADMIN_SOCK: sock } }); srv.stdout.on('data', (d) => { if (/已启动/.test(d)) res(); }); srv.stderr.on('data', () => {}); srv.on('exit', () => res()); });
const adm = (u, b) => new Promise((yes, no) => { const r = http.request({ socketPath: sock, path: u, method: b ? 'POST' : 'GET' }, (m) => { let s = ''; m.on('data', (x) => { s += x; }); m.on('end', () => yes(JSON.parse(s))); }); r.on('error', no); r.end(b ? JSON.stringify(b) : undefined); });
const device = (name, root = ROOT) => { const p = spawn(process.execPath, [ME, '--dev', root, base, path.join(dir, `${name}.json`)], { stdio: ['pipe', 'pipe', 'inherit'] }); procs.push(p); const wait = []; readline.createInterface({ input: p.stdout }).on('line', (l) => { if (l.startsWith('@@')) wait.shift()?.(JSON.parse(l.slice(2))); }); p.on('exit', () => { for (const f of wait.splice(0)) f({ err: '这台设备自己停了' }); });
  const run = async (code) => { const r = await new Promise((f) => { wait.push(f); p.stdin.write(`${code}\n`); }); if (r.err) throw new Error(`${name}：${r.err}`); return r.v; }; run.stop = () => quit(p); return run; };
const flip = (on) => adm('/switch/set', { k: 'dun', on }); const TRIP = (seed) => `S.addEvent({ type: 'rdup', kid: 'k1', sun: 0, key: 'dn:end', dun: 'f1', diff: 0, win: true, seed: ${seed}, rooms: 5, grade: 'A', loot: [], label: '雾海传说：自测' }) && 1`; const TRIPS = `S.getRaw().events.filter((e) => e.key === 'dn:end').map((e) => e.seed).sort().join()`; const on = `S.gameOn('dun')`;
await start();
try {
  let a = device('甲'); const b = device('乙');
  await a(TRIP(1)); await a('X.sync()'); await a('X.sync()'); /* 服务器还是空的：第一轮只看，第二轮才传 */ await b('X.sync()'); await a('X.sync()'); ok(await a(on) && await b(on) && await b(TRIPS) === '1', '默认开着；甲打的一趟，乙也有');
  ok((await adm('/health')).sw.map((x) => `${x.k}${x.on}`).join() === 'duntrue' && !(await adm('/switch/set', { k: 'battle', on: false })).ok && !(await adm('/switch/set', { k: '__proto__', on: false })).ok && !(await adm('/switch/set', { k: 'dun' })).ok, '后台看得到它开着；不认识的游戏、没说开还是关的不收');
  await flip(false); ok(await a(on), '刚关，还没同步：甲照玩'); await a('X.sync()'); await b('X.sync()'); ok(!await a(on) && !await b(on), '关：两台都收到'); ok(await a(TRIPS) === '1' && await b(TRIPS) === '1', '存档一趟没少');
  // 关的时候正在打：打完照样记、照样同步
  await a(TRIP(2)); await a('X.sync()'); await b('X.sync()'); ok(await b(TRIPS) === '1,2', '关的时候正在打的那一趟：打完照样记下，另一台也有');
  // 没网、关掉重开：用最后一次收到的
  await a('X.save()'); await a.stop(); a = device('甲'); await a('X.net(false)'); ok(!await a(on), '关掉小园丁再打开，还没连上：还是收着'); await flip(true); await a('X.sync()'); ok(!await a(on), '没网：用最后一次收到的'); await a('X.net(true)'); await a('X.sync()'); await b('X.sync()'); ok(await a(on) && await b(on) && await a(TRIPS) === '1,2', '再开：两台都回来，两趟都在');
  // 服务器重启还记得；文件坏了当开着，不挡同步
  await flip(false); await quit(srv); await start(); await a('X.sync()'); ok(!await a(on), '服务器重启：还记得是关的');
  const st = fs.readFileSync(path.join(data, 'state.json'), 'utf8'); ok(!/"off":\["dun/.test(st) && !st.includes('switches'), '开关没写进孩子的存档'); await quit(srv); fs.writeFileSync(path.join(data, 'switches.json'), '{坏了'); await start(); ok(await a('X.sync()') && await a(on), '开关文件坏了：当开着，同步照常'); ok((await flip(false)).ok && (await flip(true)).ok, '坏了以后还能重新设'); await a('X.sync()'); ok(await a(on), '设回开着');

  // ---------- 家长中心：雾海单独一行 ----------
  const k2 = await a(`(S.setProfile?.({ nickname: '老大' }), S.addKid({ nickname: '老二' }), S.kids().map((k) => k.id))`); const [A, B] = k2; ok(k2.length === 2, `编的孩子 ${k2.length} 个`);
  const set = (m, off, who = 'all') => a(`S.setPlayOff('${m}', ${off}, '${who}')`); const is = (m, k = A) => a(`S.isPlayOn('${m}', '${k}')`); const raw = (o) => a(`S.setSettings(${JSON.stringify(o)})`);
  await raw({ playOff: { dungeon: true } }); ok(!await is('dun') && !await is('dungeon'), '以前把「地下城」关了的：升级以后雾海也是关的');
  ok(!await a(`T.shown('dun')`), '大厅里不摆出来'); await set('dungeon', false); ok(await is('dungeon') && !await is('dun'), '只打开「地下城」：雾海不会跟着自己打开'); await set('dun', false); ok(await is('dun'), '单独打开雾海'); await set('dungeon', true); ok(await is('dun') && !await is('dungeon'), '再关「地下城」：雾海不动');
  await raw({ playOff: {} }); ok(await is('dun') && await is('dungeon'), '都没关过的：都开着'); await set('dun', true); ok(!await is('dun') && await is('dungeon'), '只关雾海：地下城照开'); await a('X.sync()'); await b('X.sync()'); ok(!await b(`S.isPlayOn('dun', '${A}')`), '另一台也跟着关');
  if (B) { await raw({ playOff: {}, [`playOff@${B}`]: { dungeon: true } }); ok(await is('dun', A) && !await is('dun', B), '只给一个孩子关了地下城的：只有这个孩子的雾海是关的'); ok(await a(`S.overriddenBy('playOff', 'dun').join()`) === B, '改全家以前，会先提醒这个孩子不一样');
    await set('dungeon', false); ok(!await is('dun', B) && await is('dungeon', B) && await is('dun', A), '全家打开地下城：这个孩子的雾海还是关的'); await set('dun', false); ok(await is('dun', B), '全家打开雾海：才一起打开'); }
  await raw({ playOff: {}, ...(B ? { [`playOff@${B}`]: null } : {}), appCapOn: true, appCap: 10, appCapRest: 10 }); await a(`S.logPlay('dungeon', 300, { sub: 'dun', name: '雾海传说', kid: '${A}' }) && 1`); await a(`S.logPlay('dun', 300, { kid: '${A}' }) && 1`);
  ok(await a(`S.playOver(S.derive('${A}'))`) && await a(`S.derive('${A}').plays.map((e) => e.mode).join()`) === 'dungeon,dun', '雾海的时间单独记，照样算进家长定的每天上限；以前记在地下城下面的不动');

  // ---------- 旧版设备 ----------
  if (OLD) {
    const o = device('旧版', OLD); ok(await o('X.sync()'), '旧版连得上'); await flip(false); ok(await o('X.sync()') && await o(TRIPS) === '1,2', '总开关关着：旧版照样同步，存档都在'); await o(TRIP(3)); await o('X.sync()'); await a('X.sync()'); ok(await a(TRIPS) === '1,2,3' && !await a(on), '旧版记的，新版收得到；新版是收着的');
    await o('X.sync()'); ok(await o(`S.isPlayOn('dungeon', '${A}') && S.derive('${A}').plays.length === 2 && S.PLAY_MODES.dun === undefined`), '旧版看得到新版记的时间，不报错'); await a(TRIP(4)); await a('X.sync()'); await quit(srv); await start(OLD);
    ok(await a('X.sync()') && !await a(on) && await a(TRIPS) === '1,2,3,4', '服务器退回旧版：新版照样同步，开关用最后一次收到的'); ok(await o('X.sync()') && await o(TRIPS) === '1,2,3,4', '旧版也照样'); await quit(srv); await start(); await flip(true); await a('X.sync()'); ok(await a(on) && await a(TRIPS) === '1,2,3,4', '服务器再换成新版：打得开，四趟都在');
  }
} catch (e) { ok(false, e.stack); } finally { for (const p of procs) await quit(p); await quit(srv, { sig: 'SIGKILL' }); await drop(dir); }
console.log(bad ? `✗ ${bad} 处没过` : '总开关没问题'); process.exit(bad ? 1 : 0);
