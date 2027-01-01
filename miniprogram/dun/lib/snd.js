// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { confirm } from '../../dom/globals.js';
// 新地下城的声音和震动（12-27）：自己现算的原创声音（python3 scripts/dun-sfx.py → public/audio/dun2/*.mp3），没下好就用 sound.js 现成的顶一下
import { sfx, clip, preClip, buzz } from '../../web/sound.js';
// 震动三档：小程序按时长分（<25 轻、<50 中、再长是重），中间还要乘设置里的档位（默认 0.65），所以重的要写到 80 才真的重
const L1 = 14; const L2 = 42; const L3 = 80;
// 名字: [几个轮着放, 多响, 震不震, 最少隔多少毫秒, 没下好时用哪个]
const S = { swing: [3, 0.42, 0, 60, 'swing'], swing2: [2, 0.55, 0, 90, 'swing'], hit: [3, 0.72, L1, 40, 'hit'], heavy: [2, 0.95, L2, 55, 'crit'], crit: [2, 1, L3, 60, 'crit'], cut: [2, 0.6, 0, 50, 'swing'], cutt: [3, 0.85, L1, 30, 'swing'], clang: [1, 0.6, L2, 90, 'clang'], dash: [1, 0.55, L1, 90, 'swing'], jump: [1, 0.45, L1, 90, 'pop'], thud: [1, 0.6, L1, 90, 'hit'], quake: [1, 0.85, L2, 120, 'boom'], slam: [1, 1, L3, 200, 'slam'],
  yip: [2, 0.5, 0, 160, ''], /* 小狐狸叫 */ step: [3, 0.26, 0, 90, ''], stone: [3, 0.22, 0, 90, ''], landme: [1, 0.55, L1, 90, 'hit'], skid: [1, 0.4, 0, 160, ''], sprint: [1, 0.35, 0, 300, ''], leap: [1, 0.7, L1, 100, 'swing'], crash: [1, 1, L3, 200, 'boom'], pillar: [2, 0.7, L2, 50, 'boom'], sheath: [1, 1, L1, 400, 'confirm'],
  toll: [1, 0.95, L1, 90, 'clang'],
  ice: [1, 0.9, L2, 200, 'ice'], icicle: [1, 0.6, L1, 40, 'ice'], freeze: [1, 0.6, 0, 120, 'ice'], icebreak: [1, 0.9, L2, 60, 'ice'], evil: [1, 0.95, L2, 200, 'crit'], rage: [1, 1, L3, 400, 'boom'],
  beam: [1, 0.8, L2, 90, 'boom'], s1: [1, 0.8, L1, 100, 'swing'], s2: [1, 0.8, L1, 100, 'swing'], s3: [1, 0.7, L1, 100, 'swing'], s5: [1, 0.7, 0, 100, 'swing'], s6: [1, 0.7, 0, 100, 'swing'], s7: [1, 0.7, 0, 100, 'swing'], charge: [1, 0.7, 0, 300, 'levelup'], cutin: [1, 0.9, L2, 300, 'confirm'], ult: [1, 1, L2, 300, 'crit'], ultboom: [1, 1, L3, 300, 'boom'], warn: [1, 0.4, 0, 160, 'tap'], magic: [1, 0.5, 0, 120, 'shoot'], root: [1, 0.6, L1, 110, 'hit'], break: [1, 0.95, L3, 200, 'clang'], perfect: [1, 0.7, L2, 200, 'levelup'], smash: [1, 0.6, L1, 90, 'hit'], drop: [1, 0.6, 0, 200, 'coin'], epic: [1, 0.8, L2, 300, 'levelup'], ready: [1, 0.6, L1, 400, 'confirm'], roar: [1, 1, L3, 600, 'roar'], me: [2, 0.75, L2, 120, 'hit'], down: [2, 0.55, 0, 90, 'zombieDown'], bossdown: [1, 1, L3, 600, 'boom'] };
// 枪手、术士、格斗家才有的（只有选了那个职业才下）
const C = { sword: { gsw: [2, 0.85, L1, 90, 'swing'], gsmash: [1, 1, L3, 120, 'boom'] } /* 巨剑：又低又沉 */, gun: { gun: [3, 0.62, L1, 34, 'shoot'], gunb: [2, 0.85, L2, 70, 'boom'], boomg: [1, 0.95, L3, 90, 'boom'], spin: [1, 0.6, 0, 300, ''], laser: [1, 0.85, L2, 200, 'shoot'] }, mage: { mag: [3, 0.6, L1, 60, 'shoot'], magb: [1, 0.8, L2, 90, 'shoot'], wind: [1, 0.75, 0, 300, 'swing'], holy: [1, 0.8, L2, 80, 'levelup'], boomg: [1, 0.95, L3, 90, 'boom'] },
  /* 格斗家：拳头是闷的「砰」，腿是带风的「啪」，重的一下再加一层低的 */ fist: { pun: [3, 0.85, L1, 30, 'hit'], punb: [2, 1, L3, 60, 'crit'], kik: [2, 0.85, L2, 40, 'hit'], kikb: [1, 1, L3, 70, 'crit'], gndb: [1, 1, L3, 90, 'boom'], tiger: [1, 1, L3, 120, 'roar'], palm: [1, 0.9, L2, 100, 'boom'], grab: [1, 0.8, L2, 100, 'hit'], whoosh: [2, 0.5, 0, 50, 'swing'] },
  /* 铁匠铺、工坊的炉子（12-30）：进了铺子才下 */ forge: { fire: [1, 0.6, 0, 120, ''], fgblow: [1, 0.7, 0, 120, ''], fgout: [1, 0.55, 0, 120, 'swing'], fgset: [1, 0.7, L1, 120, 'hit'], fgfizz: [1, 0.75, L1, 200, ''], fgpeb: [2, 0.5, 0, 40, 'pop'] } }; for (const k in C) Object.assign(S, C[k]);
const AS = { gun2: 'gunb', mag2: 'magb', boom: 'boomg' };
const ONLY = { confirm: 'confirm', boom: 'boom', pop: 'pop', combo: 'coin', heal: 'heal', clear: 'win', go: 'confirm', gear: 'coin', alarm: 'alarm', win: 'win', lose: 'lose' }; const last = {};
const files = (k) => (S[k][0] > 1 ? Array.from({ length: S[k][0] }, (_, i) => `dun2/${k}${k === 'swing2' ? '_' : ''}${i + 1}.mp3`) : [`dun2/${k}.mp3`]);
export const preSnd = (cls = 'sword') => preClip(Object.keys(S).filter((k) => C[cls]?.[k] || !Object.values(C).some((l) => l[k])).flatMap(files));
export const preForge = () => preClip([...Object.keys(C.forge), 'clang', 'heavy', 'epic', 'ultboom', 'dash', 'thud', 'drop', 'smash'].flatMap(files));
// 连着的震动：大的那下以后再跟几下余震（每下分开发，小程序才认）
export const quakeHand = (l) => { let at = 0; for (const [ms, gap] of l) { setTimeout(() => { try { buzz(ms); } catch { /* 不会震也能玩 */ } }, at); at += gap; } };
// q.rate 变调（连着砍，一刀比一刀高），q.vol 再乘一下大小
export const snd = (k0, q = {}) => { const k = (q.cls && AS[k0]) || k0; const now = Date.now(); if (now - (last[k] ?? -1e9) < (S[k]?.[3] ?? 80)) return; last[k] = now; try { if (S[k]) { if (!clip(files(k), { vol: S[k][1] * (q.vol ?? 1), shake: S[k][2], jitter: q.rate ? 0.02 : 0.06, rate: q.rate || 1 })) sfx[S[k][4]]?.(); } else sfx[ONLY[k]]?.(); } catch { /* 没声音也要能玩 */ } };
