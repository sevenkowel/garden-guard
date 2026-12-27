// 小游戏屋的「做一组题，玩一局」：node scripts/mini-test/bg-playquiz.mjs（约 10 秒）。按孩子手机上的体验版来（不是开发模式）：真的点完一组题，看换到几局、一天到顶了没有
import { boot, sleep, testState } from './bg-lib.mjs'; import { fileURLToPath } from 'node:url';
const OUT = fileURLToPath(new URL('./out/', import.meta.url)); void OUT; let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState(), wxMore: { getAccountInfoSync: () => ({ miniProgram: { envVersion: 'trial' } }) } });
try {
  const S = m.load('web/store.js'); const R = m.load('play/lib/rules.js'); const H = m.load('play/lib/house.js'); await sleep(400); const st = () => R.playState(); m.$$('.modal-bg').forEach((x) => x.remove());
  ok(!st().free, `不是开发模式，局数会算（现在 ${st().left} 局，${st().why}）`); H.openHouse(); await sleep(300); R.pickGame('box');
  const quiz = async () => { await m.load('web/study.js').playQuiz((r) => { quiz.res = r; }); quiz.res = undefined; for (let i = 0; i < 70 && quiz.res === undefined; i++) { const box = [...m.$$('.modal-bg')].pop(); if (!box) break; const b = box.querySelector('[data-next], [data-done], [data-again]') || box.querySelector('[data-opt]:not([disabled])') || (box.querySelector('[data-k]') && (await m.tap(box.querySelector('[data-k="1"]')), await sleep(20), box.querySelector('[data-submit]'))); if (!b) { await sleep(60); continue; } await m.tap(b); await sleep(25); } return quiz.res; };
  /* 抽到拼字、教具那种要动手摆的题，自动点不了，换一组再来 */ let r = null; for (let t = 0; t < 8 && !r; t++) { r = await quiz(); if (!r) { const l = m.$$('.modal-bg'); l[l.length - 1]?.remove(); } } ok(r && r.total >= 5, `真的点完一组题：对 ${r?.correct} / ${r?.total}`); ok(!st().open.has('box'), '光做题不算过关，要答对 3 题才记'); m.$$('.modal-bg').forEach((x) => { if (!x.querySelector('.cp-page') || x.querySelector('.nq')) x.remove(); });
  R.passSet({ correct: 4, total: 5 }); const a = st(); ok(a.open.has('box') && a.left === 1, `过关一组：推箱子打开，送 ${a.left} 局`); R.goGame('box'); const b = st(); ok(b.left === 0 && b.why === (b.cap === 1 ? 'homework' : 'quiz'), `玩掉以后：${b.why}（今天最多 ${b.cap} 局）`);
  for (let i = 0; i < 6; i++) R.passSet({ correct: 5, total: 5 }); const c = st(); ok(c.left === c.cap - 1, `再做 6 组也只到 ${c.cap} 局`); while (st().left) R.goGame('box'); ok(!st().left && ['done', 'homework'].includes(st().why), `到顶了：${st().why}`); void S;
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
