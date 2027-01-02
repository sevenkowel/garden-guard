// 管理后台自测（2026-12-29，约 3 秒，在 check.sh 里）：登录、锁、绑定、没登录什么都拿不到、数字算得对、孩子写的字不外传、Wiki 要登录
// node scripts/test-admin.mjs    看画面用 node scripts/admin-shots.mjs
import fs from 'node:fs'; import os from 'node:os'; import http from 'node:http'; import path from 'node:path';
import { startLab, fakeState, fakeUse, need, code, PW, SECRET_WORDS, BILL, ROOT } from './admin-lab.mjs';
const makeAuth = need('../admin/auth.js'); const D = need('../admin-data.js');
let bad = 0; const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) bad++; };

// ---------- 1. 验证码算法：标准里给的例子（RFC 6238，取后 6 位） ----------
const std = makeAuth.base32(Buffer.from('12345678901234567890'));
ok(makeAuth.totp(std, 1) === '287082' && makeAuth.totp(std, Math.floor(1111111109 / 30)) === '081804' && makeAuth.totp(std, Math.floor(20000000000 / 30)) === '353130', '验证码和标准例子一样（各家验证码 App 都通用）');

// ---------- 2. 数字 ----------
{
  const ev = (id, type, more = {}) => ({ id, type, ts: 1, day: '2026-12-29', kid: 'k1', ...more });
  const f = D.family({ kids: { k1: { nickname: '甲' } }, events: [ev('a', 'play', { mode: 'dig', sec: 600 }), ev('b', 'play', { mode: '没见过的', sec: 60 }), ev('c', 'task'), ev('d', 'task'), ev('u', 'undo', { ref: 'c' }), ev('e', 'task'), ev('u2', 'undo', { ref: 'e' }), ev('u3', 'undo', { ref: 'u2' }), ev('g', 'task'), ev('r', 'reject', { ref: 'g' }),
    ev('l', 'lesson', { label: '课堂·数学：加法', correct: 9, total: 5 }), ev('l2', 'lesson', { subj: 'eng', correct: 2, total: 4 }), ev('l3', 'lesson', { correct: 0, total: 0 }), ev('o', 'play', { day: '2026-09-01', mode: 'dig', sec: 999 }), null] }, '2026-12-29');
  const d = f.kids[0].days.at(-1);
  ok(d.play.dig === 600 && d.play.other === 60 && f.kids[0].days.length === 90, '时长按游戏分开加，太早的不算');
  ok(d.tasks === 2, `撤销的、家长说不算的任务不数；撤销又恢复的照数（${d.tasks}）`);
  ok(d.lessons === 2 && d.subj.数学.right === 5 && d.subj.英语.right === 2, '课堂按科目算，答对不会比题还多');
  ok(D.lastDays('2027-01-01', 3).join() === '2026-12-30,2026-12-31,2027-01-01', '跨年的日期对');
  const src = fs.readFileSync(path.join(ROOT, 'public/js/data.js'), 'utf8'); const list = [...src.slice(src.indexOf('export const PLAYS')).split('];')[0].matchAll(/key: '(\w+)', name: '([^']+)'/g)];
  ok(list.length > 5 && list.every(([, k, n]) => D.PLAY_NAME[k] === n), `大厅游戏的名字和游戏里一样（${list.length} 个）`);
}

// ---------- 2.5 使用统计、结论、值班 ----------
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ggu-')); const now = Date.now(); const U = need('../use-store.js')(dir); const day = new Date(now).toISOString().slice(0, 10);
  const b = { id: 'batch001', pf: 'mini', v: '3.1.0', days: { [day]: { k1: { p: { 'home/': [2, 40], '<b>坏名字': [1, 1], __proto__x: [1, 1] }, g: { dig: [3, 90, 2], evo: ['x', -5, 1e9] } } }, '2020-01-01': { k1: { p: { 'home/': [9, 9] }, g: {} } }, 乱写: {} }, err: [{ m: '坏了', s: 'a.js:1:2', n: 2 }, null, 5] };
  ok(await U.add(b) && await U.add(b) && U.get().days[day].k1.g.dig.join() === '3,90,2', '同一批传两遍只算一次'); const k1 = U.get().days[day].k1;
  ok(Object.keys(k1.p).join() === 'home/' && k1.g.evo.join() === '0,0,2000' && Object.keys(U.get().days).length === 1, '名字不对、数字离谱、日期太早的不收');
  for (const x of [null, [], {}, { id: 'x' }, { id: '../../etc' }]) if (await U.add(x)) ok(false, '不对的一批也收了'); ok(await U.add({ id: 'batch002', days: JSON.parse(`{"${day}":{"__proto__":{"p":{"a":[1,1]}},"k2":5}}`) }) && ({}).p === undefined, '塞坏东西不会出错');
  const U2 = need('../use-store.js')(dir); ok(U2.get().err['坏了|a.js:1:2'].n === 2 && U2.get().err['坏了|a.js:1:2'].from === '小程序 3.1.0', '存到硬盘上了，重新打开还在'); fs.writeFileSync(path.join(dir, 'use.json'), '{坏'); ok(Object.keys(need('../use-store.js')(dir).get().days).length === 0 && fs.existsSync(path.join(dir, 'use.json.bad')), '统计文件坏了：留一份，重新开始，不影响启动');
  const { weekly, isNet } = need('../admin/insight.js'); const s = D.stats(fakeState(new Date(now)), fakeUse(now), D.lastDays(day, 1)[0]); const tips = weekly(s).map((t) => t.text).join('\n');
  ok(s.names['mini:plane'] === '花园飞行队' && s.units.u0 === '数学：第 1 单元' && !JSON.stringify(s).includes(SECRET_WORDS), '统计里有小游戏和单元的名字，没有孩子写的字'); ok(/青青世界打开了 21 次，14 次不到 30 秒就走了/.test(tips) && /地下城/.test(tips), `结论说得出哪个游戏留不住人、哪个没人玩`); ok(weekly({ days: [], names: {}, units: {}, errors: [] })[0].text.includes('没有人用') && isNet({ m: 'Failed to fetch' }) && !isNet({ m: 'x is not a function' }), '没数据也说得通；没网的错分得开');
  // 值班：用假的钟和假的游戏服务器
  let t = Date.parse('2026-12-29T10:00:00Z'); let h = null; let page = true; let errs = []; const sent = []; const H = (o = {}) => ({ startedAt: t - 864e5 * 2, sync: { at: t, ok: 5, fail: 0 }, lastEvent: t, backupAt: t - 36e5, disk: { used: 0.4, free: 1 }, mem: { used: 0.5 }, ...o });
  const W = need('../admin/watch.js')({ dir, url: 'https://x', clock: () => t, cert: async () => 40, sites: ['x'], ping: async () => page, mail: { ready: () => true, send: async (a, c) => { sent.push(`${a}\n${c}`); return true; } }, game: async (u) => (h && (u === '/stats' ? s : { health: h, errors: errs })) });
  const go = async (n = 1) => { for (let i = 0; i < n; i++) { await W.tick(); t += 60e3; } };
  await go(5); ok(!sent.length, '还是没有这个功能的旧版本：不当成停了'); h = H(); await go(3); ok(!sent.length, '都好的时候不发邮件'); h = null; page = false; await go(2); ok(!sent.length, '重启一两分钟不吵'); await go(3); ok(sent.length === 1 && /没有回应/.test(sent[0]), '停了 3 分钟：发一封，只发一封'); page = true; h = H(); await go(); ok(sent.length === 2 && /好了/.test(sent[1]), '好了也发一封');
  h = H({ disk: { used: 0.9, free: 1 }, backupAt: t - 3 * 864e5 }); await go(3); ok(sent.length === 3 && /硬盘/.test(sent[2]) && /备份/.test(sent[2]), '硬盘快满、没写备份：合成一封'); h = H(); await go(); const c0 = sent.length; errs = [{ id: 'a', m: 'x is not a function', first: t, last: t, at: 'dig', from: '网页 3' }, { id: 'n', m: 'Failed to fetch', first: t, last: t }]; await go(3); ok(sent.length === c0 + 1 && /1 个新的程序错误/.test(sent[c0]), '新的程序错误发一封，没网的不发');
  t = Date.parse('2027-01-04T00:30:00Z'); h = H(); await go(3); ok(sent.filter((x) => /这一周/.test(x)).length === 1, '周一早上 8 点以后发一次小结'); await W.lock('某个地址'); ok(/输错/.test(sent.at(-1)), '后台有人连着输错密码：发一封'); fs.rmSync(dir, { recursive: true });
}

// ---------- 2.6 发邮件（假的邮件服务器） ----------
{
  const { fakeSmtp } = await import('./admin-lab.mjs'); const F = await fakeSmtp('goodpassgoodpass'); process.env.SMTP_TEST_PORT = String(F.port); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ggm-')); const M = need('../admin/mail.js')(dir);
  ok(await M.send('x', 'y') === false && /不对/.test(await M.set({ to: 'me@qq.com', pass: 'wrongwrongwrong1' })) && !M.ready() && /支持/.test(await M.set({ to: 'me@nowhere.org', pass: 'goodpassgoodpass' })) && /地址/.test(await M.set({ to: 'a@qq.com>\r\nDATA', pass: 'goodpassgoodpass' })), '没设、授权码不对、地址不对：说得清楚，不会存下来');
  ok(await M.set({ to: 'me@qq.com', pass: 'good pass good pass' }) === '' && F.mails.length === 1 && M.info().tail === 'pass' && !JSON.stringify(M.info()).includes('goodpass') && (fs.statSync(path.join(dir, 'mail.json')).mode & 0o77) === 0, '设好了马上发一封试试；页面只看得到后 4 位');
  const long = '很长的一行字'.repeat(60); ok(await M.send('停了', long) && F.text(F.mails[1]) === long && /^To: <me@qq.com>$/m.test(F.mails[1].replaceAll('\r', '')), '信收得到，中文、长句都没坏'); F.stop(); ok(await M.send('x', 'y') === false, '邮件服务器连不上：不会把后台带倒'); fs.rmSync(dir, { recursive: true });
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
  const shut = await Promise.all(['/api/overview', '/api/stats', '/api/works', '/api/watch', '/api/hist', '/api/pulse', '/api/trend', '/api/copies', '/api/logins', '/api/ai', '/api/audit', '/api/account', '/wiki/', '/wiki/index.html', '/wiki/audio/a.mp3'].map((p) => call(p))); ok(shut.every((r) => r.status === 401), `没登录：数据、记录、Wiki 全拿不到（${shut.map((r) => r.status)}）`);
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
  const st = await call('/api/stats', { cookie }); const wa = await call('/api/watch', { cookie }); ok(st.j.ok && st.j.tips.length && st.j.names.dig === '青青世界' && wa.j.errors.length === 2 && wa.j.errors.some((e) => e.net) && wa.j.mail === null && !(st.s + wa.s).includes(SECRET_WORDS), '使用统计、监控拿得到，里面没有孩子写的字');
  const use = (b, key = 'lab-key') => fetch(`${L.game}/api/use`, { method: 'POST', headers: { 'X-Family-Key': key }, body: JSON.stringify(b) }).then((r) => r.status); ok(await use({ id: 'fromgame1', days: {}, err: [{ m: '新的错', n: 1 }] }) === 200 && await use({ id: 'fromgame2' }, 'nope') === 401 && await use({}) === 400, '游戏传来的统计收得到，没有家庭密钥的不收');
  { const sw = async () => (await call('/api/watch', { cookie })).j.sw.find((x) => x.k === 'dun'); const flip = (on, who = cookie) => call('/api/switch', { ...(who ? { cookie: who } : {}), body: { k: 'dun', on } }); const sync = async () => (await fetch(`${L.game}/api/sync`, { method: 'POST', headers: { 'X-Family-Key': 'lab-key' }, body: JSON.stringify({ version: 1, events: [], incr: 1, since: 0, epoch: '' }) }).then((r) => r.json())).off.join(); // 总开关
    ok((await flip(false, '')).status === 401 && (await sw()).on && await sync() === '', '总开关：没登录动不了，默认开着'); ok((await flip(false)).j.ok && !(await sw()).on && await sync() === 'dun', '收起来：同步时就告诉设备'); ok((await flip(true)).j.ok && (await sw()).on && await sync() === '', '再打开也一样'); ok((await call('/api/audit', { cookie })).j.list.filter((x) => /游戏$/.test(x.act) && x.note === '雾海传说').length === 2, '两次都写进操作记录'); ok(!(await call('/api/switch', { cookie, body: { k: 'nope', on: false } })).j.ok, '不认识的游戏不收'); }
  await call('/api/error-done', { cookie, body: { id: 'a' } }); ok((await call('/api/watch', { cookie })).j.errors.map((e) => e.id).includes('新的错|') && !(await call('/api/watch', { cookie })).j.errors.some((e) => e.id === 'a'), '点了「处理好了」就不再列');
  { // 监控页和大屏要的几样（TAI-131）：拿得到、不大、没有孩子写的字和地址
    const get = async (p) => call(p, { cookie }); await fetch(`${L.game}/api/sync`, { method: 'POST', headers: { 'X-Family-Key': 'lab-key', 'X-Forwarded-For': '203.0.113.9' }, body: JSON.stringify({ version: 1, incr: 1, since: 0, events: [{ id: 'pulse1', ts: Date.now(), day: new Date(Date.now() + 288e5).toISOString().slice(0, 10), kid: 'k1', type: 'whisper', text: SECRET_WORDS }, { id: 'pulse2', ts: Date.now(), day: new Date(Date.now() + 288e5).toISOString().slice(0, 10), kid: 'k1', type: 'play', mode: 'dig', sec: 60, note: SECRET_WORDS }] }) });
    const pu = await get('/api/pulse'); ok(pu.j.ok && pu.j.ses.some((x) => x.on && x.kid === 'k1' && x.g === 'dig') && pu.j.feed.some((x) => x.k === 'play') && pu.j.cpu >= 0 && pu.j.mem > 0, '大屏的「这会儿」：谁在用、玩的什么、服务器忙不忙');
    const all = { pulse: pu, 'trend?span=24h': await get('/api/trend?span=24h'), 'trend?span=30d': await get('/api/trend?span=30d'), copies: await get('/api/copies') }; const txt = Object.values(all).map((r) => r.s).join(''); ok(!txt.includes(SECRET_WORDS) && !/203\.0\.113|"ip"|悄悄|whisper/.test(txt) && !txt.includes(L.data), '里面没有孩子写的字、网络地址、电脑上的路径'); const kb = Object.entries(all).map(([k, r]) => [k, r.s.length / 1024]); ok(all['trend?span=24h'].j.req.length === 288 && kb.every(([, v]) => v < 40) && pu.s.length < 20_480, `问一次不大（${kb.map(([k, v]) => `${k} ${v.toFixed(1)} KB`).join('，')}）`);
    ok((await get('/api/trend?span=constructor')).j.ok && (await get('/api/trend?from=9&to=1')).status === 200, '乱写时间范围也不出错'); ok([all['trend?span=24h'], all['trend?span=30d']].every(({ j }) => j.t0 + j.step * j.req.length <= j.now - 75e3), '没收齐的那一格先不给（不然走势末尾会突然掉下去）'); ok(all.copies.j.ok && all.copies.j.list.every((x) => Object.keys(x).every((k) => ['day', 'kb', 'ts'].includes(k))), '备份只给哪天、多大');
    const id = (await get('/api/watch')).j.errors.find((e) => !e.net)?.id; const hand = (b) => call('/api/hand', { cookie, body: b }); ok((await call('/api/hand', { body: { id } })).status === 401, '没登录点不了「处理好了」'); ok((await hand({ id, note: '改好了' })).j.ok && !(await get('/api/watch')).j.errors.some((e) => e.id === id) && (await get('/api/watch')).j.hand[0].note === '改好了', '处理好了：不再列，写的话留着'); ok((await hand({ id, undo: true })).j.ok && (await get('/api/watch')).j.errors.some((e) => e.id === id), '撤回：又列出来'); }
  const setMail = async (pass, c) => (await call('/api/mail', { cookie, body: { to: 'me@qq.com', pass, code: c } })).j; ok(/6 位/.test((await setMail('goodpassgoodpass', '000000')).error) && (await call('/api/watch', { cookie })).j.mail === null, '改邮箱要再输 6 位数字');
  { const ai = await call('/api/ai', { cookie }); const set = async (body) => (await call('/api/ai/set', { cookie, body })).j; ok(ai.j.ok && ai.j.providers[0].tail === '7788' && !ai.s.includes('NOTREAL'), 'AI 那几页：密钥只看得到后 4 位');
    ok(/6 位/.test((await set({ op: 'key', p: 'deepseek', key: 'sk-lab0000000000', code: '000000' })).error) && /6 位/.test((await set({ op: 'keyoff', p: 'ark' })).error) && (await call('/api/ai', { cookie })).j.providers[1].tail === '', '换密钥、删密钥都要再输 6 位数字');
    // 账单密钥：存在后台自己这边，同样要 6 位数字、不外传、不写日志
    const pay = async (body, who = cookie) => call('/api/bill', { ...(who ? { cookie: who } : {}), body, headers: { 'X-Forwarded-For': '192.0.2.9' } }); // 换个地址：输错太多次会锁，别连累后面的
    ok((await pay({ op: 'pull', p: 'ark' }, '')).status === 401 && /6 位/.test((await pay({ op: 'key', p: 'ark', ...BILL.ark, code: '000000' })).j.error) && /6 位/.test((await pay({ op: 'keyoff', p: 'ark' })).j.error) && ai.j.bill.on.every((x) => !x.tail), '账单密钥：没登录不行，填、删都要再输 6 位数字');
    ok(!/undefined|NaN/.test(JSON.stringify(ai.j.bill)) && !fs.existsSync(path.join(L.adm, 'bill-keys.json')) && /没填/.test((await pay({ op: 'pull', p: 'ark' })).j.error), '没填账单密钥：说得清楚，不去连外面');
    ok((await set({ op: 'budget', k: 'all', v: '20' })).ok && (await call('/api/ai', { cookie })).j.budget.all === 20 && (await call('/api/ai/set', { body: { op: 'budget', k: 'all', v: '1' } })).status === 401, '预算改得了，没登录的改不了'); }
  { const fam = async (body) => (await call('/api/family', { cookie, body })).j; const r = await fam({ op: 'add', name: '新一家', months: 3 }); const ov = await call('/api/overview', { cookie }); const f = ov.j.families.find((x) => x.name === '新一家'); ok(/^(\w{4}-){3}\w{4}$/.test(r.key) && f.left > 80 && f.left < 95 && !ov.s.includes(r.key), '开一家：给出密钥，以后再也看不到');
    ok(/6 位/.test((await fam({ op: 'off', id: f.id, code: '000000' })).error) && (await fam({ op: 'until', id: f.id, months: 0 })).ok && (await call('/api/family', { body: { op: 'add', name: 'x', months: 0 } })).status === 401, '换密钥、停用要再输 6 位数字；没登录的动不了');
    const a = await call('/api/audit', { cookie }); ok(a.s.includes('新一家，3 个月') && !a.s.includes(r.key) && (await call(`/api/stats?fam=${f.id}`, { cookie })).j.fam === f.id, '操作记录写了开哪家、多久，没有密钥；统计能换着看'); }
  { const home = async () => { const r = await call('/api/works', { cookie }); return { s: r.s, l: r.j.fams.find((f) => f.id === 'home').list }; }; const sync = () => fetch(`${L.game}/api/sync`, { method: 'POST', headers: { 'X-Family-Key': 'lab-key', 'Content-Type': 'application/json' }, body: JSON.stringify({ version: 1, events: [], incr: 1, since: 0 }) }).then((r) => r.json()); const s0 = await sync(); const w1 = (h) => h.l.find((x) => x.id === 'w1'); const a = await home();
    ok(w1(a).pub && w1(a).likes === 1 && w1(a).plays === 1 && a.l.find((x) => x.id === 'w2').st === 'wait' && !a.s.includes(SECRET_WORDS), '创作页：状态、赞、玩过几次都对，看不到孩子起的名字'); ok((await call('/api/works', { body: { fam: 'home', id: 'w1', op: 'off' } })).status === 401 && !(await call('/api/works', { cookie, body: { fam: 'home', id: '没有', op: 'off' } })).j.ok, '没登录的收不了；编号不对的不写');
    await call('/api/works', { cookie, body: { fam: 'home', id: 'w1', op: 'off' } }); const s1 = await sync(); const n = s1.events.filter((e) => e.device === 'admin'); ok(w1(await home()).off && n.length === 1 && n[0].sq === s0.cursor + 1 && s1.cursor === s0.cursor + 1, '收起来：记录进了那一家的存档，家里的设备同步得到'); await call('/api/works', { cookie, body: { fam: 'home', id: 'w1', op: 'on' } }); ok(!w1(await home()).off, '还能放回去'); }
  L.procs.game.kill('SIGKILL'); await new Promise((r) => L.procs.game.on('exit', r)); const dn = await call('/api/overview', { cookie }); ok(dn.status === 200 && dn.j.why === 'down', '游戏服务器停了：后台照样开着，说得清楚'); await L.startGame(); ok((await call('/api/overview', { cookie })).j.ok, '游戏服务器又起来：自己接上（上次留下的通道不碍事）');
  const log = (await call('/api/audit', { cookie })).j.list; ok(log.some((x) => x.act === '登录') && log.length >= 3 && !JSON.stringify(log).includes('sk-lab') && log.some((x) => x.act === '绑定了管理员'), '操作记录写上了');
  { // 真的填一次账单密钥：验证码一组只能用一次，不等 30 秒，把「上次用到哪一组」拨回去
    L.stopAdmin(); const af = path.join(L.adm, 'auth.json'); const A = JSON.parse(fs.readFileSync(af, 'utf8')); A.step = 0; fs.writeFileSync(af, JSON.stringify(A)); await L.startAdmin();
    const post = (body) => call('/api/bill', { cookie, body }); const r = await post({ op: 'key', p: 'ark', ...BILL.ark, code: code(s.secret) }); const r2 = await post({ op: 'pull', p: 'ark' }); const v = await call('/api/ai', { cookie }); const lg = await call('/api/audit', { cookie });
    ok(r.j.ok && r2.j.ok && v.j.bill.on[0].ok > 0 && v.j.bill.on[0].tail === BILL.ark.id.slice(-4) && v.j.bill.rows.some((x) => x.p === 'ark' && x.from === 'auto' && x.bill > 0), '填好账单密钥就拉得到账单'); ok(lg.s.includes('换了账单密钥') && ![r.s, r2.s, v.s, lg.s, L.procs.admin.out, L.procs.game.out].some((t) => t.includes(BILL.ark.secret) || t.includes(BILL.ark.id)), '页面、操作记录、两边的日志里都没有账单密钥'); }
  await call('/api/logout-all', { cookie, body: {} }); ok((await call('/api/overview', { cookie })).status === 401, '全部设备退出以后，旧的通行证没用了');
} finally { await L.stop(); }
console.log(bad ? `✗ ${bad} 处没过` : '管理后台没问题'); process.exit(bad ? 1 : 0);
