// 家长中心「全部确认」：node scripts/mini-test/bg-parent.mjs（约 3 秒）。两个孩子都有待确认的：只看一个孩子时只确认 TA 的，看全家时全确认
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  const S = m.load('web/store.js'); await sleep(500); m.$$('.modal-bg').forEach((x) => x.remove());
  const a = S.currentKid(); const b = S.addKid({ nickname: '小满', avatar: 'nut', grade: '三年级' });
  let ts = Date.now() - 60000; const put = (kid, key) => S.addEvent({ type: 'task', key, kid, sun: 5, label: '自测', status: 'pending', pending: true, ts: ts += 1000 });
  const n = (id) => S.derive(id).pending.length; for (const k of [a, b]) { put(k, 'wash'); put(k, 'trash'); } ok(n(a) === 2 && n(b) === 2, `两个孩子各有 ${n(a)}、${n(b)} 件等确认`);
  const P = m.load('learn/lib/parent.js'); P.openParent(); await sleep(400);
  const who = async (id) => { await m.tap('.pc-kidbtn'); await sleep(200); await m.tap(m.$$('.pc-picklist button').find((x) => x.dataset.k === id)); await sleep(300); };
  await who(b); ok(/全部确认/.test(m.$('[data-a="approve-all"]')?.textContent), '只看小满时有「全部确认」'); await m.tap('[data-a="approve-all"]'); await sleep(300);
  ok(n(b) === 0 && n(a) === 2, `只确认了小满的：小满还剩 ${n(b)}，另一个还剩 ${n(a)}`);
  put(b, 'wash2'); put(b, 'trash2'); await who('all'); await m.tap('[data-a="approve-all"]'); await sleep(300); ok(n(a) === 0 && n(b) === 0, '看全家时两个孩子的都确认了');
  ok(!m.errors.length, m.errors.length ? m.errors.slice(0, 3).join(' | ') : '没有报错');
} catch (e) { console.log(`✗ ${e.stack}`); bad++; }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
