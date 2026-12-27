// 把 public/_mock/wiki 整理成能放到外网的一份（deploy/wiki.sh 用）：node scripts/wiki-site.mjs <wiki 文件夹> <放到哪>
// 只带页面里真的用到的截图；发现不能公开的字（服务器地址、密钥、孩子的名字）就停下来
import fs from 'node:fs';
import path from 'node:path';

const [, , W, OUT] = process.argv; const ROOT = path.join(W, '../../..');
let html = fs.readFileSync(`${W}/index.html`, 'utf8'); const data = fs.readFileSync(`${W}/data.js`, 'utf8');
const D = JSON.parse(data.replace(/^window\.W = /, '').replace(/;\s*$/, ''));
const bad = [];
for (const [n, re] of [['服务器地址', /\b(?!0\.|127\.|1\.0\.)\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/], ['登录名', /\bubuntu@|\broot@/], ['密钥', /\.(?:tts|ark)-key|FAMILY_KEY|ARK_KEY|\bsk-[A-Za-z0-9]{16}/], ['邮箱', /[\w.]+@(?:qq|163|gmail|126)\.com/], ['手机号', /\b1[3-9]\d{9}\b/], ['本机路径', /\/Users\/\w+/]]) { const m = re.exec(html) || re.exec(data); if (m) bad.push(`${n}：…${m.input.slice(Math.max(0, m.index - 30), m.index + 30)}…`); }
// 本机数据里孩子的名字（两个字以上），一个都不能出现
const names = new Set(); const look = (o) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if ((k === 'name' || k === 'nickname') && typeof v === 'string' && v.length > 1 && v.length < 12) names.add(v); else look(v); } };
try { const s = JSON.parse(fs.readFileSync(`${ROOT}/data/state.json`, 'utf8')); look({ a: s.profile, b: s.kids }); } catch { /* 没有本机数据就跳过 */ }
const all = html + data; const hit = [...names].filter((n) => all.includes(n)); if (hit.length) bad.push(`孩子的名字：${hit.length} 个（在 ${hit.map((n) => all.split(n).length - 1).join('、')} 处）`);
if (bad.length) { console.error(`✗ 有不能公开的内容，没有发：\n${bad.join('\n')}`); process.exit(1); }
const cp = (f, dir) => { fs.mkdirSync(`${OUT}/${dir}`, { recursive: true }); fs.copyFileSync(`${W}/${dir}/${f}`, `${OUT}/${dir}/${f}`); };
const shots = new Set([...D.pages, ...D.adv].map((p) => p.f).filter(Boolean)); for (const m of data.matchAll(/@SH@([^"\\]+)/g)) shots.add(decodeURIComponent(m[1]));
// 每个游戏「全部内容」里用到的截图、动图
for (const m of data.matchAll(/"s":"([\w-]+\.jpg)"/g)) shots.add(m[1]); for (const f of fs.readdirSync(`${W}/shots`)) if (/^dun_\w+\.jpg$/.test(f)) shots.add(f);
for (const m of data.matchAll(/"(ui_les_\w+\.jpg)"/g)) shots.add(m[1]);
for (const f of shots) cp(f, 'shots'); for (const c of D.cards) cp(c.f, 'cards');
const clips = new Set(D.plants.flatMap((p) => [p.atk?.id, p.ult?.clip?.id]).filter(Boolean)); for (const f of fs.readdirSync(`${W}/clips`).filter((x) => /^dun_.*\.webp$/.test(x))) clips.add(f.slice(0, -5)); for (const m of data.matchAll(/"c":"((?:gx|evo|atk|ult)_[\w+-]+)"/g)) clips.add(m[1]); for (const c of clips) cp(`${c}.webp`, 'clips');
for (const a of D.app) fs.copyFileSync(`${ROOT}/public/${a.p}`, `${OUT}/${a.p}`);
html = html.replaceAll('../../', './').replace('src="data.js"', `src="data.js?v=${Date.now().toString(36)}"`); fs.writeFileSync(`${OUT}/index.html`, html); fs.writeFileSync(`${OUT}/data.js`, data); fs.writeFileSync(`${OUT}/robots.txt`, 'User-agent: *\nDisallow: /\n');
console.log(`截图 ${shots.size}，卡片 ${D.cards.length}，动效 ${clips.size}，名字查了 ${names.size} 个`);
