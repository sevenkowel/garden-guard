// 自测开浏览器（12-28）：GitHub 的机器有时开得慢，以前只等 10 秒就算没过，检查根本没跑。现在一次等 20 秒，没起来就关掉、换个端口再开，最多 3 次
//   只管「浏览器开没开」，页面检查出来的问题照样报。check-ui.mjs（界面、加载）和 test-sw.mjs（离线）共用
import { spawn } from 'node:child_process'; import net from 'node:net'; import path from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const freePort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
/** 等一个网址能打开；gone() 说「已经退出了」就不等了 */
export async function up(url, ms = 20000, gone = () => false) {
  for (const t = Date.now(); Date.now() - t < ms && !gone();) { try { await fetch(url, { signal: AbortSignal.timeout(3000) }); return true; } catch { await sleep(100); } }
  return false;
}
/** 开好了给 { br, cport }，三次都没开起来给 null（每次为什么没起来都打印出来） */
export async function openChrome(chrome, dir, { args = [], tries = 3, ms = 20000 } = {}) {
  for (let i = 1; i <= tries; i++) {
    const cport = await freePort(); let err = ''; let end = '';
    const br = spawn(chrome, ['--headless', `--remote-debugging-port=${cport}`, `--user-data-dir=${path.join(dir, `prof${i}`)}`, '--mute-audio', '--no-first-run', ...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    br.stderr.on('data', (d) => { err = (err + d).slice(-600); }); br.on('error', (e) => { end = e.message; }); br.on('exit', (c, s) => { end ||= `自己退出了（${s || c}）`; });
    const kill = () => br.kill('SIGKILL'); process.once('exit', kill); // 还没开好就被停掉，也不留下浏览器
    if (await up(`http://127.0.0.1:${cport}/json/version`, ms, () => end)) { process.off('exit', kill); if (i > 1) console.log(`· 浏览器第 ${i} 次才开起来`); return { br, cport }; }
    console.log(`· 浏览器第 ${i} 次没开起来：${end || `等了 ${ms / 1000} 秒`}${err ? `\n  ${err.trim().split('\n').slice(-3).join('\n  ')}` : ''}`); kill(); process.off('exit', kill); await sleep(500);
  }
  return null;
}
