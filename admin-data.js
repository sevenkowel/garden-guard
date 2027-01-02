// 给管理后台（admin/）看的数字（2026-12-29，方案见 docs/design/2026-12-29-管理后台、拍题讲解和我的创作方案.md）
// 走一个只在这台机器里能连的通道（unix socket，环境变量 ADMIN_SOCK），外网、Caddy 都碰不到；没设 ADMIN_SOCK 就不开
// 只给数出来的东西：时长、次数、对几题。孩子写的字（悄悄话、坦白、心愿、备注、错题原文）从这里就不往外给，后台想看也没有
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const DAYS = 90;
// 和 public/js/data.js 的 PLAYS 一样（test-admin.mjs 会对）
const PLAY_NAME = { battle: '每日对战', dig: '青青世界', adventure: '冒险', raid: '花园行动', dungeon: '地下城', dun: '雾海传说', chess: '棋局', tale: '木剑传说', evo: '万象进化', mini: '小游戏屋', make: '我的创作', other: '其它游戏' };
const SUBJ = { math: '数学', eng: '英语', chn: '语文' };
const subjOf = (e) => SUBJ[e.subj] || (String(e.label || '').match(/^课堂·(数学|英语|语文)/) || [])[1] || '综合';
const num = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);
const plus = (o, k, n) => { o[k] = (o[k] || 0) + n; };

// 最近 n 天的日期，从早到晚；today 是 '2026-12-29' 这种
function lastDays(today, n) {
  const t = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: n }, (_, i) => new Date(t - (n - 1 - i) * 864e5).toISOString().slice(0, 10));
}

function family(state, today, n = DAYS) {
  const events = (Array.isArray(state.events) ? state.events : []).filter((e) => e && typeof e === 'object');
  const days = lastDays(today, n); const at = new Map(days.map((d, i) => [d, i]));
  // 撤销过的不算（撤销本身又被撤销的，等于没撤）；家长说「这次不算」的也不算
  const offUndo = new Set(events.filter((e) => e.type === 'undo').map((e) => e.ref));
  const off = new Set(events.filter((e) => (e.type === 'undo' || e.type === 'reject') && !offUndo.has(e.id)).map((e) => e.ref));
  const kids = new Map();
  const blank = () => days.map((day) => ({ day, play: {}, lessons: 0, subj: {}, tasks: 0, battles: 0 }));
  const kidOf = (id) => {
    if (!kids.has(id)) {
      const p = state.kids?.[id] || (id === 'k1' ? state.profile : null) || {};
      kids.set(id, { id, name: String(p.nickname || id).slice(0, 20), grade: String(p.grade || '').slice(0, 12), lastAt: 0, days: blank(), avatar: /^\w{1,30}$/.test(p.avatar || '') ? p.avatar : '' }); // avatar：孩子自己选的头像，是一株植物的代号
    }
    return kids.get(id);
  };
  for (const id of Object.keys(state.kids || {})) kidOf(id);
  for (const e of events) {
    const k = kidOf(String(e.kid || 'k1'));
    if (e.ts > k.lastAt) k.lastAt = e.ts;
    const i = at.get(e.day); if (i === undefined || off.has(e.id)) continue;
    const d = k.days[i];
    if (e.type === 'play') plus(d.play, PLAY_NAME[e.mode] ? e.mode : 'other', num(e.sec));
    else if (e.type === 'battle') d.battles++;
    else if (e.type === 'task') d.tasks++;
    else if (e.type === 'lesson' && num(e.total) > 0) {
      d.lessons++;
      const s = (d.subj[subjOf(e)] ||= { right: 0, total: 0 });
      s.total += num(e.total); s.right += Math.min(num(e.correct), num(e.total));
    }
  }
  const list = [...kids.values()];
  return { kids: list, records: events.length, lastAt: Math.max(0, ...list.map((k) => k.lastAt)) };
}

// 使用统计：哪个游戏、哪一页打开几次、玩多久、是不是很快就走，哪个单元错得多。最近 90 天，后台自己切成 7 天、30 天、和上一段比
// 时长从孩子的存档里算（老数据也有）；打开次数、很快就走的次数从 use.json 来，这个功能上线那天才开始有
function stats(state, use, today, n = DAYS) {
  const days = lastDays(today, n); const at = new Map(days.map((d, i) => [d, i])); const names = { ...PLAY_NAME }; const kids = {}; const units = {};
  for (const [id, p] of Object.entries(state.kids || {})) kids[id] = String(p?.nickname || id).slice(0, 20);
  const list = days.map((day) => ({ day, kids: {} })); const of = (i, kid) => (list[i].kids[kid] ||= { sec: {}, unit: {}, lessons: 0, p: {}, g: {} });
  const events = (Array.isArray(state.events) ? state.events : []).filter((e) => e && typeof e === 'object');
  for (const e of events) {
    const i = at.get(e.day); if (i === undefined) continue; const kid = String(e.kid || 'k1'); kids[kid] ||= kid;
    if (e.type === 'play') { const m = PLAY_NAME[e.mode] ? e.mode : 'other'; const k = e.sub ? `${m}:${e.sub}` : m; if (e.sub) names[k] = String(e.name || e.sub).slice(0, 12); plus(of(i, kid).sec, k, num(e.sec)); }
    // 试卷是家长传的，名字不往外给；复习、擂台、花园行动混着好几科，看不出是哪个单元
    else if (e.type === 'lesson' && num(e.total) > 0) { const d = of(i, kid); d.lessons++; if (!e.paper && !e.side && !e.review && !e.raid && e.unit) { units[e.unit] = String(e.label || e.unit).replace(/^课堂·/, '').slice(0, 30); const u = (d.unit[e.unit] ||= [0, 0]); u[1] += num(e.total); u[0] += Math.min(num(e.correct), num(e.total)); } }
  }
  for (const [day, ks] of Object.entries(use.days || {})) { const i = at.get(day); if (i !== undefined) for (const [kid, x] of Object.entries(ks)) { kids[kid] ||= kid; Object.assign(of(i, kid), { p: x.p, g: x.g }); } }
  return { today, since: Object.keys(use.days || {}).sort()[0] || '', names, units, kids, days: list, errors: errors(use) };
}
const errors = (use) => Object.entries(use.err || {}).map(([id, e]) => ({ id, ...e })).sort((a, b) => b.last - a.last).slice(0, 100);

function health({ dataDir, backupDir, publicDir, startedAt, sync, getState }) {
  const out = { startedAt, sync, lastEvent: 0, version: '', backupAt: 0, backups: 0, mem: { used: 1 - os.freemem() / os.totalmem(), rss: process.memoryUsage().rss }, disk: null };
  try { out.version = (fs.readFileSync(path.join(publicDir, 'sw.js'), 'utf8').match(/garden-guard-(v\d+)/) || [])[1] || ''; } catch { /* 读不到就空着 */ }
  try {
    const f = fs.readdirSync(backupDir).filter((x) => x.endsWith('.json')).sort(); out.backups = f.length;
    if (f.length) out.backupAt = fs.statSync(path.join(backupDir, f.at(-1))).mtimeMs;
  } catch { /* 同上 */ }
  try { const s = fs.statfsSync(dataDir); out.disk = { used: 1 - s.bavail / s.blocks, free: s.bavail * s.bsize }; } catch { /* 同上 */ }
  try { for (const e of getState?.().events || []) if (e?.ts > out.lastEvent && e.ts <= Date.now()) out.lastEvent = e.ts; } catch { /* 数据读不了：同步那一行会报 */ }
  return out;
}

// opt：{ sock, fams（families.js）, homeOf（编号 → 那一家的存档和统计）, forget, today, hub（ai-hub.js）, ...health 要的 }
function listen(opt) {
  try { fs.unlinkSync(opt.sock); } catch { /* 上次没关干净留下的，没有就算了 */ }
  const got = (req) => new Promise((ok, no) => { let s = ''; req.setEncoding('utf8'); req.on('data', (c) => { s += c; if (s.length > 2e6) { no(new Error('太大')); req.destroy(); } }); req.on('end', () => { try { ok(JSON.parse(s)); } catch (e) { no(e); } }); req.on('error', no); });
  const stateOf = (id) => opt.homeOf(id).store.get(); const F = opt.fams; const useOf = (id) => opt.homeOf(id).use.get();
  const one = (f) => ({ id: f.id, name: f.name, until: f.until || 0, off: f.off || 0, made: f.made || 0, shut: F.shut(f)?.code || '', left: F.left(f), ai: f.id === 'home' ? null : f.ai || 0, spent: opt.hub.famSpent(f.id), ...family(stateOf(f.id), opt.today()) });
  // 报错几家合在一起看；备份看最落后的那一家
  const allErrors = () => { const o = new Map(); for (const f of F.list()) for (const e of errors(useOf(f.id))) { const x = o.get(e.id); if (!x) o.set(e.id, { ...e, d: { ...e.d }, v: { ...e.v } }); else { x.n += e.n; for (const k of ['d', 'v']) for (const [a, n] of Object.entries(e[k] || {})) plus(x[k], a, n); x.first = Math.min(x.first, e.first); if (e.last > x.last) { x.last = e.last; x.at = e.at; x.from = e.from; } } } return [...o.values()].sort((a, b) => b.last - a.last).slice(0, 100); };
  // 主人的电脑把备份拉回去以后来报一声（deploy/pull-backup.sh）：什么时候、多大、存档读不读得开。读坏了就重新开始记
  const TOLD = path.join(opt.dataDir, 'backup-told.json'); const told = () => { try { const l = JSON.parse(fs.readFileSync(TOLD, 'utf8')); return Array.isArray(l) ? l : []; } catch { return []; } };
  const tell = (b) => { if (!b || !Number.isFinite(b.kb) || b.kb < 0) return false; const l = [...told(), { ts: Date.now(), kb: Math.round(b.kb), ok: typeof b.ok === 'boolean' ? b.ok : null }].slice(-400); fs.writeFileSync(`${TOLD}.tmp`, JSON.stringify(l), { mode: 0o600 }); fs.renameSync(`${TOLD}.tmp`, TOLD); return true; };
  // 只有值班那一问才带的：处理器忙不忙、最近每分钟的访问、备份拉没拉到
  const more = () => { const o = { told: told().slice(-30) }; try { o.cpu = { load: os.loadavg()[0], n: os.cpus().length }; } catch { /* 量不到就不给 */ } if (opt.meter) o.meter = opt.meter.take(); return o; };
  // 大屏的「这会儿」（pulse.js）：后台最多 4 秒要一次。只抄内存里的数，不翻记录，孩子在玩的时候也不费力气
  const kidName = (f, k) => { const s = stateOf(f); return String(s.kids?.[k]?.nickname || (k === 'k1' && s.profile?.nickname) || k).slice(0, 20); };
  const pulse = () => { const x = opt.pulse ? opt.pulse.take() : { since: 0, total: 0, hits: [], feed: [], ses: [] }; const names = {}; for (const e of [...x.feed, ...x.ses]) names[`${e.f}/${e.kid}`] ||= kidName(e.f, e.kid); const o = { now: Date.now(), startedAt: opt.startedAt, sync: opt.sync, mem: 1 - os.freemem() / os.totalmem(), names, ...x }; try { o.cpu = os.loadavg()[0] / os.cpus().length; } catch { /* 量不到就不给 */ } return o; };
  // 服务器上自己存的备份：哪天、多大（我家的）。文件名就是日期，只看名单和大小，不打开
  const copies = () => { const dir = opt.homeOf('home').store.backupDir; try { return fs.readdirSync(dir).filter((x) => x.endsWith('.json')).map((x) => { const s = fs.statSync(path.join(dir, x)); return { day: x.slice(0, 10), ts: Math.round(s.mtimeMs), kb: Math.round(s.size / 1024) }; }).sort((a, b) => a.day.localeCompare(b.day)).slice(-60); } catch { return []; } };
  const allHealth = () => { const list = F.list().map((f) => { const s = opt.homeOf(f.id).store; return health({ ...opt, getState: s.get, backupDir: s.backupDir }); }); return list.reduce((a, b) => (b.lastEvent - b.backupAt > a.lastEvent - a.backupAt && b.lastEvent > b.backupAt + 864e5 ? { ...a, lastEvent: b.lastEvent, backupAt: b.backupAt } : a)); };
  const srv = http.createServer(async (req, res) => {
    let status = 200; let body;
    try {
      if (req.method === 'GET' && req.url === '/overview') body = { ok: true, today: opt.today(), plays: PLAY_NAME, families: F.list().map(one), health: allHealth() };
      else if (req.method === 'GET' && req.url === '/health') body = { ok: true, names: PLAY_NAME, health: { ...allHealth(), ...more() }, errors: allErrors(), ai: opt.hub.alarm(), fams: F.due(), famsBad: F.broken(), sw: opt.sw.view() };
      else if (req.method === 'GET' && req.url === '/pulse') body = { ok: true, ...pulse() };
      else if (req.method === 'GET' && req.url === '/copies') body = { ok: true, list: copies() };
      else if (req.method === 'GET' && req.url === '/ai') { await opt.hub.balance(); body = { ok: true, ...opt.hub.view() }; } // 里面只有密钥的后 4 位
      else if (req.method === 'POST' && req.url === '/ai/set') { const error = await opt.hub.set(await got(req)); body = { ok: !error, error }; }
      else if (req.method === 'POST' && req.url === '/ai/take') body = { ok: true, n: opt.hub.take(await got(req)) };
      else if (req.method === 'POST' && req.url === '/seen/take' && opt.seen) body = { ok: true, ...opt.seen.take(await got(req)) }; // 哪台设备来过（seen.js）：顺便告诉这边开没开
      else if (req.method === 'POST' && req.url === '/backup/told') body = { ok: tell(await got(req)) };
      else if (req.method === 'GET' && /^\/stats(\?fam=\w{1,16})?$/.test(req.url)) { const id = req.url.split('=')[1] || 'home'; body = F.get(id) ? { ok: true, fam: id, fams: F.list().map((f) => ({ id: f.id, name: f.name })), ...stats(stateOf(id), useOf(id), opt.today()) } : { ok: false }; }
      else if (req.method === 'GET' && req.url === '/works') body = { ok: true, fams: F.list().map((f) => { const s = stateOf(f.id); return { id: f.id, name: f.name, kids: Object.fromEntries(Object.entries(s.kids || {}).map(([k, p]) => [k, String(p?.nickname || k).slice(0, 20)])), list: works(opt.makes(s.events || []).list) }; }) };
      else if (req.method === 'POST' && req.url === '/works/set') { const b = await got(req); const x = F.get(b.fam) && opt.makes(stateOf(b.fam).events || []).get(b.id); if (x && (b.op === 'off' || b.op === 'on')) await opt.write(b.fam, { type: 'mk', key: x.id, kid: x.kid, op: b.op, label: b.op === 'off' ? '管理员收起了作品' : '管理员放回了作品' }); body = { ok: !!x }; }
      else if (req.method === 'POST' && req.url === '/switch/set') { const name = opt.sw.set(await got(req)); body = { ok: !!name, name }; } // 总开关（switches.js）
      // 开新的一家、换密钥、续期、停用……新密钥只在这里回一次，不写日志
      else if (req.method === 'POST' && req.url === '/family/set') { const r = F.set(await got(req)); body = typeof r === 'string' ? { ok: false, error: r } : { ok: true, ...r }; if (r.gone) opt.forget(r.gone); }
      else { status = 404; body = { ok: false }; }
    } catch (err) { console.error('后台要数据时出错：', err); status = 500; body = { ok: false }; }
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body));
  });
  srv.on('error', (err) => console.warn('⚠️ 后台通道没开起来（游戏不受影响）：', err.message));
  srv.listen(opt.sock, () => { try { fs.chmodSync(opt.sock, 0o660); } catch { /* 改不了就用默认的 */ } });
  return srv;
}

// 我的创作：谁做了几件、分享了没有、有几个赞。作品的名字和内容是孩子写的，不往外给，只给编号
const works = (list) => list.map((x) => ({ id: x.id, kid: x.kid, k: x.k, st: x.st, pub: !!x.pub, off: x.off, likes: x.likes.size, plays: x.plays, first: x.first, ts: x.ts }));

module.exports = { family, stats, health, listen, lastDays, PLAY_NAME };
