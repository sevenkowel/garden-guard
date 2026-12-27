// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 课堂内容总表（2026-12-02）：数学 1～5 年级、英语 1～5 年级、语文 1～5 年级
// 网页版用 require.async('../learn/lib/index.js') 按需加载；小程序里这个目录是分包 learn（scripts/sync-web.mjs 处理），用 require.async 加载
// 单元 id：数学 1a1（年级 + 上 a / 下 b + 第几单元）；英语 e1a1；语文 c1a1
import { GUIDE_ASK as ASK4 } from './math4.js';
import { GUIDES } from './guides.js';
import { pick, shuffle } from './util.js';
import { TOOL_TYPES } from './tools.js';
export { QX } from './qx.js';
export const GUIDE_ASK = { ...ASK4, ...Object.fromEntries(Object.entries(GUIDES).map(([id, g]) => [id, g[2].map(([at, q, opts]) => ({ at, q, opts }))])) }; // 难点讲解里的提问，第一个选项是对的
export { sprintQ } from './mathx.js';
export { openSprint } from './sprint.js';
export { diagnose } from './diag.js'; // 填数题错在哪一步
// 教具（2026-12-08，tools.js）：出题器按单元并进 gens；toolDemo / GUIDE_TOOL 给难点讲解配示意图
export { TOOL_GENS, toolDemo, GUIDE_TOOL } from './tools.js';
// 中文读题（2026-12-08，zhvoice.js）
import * as ZH from './zhvoice.js'; // 小程序编译器不一定认 export * as，分两句写
export { ZH };
export { LOW_HINT, LOW_TELL } from './low-hint.js'; // 一、二年级答错时的短提示
import { SUBJECTS, unitById, gradeOf, bookOf, unitsOf } from './units.js';
export { SUBJECTS, unitById, gradeOf, bookOf, unitsOf };

// 一组练习：出题器和固定题混着出，同一组里不重复
// 2026-12-08 按水平出题：level 1（最近两组都 ≥ 90%）多挑排在后面的出题器（一般更难），level -1（上一组 < 60%）多挑前面的基础题；
// 教具题一组最多 2 道（慢，太多了一组要做很久）
export function makeSet(unitId, n = 5, { level = 0 } = {}) {
  const u = unitById(unitId);
  if (!u) return [];
  const out = []; const seen = new Set(); const bank = shuffle(u.bank || []);
  const g = u.gens; const w = g.map((_, i) => (level > 0 ? i + 1 : level < 0 ? g.length - i : 1));
  const sum = w.reduce((a, b) => a + b, 0);
  const pickGen = () => { let r = Math.random() * sum; for (let i = 0; i < g.length; i++) { r -= w[i]; if (r < 0) return g[i]; } return g[g.length - 1]; };
  let tools = 0;
  for (let t = 0; out.length < n && t < 80; t++) {
    const useGen = g.length && (t % 2 === 0 || !bank.length);
    const q = useGen ? pickGen()() : bank.shift();
    if (!q || seen.has(q.q)) continue;
    if (TOOL_TYPES.includes(q.type)) { if (tools >= 2) continue; tools++; }
    seen.add(q.q); out.push({ ...q, unit: u.id });
  }
  return out;
}
// 从几个单元里随机出 n 道短题（知识护盾、对战答题用；统计图、方格图这种长题不出）
export function quickFrom(unitIds, n = 1) {
  const pool = unitIds.map(unitById).filter((u) => u && u.gens.length);
  if (!pool.length) return [];
  const out = []; const seen = new Set();
  for (let t = 0; out.length < n && t < 60; t++) {
    const u = pick(pool); const q = pick(u.gens)();
    if (!q || seen.has(q.q) || /mq-(bars|grid)/.test(q.q) || q.type === 'match' || TOOL_TYPES.includes(q.type)) continue; // 连线题、教具题太慢，护盾 / 对战答题不出
    seen.add(q.q); out.push({ ...q, unit: u.id });
  }
  return out;
}
