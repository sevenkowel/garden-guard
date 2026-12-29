// 设计评审用的截图册（12-28）：把 check-ui.mjs --shots 拍的图拼成一页 out/ui/index.html，方便人或 AI 一页一页看。
// 输出到屏幕的是一段说明（GitHub 上会显示在这次检查的总结里）。node scripts/design-sheet.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIR = fileURLToPath(new URL('./mini-test/out/ui/', import.meta.url));
const list = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.jpg')).sort((a, b) => a.localeCompare(b, 'zh')) : [];
if (!list.length) { console.log('设计评审：这次没有截图（先跑 node scripts/check-ui.mjs --shots）'); process.exit(0); }
const groups = new Map();
for (const f of list) { const g = f.slice(0, f.indexOf('-')); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(f); }
const ASK = ['一眼看过去是不是同一个游戏：木头、纸卡、手绘图，没有冒出来的纯色块、细线图标、别的画风', '同一种东西一个样：按钮只有小中大三种，输入框、数字键、分段条、卡片各一种', '一屏一件事：最重要的那个按钮最显眼，一屏不超过一个黄色大按钮', '字：标题、正文、小字三四档就够，没有挤在一起、压在图上看不清的', '空：没有半屏空白，也没有塞得透不过气；上下左右的边距齐', '孩子看得懂：按钮上写的是要做的事，不用读一段话才知道点哪', '拇指够得着：主要按钮在屏幕下半截，点的地方够大', '做错、没东西、加载中、没解锁这几种时候也好看、说人话'];
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>设计评审截图</title>
<style>body{margin:16px;font:15px/1.6 system-ui;background:#f4efe6;color:#3a2a14}h2{margin:28px 0 8px}ol{max-width:760px}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}figure{margin:0;background:#fff;border-radius:10px;padding:6px;box-shadow:0 1px 3px rgba(0,0,0,.15)}img{width:100%;display:block;border-radius:6px}figcaption{font-size:12px;text-align:center;word-break:break-all}</style>
<h1>设计评审截图（${list.length} 张）</h1><p>照下面八条一页一页看，规矩全文在 docs/wiki/rule-ui.md。点图看大图。</p><ol>${ASK.map((x) => `<li>${x}</li>`).join('')}</ol>
${[...groups].map(([g, fs2]) => `<h2>${g}（${fs2.length}）</h2><div class="g">${fs2.map((f) => `<figure><a href="${encodeURI(f)}" target="_blank"><img loading="lazy" src="${encodeURI(f)}"></a><figcaption>${f.slice(g.length + 1, -4)}</figcaption></figure>`).join('')}</div>`).join('\n')}`;
fs.writeFileSync(`${DIR}index.html`, html);
console.log(`### 设计评审\n\n自动查的（按钮、输入框、字号、对比、点击范围）结果见上一步。\n\n这次拍了 **${list.length}** 张截图，在这一页最下面的 **design-review** （分三份，后面带号码）里，下载后打开 \`index.html\`。合并前照这八条看一遍：\n\n${ASK.map((x, i) => `${i + 1}. ${x}`).join('\n')}`);
