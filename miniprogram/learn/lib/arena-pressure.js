// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 每波开始前才换档。power 含稀有度、等级、星级、皮肤和觉醒倍率，觉醒还有额外技能。
export function wavePressure(wave, plants, tier, last, far) {
  if (wave < 3 || !plants.length) return 0;
  const power = plants.reduce((sum, p) => sum + p.power + (p.awake ? 0.5 : 0), 0) / plants.length;
  const strength = Math.max(0, power - 1.35) + Math.min(1, tier / 10);
  // 走到门口就降档。一路秒杀才加两档，走到后半段就保持。
  const step = far >= 1 ? -2 : far >= 0.8 ? -1 : far < 0.35 ? 2 : far < 0.62 ? 1 : 0;
  const early = Math.min(2, Math.max(0, Math.floor(power - 3)));
  const cap = Math.min(10, wave - 2 + early, Math.floor(strength * 4));
  return Math.max(0, Math.min(cap, last + step));
}

// 第七档起加快推进。最高档 Boss 的基础移速仍慢于未强化的普通怪。
export function pressureStats(level) {
  const high = Math.max(0, level - 6);
  const peak = Math.max(0, level - 8);
  return {
    hp: (1 + level * 0.32) * (1 + high * 0.52 + peak * 1.35),
    bossHp: (1 + level * 0.48) * (1 + high * 0.3 + peak * 0.6),
    speed: 1 + level * 0.035 + high * 0.065,
    bossSpeed: 1 + level * 0.055 + high * 0.11,
    gap: 1 - Math.min(level, 7) * 0.05,
    chain: 1 - Math.min(level, 7) * 0.1,
  };
}

// 中段重甲开路，快怪跟进，Boss 波把它们排在 Boss 身边。从原队列选护卫，保持怪物总数和种类。
// 双路轮流出怪，每种各排两只。特殊波的指定阵容如果凑不齐就保持原样。
export function arrangeRush(queue, lanes, pressure) {
  const rest = queue.slice();
  const take = (types) => {
    const i = rest.findIndex((t) => types.includes(t));
    return i < 0 ? null : rest.splice(i, 1)[0];
  };
  const front = Array.from({ length: lanes }, () => take(['bucket']) || take(['cone']));
  const fast = Array.from({ length: lanes }, () => take(['pole']) || take(['bat', 'balloon']));
  if (front.includes(null) || fast.includes(null)) return null;
  const boss = queue.indexOf('BOSS');
  if (boss >= 0 && (boss < lanes || boss + lanes >= queue.length)) return null;
  const at = boss < 0 ? Math.floor(rest.length / 2) : boss - lanes;
  if (boss >= 0) take(['BOSS']);
  rest.splice(at, 0, ...front, ...(boss < 0 ? [] : ['BOSS']), ...fast);
  const guards = new Map();
  for (let i = 0; i < lanes; i++) {
    guards.set(at + i, 'shield');
    if (pressure >= 6) guards.set(at + lanes + (boss < 0 ? 0 : 1) + i, 'fast');
  }
  return { order: rest, guards };
}
