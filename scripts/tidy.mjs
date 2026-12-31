// 自测收尾（12-30）：等自己开的浏览器、服务真的退出了，再删临时文件夹
//   以前是「叫它关、等 0.3 秒、删」：GitHub 上浏览器关得慢，还在往里写，删不掉就抛错，262 页全过也算没过
//   删不掉只提醒一句，绝不改检查结果。只关传进来的那一个进程，不按名字找
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (p) => !!p && p.pid != null && p.exitCode === null && p.signalCode === null;
/** 关掉一个自己开的进程，等到它真的退出；ms 以内不退就强行关 */
export async function quit(p, { sig = 'SIGTERM', ms = 5000 } = {}) {
  if (!alive(p)) return true;
  const gone = new Promise((r) => { p.once('exit', () => r(true)); }); const wait = (t) => Promise.race([gone, sleep(t).then(() => !alive(p))]);
  p.kill(sig); if (await wait(ms)) return true;
  p.kill('SIGKILL'); return wait(3000);
}
/** 删临时文件夹：删不掉隔一会儿再试（一共约 5 秒），最后还不行只说一声 */
export async function drop(dir, tries = 7) {
  for (let i = 1; ; i++) {
    try { fs.rmSync(dir, { recursive: true, force: true }); forget(dir); return true; } catch (e) {
      if (i >= tries) { console.log(`· 临时文件夹没删掉（${e.code || e.message}），不影响检查结果`); return false; }
      await sleep(250 * i);
    }
  }
}
/** 关几个进程再删文件夹 */
export async function tidy(dir, ...ps) { await Promise.all(ps.map((p) => quit(p))); return drop(dir); }

// ---------- 报错、中途被停，也收拾（12-31，TAI-88）----------
// 以前只有顺利跑完才删：一天留下 1500 多个临时文件夹、26 GB。现在建的时候就登记，进程不管怎么结束（跑完、报错、Ctrl-C、被叫停）都删
//   只删自己登记的那几个，别人的、以前的一律不碰。被强行关掉（SIGKILL）的来不及，会留下
//   const dir = newDir('gg-xx-'); const br = own(spawn(…), dir);   自己已经删掉了就 forget(dir)
const mine = new Map(); let hooked = false; const nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function sweep() {
  for (const [dir, ps] of mine) {
    mine.delete(dir); let busy = false; for (const p of ps) if (alive(p)) { p.kill('SIGKILL'); busy = true; }
    for (let i = 0; i < 20; i++) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* 浏览器的小进程还在写，等一下再删 */ } if (!busy) { if (!fs.existsSync(dir)) break; } else { nap(60); if (i > 1 && !fs.existsSync(dir)) break; } if (!busy) nap(60); }
  }
}
function hook() {
  if (hooked) return; hooked = true; process.on('exit', sweep);
  // 收拾完再用同一个信号结束自己，外面看到的还是「被停掉」。别处也接了这个信号的，由它去退出，退出时照样会收拾
  for (const k of ['SIGINT', 'SIGTERM', 'SIGHUP']) { const f = () => { if (process.listenerCount(k) > 1) return; sweep(); process.off(k, f); process.kill(process.pid, k); }; process.on(k, f); }
}
/** 登记：这个进程和它的临时文件夹（或文件）归我收拾。回这个进程，方便套在 spawn 外面 */
export function own(p, dir) { hook(); const ps = mine.get(dir) || []; if (p) ps.push(p); mine.set(dir, ps); return p; }
/** 建一个新的临时文件夹并登记 */
export function newDir(name = 'gg-') { const d = fs.mkdtempSync(path.join(os.tmpdir(), name)); own(null, d); return d; }
/** 已经收拾好了，或者要留下，不用再管 */
export const forget = (dir) => { mine.delete(dir); };
