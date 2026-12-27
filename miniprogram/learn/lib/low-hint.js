// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 一、二年级答错时的通用提示（2.30）：一句短话，自动读出来。高年级的长提示在 study.js 的 hintOf
// 改了字要重新录音：node scripts/gen-voice-zh.mjs（先 --dry 看多少钱）；没录到的，网页版用浏览器朗读，小程序先不读
export const LOW_HINT = {
  num: '别急，再数一遍',
  choice: '再读一遍题，慢慢选',
  order: '先找第一个字',
  listen: '再听一遍，跟着念',
  angle: '从零开始数',
  clock: '短针看几点，长针看几分',
  abacus: '从右边开始，一颗一颗数',
  grid: '一格一格数清楚',
  build: '先找左边，再找右边',
  other: '差一点，再试一次',
};
// 做完两次都没对：先说这一句，再读解析
export const LOW_TELL = '没关系，一起看看';
