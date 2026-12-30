// 自测收尾（12-30）：等自己开的浏览器、服务真的退出了，再删临时文件夹
//   以前是「叫它关、等 0.3 秒、删」：GitHub 上浏览器关得慢，还在往里写，删不掉就抛错，262 页全过也算没过
//   删不掉只提醒一句，绝不改检查结果。只关传进来的那一个进程，不按名字找
import fs from 'node:fs';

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
    try { fs.rmSync(dir, { recursive: true, force: true }); return true; } catch (e) {
      if (i >= tries) { console.log(`· 临时文件夹没删掉（${e.code || e.message}），不影响检查结果`); return false; }
      await sleep(250 * i);
    }
  }
}
/** 关几个进程再删文件夹 */
export async function tidy(dir, ...ps) { await Promise.all(ps.map((p) => quit(p))); return drop(dir); }
