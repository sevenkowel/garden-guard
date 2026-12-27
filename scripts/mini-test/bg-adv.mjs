// 冒险难度解锁自测（12-24）：node scripts/mini-test/bg-adv.mjs（约 5 秒）
// 普通 50 关全过才开困难，困难 50 关全过才开噩梦；难度在冒险页顶上换，关卡页里没有
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
// 存档里先放一条以前打过的困难（老规则下打的）
const st0 = testState(); const old = JSON.parse(st0['garden-guard-state-v1']); old.events.push({ ...old.events[0], id: 'mbg2', type: 'adventure', kind: undefined, key: 'day-1', mode: 'hard', plant: 'pea', stars: 1, sun: 0, reps: { jack: 9, squat: 0, arms: 0 }, label: '冒险' }); st0['garden-guard-state-v1'] = JSON.stringify(old);
const m = await boot({ storage: st0 });
try {
  for (let i = 0; i < 6 && m.$('.modal-bg'); i++) await m.tap(m.$$('.modal-bg button').pop());
  const S = m.load('web/store.js'); const { LEVELS } = m.load('web/data.js'); const A = m.load('web/adventure.js'); const app = m.load('web/app.js');
  const reps = { jack: 1, squat: 1, arms: 1 };
  const open = (k) => S.derive().advModeOpen('day', k);
  const pass = (ls, st, mode) => { for (const l of ls) S.finishAdventure(l.id, st, reps, mode, 'pea'); };
  const go = () => m.$('.ad-go')?.textContent || '';
  const draw = async (mode) => { A.pickMode(mode); app.render(); await sleep(120); };
  if (S.derive().testAll) ok(false, '测试存档是全解锁的，量不了');
  else {
    ok(!open('hard') && !open('nm'), '刚开始：困难、噩梦都锁着');
    pass(LEVELS.slice(0, 49), 3);
    ok(!open('hard') && !S.derive().advUnlocked('day-1', 'hard'), '普通过了 49 关：困难还锁着');
    ok(S.derive().advMode.hard['day-1'] === 1, '以前打过的困难进度还在');
    await m.tap('#tabbar [data-tab="sport"]'); await sleep(200); await m.tap('[data-sportsec="adv"]'); await sleep(200); await draw('hard');
    ok(/还差 1 关/.test(m.$('.wl-need')?.textContent || '') && m.$$('.wl-w.locked').length === 5 && /去打普通/.test(go()), '困难页：写着还差 1 关，五张地图带锁，按钮去打普通');
    pass(LEVELS.slice(49), 1);
    ok(open('hard') && !open('nm'), '普通 50 关全过：困难开了，噩梦还锁着');
    await draw('hard');
    ok(!m.$('.wl-need') && /第 2 关/.test(go()), '困难接着从没过的那一关打');
    await m.tap('[data-openworld="day"]'); await sleep(200);
    ok(!m.$('[data-advmode]') && !!m.$('.ad-dock .ad-who') && /第 2 关/.test(go()), '关卡页：没有难度切换，底下是出战植物和开始第 2 关');
    pass(LEVELS, 1, 'hard');
    ok(open('nm') && S.derive().advUnlocked('day-1', 'nm'), '困难 50 关全过（一颗星就行）：噩梦开了');
  }
} catch (e) { ok(false, e.stack); }
process.exit(bad ? 1 : 0);
