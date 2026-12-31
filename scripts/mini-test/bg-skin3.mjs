// 新皮肤的主题本事（12-26）：node scripts/mini-test/bg-skin3.mjs（约 1 分钟，几局同时打），截图 out/skin3/
// 对战：六个主题各挑一套打一局，本事真放出来、分身出来又走、怪被吼退 / 弹飞、怪变慢，量各多打了多少；冒险：六套各打一关。图没到时用现成的图顶着
// node scripts/mini-test/bg-skin3.mjs all：36 件每件穿上打一会儿，看自己的子弹 / 小兵真的画出来了没有（约 30 秒）；后面写代号只跑那几件
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';
import { boot, sleep, testState } from './bg-lib.mjs';
const OUT = fileURLToPath(new URL('./out/skin3/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true });
process.setMaxListeners(60); let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const SK = { dasheng: ['fire_pea', 'west'], trex: ['nut', 'dino'], moonwitch: ['archmage', 'magic'], mthunder: ['lemon_battery', 'mech'], scaptain: ['sun_king', 'swat'], pcaptain: ['grape_gatling', 'sea'] };
const ALL = process.argv[2] === 'all'; const ONLY = process.argv.slice(ALL ? 3 : 2);
// 图没到的先顶着：皮肤用植物自己的图，子弹用金箍棒的，小兵用小恐龙的，主题本事用现成特效
const alias = (u) => { let x; if ((x = u.match(/skins\/kid_\w+?(_b)?\.webp/))) return `/sprites/skins/kid_trex${x[1] || ''}.webp`; if ((x = u.match(/skins\/[a-z]+_(\w+)_(idle|breath)\.webp/))) return `/sprites/plants/${x[1]}${x[2] === 'breath' ? '_b' : ''}.webp`; if ((x = u.match(/battle\/fx_theme_\w+?(_f\d)?\.webp/))) return `/sprites/battle/fx_explosion${x[1] || ''}.webp`; if ((x = u.match(/battle\/fx_[a-z]+_(shot|hit)(_f\d)?\.webp/))) return `/sprites/battle/fx_dasheng_${x[1]}${x[2] || ''}.webp`; return null; };
const start = async (SK) => { const storage = testState(); const K = 'garden-guard-state-v1'; const st = JSON.parse(storage[K]); const e = st.events[0]; Object.keys(SK).forEach((k, i) => st.events.push({ ...e, id: `sk3${i}`, type: 'skin', kind: undefined, key: k, label: k, sun: 0 })); st.kids.k1.skins = Object.fromEntries(Object.entries(SK).map(([k, [p]]) => [p, k])); storage[K] = JSON.stringify(st); const m = await boot({ storage, alias }); const D = m.load('web/data.js'); Object.keys(SK).forEach((k) => D.SKIN_V3_READY.add(k)); return m; };
const gain = {};
async function battle(sk) {
  const [plant, theme] = SK[sk]; const m = await start(SK); m.$$('.modal-bg').forEach((x) => x.remove());
  const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window; const S = m.load('web/store.js'); const { runBattle } = m.load('learn/lib/arena.js'); const { SK3 } = m.load('learn/lib/arena-skin.js');
  ok(S.wornSkin(plant) === sk && S.perkOfSkin(S.findSkin(sk)).theme === theme && !S.skinPerk(plant).crit && !S.skinPerk(plant).raid, `${sk}：穿上了，没有暴击和伤害加成`);
  runBattle({ deck: [plant, 'sunflower', 'corn', 'spring', 'sprout'], st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: 'meadow' }, demo: 'corn', onEnd: () => {} });
  for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50); await sleep(700);
  const b = win.__battle; const T = win.__battleTest; b.openAll(); b.plantKey(plant, 3); /* 种在路中间：种在路口，怪没有路可退，量不出来 */ await sleep(600); const at = T.slots().findIndex((q) => q.k === plant); const put = (n) => T.pin(at, 'bucket', n); for (let i = 0; i < 200 && !T.skin3().foes.length; i++) await sleep(50); /* 等试放模式自己那排怪先到：它是按真的时间来的，来的时候会清场，机器慢时会把下面刚放的怪一起清掉 */ for (let i = 0; i < 6; i++) { b.run(1000); await sleep(20); } put(5); /* 放下就记起点，别先走一段：机器慢时本事会正好在那一段里放完，后面就量不到被推回去 */
  const z0 = b.state.zombies?.length ?? 0; const f0 = T.skin3(true).foes; for (const z of f0) z[4].hp = z[4].maxHp; /* 血补满：只剩一丝血的，这一下直接打倒了，看不到被推回去 */ let shot = 0; let seen = 0; let back = 0; const backs = new Set(); const slows = new Set(); /* 全程累计，电脑忙的时候也量得准 */ const far = new Map(f0.map((z) => [z[4], z[1]])); const q = T.slots()[at]; const u = T.dims(); console.log('@', sk, (q.x * u.unit / u.w).toFixed(2), (q.y * u.unit / u.h).toFixed(2));
  const watch = (l) => { for (const z of l.foes) { const o = far.get(z[4]) ?? z[1]; far.set(z[4], Math.max(o, z[1])); if (z[1] < o - 0.15) backs.add(z[4]); if (z[3]) slows.add(z[4]); } };
  for (let i = 0; i < 66; i++) { b.run(33); await sleep(3); const l = T.skin3(); watch(l); back = backs.size; seen = Math.max(seen, l.clones); if ([8, 16, 40].includes(i)) { b.draw(); m.shot(m.$('canvas.game'), `${OUT}${sk}_${shot++}.jpg`); } }
  for (let i = 0; i < 180; i++) { b.run(33); watch(T.skin3()); } back = backs.size; const l = T.skin3(); // 有的本事要等时机（机甲等怪走过半路），这 6 秒也得盯着
  gain[theme] = Math.round(l.dmg[theme]);
  ok(l[theme] >= 1, `${sk}：本事放了 ${l[theme]} 次，场上 ${z0} 只怪`); if (theme === 'west') ok(seen >= 1 && !l.clones, '分身出来了，时间到自己走'); ok(l.dmg[theme] > 0, `${sk}：本事打了 ${gain[theme]}`);
 const slow = slows.size;
  if (theme === 'dino') { ok(back >= 3, `怪被吼退了 ${back} 只`); } if (theme === 'mech') ok(back >= 1, `怪被护盾弹回去 ${back} 只`); if (theme === 'magic') ok(slow >= 2, `变慢了 ${slow} 只`);
  const n0 = l[theme]; const gap = theme === 'sea' ? SK3.gap * 1.45 : SK3.gap; /* 没打倒够 10 只时，船炮要等 1.5 倍；打倒得快最快 0.6 倍 */ for (let k = 0; k < 9; k++) { put(3); b.run(gap / 8); } const n1 = T.skin3()[theme] - n0; ok(theme === 'sea' ? n1 >= 1 && n1 <= 3 : n1 === 1, `${sk}：隔 ${SK3.gap / 1000} 秒左右才放下一次（现在 ${T.skin3()[theme]} 次）`);
  b.draw(); ok(!b.frames()[1] && !m.errors.length, `${sk}：对战没出错 ${[...new Set(m.errors)].slice(0, 3).join('\n')}`); m.end?.();
}
async function adv(sk) {
  const [plant] = SK[sk]; const m = await start(SK); m.$$('.modal-bg').forEach((x) => x.remove()); const S = m.load('web/store.js'); const D = m.load('web/data.js'); const { window: win } = m.load('dom/bom.js'); win.location.search = '?nosync'; S.setProfile({ mainPlant: plant, skins: { [plant]: sk } }); S.derive().unlockedPlants.add(plant); ok(S.wornSkin(plant) === sk && m.load('web/adventure.js').mainPlant() === plant, `冒险 ${sk}：出战的是它`); const lv = D.LEVELS.find((l) => l.id === 'night-3'); m.load('learn/lib/adv-run.js').runLevel(lv, { manual: true, mode: 'normal' });
  const t0 = Date.now(); let cues = 0; let was = ''; let shot = false; const word = D.SKIN_THEMES[SK[sk][1]].skill; let last = 0; let casts = 0; /* 游戏自己记的次数；屏幕上的字要另外看，忙的时候会漏 */
  while (Date.now() - t0 < 45000) {
    await sleep(60); casts = Math.max(casts, win.__advTest?.theme || 0); const over = m.$('#adv-overlay'); if ((over && !over.hidden) || m.$('.modal-bg')) break;
    const cue = m.$('#adv-cue')?.textContent || ''; if (cue.includes(word) && !was.includes(word)) { cues++; if (!shot) { shot = true; setTimeout(() => m.shot(m.$('canvas.game'), `${OUT}adv_${sk}.jpg`), 330); } } was = cue;
    const zs = (win.__advTest?.zombies || []).filter((z) => !z.dead).sort((a, b) => a.x - b.x); const z = zs.find((q) => q.hp - q.incoming > 0); if (!z || Date.now() - last < (sk === 'trex' ? 1900 : 1100)) continue; last = Date.now(); // 做得慢一点，怪才走得到家门口
    await m.tap(`[data-move="${z.shield > 0 ? z.shieldMove : z.boss ? z.phases[0] : z.mv}"]`);
  }
  console.log('  冒险', sk, Math.round((Date.now() - t0) / 1000), '秒，次数', lv.moves.map((k) => m.$(`#cnt-${k}`)?.textContent).join('/'), (m.$('.modal-bg')?.textContent || m.$('#adv-overlay')?.textContent || '').slice(0, 60));
  ok(casts >= 1 && casts <= 2, `冒险 ${sk}：「${word}」放了 ${casts} 次（看到字 ${cues} 次）`); ok(!m.errors.length, `冒险 ${sk}：没报错 ${[...new Set(m.errors)].slice(0, 3).join('\n')}`); m.end?.();
}
// 每件穿上打一会儿：自己的子弹、小兵有没有画出来。从最底层记画过哪些图；先缩小到小画布再画的，也记得是哪张
const drawn = new Set(); // 所有局共用：代号不重复
if (ALL) { const P = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')); const di = P.drawImage; P.drawImage = function (im, ...a) { const n = im?.src ? String(im.src).split('/').pop().replace('.webp', '').replace(/^(?:.*?_)??(?:skins|battle)_/, '') : im?.__n; if (n) { drawn.add(n); if (this.canvas) this.canvas.__n = n; } return di.call(this, im, ...a); }; }
async function wear(own) {
  const keys = Object.keys(own); const m = await start(own); m.$$('.modal-bg').forEach((x) => x.remove()); const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window; const S = m.load('web/store.js'); const D = m.load('web/data.js'); const { runBattle } = m.load('learn/lib/arena.js');
  const deck = keys.map((k) => own[k][0]); deck.forEach((p) => S.derive().unlockedPlants.add(p)); runBattle({ deck, st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: 'meadow' }, demo: 'corn', onEnd: () => {} });
  for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50); await sleep(700); const b = win.__battle; const T = win.__battleTest; b.openAll(); deck.forEach((p, i) => b.plantKey(p, i)); await sleep(500);
  for (let i = 0; i < 130; i++) { if (i % 22 === 0) deck.forEach((p) => { const at = T.slots().findIndex((q) => q.k === p); if (at >= 0) T.pin(at, 'bucket', 2); }); b.run(200); b.draw(); if (i % 6 === 0) await sleep(2); }
  m.shot(m.$('canvas.game'), `${OUT}all_${keys[0]}.jpg`);
  for (const k of keys) { const kid = D.SKIN_V3_KIDS.has(k); const has = [...drawn].some((n) => (kid ? n.startsWith(`kid_${k}`) : n.startsWith(`fx_${k}_shot`))); ok(S.wornSkin(own[k][0]) === k && T.slots().some((q) => q.k === own[k][0]), `${k}：穿在${D.PLANTS[own[k][0]].name}身上、种下了`); ok([...drawn].some((n) => n.startsWith(`${k}_`)), `${k}：露出来的是皮肤`); ok(has, `${k}：${kid ? '小兵' : '子弹'}换成自己的了`); }
  ok(!m.errors.length, `${keys.join(' ')}：没报错 ${[...new Set(m.errors)].slice(0, 3).join('\n')}`); m.end?.();
}
if (ALL) {
  const D = await import('../../public/js/data.js'); const list = D.SKINS.filter((s) => s.theme && (!ONLY.length || ONLY.includes(s.key))); const packs = []; for (let i = 0; i < list.length; i += 4) packs.push(Object.fromEntries(list.slice(i, i + 4).map((s) => [s.key, [s.own, s.theme]])));
  await Promise.all(packs.map((o, i) => sleep(i * 200).then(() => wear(o)).catch((e) => ok(false, `${Object.keys(o)} ${e.stack.split('\n').slice(0, 4).join('\n')}`))));
} else await Promise.all(Object.keys(SK).filter((k) => !ONLY.length || ONLY.includes(k)).flatMap((k, i) => [sleep(i * 300).then(() => battle(k)).catch((e) => ok(false, `${k} ${e.stack.split('\n').slice(0, 4).join('\n')}`)), sleep(i * 300 + 900).then(() => adv(k)).catch((e) => ok(false, `冒险 ${k} ${e.stack.split('\n').slice(0, 4).join('\n')}`))]));
if (!ALL) console.log('六样本事各打了：', gain); console.log(bad ? `✗ ${bad} 处不对` : '全部通过'); process.exit(bad ? 1 : 0);
