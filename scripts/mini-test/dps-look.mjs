// 量一株植物每分钟打多少伤害（2027-01-01）：node scripts/mini-test/dps-look.mjs 植物,植物…   （一株约 10 秒；LEN=秒数，默认每样量 60 秒；OLD=1 换成按身体算的老打法，和新打法一比就知道系数是几倍）
// 三样：打一群（3 只铁桶挨着走）、打一只、打大王。怪钉在射程里、打不死；升级选卡不弹，所以几株底子一样，能放在一起比
import { boot, sleep, testState } from './bg-lib.mjs';
const LEN = (+process.env.LEN || 60) * 1000; const keys = (process.argv[2] || 'gp_brick2').split(','); process.on('unhandledRejection', (e) => { console.log('✗', e?.stack || e); process.exit(1); });
const m = await boot({ storage: testState() }); m.$$('.modal-bg').forEach((x) => x.remove()); const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window; const S = m.load('web/store.js'); const { PLANTS } = m.load('web/data.js'); const { runBattle } = m.load('learn/lib/arena.js');
for (const k of keys) {
  runBattle({ deck: [k], st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: 'meadow' }, onEnd() {} }); for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(30); const b = win.__battle; const T = win.__battleTest; await sleep(100);
  const go = () => { const st = b.state; if (st.placing) { b.slot(0); return false; } if (st.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); return false; } if (st.paused) { (m.$('[data-a="introok"]') || m.$('.modal-bg .m-x') || m.$('.nq [data-quit]') || m.$('#bt-overlay [data-a="foeok"]'))?.click(); return false; } return true; };
  for (let i = 0; i < 200 && !(go() && b.state.clock > 300); i++) { if (b.state.clock > 0) T.plain(); b.run(33); await sleep(4); }
  const D = T.dims(); const L = T.slots(); const mid = (q) => Math.hypot(q.x * D.unit - D.w / 2, q.y * D.unit - D.h / 2); const si = L.reduce((a, q, i) => (mid(q) < mid(L[a]) ? i : a), 0); const out = [];
  for (const [name, type, n] of [['打一群', 'bucket', 3], ['打一只', 'bucket', 1], ['打大王', 'BOSS', 1]]) {
    T.mvOff(!!process.env.OLD); T.wipe(); for (let i = 0; i < 20; i++) { go(); b.run(33); if (i % 5 === 0) await sleep(1); } T.plain(); T.put(si, k); T.pin(si, type, n, 0.09); T.hold(); T.tough(9000); const a = b.state.clock;
    for (let i = 0; b.state.clock - a < LEN && i < LEN / 10 && !b.state.finished; i++) { if (!go()) await sleep(3); T.plain(); b.run(33); T.heal(); if (i % 300 === 0) await sleep(1); }
    const p = T.plants().filter((q) => q.k === k).sort((x, y) => y.d - x.d)[0]; const sec = (b.state.clock - a) / 1000; out.push(`${name} ${Math.round((p?.d || 0) / sec * 60)}${sec < LEN / 1100 ? `（只量了 ${Math.round(sec)} 秒，${m.$('#bt-overlay')?.hidden === false ? '有东西弹着' : b.state.finished ? '这局完了' : ''}）` : ''}${p?.ups ? `（多了 ${p.ups} 次强化）` : ''}`);
  }
  console.log(`${k} ${PLANTS[k]?.name} ${PLANTS[k]?.rarity}：每分钟 ${out.join('，')}`); (m.$('[data-a="quit"]') || {}).click?.(); b.stop?.(); m.$$('.modal-bg').forEach((q) => q.remove()); m.$$('.battle, #battle').forEach((q) => q.remove()); win.__battleTest = null; await sleep(30);
}
const e = [...new Set(m.errors)]; if (e.length) console.log(`✗ 报错 ${e.slice(0, 2).join(' | ')}`); m.end(); process.exit(e.length ? 1 : 0);
