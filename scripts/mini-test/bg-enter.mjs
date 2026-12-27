// 小程序后台自测 · 怪进场：node scripts/mini-test/bg-enter.mjs（约 30 秒）
// 七张图最靠顶的三个坑种上强植物，出几种怪：整个身子走进画面以前不许掉血；截一张刚能打那一刻的图 out/bg-enter-<地图>.jpg
import { boot, sleep, testState } from './bg-lib.mjs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
let bad = 0;
const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  m.$$('.modal-bg').forEach((x) => x.remove());
  const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window;
  const S = m.load('web/store.js'); const { runBattle } = m.load('learn/lib/arena.js'); const e0 = m.errors.length;
  for (const map of ['meadow', 'farm', 'river', 'orchard', 'beach', 'snow', 'mushroom']) {
    win.__battle = null; win.__battleTest = null; let over = false;
    runBattle({ deck: ['corn', 'dragon_fire', 'archmage'], st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map }, onEnd: () => { over = true; } });
    for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50);
    const b = win.__battle; const T = win.__battleTest; await sleep(400);
    const go = () => { const st = b.state; if (st.placing) { b.slot(0); return false; } if (st.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); return false; } if (st.paused) { (m.$('[data-a="introok"]') || m.$('.modal-bg .m-x') || m.$('.nq [data-quit]') || m.$('#bt-overlay [data-a="foeok"]'))?.click(); return false; } return true; };
    for (let i = 0; i < 200 && !(go() && b.state.clock > 300); i++) { b.run(33); await sleep(10); }
    const top = T.slots().map((q, i) => [q.y, i]).sort((x, y) => x[0] - y[0]).slice(0, 3); top.forEach(([, i], k) => { T.put(i, ['corn', 'dragon_fire', 'archmage'][k]); });
    const out = [];
    for (const [type, body] of [['normal', 0.17], ['bucket', 0.17], ['BOSS', 0.24]]) {
      T.wipe(); b.run(1500); T.spawn(type); T.tough(5000); let hit = null; let t = 0; const max = 1;
      for (; t < 20000 && !hit; t += 33) { if (!go()) await sleep(5); b.run(33); const f = T.foes().find((q) => q.max > 20000); if (!f) { hit = { gone: true }; break; } if (f.hp < f.max) hit = f; }
      if (type === 'normal') { b.draw(); m.shot(m.$$('canvas.game').at(-1), `${OUT}bg-enter-${map}.jpg`); }
      out.push(`${type} ${hit?.gone ? '没了' : hit ? hit.y : `没挨打 ${JSON.stringify([T.st(), T.foes().map((f) => [f.d, f.y, f.inn, f.hide, f.sk])])}`}（${(t / 1000).toFixed(1)} 秒）`); if (hit && !hit.gone && (hit.y < body || !hit.inn)) ok(false, `${map} ${type} 身子还没进来就挨打：脚在 ${hit.y}`); if (!hit || hit.gone || !max) ok(false, `${map} ${type}：${out.at(-1)}`);
    }
    ok(true, `${map}：${out.join('，')}`);
    m.$('#bt-quit')?.onclick?.(); for (let i = 0; i < 20 && !over; i++) { await sleep(30); m.$('.modal-bg [data-a="yes"], .modal-bg .btn.red')?.click(); }
  }
  ok(m.errors.length === e0, `没有报错 ${[...new Set(m.errors.slice(e0))].slice(0, 2).join(' | ')}`);
} catch (e) { ok(false, `中断：${e.stack.split('\n').slice(0, 4).join(' ')}`); }
m.end(); process.exit(bad ? 1 : 0);
