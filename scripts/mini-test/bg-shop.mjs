// 商店大厅和阳光银行：node scripts/mini-test/bg-shop.mjs（约 12 秒）。大厅 → 四页 → 返回；银行里存、种、收、连本带利再种、提前挖；零花钱攒着 / 拿走 / 用掉
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  const S = m.load('web/store.js'); const his = m.load('dom/globals.js').window.history;
  const last = () => [...m.$$('.modal-bg')].pop(); const title = () => last()?.querySelector('.cp-name')?.textContent || m.$('.sub-top b')?.textContent || (m.$('.hl-reward') ? '大厅' : '别处');
  const tap = async (q, w = 260) => { const b = typeof q === 'string' ? (last()?.querySelector(q) || m.$(q)) : q; if (!b) throw new Error(`找不到 ${q}`); await m.tap(b); await sleep(w); };
  const pops = async () => { for (let i = 0; i < 8; i++) { const b = last(); if (!b || b.classList.contains('cp-bg')) return; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(420); } };
  await sleep(600); for (let i = 0; i < 8 && last(); i++) { await m.tap(last().querySelector('[data-a="ok"], .m-x, button')); await sleep(420); }
  const D = 864e5; const now = Date.now(); const past = (i, o) => S.addEvent({ sun: 0, label: '自测', ts: now - i * D, day: S.dayOf(now - i * D), ...o });
  past(9, { type: 'bonus', key: 'x', sun: 3000 }); await sleep(300); for (let i = 0; i < 8 && last(); i++) { await m.tap(last().querySelector('.cp-back, [data-a="ok"], .m-x, button')); await sleep(420); } const base = his._stack.length;
  await tap('#tabbar [data-tab="shop"]', 500); await pops(); ok(title() === '大厅' && m.$$('.lb-c').length === 5, `进商店：大厅里五张海报`);
  for (const [k, t] of [['reward', '换奖励'], ['coupon', '券包'], ['wish', '心愿'], ['skin', '皮肤']]) {
    await tap(`[data-shopsec="${k}"]`, 400); ok(title() === t, `点进去是「${t}」`);
    if (k === 'wish') his.back(); else await m.tap('[data-subback]');
    await sleep(260); ok(title() === '大厅', `返回：${t} → 大厅`);
  }
  // 小猪
  await tap('[data-bank]', 900); ok(title() === '阳光银行' && m.$$('.bk-pot').length === 3, '点「阳光银行」：小猪和三个花盆');
  const bal = () => S.derive().balance; const P = () => S.derive().piggy; let b0 = bal();
  await tap('.bk-pig', 400); await tap('[data-n="100"]'); await tap('[data-ok]', 1900); ok(P().balance === 100 && b0 - bal() === 100, '小猪：存 100');
  ok(/100/.test(m.$('.bk-pl').textContent), '小猪底下写着 100');
  await tap('.bk-pig', 400); await tap('[data-way="out"]'); await tap('[data-st="-"]'); ok(/90/.test(last().querySelector('.bk-v').textContent), '减号按 10 个走：100 → 90'); await tap('[data-ok]', 1400); ok(P().balance === 10, '拿出来 90，剩 10');
  // 种
  await tap('[data-pot="0"]', 400); ok(last().querySelectorAll('.bk-term').length === 3, '种多久：三样'); await tap('[data-t="14"]'); await tap('[data-n="200"]'); ok(/280/.test(last().querySelector('.bk-get').textContent), '200 种 14 天：写着到时候是 280');
  b0 = bal(); await tap('[data-ok]', 1900); ok(P().slots[0]?.n === 200 && b0 - bal() === 200, '种下去了，口袋少 200');
  await tap('[data-pot="0"]', 400); await tap('[data-dig]', 500); ok(/现在挖只拿回 200/.test(last().textContent), '提前挖要再问一次'); await tap('[data-a="yes"]', 700); ok(!P().slots[0] && bal() === b0, '提前挖：拿回 200，不多不少');
  // 收获（补一盆 8 天前种的）
  past(8, { type: 'bank', op: 'plant', slot: 1, n: 100, t: 7, r: 15 }); await sleep(300); await tap('.cp-back', 500); ok(/1 盆能收了/.test(m.$('.hl-bank').textContent), '海报上写着「1 盆能收了」'); await tap('[data-bank]', 900);
  b0 = bal(); await tap('[data-pot="1"]', 1500); ok(/长好啦/.test(last().textContent) && /15/.test(last().querySelector('.bk-cnt').textContent), '收获：长出来的数到 15'); await tap('[data-h="more"]', 500);
  ok(P().slots[1]?.n === 115 && bal() === b0 && S.derive().stats.bankAgain === 1, '连本带利再种：115 又种下去，口袋不变'); await pops();
  past(8, { type: 'bank', op: 'plant', slot: 2, n: 100, t: 7, r: 15 }); await sleep(300); await tap('.cp-back', 500); await tap('[data-bank]', 900); b0 = bal(); await tap('[data-pot="2"]', 1500); await tap('[data-h="out"]', 1500); ok(bal() - b0 === 115 && !P().slots[2], '收进口袋：多 115');
  await tap('[data-book]', 500); ok(title() === '小账本' && last().querySelectorAll('.bk-list p').length >= 6, '小账本：一行一笔'); await tap('.cp-back', 500);
  // 零花钱
  await tap('[data-money]', 600); ok(title() === '换零花钱', '进「换零花钱」'); const r = S.moneyStatus().rate; b0 = bal(); const L = S.moneyStatus().left;
  const setY = async (n) => { for (let i = 0; i < 20 && Number(last().querySelector('.bk-v').textContent) > n; i++) await tap('[data-st="-"]', 60); };
  await setY(2); await tap('[data-chg]', 1900); ok(S.derive().purse === 2 && b0 - bal() === 2 * r && !S.derive().couponsWaiting.some((c) => c.money), `先攒着：花 ${2 * r}，攒下 2 元，没有券`);
  await tap('[data-way="now"]'); await setY(1); await tap('[data-chg]', 1900); ok(S.derive().purse === 2 && S.derive().couponsWaiting.some((c) => c.money === 1), '现在要：多一张 1 元的券'); ok(S.moneyStatus().left === L - 3, '两样都算这周换的');
  await pops(); await tap('[data-goal]', 400); last().querySelector('.bk-name').value = '贴纸'; await tap('[data-n="10"]'); await tap('[data-ok]', 500); ok(/想买贴纸，还差 8 元/.test(last().textContent), '定下想买的：还差 8 元');
  await tap('[data-use]', 400); last().querySelector('.bk-name').value = '铅笔'; await tap('[data-ok]', 500); ok(S.derive().purse === 0 && S.derive().couponsWaiting.some((c) => c.money === 2), '用掉 2 元：变成一张券'); await pops();
  await tap('.cp-back', 500); await tap('.cp-back', 500); await pops(); await tap('[data-bank]', 900); await tap('[data-money]', 600); // 先回大厅，把攒着的勋章弹框收掉
  await tap('[data-tick]', 900); ok(title() === '券包', '点「等爸妈给你」去券包'); await tap('[data-subback]', 400); ok(title() === '大厅', '券包 → 大厅');
  ok(his._stack.length === base, `历史记录不多不少（${his._stack.length} / ${base}）`);
  // 家长关掉以后，存着的还能拿
  S.setScopedSettings('all', { bankOn: false }); await tap('[data-bank]', 900); await tap('.bk-pig', 400); await tap('[data-ok]', 1300); ok(P().balance === 0, '银行关了：存着的照样能拿出来'); ok(!m.$('.bk-dig'), '花盆上没有加号了');
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
