// 自测开浏览器（12-28）：GitHub 的机器有时开得慢，以前只等 10 秒就算没过，检查根本没跑。现在一次等 20 秒，没起来就关掉、换个端口再开，最多 3 次
//   只管「浏览器开没开」，页面检查出来的问题照样报。check-ui.mjs（界面、加载）和 test-sw.mjs（离线）共用
import { spawn } from 'node:child_process'; import net from 'node:net'; import path from 'node:path'; import { own } from './tidy.mjs';

// 少写硬盘的启动参数（12-31，TAI-88），自己开浏览器的脚本也用：spawn(chrome, ['--headless', …, ...lean(), 'about:blank'])
//   新资料夹第一次开，浏览器会在后台下几十 MB 的模型和组件，跟页面没关系，关掉
//   图片缓存放内存里（无痕模式），反正资料夹用完就删。别换成 --disk-cache-size=很小：它会边写边删，雾海开 8 秒照样写 41 MB，放内存是 5 MB
//   keepCache：缓存照旧。查加载、查离线、量帧率、量内存的要写，不然结果会变。--disable-features 只有最后一个算数，还要关别的写在 off 里
const OFF = ['OptimizationGuideModelDownloading', 'OptimizationHints', 'OptimizationTargetPrediction'];
export const lean = ({ keepCache = false, off = [] } = {}) => ['--no-first-run', '--disable-component-update', '--disable-background-networking', `--disable-features=${[...OFF, ...off].join(',')}`, ...(keepCache ? [] : ['--incognito'])];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const freePort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
/** 等一个网址能打开；gone() 说「已经退出了」就不等了 */
export async function up(url, ms = 20000, gone = () => false) {
  for (const t = Date.now(); Date.now() - t < ms && !gone();) { try { await fetch(url, { signal: AbortSignal.timeout(3000) }); return true; } catch { await sleep(100); } }
  return false;
}
/** keepCache 默认照旧（查加载、离线的都走这里），只截图的写 false。
 *  开好了给 { br, cport }，三次都没开起来给 null（每次为什么没起来都打印出来） */
export async function openChrome(chrome, dir, { args = [], tries = 3, ms = 20000, keepCache = true, off = [] } = {}) {
  for (let i = 1; i <= tries; i++) {
    const cport = await freePort(); let err = ''; let end = '';
    const br = own(spawn(chrome, ['--headless', `--remote-debugging-port=${cport}`, `--user-data-dir=${path.join(dir, `prof${i}`)}`, '--mute-audio', ...lean({ keepCache, off }), ...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] }), dir); /* 进程不管怎么结束，浏览器关掉、dir 整个删掉（tidy.mjs） */
    br.stderr.on('data', (d) => { err = (err + d).slice(-600); }); br.on('error', (e) => { end = e.message; }); br.on('exit', (c, s) => { end ||= `自己退出了（${s || c}）`; });
   
    if (await up(`http://127.0.0.1:${cport}/json/version`, ms, () => end)) { if (i > 1) console.log(`· 浏览器第 ${i} 次才开起来`); return { br, cport }; }
    console.log(`· 浏览器第 ${i} 次没开起来：${end || `等了 ${ms / 1000} 秒`}${err ? `\n  ${err.trim().split('\n').slice(-3).join('\n  ')}` : ''}`); br.kill('SIGKILL'); await sleep(500);
  }
  return null;
}
