// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 觉醒（12-29，方案 TAI-58 第二步）：55 级找会长磐石接任务，三步做完大招才学会。只算数，Node 里能跑；影子怎么打在 shadow.js，页面和动画在 aw-page.js
//   觉醒前战斗里没有气槽、没有大招按钮，气也不涨（core.js 看 stat.aw）；三个职业各算各的（事件本来就分开存）
//   状态 m.awk = { on 到 55 级了, got 觉醒了, took 接了任务, king 打赢过王者「王的大厅」, proof 几个觉醒之证, ready 三样齐了能进试炼, step 现在第几步 }
import { SKILLS } from './data.js';
const { min } = Math;
export const AW_LV = 55; export const AW_REG = 'z'; export const AW_DUN = 'z3'; export const AW_DIFF = 2; export const PROOF_N = 3; export const PROOF_P = 40; // 精英、大王掉「觉醒之证」是百分之几
// 称号、觉醒时说的一句话
export const AWK = {
  sword: { title: '剑圣', line: '剑停下的地方，雾就散了', c: ['#cfe6ff', '#5b9cf0', '#1c3a86'] }, fist: { title: '武极', line: '这一拳，是我自己的', c: ['#ffe0b0', '#f0953c', '#7a2e12'] },
  gun: { title: '枪神', line: '看准了，一发就够', c: ['#ffd9cf', '#ea6a55', '#6e1a1c'] }, mage: { title: '大法师', line: '光，听我的', c: ['#e8dcff', '#9a6ff0', '#3a1f7a'] },
};
// 第 i 次机会掉不掉：只看这一局的种子，画面里掉的和重放记录算出来的一定一样
const roll = (seed, i) => { let h = 2166136261; for (const c of `${seed}|觉醒|${i}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) % 100 < PROOF_P; };
// 保底：这一趟打赢了、精英又一个都没掉，大王一定掉。所以最多打赢 3 趟就齐
export const proofElite = (seed, i) => roll(seed, i); export const proofsOf = (seed, elites, win) => { let n = 0; for (let i = 1; i <= elites; i++) if (roll(seed, i)) n++; return win && (!n || roll(seed, 'boss')) ? n + 1 : n; };
export const awOf = (m) => { const on = m.lv >= AW_LV; const king = (m.clear[AW_DUN] ?? -1) >= AW_DIFF; const proof = min(PROOF_N, m.proof); const got = !!m.aw; const ready = on && !got && !!m.awq && king && proof >= PROOF_N; return { on, got, took: !!m.awq, king, proof, need: PROOF_N, ready, step: !m.awq ? 0 : !king ? 1 : proof < PROOF_N ? 2 : 3 }; };
// 装备上跟大招有关的三样，觉醒前先折成「技能伤害」（折多少照 meta.js 里它们各顶多少伤害），觉醒以后自动变回来。不然孩子会觉得这件没用
const EARLY = { ult: 2, ultGain: 0.45, ultTime: 0.3 }; const r1 = (v) => Math.round(v * 10) / 10;
export const earlyFx = (k, v = 1) => (EARLY[k] ? r1(EARLY[k] * v) : 0); export const earlyText = (k, v = 1) => (EARLY[k] ? `${SKILLS.ult.n}觉醒后才有，先当技能伤害 +${earlyFx(k, v)}%` : '');
