// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：强化的数字（12-31 上限从 +10 开到 +20，主人从两套里选的「难一点」，平均约 60 天）。只算数，规则本身在 meta.js 的 OPS.plus
//   +1～+10 的成功率、价钱、加成一个数都没动。不碎、不掉级，没成退一半石头，下次更容易成（PITY 是每没成一次多几成）
//   改了 +11 以后的数，跑 node scripts/sim-dun-plus.mjs（真的敲两万次，看平均几天、运气好和差要几天）
export const PLUS_MAX = 20; export const PLUS_OLD = 10; // 老规矩的上限：转成图鉴以前的老记录、上一版的手机都只认到 +10
export const PLUS = [0, 3, 6, 9, 12, 15, 19, 24, 30, 37, 45, 49, 53, 58, 63, 69, 75, 81, 87, 93, 100]; // 强化到几级，攻击和血量一共多几成（%）
export const RATE = [100, 100, 100, 100, 100, 100, 80, 65, 50, 35, 26, 23, 20, 17, 15, 12, 10, 8, 6, 5]; // 从几级往上敲，第一下的成功率
const PITY = [...Array(10).fill(15), 8, 7, 6, 5, 5, 4, 3, 3, 2, 2];
export const STONE = [1, 1, 2, 2, 3, 4, 5, 6, 8, 10, 25, 35, 50, 70, 100, 150, 220, 310, 430, 580]; const GOLD = [2000, 2400, 2900, 3500, 4300, 5300, 6600, 8200, 10200, 12800];
export const pityOf = (plus) => PITY[plus] || 0; export const rateOf = (plus, fail = 0) => (plus >= PLUS_MAX ? 0 : Math.min(100, RATE[plus] + fail * PITY[plus]));
export const costAt = (plus, lv) => ({ stone: STONE[plus], gold: plus < 10 ? Math.round(15 * (plus + 1) * (1 + lv / 12)) : GOLD[plus - 10] }); // +10 往上金币是定价，和人物几级没关系
export const sureIn = (plus, fail = 0) => (plus >= PLUS_MAX ? 0 : Math.ceil((100 - rateOf(plus, fail)) / PITY[plus]) + 1); // 最多再敲几下一定成（这一下也算）
// 武器从几级起换样子（和 glow.js 的 TIERS 同一张名单，自测会比）
export const LOOKS = [3, 5, 7, 10, 13, 15, 18, 20]; export const nextLook = (plus) => LOOKS.find((v) => v > plus) || 0; export const BIG = [13, 15, 18, 20]; // 成了要隆重演一遍的几级
