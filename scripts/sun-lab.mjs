// 阳光自测的公用家伙（test-sun.mjs、test-sunshop.mjs）：编的旧存档、真的服务器、几台设备（各是一个进程，跑真的 store.js，有自己的存储、自己的钟）
//   const L = await lab(); const a = L.device('甲'); await a('X.bal()')  在那台设备上跑一行代码（X 是下面那些小工具，S 是 store.js，T 是 today.js，P 是 sunshop.js）；最后一定 await L.stop()
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import readline from 'node:readline'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { quit, drop } from './tidy.mjs'; import { freePort } from './open-chrome.mjs';
const ME = fileURLToPath(import.meta.url); export const ROOT = path.resolve(path.dirname(ME), '..'); const KEY = 'Lab-Key-1';
const T0 = new Date(2026, 11, 15, 10, 0, 0).getTime(); const DAY = 864e5; // 编的「今天」：周二上午。要比真的今天早：比今天晚的记录，服务器会把时间改回来

// ---------- 一台设备：真的 store.js，自己的本机存储、自己的钟；从标准输入收一行代码、跑完回一行结果 ----------
if (process.argv[2] === '--dev' && path.resolve(process.argv[1]) === ME) {
  const [, , , root, base, disk] = process.argv; const mem = new Map(fs.existsSync(disk) ? JSON.parse(fs.readFileSync(disk, 'utf8')) : []); const nop = () => {};
  const RealDate = Date; let off = T0 - RealDate.now(); const now = () => RealDate.now() + off; globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [now()])); } static now() { return now(); } };
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i] ?? null, get length() { return mem.size; } };
  globalThis.document = { addEventListener: nop, hidden: false, body: { dataset: {} }, documentElement: { dataset: {}, style: {} } }; globalThis.window = globalThis; globalThis.addEventListener = nop; globalThis.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 16); globalThis.location = { search: '', href: `${base}/`, hostname: '127.0.0.1', origin: base };
  let net = true; const f0 = fetch; globalThis.fetch = async (u, o) => { if (!net) throw new Error('没网'); const r = await f0(String(u).startsWith('/') ? base + u : u, o); if (net === 'lost') { await r.text(); throw new Error('送到了，回话丢了'); } return r; }; // net：true 有网、false 没网、'lost' 服务器收到了、这台却以为没成
  const S = await import(pathToFileURL(path.join(root, 'public/js/store.js')).href); const T = await import(pathToFileURL(path.join(root, 'public/js/today.js')).href); const shop = path.join(root, 'public/js/sunshop.js'); const P = fs.existsSync(shop) ? await import(pathToFileURL(shop).href) : null; const D = await import(pathToFileURL(path.join(root, 'public/js/data.js')).href); S.setFamilyKey(KEY); S.setCurrentKid('k1');
  const X = { cap: (ago) => { if (D.EXP_CAP) D.EXP_CAP.from = S.dayOf(Date.now() + ago * 864e5); return D.EXP_CAP?.sun ?? 0; }, net: (v) => { net = v; }, day: (n) => { off += n * 864e5; }, sync: async () => { await S.syncNow({ force: true }); return S.getSyncStatus().online; }, save: () => { S.flushSave?.(); fs.writeFileSync(disk, JSON.stringify([...mem])); },
    // 余额，顺便查流水从头加到尾是不是同一个数
    bal: (k = 'k1') => { const d = S.derive(k); const sum = d.ledger.reduce((a, e) => a + e.delta, 0); if (sum !== d.balance) throw new Error(`流水加起来 ${sum}，余额 ${d.balance}`); return d.balance; },
    tryIt: (f) => { try { const r = f(); return r?.sun ?? 1; } catch (e) { return e.message; } },
    buy: (item, own, o) => { off += 1000; return X.tryIt(() => S.shopBuy(item, own, o)); }, wait: (ms) => { off += ms; },
    learn: (o = {}) => S.addEvent({ type: 'lesson', unit: '4a1', name: '单元', subj: 'math', key: 'math_lesson', cat: 'study', correct: 5, total: 5, ru: {}, sun: 0, ...o }).id,
    cards: () => { const d = S.derive('k1'); return ['pea', 'nut', 'sunflower', 'cherry', 'ice_pea', 'potato'].filter((k) => d.unlockedPlants.has(k) && !d.awayCards.has(k)); },
    send: (spot = 'mine', n = 1) => X.tryIt(() => S.startExpedition(spot, X.cards().slice(0, n))), claim: () => { const e = S.derive().expeditions.find((x) => Date.now() >= x.end); if (!e) return '没有回来的'; const r0 = Math.random; Math.random = () => 0.99; const r = X.tryIt(() => S.claimExpedition(e.id)); Math.random = r0; return r; } };
  const Run = Object.getPrototypeOf(async () => {}).constructor;
  for await (const line of readline.createInterface({ input: process.stdin })) { let r; try { r = { v: await new Run('X', 'S', 'T', 'P', `return (${line})`)(X, S, T, P) }; } catch (e) { r = { err: e.stack }; } process.stdout.write(`@@${JSON.stringify(r)}\n`); }
  process.exit(0);
}

// ---------- 编一份旧存档：两个孩子、四十天，会动余额的记录各来几种；木剑传说走完过三章（旧的 rdup，写着 15、没到账），有一队派遣在路上、一队已经回来没领 ----------
function oldSave() {
  const ev = []; let n = 0; const ymd = (t) => { const d = new Date(t); const p = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const at = (ago, kid, type, o = {}) => { const ts = T0 - ago * DAY - 36e5 + (n++) * 1000; const e = { id: `old${n}`, ts, day: ymd(ts), device: '旧', kid, type, label: '自测', sun: 0, ...o }; ev.push(e); return e; };
  for (const [kid, more] of [['k1', 1], ['k2', 0]]) {
    at(40, kid, 'bonus', { kind: 'gift', sun: 20 }); for (let i = 39; i > 0; i--) { at(i, kid, 'task', { key: 'hw_all', cat: 'study', sun: 20 }); if (i % 3) at(i, kid, 'task', { key: 'read', cat: 'study', sun: 10 + more }); if (i % 5 === 0) at(i, kid, 'battle', { wave: 10, won: true, sun: 15, shards: { pea: 2 }, kills: { pea: 9 } }); if (i % 7 === 0) at(i, kid, 'lesson', { unit: '4a1', subj: 'math', correct: 4, total: 5, ru: {}, sun: 13 }); }
    const p = at(9, kid, 'task', { key: 'dishes', cat: 'chore', sun: 10, pending: true }); at(9, kid, 'approve', { ref: p.id, sun: 10 }); const q = at(8, kid, 'task', { key: 'dishes', cat: 'chore', sun: 10, pending: true }); at(8, kid, 'reject', { ref: q.id }); const u = at(7, kid, 'bonus', { kind: 'mg', sun: 2 }); at(7, kid, 'undo', { ref: u.id });
    at(12, kid, 'bonus', { kind: 'mg', sun: 2 }); at(12, kid, 'chess', { wins: 4, rounds: 9, rank: 3, sun: 8, weekSun: 0 }); at(11, kid, 'upgrade', { key: 'pea', level: 2, sun: 30 }); at(10, kid, 'spend', { kind: 'reward', key: 'x', sun: 50 }); at(6, kid, 'piggy', { amount: 100 }); at(5, kid, 'dg_enhance', { stones: 0, to: 1, sun: 20 });
    for (const k of ['nut', 'sunflower', 'cherry', 'ice_pea', 'potato']) at(20, kid, 'activate', { key: k });
    const a = at(15, kid, 'expedition', { spot: 'mine', keys: ['pea'], end: T0 - 14 * DAY }); at(14, kid, 'exp_claim', { ref: a.id, spot: 'mine', sun: 24, seeds: {}, shards: {} }); at(14, kid, 'exp_claim', { ref: a.id, spot: 'mine', sun: 12, seeds: {}, shards: {} }); // 两台都领过：只算先到的
    for (const c of ['ch1', 'ch2', 'ch3']) at(4, kid, 'rdup', { key: `tale:sun:${c}`, sun: 15, label: '木剑传说：走完一章' }); at(4, kid, 'rdup', { key: 'tale:go' });
  }
  at(1, 'k1', 'expedition', { spot: 'mine', keys: ['cherry'], end: T0 - 10 * 36e5 }); at(0, 'k1', 'expedition', { spot: 'mine', keys: ['potato'], end: T0 + 2 * 36e5 });
  ev.sort((x, y) => x.ts - y.ts || (x.id < y.id ? -1 : 1)); const t = T0 - 41 * DAY; const kid = (nickname, grade) => ({ nickname, grade, createdAt: t, updatedAt: t });
  return { version: 1, profile: null, kids: { k1: kid('甲', '四年级'), k2: kid('乙', '一年级') }, settings: { _at: { rate: t }, rate: 2, updatedAt: t }, events: ev };
}

export async function lab() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ggsun-')); const data = path.join(dir, 'data'); const port = await freePort(); const base = `http://127.0.0.1:${port}`; const procs = []; let srv; fs.mkdirSync(data);
  const start = (root = ROOT) => new Promise((res) => { srv = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: data, FAMILY_KEY: KEY, REQUIRE_KEY: '1', ARK_KEY: '', ADMIN_SOCK: path.join(dir, 's.sock') } }); srv.stdout.on('data', (d) => { if (/已启动/.test(d)) res(); }); srv.stderr.on('data', () => {}); srv.on('exit', () => res()); });
  const save = oldSave(); const fresh = JSON.stringify([['garden-guard-state-v1', JSON.stringify(save)]]);
  const device = (name, root = ROOT, seed = true) => { const disk = path.join(dir, `${name}.json`); if (seed && !fs.existsSync(disk)) fs.writeFileSync(disk, fresh); const p = spawn(process.execPath, [ME, '--dev', root, base, disk], { stdio: ['pipe', 'pipe', 'inherit'] }); procs.push(p); const wait = []; readline.createInterface({ input: p.stdout }).on('line', (l) => { if (l.startsWith('@@')) wait.shift()?.(JSON.parse(l.slice(2))); }); p.on('exit', () => { for (const f of wait.splice(0)) f({ err: '这台设备自己停了' }); });
    const run = async (code) => { const r = await new Promise((f) => { if (p.exitCode !== null || p.signalCode) { f({ err: '这台设备已经停了' }); return; } wait.push(f); p.stdin.write(`${code}\n`); }); if (r.err) throw new Error(`${name}：${r.err}`); return r.v; }; run.stop = () => quit(p); return run; };
  return { save, start, device, down: (o) => quit(srv, o), stop: async () => { for (const p of procs) await quit(p); if (srv) await quit(srv, { sig: 'SIGKILL' }); await drop(dir); } };
}
