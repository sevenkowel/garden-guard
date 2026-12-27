// 小芽大进化的门口（约 6 秒）：node scripts/mini-test/bg-evogate.mjs。大厅海报点得进去、没局数说清楚、打满 30 秒才算一局、和别的大游戏合用局数、成绩记下来、收得干净
import { boot, sleep, testState } from './bg-lib.mjs';
process.on('unhandledRejection', (e) => { console.log('✗ 报错', e?.stack || e); process.exit(1); }); setTimeout(() => { console.log('✗ 超过 55 秒，停了'); process.exit(1); }, 55000);
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ width: 390, height: 844, storage: testState(), wxMore: { getAccountInfoSync: () => ({ miniProgram: { envVersion: 'release' } }) } });
try {
  const S = m.load('web/store.js'); await m.load('web/study.js').loadLearn(); const B = m.load('learn/lib/raid-base.js'); const app = m.load('web/app.js'); const win = m.load('dom/bom.js').window; const kid = S.currentKid();
  const top = () => [...m.$$('.modal-bg')].pop(); const pops = async () => { for (let i = 0; i < 8; i++) { const b = top(); if (!b) return; await m.tap(b.querySelector('.m-x, [data-a="x"], [data-a="ok"], button')); await sleep(420); } }; const until = async (f, ms = 6000) => { for (let i = 0; i < ms / 50 && !f(); i++) await sleep(50); return !!f(); };
  const T = () => win.__evo; const cv = () => m.$('canvas.da-cv'); const ends = () => S.derive(kid).events.filter((e) => e.key === 'evo:end'); const hall = async () => { app.go('sport'); await until(() => m.$('.lb-evo')); await pops(); };
  await sleep(500); await pops(); await hall(); ok(!!m.$('.lb-evo') && !!m.$('.lb-tale'), '大厅里有小芽大进化，和木剑传说并排'); await m.tap('.lb-evo'); ok(await until(top) && /任务/.test(top().textContent) && !cv(), '今天还没有局数：说清楚怎么开一局，不进去'); await pops();
  S.addEvent({ type: 'task', key: 'water', label: '自测', sun: 5, kid }); await hall(); await m.tap('.lb-evo'); ok(await until(() => cv() && T()?.page === 'home'), '做完 1 个任务：进得去，先看到出发页');
  T().begin(); const { g, st } = T(); st.hold = true; for (let i = 0; i < 30; i++) g.step(33, 0, 0); st.render(33); ok(B.base().today === 0, '刚开始不算一局'); g.t = 31; g.hp = g.hpm; st.render(33); ok(B.base().today === 1 && B.base().left === 0, '打满 30 秒算一局，别的大游戏也少一局');
  g.kills = 321; g.over = 'lose'; g.offer = null; st.render(33); st.render(33); ok(ends().length === 1 && ends()[0].kills === 321 && ends()[0].met.length >= 1, '成绩记下来了，只记一次'); T().close(); ok(await until(() => !cv()), '收得干净'); ok(!m.errors.length, `没有报错${m.errors.slice(0, 3).join(' | ')}`);
} catch (e) { bad++; console.log('✗', e.stack); }
console.log(bad ? `✗ ${bad} 处不对` : '✓ 全部通过'); process.exit(bad ? 1 : 0);
