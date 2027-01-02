// 服务器安全自测（2026-12-27）：起一个带家庭密钥的临时服务器（临时数据目录、随机端口），不碰真数据、不连外网
// 查：没密钥进不来、猜密钥会被锁但对的密钥照样放行、路径穿越、上传图片、超大请求、设备时间乱了、坏记录、写盘和备份、启动保护
// node scripts/test-server.mjs（约 2 秒）
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { quit, drop } from './tidy.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-server-'));
const PORT = 19000 + Math.floor(Math.random() * 1000);
const KEY = 'test-family-key-0001';
let fails = 0;
const say = console.log.bind(console);
const ok = (cond, msg) => { say(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function start(env = {}, port = PORT) {
  const p = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: DIR, FAMILY_KEY: KEY, REQUIRE_KEY: '', ARK_KEY: '', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  p.out = ''; p.stdout.on('data', (d) => { p.out += d; }); p.stderr.on('data', (d) => { p.out += d; });
  p.gone = new Promise((res) => p.on('exit', (code) => { p.code = code; res(code); }));
  return new Promise((res) => { p.stdout.on('data', () => { if (/已启动/.test(p.out)) res(p); }); p.on('exit', () => res(p)); setTimeout(() => res(p), 1500); });
}
// 用最原始的 http 发请求：地址原样发出去（fetch 会把 /../ 先化简掉，测不到路径穿越）
function call(method, url, { headers = {}, body, ip } = {}) {
  return new Promise((res) => {
    const data = body == null ? null : Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
    const r = http.request({ host: '127.0.0.1', port: PORT, method, path: url, headers: { ...(ip ? { 'X-Forwarded-For': ip } : {}), ...(data ? { 'Content-Length': data.length } : {}), ...headers } }, (m) => {
      const chunks = []; m.on('data', (c) => chunks.push(c));
      m.on('end', () => { const text = Buffer.concat(chunks).toString('utf8'); let json = null; try { json = JSON.parse(text); } catch { /* 不是 JSON */ } res({ status: m.statusCode, headers: m.headers, text, json }); });
      m.on('error', () => res({ status: 0, headers: {}, text: '', json: null }));
    });
    r.on('error', () => res({ status: 0, headers: {}, text: '', json: null }));
    r.end(data || undefined);
  });
}
const K = { 'X-Family-Key': KEY };
const sync = (body, extra = {}) => call('POST', '/api/sync', { headers: { ...K, 'Content-Type': 'application/json' }, body, ...extra });
const ev = (id, ts, more = {}) => ({ id, ts, day: '2026-12-27', type: 'task', key: 'read', kid: 'k1', ...more });
const base = { version: 1, profile: null, kids: {}, settings: null };
const disk = () => JSON.parse(fs.readFileSync(path.join(DIR, 'state.json'), 'utf8'));
const mtime = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };

let srv = await start();
try {
  // ---------- 1. 家庭密钥 ----------
  ok((await call('GET', '/')).status === 401, '不带密钥打开首页：401');
  ok((await call('POST', '/api/sync', { body: { ...base, events: [] } })).status === 401, '不带密钥同步：401');
  ok((await call('GET', '/js/store.js')).status === 401 && (await call('GET', '/api/csv')).status === 401, '不带密钥拿脚本、导出记录：401');
  ok((await sync({ ...base, events: [] })).status === 200, '正确密钥同步：200');
  const login = await call('POST', '/api/login', { headers: { 'Content-Type': 'application/json' }, body: { key: KEY } });
  const cookie = String(login.headers['set-cookie'] || '').split(';')[0];
  ok(login.status === 200 && /^gg_session=[a-f0-9]{64}$/.test(cookie), '输对密钥登录：发了通行证');
  ok(!cookie.includes(KEY), '通行证里没有密钥本身');
  const home = await call('GET', '/', { headers: { Cookie: cookie } });
  ok(home.status === 200 && home.text.includes('js/app.js'), '带通行证打开首页：200');
  ok((await call('GET', '/', { headers: { Cookie: `gg_session=${'0'.repeat(64)}` } })).status === 401, '假通行证：401');
  ok((await call('POST', '/api/login', { headers: { 'Content-Type': 'application/json' }, body: { key: 'nope' }, ip: '10.9.9.1' })).status === 401, '输错密钥登录：401');
  // 登录请求最多 1KB：密钥是对的，但后面塞了 2KB 垃圾 → 不收
  const fat = await call('POST', '/api/login', { headers: { 'Content-Type': 'application/json' }, body: { key: KEY, pad: 'x'.repeat(2048) }, ip: '10.9.9.2' });
  ok(fat.status !== 200 && !fat.headers['set-cookie'], `登录请求超过 1KB 不收（${fat.status}）`);

  // ---------- 2. 猜密钥：10 个不同的错密钥后锁住；锁着的时候对的密钥照样进 ----------
  const ip = '10.1.2.3'; const codes = [];
  for (let i = 0; i < 10; i++) codes.push((await call('GET', '/api/csv', { headers: { 'X-Family-Key': `wrong-${i}` }, ip })).status);
  ok(codes.every((c) => c === 401), `10 个错密钥：都是 401（${[...new Set(codes)].join()}）`);
  ok((await call('GET', '/api/csv', { headers: { 'X-Family-Key': 'wrong-again' }, ip })).status === 429, '第 11 个错密钥：被锁（429）');
  ok((await call('POST', '/api/login', { headers: { 'Content-Type': 'application/json' }, body: { key: 'wrong-login' }, ip })).status === 429, '锁着的时候输错密钥登录：429');
  ok((await call('GET', '/api/csv', { headers: K, ip })).status === 200, '锁着的时候带正确密钥：照样 200');
  ok((await call('POST', '/api/login', { headers: { 'Content-Type': 'application/json' }, body: { key: KEY }, ip })).status === 200, '锁着的时候输对密钥登录：200');
  ok((await call('GET', '/', { headers: { Cookie: cookie }, ip })).status === 200, '锁着的时候带通行证：200');
  // 同一个错密钥重复发只算一次；别的地址不受影响
  { const got = []; for (let i = 0; i < 11; i++) got.push((await call('GET', '/api/csv', { headers: { 'X-Family-Key': `lie-${i}` }, ip: `198.51.100.${i}, 203.0.113.7` })).status); // 前面的是对方自己写的，每次换一个
    ok(got.at(-1) === 429 && (await call('GET', '/api/csv', { headers: { 'X-Family-Key': 'lie-x' }, ip: '198.51.100.1' })).status === 401, '在来源地址前面乱写：照样锁得住，也连累不到被冒用的那个地址'); }
  for (let i = 0; i < 12; i++) await call('GET', '/api/csv', { headers: { 'X-Family-Key': 'same-wrong' }, ip: '10.1.2.4' });
  ok((await call('GET', '/api/csv', { headers: { 'X-Family-Key': 'same-wrong' }, ip: '10.1.2.4' })).status === 401, '同一个错密钥发 12 次：不锁');

  // ---------- 3. 路径穿越 ----------
  const leak = (r) => r.status === 200 || /FAMILY_KEY|root:|"events"/.test(r.text);
  for (const u of ['/..%2f..%2fetc/passwd', '/%2e%2e/server.js', '/../server.js', '/..%2fserver.js', '/js/..%2f..%2fserver.js', '/%2e%2e%2f%2e%2e%2fdata/state.json', '/img/..%2fstate.json', '/img/../state.json']) {
    const r = await call('GET', u, { headers: K }); ok(!leak(r), `路径穿越 ${u}：拿不到（${r.status}）`);
  }
  const nul = await call('GET', '/index.html%00.png', { headers: K });
  ok(nul.status === 400 || nul.status === 404, `地址里带 NUL：不给（${nul.status}）`);
  ok((await call('GET', '/%E0%A4%A', { headers: K })).status === 400, '地址解不开：400');

  // ---------- 4. 上传图片 ----------
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), crypto.randomBytes(64)]);
  const up = await call('POST', '/api/image', { headers: K, body: png });
  ok(up.status === 200 && /^[a-f0-9]{20}\.png$/.test(up.json?.id || ''), '传一张 PNG：收下，名字是内容指纹');
  ok((await call('GET', `/img/${up.json?.id}`, { headers: K })).status === 200, '带密钥能取回这张图');
  ok((await call('GET', `/img/${up.json?.id}`)).status === 401, '不带密钥取图：401');
  const big = await call('POST', '/api/image', { headers: K, body: Buffer.concat([png.subarray(0, 8), Buffer.alloc(2 * 1024 * 1024 + 10)]) });
  ok(big.status === 413, `图片超过 2MB：413（${big.status}）`);
  ok((await call('POST', '/api/image', { headers: K, body: '<script>alert(1)</script>' })).status === 400, '不是图片：400');
  ok((await call('POST', '/api/image', { headers: K, body: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') })).status === 400, 'SVG（能带脚本）：400');
  for (const n of ['abc.png', `${'a'.repeat(20)}.svg`, `${'a'.repeat(20)}.png.html`, `${'A'.repeat(20)}.png`]) ok((await call('GET', `/img/${n}`, { headers: K })).status === 404, `图片名不合规矩 ${n}：404`);

  // ---------- 5. 超大请求 ----------
  const huge = await sync(`{"events":[],"x":"${'x'.repeat(6 * 1024 * 1024)}"}`);
  ok(huge.status === 413, `同步请求 6MB：413（${huge.status}）`);
  ok((await sync('{坏的')).status === 400, '同步请求不是 JSON：400');

  // ---------- 6. 设备时间错了（H2）：设置 / 档案的时间最多比服务器快 5 分钟，记录最多快 1 天 ----------
  const now = Date.now(); const far = now + 5 * 365 * 864e5; const MIN5 = 5 * 60_000 + 5000; const DAY1 = 864e5 + 5000;
  const r6 = await sync({ ...base, profile: { nickname: '测试', updatedAt: far, createdAt: 1 }, kids: { k2: { nickname: '弟弟', updatedAt: far } },
    settings: { rate: 7, pinHash: 'abc', updatedAt: far, _at: { rate: far, pinHash: now - 1000 } }, events: [ev('future', far, { day: '2031-12-26' }), ev('normal', now - 1000)] });
  const s6 = r6.json || {};
  ok(s6.settings?.updatedAt <= now + MIN5 && s6.settings?._at?.rate <= now + MIN5, '设置的时间在 5 年后：压回到现在 + 5 分钟以内');
  ok(s6.settings?._at?.pinHash === now - 1000 && s6.settings?.rate === 7, '正常的时间不动，设置内容照收');
  ok(s6.profile?.updatedAt <= now + MIN5 && s6.kids?.k2?.updatedAt <= now + MIN5, '档案、孩子档案的时间同样压回');
  const fut = (s6.events || []).find((e) => e.id === 'future');
  ok(!!fut && fut.ts <= now + DAY1 && fut.ts > now, '记录的时间在 5 年后：压回到现在 + 1 天以内，记录没丢');
  ok(fut?.day === '2031-12-26', '压回时间时「哪一天」不动');
  // 别的设备晚一点改同一个设置：能改回来（以前那台时间错的设备永远赢）
  await sleep(5);
  const later = Date.now() + 6 * 60_000;
  const r6b = await sync({ ...base, settings: { rate: 9, updatedAt: later, _at: { rate: later } }, events: [] });
  ok(r6b.json?.settings?.rate !== undefined && disk().settings._at.rate <= Date.now() + MIN5, '服务器存下的设置时间也没有超');

  // ---------- 7. 坏形状的记录不收 ----------
  const kb9 = 'x'.repeat(9 * 1024);
  const badOnes = [null, 'str', 42, [1], { ...ev('', 1) }, { ...ev('no-id', 1), id: 5 }, ev('i'.repeat(65), 1), ev('bad-ts', 'yesterday'), ev('nan-ts', null), { ...ev('no-type', 1), type: undefined },
    ev('long-type', 1, { type: 't'.repeat(33) }), ev('fat', 1, { note: kb9 }), ev('bad-day', 1, { day: '12/27' })];
  const paper = ev('paper-1', now - 500, { type: 'paper', items: Array.from({ length: 25 }, (_, i) => ({ no: String(i), raw: '题'.repeat(120), sim: Array.from({ length: 6 }, () => ({ q: '问'.repeat(90), why: '因'.repeat(80) })) })) });
  const r7 = await sync({ ...base, incr: 1, since: 0, epoch: '', events: [...badOnes, ev('good', now - 400), ev('i'.repeat(64), now - 300), paper] });
  const ids7 = new Set(disk().events.map((e) => e.id));
  const leaked = ['', 'no-id', 'i'.repeat(65), 'bad-ts', 'nan-ts', 'no-type', 'long-type', 'fat', 'bad-day'].filter((id) => ids7.has(id));
  ok(r7.status === 200 && !leaked.length, `坏记录一条都没收${leaked.length ? `（收了：${leaked.map((x) => x.slice(0, 12)).join()}）` : ''}`);
  ok(ids7.has('good') && ids7.has('i'.repeat(64)), '同一批里的好记录照收（编号正好 64 个字的也收）');
  ok(ids7.has('paper-1'), `试卷错题那种大记录（${Math.round(JSON.stringify(paper).length / 1024)}KB）照收`);
  ok(r7.json?.dropped === badOnes.length, `回话里说了丢掉几条（dropped=${r7.json?.dropped}，应该是 ${badOnes.length}）`);
  ok(!r7.json?.sqs?.some(([id]) => id === 'fat'), '丢掉的记录没有编号回去');
  const r7b = await sync({ ...base, events: 'oops' });
  ok(r7b.status === 200 && Array.isArray(r7b.json?.events), '记录那一栏不是列表：当成没有，不出错');
  const r7c = await sync('null');
  ok(r7c.status === 200 || r7c.status === 400, `整个请求是 null：不出错（${r7c.status}）`);

  // ---------- 8. 写盘、备份、CSV（H3） ----------
  const bk = path.join(DIR, 'backups', fs.readdirSync(path.join(DIR, 'backups')).filter((f) => f.endsWith('.json'))[0] || 'none');
  ok(mtime(bk) > 0 && !fs.readFileSync(bk, 'utf8').includes('\n  '), '当天备份写了，而且没有缩进');
  const b0 = mtime(bk); const s0 = mtime(path.join(DIR, 'state.json'));
  await sleep(20);
  const r8 = await sync({ ...base, incr: 1, since: 0, epoch: '', events: [ev('h3-a', now - 100)] });
  ok(r8.status === 200 && disk().events.some((e) => e.id === 'h3-a'), '回了成功的那一刻，记录已经在硬盘上');
  ok(mtime(path.join(DIR, 'state.json')) > s0, '有变化：数据文件写了');
  ok(mtime(bk) === b0, '10 分钟内又有变化：备份文件不重写');
  const s1 = mtime(path.join(DIR, 'state.json'));
  await sleep(20); await sync({ ...base, incr: 1, since: 0, epoch: '', events: [ev('h3-a', now - 100)] });
  ok(mtime(path.join(DIR, 'state.json')) === s1, '没变化：数据文件不写');
  ok(!fs.existsSync(path.join(DIR, '记录.csv')), '云上模式（设了家庭密钥）不往硬盘写 CSV');
  const csv = await call('GET', '/api/csv', { headers: K });
  ok(csv.status === 200 && csv.text.includes('日期') && csv.text.split('\r\n').length === disk().events.length + 1, '导出 CSV 是现算的，条数对');
  // 20 个同步同时来：都成功、一条不丢、号不重
  const many = await Promise.all(Array.from({ length: 20 }, (_, i) => sync({ ...base, incr: 1, since: 0, epoch: '', events: [ev(`par-${i}`, now - 50 + i)] })));
  const d8 = disk(); const sqs = d8.events.map((e) => e.sq);
  ok(many.every((r) => r.status === 200) && Array.from({ length: 20 }, (_, i) => `par-${i}`).every((id) => d8.events.some((e) => e.id === id)), '20 个同步同时来：都成功，20 条都在硬盘上');
  ok(new Set(sqs).size === sqs.length && Math.max(...sqs) === d8.seq, '编号不重复，seq 是最大的号');

  // ---------- 9. 缓存检查页不能被拿来刷日志；网页带内容安全策略（先只报告） ----------
  const fx = []; for (let i = 0; i < 7; i++) fx.push((await call('POST', '/api/fix', { body: { n: i }, ip: '10.5.5.5' })).status);
  ok(fx.slice(0, 5).every((c) => c === 200) && fx[5] === 429 && fx[6] === 429, `缓存检查页上报：同一个地址一分钟 5 次，多了 429（${fx.join()}）`);
  ok((await call('POST', '/api/fix', { body: {}, ip: '10.5.5.6' })).status === 200, '别的地址不受影响');
  const hash = (html) => [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
  const cspOf = (r) => String(r.headers['content-security-policy-report-only'] || '');
  ok(/default-src 'self'/.test(cspOf(home)) && /script-src 'self' 'wasm-unsafe-eval'(;|$)/.test(cspOf(home)) && /frame-ancestors 'none'/.test(cspOf(home)), '首页带内容安全策略（只报告）');
  ok(!/<script(?![^>]*\ssrc=)/.test(home.text), '首页没有写在页面里的脚本（策略才对得上）');
  const lg = await call('GET', '/', { headers: { Accept: 'text/html' } }); const fp = await call('GET', '/api/fix');
  ok(lg.status === 401 && hash(lg.text).length === 1 && hash(lg.text).every((h) => cspOf(lg).includes(h)), '输密钥的页面：策略里放行了它自己那段脚本（按内容指纹）');
  ok(fp.status === 200 && hash(fp.text).length === 1 && hash(fp.text).every((h) => cspOf(fp).includes(h)), '缓存检查页：同上');
  ok(!cspOf(await call('GET', '/js/app.js', { headers: K })), '脚本、图片这些不带策略（只有网页带）');

  // ---------- 10. 关掉再开：数据还在；数据文件读不了时不乱动它 ----------
  const isRoot = process.getuid?.() === 0;
  if (!isRoot) {
    // 硬盘写不进去（这里把数据文件夹改成只读来装）：不能回成功；能写了以后，客户端再传一次就落盘
    fs.chmodSync(DIR, 0o500);
    const w1 = await sync({ ...base, incr: 1, since: 0, epoch: '', events: [ev('disk-full', now - 10)] });
    fs.chmodSync(DIR, 0o700);
    ok(w1.status === 500 && !disk().events.some((e) => e.id === 'disk-full'), `写盘失败：不回成功（${w1.status}）`);
    const w2 = await sync({ ...base, incr: 1, since: 0, epoch: '', events: [ev('disk-full', now - 10)] });
    ok(w2.status === 200 && disk().events.some((e) => e.id === 'disk-full') && w2.json.sqs.some(([id]) => id === 'disk-full'), '能写了以后再传一次：成功，记录在硬盘上');
  }
  const before = disk().events.length;
  srv.kill('SIGTERM'); await srv.gone;
  ok(disk().events.length === before, `关掉服务：硬盘上还是 ${before} 条`);
  if (!isRoot) {
    fs.chmodSync(path.join(DIR, 'state.json'), 0o000);
    srv = await start();
    const r10 = await sync({ ...base, events: [ev('while-locked', now)] });
    fs.chmodSync(path.join(DIR, 'state.json'), 0o600);
    ok(r10.status === 500, `数据文件没权限读：同步报错（${r10.status}），不当成空数据`);
    ok(!fs.readdirSync(DIR).some((f) => f.includes('.corrupt-')) && disk().events.length === before, '好文件没被改名、内容没变');
    srv.kill('SIGTERM'); await srv.gone;
  }
  srv = await start();
  const r10b = await sync({ ...base, events: [] });
  ok(r10b.json?.events?.length === before, `重新打开：${r10b.json?.events?.length} 条都在`);

  // ---------- 11. 要求必须有密钥（REQUIRE_KEY=1）却没设：不启动 ----------
  const p = await start({ REQUIRE_KEY: '1', FAMILY_KEY: '' }, PORT + 1);
  const code = await Promise.race([p.gone, sleep(1200).then(() => 'still-running')]);
  ok(code !== 'still-running' && code !== 0, `REQUIRE_KEY=1 又没有家庭密钥：拒绝启动（${code}）`);
  if (code === 'still-running') p.kill('SIGKILL');

  // ---------- 12. 试卷识别（不连真的识别服务，不花钱）：今天的次数记在小文件里，重启不清零；照片按总大小封顶 ----------
  process.env.ARK_KEY = 'ark-test-0'; process.env.ARK_BASE = 'http://127.0.0.1:1'; process.env.PAPER_SLOW_MS = '5';
  console.log = () => {}; console.warn = () => {};
  // ---------- 忘了家长密码：拿家庭密钥去问这个接口 ----------
  { const st = async (k) => (await call('GET', '/api/paper/state', { headers: k ? { 'x-family-key': k } : {}, ip: '9.9.9.9' })); const good = await st(KEY);
    ok(good.status === 200 && good.json.locked === true, '家庭密钥对：放行，并说清这个家设了密钥'); ok((await st('not-the-key')).status === 401, '家庭密钥不对：重设不了家长密码'); }
  const paperAi = createRequire(import.meta.url)(path.join(ROOT, 'paper-ai.js'));
  const dayFile = path.join(DIR, 'paper-day.json'); const tday = new Date().toDateString();
  const left = async (api) => (await api.handle('GET', 'state', {}))[1].left;
  fs.writeFileSync(dayFile, JSON.stringify({ d: tday, n: 20 }));
  let api = paperAi({ dataDir: DIR, root: DIR, dayFile });
  ok(await left(api) === 0, '试卷识别：今天用完 20 次后重启，还是 0 次');
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2]);
  const [, im0] = await api.handle('POST', 'img', { raw: async () => jpg });
  ok((await api.handle('POST', 'read', { json: async () => ({ imgs: [im0.id] }) }))[0] === 429, '用完了再识别：429');
  fs.writeFileSync(dayFile, JSON.stringify({ d: 'Mon Jan 01 2024', n: 20 }));
  api = paperAi({ dataDir: DIR, root: DIR, dayFile });
  ok(await left(api) === 20, '文件里记的是以前的日子：今天从 20 次重新算');
  const [, im1] = await api.handle('POST', 'img', { raw: async () => jpg });
  const [st] = await api.handle('POST', 'read', { json: async () => ({ imgs: [im1.id] }) });
  const onDisk = () => { try { return JSON.parse(fs.readFileSync(dayFile, 'utf8')); } catch { return {}; } };
  ok(st === 200 && onDisk().d === tday && onDisk().n === 1, '开始识别：次数马上记到硬盘上');
  for (let i = 0; i < 100 && onDisk().n !== 0; i++) await sleep(10);
  ok(onDisk().n === 0 && await left(api) === 20, '没认成（识别服务连不上）：次数退回去，硬盘上也退');
  ok(await left(paperAi({ dataDir: DIR, root: DIR })) === 20 && fs.readdirSync(DIR).filter((f) => f.startsWith('paper-day')).length === 1, '不给文件名就只记在内存里，不多写文件');
  const mb4 = Buffer.alloc(4 * 1024 * 1024); mb4[0] = 0xff; mb4[1] = 0xd8; const got = [];
  for (let i = 0; i < 18; i++) got.push((await api.handle('POST', 'img', { raw: async () => mb4 }))[0]);
  ok(got.slice(0, 15).every((c) => c === 200) && got[16] === 429 && got[17] === 429, `照片加起来超过 64MB 就不收了（第 ${got.indexOf(429) + 1} 张开始 429）`);
  console.log = say;
} finally {
  await quit(srv, { sig: 'SIGKILL' });
  try { fs.chmodSync(DIR, 0o700); fs.chmodSync(path.join(DIR, 'state.json'), 0o600); } catch { /* 没有这个文件 */ }
  await drop(DIR);
}
say(fails ? `\n${fails} 项没通过` : '\n全部通过');
process.exit(fails ? 1 : 0);
