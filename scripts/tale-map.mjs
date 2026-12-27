// 看木剑传说的地图铺成什么样：node scripts/tale-map.mjs [地图]
import { mapOf } from '../public/js/tale/maps.js'; import { MAPS } from '../public/js/tale/story.js';
const ids = process.argv[2] ? [process.argv[2]] : Object.keys(MAPS); const show = !!process.argv[2];
for (const id of ids) { const m = mapOf(id); let open = 0; const L = m.g.map((r, y) => r.map((c, x) => { if ('.='.includes(c)) open++; const o = m.obj.find((q) => x >= q.x && x < q.x + q.bw && y >= q.y && y < q.y + q.bh); return o ? { npc: 'N', house: 'H', chest: 'C', prop: 'X', foe: 'f', exit: 'E', gate: 'G' }[o.t] : m.spots.some((s) => s.x === x && s.y === y) ? '?' : m.deco.get(y * m.w + x)?.block ? 'o' : c === '#' ? '▒' : c; }).join('')); console.log(id, m.d.name, `${m.w}×${m.h}`, '能走', open, '格'); if (show) console.log(L.join('\n')); }
