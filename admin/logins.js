// 登录记录（2027-01-02，TAI-130）：哪台设备、什么时候、从哪个网络地址来过。默认关着（login.json 的 on），主人在后台输验证码才能打开
// 存在后台自己的文件夹，不存游戏那边：那边每天整个拉回电脑备份，IP 进了备份就删不掉
//   logins/年-月.json 每次来访一条；logins/check.json 每天删完重新读一遍，最老的是哪天；devices.json 设备名单（没有 IP）
// 留一年：每天凌晨 4 点以后删满 364 天的（差一天留给「一天只删一次」，这样什么时候看都不超过 365 天）
const fs = require('fs');
const path = require('path');

const MIN = 60_000; const DAY = 864e5; const GAP = 30 * MIN; const KEEP = 364; const TOP = 365;
const monthOf = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 7); const startOf = (m) => Date.parse(`${m}-01T00:00:00+08:00`);
const nightOf = (t) => Math.floor((t + 4 * 3600e3) / DAY); // 北京时间凌晨 4 点换一天
const num = (x) => typeof x === 'number' && Number.isFinite(x);
const isRow = (r) => !!r && typeof r === 'object' && num(r.from) && num(r.to) && typeof r.fam === 'string' && Array.isArray(r.ip) && Array.isArray(r.kids);

/** also：跟着一起按一年删的别处（操作记录、值班日志里也有 IP），给一个「这一刻以前的都删」 */
module.exports = function makeLogins({ dir, clock = Date.now, also = () => {} }) {
  const DIR = path.join(dir, 'logins'); const at = (f) => path.join(DIR, f);
  const put = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 }); fs.writeFileSync(`${f}.tmp`, JSON.stringify(o), { mode: 0o600 }); fs.renameSync(`${f}.tmp`, f); };
  const files = () => { try { return fs.readdirSync(DIR); } catch { return []; } }; const months = () => files().filter((f) => /^\d{4}-\d\d\.json$/.test(f)).map((f) => f.slice(0, 7)).sort();
  function load(f, good, empty) {
    let s; try { s = fs.readFileSync(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return empty; throw e; }
    try { const o = JSON.parse(s); if (good(o)) return o; } catch { /* 坏了，往下走 */ }
    console.warn(`⚠️ ${path.basename(f)} 读坏了，改名留着，重新开始记`); fs.renameSync(f, `${f}.bad`); return empty;
  }
  const rowsIn = (m) => load(at(`${m}.json`), (o) => Array.isArray(o?.rows) && o.rows.every(isRow), { rows: [] }).rows;
  const SET = path.join(dir, 'login.json'); const DEV = path.join(dir, 'devices.json');
  let on = false; try { on = JSON.parse(fs.readFileSync(SET, 'utf8')).on === true; } catch { /* 没有、读坏了：都当关着 */ }
  const D = load(DEV, (o) => o?.list && typeof o.list === 'object' && !Array.isArray(o.list), { v: 1, boot: '', no: 0, list: {} });
  let C = load(at('check.json'), (o) => num(o?.at), null); let gen = 0; let back = false; let failed = ''; const cache = new Map(); // 最近两个月的留在内存里，别的用到才读
  const month = (m) => { if (!cache.has(m)) { cache.set(m, rowsIn(m)); for (const k of [...cache.keys()].sort().slice(0, -3)) cache.delete(k); } return cache.get(m); };

  // 删完不算，重新从硬盘读一遍才算：最老的一条是哪天、一共几条
  function check(now) {
    let old = 0; let n = 0; for (const m of months()) for (const r of rowsIn(m)) { n++; if (!old || r.from < old) old = r.from; }
    for (const f of files()) if (f.endsWith('.bad')) { const t = startOf(f.slice(0, 7)); if (t && (!old || t < old)) old = t; } // 坏的那份里也有 IP，当成月初算
    C = { at: now, old, n }; put(at('check.json'), C);
  }
  // keep(一行) 回 false 的删掉；一个月删空了，文件也删
  function drop(keep) {
    gen++; cache.clear(); for (const m of months()) { const a = rowsIn(m); const b = a.filter(keep); if (b.length === a.length && a.length) continue; if (b.length) put(at(`${m}.json`), { v: 1, rows: b }); else fs.rmSync(at(`${m}.json`), { force: true }); }
    for (const f of files()) if (f.endsWith('.tmp')) fs.rmSync(at(f), { force: true });
  }
  function tidy(now) {
    if (C && now < C.at - 10 * MIN) { if (!back) console.warn('⚠️ 服务器的钟往回跳了，登录记录先不删'); back = true; return; } back = false; const cut = now - KEEP * DAY;
    drop((r) => r.from > cut); for (const f of files()) if (f.endsWith('.bad') && !(startOf(f.slice(0, 7)) > cut)) fs.rmSync(at(f), { force: true });
    let cutDev = false; for (const [k, d] of Object.entries(D.list)) if (d.last <= cut) { delete D.list[k]; cutDev = true; } if (cutDev) put(DEV, D);
    also(cut); check(now);
  }
  const due = (now) => !C || nightOf(C.at) !== nightOf(now);
  function take(l) {
    const touched = new Set();
    for (const x of l) {
      if (!isRow(x)) continue; const who = (r) => r.fam === x.fam && (x.dv ? r.dv === x.dv : !r.dv && r.os === x.os && r.ip.join() === x.ip.join());
      let hit = null; let m = ''; for (const k of [monthOf(x.from), monthOf(x.from - 2 * DAY)]) { hit = month(k).findLast((r) => who(r) && x.from - r.to <= GAP && r.from - x.to <= GAP); if (hit) { m = k; break; } }
      if (hit) { hit.from = Math.min(hit.from, x.from); hit.to = Math.max(hit.to, x.to); hit.os = x.os || hit.os; hit.v = x.v || hit.v; hit.ip = [...new Set([...hit.ip, ...x.ip])].slice(0, 8); hit.kids = [...new Set([...hit.kids, ...x.kids])].slice(0, 12); } else {
        m = monthOf(x.from); month(m).push({ fam: x.fam, dv: x.dv, os: x.os, v: x.v, ip: x.ip, kids: x.kids, from: x.from, to: x.to }); }
      touched.add(m); if (!x.dv) continue; // 老版本不带编号，认不准是哪台，不进名单
      const k = `${x.fam}|${x.dv}`; const d = (D.list[k] ||= { fam: x.fam, dv: x.dv, name: '', ok: 0, first: x.from }); d.os = x.os || d.os || ''; d.v = x.v || d.v || ''; d.last = Math.max(d.last || 0, x.to);
    }
    for (const m of touched) put(at(`${m}.json`), { v: 1, rows: month(m) });
  }
  const strange = () => Object.values(D.list).filter((d) => !d.ok).length;
  const OPS = {
    on() { on = true; put(SET, { on, at: clock() }); }, off() { on = false; put(SET, { on, at: clock() }); },
    clear({ fam }) { if (typeof fam !== 'string' || !fam) return '没说是哪一家'; dropFam(fam); }, // 别家来要求删
    wipe() { drop(() => false); for (const f of files()) if (f.endsWith('.bad')) fs.rmSync(at(f), { force: true }); D.list = {}; put(DEV, D); check(clock()); },
  };
  function dropFam(fam) { drop((r) => r.fam !== fam); for (const k of Object.keys(D.list)) if (D.list[k].fam === fam) delete D.list[k]; put(DEV, D); if (C) check(Math.max(clock(), C.at)); }
  return {
    on: () => on, dropFam,
    /** 值班每分钟叫一次：先删到期的，再收新的。收好了才告诉游戏那边可以扔 */
    async tick(game) {
      const now = clock(); try { if (due(now)) tidy(now); failed = ''; } catch (e) { failed = e.message; console.error('登录记录没删成：', e.message); }
      const g = gen; const r = await game('/seen/take', { on, boot: D.boot, no: D.no }); if (!on || g !== gen || r?.on !== true || !Array.isArray(r.list)) return; // 等的时候主人关掉了、删了：这一批不要
      if (r.list.length || r.boot !== D.boot) { take(r.list); D.boot = r.boot; D.no = r.no; put(DEV, D); }
    },
    warn() {
      const now = clock(); const L = []; const any = on || (C?.n || 0) > 0;
      if (back) L.push(['login:clock', '服务器的钟往回跳了，登录记录先不自动删，要看一眼']); if (failed || (any && (!C || now - C.at > 26 * 3600e3))) L.push(['login:check', '登录记录超过一天没有核对过有没有按时删']);
      if (C?.old && now - C.old > TOP * DAY) L.push(['login:old', '登录记录里有超过一年的没删掉']); if (on && strange()) L.push(['login:new', `有 ${strange()} 台没见过的设备`, 1, { n: strange() }]); return L;
    },
    /** 认识（1）、不认识（-1）、起名字 */
    device({ id, ok, name }) { const d = typeof id === 'string' && Object.hasOwn(D.list, id) ? D.list[id] : null; if (!d) return '没有这台设备'; if (ok !== undefined) { if (ok !== 1 && ok !== -1) return '选认识还是不认识'; d.ok = ok; } if (name !== undefined) d.name = String(name).replace(/[\u0000-\u001f<>]+/g, ' ').trim().slice(0, 12); put(DEV, D); return ''; },
    set(b) { return Object.hasOwn(OPS, b.op) ? OPS[b.op](b) || '' : '不认识的操作'; },
    read({ fam, from, to } = {}) {
      const now = clock(); to = num(to) ? to : now; from = num(from) ? from : to - 30 * DAY; const mine = (x) => !fam || x.fam === fam; const rows = months().filter((m) => m >= monthOf(from) && m <= monthOf(to)).flatMap((m) => rowsIn(m)).filter((r) => mine(r) && r.from >= from && r.from <= to).sort((a, b) => b.from - a.from);
      return { on, from, to, n: rows.length, rows: rows.slice(0, 2000), devices: Object.entries(D.list).filter(([, d]) => mine(d)).map(([id, d]) => ({ id, ...d })), check: C };
    },
  };
};
