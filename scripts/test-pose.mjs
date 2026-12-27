// 动作计数自测（2026-12-23）：用模拟的人做动作，看数得对不对。node scripts/test-pose.mjs
// 真手机上录的动作数据重放：node scripts/test-pose.mjs --replay 文件（试验页「动作数据」里拷出来的，一行一次：jack 10 <数据>）
import fs from 'node:fs';
import { readAnchor, turnOf, toLm, Run, verdict, packTrace, unpackTrace } from '../miniprogram/learn/motion/bench.js';
import { makeCounter, makeMultiCounter } from '../public/js/learn/pose.js';
import { makeCoach } from '../public/js/learn/camcoach.js';

if (process.argv[2] === '--replay') {
  for (const line of fs.readFileSync(process.argv[3], 'utf8').split('\n').filter((x) => x.trim())) {
    const w = line.trim().split(/\s+/); const [mode, real] = w; const data = w[w.length - 1]; if (w.length > 3) console.log(`设置 ${w[2]}（画面大小 / 宽x高 / 多清楚才算看见 / 转向）`); const fr = unpackTrace(data);
    for (const steady of [1, 2, 3]) { const c = makeCounter(mode, { steady }); let n = 0; for (const f of fr) if (c(f.lm).rep) n++; console.log(`${mode} 实际 ${real}：连续 ${steady} 帧才算 → 数到 ${n}（${fr.length} 帧，${(fr[fr.length - 1].t / 1000).toFixed(1)} 秒）`); }
  }
  process.exit(0);
}

let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
const mix = (a, b, k) => a + (b - a) * k;

// 画一个人：open 开合跳打开程度、up 举手程度、down 蹲下程度（0～1），单位是身高，脚底在 0
function person({ open = 0, up = 0, down = 0, lift = 0, reach = 0, swing = 0, lunge = 0, s = 1, tight = false }) {
  const hip = mix(0.5, 0.3, down); const sh = hip + 0.3; const feet = mix(0.055, 0.17, open); const arm = Math.max(open, up);
  const a = mix(-1.35, 1.35, arm); const hand = [0.12 + Math.cos(a) * 0.3 * 0.9, sh + Math.sin(a) * 0.3]; // 手从身边绕到头顶
  const knee = [mix(0.065, 0.1, open) + down * 0.13, mix(0.26, 0.24, down)];
  const side = (s) => ({ sh: [s * 0.11, sh], el: [s * mix(0.12, hand[0], 0.5), mix(sh, hand[1], 0.5)], wr: [s * hand[0], hand[1]], hp: [s * 0.07, hip], kn: [s * knee[0], knee[1]], an: [s * feet, 0.04] });
  if (tight) knee[0] = 0.04;
  const l = side(1); const r = side(-1); const me = s > 0 ? l : r; const him = s > 0 ? r : l; // me：这次用的那条腿
  if (lift) { me.kn[1] += lift * 0.24; me.an[1] += lift * 0.24; if (reach) { me.kn[0] = mix(me.kn[0], s * 0.03, lift); for (const p of [l, r]) p.sh[1] -= lift * 0.05; } // 碰膝时身子会往前弯
    const to = [me.kn[0] - s * 0.05, me.kn[1] + 0.09]; if (reach) him.wr = him.wr.map((v, i) => mix(v, to[i], Math.min(1, lift * reach))); // 手腕停在膝盖上面一只手长的地方
    if (swing) him.wr = him.wr.map((v, i) => mix(v, [-s * 0.08, sh - 0.08][i], lift)); }
  if (lunge) { const hx = s * lunge * 0.37; const hy = mix(0.5, 0.33, lunge); for (const [p, q] of [[l, 1], [r, -1]]) { p.hp = [hx + q * 0.07, hy]; p.sh = [hx * 0.95 + q * 0.11, hy + 0.3]; p.wr = [hx + q * 0.04, hy + 0.2]; } me.an[0] = s * mix(0.055, 0.45, Math.min(1, lunge * 1.6)); me.kn = [mix(me.an[0], me.hp[0], 0.35) + s * 0.03, mix(0.27, 0.24, lunge)]; him.kn = [mix(him.an[0], him.hp[0], 0.5), mix(0.04, him.hp[1], 0.5)]; } const p = Array.from({ length: 23 }, () => [0, sh + 0.12]);
  [['sh', 5], ['el', 7], ['wr', 9], ['hp', 11], ['kn', 13], ['an', 15]].forEach(([k, i]) => { p[i] = l[k]; p[i + 1] = r[k]; });
  return p;
}
const wave = (t, dur) => { const k = (t % dur) / dur; return Math.max(0, Math.min(1, (0.5 - 0.5 * Math.cos(k * 6.2832)) * 1.25 - 0.1)); };

// 跑一次：kid 实际做 reps 个，每个 dur 毫秒；手机一秒认 fps 帧，点有抖动 noise（占身高），drop 是丢人的比例
function play({ mode, reps = 10, dur = 900, fps = 15, noise = 0.006, drop = 0, w = 288, h = 352, turn = 0, px = false, tall = 0.72, target = reps, half = false, wrong = null, swap = 0, blur = 0, gone = 0, tight = false, one = false, far = 1, thin = 1, tilt = 0 }) {
  const run = new Run(mode, target); let t = 1000; let go = 0; const votes = [];
  for (let i = 0; i < fps * 100 && run.phase !== 'done'; i++) {
    t += (1000 / fps) * (0.75 + rnd() * 0.5);
    const m = run.phase === 'go' ? t - (go ||= t) - 500 : -1; const on = m > 0 && m < reps * dur; let k = on ? wave(m, dur) : 0; if (half) k *= 0.35;
    const act = wrong || mode; const s = one ? 1 : Math.floor(m / dur) % 2 ? -1 : 1; const q = m > 0 ? (m % dur) / dur : 0;
    // 蹲起举手：前一半蹲下去再站起来，站起来的时候两手举过头，最后放下
    const rise = on && !half ? { down: Math.max(0, Math.min(1, Math.sin(Math.min(1, q / 0.6) * Math.PI) * 1.2)), up: q < 0.4 ? 0 : Math.max(0, Math.min(1, Math.sin(((q - 0.4) / 0.6) * Math.PI) * 1.3)) } : { down: k };
    const pose = person(act === 'jack' ? { open: k } : act === 'arms' ? { up: k } : act === 'squat' ? { down: k, tight } : act === 'knee' ? { lift: k, swing: 1, s } : act === 'cross' ? { lift: k, reach: far, s } : act === 'side' ? { lunge: k, s } : act === 'rise' ? { ...rise, tight } : {});
    const [W, H] = turn % 2 ? [h, w] : [w, h]; // 转正以后的画面
    const pts = pose.map(([x0, y0]) => { const f = 1 - tilt * y0; const x = x0 * thin * f; const y = y0 * f;
      const X = 0.5 + ((x + gauss() * noise) * tall * H) / W; const Y = 0.92 - (y + gauss() * noise) * tall;
      const [u, v] = [[X, Y], [Y, 1 - X], [1 - X, 1 - Y], [1 - Y, X]][turn];
      return px ? { x: u * w, y: v * h } : { x: u, y: v };
    });
    const low = 0.5 - pose[11][1]; // 蹲了多少：蹲下去以后腿看不清（blur）、整个人认不到（gone）
    const a = rnd() < drop || (gone && low > gone) ? null : readAnchor({ points: pts, confidence: pts.map((_, i) => (blur && i >= 11 && low > 0.05 ? blur : 0.8)), score: 0.9 }, w, h);
    if (a && rnd() < swap) for (const [i, j] of [[23, 24], [25, 26], [27, 28]]) [a.p[i], a.p[j]] = [a.p[j], a.p[i]]; // 左右腿认反
    if (a && votes.length < 9) votes.push(turnOf(a.p, w, h, 0.3));
    run.feed(a ? toLm(a.p, w, h, turn, run.phase === 'find' ? 0.3 : 0.15) : null, t);
  }
  return { run, votes };
}

let bad = 0; const say = (ok, name, more = '') => { if (!ok) bad++; if (!ok || process.argv.includes('-v')) console.log(`${ok ? '✓' : '✗'} ${name}${more}`); };
let n = 0;
const DUR = { squat: [1300, 2000, 3000], side: [1400, 2000, 3000], rise: [1800, 2500, 3500], cross: [800, 1200, 1800], knee: [450, 600, 1000] }; // 一个动作多少毫秒：快、中、慢
for (const mode of ['jack', 'squat', 'arms', 'knee', 'side', 'cross', 'rise']) {
  for (const fps of [8, 10, 12, 15, 20, 30]) for (const dur of DUR[mode] || [800, 1000, 1500]) {
    if (fps < 10 && dur < 600) continue; // 一秒 8 帧、半秒一个，本来就看不清
    const list = [];
    for (let i = 0; i < 5; i++) { n++; list.push(play({ mode, fps, dur, noise: 0.007 }).run.count); }
    say(list.every((c) => Math.abs(c - 10) <= 1) && list.filter((c) => c === 10).length >= 3, `${mode} 每秒 ${fps} 帧、一个 ${dur} 毫秒`, `：${list}`);
  }
  // 横着、倒着、像素坐标、偶尔丢人、个子小
  for (const turn of [0, 1, 2, 3]) { const { run, votes } = play({ mode, turn, dur: mode === 'rise' ? 2200 : 1400 }); n++; say(run.count === 10 && votes.every((v) => v === turn), `${mode} 画面转 ${turn * 90} 度`, `：${run.count}，认成 ${votes}`); }
  for (const [name, o] of [['像素坐标', { px: true }], ['丢 8% 的帧', { drop: 0.08 }], ['个子小（占画面一半）', { tall: 0.5 }], ['大画面 480×640', { w: 480, h: 640 }]]) { const c = play({ mode, dur: mode === 'rise' ? 2200 : 1500, ...o }).run.count; n++; say(Math.abs(c - 10) <= 1, `${mode} ${name}`, `：${c}`); }
  // 真机上（12-24）：并着腿蹲，看不出膝盖弯；一蹲下去腿就看不清，甚至整个人认不到
  if (mode === 'squat' || mode === 'rise') for (const [name, o] of [['并着腿', { tight: true }], ['蹲下去腿看不清', { blur: 0.05 }], ['并着腿又看不清', { tight: true, blur: 0.05 }], ['蹲下去认不到人', { gone: 0.09 }], ['慢手机又看不清', { blur: 0.05, fps: 9 }], ['蹲在底下 1 秒多', { blur: 0.05, dur: 4000 }]]) { const c = play({ mode, dur: 2300, ...o }).run.count; n++; say(Math.abs(c - 10) <= 1, `${mode} ${name}`, `：${c}`); }
  // 不该数的
  const still = play({ mode, reps: 0, target: 10, noise: 0.012 }).run; say(still.count === 0 && still.phase === 'done', `${mode} 站着不动`, `：${still.count}`);
  const half = play({ mode, half: true, dur: 1200 }).run.count; say(half === 0, `${mode} 只做一小半`, `：${half}`);
}
for (const [mode, wrong] of [['jack', 'arms'], ['jack', 'squat'], ['squat', 'arms'], ['squat', 'jack'], ['arms', 'squat'], ['arms', 'jack'],
  ['knee', 'jack'], ['knee', 'squat'], ['knee', 'arms'], ['knee', 'side'], ['side', 'jack'], ['side', 'squat'], ['side', 'arms'], ['side', 'knee'], ['side', 'cross'],
  ['cross', 'knee'], ['cross', 'jack'], ['cross', 'squat'], ['cross', 'side'], ['rise', 'squat'], ['rise', 'arms'], ['rise', 'jack'], ['rise', 'knee'], ['rise', 'side'], ['jack', 'side'], ['jack', 'knee'], ['squat', 'side'], ['squat', 'knee'], ['arms', 'knee'], ['arms', 'cross'], ['arms', 'side']]) { const c = play({ mode, wrong, dur: 1200 }).run.count; n++; say(c === 0, `测${mode}时做了${wrong}`, `：${c}`); }

for (const mode of ['knee', 'side', 'cross']) { const c = play({ mode, one: true, dur: mode === 'side' ? 1800 : 1000 }).run.count; n++; say(c === 10, `${mode} 只用一边做`, `：${c}`); }
for (const far of [0, 0.15]) { const c = play({ mode: 'cross', far, dur: 1000 }).run.count; n++; say(c === 0, `cross 手垂着没去碰 ${far}`, `：${c}`); }
{ const c = play({ mode: 'cross', far: 0.75, dur: 1000 }).run.count; n++; say(c === 10, 'cross 差一点点碰到，也算', `：${c}`); }
// 人站歪一点（侧过去 25 度，左右变窄）、手机放得低往上拍（上面的变小）
for (const mode of ['knee', 'side', 'cross', 'rise']) for (const [name, o] of [['侧过去一点', { thin: 0.9 }], ['手机放得低', { tilt: 0.15 }], ['左右腿偶尔认反', { swap: 0.02 }], ['左右腿偶尔认反，手机慢', { swap: 0.02, fps: 10 }]]) { const c = play({ mode, dur: mode === 'rise' ? 2200 : 1500, ...o }).run.count; n++; say(Math.abs(c - 10) <= 1, `${mode} ${name}`, `：${c}`); }
// 弯腰、往后走远：不是蹲
{ const c = makeCounter('squat', { steady: 2 }); let n1 = 0; for (let i = 0; i < 400; i++) { const k = 0.5 - 0.5 * Math.cos(i / 12); const p = person({}).map(([x, y], j) => (j >= 5 && j <= 10 ? [x, y - 0.2 * k] : [x, y])); const lm = []; [[5, 11], [6, 12], [9, 15], [10, 16], [11, 23], [12, 24], [13, 25], [14, 26], [15, 27], [16, 28]].forEach(([a, b]) => { lm[b] = { x: 0.5 + p[a][0] * 0.5, y: 0.92 - p[a][1] * 0.72, visibility: 1 }; }); if (c(lm).rep) n1++; } n++; say(n1 === 0, '弯腰不算深蹲', `：${n1}`); }
{ const c = makeCounter('squat', { steady: 2 }); let n1 = 0; for (let i = 0; i < 400; i++) { const z = 0.72 - 0.28 * (0.5 - 0.5 * Math.cos(i / 30)); const lm = []; const p = person({}); [[5, 11], [6, 12], [9, 15], [10, 16], [11, 23], [12, 24], [13, 25], [14, 26], [15, 27], [16, 28]].forEach(([a, b]) => { lm[b] = { x: 0.5 + p[a][0] * z * 0.7, y: 0.5 + (0.42 - p[a][1] + 0.08) * z, visibility: 1 }; }); if (c(lm).rep) n1++; } n++; say(n1 === 0, '走远走近不算深蹲', `：${n1}`); }
// 语音教练：做得对只报数和夸；蹲不下去会提醒；一直蹲着会叫起来
{ const talk = (mode, rs) => { const out = []; let busy = 0; const last = {}; const c = makeCoach(mode, (k, { gap = 4000, now = false } = {}) => { if (!now && (T < busy || T - (last[k] ?? -1e9) < gap)) return false; last[k] = T; busy = T + 1200; out.push(k); return true; }, { target: 10 }); let T = 1000; for (const [ms, r] of rs) for (let i = 0; i < ms; i += 66) { T += 66; c.feed({ ok: true, down: false, part: 0, ...r, rep: !!r.rep && i === 0 }, T); } return out.join(' '); };
  let t = talk('squat', [[1500, {}], [1500, { part: 0.6 }], [1200, { part: 1, down: true }], [600, { rep: true }], [900, { part: 1, down: true }], [3000, { rep: true }]]); say(t === 'squat_go squat_more squat_good f1 squat_good f2 squat_go', '深蹲教练', `：${t}`);
  t = talk('squat', [[600, {}], [9000, { part: 0.6 }]]); say(/squat_more squat_feet/.test(t), '蹲不下去轮着提醒', `：${t}`);
  t = talk('squat', [[600, {}], [6000, { down: true }]]); say(/squat_good squat_up/.test(t), '一直蹲着叫起来', `：${t}`);
  t = talk('knee', Array.from({ length: 10 }, () => [[300, { down: true }], [300, { rep: true }]]).flat()); say(/c1 c2 c3 c4 c5 c6 c7 c8 c9 c10$/.test(t), '高抬腿只报数，不插话', `：${t}`); }
// 数据打包：拆开以后再数，结果一样
const { run } = play({ mode: 'jack', dur: 1000 }); const back = unpackTrace(packTrace(run.trace)); const c2 = makeCounter('jack', { steady: 2 }); let k = 0; for (const f of back) if (c2(f.lm).rep) k++;
say(back.length === run.trace.length && k === run.count, '动作数据打包再拆开', `：${k} / ${run.count}`);
say(verdict({ fps: 12, seen: 98, count: 10, real: 10 }).ok === 2 && verdict({ fps: 12, seen: 60, count: 9, real: 10 }).ok === 2 && verdict({ fps: 15, seen: 100, count: 1, real: 0 }).ok === 0 && verdict({ fps: 15, seen: 100, count: 0, real: 1 }).ok === 0 && verdict({ fps: 15, seen: 100, count: 0, real: 0 }).ok === 2 && /手/.test(verdict({ fps: 12, seen: 75, hand: 25, count: 4, real: 10 }).text) && verdict({ fps: 12, seen: 98, count: 6, real: 10 }).ok === 0 && verdict({ fps: 4, seen: 98, count: 10, real: 10 }).ok === 0, '结论');
say(readAnchor(null, 1, 1) === null && readAnchor({ points: [] }, 1, 1) === null, '没人、空数据不报错');
say(play({ mode: 'jack', reps: 13, target: 10 }).run.count > 11, '多做了也接着数');
// 冒险一关混着几种动作（12-24）：同时数几种，做哪个就只给哪个算。每种搭配都来自 data.js 的 ADV_PLAN，长得像的不会放一起
{ const combos = ['jack knee side', 'arms knee side', 'squat knee side', 'jack cross rise', 'side cross rise', 'squat cross', 'arms cross', 'knee rise', 'jack squat arms']; const real = Date.now; let T = 5000; Date.now = () => T;
  const pick = (m, k, s, q) => (m === 'jack' ? { open: k } : m === 'arms' ? { up: k } : m === 'squat' ? { down: k } : m === 'knee' ? { lift: k, swing: 1, s } : m === 'cross' ? { lift: k, reach: 1, s } : m === 'side' ? { lunge: k, s } : { down: Math.max(0, Math.min(1, Math.sin(Math.min(1, q / 0.6) * Math.PI) * 1.2)), up: q < 0.4 ? 0 : Math.max(0, Math.min(1, Math.sin(((q - 0.4) / 0.6) * Math.PI) * 1.3)) });
  for (const combo of combos) for (const fps of [10, 15, 24]) for (let round = 0; round < 3; round++) {
    const moves = combo.split(' '); const count = makeMultiCounter(moves, { steady: 2 }); const feed = (pose) => { T += (1000 / fps) * (0.75 + rnd() * 0.5); const pts = pose.map(([x, y]) => ({ x: 0.5 + ((x + gauss() * 0.006) * 0.72 * 352) / 288, y: 0.92 - (y + gauss() * 0.006) * 0.72 })); const a = readAnchor({ points: pts, confidence: pts.map(() => 0.8), score: 0.9 }, 288, 352); return count(a ? toLm(a.p, 288, 352, 0, 0.15) : null).reps; };
    for (let i = 0; i < fps * 2; i++) feed(person({}));
    for (const mv of moves) { const got = {}; const dur = { squat: 2000, side: 2000, rise: 2500, cross: 1200, knee: 800 }[mv] || 1000; const t0 = T;
      while (T - t0 < dur * 6) { const m = T - t0; for (const r of feed(person(pick(mv, wave(m, dur), Math.floor(m / dur) % 2 ? -1 : 1, (m % dur) / dur)))) got[r] = (got[r] || 0) + 1; }
      for (let i = 0; i < fps; i++) for (const r of feed(person({}))) got[r] = (got[r] || 0) + 1;
      n++; const other = Object.keys(got).filter((k) => k !== mv); say(Math.abs((got[mv] || 0) - 6) <= 1 && !other.length, `混着数 ${combo}（每秒 ${fps} 帧）做 6 个 ${mv}`, `：${JSON.stringify(got)}`); }
  }
  Date.now = real; }
console.log(bad ? `${bad} 处不对` : `✓ 动作计数：模拟 ${n} 次都对`);
if (bad) process.exit(1);
