// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 登山越野车的车和改装（12-26）：半套装备，没有武器。四样改装一开始就有，零件拿来升级（keep），规则在 gear.js
//   v 最快多快，pow 多有劲，spin 空中翻得多快，fuel 多省油，grip 抓地，grav 重心低不容易翻
export const TRUCKS = [
  { id: 'p0', n: '番茄小车', v: 1, pow: 1, spin: 1, fuel: 1, grip: 1, say: '什么路都能走', sk: '最好上手', cost: 0 },
  { id: 'p1', n: '南瓜拖拉机', v: 0.9, pow: 1.3, spin: 0.85, fuel: 1.05, grip: 1.4, say: '有劲，陡坡不打滑', sk: '沙地、冰面都抓得住', cost: 2 },
  { id: 'p2', n: '葡萄吉普', v: 1.02, pow: 1.05, spin: 1, fuel: 1, grip: 1.1, low: 1, say: '重心低，很难翻', sk: '落地不容易翻车', cost: 3 },
  { id: 'p3', n: '蓝莓飞车', v: 1.12, pow: 1.1, spin: 1.35, fuel: 0.92, grip: 1, say: '跑得快，会翻跟头', sk: '空中转圈最快', cost: 3 },
  { id: 'p4', n: '石榴装甲车', v: 1, pow: 1.15, spin: 0.95, fuel: 1.25, grip: 1.15, fix: 1, say: '省油，还多一次扶正', sk: '多扶正一次', cost: 4 },
];
export const TUNES = [
  { id: 'm0', n: '发动机', say: '上坡更有劲，跑得更快', need: 0, img: 'battle/fx_mf_gear_v2' },
  { id: 'm1', n: '轮胎', say: '沙地、冰面不打滑', need: 0, img: 'play/hill_wheel' },
  { id: 'm2', n: '减震', say: '落地更稳，不乱弹', need: 0, img: 'raid/mod_bolt' },
  { id: 'm3', n: '油箱', say: '一瓶油能跑更远', need: 0, img: 'raid/mod_mag' },
];
export const HILL = {
  code: 'hl', name: '登山越野车', room: '车库', start: { p: 'p0' }, get: '造', part: '零件在路上捡，翻跟头也有',
  kinds: [{ k: 'p', n: '车', list: TRUCKS, max: 5, up: (l) => 8 + l * 4 }, { k: 'm', n: '改装', list: TUNES, keep: true, max: 8, up: (l) => 4 + l * 3 }],
  more: (o, l) => [o.sk, l >= 3 ? '翻跟头多得一倍' : '升到 3 级，翻跟头多得一倍'],
  std: (lv) => { const l = Math.min(8, 1 + Math.floor(lv / 7)); return { fit: { p: 'p0' }, own: ['m0', 'm1', 'm2', 'm3'], L: { p0: 1 + Math.floor(lv / 14), m0: l, m1: l, m2: l, m3: l } }; },
};
