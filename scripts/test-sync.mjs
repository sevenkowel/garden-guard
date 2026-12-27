// 增量同步自测（2026-12-12 夜）：起一个临时服务器（临时数据目录、随机端口），模拟老客户端、新客户端、从备份恢复
// node scripts/test-sync.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-sync-'));
const PORT = 18000 + Math.floor(Math.random() * 1000);
let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) fails++; };
const ev = (id, ts) => ({ id, ts, day: '2026-12-12', type: 'task', key: 'read', kid: 'k1' });
const base = { version: 1, profile: { nickname: '测试', updatedAt: 1 }, kids: {}, settings: null };

function start() {
  const p = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT), DATA_DIR: DIR, FAMILY_KEY: '' }, stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((res) => { p.stdout.on('data', (d) => { if (/localhost|http|启动|listening/i.test(String(d))) res(p); }); setTimeout(() => res(p), 1500); });
}
async function post(body) {
  const r = await fetch(`http://localhost:${PORT}/api/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}

let srv = await start();
try {
  // 1. 老客户端整份传：整份回来，每条都编了号
  const r1 = await post({ ...base, events: [ev('a', 1), ev('b', 2), ev('c', 3)] });
  ok(!r1.incr && r1.events.length === 3 && r1.events.every((e) => e.sq > 0), '老客户端：整份回来，记录都编了号');
  const disk = JSON.parse(fs.readFileSync(path.join(DIR, 'state.json'), 'utf8'));
  ok(disk.seq === 3 && !!disk.epoch, `服务器记下 seq=${disk.seq}、epoch`);

  // 2. 新客户端 A 第一次（没有 cursor）：整份传（含新记录 d），回来的不含它传的，sqs 给出编号
  const r2 = await post({ ...base, events: [ev('a', 1), ev('b', 2), ev('c', 3), ev('d', 4)], incr: 1, since: 0, epoch: '' });
  ok(r2.incr === 1 && r2.cursor === 4 && r2.total === 4, `新客户端 A：cursor=${r2.cursor}、total=${r2.total}`);
  ok(r2.events.length === 0, `A 自己传的不再回来（回了 ${r2.events.length} 条）`);
  ok(r2.sqs.length === 4 && r2.sqs.find(([id]) => id === 'd')[1] === 4, '新记录 d 编成 4 号，sqs 回给 A');
  const { epoch } = r2;

  // 3. 新客户端 B（只有 a、b，cursor=2）：只拿到 2 号以后的 c、d
  const r3 = await post({ ...base, events: [], incr: 1, since: 2, epoch });
  ok(r3.events.map((e) => e.id).join() === 'c,d', `B 增量：拿到 ${r3.events.map((e) => e.id).join()}`);

  // 4. A 增量传一条新的 e：回来 0 条，cursor=5
  const r4 = await post({ ...base, events: [ev('e', 5)], incr: 1, since: 4, epoch });
  ok(r4.events.length === 0 && r4.cursor === 5 && r4.total === 5, `A 增量上传 e：cursor=${r4.cursor}`);

  // 5. 客户端带了别的批次 / 超出的号：从头给
  const r5 = await post({ ...base, events: [], incr: 1, since: 3, epoch: 'old' });
  ok(r5.events.length === 5, `批次不对：从头给 ${r5.events.length} 条`);
  const r6 = await post({ ...base, events: [], incr: 1, since: 99, epoch });
  ok(r6.events.length === 5, `号超出：从头给 ${r6.events.length} 条`);

  // 6. 客户端带来的 sq 不算数：服务器按自己的号重编
  const r7 = await post({ ...base, events: [{ ...ev('f', 6), sq: 1 }], incr: 1, since: 5, epoch });
  ok(r7.sqs[0][1] === 6, `客户端带旧号 1 的 f：服务器编成 ${r7.sqs[0][1]}`);

  // 7. 没变化的同步不写盘
  const t0 = fs.statSync(path.join(DIR, 'state.json')).mtimeMs;
  await new Promise((r) => setTimeout(r, 30));
  await post({ ...base, events: [], incr: 1, since: 6, epoch });
  ok(fs.statSync(path.join(DIR, 'state.json')).mtimeMs === t0, '没变化不写盘');

  // 8. 数据文件坏了、从备份恢复：换批次，客户端拿旧批次来就从头给
  srv.kill(); await new Promise((r) => setTimeout(r, 300));
  fs.writeFileSync(path.join(DIR, 'state.json'), '{坏了');
  srv = await start();
  const r8 = await post({ ...base, events: [], incr: 1, since: 6, epoch });
  ok(r8.epoch !== epoch && r8.events.length > 0, `从备份恢复：批次换了（${r8.epoch}），从头给 ${r8.events.length} 条`);
} finally {
  srv.kill();
  fs.rmSync(DIR, { recursive: true, force: true });
}
console.log(fails ? `\n${fails} 项没通过` : '\n全部通过');
process.exit(fails ? 1 : 0);
