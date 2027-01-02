// 使用统计存哪、怎么收（2026-12-29）：客户端 public/js/usage.js 每 5 分钟传来一批，加进 <数据目录>/use.json，和孩子的存档 state.json 分开
// 只收「次数、秒数、哪个报错」；名字不像页面名的、数字离谱的一律不要。留 90 天。给管理后台看（admin-data.js）
const fs = require('fs');
const path = require('path');

const DAYS = 90; const ERRS = 200; const IDS = 500;
const NAME = /^(?!__)[\w:/.-]{1,40}$/; const DAY = /^\d{4}-\d\d-\d\d$/;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const n0 = (v, top) => (Number.isFinite(v) && v > 0 ? Math.min(top, Math.round(v)) : 0);
const dayOf = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10); // 北京时间的哪一天
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);

module.exports = function makeUse(dataDir, clock = Date.now) {
  const FILE = path.join(dataDir, 'use.json'); let D = null; let writing = null; let again = false;
  const empty = () => ({ ids: [], days: {}, err: {} });
  function get() {
    if (D) return D;
    try { D = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { console.warn('⚠️ 使用统计读不了，留一份再重新开始：', e.message); try { fs.renameSync(FILE, `${FILE}.bad`); } catch { /* 留不下就算了 */ } } }
    if (!D || !D.days || !D.err || !Array.isArray(D.ids)) D = empty(); return D;
  }
  async function save() {
    if (writing) { again = true; return writing; }
    writing = (async () => { do { again = false; await fs.promises.writeFile(`${FILE}.tmp`, JSON.stringify(D)); await fs.promises.rename(`${FILE}.tmp`, FILE); } while (again); })().finally(() => { writing = null; });
    return writing;
  }
  function addErr({ m, s = '', at = '', n = 1, t }, from) {
    const d = get(); const now = clock(); m = text(m, 160); if (!m) return; s = text(s, 300); const k = `${m}|${s.slice(0, 80)}`; const last = Math.min(now, n0(t, now) || now);
    const r = d.err[k] && Object.hasOwn(d.err, k) ? d.err[k] : (d.err[k] = { m, s, n: 0, first: last, last }); // 前面带内容，不会和 __proto__ 撞名
    const more = n0(n, 1000) || 1; const day = dayOf(last); r.d ||= {}; r.v ||= {}; if (last > now - DAYS * 864e5) r.d[day] = (r.d[day] || 0) + more; // 哪一天几次、哪个版本几次（2027-01-02 起才有）
    const ver = text(from, 40); r.v[ver] = (r.v[ver] || 0) + more; const vs = Object.keys(r.v); if (vs.length > 12) delete r.v[vs[0]]; trim(now);
    r.n += more; r.first = Math.min(r.first, last); r.last = Math.max(r.last, last); r.at = text(at, 40); r.from = text(from, 40);
    const all = Object.keys(d.err); if (all.length > ERRS) for (const x of all.sort((a, b) => d.err[a].last - d.err[b].last).slice(0, all.length - ERRS)) delete d.err[x];
  }
  // 每条错里 90 天以前的日子删掉；一天查一次就够
  let trimmed = ''; function trim(now) { const day = dayOf(now); if (trimmed === day) return; trimmed = day; const old = dayOf(now - DAYS * 864e5); for (const r of Object.values(D.err)) for (const d of Object.keys(r.d || {})) if (d <= old) delete r.d[d]; }
  return {
    get,
    // 返回 false：这一批不对，不收
    async add(b) {
      if (!b || typeof b.id !== 'string' || !/^\w{6,40}$/.test(b.id)) return false; const d = get(); if (d.ids.includes(b.id)) return true; // 上次收了、回话没送到
      const now = clock(); const from = `${b.pf === 'mini' ? '小程序' : '网页'} ${text(b.v, 12)}`; let left = 2000;
      for (const [day, kids] of Object.entries(obj(b.days))) {
        const ago = (now - Date.parse(`${day}T00:00:00Z`)) / 864e5; if (!DAY.test(day) || !(ago > -2 && ago < 20)) continue;
        for (const [kid, x] of Object.entries(obj(kids)).slice(0, 10)) {
          if (!NAME.test(kid)) continue;
          for (const kind of ['p', 'g']) for (const [key, v] of Object.entries(obj(obj(x)[kind]))) {
            if (!NAME.test(key) || !Array.isArray(v) || left-- < 0) continue;
            const to = (((d.days[day] ||= {})[kid] ||= { p: {}, g: {} })[kind][key] ||= kind === 'g' ? [0, 0, 0] : [0, 0]);
            to[0] += n0(v[0], 2000); to[1] += n0(v[1], 86400); if (kind === 'g') to[2] += n0(v[2], 2000);
          }
        }
      }
      for (const e of (Array.isArray(b.err) ? b.err : []).slice(0, 20)) if (e && typeof e === 'object') addErr(e, from);
      d.ids.push(b.id); if (d.ids.length > IDS) d.ids.splice(0, d.ids.length - IDS);
      const old = Object.keys(d.days).sort(); for (const x of old.slice(0, Math.max(0, old.length - DAYS))) delete d.days[x];
      trim(now); await save(); return true;
    },
    // 服务器自己出的错也放一起
    oops(e) { try { addErr({ m: e?.message || e, s: String(e?.stack || '').split('\n').slice(1, 4).map((l) => l.trim().replace(/\(?\/[^\s:]*\//g, '')).join(' ← ') }, '服务器'); save().catch(() => {}); } catch { /* 记不上就算了 */ } },
  };
};
