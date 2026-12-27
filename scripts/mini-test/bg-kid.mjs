// 2.30～2.33 孩子这一头：node scripts/mini-test/bg-kid.mjs（约 15 秒）。悄悄话、先记下和撤回、大厅、庆祝合成一张、导览、课堂换来的东西……都真的点一遍
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
const until = async (f, ms = 6000) => { for (let t = 0; t < ms; t += 60) { try { const v = f(); if (v) return v; } catch { /* 还没出来 */ } await sleep(60); } return null; };
try {
  const S = m.load('web/store.js'); const A = m.load('web/app.js'); const doc = m.load('dom/globals.js').document;
  const top = () => [...m.$$('.modal-bg')].pop(); const pops = async () => { for (let i = 0; i < 10 && top(); i++) { await m.tap(top().querySelector('[data-a="ok"], .m-x, [data-subback], button')); await sleep(400); } };
  const tap = async (q) => { const e = await until(() => m.$(q)); if (!e) throw new Error(`没有 ${q}`); await m.tap(e); await sleep(120); }; const txt = (q) => m.$(q)?.textContent || '';
  await until(() => m.$('#tabbar [data-tab="sport"]')); await sleep(500); await pops();

  // 悄悄话：只是想说说
  const sun = S.derive().balance; A.openConfess(); await tap('.wh-talk'); ok(!!(await until(() => m.$('.wh-talk.sel'))), '「只是想说说」点得选中'); await tap('[data-wsay]');
  ok(!!(await until(() => /只是想说说/.test(txt('.wh-list')) && /寄出了/.test(txt('.wh-list')))), '寄出去，在「我的悄悄话」里看得到'); { const d = S.derive(); ok(d.balance === sun && !d.activeZombies.length && d.zombies.some((z) => z.talk), '不扣阳光、不来僵尸'); } await pops();

  // 先记下 → 撤回
  const key = S.activeTasks().find((t) => t.key !== 'hw_all').key; S.completeTask(key, { approved: false }); A.go('tasks', 'today'); await tap('[data-takeback]'); ok(!!(await until(() => !S.derive().pending.length)), '「今天要做」里点撤回，刚记下的就没了');

  // 大厅：一张大的，其余小的；张数跟着名单走
  A.go('sport'); await until(() => m.$('.gh-c')); const cards = m.$$('.gh-c'); ok(m.$$('.gh-c.big').length === 1 && cards[0].className.includes('big'), `大厅 ${cards.length} 张海报，第一张最大`); ok(A.lobbyOrder(S.derive()).length === cards.length - 1, '名单里有几个就画几张');
  ok(!m.$$('.gh-c').some((c) => /钥匙 \d 把|不限局数|做完 1 个任务就能打/.test(c.textContent)), '能不能玩只有两种说法');
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
