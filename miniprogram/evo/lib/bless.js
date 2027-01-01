// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 万象进化的祝福（12-27）：打倒强力怪、大王后三选一，只管这一局。地下城那 22 种搬过来的，说明改成这个玩法的
// max 最多叠几层；q 0 普通 1 稀有 2 史诗；need 要先有哪几样；shot 只有会发子弹的线才出
export const BLESS = {
  multi: { n: '分身', q: 2, max: 2, img: 'icons/skill_star', t: (n) => `每次多打 ${n} 份` }, rate: { n: '快手', q: 0, max: 4, img: 'icons/perk_double', t: (n) => `出手快 ${n * 12}%` }, power: { n: '大力', q: 0, max: 4, img: 'icons/bskill_enrage', t: (n) => `攻击 +${n * 14}%` },
  pierce: { n: '穿透', q: 1, max: 2, shot: 1, img: 'icons/mskill_throw', t: (n) => `子弹多穿 ${n} 只` }, bounce: { n: '弹弹弹', q: 1, max: 3, shot: 1, img: 'icons/bond_bounce', t: (n) => `打中再弹 ${n} 次` }, back: { n: '背后有眼', q: 0, max: 1, shot: 1, img: 'icons/mskill_sidestep', t: () => '背后也打一发' },
  crit: { n: '看准了', q: 0, max: 3, img: 'icons/perk_execute', t: (n) => `暴击 +${n * 8}%` }, fire: { n: '火苗', q: 1, max: 3, img: 'battle/fx_el_fire_shot', t: (n) => `点着怪，烧 ${2 + n} 秒` }, ice: { n: '冰霜', q: 1, max: 2, img: 'battle/fx_el_ice_shot', t: (n) => (n > 1 ? '怪更慢，还会冻住' : '打中的怪变慢') },
  thunder: { n: '闪电链', q: 1, max: 3, img: 'battle/fx_el_electric_shot', t: (n) => `电到旁边 ${n} 只` }, boom: { n: '打倒就炸', q: 1, max: 2, img: 'icons/skill_cherry', t: (n) => (n > 1 ? '炸得更大更疼' : '怪倒下时炸一圈') }, orbit: { n: '护身星', q: 1, max: 3, img: 'battle/fx_star_bolt', t: (n) => `${n + 1} 颗星绕着你转` },
  dashHit: { n: '冲撞', q: 0, max: 2, img: 'icons/eq_shoe_boots', t: () => '闪避撞到怪也有伤害' }, dashCd: { n: '小飞腿', q: 0, max: 2, img: 'icons/eq_shoe_sneaker', t: (n) => `闪避少等 ${n * 25}%` }, hp: { n: '大苹果', q: 0, max: 3, img: 'battle/fx_fruit_apple', t: () => '血上限 +20%，回血' },
  shield: { n: '种子壳', q: 0, max: 3, img: 'icons/perk_shield', t: (n) => `每 ${28 - n * 6} 秒挡一下` }, leech: { n: '回春', q: 1, max: 2, img: 'icons/perk_killheal', t: (n) => `打倒一只回 ${n * 0.3}% 血` }, ult: { n: '绝招快充', q: 0, max: 2, img: 'icons/perk_cdr', t: (n) => `绝招快 ${n * 20}%` },
  team: { n: '好伙伴', q: 1, max: 3, img: 'icons/bond_family', t: (n) => `${n} 个小帮手跟着你` }, melt: { n: '冰火爆', q: 2, max: 1, need: ['fire', 'ice'], img: 'icons/bond_icefire', t: () => '又冷又烫的怪会爆开' }, storm: { n: '雷暴', q: 2, max: 1, need: ['thunder'], img: 'icons/bond_storm', t: () => '每 4 秒劈 3 道雷' }, life: { n: '再来一次', q: 2, max: 1, img: 'battle/ui_heart', t: () => '倒下时多站起来一次' },
};
export const BQ = ['#8a6a3f', '#2f7fd0', '#a63fc4']; const SHOTS = new Set(['pea', 'star', 'ice']);
// 出三张：没学满的、条件够的；已有的更容易再出，好凑成一套
export function rollBless(have, { l = null, n = 3, good = 0, rnd }) {
  const pool = Object.keys(BLESS).filter((k) => { const b = BLESS[k]; return (have[k] || 0) < b.max && (!b.need || b.need.every((x) => have[x])) && (!b.shot || !l || SHOTS.has(l)); }); const out = [];
  while (out.length < n && pool.length) { const w = pool.map((k) => [10, 5 + good * 2, 1.6 + good * 1.5][BLESS[k].q] * (have[k] ? 1.5 : 1) * (BLESS[k].need ? 4 : 1)); let r = rnd() * w.reduce((a, b) => a + b, 0); let i = 0; while (i < w.length - 1 && (r -= w[i]) > 0) i++; out.push(pool.splice(i, 1)[0]); }
  return out;
}
