// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园棋局里主包要用的几样（2026-12-13 从 chesscore.js 拆出来：chesscore 挪进 learn 分包，store.js 只要这些）
// 2026-12-02 起每边 4 行（rows 8：对面 y = 0～3，我方 y = 4～7，前排是挨着篱笆的 y = 3 / y = 4）；之前每边 3 行
export const CH = { rounds: 9, hp: 20, bench: 6, cols: 5, rows: 8, half: 4, lvStart: 2, lvMax: 8, shopN: 5, refresh: 1, roundMs: 30000 };
// 一局的阳光：赢 1 回合 2 阳光；每周最好成绩第一次到 3 / 5 / 7 / 9 胜，再给一次周奖励
export const gameSun = (wins) => wins * 2;
export const WEEK_TIERS = [[3, 20], [5, 40], [7, 60], [9, 80]];
// 段位：每局加分 = 赢的回合数（9 胜全胜再多 3 分），只加不减
export const rankGain = (wins) => wins + (wins >= CH.rounds ? 3 : 0);
export const RANKS = [['种子', 0], ['嫩芽', 10], ['小苗', 30], ['花苞', 60], ['盛开', 100], ['大树', 160], ['花园之王', 240]];
export function rankOf(pts) {
  let i = 0;
  while (i + 1 < RANKS.length && pts >= RANKS[i + 1][1]) i++;
  return { i, name: RANKS[i][0], from: RANKS[i][1], next: RANKS[i + 1]?.[1] ?? null, nextName: RANKS[i + 1]?.[0] || '' };
}
