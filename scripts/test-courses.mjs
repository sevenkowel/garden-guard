// 核对课表、题目、离线素材，再用和课堂相同的回调走完每一份五步教案。
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LESSONS, CURIO } from '../public/js/lessons.js';
import { unitsOf, unitById } from '../public/js/learn/units.js';
import { voiceUrl } from '../public/js/learn/util.js';
import { courseOf, challenge } from '../public/js/cls/courses.js';
import { lessonPlan } from '../public/js/cls/workshop.js';

const all = [...LESSONS, ...CURIO];
const expected = ['math', 'eng', 'chn'].flatMap(s => unitsOf(s, 4).map(u => u.id));
assert.deepEqual(LESSONS.filter(l => l.grade === 4).map(l => l.unit).sort(), expected.sort());
assert.equal(new Set(all.map(l => l.id)).size, all.length);
const file = path => assert.ok(existsSync(new URL('../public' + path, import.meta.url)), path);
const noop = () => {};
function walk(info, c) {
  const { L, STEPS } = lessonPlan(info);
  assert.equal(STEPS.length, 5);
  const G = {};
  for (const [i, step] of STEPS.entries()) {
    let done = false; let choices; let key; let html = ''; let pad;
    const finish = () => { assert.equal(done, false); done = true; };
    const K = { L, G, me: 'pea', esc: String, img: String, head: noop, foot: noop, sfx: { tap: noop },
      tip: noop, voice: t => file(voiceUrl(t)), delay: f => f(), save: noop, btn: noop, speak: f => f(),
      onClick: fn => { key = fn; }, ex: s => { html = s; }, pad: fn => { pad = fn; },
      next: finish, say: (h, t, opts) => opts?.go ? opts.go() : finish(), pick: (list, fn) => { choices = { list, fn }; },
      note: t => assert.fail(`${L.id} 第 ${i + 1} 步 ${t}`) };
    step(K);
    if (choices) {
      const { list, fn } = choices;
      if (i) assert.equal(list.filter(o => o[1]).length, 1);
      fn(list.findIndex(o => o[1]));
      if (!done && info.id === "c4a7" && i === 2) choices.fn(choices.list.findIndex(o => o[1]));
    } else if (i === 1) { key('clue1'); key('clue0'); key('ok'); }
    else if (pad) pad(c.practice[0].a);
    else if (c.audio) {
      assert.equal(i, 2);
      const parts = [];
      K.foot = s => { for (const [, j, x] of s.matchAll(/data-l="part(\d)"[^>]*>([^<]+)/g)) parts[j] = x; };
      step(K);
      for (const [x] of c.clues) key('part' + parts.indexOf(x));
    } else {
      assert.ok(html.includes('cw-board'), L.id);
      const n = { '4a6': 4, '4a7': 4, '4b7': 4, '4b8': 2, '4b9': 3, fence: 1, mirror: 2, teams: 1 }[L.id];
      key('move1'); key('move0');
      for (let j = 0; j < n; j++) key('move1');
      key('ok');
    }
    assert.ok(done, `${L.id} 第 ${i + 1} 步${html}`);
  }
}
for (const l of all) {
  file('/sprites/' + l.art + '.webp');
  const c = courseOf(l.id);
  if (l.unit !== 'curio') assert.equal(unitById(l.unit).subject, l.subj);
  if (!c && l.unit === 'curio') continue;
  if (c) walk(l, c);
  const practice = [...(c ? [c.practice[0]] : []), challenge(l.id), challenge(l.id, true)];
  assert.equal(new Set(practice.map(q => q.q)).size, practice.length, l.id);
  for (const q of practice) {
    assert.ok(q.q && q.why);
    if (q.say) file(q.say);
    if (q.type === 'num') assert.ok(Number.isSafeInteger(q.a) && q.a >= 0 && q.a < 1e6);
    else {
      assert.equal(q.type, 'choice'); assert.equal(new Set(q.opts).size, 3, l.id);
      assert.ok(q.opts.includes(q.a));
    }
  }
}
const jobs = ['doctor', 'nurse', 'cook', 'driver', 'farmer'];
const seen = new Set();
for (const gen of unitById('e4a6').gens.slice(0, 3)) for (let i = 0; i < 100; i++) {
  const q = gen();
  if (!jobs.includes(q.focus[0])) continue;
  seen.add(q.focus[0]);
  assert.equal(q.opts.length, 4);
  assert.ok(q.opts.every(o => o === q.a || jobs.includes(o) || jobs.includes(q.mean[o])));
}
assert.equal(seen.size, 5);
console.log(`${expected.length} 个单元、${CURIO.length} 个好奇屋问题，教案、录音、换题和职业选项通过`);
