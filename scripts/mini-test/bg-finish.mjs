// 真的打到最后（2027-01-01）：node scripts/mini-test/bg-finish.mjs <battle|dg|tower>。别的自测多半只看开头几波、几间，第 10 波大王出不来、直接算赢就漏过去了
//   battle 每日对战打满 10 波：大王真的走出来、真的被打倒、出结算；dg 地下城从第 1 间打到 Boss，走到开箱页；tower 爬塔打完第 10 层的大王，自己停下，走到开箱页
//   假人：对战的植物加力气；地下城主角不会倒、力气大一点，祝福、走门、石碑、商人、按钮都真的走一遍。怪不搬、不秒杀，血要一下一下掉完。难不难在 sim-*.mjs 里量
import { boot, sleep, testState } from './bg-lib.mjs'; import { fileURLToPath } from 'node:url';
const OUT = fileURLToPath(new URL('./out/', import.meta.url)); const PART = process.argv[2]; if (!['battle', 'dg', 'tower'].includes(PART)) { console.log('✗ 要写打哪一个：battle dg tower'); process.exit(1); }
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; let Y = null;
const m = await boot({ storage: testState(), spy: { 'learn/lib/dgrun-ui.js': (o) => ({ openDgRun: (a) => { Y = o.openDgRun(a); return Y; } }) } });
try {
  m.$$('.modal-bg').forEach((x) => x.remove()); m.load('dom/globals.js').location.search = '?nosync'; const win = m.load('dom/globals.js').window; const S = m.load('web/store.js');
  if (PART === 'battle') {
    const B = m.load('web/battle.js'); S.addEvent({ type: 'task', key: 'water', label: '自测', sun: 5, kid: S.currentKid() });
    B.runBattle({ deck: B.deckPool(S.derive()).slice(0, 5), st: { ...S.battleStatus(S.derive()), bonusPicks: 5 } }); for (let i = 0; i < 80 && !win.__battleTest; i++) await sleep(100);
    const b = win.__battle; const T = win.__battleTest; ok(!!b && !!T, '对战开起来了'); const waves = new Set(); let boss = null; let low = 1; const T0 = Date.now(); let n = 0; let pow = 0; let shot = false; m.mute(m.$('canvas.game'), true);
    while (Date.now() - T0 < 240e3) {
      const q = b.state; if (q.finished) break; if (q.wave) waves.add(q.wave);
      for (const f of q.foes) if (f.boss) { boss ||= { wave: q.wave, max: f.max }; if (q.wave === 10) low = Math.min(low, f.hp / f.max); if (q.wave === 10) boss.last = true; }
      if (q.foes.some((f) => f.boss) && q.wave === 10 && !shot && m.$('canvas.game')?._off) { shot = true; m.mute(m.$('canvas.game'), false); b.run(400); m.shot(m.$('canvas.game'), `${OUT}bg-finish-battle.jpg`); m.mute(m.$('canvas.game'), true); }
      if (q.placing) { b.slot(0); continue; } if (q.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); continue; }
      if (q.paused) { const x = m.$('[data-a="introok"]') || m.$('.modal-bg .m-x') || m.$('#bt-overlay [data-a="foeok"]'); if (x) x.click(); else await sleep(20); }
      if (q.plants.length > pow) { pow = q.plants.length; T.pow(4); } T.hearts(5); b.run(250); if (++n % 4 === 0) await sleep(0);
    }
    const end = b.state; ok([...Array(10)].every((_, i) => waves.has(i + 1)), `十波都打到了：${[...waves].join(' ')}`); ok(!!boss?.last, `第 10 波大王走出来了（${boss ? `血 ${boss.max}` : '一直没见到'}）`); ok(low < 0.5, `大王是真的被打掉血的（最低见到 ${Math.round(low * 100)}%）`); ok(end.finished && end.hearts > 0, `守住了，还剩 ${end.hearts} 颗心`);
    m.mute(m.$('canvas.game'), false); for (let i = 0; i < 150 && !m.$('.br-card'); i++) { m.$('#bt-overlay [data-a="next"]')?.click(); await sleep(100); } ok(!!m.$('.br-card.won'), `走到了赢的结算${m.$('.br-card') ? '' : '（没出来）'}`);
  } else {
    const D = m.load('web/dungeon.js'); const app = m.load('web/app.js'); const tw = PART === 'tower'; for (let i = 0; i < 3; i++) S.addEvent({ type: 'task', cat: 'study', key: 'read', label: `自测 ${i}`, sun: 1, kid: S.currentKid() });
    const btn = { dataset: tw ? { dgtower: '1' } : { dgtheme: 'cellar' } }; D.onDungeonClick(btn, () => app.render?.()); for (let i = 0; i < 100 && !Y; i++) await sleep(100); ok(!!Y, `${tw ? '爬塔' : '地下城'}开起来了`); const { g, st } = Y; const cv = m.$('canvas.da-cv'); st.hold = true;
    const q = () => st.w / 400; const tap = (x, y) => { m.touch(cv, 'start', [[5, x * q(), y * q()]]); m.touch(cv, 'end', [[5, x * q(), y * q()]]); }; const kinds = new Set(); let boss = null; let low = 1; let shot = 0; const T0 = Date.now(); let n = 0; let doorT = 0; g.H.atk *= 4; m.mute(cv, true); const floors = new Set();
    while (!g.over && !g.cleared && Date.now() - T0 < 240e3) {
      kinds.add(g.room?.k); floors.add(g.floor); g.p.hp = g.p.max; const e = g.foes.find((f) => f.kind === 'boss' || f.boss); if (e) { boss ||= e.name || e.key || '有'; low = Math.min(low, e.hp / (e.max || e.hp)); if (!shot++) { m.mute(cv, false); st.render(33); m.shot(cv, `${OUT}bg-finish-${PART}.jpg`); m.mute(cv, true); } }
      if (g.phase === 'bless') { tap(200, (st.h / q()) * 0.5); if (++n % 20 === 0) await sleep(5); } else if (g.phase === 'quiz') { if (Y.quiz?.qs) { Y.quiz.start = true; Y.answer(Y.quiz.qs[0].a); st.render(33); Y.endQuiz(); } else await sleep(30); } else if (g.phase === 'shop') { st.render(33); g.leaveRoom(); } else if (g.phase === 'doors' && ++doorT % 30 === 1) { const d = (tw && g.floor >= 10 && g.doors.find((z) => z.k === 'exit')) || g.doors[0]; tap(d.x / (g.width / 400), d.y - 40); }
      if (g.phase === 'fight') { const f = g.foes.filter((z) => z.hp > 0).sort((a, b) => Math.hypot(a.x - g.p.x, a.y - g.p.y) - Math.hypot(b.x - g.p.x, b.y - g.p.y))[0]; const k = st.keys; for (const a of ['arrowleft', 'arrowright', 'arrowup', 'arrowdown']) k.delete(a); if (f && Math.hypot(f.x - g.p.x, f.y - g.p.y) > 70) { if (Math.abs(f.x - g.p.x) > 20) k.add(f.x > g.p.x ? 'arrowright' : 'arrowleft'); if (Math.abs(f.y - g.p.y) > 20) k.add(f.y > g.p.y ? 'arrowdown' : 'arrowup'); } } else st.keys.clear();
      st.render(33); if (++n % 30 === 0) await sleep(0);
    }
    ok(tw ? floors.size >= 10 : g.cleared, tw ? `爬了 ${floors.size} 层` : `打到最后通关了（走过 ${[...kinds].join(' ')}，第 ${g.floor} 层第 ${g.rm + 1} 间）`); ok(!!boss && low < 0.6, `大王出来过，是打倒的（${boss}，最低见到 ${Math.round(low * 100)}%）`);
    st.keys.clear(); m.mute(cv, false); for (let i = 0; i < 300 && m.$('.da-arena'); i++) { st.render(33); if (i % 5 === 0) await sleep(5); } ok(!m.$('.da-arena'), '自己收起来了'); for (let i = 0; i < 80 && !m.$('.modal-bg'); i++) await sleep(100); const t = m.$('.modal-bg')?.textContent || ''; ok(tw ? /第 1\d 层/.test(t) : /通关/.test(t), `走到了开箱页：「${t.slice(0, 24)}」`); const r = S.derive().events.filter((e) => e.type === 'dg_run').pop(); ok(tw ? r?.reached >= 10 : r?.cleared === true, '这一趟记下来了');
  }
} catch (e) { ok(false, `中断：${e.stack}`); }
m.report(ok); process.exit(bad ? 1 : 0);
