// 课堂回归：两人共用设备、复习全错。只用内存里的测试账号。
import assert from 'node:assert/strict';
import { boot, sleep, testState } from './bg-lib.mjs';

const storage = testState();
const key = 'garden-guard-state-v1';
const state = JSON.parse(storage[key]);
state.kids.k2 = { ...state.kids.k1, nickname: '测试二' };
const due = ['4a2', '4a4', '4a6', '4a8', '4b1'];
const ts = Date.now() - 86400000;
for (const unit of due) state.events.push({ id: 'seed' + unit, kid: 'k1', ts, day: new Date(ts + 8 * 36e5).toISOString().slice(0, 10), type: 'lesson', correct: 5, total: 5, unit, sun: 0, wrong: [], ...(unit === '4a4' ? { cls: 'field', independent: false } : {}) });
storage[key] = JSON.stringify(state);
const m = await boot({ storage });
try {
  const S = m.load('web/store.js');
  const C = m.load('cls/lib/shell.js');
  const tap = async (sel, ms = 150) => { assert.ok(m.$(sel), sel); await m.tap(sel); await sleep(ms); };
  await sleep(600);
  if (m.$('[data-pick="k1"]')) await tap('[data-pick="k1"]', 800);
  for (let j = 0; j < 6 && m.$('.modal-bg'); j++) {
    await m.tap([...m.$$('.modal-bg')].at(-1).querySelector('[data-a="ok"],.m-x,button')); await sleep(400);
  }
  await tap('#tabbar [data-tab="study"]', 900);
  const a = await C.openLesson('river');
  await tap('.cl [data-l="ok"]'); assert.equal(a.i, 1);
  await tap('.cl [data-quit]', 400);
  S.setCurrentKid('k2');
  const b = await C.openLesson('river');
  assert.equal(b.i, 0, '另一个孩子从第一步开始');
  await tap('.cl [data-quit]', 400);
  S.setCurrentKid('k1');
  const c = await C.openLesson('river');
  assert.equal(c.i, 1, '原账号接着学');
  await tap('.cl [data-restart]'); assert.equal(c.i, 0);
  await tap('.cl [data-quit]', 400);
  console.log('✓ 续学分人保存、可以从头学');
  assert.deepEqual([...S.derive().math.due].sort(), due);
  await tap('[data-review]', 550);
  for (let i = 0; i < 8 && m.$('.ms-q'); i++) {
    for (let j = 0; j < 2; j++) {
      if (m.$('[data-k="9"]')) {
        for (let k = 0; k < 5; k++) await m.tap('[data-k="9"]');
        await m.tap('[data-submit]');
      } else await m.tap([...m.$$('[data-opt]')].find(x => !x.disabled));
      if (!m.$('[data-again]')) break;
      await m.tap('[data-again]');
    }
    await tap('[data-next]');
  }
  const e = S.derive().lessons.at(-1);
  assert.equal(e.review, true); assert.equal(e.correct, 0); assert.equal(e.wrong.length, 5);
  assert.equal(e.recall.field, 'miss');
  assert.ok(e.wrong.some(w => w.q.includes('132 × 31')));
  for (const id of due) {
    assert.deepEqual([...e.ru[id]], [0, 1], id);
    assert.equal(S.derive().math.units[id].step, 0);
  }
  console.log('✓ 五题全错，五个单元各记 0/1，次日再练');
  await tap('.ms-result [data-a="ok"]', 400);
  const study = m.load('web/study.js');
  const act = (k, ms) => tap(`.cl [data-l="${k}"]`, ms);
  const pick = async t => {
    const b = [...m.$$('.cl [data-lo]')].find(x => x.textContent.trim() === t);
    assert.ok(b, t); await m.tap(b); await sleep(550);
  };
  await study.openLessonPage('4a7'); await sleep(500);
  await pick('3 朵');
  await act('clue1'); await act('clue0'); await act('ok');
  await act('ok');
  assert.ok(m.$('.cl-note').textContent.includes('20'));
  for (let j = 0; j < 4; j++) await act('move1');
  await act('ok'); await act('dr');
  await tap('.cl [data-lk="8"]'); await tap('.cl [data-lk="好"]'); await act('dr');
  await pick('还要看每张图一格表示多少'); await act('dr');
  assert.equal(S.derive().lessons.at(-1).independent, true);
  assert.equal(S.derive().math.units['4a7'].total, 0);
  await act('challenge', 700);
  assert.ok(m.$('.ms-q').textContent.includes('7 格'));
  await tap('[data-k="7"]'); await tap('[data-submit]'); await tap('[data-again]');
  for (const n of ['3', '5']) await tap(`[data-k="${n}"]`);
  await tap('[data-submit]'); await tap('[data-next]', 500);
  const g = S.derive().gquizzes.at(-1);
  assert.equal(g.check.id, '4a7'); assert.equal(g.check.result, 'retry'); assert.equal(g.sun, 0);
  assert.deepEqual([...g.ru['4a7']], [0, 1]);
  assert.equal(S.derive().math.units['4a7'].total, 1);
  console.log('✓ 隔天换题、动手画条形图、首答与提示后改对分开统计');
  m.load('learn/lib/parent.js').openParent(); await sleep(550);
  await tap('.pc-sheet [data-dock="week"]', 500);
  if (m.$('.pc-sheet [data-who="k1"]')) await tap('.pc-sheet [data-who="k1"]', 400);
  await tap('.pc-sheet [data-seg="week:study"]', 400);
  const report = m.$('.pa-math')?.textContent;
  assert.match(report, /课后首答正确 0\/1，提示后改对 1 道/);
  assert.match(report, /隔天换题首答正确 0\/1/);
  console.log('✓ 家长周报首答、改对、隔天换题与实际记录一致');
  m.report((ok, t) => assert.ok(ok, t));
} catch (e) { console.log('✗', e.stack); m.end(); process.exit(1); }
process.exit(0);
