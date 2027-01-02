// 雾海传说格斗家三招的自测（12-31 主人改的那几样）：node scripts/test-dun-fist.mjs [虎啸|焚步|摇篮|滚]，不写就全部（约 3 秒）
import { YM } from '../public/js/dun/deep.js';
import fs from 'node:fs';
import * as D from '../public/js/dun/data.js';
import { useCls } from '../public/js/dun/cls.js';
import { makeRun } from '../public/js/dun/core.js';
import { TG } from '../public/js/dun/tiger.js';
import { legK, WALK1, RAGE3 } from '../public/js/dun/fist3.js';
import { makeShout } from '../public/js/dun/shout.js';

let bad = 0; let n = 0;
const ok = (v, t) => { n++; if (!v) { bad++; console.log('✗', t); } };
const { max, min, abs, round } = Math;
const PART = process.argv[2] || ''; const part = (k) => !PART || PART === k;
useCls('fist');
const DT = 1 / 60;
const SLOTS = ['s1', 's2', 's3', 's6', 's7', 's9', 's0', 'cradle'];

// 放一招：hold 按住几秒；each(g, 怪, 第几秒) 每一帧之前叫一次；boss = 对着大王
function cast(k, { hold = 0, sk = {}, dx = 90, n: num = 1, back, boss = 0, T = 6, pre, each, dun, face = 1 } = {}) {
  const slots = [k, ...SLOTS.filter((x) => x !== k)].slice(0, 7);
  const g = makeRun({ seed: 5, stat: { crit: 0, slots, sk }, cls: 'fist', easy: 1, room: boss ? 5 : 0, dun: dun || (boss ? 'z3' : 'f1'), diff: 0 });
  const step = (mx = 0) => { g.input = { mx, my: 0 }; g.held = {}; g.step(DT); };
  for (let i = 0; i < 40; i++) step();
  let l = [];
  if (boss) {
    for (let i = 0; i < 900 && !g.boss; i++) step(1);
    for (let i = 0; i < 240; i++) step();
    l = [g.boss];
  } else {
    g.foes = []; g.wave = 99; g.lock = [0, 2500];
    for (const d of [...Array.from({ length: num }, (_, i) => dx + i * 40), ...(back ? [-90] : [])]) l.push(Object.assign(g.spawn('grunt', 0, 1), { x: 900 + d, y: 50, z: 0, st: 'move', act: '' }));
  }
  for (const f of l) Object.assign(f, { hp: 1e9, max: 1e9, cd: 1e9 });
  Object.assign(g.h, { x: boss ? l[0].x - 120 * face : 900, y: boss ? l[0].y : 50, face, act: '', st: '', hp: 1e6, max: 1e6 });
  for (const c in g.cd) g.cd[c] = 0;
  g.gauge = 100; g.ev.length = 0; pre?.(g, l);
  const x0 = l[0].x;
  const r = { g, l, E: [], acts: new Set(), first: 0, far: 0, did: g.press(k) };
  for (let i = 1; i <= T * 60; i++) {
    const t = i * DT;
    g.input = { mx: 0, my: 0 }; g.held = t <= hold ? { [k]: 1 } : {};
    each?.(g, l, t);
    g.step(DT); r.acts.add(g.h.act); r.E.push(...g.ev); g.ev.length = 0;
    for (const f of l) f.cd = 1e9;
    if (!r.first && l[0].hp < 1e9) r.first = t;
    r.far = max(r.far, l[0].x - x0);
  }
  r.dmg = l.map((f) => 1e9 - f.hp);
  return r;
}
const f3 = (r, k) => r.E.filter((e) => e.ev === 'f3' && e.k === k);
const evs = (r, k) => r.E.filter((e) => e.ev === k);

// ---------- 虎啸：点一下和以前一样快；按住越久越疼、推越远；怎么打断都不卡 ----------
if (part('虎啸')) {
  const tap = cast('s6');
  ok(tap.first > 0.2 && tap.first <= 0.3 && !tap.acts.has('s6x'), `点一下 ${tap.first.toFixed(3)} 秒打中，要和以前一样`);
  for (const hold of [0.05, 0.08, 0.12, 0.2, 0.25]) {
    const b = cast('s6', { hold });
    ok(abs(b.first - tap.first) < 0.001 && b.dmg[0] === tap.dmg[0], `按 ${hold} 秒也算点一下，一点不慢：${b.first.toFixed(3)}`);
  }
  const [a, b, full] = [0.5, 0.8, 1.4].map((hold) => cast('s6', { hold }));
  ok(tap.dmg[0] < a.dmg[0] && a.dmg[0] < b.dmg[0] && b.dmg[0] < full.dmg[0] && full.dmg[0] > tap.dmg[0] * 2, `蓄得越久越疼：${[tap, a, b, full].map((x) => round(x.dmg[0]))}`);
  ok(tap.far < a.far && a.far < b.far && b.far < full.far, `蓄得越久推得越远：${[tap, a, b, full].map((x) => round(x.far))}`);
  ok(!cast('s6', { dx: 500 }).dmg[0] && cast('s6', { dx: 500, hold: 1.4 }).dmg[0] > 0, '蓄满打得更远');
  const long = cast('s6', { hold: 99, T: 9 });
  ok(long.acts.has('s6x') && long.g.h.act === '', '一直按着不放，也会自己放出去');
  // 分支、5 级
  const twin = cast('s6', { hold: 1.4, back: 1, sk: { s6: { lv: 10, pick: 'a' } } });
  ok(twin.dmg[1] > 0 && evs(twin, 'tiger').length === 2, '双虎：蓄满前后各一头');
  ok(evs(cast('s6', { hold: 1.4, sk: { s6: { lv: 10, pick: 'b' } } }), 'tiger').length === 3, '连啸：蓄满也吼三声');
  ok(evs(cast('s6', { hold: 1.4, sk: { s6: { lv: 5 } } }), 'tiger')[0].k === TG.up5 && evs(full, 'tiger')[0].k === 1, '5 级变大一圈，蓄力的也算');
  // 蓄到一半被各种事情打断
  const at = (fn) => { let did = 0; return (g, l, t) => { if (t > 0.7) { if (!did) { did = 1; fn(g, l); } } }; };
  const cut = [['闪开', (g) => g.press('dodge')], ['后跳', (g) => g.press('back')], ['跳', (g) => g.press('jump')], ['按别的招', (g) => g.press('s1')], ['挨打', (g) => g.hurtMe(5, -1, 1)], ['从外面打断', (g) => { g.h.act = ''; }]];
  for (const [name, fn] of cut) {
    const v = cast('s6', { hold: 1.2, T: 9, each: at(fn) });
    ok(v.g.h.act === '' && evs(v, 'chg').length === 1 && evs(v, 'chgOff').length >= 1, `蓄着时${name}：没卡住，蓄力的画面声音都收了`);
  }
  for (const hold of [0.3, 0.45, 0.9]) { const v = cast('s6', { hold }); ok(v.g.h.act === '' && v.dmg[0] > 0, `按 ${hold} 秒松开（切后台、手指滑出去也是这样）：放出去、不卡`); }
  ok(cast('s6', { hold: 1.4, each: at((g) => g.hurtMe(5, -1, 1)) }).acts.has('s6x'), '蓄着挨打不断');
  const dodge = cast('s6', { hold: 1.4, T: 1, each: at((g) => g.press('dodge')) });
  ok(!dodge.acts.has('s6x') && dodge.g.cd.s6 <= 1, `闪开就不放了，冷却只剩一点：${dodge.g.cd.s6.toFixed(1)}`);
  // 喊话
  let ck = 0; const S = makeShout({ pre: 'f_', rnd: () => 0, now: () => (ck += 5000), play: () => {} });
  for (const e of full.E) { if (e.ev === 'skill') S.skill(e); if (e.ev === 'chg') S.chg(e); if (e.ev === 'chgOff') S.chgOff(''); if (e.ev === 'chgGo') S.chgGo(e); }
  ok(S.log.some((x) => x.startsWith('f_s6x')), `蓄满松手要喊招名：${S.log}`);
  // 画面是先建好、后来才知道是哪个职业的：喊的词要跟着换；点一下也要喊
  let who = ''; ck = 0; const S2 = makeShout({ pre: () => who, rnd: () => 0, now: () => (ck += 400), play: () => {} }); who = 'f_'; S2.skill({ s: 's6' }); S2.step('s6');
  ok(S2.log.join() === 'f_s61', `点一下喊「虎啸」，不能喊成剑客的：${S2.log}`);
  const view = fs.readFileSync(new URL('../public/js/dun/view.js', import.meta.url), 'utf8'); ok(/makeShout\(\{ pre: \(\) =>/.test(view) && /cls !== 'gun'\) shout\.step/.test(view), '游戏里喊话要跟着职业换，格斗家也要每帧看一眼');
}

// ---------- 焚步：拳法 2 倍、腿法 4～5 倍；熄了要歇，不能自己接自己 ----------
if (part('焚步')) {
  ok(RAGE3.time === 20 && RAGE3.all === 2 && legK(1) === 4 && legK(10) === 5, '20 秒、2 倍、4 倍、满级 5 倍');
  for (let l = 2; l <= 10; l++) ok(legK(l) > legK(l - 1), `${l} 级比上一级疼`);
  const on = (g) => { g.h.rage = 19; };
  for (const [k, lv, want, T] of [['s3', 1, 4, 2], ['s2', 10, 5, 0.5], ['ult', 1, 4, 4], ['flash', 10, 5, 3], ['s1', 10, 2, 0.5], ['s6', 1, 2, 1], ['cradle', 5, 2, 5]]) {
    const sk = { s7: { lv } }; const o = { T, sk, dx: 80 };
    const v = cast(k, { ...o, pre: on }).dmg[0] / cast(k, o).dmg[0];
    ok(abs(v / want - 1) < 0.08, `焚步 ${lv} 级，${k} 应该 ${want} 倍，现在 ${v.toFixed(2)}`);
  }
  // 冷却减到底、边打边减冷却，狂按也接不上
  const g = makeRun({ seed: 5, stat: { cdr: 90, slots: ['s7', 's1', 's2', 's3', 's6', 's9', 'cradle'], sk: { s7: { lv: 10, pick: 'b' } } }, cls: 'fist', easy: 1, room: 0, dun: 'f1', diff: 0 });
  let off = 0; let gap = 0; let least = 99; let times = 0; let burn = 0; let was = 0;
  for (let i = 0; i < 60 * 120; i++) {
    if (i === 40) { g.foes = []; g.wave = 99; g.lock = [0, 1500]; }
    if (i > 40 && i % 10 === 0) g.press('s7');
    if (i % 13 === 0) for (const k in g.cd) g.cd[k] = max(0, g.cd[k] - 0.5);
    g.input = { mx: 0, my: 0 }; g.held = {}; g.step(DT); g.ev.length = 0; g.h.hp = g.h.max;
    if (g.h.rage > 0) { if (!was) { times++; if (off) least = min(least, gap); } was = 1; burn += DT; gap = 0; } else { if (was) off = 1; was = 0; gap += DT; }
  }
  ok(times >= 3 && least > 7, `熄了至少歇 7 秒再烧：最短歇 ${least.toFixed(1)} 秒，120 秒里烧了 ${times} 次、${round(burn)} 秒`);
}

// ---------- 地狱摇篮：抱着怪能慢慢走 ----------
if (part('摇篮')) {
  const walk = (mx, my, o = {}) => {
    const r = { bad: 0, ys: [] };
    const q = cast('cradle', { dx: 70, T: 5, ...o, each: (g, l) => {
      const h = g.h; if (h.act !== 'cradle') return;
      if (h.t > 200) g.input = { mx, my };
      r.ys.push(h.y); if (h.t < 2400) r.go = h.x - 900;
      const [a, b] = g.lock; if (h.x < a || h.x > b || h.y < 5 || h.y > YM + 1) r.bad++;
      if (l[0].hug && (abs(l[0].x - h.x) > 95 || l[0].x < a - 5 || l[0].x > b + 5)) r.bad++;
    } });
    return Object.assign(q, r, { at: f3(q, 'slam').map((e) => e.x) });
  };
  const still = walk(0, 0);
  ok(f3(still, 'slam').length === 5 && f3(still, 'kick').length === 1, '砸五下踢一脚');
  for (const [name, mx, sg] of [['右', 1, 1], ['左', -1, -1]]) {
    const w = walk(mx, 0); const go = w.go * sg;
    ok(go > 60, `推${name}：人往那边走了 ${round(go)}`);
    ok(w.g.h.face === sg && (w.l[0].x - w.g.h.x) * sg > 60, `推${name}：最后一脚往${name}踢`);
    ok(abs(w.dmg[0] / still.dmg[0] - 1) < 0.08, `推${name}：伤害不变`);
    ok(!w.bad && !w.l[0].hug && w.l[0].kr == null, `推${name}：怪跟着人、踢完放手`);
  }
  ok(walk(0, -1).ys.at(-1) < still.ys.at(-1) - 10 && walk(0, 1).ys.at(-1) > still.ys.at(-1) + 10, '上下也能走');
  for (const [x, mx] of [[2460, 1], [40, -1], [2400, 1], [100, -1]]) { const w = walk(mx, 1, { pre: (g, l) => { g.h.x = x; g.h.face = mx; l[0].x = x + mx * 40; } }); ok(!w.bad && !w.l[0].hug, `抱着怪往墙里推（${x}）：不穿墙`); }
  ok(WALK1.go < 112, '比走路慢');
}

// ---------- 摇篮碰到大王：抱成团滚过去撞五下、踢一脚 ----------
if (part('滚')) {
  const roll = (o = {}) => {
    const c = { hug: 0, out: 0, open: 0, mv: 0 }; let px = null;
    const q = cast('cradle', { boss: 1, T: 6, ...o, each: (g, l, t) => {
      const h = g.h; if (l[0].hug) c.hug = 1;
      if (h.x < 0 || h.x > g.D.w || h.y < 5 || h.y > YM + 1) c.out++;
      if (h.ball) { const hp = h.hp; g.hurtMe(50, -1, 1); if (h.hp < hp) c.open++; }
      o.each?.(g, l, t);
    } });
    return Object.assign(q, c, { hit: f3(q, 'bump').filter((e) => !e.dud).length, kick: f3(q, 'kick').length, end: !q.g.h.ball && !q.g.h.bk && q.g.h.act === '' && q.g.h.z === 0 });
  };
  const base = roll(); const w = (g) => (g.lock ? g.lock[1] : g.D.w);
  const cases = [['左边', {}], ['右边', { face: -1 }],
    ['大王走开', { each: (g, l, t) => { if (t > 0.3 && t < 2.4) l[0].x -= 1.6; } }],
    ['大王走近', { each: (g, l, t) => { if (t > 0.3 && t < 2.4) l[0].x -= 1; }, face: 1 }],
    ['大王贴墙', { pre: (g, l) => { l[0].x = w(g) - 60; g.h.x = l[0].x - 130; } }],
    ['自己贴墙', { pre: (g, l) => { g.h.x = w(g) - 15; l[0].x = w(g) - 150; g.h.face = -1; } }],
    ['一直往回推摇杆', { each: (g) => { if (g.h.ball) g.input = { mx: -1, my: 0 }; } }]];
  for (const [name, o] of cases) {
    const v = roll(o);
    ok(v.hit === 5 && v.kick === 1 && v.end, `对大王滚（${name}）：撞 ${v.hit} 下、踢 ${v.kick} 脚`);
    ok(!v.hug && !v.out, `对大王滚（${name}）：不抱、不出界`);
    ok(abs(v.dmg[0] / base.dmg[0] - 1) < 0.1, `对大王滚（${name}）：伤害一样 ${round(v.dmg[0])}`);
    ok(!v.open, `对大王滚（${name}）：滚的时候照旧不挨打`);
  }
  // 收招以后还有 0.5 秒不挨打（12-31 补回来的：滚比以前砸五下短了约半秒），几级都一样；抱小怪的不多给
  const safe = (o) => { let was = 0; let end = 0; let hurt = 0; cast('cradle', { T: 6, ...o, each: (g, l, t) => { const h = g.h; if (h.act === 'cradle') was = 1; else if (was && !end) end = t; if (end && !hurt) { const hp = h.hp; g.hurtMe(50, -1, 1); if (h.hp < hp) hurt = t; } } }); return end && hurt ? hurt - end : -1; };
  for (const lv of [20, 47, 50, 60]) { const v = safe({ boss: 1, pre: (g) => { g.stat.lv = lv; } }); ok(abs(v - 0.5) < 0.04, `对大王滚完（${lv} 级）：收招后 ${v.toFixed(2)} 秒不挨打，应该是 0.5`); }
  { const v = safe({}); ok(v >= 0 && v < 0.12, `抱小怪摔完：收招后 ${v.toFixed(2)} 秒不挨打，不该变长`); }
  let at = 0; const dead = roll({ each: (g, l, t) => { if (!at && t > 1) { at = 1; l[0].hp = 0; l[0].dead = 0.001; } } });
  ok(dead.end, '滚到一半大王倒了：收得住');
  const inv = roll({ each: (g, l) => { l[0].inv = 1; } });
  ok(inv.end, '大王正换阶段、打不动：也收得住');
}
useCls('sword');
ok(!D.ownSkills(60).includes('cradle'), '剑客不受影响');
console.log(bad ? `✗ ${bad} 处不对` : `✓ 格斗家三招${PART ? '·' + PART : ''}：查了 ${n} 处，都对`);
process.exit(bad ? 1 : 0);
