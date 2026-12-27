// 下架的老皮肤：node scripts/mini-test/bg-skingone.mjs（约 20 秒）。造一份存档：68 件 12-27 彻底下架的皮肤全买过、全穿着，称号、展示柜、头像也用着它们。
// 打开我的伙伴、详情页、皮肤大厅、档案、每日对战、冒险都要正常：植物变回自己的样子（觉醒的露觉醒的样子），不报错、不缺图、不留空格子；存档里的记录一个字不改
import { boot, sleep, testState } from './bg-lib.mjs';
import { fileURLToPath } from 'node:url'; import fs from 'node:fs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
// 存档里写的代号和当时的主人
const GONE = 'ring100:pea ring1000:double_pea ring10000:triple_pea ring100000:cosmic_gatling lanyin:wall_nut haotian:tank_pea qibao:rainbow_flower bazhu:toxic_pea landian:dragon rougu:spring baihu:nut fenghuang:phoenix sishen:wizard jiuxin:heart light_eyes:star color_timer:clockflower light_crest:gold light_warrior:solar_pea tiga_sky:angel_star zero_slugger:super_star zero_full:steam_pea seven:blaze_pea taro:meteor_nut tiga_multi:aurora tiga_power:cannon_shroom dyna:star_nut gaia:guardian ginga:galaxy_pea orb:space_rocket geed:cherry zeta:focus_star trigger:magic_shroom mecha_helmet:inventor_shroom optimus:fortress bumblebee:corn megatron:fruit_cannon gundam:iron_pea ironman:rocket eva01:unicorn_grass mecha_full:tall_nut hulu1:bounce_nut hulu2:popcorn hulu3:golden_nut hulu4:dragon_fire hulu5:lotus hulu6:glow_shroom hulu7:pitcher_plant hulu_king:sun_god grandpa:sunflower pangolin:clay_nut snake:archmage scorpion:cactus_nut centipede:grape_gatling toad:giant_shroom goku:fire_pea goku_ssj:sun_pea vegeta:crown gohan:sprout piccolo:coach_nut frieza:frost_nut goku_blue:ice_pea vegeta_ssj:big_sun trunks:comet krillin:company roshi:guard_nut bulma:genius_star buu:candy_pea cell:spore_pea'.split(' ').map((x) => x.split(':'));
const storage = testState(); const st0 = JSON.parse(storage['garden-guard-state-v1']); const e0 = st0.events[0]; const kid = st0.kids.k1;
GONE.forEach(([k], i) => st0.events.push({ ...e0, id: `gone${i}`, type: 'skin', kind: undefined, key: k, label: `皮肤：旧的 ${i + 1}`, sun: 10 }));
st0.events.push({ ...e0, id: 'gsun', type: 'bonus', label: '自测', sun: 3000 }, { ...e0, id: 'gaw', type: 'awaken', kind: undefined, key: 'phoenix', label: '自测', sun: 0 }, { ...e0, id: 'gu', type: 'lab_try', kind: undefined, a: 'fire_pea', b: 'fire_pea', found: 'fire_pea', hidden: true, grow: true, cost: {}, label: '自测', sun: 0 }, { ...e0, id: 'gkeep', type: 'skin', kind: undefined, key: 'delta_ace', label: '自测', sun: 0 });
// 以前记的坏习惯，记录里存着旧叫法：显示、导出都要是「捣蛋虫」
st0.events.push({ ...e0, id: 'oz1', type: 'zombie', kind: undefined, key: 'lie', label: '撒谎', zombie: '匹诺曹僵尸', note: '自测', sun: 5 }, { ...e0, id: 'oz2', type: 'redeem', kind: undefined, key: undefined, ref: 'oz1', label: '赶走：匹诺曹僵尸', sun: 5 });
const worn = { ...Object.fromEntries(GONE.map(([k, p]) => [p, k])), cherry_pea: 'delta_ace' };
Object.assign(kid, { skins: worn, awLook: { phoenix: 'skin' }, title: 'set_dbz', showcase: ['set_dbz', 'set_light', 'skin8'], battleDeck: ['pea', 'nut', 'sunflower', 'double_pea', 'wall_nut', 'fire_pea'], mainPlant: 'pea' });
storage['garden-guard-state-v1'] = JSON.stringify(st0);
const m = await boot({ storage });
try {
  m.load('dom/globals.js').location.search = '?nosync'; const win = m.load('dom/globals.js').window; const S = m.load('web/store.js'); const D = m.load('web/data.js'); const A = m.load('web/art.js'); const K = m.load('web/kit.js'); const app = m.load('web/app.js');
  const top = () => [...m.$$('.modal-bg')].pop(); const pops = async () => { for (let i = 0; i < 12; i++) { const b = top(); if (!b) return; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(420); } };
  const srcs = () => m.$$('img').map((x) => x.getAttribute('src') || ''); const G = new Set(GONE.map(([k]) => k)); const file = (u) => fs.existsSync(fileURLToPath(new URL('../../public' + u.split('?')[0], import.meta.url)));
  const clean = (t) => { const l = srcs(); const no = l.filter((u) => !u || /undefined|null/.test(u) || (u.startsWith('/sprites/') && !file(u))); const txt = m.$('body')?.textContent || ''; ok(l.length > 3 && !no.length && !/undefined|NaN|旧的 \d/.test(t.includes('账本') ? '' : txt), `${t}：${l.length} 张图都在${no.length ? `，坏的 ${[...new Set(no)].slice(0, 4).join(' ')}` : ''}`); };
  await sleep(700); await pops(); await S.loadWardrobe(); await sleep(300); await pops();
  const left = GONE.filter(([k]) => S.findSkin(k) || A.SKIN_OWNER[k]); ok(GONE.length === 68 && !left.length, `68 件都从名单里拿掉了${left.join(' ')}`);
  const on = GONE.filter(([, p]) => S.wornSkin(p) || S.skinOf(p) || S.skinPerk(p).skin); ok(!on.length, '穿着的都自动脱下，没有加成');
  const url = GONE.filter(([, p]) => { const u = A.plantImgUrl(p, S.skinOf(p)); return !u || u.includes('/skins/') || !file(u); }); ok(!url.length, `68 株都变回自己的样子${url.slice(0, 4).join(' ')}`);
  { const d = S.derive(); const z = d.zombies.find((x) => x.id === 'oz1'); const l = d.ledger.find((x) => x.id === 'oz2'); ok(z?.zombie === '长鼻子捣蛋虫' && l?.label === '赶走：长鼻子捣蛋虫' && !S.exportCsv().includes('僵尸') && S.getRaw().events.find((x) => x.id === 'oz1').zombie === '匹诺曹僵尸', '老记录里的「僵尸」显示、导出都是「捣蛋虫」，记录本身没改'); }
  ok(S.derive().awakened.has('phoenix') && /awaken/.test(A.plantImgUrl('phoenix', S.skinOf('phoenix'))), '觉醒了的：露觉醒的样子');
  ok(S.wornSkin('cherry_pea') === 'delta_ace', '没下架的旧皮肤照样穿着'); ok(S.oldSkins().length === 1, `能拿去换新的只剩 ${S.oldSkins().length} 件，下架的不算`);
  const tile = GONE.filter(([, p]) => !K.cardTile(p, S.derive(), {}).includes(D.PLANTS[p].name)); ok(!tile.length, '小卡上都是植物自己的名字');
  ok(!D.BADGES.some((b) => /^set_(soul|light|mecha|gourd|dbz)$/.test(b.key)) && !D.TITLES.some((b) => /^set_(soul|light|mecha|gourd|dbz)$/.test(b.key)), '5 个老系列的勋章、称号都没了'); ok(S.derive().badges.includes('skin8') && S.derive().badges.includes('skin1'), '「第一件新衣」「时尚设计师」拿到过的还在');
  ok(S.derive().balance === 20 + 3000 - 680, `花掉的阳光不退也不多扣（${S.derive().balance}）`);
  for (const f of [() => S.buySkin('goku'), () => S.swapSkin('dasheng', 'goku'), () => S.equipSkin('fire_pea', 'goku')]) { let err = ''; try { f(); } catch (x) { err = x.message; } ok(!S.wornSkin('fire_pea') && !S.derive().skinsOwned.has('dasheng'), `买、换、穿老皮肤都不行${err ? `：「${err}」` : ''}`); }
  for (const [t, a] of [['我的伙伴', ['plants', 'cards']], ['皮肤大厅', ['shop', 'skin']], ['档案', ['me']], ['阳光账本', ['me', 'ledger']], ['花园', ['home']]]) { app.go(...a); await sleep(700); await pops(); clean(t); if (t === '皮肤大厅') ok(/1 件旧衣服/.test(m.$('.sw-old')?.textContent || ''), '皮肤大厅写着 1 件旧衣服'); }
  for (const p of ['pea', 'nut', 'fire_pea', 'wizard', 'corn']) { if (!S.derive().unlockedPlants.has(p)) { S.addEvent({ type: 'lab_try', a: p, b: p, found: p, hidden: true, grow: true, cost: {}, label: '自测', sun: 0 }); await sleep(300); await pops(); } await app.openCard(p, { tab: 'skin' }); await sleep(450); const n = m.$('.cp-name')?.textContent; const tiles = m.$$('.sk-tiles > *'); ok(n === D.PLANTS[p].name && !tiles.some((x) => !x.textContent.trim() || G.has(x.dataset?.try)), `「${n}」皮肤页：${tiles.length} 格，没有空的`); clean(`${n}的详情`); await m.tap('.cp-page [data-a="back"]'); await sleep(350); await pops(); }
  // 每日对战：六株都穿过老皮肤
  const { runBattle } = m.load('learn/lib/arena.js'); m.$$('.modal-bg').forEach((x) => x.remove()); let over = false; win.__battle = null; win.__battleTest = null; const deck = kid.battleDeck;
  runBattle({ deck, st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: 'meadow' }, demo: 'fire_pea', onEnd: () => { over = true; } }); for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50);
  await sleep(700); const b = win.__battle; b.openAll(); deck.forEach((p) => b.plantKey(p, 0)); await sleep(700); for (let i = 0; i < 8; i++) win.__battleTest.pin(i, 'bucket', 1); for (let i = 0; i < 40; i++) { b.run(33); if (i % 8 === 0) { b.draw(); await sleep(4); } } b.run(4000); b.draw();
  const out = fileURLToPath(new URL('./out/bg-skingone.jpg', import.meta.url)); m.shot(m.$('canvas.game'), out); ok(!b.frames()[1] && b.state.plants.length >= 5, `每日对战：种了 ${b.state.plants.length} 株，画面没出错`); m.$('#bt-quit')?.onclick?.(); for (let i = 0; i < 20 && !over; i++) { await sleep(30); m.$('.modal-bg [data-a="yes"], .modal-bg .btn.red')?.click(); }
  const now = JSON.parse(JSON.stringify(S.profile())); ok(GONE.filter(([k, p]) => now.skins[p] === k).length === GONE.length && S.derive().events.filter((x) => x.type === 'skin' && G.has(x.key)).length === 68, '存档里的记录原样留着，没有改、没有删');
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
