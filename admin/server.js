// 小园丁管理后台（2026-12-29）。单独一个程序、单独一个网址，坏了不影响孩子玩。零依赖：node admin/server.js
//   node admin/server.js --bind    打印一个 10 分钟有效的绑定链接（第一次用、手机丢了、忘了密码）。平时用 ./deploy/admin.sh bind
// 环境变量：PORT（默认 8795；服务器上 8787 是游戏、8790 是另一个游戏，别用）、HOST（默认 127.0.0.1）、ADMIN_DATA（密码、操作记录放哪）、GAME_SOCK（游戏服务器的本机通道，见 admin-data.js）、
//   GAME_URL（游戏的本机网址，值班时看它还开着没有）、
//   WIKI_DIR（Wiki 放哪，见 deploy/wiki.sh）、ADMIN_URL（后台的网址，打印绑定链接用）
const fs = require('fs');
const http = require('http');
const path = require('path');
const makeAuth = require('./auth.js');
const qr = require('./qr.js');
const { weekly, isNet } = require('./insight.js');
const trend = require('./trend.js');

const PORT = Number(process.env.PORT) || 8795; const HOST = process.env.HOST || '127.0.0.1';
const DATA = path.resolve(process.env.ADMIN_DATA || path.join(__dirname, '..', 'data', 'admin'));
const URL0 = (process.env.ADMIN_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
const GAME = process.env.GAME_SOCK || ''; const WIKI = process.env.WIKI_DIR ? path.resolve(process.env.WIKI_DIR) : '';
const PUB = path.join(__dirname, 'public'); const LOG = path.join(DATA, 'audit.jsonl');
const auth = makeAuth(DATA); const mail = require('./mail.js')(DATA);

if (process.argv.includes('--bind')) {
  console.log(`${URL0}/#bind=${auth.makeBind()}`); // 放在 # 后面：不会被发到服务器，也不会留在访问记录里
  process.exit(0);
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const CSP = "default-src 'self'; img-src 'self' data:; frame-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
// Wiki 是自己生成的网页，脚本、样式有写在页面里的；只许后台自己把它嵌进来
const WIKI_CSP = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'";
const SAFE = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' };

const https = (req) => req.headers['x-forwarded-proto'] === 'https';
const cookieName = (req) => (https(req) ? '__Host-gg_admin' : 'gg_admin');
const setCookie = (req, v, age) => `${cookieName(req)}=${v}; Path=/; Max-Age=${Math.floor(age / 1000)}; HttpOnly; SameSite=Lax${https(req) ? '; Secure' : ''}`;
const tokenOf = (req) => { const n = `${cookieName(req)}=`; return (String(req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(n)) || '').slice(n.length); };
// 前面只有 Caddy：它把真实地址写在最后一个；前面几个是对方自己能乱写的
const ipOf = (req) => String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress || '';
const json = (res, status, body, extra = {}) => { res.writeHead(status, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store', ...SAFE, ...extra }); res.end(JSON.stringify(body)); };
function body(req) {
  return new Promise((ok, no) => { let s = ''; req.setEncoding('utf8'); req.on('data', (c) => { s += c; if (s.length > 8192) { no(new Error('太大')); req.destroy(); } }); req.on('end', () => { try { const o = JSON.parse(s || '{}'); ok(o && typeof o === 'object' ? o : {}); } catch (e) { no(e); } }); req.on('error', no); });
}

// 操作记录：一行一条，只往后加
function audit(req, act, note = '') { try { fs.appendFileSync(LOG, `${JSON.stringify({ ts: Date.now(), act, ...(note ? { note } : {}), ip: ipOf(req) })}\n`, { mode: 0o600 }); } catch (e) { console.warn('⚠️ 操作记录没写上：', e.message); } }
// 里面有 IP，跟着登录记录一年删
function auditTrim(cut) {
  let s; try { s = fs.readFileSync(LOG, 'utf8'); } catch { return; } const l = s.split('\n').filter(Boolean); const keep = l.filter((x) => { try { return JSON.parse(x).ts > cut; } catch { return false; } });
  if (keep.length < l.length) { fs.writeFileSync(`${LOG}.tmp`, keep.map((x) => `${x}\n`).join(''), { mode: 0o600 }); fs.renameSync(`${LOG}.tmp`, LOG); }
}
function auditList(n = 200) {
  let s = ''; try { const size = fs.statSync(LOG).size; const len = Math.min(size, 256 * 1024); const b = Buffer.alloc(len); const f = fs.openSync(LOG, 'r'); try { fs.readSync(f, b, 0, len, size - len); } finally { fs.closeSync(f); } s = b.toString('utf8'); } catch { /* 还没有 */ }
  return s.split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean).slice(-n).reverse();
}

// 大屏每 5 秒问一次后台，后台最多 4 秒问一次游戏：开几个大屏、几台设备，游戏那边都只多一问，一次几千字节
const live = { at: 0, job: null, d: null };
function pulse() {
  if (Date.now() - live.at < 4000 && live.d) return live.d;
  live.job ||= game('/pulse').then((d) => { live.at = Date.now(); live.d = d || { ok: false, why: !GAME ? 'off' : watch.state().down ? 'down' : 'old' }; }).finally(() => { live.job = null; });
  return live.job.then(async () => { if (live.d.why === 'old' && !await ping()) live.d = { ok: false, why: 'down' }; return live.d; });
}

function game(url, data) {
  return new Promise((ok) => {
    if (!GAME) return ok(null);
    const r = http.request({ socketPath: GAME, path: url, method: data ? 'POST' : 'GET', timeout: data ? 60_000 : 10_000 }, (m) => { const c = []; m.on('data', (x) => c.push(x)); m.on('end', () => { try { ok(m.statusCode === 200 ? JSON.parse(Buffer.concat(c)) : null); } catch { ok(null); } }); m.on('error', () => ok(null)); });
    r.on('timeout', () => r.destroy()); r.on('error', () => ok(null)); r.end(data ? JSON.stringify(data) : undefined);
  });
}

const ping = async () => { try { return !!process.env.GAME_URL && (await fetch(`${process.env.GAME_URL}/api/ping`, { signal: AbortSignal.timeout(5000) })).ok; } catch { return false; } };
// 测试时换成本机的假接口；只认本机地址，免得设错了把密钥发到别处
const fakeBill = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.BILL_TEST_BASE || '') ? process.env.BILL_TEST_BASE : '';
const bill = require('./bill.js')({ dir: DATA, estimate: () => game('/ai'), bases: fakeBill ? { ark: `${fakeBill}/ark`, tencent: `${fakeBill}/tencent` } : {} });
const hist = require('./hist.js')({ dir: DATA });
const logins = require('./logins.js')({ dir: DATA, also: (cut) => { watch.forget(cut); auditTrim(cut); } });
const watch = require('./watch.js')({ dir: DATA, game, mail, hist, logins, more: () => [...bill.warn(), ...hist.warn(), ...logins.warn()], ping, url: URL0, sites: URL0.startsWith('https:') ? [new URL(URL0).host, new URL(URL0).host.replace(/^admin\./, '')] : [] });

function file(req, res, root, rel, extra) {
  let f; try { f = path.normalize(path.join(root, decodeURIComponent(rel))); } catch { return json(res, 400, { ok: false }); }
  if (f.includes('\0') || (f !== root && !f.startsWith(root + path.sep)) || /(^|\/)\./.test(path.relative(root, f))) return json(res, 404, { ok: false });
  if (f === root || rel.endsWith('/')) f = path.join(f, 'index.html');
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) return json(res, 404, { ok: false });
    const etag = `W/"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
    const head = { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', ETag: etag, 'Accept-Ranges': 'bytes', ...SAFE, ...extra };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); return res.end(); }
    // 声音在苹果设备上要能一段一段拿（Range），不然放不出来
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); let a = 0; let b = st.size - 1; let status = 200;
    if (m && (m[1] || m[2])) {
      if (m[1]) { a = Number(m[1]); if (m[2]) b = Math.min(b, Number(m[2])); } else a = Math.max(0, st.size - Number(m[2]));
      if (a > b) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}`, ...SAFE }); return res.end(); }
      status = 206; head['Content-Range'] = `bytes ${a}-${b}/${st.size}`;
    }
    head['Content-Length'] = Math.max(0, b - a + 1); res.writeHead(status, head);
    if (req.method === 'HEAD' || !st.size) return res.end();
    fs.createReadStream(f, { start: a, end: b }).on('error', () => res.destroy()).pipe(res);
  });
}

const FAM_SAY = { add: '开了一个新家庭', name: '改了家庭名字', key: '换了家庭密钥', until: '改了密钥期限', ai: '改了家庭的 AI 额度', off: '停用了家庭', on: '恢复了家庭', del: '删掉了家庭' };
const LOGIN_SAY = { on: '打开了登录记录', off: '关掉了登录记录', clear: '删了一家的登录记录', wipe: '删光了登录记录' };
const BILL_SAY = { key: '换了账单密钥', keyoff: '删了账单密钥', pull: '拉了一次账单', mark: '改了哪样算 AI 的账' };
const AI_SAY = { key: '换了 AI 密钥', keyoff: '删了 AI 密钥', on: '开关了 AI 供应商', use: '改了用哪个模型', price: '改了单价', add: '加了模型', del: '删了模型', budget: '改了 AI 预算', bill: '填了账单', fixed: '改了固定开支' };
async function handle(req, res) {
  const url = new URL(req.url, 'http://x'); const p = url.pathname; const ua = req.headers['user-agent'];
  const me = auth.session(tokenOf(req)); const ip = ipOf(req);

  if (p.startsWith('/api/')) {
    let b = {};
    if (req.method === 'POST') {
      // 别的网站的页面不能替你点：要带自己的标记，来源也要是自己
      const from = req.headers.origin; let host = ''; try { host = from ? new URL(from).host : req.headers.host; } catch { /* 当成不是自己 */ }
      if (req.headers['x-admin'] !== '1' || host !== req.headers.host) return json(res, 403, { ok: false });
      try { b = await body(req); } catch { return json(res, 400, { ok: false, error: '请求不对' }); }
    }
    const on = (m, u) => req.method === m && p === u;
    if (on('GET', '/api/me')) return json(res, 200, { ok: true, in: !!me, ready: auth.ready() });
    if (on('POST', '/api/bind/start')) { const r = auth.bindStart(b.token, ip); return json(res, r.status, r.status === 200 ? { ok: true, secret: r.secret, qr: qr.toSvg(r.uri) } : { ok: false }); }
    if (on('POST', '/api/bind/finish')) {
      const r = await auth.bindFinish(b, ua, ip); if (r.status !== 200) return json(res, r.status, { ok: false, error: r.error });
      audit(req, '绑定了管理员', '以前登录着的设备都退出了'); return json(res, 200, { ok: true, codes: r.codes }, { 'Set-Cookie': setCookie(req, r.token, r.age) });
    }
    if (on('POST', '/api/login')) {
      const r = await auth.login(b, ua, ip);
      if (r.status !== 200) { if (r.status === 401 || r.lockedNow) audit(req, '登录没成', r.lockedNow ? '连错 5 次，这个地址锁 15 分钟' : ''); if (r.lockedNow) watch.lock(ip).catch(() => {}); return json(res, r.status, { ok: false }); }
      audit(req, '登录', r.backup ? `用了一个备用码，还剩 ${r.left} 个` : ''); return json(res, 200, { ok: true }, { 'Set-Cookie': setCookie(req, r.token, r.age) });
    }
    if (!me) return json(res, 401, { ok: false });
    if (on('POST', '/api/logout')) { auth.logout(me.id); audit(req, '退出'); return json(res, 200, { ok: true }, { 'Set-Cookie': setCookie(req, '', 0) }); }
    if (on('POST', '/api/logout-all')) { auth.logoutAll(); audit(req, '全部设备退出'); return json(res, 200, { ok: true }, { 'Set-Cookie': setCookie(req, '', 0) }); }
    if (on('GET', '/api/overview')) { const d = await game('/overview'); return json(res, 200, d || { ok: false, why: GAME ? 'down' : 'off' }); }
    if (on('GET', '/api/stats')) { const d = await game(`/stats${/^\w{1,16}$/.test(url.searchParams.get('fam') || '') ? `?fam=${url.searchParams.get('fam')}` : ''}`); return json(res, 200, d?.ok ? { ...d, errors: undefined, tips: weekly(d) } : { ok: false, why: GAME ? 'down' : 'off' }); }
    if (on('GET', '/api/watch')) { const d = await game('/health'); const { done, ...w } = watch.state(); return json(res, 200, { ok: true, why: GAME ? 'down' : 'off', names: d?.names || {}, sw: d?.sw || [], health: d?.health || null, errors: (d?.errors || []).filter((e) => !(done[e.id] >= e.last)).map((e) => ({ ...e, net: isNet(e) })), ...w, mail: mail.info() }); }
    if (on('GET', '/api/hist')) { const n = (k) => (/^\d{1,15}$/.test(url.searchParams.get(k) || '') ? Number(url.searchParams.get(k)) : undefined); return json(res, 200, { ok: true, ...hist.read(n('from'), n('to')) }); } // 监控历史：from / to 是毫秒，不写就是最近一天
    if (on('GET', '/api/pulse')) return json(res, 200, { now: Date.now(), ...await pulse() });
    if (on('GET', '/api/trend')) { const q = url.searchParams; const n = (k) => (/^\d{1,15}$/.test(q.get(k) || '') ? Number(q.get(k)) : 0); return json(res, 200, { ok: true, ...trend(hist, { span: Object.hasOwn(trend.SPAN, q.get('span') || '') ? q.get('span') : '24h', from: n('from'), to: n('to'), step: n('from') ? 300_000 : 0 }) }); }
    if (on('GET', '/api/copies')) { const d = await game('/copies'); return json(res, 200, d || { ok: false, why: GAME ? 'down' : 'off' }); }
    if (on('POST', '/api/hand')) { // 「处理好了」和撤回
      const id = String(b.id || '').slice(0, 300); if (b.undo) { const ok = watch.unhand(id); if (ok) audit(req, '撤回了「处理好了」'); return json(res, 200, { ok }); }
      const err = watch.state().open.some((o) => o.id === id) ? null : (await game('/health'))?.errors.find((e) => e.id === id); const ok = watch.hand(id, String(b.note || '').trim().slice(0, 80), err); if (ok) audit(req, '处理好了一件事'); return json(res, 200, { ok });
    }
    // 登录记录里有 IP：只给主人看。以后有了只读账号（会话里带 role），连有几条都不说
    if (p === '/api/logins' || p === '/api/device') {
      if (me.role && me.role !== 'owner') return json(res, 403, { ok: false }); const q = (k) => url.searchParams.get(k) || ''; const n = (k) => (/^\d{1,15}$/.test(q(k)) ? Number(q(k)) : undefined);
      if (on('GET', '/api/logins')) return json(res, 200, { ok: true, ...logins.read({ fam: q('fam'), from: n('from'), to: n('to') }) });
      if (on('POST', '/api/device')) { const error = logins.device(b); if (!error) audit(req, '改了设备名单'); return json(res, 200, { ok: !error, error }); }
      if (on('POST', '/api/logins')) { // 打开、删掉都要再输 6 位数字；关掉随时能关
        if (b.op !== 'off') { const c = auth.check(b.code, ip); if (c !== 200) return json(res, 200, { ok: false, error: c === 429 ? '错太多次了，15 分钟后再试' : '6 位数字不对，或者刚才用过了，等下一组' }); }
        const error = logins.set(b); if (!error) { audit(req, LOGIN_SAY[b.op]); if (b.op !== 'on') await game('/seen/take', { on: false }); } return json(res, 200, { ok: !error, error }); // 关了、删了马上告诉游戏那边，内存里的也扔掉；还开着的下一分钟自己接上
      }
    }
    if (on('POST', '/api/error-done')) { watch.done(String(b.id || '').slice(0, 300)); return json(res, 200, { ok: true }); }
    if (on('POST', '/api/mail')) { // 能改收件邮箱，就能把提醒引到别处：再要一次 6 位数字
      const c = auth.check(b.code, ip); if (c !== 200) return json(res, 200, { ok: false, error: c === 429 ? '错太多次了，15 分钟后再试' : '6 位数字不对，或者刚才用过了，等下一组' });
      if (b.off) { mail.off(); audit(req, '关掉了邮件提醒'); return json(res, 200, { ok: true }); }
      const error = await mail.set(b); if (!error) audit(req, '改了邮件提醒'); return json(res, 200, { ok: !error, error });
    }
    if (on('GET', '/api/ai')) { const d = await game('/ai'); return json(res, 200, { ...(d || { ok: false, why: GAME ? 'down' : 'off' }), bill: bill.view(d) }); }
    if (on('POST', '/api/bill')) { // 账单密钥存在后台自己这边，不经过游戏服务器
      if (b.op === 'key' || b.op === 'keyoff') { const c = auth.check(b.code, ip); if (c !== 200) return json(res, 200, { ok: false, error: c === 429 ? '错太多次了，15 分钟后再试' : '6 位数字不对，或者刚才用过了，等下一组' }); }
      const error = await bill.set(b); if (!error && BILL_SAY[b.op]) audit(req, BILL_SAY[b.op], b.p); return json(res, 200, { ok: !error, error });
    }
    if (on('POST', '/api/ai/set')) {
      if (b.op === 'key' || b.op === 'keyoff') { const c = auth.check(b.code, ip); if (c !== 200) return json(res, 200, { ok: false, error: c === 429 ? '错太多次了，15 分钟后再试' : '6 位数字不对，或者刚才用过了，等下一组' }); } // 密钥是钱：再要一次 6 位数字
      const { code, ...rest } = b; void code; const r = await game('/ai/set', rest); if (!r) return json(res, 200, { ok: false, error: '游戏服务器没有回应，再试一次' });
      if (r.ok && AI_SAY[b.op]) audit(req, AI_SAY[b.op], [b.p, b.id, b.k, b.month].filter((x) => typeof x === 'string').join(' ').slice(0, 80)); return json(res, 200, r); // 密钥不写进操作记录：上面这几样里没有它
    }
    if (on('POST', '/api/family')) {
      if (['key', 'off', 'del'].includes(b.op)) { const c = auth.check(b.code, ip); if (c !== 200) return json(res, 200, { ok: false, error: c === 429 ? '错太多次了，15 分钟后再试' : '6 位数字不对，或者刚才用过了，等下一组' }); }
      const { code, ...rest } = b; void code; const r = await game('/family/set', rest); if (!r) return json(res, 200, { ok: false, error: '游戏服务器没有回应，再试一次' });
      if (r.ok && r.gone) logins.dropFam(r.gone); // 删掉一家：它的登录记录一起删
      if (r.ok && FAM_SAY[b.op]) audit(req, FAM_SAY[b.op], `${r.name || ''}${b.op === 'until' || b.op === 'add' ? `，${Number(b.months) ? `${Number(b.months)} 个月` : '永久'}` : ''}`.slice(0, 40)); return json(res, 200, r); // 新密钥只给这一次，不写进操作记录
    }
    if (on('GET', '/api/works')) { const d = await game('/works'); return json(res, 200, d || { ok: false, why: GAME ? 'down' : 'off' }); }
    if (on('POST', '/api/works')) { const op = b.op === 'on' ? 'on' : 'off'; const r = await game('/works/set', { fam: String(b.fam || ''), id: String(b.id || ''), op }); if (r?.ok) audit(req, op === 'on' ? '放回了作品' : '收起了作品', String(b.id).slice(0, 24)); return json(res, 200, r || { ok: false }); }
    if (on('POST', '/api/switch')) { const r = await game('/switch/set', { k: String(b.k || ''), on: b.on === true }); if (r?.ok) audit(req, b.on === true ? '打开了游戏' : '收起了游戏', r.name); return json(res, 200, r || { ok: false }); }
    if (on('POST', '/api/look')) { audit(req, '看了家庭数据', String(b.name || '').slice(0, 20)); return json(res, 200, { ok: true }); }
    if (on('GET', '/api/audit')) return json(res, 200, { ok: true, list: auditList() });
    if (on('GET', '/api/account')) return json(res, 200, { ok: true, devices: auth.devices(me.id), codes: auth.codesLeft() });
    return json(res, 404, { ok: false });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { ok: false });

  if (p === '/wiki') { res.writeHead(302, { Location: '/wiki/', ...SAFE }); return res.end(); }
  if (p.startsWith('/wiki/')) {
    if (!me) { // 没登录：打开网页的送去登录页，要图、要文件的什么都不给
      if (/text\/html/.test(req.headers.accept || '')) { res.writeHead(302, { Location: '/#wiki', 'Cache-Control': 'no-store', ...SAFE }); return res.end(); }
      return json(res, 401, { ok: false });
    }
    if (!WIKI) return json(res, 404, { ok: false });
    const media = /\.(webp|jpe?g|png|gif|mp3|m4a|woff2|svg)$/.test(p);
    return file(req, res, WIKI, p.slice(6), { 'Content-Security-Policy': WIKI_CSP, 'Cache-Control': media ? 'private, max-age=86400' : 'private, no-cache' });
  }
  // 登录页、样式、图标：没有任何数据，谁都能打开
  return file(req, res, PUB, p, { 'Content-Security-Policy': CSP, 'X-Frame-Options': 'DENY', 'Cache-Control': 'no-cache' });
}

http.createServer((req, res) => {
  handle(req, res).catch((e) => { if (!e.busy) console.error('请求出错：', e); if (!res.headersSent) json(res, e.busy ? 503 : 500, { ok: false }); else res.destroy(); });
}).listen(PORT, HOST, () => console.log(`小园丁后台已启动：${URL0}${auth.ready() ? '' : '（还没绑定管理员：node admin/server.js --bind）'}`));
bill.start();
if (GAME) watch.start(Number(process.env.WATCH_MS) || undefined);
