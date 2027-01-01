// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 地下城动作版（12-23）的「祝福」：打完一间房三选一，只管这一趟，出去就没了
// max：最多叠几层；q：0 普通 1 稀有 2 史诗（越往后越容易出好的）；t(n)：第 n 层的说明（最多 14 个字左右）
const I = (n) => `/sprites/icons/${n}.webp`; const F = (n) => `/sprites/battle/${n}.webp`;
export const BLESS = {
  multi: { name: '分身弹', q: 2, max: 2, img: I('skill_star_v2'), t: (n) => `每次多打 ${n * 2} 发` },
  rate: { name: '快手', q: 0, max: 4, img: I('perk_double'), t: (n) => `攻击快 ${n * 18}%` },
  power: { name: '大力', q: 0, max: 4, img: I('bskill_enrage'), t: (n) => `攻击力 +${n * 20}%` },
  pierce: { name: '穿透', q: 1, max: 2, img: F('fx_sk_breaker'), t: (n) => `子弹穿过 ${n} 只怪` },
  bounce: { name: '弹弹弹', q: 1, max: 3, img: I('bond_bounce_v2'), t: (n) => `打中再弹 ${n} 次` },
  back: { name: '背后有眼', q: 0, max: 1, img: I('mskill_throw'), t: () => '背后也打一发' },
  crit: { name: '看准了', q: 0, max: 3, img: I('perk_execute'), t: (n) => `暴击 +${n * 12}%` },
  fire: { name: '火苗', q: 1, max: 3, img: F('fx_el_fire_shot'), t: (n) => `点着怪，烧 ${2 + n} 秒` },
  ice: { name: '冰霜', q: 1, max: 2, img: F('fx_el_ice_shot'), t: (n) => (n > 1 ? '怪更慢，还会冻住' : '打中的怪变慢') },
  thunder: { name: '闪电链', q: 1, max: 3, img: F('fx_el_electric_shot'), t: (n) => `电到旁边 ${n} 只` },
  boom: { name: '打倒就炸', q: 1, max: 2, img: I('skill_cherry'), t: () => '怪倒下时炸一圈' },
  orbit: { name: '护身星', q: 1, max: 3, img: F('fx_star_bolt'), t: (n) => `${n + 1} 颗星绕着你转` },
  dashHit: { name: '冲撞', q: 0, max: 2, img: I('mskill_dash'), t: () => '闪避撞到怪也有伤害' },
  dashCd: { name: '小飞腿', q: 0, max: 2, img: I('eq_shoe_sneaker'), t: (n) => `闪避冷却少 ${n * 30}%` },
  hp: { name: '大苹果', q: 0, max: 3, img: F('fx_fruit_apple'), t: () => '血上限 +20%，回血' },
  shield: { name: '种子壳', q: 0, max: 3, img: I('perk_shield'), t: (n) => `进房间加 ${n * 12}% 护盾` },
  leech: { name: '回春', q: 1, max: 2, img: I('perk_killheal'), t: (n) => `打倒一只回 ${n * 2}% 血` },
  ult: { name: '大招快充', q: 0, max: 2, img: I('perk_cdr'), t: (n) => `大招冷却少 ${n * 25}%` },
  team: { name: '好伙伴', q: 0, max: 3, img: I('bond_family'), t: (n) => `跟班伤害 +${n * 35}%` },
  melt: { name: '冰火爆', q: 2, max: 1, img: I('bond_icefire'), need: ['fire', 'ice'], t: () => '又冷又烫的怪会爆开' },
  storm: { name: '雷暴', q: 2, max: 1, img: I('bond_storm'), need: ['thunder'], t: () => '每 4 秒劈 3 道雷' },
  life: { name: '再来一次', q: 2, max: 1, img: '/sprites/battle/ui_heart.webp', t: () => '倒下时多站起来一次' },
};
export const BLESS_Q = ['#8a6a3f', '#2f7fd0', '#a63fc4'];
// 出三张：没学满的、条件够的；已有的更容易再出（好凑成一套）；没有跟班不出「好伙伴」
export function rollBless(have, { n = 3, good = 0, team = true, rnd = Math.random } = {}) {
  const pool = Object.keys(BLESS).filter((k) => (have[k] || 0) < BLESS[k].max && (!BLESS[k].need || BLESS[k].need.every((x) => have[x])) && (team || k !== 'team'));
  const out = [];
  while (out.length < n && pool.length) {
    const w = pool.map((k) => [10, 5 + good * 2, 1.6 + good * 1.5][BLESS[k].q] * (have[k] ? 1.5 : 1) * (BLESS[k].need ? 4 : 1));
    let r = rnd() * w.reduce((a, b) => a + b, 0); let i = 0; while (i < w.length - 1 && (r -= w[i]) > 0) i++;
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}
