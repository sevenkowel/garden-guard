// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园行动里的大人词，一、二年级换个说法（2.32）。画布上的字都从 raid-ui.js 的 tx / wide / lines 走，所以只在那里换一次；三年级以上不变
// 换过去的说法里不能再有左边的词（字会被换两遍），scripts/test-raid.mjs 会查
export const EASY = [['军需处', '小卖部'], ['特勤处', '小基地'], ['战备值', '装备分'], ['装备理赔', '装备退钱'], ['理赔', '退钱'], ['契约', '小任务'], ['绝密', '很难'], ['机密', '有点难'], ['工时', '劳动分'],
  ['保底到了', '来了'], ['保底', '一定出'], ['密匣', '宝盒'], ['门禁卡', '开门卡'], ['部门', '小队']];
export const easyWord = (t) => { let s = String(t); for (const [a, b] of EASY) if (s.includes(a)) s = s.split(a).join(b); return s; };
