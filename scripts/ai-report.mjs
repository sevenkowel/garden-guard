// 电脑上跑的配音、配乐、出图花了多少（2026-12-29）：记一行在 .ai-use.jsonl（不进仓库），./deploy/admin.sh use 报到后台的「用量」「费用」里
// 只记几句、多少字、多少钱，不记读了什么、画了什么。yuan 写 null 是「不知道多少钱」，后台只显示次数，别拿 0 顶着。没记成不影响配音
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
const file = process.env.AI_USE_FILE || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../.ai-use.jsonl');
export function report({ use, model, p = 'ark', n, chars = 0, yuan = 0, day = '' }) {
  if (!n) return; const d = new Date(); day ||= `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  try { fs.appendFileSync(file, `${JSON.stringify({ id: crypto.randomUUID(), day, use, p, model, n, chars, yuan: yuan === null ? null : Math.round(yuan * 1e4) / 1e4 })}\n`); } catch (e) { console.log('用量没记上：', e.code || e.message); }
}
