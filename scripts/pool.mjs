// 自测开多个进程都走这里（12-31，TAI-86）：那天早上几个工作区一起跑自测，32 GB 内存用光，电脑崩了
//   本机：同时最多 2 个（JOBS=几 可以改）；开新的一段前先看内存，空闲不到 40% 就等（MINFREE=几 可以改）；整台电脑只让一组跑，别的工作区在跑就排着
//   GitHub 上（有 CI 这个环境变量）：不等、不排，同时几个照各个脚本自己写的 ci
//   一组里面又开一组（test-play 里跑 bg-ults）：里面那组不再抢锁（不然自己等自己），一次只开 1 个，所以真正在干活的加起来还是不超过外面定的数
//   用法：await each([活…], async (活) => { const [退出码, 输出] = await self([参数…]); … }, { ci: 5 })
//   锁是占住本机的一个端口：拿着的进程不管怎么没的，系统马上收走端口，下一组就能开；不用文件，不会留下死锁
import { spawn, execFileSync } from 'node:child_process'; import net from 'node:net'; import path from 'node:path';

export const CI = !!process.env.CI && process.env.CI !== 'false';
const PORT = +process.env.TEST_LOCK_PORT || 47686; const HI = 'garden-test '; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const live = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const boss = +process.env.GARDEN_TEST_LOCK || 0; /* 外面那一组的进程号 */ const inside = boss > 0 && live(boss);
const kids = new Set(); let hooked = false;

/** 内存还空着百分之几；量不出来当成 100 */
export function freeMem() {
  try { if (process.platform === 'darwin') return +execFileSync('/usr/sbin/sysctl', ['-n', 'kern.memorystatus_level'], { encoding: 'utf8' }).trim() || 100; } catch { return 100; }
  return 100;
}

// ---------- 整台电脑一把锁 ----------
const hold = () => new Promise((ok, no) => { const s = net.createServer((c) => { c.on('error', () => {}); c.end(`${HI}${process.pid} ${path.basename(process.argv[1] || '')} ${path.basename(process.cwd())}`); }); s.once('error', (e) => (e.code === 'EADDRINUSE' ? ok(null) : no(e))); s.listen({ port: PORT, host: '127.0.0.1', exclusive: true }, () => { s.unref(); ok(s); }); });
const who = () => new Promise((ok) => { let s = ''; const c = net.connect(PORT, '127.0.0.1'); const t = setTimeout(() => { c.destroy(); ok(s || '?'); }, 2000); c.on('data', (d) => { s += d; }); c.on('close', () => { clearTimeout(t); ok(s); }); c.on('error', () => {}); });
async function lock() {
  for (let said = 0, odd = 0; ;) {
    const s = await hold(); if (s) { if (said) console.log('· 轮到这一组了'); return s; }
    const w = await who(); if (w && w !== '?' && !w.startsWith(HI)) { if (++odd > 2) { console.log(`· 端口 ${PORT} 被别的程序占着，这次不排队（TEST_LOCK_PORT=几 可以换）`); return null; } } else if (Date.now() - said > 60e3) { said = Date.now(); const [pid, f, d] = w.slice(HI.length).split(' '); console.log(`· 在等：这台电脑上已经有一组自测在跑（${pid ? `${f}，工作区 ${d}，进程号 ${pid}` : '没问出是谁'}），它跑完就轮到这一组`); }
    await sleep(1000 + Math.random() * 1000);
  }
}

// ---------- 开进程 ----------
function hook() { if (hooked) return; hooked = true; const stop = () => { if (!kids.size) return; for (const k of kids) k.kill('SIGTERM'); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 700); for (const k of kids) k.kill('SIGKILL'); }; /* 先叫它自己收拾临时文件夹；正埋头算的听不见，0.7 秒后强行关，别留着占内存 */ process.on('exit', stop); for (const [k, n] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) process.on(k, () => process.exit(n)); }
/** 开一个 node 跑 file，等它结束，回 [退出码, 输出]；show：边跑边显示，不收输出。被信号关掉的退出码也不是 0 */
export function node(file, args = [], { env = {}, cwd, show = false, ms = 0, late = '' } = {}) {
  hook();
  return new Promise((ok) => {
    const p = spawn(process.execPath, [file, ...args.map(String)], { cwd, env: { ...process.env, ...env, ...(CI ? {} : { GARDEN_TEST_LOCK: String(inside ? boss : process.pid) }) }, stdio: show ? ['ignore', 'inherit', 'inherit'] : ['ignore', 'pipe', 'pipe'] }); kids.add(p);
    let o = ''; let k; let over = 0; if (ms) k = setTimeout(() => { over = 1; o += late; p.kill('SIGKILL'); }, ms); p.stdout?.on('data', (d) => { o += d; }); p.stderr?.on('data', (d) => { o += d; });
    p.on('error', (e) => { o += `\n✗ 没开起来：${e.message}`; }); p.on('close', (c, sig) => { clearTimeout(k); kids.delete(p); if (sig && !over) o += `\n✗ 被关掉了（${sig}）：多半是内存不够，看看还有什么在跑`; if (sig && show) console.log(o.trim()); ok([c ?? 1, o]); });
  });
}
/** 再开一个自己：同一个脚本，换参数 */
export const self = (args, o) => node(process.argv[1], args, o);

let gate = Promise.resolve(); let last = 0;
const room = () => (gate = gate.then(async () => { // 一个一个问：两个同时看见「还有空」就会一起开
  const min = +process.env.MINFREE || 40; for (let said = 0, f; (f = freeMem()) < min; await sleep(2000)) if (Date.now() - said > 60e3) { said = Date.now(); console.log(`· 在等内存：现在空闲 ${f}%，到 ${min}% 才开下一段${kids.size ? `（手上还有 ${kids.size} 段在跑）` : ''}`); }
  await sleep(Math.max(0, last + 1500 - Date.now())); last = Date.now(); // 刚开的那个还没把图读进来，隔一会儿再看才准
}));
/** 同时跑几个：ci 是 GitHub 上的数，最多不超过 max。回每个活的结果，次序不变 */
export async function each(jobs, fn, { ci = 2, max = Infinity } = {}) {
  const n = Math.max(1, Math.min(max, CI ? ci : inside ? 1 : +process.env.JOBS || 2)); const out = []; let i = 0; const key = CI || inside ? null : await lock();
  try { await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, async () => { while (i < jobs.length) { const j = i++; if (!CI) await room(); out[j] = await fn(jobs[j], j); } })); } finally { key?.close(); }
  return out;
}
/** 最常见的一种：每段再开一个自己，跑完把输出整段打出来，回有几段没过 */
export async function parts(list, o) { let bad = 0; await each(list, async (a) => { const [c, s] = await self(a); process.stdout.write(s); if (c) bad++; }, o); return bad; }
/** 在里面跑的那些进程用：外面那一组被强行关掉了，自己也别再占着内存（bg-lib.mjs 会叫） */
export function follow() { if (!CI && inside) setInterval(() => { if (!live(boss)) { console.log('✗ 外面那一组已经被关掉，这一段也停了'); process.exit(1); } }, 3000).unref(); }
