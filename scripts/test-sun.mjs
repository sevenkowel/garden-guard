// 阳光的三条规矩（2027-01-02，TAI-118）：派遣先在课堂过关一组、派遣归「游戏阳光」管、木剑传说走完一章真的到账。存档全是编的
//   node scripts/test-sun.mjs [--old 旧代码文件夹]（约 3 秒；真的起一个服务器，两台设备各是一个进程；带上旧代码，就拿同一份存档新旧各算一遍，再真的退回旧版、换回来）
//   GOLD 是 TAI-118 以前的代码（9caba8bb）算这份存档得到的数：新代码算出来必须一分不差。以后有意改了算法才许改它
import path from 'node:path'; import { lab, ROOT } from './sun-lab.mjs';
const GOLD = { k1: 1100, k2: 1074, n1: 1300, n2: 1274 };

let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; const io = process.argv.indexOf('--old'); const OLD = io > 0 ? path.resolve(process.argv[io + 1]) : '';
const L = await lab(); const { save, start, device } = L;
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

  // ---------- 退回旧版，再回来 ----------
  if (OLD) {
    await L.down(); await start(OLD); const o = device('旧版', OLD, false); await o('X.day(5)'); await o('X.sync()'); await o('X.sync()'); await o(`S.setCurrentKid('k1'), 1`); const dup = two[1][1]; ok(await o('X.bal()') === end + dup, `服务器和设备都退回旧版：余额 ${await o('X.bal()')}，只有两台都没网走完的第七章，旧版两条都算（多 ${dup}）`);
    await o(`X.send('mine', 1)`); ok(await o('S.derive().expeditions.length') === 1, '旧版不看学没学，照旧派得出去'); await o('X.day(1)'); const co = await o('X.claim()'); await o(`S.addEvent({ type: 'rdup', key: 'tale:sun:ch8', label: '木剑传说：旧版走完', sun: 15 }), 1`); await o('X.sync()'); ok(await o('X.bal()') === end + dup + co, '旧版里领了派遣、走完一章（旧版那章还是不到账）');
    await L.down(); await start(); await a('X.day(1)'); await b('X.day(1)'); ok(await both('换回新版') === end + co, `旧版里的派遣照认，旧版走完的那章不补（${end + co}）`); ok(await a(walk('ch8')) === 0, '旧版走完的那章，新版再走也不给');
  }
} catch (e) { ok(false, e.stack); } finally { await L.stop(); }
console.log(bad ? `✗ ${bad} 处没过` : '阳光的三条规矩都对，旧存档一分没变'); process.exit(bad ? 1 : 0);
