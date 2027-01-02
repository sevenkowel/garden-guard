// 监控历史自测（2027-01-02，TAI-129，约 4 秒，在 check.sh 里）：用假的钟喂 400 天、停一段、重启、文件坏了、新旧版本混着用；最后真的起一套走一遍
// node scripts/test-hist.mjs    加 --old 旧代码文件夹：真的拿旧版的游戏服务器配新后台、新服务器配旧后台各走一遍
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { spawnSync } from 'node:child_process';
import { startLab, need, code, PW, ROOT, SECRET_WORDS } from './admin-lab.mjs'; import { newDir } from './tidy.mjs';
const makeHist = need('../admin/hist.js'); const makeMeter = need('../meter.js'); const makeUse = need('../use-store.js');
const OLD = process.argv.includes('--old') ? path.resolve(process.argv[process.argv.indexOf('--old') + 1]) : '';
let bad = 0; const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) bad++; };
const MIN = 60e3; const DAY = 864e5; const T0 = Date.parse('2027-01-02T04:00:00Z'); const [CPU, TOP, N, P95, MAX, BAD, SOK, ASK, B] = [1, 2, 5, 7, 8, 9, 10, 12, 13];
const near = (n, ms = 30) => { const b = Array(12).fill(0); b[makeMeter.STEP.findIndex((x) => ms <= x)] = n; return b; };
const H = (more = {}) => ({ startedAt: 1, sync: { ok: 0, fail: 0 }, mem: { used: 0.5 }, disk: { used: 0.4 }, cpu: { load: 1, n: 2 }, meter: [], ...more });
const one = (t, n, ms) => ({ t, n, bad: 0, b: near(n, ms), max: n ? ms || 30 : 0, ai: [0, 0] });
const read = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); const total = (l) => l.reduce((a, r) => a + (r[N] || 0), 0);

{ // ---------- 1. 喂 400 天 ----------
  const dir = newDir('ggh-'); let t = T0 + 5000; const X = makeHist({ dir, clock: () => t, every: DAY }); let fed = 0; const days = 400; const m0 = Math.floor(T0 / MIN) * MIN; const hours = new Map(); const wide = (x) => Math.floor(x / 144e5) * 144e5;
  for (let i = 0; i < days * 1440; i++) { const m = m0 + (i - 1) * MIN; const n = i % 7; if (i) { fed += n; hours.set(wide(m), (hours.get(wide(m)) || 0) + n); } X.push(H({ cpu: { load: i % 3, n: 2 }, sync: { ok: i * 2, fail: 0 }, meter: i ? [one(m, n)] : [] })); t += MIN; }
  t += DAY; X.push(H({ sync: { ok: 0, fail: 0 } })); const a = read(dir, 'hist.json'); const o = read(dir, 'hist-old.json'); const size = ['hist.json', 'hist-old.json'].reduce((s, f) => s + fs.statSync(path.join(dir, f)).size, 0);
  ok(a.rows[0][0] === Math.floor((t - 30 * DAY) / 3e5) * 3e5 && a.rows.length <= 8641, `细的正好 30 天（${a.rows.length} 行）`); ok(o.rows[0][0] + 144e5 > t - 366 * DAY && o.rows[0][0] < t - 365 * DAY && o.rows.length <= 366 * 6, `粗的不超过 366 天（${o.rows.length} 行）`); ok(size < 2e6, `两个文件一共 ${(size / 1e6).toFixed(2)} MB，不到 2 MB`);
  const gone = [...hours].filter(([h]) => h < o.rows[0][0]).reduce((s, [, n]) => s + n, 0); ok(total(a.rows) + total(o.rows) === fed - gone, `访问次数一次不差（喂了 ${fed}，满一年删掉 ${gone}）`);
  const mid = o.rows[500]; ok(mid[ASK] === 240 && Math.abs(mid[CPU] - 0.5) < 0.01 && mid[TOP] === 1 && mid[B].reduce((x, y) => x + y) === mid[N] && mid[SOK] === 480, `合成 4 小时一格：平均、最高、次数、同步都对（${[mid[ASK], mid[CPU], mid[TOP], mid[N], mid[SOK]]}）`); ok(a.rows.slice(1, 50).every((r, i) => r[0] - a.rows[i][0] === 3e5), '5 分钟一行，不断');
}
{ // ---------- 2. 快慢：合并时从档位重算 ----------
  const dir = newDir('ggh-'); let t = T0 + 5000; const X = makeHist({ dir, clock: () => t }); X.push(H()); t += MIN; X.push(H({ meter: [one(T0, 99, 30)] })); t += MIN; X.push(H({ meter: [one(T0 + MIN, 1, 900)] })); t += 4 * MIN; X.push(H()); const r = X.read().rows[0];
  ok(r[6] === 50 && r[P95] === 50 && r[MAX] === 900 && r[N] === 100, '99 次快、1 次慢：95% 那条线还是快的，最慢的看得到');
}
{ // ---------- 3. 停 20 分钟 ----------
  const dir = newDir('ggh-'); let t = T0 + 5000; const X = makeHist({ dir, clock: () => t, every: 0 }); const go = (k, h, open) => { for (let i = 0; i < k; i++) { X.push(h && { ...h, meter: [one(Math.floor(t / MIN) * MIN - MIN, 3)] }, open); t += MIN; } };
  go(10, H()); const t1 = t; go(20, null, { down: { from: t1, since: t1 + 2 * MIN, text: '游戏服务器没有回应' }, 'due:fam:ab12': { since: t1, text: '某一家到期' }, 'cert:x.example': { since: t1, text: '证书' } }); go(11, H()); const r = X.read(); const empty = r.rows.slice(2, 6);
  ok(r.rows.length === 8 && r.rows[1][ASK] === 5 && empty.every((x) => x[ASK] === 0 && x[CPU] === null && x[TOP] === null), '停的那 4 格写着「问到 0 分钟」'); ok(empty.slice(0, 3).every((x) => x[N] === null), '没问到的访问是空的，不是 0 次');
  ok(r.ev.length === 1 && r.ev[0].k === 'down' && r.ev[0].from === t1 && r.ev[0].to === t1 + 20 * MIN && r.ev[0].was.cpu === 0.5, '记下几点停、几点好、当时多忙；家庭名字、网址那些提醒不记进来');
  // ---------- 4. 游戏重启 ----------
  let all = 0; X.push(H({ sync: { ok: 1000, fail: 2 } })); const base = X.read(0).rows; t += MIN; X.push(H({ startedAt: 2, sync: { ok: 7, fail: 0 } })); t += MIN; X.push(H({ startedAt: 2, sync: { ok: 9, fail: 0 } })); t += 3600e3; X.push(H({ startedAt: 2, sync: { ok: 5000, fail: 0 } })); t += 6 * MIN; X.push(H({ startedAt: 2, sync: { ok: 5000, fail: 0 } }));
  const rows = read(dir, 'hist.json').rows; all = rows.reduce((s, x) => s + (x[SOK] || 0), 0); ok(base.length > 0 && rows.every((x) => x.every((y) => !(y < 0))) && all === 1000 + 9, `重启、隔很久没问到：没有负数，也没有一下多出一大截（${all}）`);
}
{ // ---------- 5. 后台重启、坏文件、钟拨回来 ----------
  const dir = newDir('ggh-'); let t = T0 + 5000; const list = []; for (let i = 0; i < 20; i++) list.push(one(T0 + i * MIN, 2)); const mk = () => makeHist({ dir, clock: () => t }); let X = mk(); const feed = (k) => { for (let i = 0; i < k; i++) { const at = Math.floor(t / MIN) * MIN; X.push(H({ meter: list.filter((m) => m.t < at && m.t >= at - 15 * MIN) })); t += MIN; } };
  feed(7); X = mk(); feed(6); X = mk(); feed(8); const r = X.read().rows; ok(total(r) === 40 && r.every((x) => x[ASK] <= 5), `后台中途重启两次：接着写，一格不算两遍，访问也不丢（${total(r)}）`);
  for (const f of ['hist.json', 'hist-old.json', 'hist-log.json']) { const dir2 = newDir('ggh-'); fs.writeFileSync(path.join(dir2, f), '{"v":1,"rows":[[1,2'); fs.writeFileSync(path.join(dir2, 'hist.json.tmp'), '{"v"'); const w = console.warn; console.warn = () => {}; const Y = makeHist({ dir: dir2, clock: () => t }); console.warn = w; Y.push(H()); ok(fs.existsSync(path.join(dir2, `${f}.bad`)) && read(dir2, 'hist.json').rows.length === 1 && Y.warn().length === 1 && makeHist({ dir: dir2, clock: () => t + DAY }).warn().length === 0, `${f} 坏了：坏的留着，重新开始记，「要处理」里说一天`); }
  // 合到一半断电：粗的写了、细的还没拿掉
  const d3 = newDir('ggh-'); t = T0 + 5000; let Z = makeHist({ dir: d3, clock: () => t }); for (let i = 0; i < 12; i++) { Z.push(H({ meter: [one(Math.floor(t / MIN) * MIN - MIN, 1)] })); t += MIN; } const keep = fs.readFileSync(path.join(d3, 'hist.json')); t += 31 * DAY; Z.push(H()); const n1 = total(read(d3, 'hist-old.json').rows); fs.writeFileSync(path.join(d3, 'hist.json'), keep); Z = makeHist({ dir: d3, clock: () => t }); Z.push(H()); ok(n1 > 0 && total(read(d3, 'hist-old.json').rows) === n1, '合到一半断电：再开也不会合两遍');
  const far = t; t += 400 * DAY; Z.push(H()); t = far + 2 * MIN; Z.push(H()); t += MIN; Z.push(H()); t += 5 * MIN; ok(Z.read().rows.at(-1)?.[ASK] >= 1, '钟走快了又拨回来：接着记，不会卡住');
}
{ // ---------- 6. 慢的、备份、老服务器 ----------
  const dir = newDir('ggh-'); let t = T0 + 5000; const X = makeHist({ dir, clock: () => t }); const go = (ms) => { for (let i = 0; i < 5; i++) { X.push(H({ told: [{ ts: T0, kb: 900, ok: true }], meter: [one(Math.floor(t / MIN) * MIN - MIN, 5, ms)] })); t += MIN; } }; go(30); go(3000); go(30); go(30); const r = X.read();
  ok(r.ev.length === 1 && r.ev[0].k === 'slow' && r.ev[0].to > r.ev[0].from, `回得慢的那一段记下来了`); ok(r.back.length === 1 && r.back[0].kb === 900, '备份拉到了只记一次');
  const d2 = newDir('ggh-'); let e = ''; t = T0 + 5000; const Y = makeHist({ dir: d2, clock: () => t }); try { for (const h of [{ startedAt: 1, sync: { ok: 1, fail: 0 }, mem: { used: 0.3 }, disk: null }, {}, null, { meter: 'x', cpu: null, told: 5 }, { meter: [null, {}, { t: 'x' }] }]) { Y.push(h); t += MIN; } } catch (x) { e = x.stack; } t += MIN; const y = Y.read().rows[0]; ok(!e && y[N] === null && y[CPU] === null && y[3] === 0.3 && y[ASK] === 4, `老的游戏服务器不给新数字：不报错，那几样空着 ${e}`);
}
{ // ---------- 7. 每分钟的计数 ----------
  let t = T0; const M = makeMeter(() => t); for (let i = 0; i < 40; i++) { M.hit('/api/sync', 12, i === 3 ? 500 : 200); M.hit('/api/ask/teach', 30000, 200); M.hit('/sprites/a.webp', 9, 200); M.hit('/api/use', null, 0); t += MIN; if (i === 20) t += 2 * MIN; }
  const l = M.take(); ok(l.length === 15 && l.every((x, i) => !i || x.t - l[i - 1].t === MIN) && l.at(-1).t === t - MIN && M.take().length === 15, '留 15 分钟，一分钟不断，看了不会清掉'); const x = l.at(-1); ok(x.n === 3 && x.b[2] === 1 && x.b.reduce((a, b) => a + b) === 1 && x.max === 12 && x.ai.join() === '1,30000', '图片不算；等 AI 的单独算，不盖住平常的快慢'); ok(makeMeter.STEP.join() === makeHist.STEP.join(), '两边的 12 档一样');
}
{ // ---------- 8. 报错按天 ----------
  const dir = newDir('ggh-'); let t = T0; const U = makeUse(dir, () => t); const add = (id, v, n) => U.add({ id, v, pf: 'mini', days: {}, err: [{ m: '坏了', n, t }] }); await add('batch01', '3.2.0', 2); t += DAY; await add('batch02', '3.3.0', 3); let e = U.get().err['坏了|']; ok(JSON.stringify(e.d) === '{"2027-01-02":2,"2027-01-03":3}' && e.v['小程序 3.2.0'] === 2 && e.n === 5, '每条错：哪一天几次、哪个版本几次');
  t += 89 * DAY; await U.add({ id: 'batch03', days: {}, err: [{ m: '别的', n: 1, t }] }); e = U.get().err['坏了|']; ok(Object.keys(e.d).join() === '2027-01-03' && e.n === 5, '90 天以前的日子删掉，总次数不动'); U.get().err['旧|'] = { m: '旧', s: '', n: 1, first: t, last: t }; await U.add({ id: 'batch04', days: {}, err: [{ m: '旧', n: 1, t }] }); ok(U.get().err['旧|'].n === 2, '以前没有按天记的老数据接得上');
}
{ // ---------- 9. 拉备份的脚本：拿假的 rsync、ssh 走一遍 ----------
  const run = (state, reply, ssh = 0) => {
    const d = newDir('ggb-'); const bin = path.join(d, 'bin'); fs.mkdirSync(path.join(d, 'deploy'), { recursive: true }); fs.mkdirSync(bin); for (const f of ['pull-backup.sh', 'host.sh']) fs.copyFileSync(path.join(ROOT, 'deploy', f), path.join(d, 'deploy', f)); const sh = (n, s) => fs.writeFileSync(path.join(bin, n), `#!/bin/bash\n${s}\n`, { mode: 0o755 }); fs.writeFileSync(path.join(d, 'in.json'), state);
    sh('rsync', `for a in "$@"; do last="$a"; done; mkdir -p "$last"; [[ "$last" == */latest/ ]] && cp "${d}/in.json" "$last/state.json"; exit 0`); sh('ssh', `cat > "${d}/sent.json"; echo '${reply}'; exit ${ssh}`);
    const r = spawnSync('bash', [path.join(d, 'deploy/pull-backup.sh'), 'me@host.example'], { env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } }); let sent = null; try { sent = JSON.parse(fs.readFileSync(path.join(d, 'sent.json'), 'utf8')); } catch { /* 没发 */ } return { code: r.status, out: r.stdout.toString(), sent }; };
  const a = run('{"events":[{"id":"甲"}]}', '{"ok":true}'); const b = run('{"events":[', '{"ok":true}'); const c = run('{"events":[]}', '{"ok":false}'); const e = run('{"events":[]}', '', 255);
  ok(a.code === 0 && a.sent.kb > 0 && a.sent.ok !== false && /告诉后台了/.test(a.out), `拉完报一声（${JSON.stringify(a.sent)}）`); ok(b.code === 0 && b.sent.ok !== true, '存档读不开：照实说'); ok(c.code === 0 && e.code === 0 && /备份本身没问题/.test(c.out) && /备份本身没问题/.test(e.out), '服务器是老版本、连不上：不算拉失败');
}
// ---------- 10. 真的起起来；--old 时新旧混着各走一遍 ----------
const tell = (L, b) => new Promise((r) => { const q = http.request({ socketPath: L.sock, path: '/backup/told', method: 'POST' }, (m) => { let s = ''; m.on('data', (x) => { s += x; }); m.on('end', () => r({ st: m.statusCode, j: JSON.parse(s) })); }); q.end(JSON.stringify(b)); });
for (const [name, roots, newGame, newAdmin] of [['两边都新', {}, true, true], ...(OLD ? [['先发后台（游戏还是旧的）', { game: OLD }, false, true], ['先发游戏（后台还是旧的）', { admin: OLD }, true, false]] : [])]) {
  const L = await startLab(roots); try {
    const call = (p, body, cookie) => fetch(`${L.url}${p}`, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'X-Admin': '1' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body && JSON.stringify(body) }); const token = L.bind().split('#bind=')[1]; const s = await (await call('/api/bind/start', { token })).json(); const fin = await call('/api/bind/finish', { token, password: PW, code: code(s.secret) }); const ck = fin.headers.get('set-cookie').split(';')[0];
    for (let i = 0; i < 5; i++) await fetch(`${L.game}/api/sync?who=203.0.113.9`, { method: 'POST', headers: { 'X-Family-Key': 'lab-key', 'X-Forwarded-For': '203.0.113.9' }, body: JSON.stringify({ events: [], incr: 1 }) });
    const w = await (await call('/api/watch', null, ck)).json(); ok(w.ok && w.health?.sync.ok === 5 && w.open.every((o) => /家庭密钥|预算/.test(o.text)) && (await (await call('/api/overview', null, ck)).json()).ok && (await (await call('/api/stats', null, ck)).json()).ok, `${name}：监控、总览、统计都好好的，没有多出来的提醒（${w.open?.map((o) => o.text)}）`);
    if (newGame) { ok(w.health.cpu.n > 0 && Array.isArray(w.health.meter), `${name}：处理器、访问都报得出`); const a = await tell(L, { kb: 1234, ok: true }); const b = await tell(L, { kb: 'x' }); await tell(L, null); ok(a.j.ok && !b.j.ok && read(L.data, 'backup-told.json').length === 1, `${name}：备份报到收得下，乱写的不收`); } else ok((await tell(L, { kb: 1, ok: true })).j.ok === false, `${name}：备份报到它不认识，也不会坏`);
    if (newAdmin) {
      ok((await call('/api/hist')).status === 401, `${name}：没登录要不到历史`); let h; const good = () => h?.ok && fs.existsSync(path.join(L.adm, 'hist.json')) && (!newGame || h.back.length === 1); for (let i = 0; i < 40 && !good(); i++) { h = await (await call(`/api/hist?from=${Date.now() - DAY}&to=${Date.now() + 9e5}`, null, ck)).json(); await new Promise((r) => setTimeout(r, 100)); } ok(good() && h.cols.length === 16, `${name}：历史在记，要得到`);
      const all = fs.readdirSync(L.adm).filter((f) => f.startsWith('hist')).map((f) => fs.readFileSync(path.join(L.adm, f), 'utf8')).join(); ok(!/203\.0\.113|https?:|\/api|k1|小豆|小林|lab-key/.test(all) && !all.includes(SECRET_WORDS) && (fs.statSync(path.join(L.adm, 'hist.json')).mode & 0o77) === 0, `${name}：历史文件里没有网址、IP、孩子，只有后台自己能读`);
    } else ok((await call('/api/hist', null, ck)).status === 404, `${name}：旧后台没有历史这一页，别的照旧`);
    ok(!/出错|Error/.test(L.procs.game.out + L.procs.admin.out), `${name}：两边日志里没有报错 ${/出错|Error/.test(L.procs.game.out + L.procs.admin.out) ? (L.procs.game.out + L.procs.admin.out).slice(-400) : ''}`);
  } finally { await L.stop(); }
}
console.log(bad ? `✗ ${bad} 处没过` : '监控历史没问题'); process.exit(bad ? 1 : 0);
