// 2027-01-01 重画的皮肤图真的用上了没有：node scripts/mini-test/bg-skinart.mjs [day1|day2|own|own1…own4|adv] [皮肤代号…]（一段约 20～60 秒）
// day1 / day2：日常装扮 13 件 × 4 株（豌豆、坚果、向日葵、大蘑菇），分两半；own1～own4：植物专属 154 件，各四分之一；own 后面写代号只看那几件。都是种下去真的打，再放一次本事，从最底层记画过哪些图；adv：冒险里打一关
// 截图 out/skinart/（手机大小 390×844）
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';
import { boot, sleep, testState } from './bg-lib.mjs';
import { SKINS as SIX } from '../../public/js/learn/foe-art.js';
const OUT = fileURLToPath(new URL('./out/skinart/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true });
let bad = 0; const ok = (c, t) => { if (!c) bad++; if (!c || !t.startsWith('·')) console.log(`${c ? '✓' : '✗'} ${t}`); };
const [part = 'day1', ...ONLY] = process.argv.slice(2); process.setMaxListeners(60);
const drawn = new Set(); { const P = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')); const di = P.drawImage; P.drawImage = function (im, ...a) { const n = im?.src ? String(im.src).split('/').pop().replace('.webp', '').replace(/^(?:.*?_)??(?:skins|battle|plants|cards)_/, '') /* 下到手机上的那份叫 skins_xxx */ : im?.__n; if (n) { drawn.add(n); const q = /^(\w+?)(?:_own2?)?_p([03])$/.exec(n); /* 有六格的：第 1 格就是平时，第 4 格就是出手 */ if (q) drawn.add(`${q[1]}_${q[2] === '0' ? 'idle' : 'breath'}`); if (this.canvas) this.canvas.__n = n; } return di.call(this, im, ...a); }; }

// 一局：wear = { 植物: 皮肤 }
async function fight(wear, tag, long = false, full = null) { // long：补打的那局打久一点、每步都等图下好（图第一次用到才下，机器忙时头一发会来不及）；full：要的图都画出来了没有，没有就接着打，最多打到 400 步，到头还没有就由后面的检查点名报错
  const storage = testState(); const K = 'garden-guard-state-v1'; const st = JSON.parse(storage[K]); const e = st.events[0];
  Object.values(wear).forEach((k, i) => st.events.push({ ...e, id: `sa${i}`, type: 'skin', kind: undefined, key: k, label: k, sun: 0 })); st.kids.k1.skins = { ...wear }; storage[K] = JSON.stringify(st);
  const m = await boot({ storage }); m.$$('.modal-bg').forEach((x) => x.remove()); const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window; const S = m.load('web/store.js'); await S.loadWardrobe();
  const deck = Object.keys(wear); deck.forEach((p) => S.derive().unlockedPlants.add(p)); const no = deck.filter((p) => S.skinOf(p) !== wear[p]); ok(!no.length, `·${tag} 都穿上了${no.length ? `，没穿上 ${no}` : ''}`);
  m.load('learn/lib/arena.js').runBattle({ deck, st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: 'meadow' }, demo: 'corn', onEnd: () => {} });
  for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50); await sleep(500); const b = win.__battle; const T = win.__battleTest; b.openAll(); deck.forEach((p, i) => b.plantKey(p, i)); await sleep(400);
  const cv = m.$('canvas.game');
  // 补了六格的：先画一帧让游戏自己去下图，下完再开打（假的时间走得比下图快，不等的话一局打完图还没到）。最多等 20 秒，到了还没下好就点名报错
  const FP = m.load('learn/lib/foe-pose.js'); const { spriteDone } = m.load('web/battle.js'); const { PLANT_ART } = m.load('web/art.js'); const urls = (p, k) => { const q = FP.skinPose(k, p, PLANT_ART[p]?.body || 'pea'); return q ? FP.plantUrls(q) : []; }; const none = Object.entries(wear).filter(([p, k]) => SIX[k] && !urls(p, k).length).map((q) => q[1]); ok(!none.length, `·${tag} 登记过六格的都拿得到图名${none.length ? `，拿不到 ${none}` : ''}`); // 拿不到图名就等于没等图，当场报
  const late = () => Object.entries(wear).filter(([p, k]) => !urls(p, k).every(spriteDone)).map((q) => q[1]);
  b.draw(); for (const t0 = Date.now(); late().length && Date.now() - t0 < 20000;) await sleep(50); ok(!late().length, `·${tag} 六格图 20 秒内都下好了${late().length ? `，没好的 ${late().join(' ')}` : ''}`);
  for (let i = 0; i < 90; i++) { T.wipe(); b.run(33); } b.draw(); // 先清场 3 秒，画一帧平时站着的样子：一直喷火的（爆米花战舰）有怪时嘴一直张着，打起来看不到平时那格
  for (let i = 0; i < (long ? (full ? 400 : 130) : 54); i++) {
    if (full && i >= 130 && full()) break;
    if (i % 16 === 0) deck.forEach((p) => { const at = T.slots().findIndex((q) => q.k === p); if (at >= 0) T.pin(at, 'bucket', 2); });
    if (i === 26) T.skin3(true); b.run(80); b.draw(); if (long || i % 5 === 0) await sleep(long ? 12 : 2);
    if ([9, 31].includes(i)) m.shot(cv, `${OUT}${tag}_${i === 9 ? 'a' : 'b'}.jpg`);
  }
  for (const [p, k] of Object.entries(wear)) ok(T.slots().some((q) => q.k === p), `·${k} 种下了`);
  const lost = [...m.lost].filter((x) => /sprites/.test(x)); ok(!lost.length, `·${tag} 图都在${lost.length ? `，缺 ${lost.slice(0, 5)}` : ''}`); ok(!m.errors.length, `·${tag} 没报错 ${[...new Set(m.errors)].slice(0, 2).join('\n')}`); m.end();
}
const has = (re) => [...drawn].some((n) => re.test(n));

if (part.startsWith('day')) {
  const D = 'shades bowtie headphones flower_crown santa pirate cape astronaut mini_crown ice shadow gold rainbow'.split(' ').filter((k) => !ONLY.length || ONLY.includes(k)); const P = { pea: 'pea', nut: 'nut', sunflower: 'flower', giant_shroom: 'mushroom' }; const ps = Object.keys(P);
  const lo = part === 'day2' ? 7 : 0; const hi = part === 'day1' ? 7 : D.length; const worn = new Set();
  for (let i = lo; i < Math.min(hi, D.length); i++) { ps.forEach((p, j) => worn.add(`re_${D[(i + j) % D.length]}_${P[p]}`)); await fight(Object.fromEntries(ps.map((p, j) => [p, D[(i + j) % D.length]])), `day${i}`); } // 错开穿：一局四件都不一样
  const { OWN_SKIN } = await import('../../public/js/redraw.js'); const pic = (k, x) => `${k}${OWN_SKIN.has(k) ? '_own' : ''}_${x}`; /* 又重画过的必须是 _own 那张 */ const all = [...worn].flatMap((k) => ['idle', 'breath'].map((x) => pic(k, x))); const again = [...worn].filter((k) => !drawn.has(pic(k, 'idle')) || !drawn.has(pic(k, 'breath'))); if (again.length <= 4) for (const k of again) { const [, d, b] = /^re_(\w+)_(\w+?)$/.exec(k); await fight({ [ps.find((x) => P[x] === b)]: d }, `day_${k}`, true); }
  const no = all.filter((n) => !drawn.has(n)); ok(!no.length, `日常装扮 ${worn.size} 套，平时和出手 ${all.length} 张都画出来了${no.length ? `，没画的 ${no.length} 张：${no.slice(0, 12).join(' ')}` : ''}`);
  ok(!has(/^skin_\w+_(pea|nut|flower|mushroom)$/), '旧的变身图不再用'); ok(has(/^fx_re_basic_shot_f0$/) && has(/^fx_re_basic_shot_f1$/) && has(/^fx_re_basic_hit_f0$/) && has(/^fx_re_basic_hit_f1$/), '日常装扮的子弹四格都放了');
}
if (part.startsWith('own')) {
  const list = [...fs.readFileSync(new URL('../../public/js/cls/wardrobe.js', import.meta.url), 'utf8').matchAll(/"key":"(\w+)","plant":"(\w+)"/g)].map((x) => [x[1], x[2]]); ok(list.length >= 154, `植物专属 ${list.length} 件`); const q4 = +part.slice(3); const half = q4 ? list.slice(Math.floor(list.length * (q4 - 1) / 4), Math.floor(list.length * q4 / 4)) : list;
  let left = half.filter(([k]) => !ONLY.length || ONLY.includes(k)); const mine = [...left]; let n = 0;
  while (left.length) { const w = {}; for (const [k, p] of left) if (!w[p] && Object.keys(w).length < 8) w[p] = k; const s = new Set(Object.values(w)); left = left.filter(([k]) => !s.has(k)); await fight(w, `${part}_${n++}`); }
  // 八株挤一局，有的没轮到出手就被踩了：没放全的单独再打一局（最多 12 件，再多就是真的漏接了）
  // 补了六格动作的（foe-art.js 的 SKINS）要画出新图：p0 平时、p3 出手；没补的还是平时、出手两张
  const re = (x, k) => new RegExp(`^${(SIX[k] ? x.replace('_idle', '_p0').replace('_breath', '_p3') : x).replace('K', k)}$`);
  const need = ['K_\\w+_idle', 'K_\\w+_breath', 'fx_K_shot_f[01]', 'fx_K_hit_f0', 'fx_K_hit_f1']; const short = mine.filter(([k]) => need.some((x) => !has(re(x, k)))); if (short.length) console.log(`· 挤着打没放全的 ${short.length} 件，${short.length <= 12 ? '单独补打' : '太多了，不补打'}`); if (short.length <= 12) for (const [k, p] of short) await fight({ [p]: k }, `${part}_${k}`, true, () => need.every((x) => has(re(x, k))));
  const chk = (x, t) => { const no = mine.filter(([k]) => !has(re(x, k))).map((q) => q[0]); ok(!no.length, `${t}${no.length ? `，没有的 ${no.length} 件：${no.join(' ')}` : ''}`); };
  chk('K_\\w+_idle', '每件平时的样子'); chk('K_\\w+_breath', '每件出手的样子'); chk('fx_K_shot_f[01]', '每件自己的子弹'); chk('fx_K_hit_f0', '每件自己的炸开'); chk('fx_K_hit_f1', '每件自己的散掉'); ok(!has(/^fx_sample_/), '旧的单张子弹图不再用');
}
if (part === 'adv') {
  for (const [sk, plant] of [['shades', 'pea'], ['ninja', 'timer_pea'], ['delta_rookie', 'scholar_pea'], ['starship', 'pea']].filter(([k]) => !ONLY.length || ONLY.includes(k))) {
    const storage = testState(); const K = 'garden-guard-state-v1'; const st = JSON.parse(storage[K]); st.events.push({ ...st.events[0], id: 'sadv', type: 'skin', kind: undefined, key: sk, label: sk, sun: 0 }); storage[K] = JSON.stringify(st);
    const m = await boot({ storage }); m.$$('.modal-bg').forEach((x) => x.remove()); const S = m.load('web/store.js'); await S.loadWardrobe(); const D = m.load('web/data.js'); const { window: win } = m.load('dom/bom.js'); win.location.search = '?nosync'; S.setProfile({ mainPlant: plant, skins: { [plant]: sk } }); S.derive().unlockedPlants.add(plant); drawn.clear();
    m.load('learn/lib/adv-run.js').runLevel(D.LEVELS.find((l) => l.id === 'night-3'), { manual: true, mode: 'normal' }); const t0 = Date.now(); let last = 0; let n = 0;
    while (Date.now() - t0 < 13000) { await sleep(60); const z = (win.__advTest?.zombies || []).filter((q) => !q.dead && q.hp - q.incoming > 0).sort((a, b) => a.x - b.x)[0]; const at = Date.now() - t0; if (at > 600 * (n + 1) && n < 20) m.shot(m.$('canvas.game'), `${OUT}adv_${sk}_${String(n++).padStart(2, '0')}.jpg`); if (!z || Date.now() - last < 700) continue; last = Date.now(); await m.tap(`[data-move="${z.shield > 0 ? z.shieldMove : z.boss ? z.phases[0] : z.mv}"]`); }
    const fx = { shades: 're_basic', ninja: 're_ninja', delta_rookie: 're_delta' }[sk] || sk; const need = ['shot_f0', 'shot_f1', 'hit_f0', 'hit_f1'].map((x) => `fx_${fx}_${x}`); const no = need.filter((x) => !drawn.has(x)); ok(!no.length, `冒险 ${sk}：自己的四格都放了${no.length ? `，没放 ${no}` : ''}`); ok(!m.errors.length && ![...m.lost].length, `冒险 ${sk}：没报错、不缺图 ${[...new Set(m.errors)].slice(0, 2).join('\n')} ${[...m.lost].slice(0, 3)}`); m.end();
  }
}
if (bad) console.log(`画过 ${drawn.size} 张，比如 ${[...drawn].slice(0, 6).join(' ')}`);
console.log(bad ? `✗ ${bad} 处不对` : '✓ 全部通过'); process.exit(bad ? 1 : 0);
