// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 老 Boss 的姿势图（2026-12-31，任务单 docs/design/2026-12-31-老Boss重画.md）：每日对战、冒险、地下城共用，只管「这一刻该画哪一张」，血量、伤害、招式、节奏都不碰
//   图 /sprites/<zombies|dungeon>/boss_<名字>_own_<姿势>.webp，由 scripts/ship-boss.py 切；几张一样的比例，脚都在 85% 高，画布大小可以不同，画的时候按宽度的比例放大
//   姿势：w1～w4 走路、hurt 挨打、wind 蓄力、slam 砸下、rec 收回、rage 发怒、roar 大吼、down 倒下；站着就是 _own 那张
export const BOSS_POSED = new Set(['batking', 'bluemail', 'castle', 'cellar', 'chips', 'clipper', 'curlhorn', 'giant', 'hanba', 'houqing', 'ice', 'jiangchen', 'king', 'kraken', 'lava', 'mech', 'mush', 'phone', 'pillow', 'snail', 'stonefist', 'tv', 'yinggou']);
const POSES = ['w1', 'w2', 'w3', 'w4', 'hurt', 'wind', 'slam', 'rec', 'rage', 'roar', 'down'];
const base = (u) => { const m = /\/(zombies|dungeon)\/boss_([a-z]+?)(_own)?\.webp$/.exec(u || ''); return m && BOSS_POSED.has(m[2]) ? `/sprites/${m[1]}/boss_${m[2]}_own_` : null; };
export const bossPoseUrls = (u) => { const b = base(u); return b ? POSES.map((p) => `${b}${p}.webp`) : []; };
const url = (u, p) => { const b = p && base(u); return b ? `${b}${p}.webp` : null; };

// 走路：一步里先伸腿踩下，再压低，身子抬高换腿；两步一个来回，和 feel.js 的步子（ph 0～1 一步、side 哪条腿）对着
const walk = (z) => { const h = z.ph || 0; return (z.side || 1) > 0 ? (h < 0.5 ? 'w1' : 'w2') : h < 0.5 ? 'w3' : 'w4'; };
// 一招 u（0～1）：蓄力 → 砸下 → 收回
const swing = (u, a = 0.42, b = 0.72) => (u < a ? 'wind' : u < b ? 'slam' : 'rec');
// 重重挨一下才换挨打的图，换过一次歇 0.9 秒：一直有子弹打着的时候不会抽搐
function hurting(z, now) {
  const b = (z.bp ||= {}); const t = now - (z.hitT ?? -1e9);
  if (t >= 0 && t < 60 && (z.hitK || 0) >= 0.62 && now - (b.hurt ?? -1e9) > 900) b.hurt = now;
  return now - (b.hurt ?? -1e9) < 230;
}
// 倒下：先往后一仰，再换成坐倒 / 散架的那张；图已经是倒着的，不再整张转
export const downPose = (dp, f) => { if (dp && f >= 0.15) { const a = Math.min(1, (f - 0.15) / 0.2); dp.rot = 0; dp.back = Math.min(dp.back, 0.16); dp.up = f < 0.35 ? Math.sin(a * Math.PI) * 0.06 : 0; if (f >= 0.35 && f < 0.5) { const b = Math.sin(((f - 0.35) / 0.15) * Math.PI); dp.sy = 1 - 0.1 * b; dp.sx = 1 + 0.07 * b; } } return dp; };

// 每日对战：c 时钟，o = { moving 走着, slam 跺地预告多久, rage 暴怒站多久 }
export function arenaBossPose(u, z, c, o) {
  if (!base(u)) return null; const b = (z.bp ||= {});
  if (z.dead) return url(u, z.fall < 0.15 ? 'hurt' : 'down');
  if (c < (z.frozeUntil || 0)) return b.last || null; // 冻住：停在刚才那个样子
  let p = null; const hold = (z.holdUntil || 0) - c;
  if (z.enraged && b.rage == null) b.rage = c;
  if (c < (z.stunUntil || 0)) p = 'hurt';
  else if (b.rage != null && c - b.rage < o.rage) { const l = o.rage - (c - b.rage); p = c - b.rage < 200 ? 'rage' : l > 320 ? 'roar' : l > 70 ? 'wind' : 'slam'; if (l <= 70) b.hit = c; } // 大吼完接着跺一脚
  else if (hold > 350 && c - (b.hit ?? -1e9) < 430) p = c - b.hit < 240 ? 'slam' : 'rec'; // 冲完马上又要跺脚：也先收回来
  else if (hold > 0) { b.hold = c; p = hold < 70 ? 'slam' : 'wind'; if (hold < 70) b.hit = c; }
  else if (c >= (z.rushUntil || 0) && c - (b.hit ?? -1e9) < 240) p = 'slam'; // 刚砸下去要停住一下，下一招的预告先让一让
  else if (z.warnUntil && c < z.warnUntil) p = c - (b.hit ?? -1e9) < 430 && z.warnUntil - c > 350 ? 'rec' : 'wind'; // 紧接着又要冲：来得及就先收回来再蓄力，不从砸下直接跳过去
  else if (c < (z.rushUntil || 0)) { b.hit = c; p = z.rushUntil - c < 160 ? 'slam' : walk(z); }
  else if (c - (b.hit ?? -1e9) < 520) p = 'rec';
  else if (z.chewing) p = swing(((c + (z.wob || 0) * 97) % 640) / 640);
  else if (c - (z.castAt ?? -1e9) < 650) p = swing((c - z.castAt) / 650, 0.2, 0.6);
  else if (hurting(z, c)) p = 'hurt';
  else if (o.moving || !b.last) p = walk(z);
  else return b.last; // 暂停：停在刚才那个样子，不闪一下站着的图
  return (b.last = url(u, p));
}
// 冒险：acting 正在出招，t 出招的钟；half 血不到一半（发怒）
export function advBossPose(u, z, now, o) {
  if (!base(u)) return null; const b = (z.bp ||= {});
  if (z.dead) return url(u, z.fall < 0.15 ? 'hurt' : 'down');
  if (o.half && b.rage == null) b.rage = now;
  if (b.rage != null && now - b.rage < 1000) return url(u, now - b.rage < 220 || now - b.rage > 840 ? 'rage' : 'roar');
  if (o.acting) { if (!b.act) b.act = now; return url(u, swing(((now - b.act) % 900) / 900)); } b.act = 0;
  if (hurting(z, now)) return url(u, 'hurt');
  return o.moving ? url(u, walk(z)) : o.half ? url(u, 'rage') : null;
}
// 地下城、爬塔（mob-rig.js）：v 是那边记的画面状态（ph 走了几圈、amt 走得多快、act / bite / hurt 过了几毫秒）
export function runBossPose(u, e, v, dead) {
  if (!base(u)) return null; if (dead != null) return url(u, dead < 0.15 ? 'hurt' : 'down');
  if (e.stun > 0) return url(u, 'hurt');
  if (e.st === 'wind' || (e.st === 'cast' && e.t < 420)) return url(u, 'wind');
  if (e.st === 'air') return url(u, e.air / e.airT < 0.6 ? 'wind' : 'slam');
  const hit = Math.min(v.act, v.bite, v.land); if (hit < 260) return url(u, 'slam'); if (hit < 460 && e.st !== 'rush') return url(u, 'rec');
  const o = (v.bossP ||= {}); if (e.rage) { o.rage = (o.rage || 0) + (v.dt || 0); if (o.rage < 900) return url(u, o.rage < 220 ? 'rage' : 'roar'); }
  if (v.amt > 0.3 || e.st === 'rush') return url(u, `w${1 + (Math.floor((((v.ph % 1) + 1) % 1) * 4) & 3)}`);
  return e.rage ? url(u, 'rage') : null;
}
