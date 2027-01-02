// 内容没变就不写（TAI-88）：sync-core.sh 生成的几百个文件都走这里。以前不管变没变都删了重写，每次约 12 MB
//   --check（环境变量 SYNC_CHECK=1）时一个字都不写，只记下哪些不一样
import fs from 'node:fs'; import path from 'node:path';
export const CHECK = process.env.SYNC_CHECK === '1';
/** 和现在的不一样、少了、多出来的文件 */
export const diff = []; const made = new Set();
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
export function put(f, text) {
  f = path.resolve(f); made.add(f); if (read(f) === text) return; diff.push(f);
  if (!CHECK) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); }
}
/** 这个文件夹整个是生成的：这次没生成的（网页那边删掉的）也删掉。others：别的脚本生成的，留着 */
export function sweep(dir, others = []) {
  for (const n of fs.existsSync(dir) ? fs.readdirSync(dir) : []) { const f = path.resolve(dir, n); if (made.has(f) || others.includes(n)) continue; diff.push(f); if (!CHECK) fs.rmSync(f, { recursive: true, force: true }); }
}
