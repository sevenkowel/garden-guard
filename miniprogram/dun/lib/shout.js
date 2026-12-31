// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 剑客打架时喊话（12-29 用户要的，照《地下城与勇士》：放技能喊招名，三段斩一刀一句，蓄力先憋一口气、松手才喊）
//   词都在 LINES，声音是 node scripts/gen-shout-dun.mjs 用豆包生成的 → public/audio/dun2/v_<键><第几句>.mp3，名单和每句多长写在 shout-voice.js
//   改了词要重录；同名的手机上不会重下，要改文件名（VER 加一）。每句越短越好，喊完那一下刀正好砍到
import { SHOUTS } from './shout-voice.js'; import { clip, preClip } from '../../web/sound.js';
export const VER = '';
export const LINES = {
  s1: ['上挑斩！', '起来吧！'],
  s2a: ['一！'], s2b: ['二！'], s2c: ['三段斩！'], s2d: ['破！'],
  s6: ['邪光斩！'], s6x: ['邪光斩，出！'],
  s5: ['冻住吧！', '冰刃！'], s5x: ['冰刃波动斩！'],
  s8: ['拔刀！', '一刀！'], s8x: ['拔刀斩！'],
  s4: ['崩山！'], s4x: ['崩山裂地！'], // 从跳起来喊到砸进地里
  s9: ['来吧！', '看着呢！'], guarded: ['还给你！', '太慢了！'],
  nu: ['怒气爆发！'], s3: ['幻影剑舞！'], s3end: ['最后一剑！', '结束了！'],
  s0: ['银光落刃！', '从天而降！'], s7: ['双刀，出鞘！', '认真起来了！'],
  ult: ['看好了！'], ultcut: ['时空斩！'],
  chg: ['喝啊！', '哈啊！'], // 蓄力时憋气
  atk: ['哈！', '喝！', '嘿！'], // 普攻最后那下重的
  hurt: ['呃！', '唔！'], ko: ['还没完呢！'], back: ['再来！'],
  boss: ['大家伙来了！', '来得正好！'], brk: ['就是现在！'], won: ['收工！', '赢了！'],
  // 格斗家（12-29）：先只喊几招的招名，是另一个嗓子
  f_cradle: ['地狱摇篮！'], f_s7: ['烈焰焚步！'], f_ult: ['极武霸皇踢！'], f_flash: ['闪电连环踢！'],
  f_s6: ['虎啸！'], f_s6x: ['猛虎下山！'], // 点一下喊短的，蓄满了松手喊长的
};
// 谁盖得过谁：数字大的能插进来，一样大的等前一句快说完
const RANK = { ult: 5, ultcut: 6, ko: 6, back: 5, won: 5, boss: 4, brk: 4, guarded: 4, atk: 1, hurt: 2, chg: 2, f_ult: 5 };
const FULL = { s8: 's8x', s6: 's6x', s4: 's4x', s5: 's5x' };
// pre：这个职业的键前面加什么（格斗家 f_），会变的话给一个函数
export function makeShout({ pre: pre0 = '', rnd = Math.random, now = () => Date.now(), play = (f, vol) => clip([f], { vol, jitter: 0.015 }) } = {}) {
  const pre = () => (typeof pre0 === 'function' ? pre0() : pre0); let until = -1e9; let rank = 0; let wait = null; const nth = {}; const lastAt = {}; const log = [];
  const say = (k, { gap = 0, chance = 1, vol = 1 } = {}) => {
    const l = LINES[k]; const t = now(); const r = RANK[k] ?? 3; if (!l || t - (lastAt[k] ?? -1e9) < gap) return false;
    if (t < until - 90 && r <= rank) return false; if (chance < 1 && rnd() > chance) return false;
    nth[k] = nth[k] == null ? Math.floor(rnd() * l.length) : (nth[k] + 1) % l.length; const id = `${k}${nth[k] + 1}`; const ms = SHOUTS[id]; if (!ms) return false;
    lastAt[k] = t; until = t + ms; rank = r; log.push(id); if (log.length > 60) log.shift(); play(`dun2/v_${id}${VER}.mp3`, vol); return true;
  };
  return {
    log, say,
    // 出招：能蓄力的先等一下，看是点一下还是按住
    skill(e) { if (e.s === 's2') { say(['s2a', 's2b', 's2c', 's2d'][Math.min(3, (e.n || 1) - 1)]); return; } if (FULL[e.s]) { wait = { s: e.s, at: now() + 150 }; return; } say(pre() + e.s); },
    chg() { wait = null; if (!pre()) say('chg', { vol: 0.7 }); },
    // 松手了：没蓄起来的算点一下（人还在这一招里），被闪避、后跳打断的不喊
    chgOff(act) { wait = act && !act[2] && FULL[act] ? { s: act, at: 0 } : null; }, chgGo(e) { wait = null; until = -1e9; say(pre() + (e.q > 0.6 ? FULL[e.s] : e.s)); },
    step(act) { if (wait && now() >= wait.at) { const s = wait.s; wait = null; if (act === s) say(pre() + s); } },
  };
}
export const preShout = (cls = 'sword') => preClip(Object.keys(SHOUTS).filter((k) => (k[1] === '_' ? cls === 'fist' : cls === 'sword')).map((k) => `dun2/v_${k}${VER}.mp3`));
