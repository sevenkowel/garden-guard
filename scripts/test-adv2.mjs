// 冒险困难 / 噩梦的关卡（12-24）：每一关动作搭配对不对、次数合不合适、图和台词语音齐不齐。node scripts/test-adv2.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../public/', import.meta.url)); const D = await import(`${root}js/data.js`); const { LEVELS, ZTYPES, MOVES, ADV2, ADV_READY, ADV_WIDE, BASE_Z, WORLDS, modeLevel, advTarget, advChallenge, advArt, ADV_MODES } = D;
const src = fs.readFileSync(`${root}js/adventure.js`, 'utf8'); const cut = (a, b) => { const i = src.indexOf(a); const j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`adventure.js 里找不到「${i < 0 ? a : b}」`); return src.slice(i, j).replace(/export /g, ''); };
const { levelScale, bossSkillsOf } = new Function('d', `const { ${'ZTYPES,WORLDS,LEVELS,ADV_MODES,MOVES,advTarget,modeLevel'} } = d; ${cut('const SQUAT_WEAK', '// 现在选的难度')} ${cut('export function bossSkillsOf', '// 画布上的动作图标')} return { levelScale, bossSkillsOf };`)(D);
let bad = 0; const no = (t) => { bad++; console.log(`✗ ${t}`); }; const has = (p) => fs.existsSync(`${root}${p.replace(/^\//, '')}`);
const lines = await import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(`${root}js/learn/lines.js`, 'utf8').replace(/^import .*$/mg, ''))}`);
// 长得像、分不清的动作不能放在一关
const CLASH = [['knee', 'cross'], ['squat', 'rise'], ['arms', 'rise']]; let n = 0;
if (LEVELS.some((l) => modeLevel(l, 'normal') !== l)) no('普通难度的关卡被改了');
if (BASE_Z.length !== 9) no(`普通怪应该 9 种，现在 ${BASE_Z.length}`);
for (const mode of ['hard', 'nm']) for (const l0 of LEVELS) {
  const l = modeLevel(l0, mode); if (!l.mode) continue; n++; const s = levelScale(l0, mode); const id = `${ADV_MODES[mode].name} ${l.id}`; const base = advTarget(l0, mode); const sk = bossSkillsOf(l0, mode);
  if (modeLevel(l, mode) !== l) no(`${id} 换两次变了`);
  for (const [a, b] of CLASH) if (l.moves.includes(a) && l.moves.includes(b)) no(`${id} ${MOVES[a].name}和${MOVES[b].name}放在一起，会数错`);
  if (new Set(l.moves).size !== l.moves.length || l.moves.length > 3) no(`${id} 动作重复或太多`);
  for (const [t, k, mv] of l.waves) { if (!(k > 0) || !l.moves.includes(mv) || (ZTYPES[t].weak && ZTYPES[t].weak[0] !== mv)) no(`${id} ${t} 走错路`); }
  if (s.target > base * 1.15 || s.target < base * 0.55) no(`${id} 要做 ${s.target} 个，原来是 ${base}`);
  if (!(s.gap > 0 && s.walk > 0 && s.bossWalk > 0 && s.sec > 0)) no(`${id} 节奏算错了`);
  if (!!l.boss !== !!l0.boss) no(`${id} Boss 丢了`);
  if (l.boss) { if (l.boss.phases.some((p) => !l.moves.includes(p))) no(`${id} Boss 怕的动作这关没有`); for (const k of sk) { if (k.kind === 'shield' && !l.moves.includes(k.move)) no(`${id} 护盾要做的动作这关没有`); if (k.kind === 'summon' && !l.waves.some(([t]) => t === k.type)) no(`${id} 叫来的帮手没有路走`); } }
  const c = advChallenge(l0, mode, s); if (c.kind === 'time' && c.sec < s.sec) no(`${id} 限时 ${c.sec} 秒，正常打也要 ${Math.round(s.sec)} 秒`); if (c.kind === 'balance' && c.n > s.least) no(`${id} 每种要 ${c.n} 下，最少那种只有 ${s.least} 下可打`);
}
for (const [k, a] of Object.entries(ADV2)) {
  const zs = a.z.split(' '); if (zs.length !== 3 || zs.some((z) => !ZTYPES[z]?.mode)) no(`${k} 的怪没登记`);
  for (const z of zs) { if (!lines.MOB_LINES[`adv_${z}`]) no(`${z} 没有台词`); for (const kd of ['in', 'sk']) for (const i of [0, 1]) if (!has(`sprites/voice/line/m_adv_${z}_${kd}${i}.mp3`)) no(`${z} 少一句语音 ${kd}${i}`); }
  if (!lines.BOSS_LINES[a.boss]) no(`${a.boss} 没有台词`); for (const kd of ['in', 'half']) for (const i of [0, 1]) if (!has(`sprites/voice/line/b_${a.boss}_${kd}${i}.mp3`)) no(`${a.boss} 少一句语音 ${kd}${i}`);
  if (!ADV_READY.has(k)) continue;
  for (const f of [advArt(k, 'tall'), advArt(k, 'head'), advArt(k, 'wide'), `sprites/zombies/boss_${a.boss}_a.webp`, `sprites/zombies/boss_${a.boss}_b.webp`, ...zs.flatMap((z) => ['a', 'b'].map((x) => `sprites/zombies/mon_${z}_${x}.webp`))]) if (!has(f)) no(`${k} 缺图 ${f}`);
}
for (const mv in MOVES) { for (const g of ['boy', 'girl']) if (!has(`sprites/adventure/pose2_${mv}_${g}.webp`)) no(`缺动作图 ${mv} ${g}`); if (MOVES[mv].pic && !has(`sprites/battle/fx_${MOVES[mv].pic}.webp`)) no(`${mv} 缺子弹图`); if (!has(`sprites/voice/cam/${mv}.mp3`)) no(`${mv} 缺「换动作」的语音`); }
const wait = Object.keys(ADV2).filter((k) => !ADV_READY.has(k)); console.log(bad ? `${bad} 处不对` : `✓ 冒险新关卡：${n} 关都对${wait.length ? `（还没换新的：${wait.map((k) => ADV2[k].name).join('、')}，等图）` : ''}`); process.exit(bad ? 1 : 0);
