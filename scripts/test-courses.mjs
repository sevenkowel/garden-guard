// 核对课表、题目、离线素材，再用和课堂相同的回调走完每一份五步教案（专门的动手课在 mini-test/bg-lesson.mjs 里真的点）。
// 12-28 起五个年级都查：一个单元正好一节；一、二年级一句不超过 14 个字
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LESSONS, CURIO, askArt, thumb } from '../public/js/lessons.js';
import { unitsOf, unitById } from '../public/js/learn/units.js';
import { voiceUrl } from '../public/js/learn/util.js';
import { courseOf, challenge } from '../public/js/cls/courses.js';
import { lessonPlan } from '../public/js/cls/workshop.js';

const all = [...LESSONS, ...CURIO];
const expected = [];
for (const g of [1, 2, 3, 4, 5]) {
  const ids = ['math', 'eng', 'chn'].flatMap(s => unitsOf(s, g).map(u => u.id));
  assert.deepEqual(LESSONS.filter(l => l.grade === g).map(l => l.unit).sort(), [...ids].sort(), `${g} 年级：一个单元一节`);
  expected.push(...ids);
}
assert.ok(CURIO.length >= 30, '好奇屋 30 个问题');
assert.equal(new Set(all.map(l => l.name)).size, all.length, '名字不重样');
assert.equal(new Set(all.map(l => l.id)).size, all.length);
const file = path => assert.ok(existsSync(new URL('../public' + path, import.meta.url)), path);
const noop = () => {};
// 一、二年级：标点断开以后，一句最多 14 个字（图不算，英语不算）
const bad = [];
const short = (id, ...texts) => {
  for (const t of texts.flat(Infinity)) {
    if (typeof t !== 'string') continue;
    for (const x of t.replace(/<svg.*?<\/svg>/g, '。').replace(/<[^>]*>/g, '。').split(/[。？！，：；、…]/)) {
      const n = x.replace(/[a-z][a-z' ]*/gi, '').replace(/[\s「」（）]/g, '').length;
      if (n > 14) bad.push(`${id}「${x.trim()}」${n} 个字`);
    }
  }
};
const pics = html => { for (const [, src] of String(html).matchAll(/src="(\/sprites\/[^"]+)"/g)) file(src); };
// 12-28 起的教案：动手板照 keys() 点，先故意做错一次（要有提示、不能过关），再做对
function walk2(info, c) {
  const { L, STEPS } = lessonPlan(info); assert.equal(STEPS.length, 5, info.id); const G = {};
  const low = L.grade <= 2;
  for (const [i, step] of STEPS.entries()) {
    let done = 0; let notes = 0; let list = null; let fn = null; let key = null; let pad = null; const queue = [];
    const see = s => { pics(s); assert.ok(!/undefined|NaN|\[object/.test(s), `${L.id} 第 ${i + 1} 步：${s}`); };
    const K = { L, G, me: 'pea', low, esc: String, img: n => { file(`/sprites/${n}.webp`); return n; }, sfx: { tap: noop }, get misses() { return notes; },
      head: (a, b, say) => { see(b); if (low) short(L.id, b, say); }, ex: see, foot: see, btn: see, tip: noop, save: noop, later: noop, readItem: noop,
      voice: t => file(voiceUrl(t)), delay: f => queue.push(f), speak: f => f(), onClick: f => { key = f; }, pad: f => { pad = f; },
      pick: (l, f) => { l.forEach(x => see(x[0])); if (low) short(L.id, l.map(x => [x[0], x[2]])); list = l; fn = f; },
      note: t => { assert.ok(t, `${L.id} 第 ${i + 1} 步做错了没有提示`); see(t); if (low) short(L.id, t); notes++; },
      say: (h, t, o) => { if (low) short(L.id, h, t); if (o?.go) o.go(); else done++; }, next: () => { done++; } };
    const flush = () => { while (queue.length) queue.shift()(); };
    const h = step(K) || {}; flush();
    if (h.keys) {
      if (h.pre) key(h.pre());
      const w = h.bad(); if (w) { key(w); flush(); assert.equal(notes, 1, `${L.id} 动手板：做错要说清差在哪（${w}）`); assert.equal(done, 0, `${L.id} 动手板：做错了却过关`); }
      for (let r = 0; r < 9 && !done; r++) { for (const k of h.keys()) { key(k); } flush(); }
    } else if (list) {
      if (i) { assert.equal(list.filter(o => o[1]).length, 1, `${L.id} 第 ${i + 1} 步`); for (const o of list) if (!o[1]) assert.ok(o[2], `${L.id} 第 ${i + 1} 步选错没有提示`); }
      assert.equal(new Set(list.map(o => o[0])).size, list.length, `${L.id} 选项重复`); fn(list.findIndex(o => o[1]));
    } else if (pad) { pad(c.practice[0].a + 1); assert.equal(done, 0); pad(c.practice[0].a); }
    else { key('clue1'); key('clue0'); key('ok'); }
    flush(); assert.equal(done, 1, `${L.id} 第 ${i + 1} 步走不过去`);
  }
  assert.ok(c.ask && c.rule && c.mistake && c.correction && c.distractor, L.id);
  if (low) short(L.id, L.name, L.sub, c.look, c.clues, c.rule, c.mistake, c.correction, c.distractor, c.ask, c.do.why, c.practice.map(q => [q.q, q.why, q.opts]));
}
function walk(info, c) {
  if (c.do) { walk2(info, c); return; }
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
  file('/sprites/' + l.art + '.webp'); file('/sprites/' + askArt(l) + '.webp'); file(thumb(l));
  const c = courseOf(l.id);
  if (l.unit !== 'curio') assert.equal(unitById(l.unit).subject, l.subj);
  if (!c && l.unit === 'curio') { assert.ok(l.got && l.ask, `${l.id} 还没有教案（cls/curio.js）；要是专门课，名单里要写 got 和 ask`); continue; }
  if (c) walk(l, c);
  else assert.ok(l.got && l.ask, `${l.id} 是专门课，名单里要写 got 和 ask`);
  const practice = [...(c ? [c.practice[0]] : []), challenge(l.id), challenge(l.id, true)];
  assert.equal(new Set(practice.map(q => q.q)).size, practice.length, l.id);
  for (const q of practice) {
    assert.ok(q.q && q.why); pics(q.q); if (l.grade <= 2) short(l.id, q.q, q.why, q.opts, q.hint);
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
// 写教案时容易写重：同一句开头的问题、同一道换题，不能两节课都用
const same = (what, list) => { const m = new Map(); for (const [id, t] of list) { if (m.has(t)) bad.push(`${what}重复：${m.get(t)} 和 ${id}「${t}」`); m.set(t, id); } };
same('开头的问题', all.map(l => [l.id, courseOf(l.id)]).filter(x => x[1] && !x[1].audio).map(([id, c]) => [id, c.opener[0]]));
same('纠错', all.map(l => [l.id, courseOf(l.id)]).filter(x => x[1]).map(([id, c]) => [id, c.mistake]));
same('换题', all.flatMap(l => (courseOf(l.id)?.practice || []).map(q => [l.id, (q.pic || '') + q.q])));
if (bad.length) { console.log(bad.map(x => '✗ ' + x).join('\n')); process.exit(1); }
console.log(`${expected.length} 个单元、${CURIO.length} 个好奇屋问题，教案、录音、换题和职业选项通过`);
