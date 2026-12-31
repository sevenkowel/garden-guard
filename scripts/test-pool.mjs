// 开进程小工具（pool.mjs）的自测，约 6 秒：本机最多 2 个、JOBS、套着跑不会等死、拿锁的被强关后马上让出、内存不够先等、GitHub 上照旧
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { each, self } from './pool.mjs';
const [kind, arg] = process.argv.slice(2); const w = (m) => new Promise((r) => setTimeout(r, m)); const say = (k) => console.log(`@${k} ${Date.now()}`);
if (kind === 'leaf') { say('开'); await w(+arg || 700); say('完'); process.exit(arg === '1' ? 1 : 0); }
if (kind === 'top' || kind === 'nest') { const r = await each(arg.split(','), async (n) => { const [c, o] = await self(n[0] === 'n' ? ['nest', '700,701'] : ['leaf', n]); process.stdout.write(o); return c; }, { ci: 9 }); if (kind === 'top') console.log(`退出码 ${r}`); process.exit(0); }
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
let port = 40000 + (process.pid % 9000) * 2; const open = (args, env = {}, p = ++port) => { const c = spawn(process.execPath, [fileURLToPath(import.meta.url), ...args], { env: { ...process.env, CI: '', GARDEN_TEST_LOCK: '', JOBS: '', MINFREE: '1', TEST_LOCK_PORT: String(p), ...env } }); c.o = ''; c.stdout.on('data', (d) => { c.o += d; }); c.stderr.on('data', (d) => { c.o += d; }); c.end = new Promise((r) => { c.on('close', (n) => r(n)); }); return c; };
const run = async (...a) => { const c = open(...a); await c.end; return c.o; };
const most = (o) => { let n = 0; let m = 0; for (const [, k] of [...o.matchAll(/@(.) (\d+)/g)].map((x) => [+x[2], x[1]]).sort((a, b) => a[0] - b[0] || (a[1] === '完' ? -1 : 1))) { n += k === '开' ? 1 : -1; m = Math.max(m, n); } return m; };
const until = async (f, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms; await w(50)) if (f()) return true; return false; };
await Promise.all([
  (async () => { const o = await run(['top', '3100,3101,1']); ok(most(o) === 2 && /退出码 0,0,1/.test(o), `本机同时 2 个，没过的认得出来：${most(o)} 个，${o.match(/退出码.*/)}`); })(),
  (async () => { const o = await run(['top', '1800,1801'], { JOBS: '1' }); ok(most(o) === 1, `JOBS=1：${most(o)} 个`); })(),
  (async () => { const o = await run(['top', 'n,n']); ok(most(o) === 2 && (o.match(/@完/g) || []).length === 4, `套着跑：没有等死，加起来还是 ${most(o)} 个`); })(),
  (async () => { const o = await run(['top', '900,901,902,903'], { CI: 'true' }); ok(most(o) === 4, `GitHub 上照脚本自己的数：${most(o)} 个`); })(),
  (async () => { const c = open(['top', '700'], { MINFREE: '101' }); const y = await until(() => c.o.includes('在等内存')); ok(y && !c.o.includes('@开'), '内存不够：先等，说了在等什么'); c.kill(); await c.end; })(),
  (async () => { const p = ++port; const a = open(['top', '2500'], {}, p); await w(900); const b = open(['top', '700'], {}, p); const y = await until(() => b.o.includes('已经有一组自测在跑')); const early = b.o.includes('@开'); a.kill('SIGKILL'); const t = Date.now(); await b.end; ok(y && !early && b.o.includes('退出码 0'), `两组不会一起跑；拿锁的被强行关掉，${((Date.now() - t) / 1000).toFixed(1)} 秒后另一组就跑完了`); })(),
]);
console.log(bad ? `✗ ${bad} 处不对` : '✓ 开进程小工具没问题'); process.exit(bad ? 1 : 0);
