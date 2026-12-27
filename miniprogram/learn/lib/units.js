// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 课堂单元表（12-25 从 index.js 拆出来，只有数据、不带界面，花园工坊的规则和自测用得上）；别处照旧从 index.js 引
import { MATH4 } from './math4.js';
import { MATH1 } from './math1.js';
import { MATH2 } from './math2.js';
import { MATH3 } from './math3.js';
import { MATH5 } from './math5.js';
import { MATHX } from './mathx.js';
import { ENGLISH } from './english.js';
import { CHINESE } from './chinese.js';
import { TOOL_GENS } from './tools.js';
import { GUIDES } from './guides.js';
const withTools = (units) => units.map((u) => (TOOL_GENS[u.id] ? { ...u, gens: [...u.gens, ...TOOL_GENS[u.id]] } : u)).map((u) => (GUIDES[u.id] ? { ...u, steps: { title: GUIDES[u.id][0], items: GUIDES[u.id][1] } } : u));

export const SUBJECTS = [
  { key: 'math', name: '数学', units: withTools([...MATH1, ...MATH2, ...MATH3, ...MATH4, ...MATH5, ...MATHX]) },
  { key: 'eng', name: '英语', units: withTools(ENGLISH) },
  { key: 'chn', name: '语文', units: withTools(CHINESE) },
];
const ALL = SUBJECTS.flatMap((s) => s.units.map((u) => ({ ...u, subject: s.key })));
const BY_ID = new Map(ALL.map((u) => [u.id, u]));
export const unitById = (id) => BY_ID.get(id) || null;
// 单元属于几年级、上册还是下册
export const gradeOf = (u) => Number(/\d/.exec(u.id)[0]);
export const bookOf = (u) => (u.book === '下' ? 'b' : 'a');
export const unitsOf = (subject, grade, book = null) => (SUBJECTS.find((s) => s.key === subject)?.units || [])
  .filter((u) => gradeOf(u) === grade && (!book || bookOf(u) === book)).sort((a, b) => a.n - b.n);
