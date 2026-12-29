// 管理后台自测（2026-12-29，约 3 秒，在 check.sh 里）：登录、锁、绑定、没登录什么都拿不到、数字算得对、孩子写的字不外传、Wiki 要登录
// node scripts/test-admin.mjs    看画面用 node scripts/admin-shots.mjs
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { startLab, need, code, PW, SECRET_WORDS, ROOT } from './admin-lab.mjs';
const makeAuth = need('../admin/auth.js'); const D = need('../admin-data.js');
let bad = 0; const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) bad++; };

// ---------- 1. 验证码算法：标准里给的例子（RFC 6238，取后 6 位） ----------
const std = makeAuth.base32(Buffer.from('12345678901234567890'));
ok(makeAuth.totp(std, 1) === '287082' && makeAuth.totp(std, Math.floor(1111111109 / 30)) === '081804' && makeAuth.totp(std, Math.floor(20000000000 / 30)) === '353130', '验证码和标准例子一样（各家验证码 App 都通用）');

// ---------- 2. 数字 ----------
{
  const ev = (id, type, more = {}) => ({ id, type, ts: 1, day: '2026-12-29', kid: 'k1', ...more });
  const f = D.family({ kids: { k1: { nickname: '甲' } }, events: [ev('a', 'play', { mode: 'dig', sec: 600 }), ev('b', 'play', { mode: '没见过的', sec: 60 }), ev('c', 'task'), ev('d', 'task'), ev('u', 'undo', { ref: 'c' }), ev('e', 'task'), ev('u2', 'undo', { ref: 'e' }), ev('u3', 'undo', { ref: 'u2' }), ev('g', 'task'), ev('r', 'reject', { ref: 'g' }),
    ev('l', 'lesson', { label: '课堂·数学：加法', correct: 9, total: 5 }), ev('l2', 'lesson', { subj: 'eng', correct: 2, total: 4 }), ev('l3', 'lesson', { correct: 0, total: 0 }), ev('o', 'play', { day: '2026-10-01', mode: 'dig', sec: 999 }), null] }, '2026-12-29');
  const d = f.kids[0].days.at(-1);
  ok(d.play.dig === 600 && d.play.other === 60 && f.kids[0].days.length === 30, '时长按游戏分开加，太早的不算');
  ok(d.tasks === 2, `撤销的、家长说不算的任务不数；撤销又恢复的照数（${d.tasks}）`);
  ok(d.lessons === 2 && d.subj.数学.right === 5 && d.subj.英语.right === 2, '课堂按科目算，答对不会比题还多');
  ok(D.lastDays('2027-01-01', 3).join() === '2026-12-30,2026-12-31,2027-01-01', '跨年的日期对');
  const src = fs.readFileSync(path.join(ROOT, 'public/js/data.js'), 'utf8'); const list = [...src.slice(src.indexOf('export const PLAYS')).split('];')[0].matchAll(/key: '(\w+)', name: '([^']+)'/g)];
  ok(list.length > 5 && list.every(([, k, n]) => D.PLAY_NAME[k] === n), `大厅游戏的名字和游戏里一样（${list.length} 个）`);
}

// ---------- 3. 锁、过期、备用码（用假的钟） ----------
const L = await startLab();
try {
  let now = 1.8e12; const a = makeAuth(path.join(L.dir, 'unit'), () => now); const c = (k = 0) => makeAuth.totp(secret, Math.floor(now / 30000) + k); let secret = '';
  let t = a.makeBind(); now += 11 * 60e3; ok(a.bindStart(t, 'x').status === 403, '绑定链接过 10 分钟就没用');
  t = a.makeBind(); secret = a.bindStart(t, 'x').secret;
  ok((await a.bindFinish({ token: t, password: '太短', code: c() }, '', 'x')).status === 400, '密码太短不收'); ok((await a.bindFinish({ token: t, password: PW, code: '000000' }, '', 'x')).status === 400, '数字不对绑不上');
  const b = await a.bindFinish({ token: t, password: PW, code: c() }, '', 'x'); ok(b.status === 200 && new Set(b.codes).size === 8, '绑好了，给 8 个备用码');
  ok(a.bindStart(t, 'x').status === 403, '绑定链接只能用一次'); const stored = fs.readFileSync(path.join(L.dir, 'unit/auth.json'), 'utf8'); ok(!stored.includes(PW) && !b.codes.some((x) => stored.includes(x.replaceAll('-', ''))) && !stored.includes(b.token), '密码、备用码、通行证都没有原样存着'); ok((fs.statSync(path.join(L.dir, 'unit/auth.json')).mode & 0o77) === 0, '这个文件只有后台自己能读');
  ok((await a.login({ password: PW, code: c() }, '', 'x')).status === 401, '同一组数字用过一次就作废');
  now += 60e3; ok((await a.login({ password: 'wrong-password', code: c() }, '', 'x')).status === 401 && (await a.login({ password: PW, code: c() }, '', 'x')).status === 200, '密码错进不去；别人输错密码，不会把这组数字用掉');
  ok((await a.login({ password: PW, code: b.codes[0].toUpperCase() }, '', 'x')).backup === true && (await a.login({ password: PW, code: b.codes[0] }, '', 'x')).status === 401, '备用码能用，只能用一次');
  now += 60e3; for (let i = 0; i < 5; i++) await a.login({ password: 'nope', code: '123456' }, '', 'thief'); ok((await a.login({ password: PW, code: c() }, '', 'thief')).status === 429, '连错 5 次，这个地址锁住'); const own = await a.login({ password: PW, code: c() }, '', 'mine'); ok(own.status === 200, '别的地址照样能登录');
  now += 60e3; const long = await a.login({ password: PW, code: c(), long: true }, '', 'mine'); now += 13 * 3600e3; ok(!a.session(own.token) && !!a.session(long.token), '没勾「记住」的 12 小时后要重新登录，勾了的不用'); now += 31 * 864e5; ok(!a.session(long.token), '勾了的 30 天后也要重新登录');

  // ---------- 4. 真的起起来，从网址走一遍 ----------
  const call = (p, { body, cookie, headers = {}, method } = {}) => new Promise((res) => { const u = new URL(L.url); const r = http.request({ host: u.hostname, port: u.port, path: p, method: method || (body ? 'POST' : 'GET'), headers: { ...(body ? { 'X-Admin': '1', 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers } }, (m) => { let s = ''; m.on('data', (x) => { s += x; }); m.on('end', () => { let j = {}; try { j = JSON.parse(s); } catch { /* 不是 JSON */ } res({ status: m.statusCode, h: m.headers, s, j }); }); }); r.on('error', () => res({ status: 0, h: {}, s: '', j: {} })); r.end(body ? JSON.stringify(body) : undefined); });
  const shut = await Promise.all(['/api/overview', '/api/audit', '/api/account', '/wiki/', '/wiki/index.html', '/wiki/audio/a.mp3'].map((p) => call(p))); ok(shut.every((r) => r.status === 401), `没登录：数据、记录、Wiki 全拿不到（${shut.map((r) => r.status)}）`);
  ok((await call('/wiki/', { headers: { Accept: 'text/html' } })).h.location === '/#wiki', '没登录打开 Wiki：送去登录页');
  const link = L.bind(); const token = link.split('#bind=')[1]; ok(link.startsWith(L.url) && token?.length > 20, '--bind 打印出绑定链接');
  const s = (await call('/api/bind/start', { body: { token } })).j; ok(s.qr?.startsWith('<svg') && s.secret?.length === 32, '绑定页拿到二维码');
  ok((await call('/api/bind/finish', { body: { token, password: PW, code: code(s.secret) }, headers: { Origin: 'https://evil.example' } })).status === 403 && (await call('/api/login', { body: {}, headers: { 'X-Admin': '' } })).status === 403, '别的网站替你点：不收');
  const fin = await call('/api/bind/finish', { body: { token, password: PW, code: code(s.secret) }, headers: { 'X-Forwarded-Proto': 'https' } }); ok(/^__Host-gg_admin=\w{64}; Path=\/; .*HttpOnly; SameSite=Lax; Secure$/.test(fin.h['set-cookie']?.[0]), '通行证只走 https，网页脚本读不到');
  const li = await call('/api/login', { body: { password: PW, code: code(s.secret, 1) } }); const cookie = li.h['set-cookie']?.[0].split(';')[0]; ok(li.status === 200 && !!cookie, '密码加数字：登录成功');
  const o = await call('/api/overview', { cookie }); ok(o.j.ok && o.j.families[0].kids.length === 2 && o.j.health.disk.free > 0, '登录以后看得到两个孩子和服务器情况'); ok(!o.s.includes(SECRET_WORDS) && !o.s.includes('1234"'), '孩子写的字、家长密码都不在里面');
  const w = await call('/wiki/', { cookie }); ok(w.status === 200 && w.s.includes('测试 Wiki') && /frame-ancestors 'self'/.test(w.h['content-security-policy']), '登录以后 Wiki 打得开');
  const rg = await call('/wiki/audio/a.mp3', { cookie, headers: { Range: 'bytes=2-4' } }); ok(rg.status === 206 && rg.s === '234' && rg.h['content-range'] === 'bytes 2-4/10' && (await call('/wiki/audio/a.mp3', { cookie, headers: { Range: 'bytes=99-' } })).status === 416, '声音能一段一段拿（苹果设备要）');
  const out = await Promise.all(['/wiki/../admin/auth.json', '/wiki/%2e%2e/admin/auth.json', '/..%2fserver.js', '/wiki/.hide', '/wiki/%00', '/%'].map((p) => call(p, { cookie }))); ok(out.every((r) => r.status >= 400), `拿不到文件夹外面的东西（${out.map((r) => r.status)}）`);
  ok((await fetch(`${L.game}/overview`)).status === 401 && (await fetch(`${L.game}/api/overview`, { headers: { 'X-Family-Key': 'lab-key' } })).status === 404, '从游戏的网址问不到后台的数据');
  L.procs.game.kill('SIGKILL'); await new Promise((r) => L.procs.game.on('exit', r)); const dn = await call('/api/overview', { cookie }); ok(dn.status === 200 && dn.j.why === 'down', '游戏服务器停了：后台照样开着，说得清楚'); await L.startGame(); ok((await call('/api/overview', { cookie })).j.ok, '游戏服务器又起来：自己接上（上次留下的通道不碍事）');
  const log = (await call('/api/audit', { cookie })).j.list; ok(log[0].act === '登录' && log.some((x) => x.act === '绑定了管理员'), '操作记录写上了');
  await call('/api/logout-all', { cookie, body: {} }); ok((await call('/api/overview', { cookie })).status === 401, '全部设备退出以后，旧的通行证没用了');
} finally { L.stop(); }
console.log(bad ? `✗ ${bad} 处没过` : '管理后台没问题'); process.exit(bad ? 1 : 0);
