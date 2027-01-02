// 在游戏里用阳光买东西（2027-01-02，TAI-126；规则 public/js/sunshop.js）：阳光不多不少、不重复扣，家长管得住、退得回，旧版打开不出错。存档全是编的
//   node scripts/test-sunshop.mjs [--old 旧代码文件夹]（约 3 秒；真的服务器，两台设备各是一个进程；带上旧代码就真的退回旧版、再换回来）
import path from 'node:path'; import { lab, ROOT } from './sun-lab.mjs'; import { readShop, GOODS } from '../public/js/sunshop.js';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; const io = process.argv.indexOf('--old'); const OLD = io > 0 ? path.resolve(process.argv[io + 1]) : '';

// ---------- 只算规则：乱记一千份（两台都买、撤销、又买、恢复），次序怎么打乱都算出同一个数，同一样东西最多付一次 ----------
{
  let seed = 7; const R = (n) => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }; let wrong = 0; let twice = 0; let many = 0; let dup = 0; const say = (b) => JSON.stringify([[...b.paid].sort(), b.today, [...b.has].map(([k, e]) => [k, e.id]).sort(), b.next('pet_owl')]);
  for (let i = 0; i < 1000; i++) {
    const ev = []; const off = new Set(); for (let j = 0; j < 2 + R(8); j++) { const pet = R(3); const e = { id: `e${R(1e6)}_${j}`, type: 'spend', kind: 'shop', day: R(2) ? '今' : '昨', ...(pet ? { item: pet === 1 ? 'pet_owl' : 'pet_bat', round: 1 + R(3), sun: 200 + R(2) * 10 } : { item: 'snack_berry', sun: 5 }) }; ev.push(e); if (!R(4)) off.add(e.id); }
    const a = readShop(ev, (e) => off.has(e.id), '今'); const mix = ev.map((e) => [R(1e6), e]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); if (say(a) !== say(readShop(mix, (e) => off.has(e.id), '今'))) wrong++;
    const per = {}; for (const e of ev) if (a.paid.has(e.id) && e.round) per[e.item] = (per[e.item] || 0) + 1; if (Object.values(per).some((n) => n > 1)) twice++; if (ev.some((e) => e.round && !off.has(e.id) && !a.paid.has(e.id))) dup++;
    for (const e of ev) if (!off.has(e.id)) { const b = readShop(ev, (x) => off.has(x.id) || x === e, '今'); const sum = (k) => ev.reduce((s, x) => s + (k.paid.has(x.id) ? x.sun : 0), 0); if (sum(a) - sum(b) !== a.back(e)) many++; }
  }
  ok(!wrong && dup > 300, `记录的先后怎么打乱，算出来都一样（一千份里 ${dup} 份真的买重过）`); ok(!twice, '只买一次的东西，最多付一次'); ok(!many, '撤销前说退多少，撤销以后真的就退多少');
  ok(Object.values(GOODS).every((g) => g.lim[1] <= g.sun && g.sun <= g.lim[2] && g.n && g.back && g.unit) && Object.entries(GOODS).filter(([, g]) => g.on).every(([k]) => k.startsWith('snack_')), '货单填齐了；现在摆出来卖的只有点心');
}

const FEED = `{ key: 'dn:pet', op: 'feed', x: 'fox', k: 'berry' }`; const OWN = `{ key: 'dn:pet', op: 'own', x: 'owl' }`; const SELL = 'P.GOODS.pet_owl.on = true, 1'; const snack = `X.buy('snack_berry', ${FEED}, { label: '雾海传说：蓝莓喂小狐狸' })`; const pet = `X.buy('pet_owl', ${OWN})`;
const set = (who, o) => `S.setScopedSettings('${who}', ${JSON.stringify(o)}), 1`; const count = `S.getRaw().events.filter((e) => e.kind === 'shop').length`; const last = `S.getRaw().events.filter((e) => e.kind === 'shop').at(-1)`;
const L = await lab(); const { save, start, device } = L;
try {
  const a = device('甲'); const b0 = await a('X.bal()'); const other = await a(`X.bal('k2')`); await a(SELL);
  // ---------- 买一块 ----------
  ok(await a(snack) === 5 && await a('X.bal()') === b0 - 5, '买一块点心：扣 5 阳光'); const e1 = await a(last); ok(e1.type === 'spend' && e1.shop === 'dun' && e1.item === 'snack_berry' && e1.key === 'dn:pet' && e1.op === 'feed' && e1.x === 'fox' && e1.k === 'berry' && e1.sun === 5 && e1.round === undefined && e1.kid === 'k1', '扣阳光和喂点心是同一条记录，字段和宠物那边说好的一样');
  ok(await a(`S.derive().ledger.at(-1).label`) === '雾海传说：蓝莓喂小狐狸' && await a('S.derive().shop.today') === 5 && await a(`X.bal('k2')`) === other, '流水里有这一条，另一个孩子没动');
  ok(await a(`X.wait(100), S.shopBuy('snack_berry', ${FEED})`) === null && await a(count) === 1, '手指抖了、0.1 秒里点两下：第二下不算，没多扣'); ok(await a(snack) === 5 && await a(count) === 2 && await a('X.bal()') === b0 - 10, '过一会儿再点：是真的要第二块，照扣');
  await a(`S.shopBuy('snack_apple', { type: 'task', kind: 'x', sun: -99, item: 'pet_owl', round: 9, kid: 'k2', id: 'x', ts: 1, day: '2020-01-01' })`); const e3 = await a(last); ok(e3.type === 'spend' && e3.item === 'snack_apple' && e3.sun === 5 && e3.kid === 'k1' && e3.id !== 'x' && e3.round === undefined && e3.day !== '2020-01-01', '别的游戏自己带的字段改不了阳光、孩子、时间');
  ok(await a(`X.buy('没有这个')`) === '这个现在没有卖' && await a(`X.buy('pet_bat')`) === '这个现在没有卖' && await a(`X.buy('toString')`) === '这个现在没有卖', '货单上没有的、还没摆出来的：买不了');

  // ---------- 阳光不够 ----------
  let n = await a('X.bal()'); await a(`S.addEvent({ type: 'spend', kind: 'reward', key: 'x', label: '自测', sun: ${n - 3} }), 1`); const see = await a(`S.shopSee('snack_berry')`); ok(see.why === 'sun' && see.lack === 2 && /还差 2 阳光/.test(see.say), `只剩 3 点：告诉孩子「${see.say}」`); const c0 = await a(count); ok(await a(snack) === see.say && await a(count) === c0 && await a('X.bal()') === 3, '硬点也买不了：没记录，还是 3 点'); await a(`S.undo(S.getRaw().events.at(-1).id), 1`);

  // ---------- 一天最多花多少：只算在游戏里买的 ----------
  ok(await a('S.derive().shop.today') === 15, '换奖励花的、撤销了的都不算进今天的上限'); await a(`S.exchangeMinutes(5), 1`); ok(await a('S.derive().shop.today') === 15, '换游戏时间也不算'); await a(set('all', { sunShopDay: 22 })); ok(await a(snack) === 5, '上限 22、花了 15：还能买一块'); let t = await a(snack); ok(/今天还能花 2 阳光/.test(t), `再买：「${t}」`);
  await a(set('all', { sunShopDay: 20 })); t = await a(snack); ok(/明天再来/.test(t) && !/还能花/.test(t), `正好花到上限：「${t}」`); await a(`S.undo((${last}).id), 1`); ok(await a('S.derive().shop.today') === 15 && await a(snack) === 5, '家长撤销一块：今天的额度也还回来'); ok(await a(`S.shopGot('dn:pet').length`) === 3, '撤销了的那块，宠物那边也不算喂过'); t = await a(`X.buy('pet_owl')`); ok(/一天最多花 20 阳光/.test(t), `比一天的上限还贵：「${t}」，不让孩子空等`);
  await a('X.day(1)'); ok(await a('S.derive().shop.today') === 0 && await a(snack) === 5, '第二天从头算'); await a(set('all', { sunShopDay: 300 }));

  // ---------- 家长：开关、改价、单独给一个孩子设 ----------
  await a(set('k1', { sunShopOn: false })); t = await a(snack); ok(/爸妈/.test(t) && await a(`S.shopSee('snack_berry', 'k2').ok`), `只给一个孩子关：「${t}」，另一个照样能买`); await a(set('k1', { sunShopOn: true })); n = await a('X.bal()'); await a(`S.setScopedEntry('all', 'sunShopPrice', 'snack_berry', 8), 1`); ok(await a('X.bal()') === n, '改价：以前买的不重算');
  ok(/刚刚改成了 8/.test(await a(`X.buy('snack_berry', {}, { sun: 5 })`)) && await a('X.bal()') === n, '孩子看到的还是旧价：先不买，让 TA 再看一眼'); ok(await a(`X.buy('snack_berry', {}, { sun: 8 })`) === 8 && await a(`X.buy('snack_apple')`) === 5, '新价 8，别的没变'); await a(`S.setScopedEntry('k2', 'sunShopPrice', 'snack_berry', 2), 1`); ok(await a(`S.shopSee('snack_berry', 'k2').sun`) === 2 && await a(`S.shopSee('snack_berry').sun`) === 8, '单独给一个孩子定价'); for (const v of ['"x"', 'null', '-5', '1e9']) await a(`S.setScopedEntry('all', 'sunShopPrice', 'snack_berry', ${v}), 1`).then(async () => { const p = await a(`S.shopSee('snack_berry').sun`); if (!(p >= 1 && p <= 50)) ok(false, `价钱写坏了（${v}）：成了 ${p}`); }); await a(`S.setScopedEntry('all', 'sunShopPrice', 'snack_berry', 5), 1`);

  // ---------- 只买一次的 ----------
  await a('X.day(1)'); n = await a('X.bal()'); ok(await a(pet) === 200 && await a('X.bal()') === n - 200 && (await a(last)).round === 1, '接一只宠物回家：扣 200，是第 1 回'); ok(await a(pet) === '已经有了' && await a('X.bal()') === n - 200, '再点：已经有了，不扣'); const p1 = (await a(last)).id;
  const u1 = await a(`S.undo('${p1}').id`); ok(await a('X.bal()') === n && await a(`S.shopSee('pet_owl').ok`), '家长撤销：200 全退，以后还能再买'); await a(`S.restore('${p1}'), 1`); ok(await a('X.bal()') === n - 200, '恢复：又扣回去，宠物也回来'); ok(u1 && await a(`S.undo('${p1}'), 1`) && await a(pet) === 200 && (await a(last)).round === 2, '撤销以后再买：是第 2 回'); ok(/不用恢复/.test(await a(`X.tryIt(() => S.restore('${p1}'))`)) && await a('X.bal()') === n - 200, '又买过了：不让恢复第 1 回，不会扣两份');

  // ---------- 同步：断网、回话丢了、两台都买 ----------
  await start(); await a('X.sync()'); await a('X.sync()'); const b = device('乙', ROOT, false); await b('X.sync()'); await b('X.sync()'); await b('X.day(2)'); await b(`S.setCurrentKid('k1'), 1`); await b(SELL); const both = async (say) => { await a('X.sync()'); await b('X.sync()'); await a('X.sync()'); const x = await a('X.bal()'); const y = await b('X.bal()'); ok(x === y, `${say}：两台一样（${x} / ${y}）`); return x; }; n = await both('刚同步'); await a('X.day(1)'); await b('X.day(1)');
  const had = await a(count); await a(`X.net('lost')`); await a(snack); for (let i = 0; i < 3; i++) await a('X.sync()'); await a('X.net(true)'); ok(await both('服务器收到了、回话丢了，连着重试几次') === n - 5 && await b(count) === had + 1, '只有一条记录，只扣一次'); n -= 5;
  await a('X.net(false)'); await b('X.net(false)'); for (const d of [a, b]) { await d(snack); await d(snack); } await a('X.net(true)'); await b('X.net(true)'); ok(await both('都没网，各喂两块') === n - 20, '四块都是真的喂了，四块都扣'); n -= 20;
  const buy2 = async (fast) => { await a('X.net(false)'); await b('X.net(false)'); if (fast) await a(`X.day(${fast})`); const r = [await a(pet), await b(pet)]; if (fast) await a(`X.day(${-fast})`); await a('X.net(true)'); await b('X.net(true)'); return r.join(); };
  const p2 = (await a(`S.getRaw().events.filter((e) => e.item === 'pet_owl' && e.round === 2)`))[0].id; await a(`S.undo('${p2}'), 1`); n = await both('家长把宠物撤销了'); ok(await buy2(400) === '200,200', '都没网：两台各接了一次同一只（甲的钟还快了一年多）'); ok(await both('同步以后') === n - 200, '只扣一次 200'); ok(await b(`S.shopGot('dn:pet').filter((e) => e.op === 'own').length`) === 1, '宠物那边拿到的也只有一只'); const two = await a(`S.getRaw().events.filter((e) => e.item === 'pet_owl' && e.round === 3).map((e) => e.id).sort()`); ok(two.length === 2 && await a(`S.derive().shop.back(S.getRaw().events.find((e) => e.id === '${two[1]}'))`) === 200, '两条都留着，家长撤哪一条都写「拿回 200」');
  for (const [i, say] of [[0, '算数的那条'], [1, '重复的那条']]) { await b(`S.undo('${two[i]}'), 1`); ok(await both(`撤销${say}`) === n && await a(`S.shopSee('pet_owl').ok`), '200 全退，另一条不会顶上来再扣'); await b(`S.restore('${two[i]}'), 1`); ok(await both('恢复') === n - 200, '又变回只扣一次'); }
  // 一台恢复、一台又买：最绕的那种
  await a(`S.undo('${two[0]}'), 1`); await both('再撤销'); await a('X.net(false)'); await b('X.net(false)'); await a(`S.restore('${two[0]}'), 1`); await b(pet); await a('X.net(true)'); await b('X.net(true)'); ok(await both('都没网：甲恢复了旧的，乙又买了新的') === n - 200, '还是只扣一次'); n -= 200;
  // 两台都没网，把同一笔阳光花了两遍
  await a('X.day(1)'); await b('X.day(1)'); await a(`S.addEvent({ type: 'spend', kind: 'reward', key: 'x', label: '自测', sun: ${n - 5} }), 1`); await both('只剩 5 点'); await a('X.net(false)'); await b('X.net(false)'); await a(snack); await b(snack); await a('X.net(true)'); await b('X.net(true)'); ok(await both('都没网，各花了最后 5 点') === -5 && /还差 10 阳光/.test(await a(snack)), '两块都喂了：记成 -5，东西不收回，攒够了才能再买'); await a(`S.addEvent({ type: 'bonus', kind: 'gift', label: '自测', sun: 500 }), 1`); n = await both('又挣了 500');

  // ---------- 记录写坏了 ----------
  for (const o of [`{ sun: 'x', item: 'snack_berry' }`, `{ sun: 0, round: 'a', item: 'pet_owl' }`, `{}`, `{ sun: 0, item: {}, round: 1 }`]) await a(`S.addEvent({ type: 'spend', kind: 'shop', label: '自测', ...${o} }), 1`); ok(await both('几条写坏了的') === n, '不报错，也不乱扣');

  // ---------- 退回旧版，再回来 ----------
  if (OLD) {
    await L.down(); await start(OLD); const o = device('旧版', OLD, false); await o('X.day(5)'); await o('X.sync()'); await o('X.sync()'); await o(`S.setCurrentKid('k1'), 1`); const dup = await a(`S.derive().events.filter((e) => e.kind === 'shop' && !S.derive().shop.paid.has(e.id)).reduce((s, e) => s + (e.sun || 0), 0)`);
    ok(await o('X.bal()') === n - dup, `服务器和设备都退回旧版：打得开，余额 ${n - dup}，只有买重了的那几条旧版也扣（差 ${dup}，回到新版就还回来）`); ok(await o(`S.badData.skipped + S.badData.soft`) === 0, '旧版没有因为不认得而跳过记录'); await o(`S.addEvent({ type: 'bonus', kind: 'gift', label: '自测', sun: 7 }), 1`); const sid = await a(`S.getRaw().events.filter((e) => e.item === 'snack_berry').at(-2).id`); await o(`S.undo('${sid}'), 1`); await o('X.sync()');
    const all = await a(count); await L.down(); await start(); ok(await both('换回新版') === n + 7 + 5 && await b(count) === all, '旧版里挣的 7 点、家长撤销的一块都认，买过的记录一条没丢'); ok(await a(`S.derive().shop.has.has('pet_owl')`), '宠物也还在');
  }
  ok(save.events.length > 0 && await a(`X.bal('k2')`) === other, '从头到尾，另一个孩子的阳光一分没动');
} catch (e) { ok(false, e.stack); } finally { await L.stop(); }
console.log(bad ? `✗ ${bad} 处没过` : '用阳光买：不多扣、不少扣、退得回，旧版打得开'); process.exit(bad ? 1 : 0);
