// 一株植物配齐了没有：node .agents/skills/add-plant/check.mjs <代号…>（约 3 秒，先跑 ./scripts/sync-core.sh）
// 别的自测漏得过去的几样在这里查：两株原料和别人撞了、没写打法、没台词、出招图和觉醒图没到。「·」是提醒，不算错
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { boot, testState } from '../../../scripts/mini-test/bg-lib.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const m = await boot({ storage: testState() });
const D = m.load('web/data.js'); const A = m.load('web/art.js'); const B = m.load('web/battle.js');
const { PLANT_LINES } = m.load('learn/lib/lines.js'); const { ULTS } = m.load('learn/lib/ult-info.js'); const { VOICE_OLD } = m.load('learn/lib/voice-old.js');
const has = (f) => fs.existsSync(`${ROOT}public/sprites/${f}.webp`);
const recipes = [...D.FUSIONS.filter((f) => f.pair).map((f) => [f.result, f.pair]), ...D.HIDDEN_PLANTS.map((h) => [h.key, h.duo || h.need])];
let bad = 0;
for (const k of process.argv.slice(2)) {
  const no = []; const say = []; const p = D.PLANTS[k];
  if (!p) { console.log(`✗ ${k}：data.js 里没有`); bad++; continue; }
  const h = D.HIDDEN_PLANTS.find((x) => x.key === k); const L = PLANT_LINES[k]; const top = ['传说', '限定'].includes(p.rarity);
  if (Object.entries(D.PLANTS).some(([q, x]) => q !== k && x.name === p.name)) no.push('名字和别的植物一样');
  const mine = recipes.find(([r]) => r === k)?.[1];
  if (mine) {
    for (const q of mine) if (!D.PLANTS[q]) no.push(`原料 ${q} 不存在`);
    const hit = recipes.filter(([r, l]) => r !== k && [...l].sort().join() === [...mine].sort().join()); if (hit.length) no.push(`原料和 ${hit.map((x) => x[0])} 撞了，这株永远开不出来`);
  }
  if (h && !h.duo && h.clue.length !== h.need.length) no.push('线索的个数要和原料一样多');
  for (const f of [`plants/${k}`, `plants/${k}_b`]) if (!has(f)) no.push(`缺图 ${f}.webp`);
  if (!A.PLANT_IMG.has(k)) no.push('art.js 的 PLANT_IMG 没登记，会一直用矢量图');
  if (!L) no.push('lines.js 没有台词'); else {
    if (L.in?.length !== 3) no.push('出场台词要 3 句');
    if ((top || p.rarity === '史诗') && !L.ult?.length) no.push('缺大招台词（ult 2 句）');
    if (top && !L.win?.length) no.push('缺胜利台词（win 2 句）');
    for (const t of Object.values(L).flat()) if ([...t].length > 16) no.push(`台词超过 16 个字：${t}`);
    const mute = Object.entries(L).flatMap(([kind, l]) => l.map((_, i) => `${k}_${kind}${i}`)).filter((n) => VOICE_OLD.has(n)); if (mute.length) say.push(`${mute.length} 句还没录音，先只冒气泡`);
  }
  if (top) { for (const f of [`awaken/${k}_a`, `awaken/${k}_b`, `awaken/ult_${k}`]) if (!has(f)) no.push(`能觉醒，缺图 ${f}.webp`); if (!ULTS[k]) no.push('能觉醒，ult-info.js 的 ULTS 没写大招'); }
  if (!B.peaStyle(k) && !p.gp && !['flower', 'mushroom'].includes(h?.body)) say.push('battle.js 的 PS_OF 里没有它：要是也没在 arena-moves.js 单独写，就和同身体的普通植物打得一样');
  const w = B.roleText(k); if (w) say.push(`卡片上的说明：${w.name || ''}　${w.desc || w.tip || ''}`);
  console.log(`${no.length ? '✗' : '✓'} ${p.name}（${k}）${no.length ? `\n  ✗ ${no.join('\n  ✗ ')}` : '：该有的都有'}${say.length ? `\n  · ${say.join('\n  · ')}` : ''}`); if (no.length) bad++;
}
process.exit(bad || process.argv.length < 3 ? 1 : 0);
