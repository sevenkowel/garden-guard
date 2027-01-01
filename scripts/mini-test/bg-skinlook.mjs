// 穿上新皮肤以后：node scripts/mini-test/bg-skinlook.mjs（约 6 秒）。36 件每件都有自己的台词和配音、卡面和舞台的图；穿上 → 翻卡、换名字、说新台词；脱下、露觉醒 → 变回原来的
import { fileURLToPath } from 'node:url';
import fs from 'node:fs'; import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() }); const SP = fileURLToPath(new URL('../../public/sprites/', import.meta.url)); const has = (f) => fs.existsSync(SP + f);
try {
  const S = m.load('web/store.js'); const D = m.load('web/data.js'); const OW = m.load('web/art.js').SKIN_OWNER; const app = m.load('web/app.js'); const K = m.load('web/kit.js'); const L = m.load('learn/lib/lines.js'); const T = m.load('learn/lib/skin-lines.js').SKIN_LINES;
  const top = () => [...m.$$('.modal-bg')].pop(); const pops = async () => { for (let i = 0; i < 12; i++) { const b = top(); if (!b) return; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(420); } };
  await sleep(600); await pops();
  const list = D.SKINS.filter((s) => s.theme); const no = [];
  for (const s of list) {
    const t = T[s.key]; if (!t) { no.push(`${s.name} 没台词`); continue; }
    for (const k of ['in', 'sk', 'win']) t[k].forEach((x, i) => { if (!has(`voice/line/s_${s.key}_${k}${i}.mp3`)) no.push(`${s.name} ${k}${i} 没配音`); if (x.length > 16) no.push(`「${x}」太长`); });
    const f = K.frameSrc(K.rqOf(OW[s.key]), s.theme); for (const x of [`${f}.webp`, `${f}_s.webp`, `stage_${K.thSrc(s.theme)}.webp`]) if (!has(`cards/${x}`)) no.push(`${s.name} 没有 ${x}`);
  }
  ok(!no.length && list.length === 36, `36 件：台词、配音、卡面、舞台都齐 ${no.join('；')}`);
  // 每件穿一遍：说的是自己的话，卡片换名字换风景
  const w = [];
  for (const s of list) {
    const o = OW[s.key]; if (!S.derive().skinsOwned.has(s.key)) S.addEvent({ type: 'skin', key: s.key, label: '自测', sun: 0 }); S.equipSkin(o, s.key);
    for (const k of ['in', 'ult', 'sk', 'win', 'tap']) if (!L.plantLine(o, k)?.url.includes(`/s_${s.key}_`)) w.push(`${s.name} ${k}`);
    const h = K.cardTile(o, S.derive(), {}); if (!h.includes(`${K.thSrc(s.theme)}_`) || !h.includes(K.cardName(s.name)) || !K.qCard(o).includes(`${K.thSrc(s.theme)}_`)) w.push(`${s.name} 小卡`);
    if (K.cardTile(o, S.derive(), { plain: true }).match(/\/th2?_/)) w.push(`${s.name} 实验室里也变了`);
    S.equipSkin(o, null); if (L.plantLine(o, 'in')?.url.includes('/s_') || K.cardTile(o, S.derive(), {}).match(/\/th2?_/)) w.push(`${s.name} 脱了没变回来`);
  }
  ok(!w.length, `每件穿一遍、脱一遍 ${w.join('；')}`); await sleep(500); await pops();
  // 在皮肤页真的点
  if (!S.derive().unlockedPlants.has('nut')) { S.addEvent({ type: 'lab_try', a: 'nut', b: 'nut', found: 'nut', hidden: true, grow: true, cost: {}, label: '自测' }); S.activateCard('nut'); await sleep(400); await pops(); }
  const nut = D.PLANTS.nut.name; const name = () => m.$('.cp-name')?.textContent; const tap = async (q, t = 350) => { const e = m.$(q); if (!e) throw Error(`找不到 ${q}`); await m.tap(e); await sleep(t); };
  await app.openCard('nut', { tab: 'skin' }); await sleep(500); ok(name() === nut, `没穿：名字是「${name()}」`);
  await tap('[data-try="trex"]'); ok(T.trex.in.includes(m.$('.pd-say')?.textContent) && !!m.$('.pd-stage.th'), `试穿：换成恐龙的舞台，说「${m.$('.pd-say')?.textContent}」`);
  await tap('[data-wear="trex"]', 500); ok(!!m.$('.sk-turn .gv') && m.$('.sk-turn .gv-name').textContent.includes('霸王龙') && name() === `霸王龙${nut}`, '穿上：新卡翻出来，名字换成霸王龙'); await sleep(2100); ok(!m.$('.sk-turn'), '翻完自己收走');
  await tap('.cp-tabs [data-cptab="info"]'); await tap('.pd-pl'); ok(Object.values(T.trex).flat().includes(m.$('.pd-say')?.textContent), `介绍页点它：「${m.$('.pd-say')?.textContent}」`);
  await tap('.cp-tabs [data-cptab="skin"]'); await tap('[data-a="skin-off"]'); ok(name() === nut && !m.$('.pd-stage.th') && !m.$('.sk-turn'), '脱下：都变回来');
  // 觉醒了、选露觉醒的样子：说原来的话
  S.equipSkin('nut', 'trex'); const D0 = S.derive(); if (D0.awakened) { S.addEvent({ type: 'awaken', key: 'nut', label: '自测', sun: 0 }); if (S.derive().awakened.has('nut')) { S.setAwLook('nut', 'awake'); ok(!K.lookOf('nut').th && !L.plantLine('nut', 'in').url.includes('/s_'), '露觉醒的样子：卡和台词都是原来的'); } }
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
