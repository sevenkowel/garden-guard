// 小程序后台自测 · 对战：node scripts/mini-test/bg-battle.mjs（不开微信开发者工具）：快进打一局，看有没有报错
import { boot, sleep, testState } from './bg-lib.mjs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
let bad = 0;
const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  m.$$('.modal-bg').forEach((x) => x.remove());
  m.load('dom/globals.js').location.search = '?nosync'; // 对战的测试接口只在测试模式里有
  const win = m.load('dom/globals.js').window;
  const S = m.load('web/store.js');
  const B = m.load('web/battle.js');
  B.runBattle({ deck: B.deckPool(S.derive()).slice(0, 5), st: { ...S.battleStatus(S.derive()), bonusPicks: 5 } }); // 自动玩家不会挑位置，开局多选几张，不然三成会在第 1 波就输
  for (let i = 0; i < 40 && !win.__battle; i++) await sleep(100);
  const b = win.__battle;
  ok(!!b, '对战开起来了');
  const t0 = Date.now();
  let wave = 0;
  while (Date.now() - t0 < 35000) {
    const st = b.state;
    wave = Math.max(wave, st.wave || 0);
    if (st.finished || wave >= 6) break;
    if (st.placing) { b.slot(0); continue; }
    if (st.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); continue; }
    if (st.paused) {
      const x = m.$('[data-a="introok"]') || m.$('.modal-bg .m-x') || m.$('#bt-overlay [data-a="foeok"]');
      if (x) x.click(); else await sleep(20);
    }
    b.run(500);
    await sleep(0);
  }
  ok(wave >= 2, `打到第 ${wave} 波${b.state.finished ? '，这局结束了' : ''}`);
  await sleep(300);
  const cv = m.$('canvas.game');
  if (cv?._off) m.shot(cv, `${OUT}bg-battle.jpg`);
  ok(!m.tree().length, '界面节点都有模板');
} catch (e) { ok(false, `中断：${e.stack}`); }
m.report(ok);
process.exit(bad ? 1 : 0);
