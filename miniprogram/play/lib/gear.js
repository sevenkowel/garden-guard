// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 几个小游戏共用的装备规则（12-26）：花园飞行队、花盆守卫队、花园突击队、花园摩托、极速赛车、登山越野车。名单在各自的 xx-fit.js，界面在 hangar.js
//   零件：各游戏用各的，局里捡（mg:end 带 parts），用来升级；图纸：大家共用，做一组题（或课堂过关一组）得一张，先给哪个游戏用孩子自己挑；带 need 的过了那一关就送
//   全从记录里推（rdup）：mg:<代号>-get:<id> 解锁、mg:<代号>-up:<id> 升级（cost 花了几个零件）、mg:<代号>-fit 现在用哪一套
//   公平赛（用户 12-26 点头）：抢占领时大家用同一套（std），用自己的装备过关不算占领，见 rules.js 的 board
import * as S from '../../web/store.js';
import { isPass, playState } from './rules.js';
import { PLANE } from './plane-fit.js';
import { TANK } from './tank-fit.js';
import { RUN } from './run-fit.js';
import { MOTO } from './moto-fit.js';
import { RACE } from './race-fit.js';
import { HILL } from './hill-fit.js';

export const GEAR = { plane: PLANE, tank: TANK, run: RUN, moto: MOTO, race: RACE, hill: HILL };
for (const d of Object.values(GEAR)) d.all = Object.fromEntries(d.kinds.flatMap((x) => x.list).map((o) => [o.id, o]));
const BY = Object.fromEntries(Object.entries(GEAR).map(([g, d]) => [d.code, g]));
export const kindOf = (g, id) => GEAR[g].kinds.find((x) => x.k === id[0]);
export const upCost = (g, id, lv) => kindOf(g, id).up?.(lv) || 0;

export function gearState(game, kid = S.currentKid()) {
  const D = GEAR[game]; const d = S.derive(kid); const p = playState(kid); const own = new Set(Object.values(D.start).filter(Boolean)); const lv = {}; let parts = 0; let plans = 1; let since = false; let fit = { ...D.start }; const had = new Set();
  for (const e of [...d.events].sort((a, b) => a.ts - b.ts)) {
    if (isPass(e)) { if (since) plans++; continue; } if (e.type !== 'rdup') continue; const [t, act, id] = String(e.key).split(':'); if (t !== 'mg') continue;
    if (act === 'pass') { if (since) plans++; continue; } if (act === 'end') { if (GEAR[id]) since = true; if (id === game) parts += e.parts || 0; continue; }
    const [c, what] = act.split('-'); const g = BY[c]; if (!g || !what) continue; const o = GEAR[g].all[id];
    if (what === 'get' && o) { if (had.has(`${c}${id}`)) continue; had.add(`${c}${id}`); plans -= o.cost || 0; if (g === game) own.add(id); } else if (g !== game) continue; else if (what === 'up' && o) { lv[id] = (lv[id] || 1) + 1; parts -= e.cost || 0; } else if (what === 'fit') fit = { ...fit, ...e.fit };
  }
  const best = p.best[game] || 0; for (const x of D.kinds) for (const o of x.list) if (o.need != null && (p.free || best >= o.need)) own.add(o.id); if (p.free) { parts += 500; plans += 40; } // 试玩模式多给一些，好试
  for (const k of Object.keys(D.start)) if (fit[k] && !own.has(fit[k])) fit[k] = D.start[k];
  return { game, best, free: p.free, own, lv: (id) => lv[id] || 1, parts: Math.max(0, parts), plans: Math.max(0, plans), fit };
}
// 公平赛那一套：只看第几关，谁来都一样
export function stdGear(game, lv) { const s = GEAR[game].std(lv); return { game, fair: true, fit: { ...s.fit }, own: new Set([...Object.values(s.fit).filter(Boolean), ...s.own]), lv: (id) => s.L[id] || 1 }; }
// 这一局穿哪一套：公平赛用统一的，平时用自己的（house.js 传进来）
export const outfit = (game, lv, opt) => (opt?.fair ? stdGear(game, lv) : opt?.fit || NONE(game));
// 什么都没有的那一套（没传装备时）
export const NONE = (game) => ({ game, fit: { ...GEAR[game].start }, own: new Set(Object.values(GEAR[game].start).filter(Boolean)), lv: () => 1 });
const add = (game, key, o, label) => S.addEvent({ type: 'rdup', key: `mg:${GEAR[game].code}-${key}`, ...o, label: `${GEAR[game].name}：${label}`, sun: 0 });
export const wear = (game, o) => add(game, 'fit', { fit: o }, `换上${Object.values(o).map((id) => GEAR[game].all[id]?.n || '不带').join('、')}`);
export function unlock(game, id) { const f = gearState(game); const o = GEAR[game].all[id]; if (f.own.has(id) || !o?.cost || f.plans < o.cost) return false; add(game, `get:${id}`, {}, `有了${o.n}`); return true; }
export function upgrade(game, id) { const f = gearState(game); const l = f.lv(id); const c = upCost(game, id, l); if (!f.own.has(id) || !c || l >= kindOf(game, id).max || f.parts < c) return false; add(game, `up:${id}`, { cost: c }, `${GEAR[game].all[id].n}升到 ${l + 1} 级`); return true; }
// 第一次过这一关，送不送东西：送就直接换上（公平赛里也送，只是这一局不换）
export function giftAt(game, lv, best, F) { if (lv <= best || !F) return null; const o = Object.values(GEAR[game].all).find((x) => x.need === lv); if (!o) return null; const k = o.id[0]; if (!F.fair) { F.own.add(o.id); F.fit[k] = o.id; } wear(game, { [k]: o.id }); return o; }
