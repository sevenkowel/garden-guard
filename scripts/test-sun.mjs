// 阳光的四条规矩（2027-01-02，TAI-118、TAI-143）：派遣先在课堂过关一组、派遣归「游戏阳光」管、派遣一天封顶 60、木剑传说走完一章真的到账。存档全是编的
//   node scripts/test-sun.mjs [--old 旧代码文件夹]（约 3 秒；真的起一个服务器，两台设备各是一个进程；带上旧代码，就拿同一份存档新旧各算一遍，再真的退回旧版、换回来）
//   GOLD 是 TAI-118 以前的代码（9caba8bb）算这份存档得到的数：新代码算出来必须一分不差。以后有意改了算法才许改它
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import readline from 'node:readline'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { quit, drop } from './tidy.mjs'; import { freePort } from './open-chrome.mjs';
const ME = fileURLToPath(import.meta.url); const ROOT = path.resolve(path.dirname(ME), '..'); const KEY = 'Lab-Key-1'; const GOLD = { k1: 1100, k2: 1074, n1: 1300, n2: 1274 };
const T0 = new Date(2026, 11, 15, 10, 0, 0).getTime(); const DAY = 864e5; // 编的「今天」：周二上午。要比真的今天早：比今天晚的记录，服务器会把时间改回来

// ---------- 一台设备：真的 store.js，自己的本机存储、自己的钟；从标准输入收一行代码、跑完回一行结果 ----------
if (process.argv[2] === '--dev') {
  const [, , , root, base, disk] = process.argv; const mem = new Map(fs.existsSync(disk) ? JSON.parse(fs.readFileSync(disk, 'utf8')) : []); const nop = () => {};
  const RealDate = Date; let off = T0 - RealDate.now(); const now = () => RealDate.now() + off; globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [now()])); } static now() { return now(); } };
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i] ?? null, get length() { return mem.size; } };
  globalThis.document = { addEventListener: nop, hidden: false, body: { dataset: {} }, documentElement: { dataset: {}, style: {} } }; globalThis.window = globalThis; globalThis.addEventListener = nop; globalThis.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 16); globalThis.location = { search: '', href: `${base}/`, hostname: '127.0.0.1', origin: base };
  let net = true; const f0 = fetch; globalThis.fetch = (u, o) => (net ? f0(String(u).startsWith('/') ? base + u : u, o) : Promise.reject(new Error('没网')));
  const S = await import(pathToFileURL(path.join(root, 'public/js/store.js')).href); const T = await import(pathToFileURL(path.join(root, 'public/js/today.js')).href); S.setFamilyKey(KEY); S.setCurrentKid('k1');
  const D = await import(pathToFileURL(path.join(root, 'public/js/data.js')).href);
  const X = { cap: (ago) => { if (D.EXP_CAP) D.EXP_CAP.from = S.dayOf(Date.now() + ago * 864e5); return D.EXP_CAP?.sun ?? 0; }, net: (v) => { net = v; }, day: (n) => { off += n * 864e5; }, sync: async () => { await S.syncNow({ force: true }); return S.getSyncStatus().online; }, save: () => { S.flushSave?.(); fs.writeFileSync(disk, JSON.stringify([...mem])); },
    // 余额，顺便查流水从头加到尾是不是同一个数
    bal: (k = 'k1') => { const d = S.derive(k); const sum = d.ledger.reduce((a, e) => a + e.delta, 0); if (sum !== d.balance) throw new Error(`流水加起来 ${sum}，余额 ${d.balance}`); return d.balance; },
    tryIt: (f) => { try { const r = f(); return r?.sun ?? 1; } catch (e) { return e.message; } },
    learn: (o = {}) => S.addEvent({ type: 'lesson', unit: '4a1', name: '单元', subj: 'math', key: 'math_lesson', cat: 'study', correct: 5, total: 5, ru: {}, sun: 0, ...o }).id,
    cards: () => { const d = S.derive('k1'); return ['pea', 'nut', 'sunflower', 'cherry', 'ice_pea', 'potato'].filter((k) => d.unlockedPlants.has(k) && !d.awayCards.has(k)); },
    send: (spot = 'mine', n = 1) => X.tryIt(() => S.startExpedition(spot, X.cards().slice(0, n))), claim: () => { const e = S.derive().expeditions.find((x) => Date.now() >= x.end); if (!e) return '没有回来的'; const r0 = Math.random; Math.random = () => 0.99; const r = X.tryIt(() => S.claimExpedition(e.id)); Math.random = r0; return r; } };
  const Run = Object.getPrototypeOf(async () => {}).constructor;
  for await (const line of readline.createInterface({ input: process.stdin })) { let r; try { r = { v: await new Run('X', 'S', 'T', `return (${line})`)(X, S, T) }; } catch (e) { r = { err: e.stack }; } process.stdout.write(`@@${JSON.stringify(r)}\n`); }
  process.exit(0);
}

// ---------- 编一份旧存档：两个孩子、四十天，会动余额的记录各来几种；木剑传说走完过三章（旧的 rdup，写着 15、没到账），有一队派遣在路上、一队已经回来没领 ----------
function oldSave() {
  const ev = []; let n = 0; const ymd = (t) => { const d = new Date(t); const p = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const at = (ago, kid, type, o = {}) => { const ts = T0 - ago * DAY - 36e5 + (n++) * 1000; const e = { id: `old${n}`, ts, day: ymd(ts), device: '旧', kid, type, label: '自测', sun: 0, ...o }; ev.push(e); return e; };
  for (const [kid, more] of [['k1', 1], ['k2', 0]]) {
    at(40, kid, 'bonus', { kind: 'gift', sun: 20 }); for (let i = 39; i > 0; i--) { at(i, kid, 'task', { key: 'hw_all', cat: 'study', sun: 20 }); if (i % 3) at(i, kid, 'task', { key: 'read', cat: 'study', sun: 10 + more }); if (i % 5 === 0) at(i, kid, 'battle', { wave: 10, won: true, sun: 15, shards: { pea: 2 }, kills: { pea: 9 } }); if (i % 7 === 0) at(i, kid, 'lesson', { unit: '4a1', subj: 'math', correct: 4, total: 5, ru: {}, sun: 13 }); }
    const p = at(9, kid, 'task', { key: 'dishes', cat: 'chore', sun: 10, pending: true }); at(9, kid, 'approve', { ref: p.id, sun: 10 }); const q = at(8, kid, 'task', { key: 'dishes', cat: 'chore', sun: 10, pending: true }); at(8, kid, 'reject', { ref: q.id }); const u = at(7, kid, 'bonus', { kind: 'mg', sun: 2 }); at(7, kid, 'undo', { ref: u.id });
    at(12, kid, 'bonus', { kind: 'mg', sun: 2 }); at(12, kid, 'chess', { wins: 4, rounds: 9, rank: 3, sun: 8, weekSun: 0 }); at(11, kid, 'upgrade', { key: 'pea', level: 2, sun: 30 }); at(10, kid, 'spend', { kind: 'reward', key: 'x', sun: 50 }); at(6, kid, 'piggy', { amount: 100 }); at(5, kid, 'dg_enhance', { stones: 0, to: 1, sun: 20 });
    for (const k of ['nut', 'sunflower', 'cherry', 'ice_pea', 'potato']) at(20, kid, 'activate', { key: k });
    const a = at(15, kid, 'expedition', { spot: 'mine', keys: ['pea'], end: T0 - 14 * DAY }); at(14, kid, 'exp_claim', { ref: a.id, spot: 'mine', sun: 24, seeds: {}, shards: {} }); at(14, kid, 'exp_claim', { ref: a.id, spot: 'mine', sun: 12, seeds: {}, shards: {} }); // 两台都领过：只算先到的
    for (const c of ['ch1', 'ch2', 'ch3']) at(4, kid, 'rdup', { key: `tale:sun:${c}`, sun: 15, label: '木剑传说：走完一章' }); at(4, kid, 'rdup', { key: 'tale:go' });
  }
  at(1, 'k1', 'expedition', { spot: 'mine', keys: ['cherry'], end: T0 - 10 * 36e5 }); at(0, 'k1', 'expedition', { spot: 'mine', keys: ['potato'], end: T0 + 2 * 36e5 });
  ev.sort((x, y) => x.ts - y.ts || (x.id < y.id ? -1 : 1)); const t = T0 - 41 * DAY; const kid = (nickname, grade) => ({ nickname, grade, createdAt: t, updatedAt: t });
  return { version: 1, profile: null, kids: { k1: kid('甲', '四年级'), k2: kid('乙', '一年级') }, settings: { _at: { rate: t }, rate: 2, updatedAt: t }, events: ev };
}

let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; const io = process.argv.indexOf('--old'); const OLD = io > 0 ? path.resolve(process.argv[io + 1]) : '';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ggsun-')); const data = path.join(dir, 'data'); const port = await freePort(); const base = `http://127.0.0.1:${port}`; const procs = []; let srv; fs.mkdirSync(data);
const start = (root = ROOT) => new Promise((res) => { srv = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: data, FAMILY_KEY: KEY, REQUIRE_KEY: '1', ARK_KEY: '', ADMIN_SOCK: path.join(dir, 's.sock') } }); srv.stdout.on('data', (d) => { if (/已启动/.test(d)) res(); }); srv.stderr.on('data', () => {}); srv.on('exit', () => res()); });
const save = oldSave(); const fresh = JSON.stringify([['garden-guard-state-v1', JSON.stringify(save)]]);
const device = (name, root = ROOT, seed = true) => { const disk = path.join(dir, `${name}.json`); if (seed && !fs.existsSync(disk)) fs.writeFileSync(disk, fresh); const p = spawn(process.execPath, [ME, '--dev', root, base, disk], { stdio: ['pipe', 'pipe', 'inherit'] }); procs.push(p); const wait = []; readline.createInterface({ input: p.stdout }).on('line', (l) => { if (l.startsWith('@@')) wait.shift()?.(JSON.parse(l.slice(2))); }); p.on('exit', () => { for (const f of wait.splice(0)) f({ err: '这台设备自己停了' }); });
  const run = async (code) => { const r = await new Promise((f) => { if (p.exitCode !== null || p.signalCode) { f({ err: '这台设备已经停了' }); return; } wait.push(f); p.stdin.write(`${code}\n`); }); if (r.err) throw new Error(`${name}：${r.err}`); return r.v; }; run.stop = () => quit(p); return run; };
const pct = (n) => `S.setScopedSettings('all', { gameSun: ${n} }), 1`; const walk = (c) => `S.taleChapter('${c}', '木剑传说：自测', 15, 'k1')`; const GATE = '今天先在课堂过关一组，再派伙伴出门';
try {
  // ---------- 旧存档：升级前后一分不差 ----------
  const a = device('甲'); const g = [await a(`X.bal('k1')`), await a(`X.bal('k2')`), await a(`S.derive('k1').totalEarned`), await a(`S.derive('k2').totalEarned`)]; const gold = [GOLD.k1, GOLD.k2, GOLD.n1, GOLD.n2];
  if (OLD) { const o = device('旧版看旧存档', OLD); const was = [await o(`X.bal('k1')`), await o(`X.bal('k2')`), await o(`S.derive('k1').totalEarned`), await o(`S.derive('k2').totalEarned`)]; ok(was.join() === g.join(), `同一份旧存档，旧版算 ${was}，新版算 ${g}`); await o.stop(); }
  ok(g.join() === gold.join(), `旧存档升级以后：余额 ${g[0]}、${g[1]}，累计挣 ${g[2]}、${g[3]}，和升级前一分不差（该是 ${gold}）`); ok(await a(`S.getRaw().events.length`) === save.events.length, '只是打开看，没有多记一条');

  // ---------- 派遣：先学一组 ----------
  let b0 = await a('X.bal()'); ok(!await a('S.expGate()') && await a('X.send()') === GATE, `今天没学：派不出去，说的是「${GATE}」`); const got = await a('X.claim()'); ok(got > 0 && await a('X.bal()') === b0 + got, `升级前派出去、已经回来的：没学也照常领（+${got}）`); ok(await a('S.derive().expeditions.length') === 1, '还在路上的那队也还在');
  for (const [o, t] of [[`{ review: true, unit: 'review' }`, '每日复习'], [`{ raid: true, unit: 'raid' }`, '花园行动'], [`{ sprint: true, unit: 'sprint' }`, '口算冲刺'], [`{ side: true, unit: 'curio' }`, '好奇屋'], ['{ correct: 2 }', '只答对 2 题'], [`{ ts: Date.now() - 864e5, day: S.dayOf(Date.now() - 864e5) }`, '昨天学的']]) { await a(`X.learn(${o})`); ok(!await a('S.expGate()'), `${t}：不算`); }
  const l1 = await a('X.learn({ correct: 3, practice: true })'); ok(await a('S.expGate()') && await a(`T.tickets(S.derive()).next?.[1] !== 'book'`), '课堂答对 3 题：算，和大游戏门票是同一条'); ok(await a(`X.send('mine', 2)`) === 0 || await a('S.derive().expeditions.length') === 2, '派得出去'); await a(`S.undo('${l1}'), 1`); ok(!await a('S.expGate()') && await a('S.derive().expeditions.length') === 2, '那组课堂撤销了：不能再派，已经派出去的不收回');
  // 不会卡死
  await a(`S.setScopedSettings('all', { mathClass: false }), 1`); ok(await a('S.expGate()'), '家长关了课堂：不拦'); await a(`S.setScopedSettings('all', { mathClass: true }), 1`); ok(!await a('S.expGate()'), '打开课堂：要学'); await a(`S.setScopedSettings('all', { mathClass: null }), 1`); await a(`S.setProfile({ grade: '' }), 1`); ok(await a('S.expGate()'), '没填年级、没有课堂：不拦'); await a(`S.setProfile({ grade: '六年级' }), 1`); ok(!await a('S.expGate()'), '六年级有五年级的课：要学'); await a(`S.setProfile({ grade: '四年级' }), 1`);
  // 跨天
  await a('X.learn()'); ok(await a('S.expGate()'), '又学了一组'); await a('X.day(1)'); ok(!await a('S.expGate()') && await a('X.send()') === GATE, '过了零点：要重新学一组');

  // ---------- 派遣归「游戏阳光」管 ----------
  b0 = await a('X.bal()'); await a(pct(50)); let s = await a('X.claim()'); ok(s === 6 && await a('X.bal()') === b0 + 6, `五成：一张普通卡 12 变 ${s}，昨天派的、今天没学也能领`); await a(pct(0)); s = await a('X.claim()'); ok(s === 0 && await a('X.bal()') === b0 + 6 && await a('S.derive().expeditions.length') === 0, '调成 0：领得走，不给阳光'); await a(pct(100)); ok(await a('X.bal()') === b0 + 6, '调回 100%：以前领过的不重算');
  await a('X.learn()'); await a(`X.send('mine', 3)`); await a('X.day(1)'); s = await a('X.claim()'); const full = await a(`(() => { const D = S.derive().events.filter((e) => e.type === 'expedition').at(-1).keys; return D.length; })()`); ok(s >= 12 * full, `默认 100%：${full} 张卡 ${s} 点，和以前一样`);
  await a('X.learn()'); await a(pct(0)); await a(`X.send('ruins', 1)`); await a('X.day(1)'); await a('X.claim()'); ok(await a(`(() => { const c = S.derive().events.filter((e) => e.type === 'exp_claim').at(-1); return c.sun === 0 && Object.values(c.seeds).length > 0 && Object.values(c.shards)[0] > 0; })()`), '打折只管阳光：种子、碎片照带'); await a(pct(100));

  // ---------- 木剑传说 ----------
  b0 = await a('X.bal()'); ok(await a(walk('ch2')) === 0 && await a('X.bal()') === b0, '以前走完的章节重新走一遍：不补'); ok(await a(walk('ch4')) === 15 && await a('X.bal()') === b0 + 15 && await a(`S.derive().ledger.at(-1).delta`) === 15, '新走完一章：余额多 15，流水里有'); ok(await a(walk('ch4')) === 0 && await a('X.bal()') === b0 + 15, '同一章只给一次');
  const id4 = await a(`S.derive().ledger.at(-1).id`); const un = await a(`S.undo('${id4}').id`); ok(await a('X.bal()') === b0 && await a(walk('ch4')) === 0 && await a('X.bal()') === b0, '家长撤销：收回 15，再走一遍也不会又冒出来'); await a(`S.undo('${un}'), 1`); ok(await a('X.bal()') === b0 + 15, '撤销的撤销：15 回来');
  await a(pct(50)); ok(await a(walk('ch5')) === 8 && await a('X.bal()') === b0 + 23, '五成：15 变 8'); await a(pct(0)); ok(await a(walk('ch6')) === 0 && await a('X.bal()') === b0 + 23, '调成 0：没有'); await a(pct(100)); ok(await a(walk('ch6')) === 0 && await a('X.bal()') === b0 + 23, '调回来：那一章也不补'); ok(await a(`X.bal('k2')`) === g[1], '另一个孩子的余额一分没动');

  // ---------- 两台设备 ----------
  await start(); await a('X.sync()'); await a('X.sync()'); const b = device('乙', ROOT, false); await b('X.sync()'); await b('X.sync()'); await b('X.day(3)'); await b(`S.setCurrentKid('k1'), 1`); const both = async (t) => { await a('X.sync()'); await b('X.sync()'); await a('X.sync()'); const x = await a('X.bal()'); const y = await b('X.bal()'); ok(x === y, `${t}：两台一样（${x} / ${y}）`); return x; }; let now = await both('刚同步');
  ok(!await b('S.expGate()') || await a('S.expGate()'), '门开没开两台一样'); await a('X.day(1)'); await b('X.day(1)'); await a('X.learn()'); ok(!await b('S.expGate()'), '甲学了一组，还没同步：乙这台还不能派'); await both('学完同步'); ok(await b('S.expGate()'), '同步过来：乙这台也能派了');
  await b(`X.send('mine', 1)`); await both('乙派出去'); await a('X.day(1)'); await b('X.day(1)'); await a('X.net(false)'); await b('X.net(false)'); now = await a('X.bal()');
  const c1 = await a('X.claim()'); const c2 = await b('X.claim()'); ok(c1 > 0 && c2 > 0, '都没网：两台都领了同一队'); await a('X.day(400)'); ok(await a(walk('ch7')) === 15, '都没网：甲走完第七章（它的钟快了一年多）'); await a('X.day(-400)'); await b(pct(50)); ok(await b(walk('ch7')) === 8, '乙也走完第七章，家长刚在这台调成五成'); await a('X.net(true)'); await b('X.net(true)');
  const end = await both('同步以后'); const two = await a(`S.getRaw().events.filter((e) => e.key === 'tale:sun:ch7').sort((x, y) => (x.id < y.id ? -1 : 1)).map((e) => [e.id, e.sun])`); const ids = two.map((x) => x[0]); const one = two[0][1]; ok(end === now + c1 + one, `同一队、同一章都只算一条（${now} → ${end}）`); ok(ids.length === 2, '两条记录都还在存档里'); const u7 = await b(`S.undo('${ids[0]}').id`); ok(await both('撤销算数的那条') === end - one, '那一章就没有了，不会由另一条顶上来'); await a(`S.undo('${u7}'), 1`); ok(await both('恢复') === end, '恢复：回到原来的数'); const v7 = await b(`S.undo('${ids[1]}').id`); ok(await both('撤销另一条') === end - one, '撤哪一条都一样：这一章没有了'); await a(`S.undo('${v7}'), 1`); ok(await both('再恢复') === end, '再恢复：还是原来的数');

  let more = 0;
  // ---------- 派遣一天封顶 60（TAI-143）：X.cap(n) 把开始的日子定在今天往后 n 天 ----------
  {
    // 一队 n 株豌豆去小矿洞（一株 12 点）刚回来，马上领；没有 over 这一格的 = 旧版领的
    const team = (n, spot = 'mine') => `(S.addEvent({ type: 'expedition', spot: '${spot}', keys: Array(${n}).fill('pea'), day: '2026-12-01', end: Date.now() - 1, label: '自测' }), X.claim())`;
    const oldTeam = (sun) => `(() => { const e = S.addEvent({ type: 'expedition', spot: 'mine', keys: ['pea'], day: '2026-12-01', end: Date.now() - 1, label: '自测' }); S.addEvent({ type: 'exp_claim', ref: e.id, spot: 'mine', sun: ${sun}, seeds: {}, shards: {}, label: '旧版领的' }); return ${sun}; })()`;
    const clear = `S.derive().expeditions.map((e) => S.undo(e.id)).length`; // 还在外面的先收回，免得混进来
    const last = `S.derive().events.filter((e) => e.type === 'exp_claim').at(-1)`; const seeds = `Object.values(S.derive().seeds).reduce((x, y) => x + y, 0)`;
    const c = device('丙'); await c(clear); await c('X.cap(1)'); let b1 = await c('X.bal()');
    await c(oldTeam(108)); await c(oldTeam(72)); await c(team(3)); ok(await c('X.bal()') === b1 + 216 && await c('S.expSunLeft() === Infinity'), '规矩还没开始：一天领多少都照给'); b1 += 216;
    await c('X.day(1)'); ok(await c('X.bal()') === b1 && await c('S.expSunLeft()') === 60, `到了开始那天：以前领的一点没少（${b1}），今天能拿 60`);
    await c(oldTeam(40)); ok(await c('S.expSunLeft()') === 20 && await c(team(3)) === 20 && await c('X.bal()') === b1 + 60, '开始那天，发布以前领了 40：再领最多 20');
    await c(oldTeam(50)); ok(await c('X.bal()') === b1 + 90 && await c('S.expSunLeft()') === 0, '开始那天旧版又领来 50：到手的 90 不收回，只是不再给'); b1 += 90;
    await c('X.day(1)'); ok(await c('X.bal()') === b1 && await c('S.expSunLeft()') === 60, '过了零点：重新有 60');
    ok(await c(team(3)) === 36 && await c('S.expSunLeft()') === 24, '第一队 36，还能拿 24'); ok(await c(team(3)) === 24 && await c(`${last}.over`) === 12 && await c('S.expSunLeft()') === 0, '第二队只给 24，记着少给了 12');
    const s0 = await c(seeds); ok(await c(team(3, 'ruins')) === 0 && await c(seeds) > s0 && await c(`Object.values(${last}.shards)[0]`) > 0 && await c('S.derive().expeditions.length') === 0, '拿满了再领：没有阳光，种子、碎片照给'); ok(await c('X.bal()') === b1 + 60, '这一天正好多 60');
    await c('X.learn()'); ok(await c(`X.send('mine', 2)`) === 0 || await c('S.derive().expeditions.length') === 1, '拿满了照样派得出去'); await c('X.day(1)'); ok(await c('X.claim()') === await c('60 - S.expSunLeft()') && await c('S.expSunLeft()') < 60, '昨天派、今天领：算今天的');
    await c('X.day(1)'); b1 = await c('X.bal()'); await c(pct(200)); ok(await c(team(3)) === 60 && await c(team(1)) === 0, '家长调成两倍：一天还是 60'); await c('X.day(1)'); await c(pct(50)); ok(await c(team(3)) === 18 && await c('S.expSunLeft()') === 42, '调成五成：先打折，再算封顶'); await c(pct(100)); ok(await c('X.bal()') === b1 + 78, '余额对得上');
    await c('X.day(1)'); b1 = await c('X.bal()'); await c(team(3)); await c(team(3)); const u1 = await c(`S.derive().events.filter((e) => e.type === 'exp_claim').at(-2).id`); await c(`S.undo('${u1}'), 1`); ok(await c('X.bal()') === b1 + 24 && await c('S.expSunLeft()') === 36 && await c('X.claim()') === 36 && await c('X.bal()') === b1 + 60, '家长撤销一队：空出来的能再领，一天还是 60');
    await c(`S.setCurrentKid('k2'), 1`); ok(await c('S.expSunLeft()') === 60 && await c(team(3)) === 36, '另一个孩子有自己的 60'); await c.stop();

    // 两台设备：没网时各领各的，同步以后一起算 60
    for (const d of [a, b]) { await d('X.day(1)'); await d('X.cap(-1)'); } await a(clear); await a(pct(100)); await both('封顶以前'); let n0 = await a('X.bal()');
    await a('X.net(false)'); await b('X.net(false)'); await a(team(3)); await a(team(3)); await b(team(3)); await b(team(3)); ok(await a('X.bal()') === n0 + 60 && await b('X.bal()') === n0 + 60, '都没网：两台各自看到多了 60'); await a('X.net(true)'); await b('X.net(true)'); ok(await both('同步以后') === n0 + 60, '合起来还是 60'); ok(await b('S.expSunLeft()') === 0 && await a('S.expSunLeft()') === 0, '两台都说拿满了');
    // 同一队两台都领，有一台的钟快了一年多（服务器会把它的时间改回来）；大丰收让两台领到的数不一样
    await a('X.day(1)'); await b('X.day(1)'); n0 = await a('X.bal()'); await a(`S.addEvent({ type: 'expedition', spot: 'mine', keys: ['pea', 'pea'], end: Date.now() - 6e5, label: '自测' }), 1`); await both('派出去一队'); await a('X.net(false)'); await b('X.net(false)'); await a('X.day(400)'); const x1 = await a('X.claim()'); await a('X.day(-400)');
    const x2 = await b(`(() => { const r0 = Math.random; Math.random = () => 0; try { return S.claimExpedition(S.derive().expeditions.find((e) => Date.now() >= e.end).id).sun; } finally { Math.random = r0; } })()`); await a('X.net(true)'); await b('X.net(true)'); const y = await both('同一队领了两遍'); ok(x1 === 24 && x2 === 48 && [24, 48].includes(y - n0), `两台一台领到 ${x1}、一台领到 ${x2}：只算一条（+${y - n0}）`);
    now = y; more = 60 + 48 - (y - n0); // 旧版：两台各领的 60 都算；同一队认排在前面的那条（48）
  }

  // ---------- 退回旧版，再回来 ----------
  if (OLD) {
    await quit(srv); await start(OLD); const o = device('旧版', OLD, false); await o('X.day(7)'); await o('X.sync()'); await o('X.sync()'); await o(`S.setCurrentKid('k1'), 1`); const dup = two[1][1] + more; ok(await o('X.bal()') === now + dup, `服务器和设备都退回旧版：余额 ${await o('X.bal()')}，多 ${dup}：两台都没网走完的第七章、各领的 60，旧版两条都算`);
    await o(`X.send('mine', 1)`); ok(await o('S.derive().expeditions.length') === 1, '旧版不看学没学，照旧派得出去'); await o('X.day(1)'); const co = await o('X.claim()'); await o(`S.addEvent({ type: 'rdup', key: 'tale:sun:ch8', label: '木剑传说：旧版走完', sun: 15 }), 1`); await o('X.sync()'); ok(await o('X.bal()') === now + dup + co, '旧版里领了派遣、走完一章（旧版那章还是不到账）');
    // 旧版不认封顶：一天领两队 36 全给，多算 12 以上；回到新版只认到 60
    await o('X.day(1)'); const o0 = await o('X.bal()'); for (let i = 0; i < 3; i++) await o(`(() => { const e = S.addEvent({ type: 'expedition', spot: 'mine', keys: ['pea'], end: Date.now() - 1, label: '自测' }); S.addEvent({ type: 'exp_claim', ref: e.id, spot: 'mine', sun: 36, seeds: {}, shards: {}, label: '旧版领的' }); })()`); await o('X.sync()'); ok(await o('X.bal()') === o0 + 108, '旧版一天领了 108：旧版里全算'); const cap = 60;
    await quit(srv); await start(); await a('X.day(1)'); await b('X.day(1)'); ok(await both('换回新版') === now + co + cap, `旧版里的派遣照认，那天的 108 只算 60；旧版走完的那章不补（${now + co + cap}）`); ok(await a(walk('ch8')) === 0, '旧版走完的那章，新版再走也不给');
  }
} catch (e) { ok(false, e.stack); } finally { for (const p of procs) await quit(p); if (srv) await quit(srv, { sig: 'SIGKILL' }); await drop(dir); }
console.log(bad ? `✗ ${bad} 处没过` : '阳光的四条规矩都对，旧存档一分没变'); process.exit(bad ? 1 : 0);
