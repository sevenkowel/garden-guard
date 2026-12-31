// 素材盘点用：从游戏代码里读名字 → out/audit/names.json（图 → 中文名）
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('../../', import.meta.url)); const st = {}; globalThis.window = globalThis; globalThis.location = { search: '?nosync', href: 'http://x/', hostname: 'x', pathname: '/' };
globalThis.localStorage = { getItem: (k) => st[k] ?? null, setItem: (k, v) => { st[k] = v; }, removeItem: (k) => { delete st[k]; } }; globalThis.addEventListener ||= () => {}; globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
globalThis.document = new Proxy({}, { get: (_, k) => (k === 'documentElement' || k === 'body' ? { style: { setProperty() {} }, classList: { add() {}, toggle() {}, remove() {} }, dataset: {} } : k === 'createElement' ? () => ({ style: {}, getContext: () => null, classList: { add() {} } }) : k === 'visibilityState' ? 'visible' : typeof k === 'string' && k.startsWith('querySelector') ? () => null : () => {}) });
const imp = async (f) => { try { return await import(`${R}public/js/${f}`); } catch (e) { console.log(`✗ ${f}：${e.message.slice(0, 120)}`); return {}; } };
const D = await imp('data.js'); const M = await imp('monsters.js'); const L = await imp('learn/ult-info.js'); const W = await imp('cls/wardrobe.js'); const RU = await imp('play/rules.js'); const A = await imp('art.js');
const N = {}; const set = (p, n) => { if (n) N[p] ||= n; };
for (const [k, v] of Object.entries(D.PLANTS || {})) { set(`plants/${k}`, v.name); set(`awaken/${k}`, `${v.name}·觉醒`); set(`awaken/ult_${k}`, `${v.name}·大招 ${L.ULTS?.[k]?.[0] || ''}`); }
for (const [k, z] of Object.entries(D.ZTYPES || {})) for (const p of [`battle/zombie_${k}`, `zombies/zombie_${k}`, `zombies/boss_${k}`, `zombies/mon_${k}`]) set(p, z.name);
for (const v of Object.values(M.MOBS || {})) set(`dungeon/mob_${v.key}`, v.name);
for (const v of Object.values(M.MOB_BOSSES || {})) set(String(v.img).replace(/^\/sprites\//, '').replace(/\.webp.*/, ''), v.name);
for (const l of D.LEVELS || []) if (l.boss?.look) set(`zombies/boss_${l.boss.look}`, l.boss.name); for (const l of Object.values(D.BOSS_VARIANTS || {})) for (const v of l) set(`zombies/boss_${v.look}`, v.name);
for (const z of D.ZOMBIES || []) set(`zombies/habit_${z.key}`, z.zombie); for (const b of D.BADGES || []) set(`medal/${b.key}`, b.name);
for (const s of [...(D.SKINS || []), ...((W.CLOSET || W.default || []).values?.() || [])]) { const o = A.SKIN_OWNER?.[s.key] || s.plant; if (o) set(`skins/${s.key}_${o}`, s.name); }
for (const [k, v] of Object.entries(W)) if (v instanceof Map || Array.isArray(v)) for (const s of v.values()) if (s?.key && s?.name) set(`skins/${s.key}_${s.plant || A.SKIN_OWNER?.[s.key] || ''}`, s.name);
for (const l of Object.values(D.ADV_PLAN || {})) set(`zombies/boss_${l.boss}`, l.bossName);
for (const g of RU.GAMES || []) set(`play/${g.key}`, g.name); for (const a of Object.values(D.ADV2 || {})) set(`adventure/${a.name}`, a.name);
const extra = { GAMES: (RU.GAMES || []).map((g) => [g.key, g.name]), WKEYS: Object.keys(W), UI_IMG: A.UI_IMG || {}, ICON: [...(A.ICON_IMG || [])], owner: A.SKIN_OWNER || {} };
fs.writeFileSync(`${R}scripts/mini-test/out/audit/names.json`, JSON.stringify({ N, extra })); console.log(Object.keys(N).length, '个名字', extra.WKEYS.join(' ')); process.exit(0);
