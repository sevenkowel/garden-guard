// 小程序后台自测 · 出招图：node scripts/mini-test/bg-pose.mjs [六株植物…]（约 15 秒；不写就用默认的两组）
// 对战里种几株没觉醒的植物、放几种怪，截「平时」和「出手」各一张，看脚有没有对齐、大小有没有跳：out/bg-pose-1..n.jpg
import { boot, sleep, testState } from './bg-lib.mjs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('./out/', import.meta.url)); let bad = 0;
const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  m.$$('.modal-bg').forEach((x) => x.remove());
  const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window;
  const S = m.load('web/store.js'); const { runBattle } = m.load('learn/lib/arena.js'); const e0 = m.errors.length;
  let n = 0;
  for (const deck of process.argv[2] ? [process.argv.slice(2, 8)] : [['pea', 'nut', 'sunflower', 'broom', 'star', 'spring'], ['double_pea', 'galaxy_pea', 'giant_shroom', 'comet', 'hug_pea', 'company']]) {
    win.__battle = null; win.__battleTest = null; let over = false;
    runBattle({ deck, st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: n ? 'mushroom' : 'meadow' }, onEnd: () => { over = true; } });
    for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50);
    const b = win.__battle; const T = win.__battleTest; await sleep(500);
    const go = () => { const st = b.state; if (st.placing) { b.slot(0); return false; } if (st.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); return false; } if (st.paused) { (m.$('[data-a="introok"]') || m.$('.modal-bg .m-x') || m.$('#bt-overlay [data-a]'))?.click?.(); return false; } return true; };
    for (let i = 0; i < 200 && !(go() && b.state.clock > 300); i++) { b.run(33); await sleep(8); }
    deck.forEach((k, i) => T.put(i, k)); T.wipe();
    for (const z of ['normal', 'cone', 'bucket', 'pole', 'bat', 'BOSS']) { T.spawn(z); for (let i = 0; i < 40; i++) { go(); b.run(33); } }
    T.tough(9000);
    for (let i = 0; i < 260; i++) { if (!go()) await sleep(4); b.run(33); if ([120, 130, 190, 197, 259].includes(i)) { b.draw(); await sleep(60); b.draw(); m.shot(m.$$('canvas.game').at(-1), `${OUT}bg-pose-${++n}.jpg`); } }
    m.$('#bt-quit')?.onclick?.(); for (let i = 0; i < 20 && !over; i++) { await sleep(30); m.$('.modal-bg [data-a="yes"], .modal-bg .btn.red')?.click(); }
  }
  ok(m.errors.length === e0, `没有报错 ${[...new Set(m.errors.slice(e0))].slice(0, 3).join(' | ')}`);
} catch (e) { ok(false, `中断：${e.stack.split('\n').slice(0, 4).join(' ')}`); }
m.end(); process.exit(bad ? 1 : 0);
