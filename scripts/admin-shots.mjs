// 管理后台看画面（2026-12-29，2027-01-02 跟着新外壳重写）：看不见的浏览器里把真后台一页页打开拍下来，顺便查超出、字小、切掉、没翻译、按钮矮、报错。数据全是编的，存到 scripts/mini-test/out/admin/
// node scripts/admin-shots.mjs [页,页|all|main] [pc,phone,wide,uhd,small,pad] [zh,en] [light,dark]    不带参数约 1 分钟；只查不存图写 NOSHOT=1（自测 test-admin-ui.mjs look 就是这样用）
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { ROOT } from './admin-lab.mjs'; import { openUi } from './admin-ui.mjs';
export const MAIN = ['home', 'todo', 'todo?at=done', 'watch', 'watch?big=1', 'metric/lat', 'metric/disk?s=30d']; export const REST = ['family', 'family?at=fam', 'logins', 'stats', 'works', 'cost', 'cost?at=fix', 'usage', 'models', 'providers', 'log', 'account', 'wiki', 'watch?at=errs', 'INC'];
/** 一页页打开看。save 是存到哪个文件夹，不给就只查 */
export async function looks(U, { pages, sizes, langs, themes, save = '' }) {
  for (const lg of langs) for (const th of themes) {
    await U.size('pc'); await U.as(lg, th);
    for (const sz of sizes) { await U.size(sz); for (const p0 of pages) {
      let p = p0; if (p === 'INC') { p = await U.ev("fetch('/api/trend?span=30d').then(r=>r.json()).then(d=>{const e=d.ev.find(x=>x.k==='down');return 'incident/'+e.from})"); } if (p === 'DEV') p = `device/${encodeURIComponent('home|aaaaaaaaaaaaq5t8')}`; if (p === 'DEV1') p = `device/${encodeURIComponent('home|aaaaaaaaaaaa7k2q')}`; /* 没见过的、认识的各一台，要 LOGINS=1 */ const name = `${p0.replace(/[/?&=]/g, '_')}-${sz}-${lg}-${th}`; U.at = name; await U.go(p); if (/big=1/.test(p)) await U.nap(700);
      const r = await U.look(); if (r.o.length) U.oops(`：${r.o.join('｜')}`); if (save) await U.shot(path.join(save, `${name}.jpg`));
    } } }
  U.at = '';
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2); const OUT = path.join(ROOT, 'scripts/mini-test/out/admin'); fs.mkdirSync(OUT, { recursive: true }); const list = (s, d) => (s || d).split(','); const pages = !a[0] || a[0] === 'all' ? [...MAIN, ...REST] : a[0] === 'main' ? MAIN : a[0].split(','); const U = await openUi({ logins: !!process.env.LOGINS }); /* LOGINS=1：登录记录是开着的，有编的记录 */
  try { const stop = await U.feed(); await U.nap(7500); await looks(U, { pages, sizes: list(a[1], 'pc,phone'), langs: list(a[2], 'zh'), themes: list(a[3], 'light'), save: OUT }); stop(); } catch (e) { U.bad.push(e.stack); } finally { await U.stop(); }
  console.log(U.bad.length ? `✗ 要看的 ${U.bad.length} 处：\n${U.bad.join('\n')}` : `画面都拍好了：${path.relative(ROOT, OUT)}`); process.exit(U.bad.length ? 1 : 0);
}
