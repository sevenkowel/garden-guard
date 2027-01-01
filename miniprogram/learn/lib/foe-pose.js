// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园怪和常用植物的一格格动作（2027-01-01）：只管「这一刻画哪一张、怎么摆」，血量、伤害、速度、出手快慢都不碰
//   图由 scripts/ship-foe.py 切：怪 <图>_own_w1…w6 走路、_i 站着、_a 出招、_hurt 挨打、_fall 往后倒、_down 躺下、_face 正面（转身用）；植物 <名字>_p0…p5 平时、开始蓄、蓄满、出手、带过去、收回，侧着画的再加 _p6 正面（转身用）
//   几张一样的比例，脚都在 85% 高，画布大小可以不同，画的时候按宽度的比例放大（和 boss-pose.js 一样）
//   走路按走了多远换格：FOES 里记着走一圈几张图宽；踩在地上的脚钉住，身子匀着往前，格和格之间不跳
import { FOES, PLANTS as PL, SKINS as SK } from './foe-art.js';
import { lowMem } from '../../web/platform.js';
// 豌豆一家 2027-01-01 重新设计（python3 scripts/ship-pea.py）：图叫 <名>_own_p0…p6，p7 是松手以后帽子立起来那一下；豆子从弹弓、手里飞出去，位置写在这里
const PEAS = { pea: [0.05, 0.63, 1], triple_pea: [0.1, 0.37, 1], ice_pea: [0.2, 0.64, 1] };
const MID = new Set(['pea']); // 有 p7 的
const PLANTS = lowMem ? {} : { ...PL, ...PEAS }; // 内存小的旧手机：怪照样一格格动，植物还用平时、出手两张，少占 25 MB
const SKINS = lowMem ? {} : SK; // 在卖的皮肤也有六格（2027-01-01）：名字前面加 @，和植物用同一套函数；图是 skins/<皮肤>_<植物>_p0…p5
// 这 8 株又重画过一遍（2027-01-01）：原来的名字已经传上服务器、手机存过，所以换成 <名字>_v2_p0…，老的不盖
const V2 = new Set('brush chef cherry clay_nut corn fire_pea heart nut'.split(' '));
export const skinPose = (sk, k, body) => (SKINS[sk]?.[3] === k ? `@${sk}` : body === 'pea' && SKINS[`re_${sk}`] ? `@re_${sk}` : null); // 日常装扮：豌豆身子的都变成弹弓小豆穿着它的样子（re_<皮肤>）
const artOf = (k) => (k ? (k[0] === '@' ? SKINS[k.slice(1)] : PLANTS[k]) : null);
const POSES = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'i', 'a', 'hurt', 'fall', 'down', 'face'];
const DIR = { clone: 'zombies/zombie_', diver: 'zombies/zombie_', duck: 'zombies/zombie_' };
const HABIT = new Set(['criticized', 'hw_missed', 'lie', 'sneak_game', 'talk_back', 'violence']);
const FLAP = { bat: 460, balloon: 1100, lie: 760, violence: 760 }; // 飞的、蹦的：一圈多少毫秒
const base = (k) => `/sprites/${DIR[k] || (HABIT.has(k) ? 'zombies/habit_' : 'battle/zombie_')}${k}_own_`;
export const foePosed = (k) => !!FOES[k];
export const foeUrls = (k) => (FOES[k] ? POSES.map((p) => `${base(k)}${p}.webp`) : []);
export const plantUrls = (k) => { if (PEAS[k]) return PLANTS[k] ? [0, 1, 2, 3, 4, 5, 6, ...(MID.has(k) ? [7] : [])].map((i) => `/sprites/plants/${k}_own_p${i}.webp`) : []; const a = artOf(k); return a ? (a[2] ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5]).map((i) => `/sprites/${k[0] === '@' ? `skins/${k.slice(1)}_${a[3]}` : `plants/${k}${V2.has(k) && !a[4] ? '_v2' : ''}`}${a[4] || ''}_p${i}.webp`) : []; };
export const ownSplash = (k) => !!PEAS[k]; // 子弹离手那格自己带亮光和碎叶，不再另外溅一圈（会从脸上飞过去）
export const mouthAt = (k) => artOf(k) || null;
const STILL = { step: 600, hop: 0, squash: 0, surge: 0, tilt: 0, lean: 0, sway: 0, limp: 0 };
export const still = (g) => (g.fly ? { ...STILL, step: g.step, hop: g.hop, tilt: g.tilt * 0.6, fly: true } : { ...STILL, step: g.step, lean: g.lean * 0.5, dust: g.dust }); // 步子画在图里了，不再另外压扁、摇摆

// 重重挨一下才换挨打的图，换过一次歇 0.9 秒：一直有子弹打着的时候不会抽搐
function hurting(z, c, b) {
  const t = c - (z.hitT ?? -1e9);
  if (t >= 0 && t < 60 && (z.hitK || 0) >= 0.5 && c - (b.hurt ?? -1e9) > 900) b.hurt = c;
  return c - (b.hurt ?? -1e9) < 210;
}
// 走路：d 走了多远（像素）、iw 平时那张图画多宽 → 第几格、这一格里走到哪（-0.5～0.5）、高矮怎么匀
function walk(k, z, c, d, iw) {
  const a = FOES[k]; const by = FLAP[k];
  if (by || !a[0]) { const u = ((c / (by || 700) + (z.wob || 0) * 0.37) % 1 + 1) % 1; return { p: `w${1 + Math.floor(u * 6)}`, sy: 1, off: 0 }; }
  const u = (((d / (a[0] * iw) + (z.wob || 0) * 0.37) % 1) + 1) % 1 * 6; const i = Math.min(5, Math.floor(u)); const q = u - i - 0.5;
  const h = a[i + 1]; const o = a[((i + (q < 0 ? 5 : 1)) % 6) + 1]; const sy = 1 + ((h + o) / 2 / h - 1) * Math.abs(q) * 2 * 0.8; // 走到两格中间时，头的高度正好是两格的一半
  return { p: `w${i + 1}`, sy, off: -q * (a[0] / 6) * iw * 0.8 };
}
// 怪这一刻的样子：c 时钟；o = { moving 走着, d 走了多远, iw 图多宽, act 扑咬 / 出招, turn 转身到几成（没在转就不写）, tiny }；返回 { u 图的地址, sy 高矮, off 脚往走路方向挪多少, walk }
export function foePose(k, z, c, o) {
  if (!FOES[k]) return null; const b = (z.fp ||= {}); const at = (p, x) => ({ u: `${base(k)}${p}.webp`, p, sy: 1, off: 0, ...x });
  if (z.dead) return at(z.fall < 0.12 ? 'hurt' : z.fall < 0.4 ? 'fall' : 'down');
  if (c < (z.frozeUntil || 0) && b.last) return b.last; // 冻住：停在刚才那个样子
  let r;
  if (o.kb) r = at('hurt');
  else if (o.turn != null && o.turn > 0.18 && o.turn < 0.82) r = at('face');
  else if (o.act) r = at('a');
  else if (hurting(z, c, b)) r = at('hurt');
  else if (o.moving || FLAP[k]) { const w = walk(k, z, c, o.d, o.iw); r = at(w.p, { sy: w.sy, off: o.moving ? w.off : 0, walk: true }); }
  else r = at('i');
  return (b.last = r);
}
// 倒下：图已经是往后倒、躺着的，不再整张转；躺下那一下砸地扁一扁
export function foeDown(dp, f) {
  dp.rot = f < 0.12 ? dp.rot * 0.5 : 0; dp.back = Math.min(dp.back, 0.2); dp.up = f >= 0.12 && f < 0.4 ? Math.sin(((f - 0.12) / 0.28) * Math.PI) * 0.07 : 0;
  if (f >= 0.4 && f < 0.56) { const b = Math.sin(((f - 0.4) / 0.16) * Math.PI); dp.sx = 1 + b * 0.09; dp.sy = 1 - b * 0.14; } else if (f < 0.82) { dp.sx = 1; dp.sy = 1; }
  return dp;
}
// 植物这一刻第几格（6 是正面那张，侧着画的才有）：turn 转身到几成（没在转是 null）、since 出手过了多久、wu 蓄力几成、busy 一直在喷 / 放大招
export function plantPose(k, turn, since, wu, busy) {
  const a = artOf(k); if (!a) return -1;
  if (turn != null && turn > 0.18 && turn < 0.82 && a[2]) return 6;
  if (busy || (since >= 0 && since < 120)) return 3;
  if (MID.has(k)) { if (since >= 0 && since < 190) return 7; if (since >= 0 && since < 300) return 4; if (since >= 0 && since < 420) return 5; }
  if (since >= 0 && since < 250) return 4;
  if (since >= 0 && since < 400) return 5;
  return wu > 0.5 ? 2 : wu > 0.04 ? 1 : 0;
}
// 豌豆一家的表情：睡着、挨打、生气、高兴、站着的另一个样子。只在没蓄力、没出手的时候换，别的植物没有就返回 null
//   o = { clock, ms 真的时间, i 第几个坑, slept 被弄睡 / 弄晕的是哪种, hop 打倒怪过了多久, lost 家门口被咬过了多久, idle 多久没看见怪了 }
export function plantMood(k, pn, o) {
  if (!PLANTS[k] || !PEAS[k] || pn === 6) return null; const at = (n) => `/sprites/plants/${k}_own_${n}.webp`;
  if (o.slept) return o.slept === 'ice' ? null : at(o.slept === 'spore' ? 'nap' : 'ow');
  if (pn) return null;
  if (o.hop >= 0 && o.hop < 380) return at('joy');
  if (o.lost >= 0 && o.lost < 1600) return at('mad');
  return o.idle > 1500 && (o.ms / 1000 + o.i * 2.3) % 8 < 1.8 ? at('i2') : null;
}
