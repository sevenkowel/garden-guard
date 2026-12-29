// 后台的登录（2026-12-29）：管理员密码 + 验证码 App 的 6 位数字（Microsoft Authenticator、Google Authenticator 都行，同一种标准 TOTP）
// 存在 auth.json 里的都是算过的：密码用 scrypt，备用码、登录着的设备只存指纹。验证码的种子没法只存指纹，所以这个文件只有后台程序自己能读
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const LOCK_N = 5; const LOCK_MS = 15 * 60_000;
const BIND_MS = 10 * 60_000;
const SHORT = 12 * 3600_000; const LONG = 30 * 864e5;
const sha = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

function base32(buf) { let bits = ''; for (const b of buf) bits += b.toString(2).padStart(8, '0'); return (bits.match(/.{1,5}/g) || []).map((x) => B32[parseInt(x.padEnd(5, '0'), 2)]).join(''); }
function unbase32(s) { const bits = [...s].map((c) => B32.indexOf(c).toString(2).padStart(5, '0')).join(''); return Buffer.from((bits.match(/.{8}/g) || []).map((x) => parseInt(x, 2))); }
function totp(secret, step) {
  const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac('sha1', unbase32(secret)).update(c).digest(); const o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
}
// 前后各放宽 30 秒（手机时间差一点也能用）；返回对上的是第几个 30 秒，没对上返回 0
function totpStep(secret, code, now) {
  const s = Math.floor(now / 30_000); let hit = 0;
  for (const k of [s - 1, s, s + 1]) if (same(totp(secret, k), code)) hit = k;
  return hit;
}
const scrypt = (pw, salt) => new Promise((ok, no) => { crypto.scrypt(pw.normalize('NFKC'), salt, 32, { N: 1 << 15, r: 8, p: 1, maxmem: 64 << 20 }, (e, k) => (e ? no(e) : ok(k.toString('hex')))); });

module.exports = function makeAuth(dir, clock = Date.now) {
  const FILE = path.join(dir, 'auth.json'); const BIND = path.join(dir, 'bind.json');
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const read = (f) => { let t; try { t = fs.readFileSync(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } return JSON.parse(t); };
  const write = (f, o) => { const tmp = `${f}.tmp`; fs.writeFileSync(tmp, JSON.stringify(o), { mode: 0o600 }); fs.renameSync(tmp, f); };
  let A = read(FILE); // { pw, salt, secret, step, codes: [], sessions: { 指纹: { at, seen, until, ua } } }
  const fails = new Map(); // 地址 → { n, until, at }
  const pending = new Map(); // 绑定链接的指纹 → 这次生成的验证码种子
  let busy = 0; // 同时最多算几个密码（scrypt 费内存，免得被人刷垮）

  const locked = (ip) => { const f = fails.get(ip); return !!f && f.until > clock(); };
  const miss = (ip) => {
    const now = clock(); if (fails.size > 5000) for (const [k, f] of fails) if (f.until < now && now - f.at > LOCK_MS) fails.delete(k);
    let f = fails.get(ip); if (!f || now - f.at > LOCK_MS) f = { n: 0, until: 0, at: now };
    f.n++; f.at = now; if (f.n >= LOCK_N) { f.n = 0; f.until = now + LOCK_MS; } fails.set(ip, f); return f.until > now;
  };
  const hash = async (pw, salt) => { if (busy >= 3) throw Object.assign(new Error('忙'), { busy: true }); busy++; try { return await scrypt(pw, salt); } finally { busy--; } };
  function open(ua, long) {
    const now = clock(); const token = crypto.randomBytes(32).toString('hex'); const life = long ? LONG : SHORT;
    for (const [k, s] of Object.entries(A.sessions)) if (s.until < now) delete A.sessions[k];
    A.sessions[sha(token)] = { at: now, seen: now, until: now + life, ua: String(ua || '').slice(0, 200) };
    write(FILE, A); return { token, age: life };
  }
  // 绑定链接还有没有效：文件是 --bind 那条命令写的，每次现读
  const bindOk = (token) => { let b = null; try { b = read(BIND); } catch { /* 坏了就当没有 */ } return !!b && b.until > clock() && same(sha(token), b.token); };

  return {
    ready: () => !!A,
    // 命令行用：生成一次性的绑定链接（10 分钟）。旧密码在真的绑好新的以前一直有效
    makeBind() { const t = crypto.randomBytes(24).toString('base64url'); write(BIND, { token: sha(t), until: clock() + BIND_MS }); return t; },
    bindStart(token, ip) {
      if (locked(ip)) return { status: 429 };
      if (!bindOk(token)) { miss(ip); return { status: 403 }; }
      const id = sha(token); if (!pending.has(id)) { pending.clear(); pending.set(id, base32(crypto.randomBytes(20))); }
      const secret = pending.get(id);
      return { status: 200, secret, uri: `otpauth://totp/${encodeURIComponent('小园丁后台')}:admin?secret=${secret}&issuer=${encodeURIComponent('小园丁后台')}` };
    },
    async bindFinish({ token, password, code }, ua, ip) {
      if (locked(ip)) return { status: 429 };
      const id = sha(token); const secret = pending.get(id);
      if (!bindOk(token) || !secret) { miss(ip); return { status: 403 }; }
      if (typeof password !== 'string' || password.length < 12 || password.length > 200) return { status: 400, error: '密码至少 12 位' };
      const step = totpStep(secret, String(code || ''), clock()); if (!step) return { status: 400, error: '6 位数字不对，看看手机上最新的那一组' };
      const salt = crypto.randomBytes(16).toString('hex'); const pw = await hash(password, salt);
      if (!pending.has(id)) return { status: 403 }; // 同一个链接同时点了两次：只算先到的
      pending.delete(id);
      const codes = Array.from({ length: 8 }, () => base32(crypto.randomBytes(10)).toLowerCase().slice(0, 12).replace(/(.{4})(?=.)/g, '$1-'));
      A = { pw, salt, secret, step, codes: codes.map((c) => sha(c.replaceAll('-', ''))), sessions: {} };
      const s = open(ua, false); fs.rmSync(BIND, { force: true });
      return { status: 200, codes, ...s };
    },
    async login({ password, code, long }, ua, ip) {
      if (!A) return { status: 409 };
      if (locked(ip)) return { status: 429 };
      const good = same(await hash(String(password || '').slice(0, 200), A.salt), A.pw);
      // 密码不对也照样往下算，回的话都一样：不告诉对方是哪一样错了
      const c = String(code || '').replace(/[\s-]/g, '').toLowerCase(); let backup = false; let okCode = false;
      if (/^\d{6}$/.test(c)) { const st = totpStep(A.secret, c, clock()); okCode = st > A.step; if (good && okCode) A.step = st; } // 同一组数字只能用一次
      else { const i = A.codes.indexOf(sha(c)); okCode = backup = i >= 0; if (good && okCode) A.codes.splice(i, 1); }
      if (!good || !okCode) return { status: miss(ip) ? 429 : 401, lockedNow: locked(ip) };
      fails.delete(ip);
      return { status: 200, backup, left: A.codes.length, ...open(ua, !!long) };
    },
    // 已经登录了，做要紧的事之前再要一次 6 位数字（不收备用码）
    check(code, ip) {
      if (!A) return 409; if (locked(ip)) return 429; const st = totpStep(A.secret, String(code || '').replace(/\s/g, ''), clock());
      if (!(st > A.step)) return miss(ip) ? 429 : 401; A.step = st; write(FILE, A); return 200;
    },
    session(token) {
      if (!A || !/^[a-f0-9]{64}$/.test(token || '')) return null;
      const id = sha(token); const s = A.sessions[id]; const now = clock(); if (!s || s.until < now) return null;
      if (now - s.seen > 10 * 60_000) { s.seen = now; write(FILE, A); }
      return { id, ...s };
    },
    devices: (mine) => Object.entries(A.sessions).filter(([, s]) => s.until > clock()).map(([id, s]) => ({ id: id.slice(0, 12), at: s.at, seen: s.seen, ua: s.ua, me: id === mine })).sort((a, b) => b.seen - a.seen),
    codesLeft: () => A.codes.length,
    logout(id) { delete A.sessions[id]; write(FILE, A); },
    logoutAll() { A.sessions = {}; write(FILE, A); },
  };
};
Object.assign(module.exports, { totp, base32 });
