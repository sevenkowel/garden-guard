// 有哪几个家庭、各自的密钥管到什么时候（2026-12-29，方案第 4 步）。名单在数据目录的 families.json，后台「家庭」页改
// 我家（home）不在名单里也永远在：密钥是服务器设置里的 FAMILY_KEY，永久有效；存档就在数据目录里，没有搬过地方，换回旧版程序照样能用
// 别的家各一个文件夹 families/<编号>/。只存密钥的指纹：新密钥只在生成那一次给出来，忘了就换一把
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DAY = 864e5; const HOLD = 30; const MAX = 30; // 停用满几天才能删；最多几家
const sha = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'; // 去掉 i l o 0 1，抄的时候不会认错
const plain = (k) => String(k).toLowerCase().replace(/[\s-]+/g, ''); // 大小写、横线、空格抄错了也认
const newKey = () => Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join('')).join('-');
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]+/g, ' ').trim().slice(0, n);

// 从 from 起过 n 个月，算到那天夜里 12 点前；1 月 31 日过一个月是 2 月最后一天
function addMonths(from, n) {
  const d = new Date(from); const day = d.getDate(); d.setHours(23, 59, 59, 0); d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return d.getTime();
}

module.exports = function makeFamilies({ dataDir, homeKey = '', clock = Date.now }) {
  const FILE = path.join(dataDir, 'families.json'); let D = { home: {}, list: [] };
  try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (!Array.isArray(o.list)) throw new Error('样子不对'); D = { home: {}, ...o }; } catch (e) {
    // 读坏了：别家先进不来，但是绝不拿空名单盖掉它
    if (e.code !== 'ENOENT') { console.error('⚠️ families.json 读不了，别的家庭先进不来：', e.message); try { fs.copyFileSync(FILE, `${FILE}.bad-${clock()}`); } catch { /* 留不下就算了 */ } D.broken = true; }
  }
  const save = () => { fs.writeFileSync(`${FILE}.tmp`, JSON.stringify({ home: D.home, list: D.list }), { mode: 0o600 }); fs.renameSync(`${FILE}.tmp`, FILE); };
  const home = { id: 'home', until: 0, off: 0, get name() { return D.home.name || '我家'; } }; const homeSha = homeKey && sha(homeKey);
  // 我家的通行证算法和以前一样，设备不用重新登录
  const homeSession = homeKey ? crypto.createHmac('sha256', homeKey).update('garden-guard-session-v1').digest('hex') : '';
  const sessionOf = (f) => crypto.createHmac('sha256', f.key).update(`garden-guard-session-v1:${f.id}`).digest('hex');
  const get = (id) => (id === 'home' ? home : D.list.find((f) => f.id === id));
  const left = (f) => (f.until ? Math.ceil((f.until - clock()) / DAY) : null); // 还剩几天；永久是 null

  const OPS = {
    add({ name, months }) {
      if (!homeKey) return '要先给自己家设密钥，才能开别的家'; name = text(name, 12); if (!name) return '给这家起个名字'; if (D.list.length >= MAX) return `最多 ${MAX} 家`;
      if (D.list.some((f) => f.name === name) || name === home.name) return '已经有同名的了'; const m = monthsOf(months); if (m === null) return '选一下能用多久';
      const key = newKey(); const f = { id: `f${crypto.randomBytes(5).toString('hex')}`, name, made: clock(), key: sha(plain(key)), keyAt: clock(), until: m ? addMonths(clock(), m) : 0, off: 0, ai: 0 }; D.list.push(f); save(); return { key, name };
    },
    name({ id, name }) { const f = get(id); name = text(name, 12); if (!f || !name) return '给这家起个名字'; if ([home, ...D.list].some((x) => x.id !== id && x.name === name)) return '已经有同名的了'; if (id === 'home') D.home.name = name; else f.name = name; save(); return { name }; },
    key({ id }) { const f = D.list.find((x) => x.id === id); if (!f) return '我家的密钥在服务器设置里，后台换不了'; const key = newKey(); f.key = sha(plain(key)); f.keyAt = clock(); save(); return { key, name: f.name }; },
    // 续：没到期的从到期那天往后加，到期了的从今天算；0 = 改成永久
    until({ id, months }) { const f = D.list.find((x) => x.id === id); if (!f) return '我家的密钥一直有效，不用设'; const m = monthsOf(months); if (m === null) return '选一下能用多久'; f.until = m ? addMonths(Math.max(clock(), f.until || 0), m) : 0; save(); return { name: f.name }; },
    ai({ id, yuan }) { const f = D.list.find((x) => x.id === id); const n = Number(yuan); if (!f) return '我家的 AI 预算在「费用」页设'; if (!Number.isFinite(n) || n < 0 || n > 1000) return '填 0 到 1000 的数字，0 就是不开'; f.ai = Math.round(n * 100) / 100; save(); return { name: f.name }; },
    off({ id }) { const f = D.list.find((x) => x.id === id); if (!f) return '自己家不能停用'; if (!f.off) { f.off = clock(); save(); } return { name: f.name }; },
    on({ id }) { const f = D.list.find((x) => x.id === id); if (!f) return '没有这一家'; f.off = 0; save(); return { name: f.name }; },
    // 真的删：停用满 30 天才行；先压一份存档放进 gone/（跟着每天的备份走），再删文件夹
    del({ id }) {
      const f = D.list.find((x) => x.id === id); if (!f) return '自己家不能删'; if (!f.off || clock() - f.off < HOLD * DAY) return `停用满 ${HOLD} 天才能删`;
      const dir = dirOf(id); const from = path.join(dir, 'state.json'); if (fs.existsSync(from)) { const to = path.join(dataDir, 'gone'); fs.mkdirSync(to, { recursive: true, mode: 0o700 }); fs.writeFileSync(path.join(to, `${id}-${new Date(clock()).toISOString().slice(0, 10)}.json.gz`), require('zlib').gzipSync(fs.readFileSync(from)), { mode: 0o600 }); }
      D.list = D.list.filter((x) => x.id !== id); save(); fs.rmSync(dir, { recursive: true, force: true }); return { name: f.name, gone: id };
    },
  };
  function monthsOf(v) { const n = Number(v); return v !== '' && v != null && Number.isInteger(n) && n >= 0 && n <= 24 ? n : null; }
  function dirOf(id) { return id === 'home' ? dataDir : path.join(dataDir, 'families', id); }

  return {
    home, get, dirOf, list: () => [home, ...D.list], digest: sha, left, broken: () => !!D.broken,
    byKey(k) { if (homeSha && same(sha(k), homeSha)) return home; const h = sha(plain(k)); let hit = null; for (const f of D.list) if (same(f.key, h)) hit = f; return hit; },
    bySession(t) { if (homeSession && same(t, homeSession)) return home; let hit = null; for (const f of D.list) if (same(sessionOf(f), t)) hit = f; return hit; },
    session: (id) => (id === 'home' ? homeSession : sessionOf(get(id))),
    shut(f) { if (f.off) return { code: 'off', error: '这个家庭停用了，要用的话找管理员' }; if (f.until && clock() > f.until) return { code: 'expired', error: '家庭密钥到期了，找管理员续一下。记录都还在' }; return null; },
    cap: (id) => (id === 'home' ? null : get(id)?.ai || 0),
    set(b) { if (D.broken) return '家庭名单读坏了，先别改，要查一下 families.json'; const f = b && Object.hasOwn(OPS, b.op) && OPS[b.op]; return f ? f(b) : '不认识的操作'; },
    // 快到期、已经到期的，值班要提醒
    due: (days = 7) => D.list.filter((f) => !f.off && f.until && left(f) <= days).map((f) => ({ id: f.id, name: f.name, days: left(f) })),
  };
};
Object.assign(module.exports, { addMonths, HOLD });
