// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 地下城部位能力。每项在 +3、+6、+10 升档，战斗和面板共用这张表。
const levels = [3, 6, 10];
const perks = {
  weapon: ['重击加力', '连招最后一击额外打出普攻的', [20, 40, 65]],
  hat: ['蓄能', '闪避反击时大招多充', [1, 2, 3], '秒'],
  cloth: ['护甲', '进房护盾为生命上限的', [5, 10, 16]],
  pants: ['轻身', '移动时攻速提高到', [70, 80, 90]],
  shoe: ['疾步', '闪避冷却缩短', [8, 15, 22]],
  ring: ['法力', '大招和法术伤害加成', [6, 12, 20]],
  neck: ['协力', '连招收尾时跟班提前出手', [0.3, 0.6, 1], '秒'],
};
export function forgeBonus(forge = {}) {
  const out = {};
  for (const [s, [, , values, unit]] of Object.entries(perks)) {
    const rank = levels.filter((n) => forge[s] >= n).length;
    out[s] = (values[rank - 1] || 0) * (unit ? 1000 : 0.01);
  }
  return out;
}
export function forgeInfo(slot, best = 0) {
  const [name, desc, values, unit = '%'] = perks[slot];
  const rank = levels.filter((n) => best >= n).length;
  const value = (i) => values[i] + unit;
  const next = rank < levels.length ? `强化到 +${levels[rank]}` : '';
  const effect = rank ? `${desc} ${value(rank - 1)}` : `${next} 后，${desc} ${value(rank)}`;
  return { name, active: rank > 0, desc: effect + (rank && next ? ` · ${next} 升至 ${value(rank)}` : '') };
}
export function finisher(key) {
  if (['hammer', 'frost_hoe', 'thunder_rake', 'shovel', ''].includes(key)) return '震地';
  if (['bow', 'slingshot'].includes(key)) return '三连箭';
  if (['staff', 'sun_staff', 'can', 'comet_can'].includes(key)) return '爆裂弹';
  return '横扫';
}
