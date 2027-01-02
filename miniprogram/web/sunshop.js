// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 用阳光买（2027-01-02，TAI-126）：在游戏里花阳光只有这一本账。货单、价钱、怎么去重、怎么退都在这里，只算数，Node 里能测（scripts/test-sunshop.mjs）
//   别的游戏要卖东西：GOODS 加一行，页面问 store.js 的 shopSee(东西)，点了调 shopBuy(东西, 自己要记的字段)。别自己 addEvent，也别自己减阳光
//   一次买 = 一条 spend 记录（kind: 'shop'），扣阳光和给东西是同一条，所以不会扣了没给、给了没扣。旧版不认得 shop，照样扣这笔，余额一样
//   - 吃掉就没的（点心）：不写 round，几条算几份。一天吃几块归那个游戏管
//   - 只买一次的（once，新宠物、时装）：带 round，第几回买。两台都没网、都买了会有两条一样的 round，只认编号小的那条，另一条不扣（不比时间：服务器会改设备的钟）
//     撤销了其中任何一条，这一回就不算，阳光退回，别的设备带来的那条不会顶上；以后再买是下一回
//   只卖外观和附属的（宠物、点心、时装、勋章、称号），不卖武器、防具、首饰，也不卖强化石这些养装备的材料（主人定）
export const SHOPS = { dun: '雾海传说' };
// n 名字、sun 默认价（家长能改）、lim [一格, 最少, 最多]、once 只买一次、on 摆不摆出来、back 撤销时跟家长说的话
const SNACK = { shop: 'dun', sun: 5, lim: [1, 1, 50], unit: '一块', on: true, back: '这块点心就不算喂过了。宠物已经长大的，不会变回去' };
const PET = { shop: 'dun', sun: 200, lim: [10, 10, 1000], unit: '一只', once: true, on: false, back: '这只宠物会先离开。以后再接回来，它还是原来那么大' };
export const GOODS = {
  snack_berry: { ...SNACK, n: '蓝莓' }, snack_cookie: { ...SNACK, n: '小饼干' }, snack_apple: { ...SNACK, n: '脆苹果' },
  pet_owl: { ...PET, n: '小鸮' }, pet_otter: { ...PET, n: '水獭' }, pet_bat: { ...PET, n: '卷轴小蝠' }, // 3.3.0 不卖，也不写「即将上新」；要卖把 on 改成 true
};
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const goodOf = (item) => (typeof item === 'string' && has(GOODS, item) ? GOODS[item] : null);
export const isShop = (e) => e?.type === 'spend' && e.kind === 'shop';
// 现在的价：家长改过的用家长的，写坏了的用默认
export function priceOf(item, s) { const g = goodOf(item); if (!g) return 0; const v = s?.sunShopPrice?.[item]; return typeof v === 'number' && Number.isFinite(v) ? Math.max(g.lim[1], Math.min(g.lim[2], Math.round(v))) : g.sun; }
export const dayCap = (s) => { const v = s?.sunShopDay; return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.round(v)) : 300; };

// 一个孩子的这本账：events 是 TA 的全部记录（撤销了的也要给），gone(e) 这条撤销了没有
//   has 买过、现在算数的（东西 → 那条记录）；paid 真的扣了阳光的那些记录的编号；next(东西) 再买是第几回；today 今天花了多少；back(记录) 撤销它能退多少
export function readShop(events, gone, today) {
  const paid = new Set(); const own = new Map(); const top = new Map(); const sets = new Map(); let spent = 0;
  for (const e of events) {
    if (!isShop(e)) continue;
    if (!(e.round > 0)) { if (!gone(e)) paid.add(e.id); continue; }
    const k = `${e.item}|${e.round}`; const g = sets.get(k); top.set(e.item, Math.max(top.get(e.item) || 0, e.round));
    if (!g) sets.set(k, { e, off: gone(e) }); else { if (e.id < g.e.id) g.e = e; g.off ||= gone(e); }
  }
  // 同一样东西只付一次：几回都算数（撤销了、又买了、又把撤销的恢复）时，认最早那一回
  const live = new Map(); for (const g of sets.values()) if (!g.off) { const l = live.get(g.e.item) || []; l.push(g.e); live.set(g.e.item, l); }
  for (const [item, l] of live) { l.sort((a, b) => a.round - b.round); own.set(item, l[0]); paid.add(l[0].id); }
  for (const e of events) if (isShop(e) && paid.has(e.id) && e.day === today) spent += e.sun;
  const back = (e) => { if (!(e.round > 0)) return paid.has(e.id) ? e.sun : 0; const l = live.get(e.item); return l?.[0].round === e.round ? l[0].sun - (l[1]?.sun || 0) : 0; };
  return { has: own, paid, today: spent, back, next: (item) => (top.get(item) || 0) + 1 };
}

// 能不能买：{ ok, sun 价钱, lack 还差几点, why 为什么不行, say 给孩子看的一句话 }。页面和 shopBuy 问的是同一处，不会一个说能买、一个不让
export function seeGood(item, { s, book, balance }) {
  const g = goodOf(item); const sun = priceOf(item, s); const cap = dayCap(s); const left = Math.max(0, cap - book.today); const no = (why, say, more = {}) => ({ ok: false, item, sun, left, lack: 0, why, say, ...more });
  if (!g || !g.on) return no('none', '这个现在没有卖');
  if (g.once && book.has.has(item)) return no('have', '已经有了');
  if (s.sunShopOn === false) return no('off', '爸妈先把这里关上了，想要可以和他们说');
  if (sun > balance) { const lack = sun - balance; return no('sun', `还差 ${lack} 阳光，做个任务、课堂过关一组就能攒`, { lack }); }
  if (sun > cap) return no('cap', `爸妈定的一天最多花 ${cap} 阳光，这个要 ${sun}，和他们商量一下`);
  if (sun > left) return no('day', left ? `今天还能花 ${left} 阳光，这个要 ${sun}，明天再来` : '今天花得够多了，明天再来');
  return { ok: true, item, sun, left, lack: 0, why: '', say: '' };
}
