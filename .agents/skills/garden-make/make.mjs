#!/usr/bin/env node
// 小园丁 · 我的创作的命令行（2026-12-29）：看格式、检查、上传。只要 Node 18 以上，不用装别的；这个文件夹单独拷走也能用
//   node make.mjs login [代号]             家长自己在终端里填创作密钥（家长中心 → 数据和备份 → 创作密钥）
//   node make.mjs list                     这把密钥传过的作品
//   node make.mjs rules card|lesson|skin|level [--game box|pac|mush|tank] [--idea "孩子的想法"] [--id 作品编号]
//   node make.mjs check 文件.json          查一遍，不上传；推箱子还会真的推一遍
//   node make.mjs up 文件.json [--id 作品编号]   上传；带编号是改传过的那一件
//   都可以加 --who 代号，换一个孩子的密钥。密钥存在 ~/.garden-make.json，只有自己能读
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import readline from 'node:readline'; import { pathToFileURL } from 'node:url';

const CONF = process.env.GARDEN_MAKE_CONF || path.join(os.homedir(), '.garden-make.json'); const SITE = 'https://mylearing.site';
const KIND = { card: '卡牌', lesson: '课', skin: '皮肤', level: '游戏关卡' };
class Stop extends Error {}
const stop = (t) => { throw new Stop(t); };
const conf = () => { try { return JSON.parse(fs.readFileSync(CONF, 'utf8')); } catch { return { url: SITE, keys: {}, cur: '' }; } };
const save = (c) => { fs.writeFileSync(CONF, `${JSON.stringify(c, null, 2)}\n`, { mode: 0o600 }); fs.chmodSync(CONF, 0o600); };
function site(v) { // 密钥只往 https 的地址发；本机测试除外
  let u; try { u = new URL(v); } catch { stop(`网址不对：${v}`); } if (u.protocol !== 'https:' && !(u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname))) stop('网址要用 https 开头的'); return u.origin;
}
function args(list) { const o = { _: [] }; for (let i = 0; i < list.length; i++) { const m = /^--(game|idea|id|who|url)$/.exec(list[i]); if (m) o[m[1]] = list[++i] ?? stop(`${list[i - 1]} 后面要写东西`); else if (list[i].startsWith('--')) stop(`不认识 ${list[i]}`); else o._.push(list[i]); } return o; }

async function call(a, name, { q, body } = {}) {
  const c = conf(); const who = a.who || c.cur; const key = process.env.GARDEN_MAKE_KEY || c.keys[who]; if (!key) stop(a.who ? `没有「${a.who}」的密钥，先 login ${a.who}` : '还没填创作密钥。请家长自己在终端里运行：node make.mjs login');
  const base = site(process.env.GARDEN_MAKE_URL || c.url); let r; try { r = await fetch(`${base}/api/make/${name}${q ? `?${new URLSearchParams(q)}` : ''}`, { method: body ? 'POST' : 'GET', redirect: 'error', headers: { 'X-Make-Key': key, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20000) }); } catch { stop('连不上小园丁的服务器，看看网络'); }
  const j = await r.json().catch(() => null); if (j?.ok) return j; if (r.status === 404 && !j?.error) stop('服务器还没更新，用不了这个功能'); const e = new Stop(j?.error || `服务器回了 ${r.status}`); e.bad = j?.bad; throw e;
}
function read(file) {
  if (!file) stop('要写文件名，比如：check 作品.json'); let t; try { t = fs.readFileSync(file, 'utf8'); } catch { stop(`读不到 ${file}`); }
  try { return JSON.parse(t.replace(/^\ufeff/, '')); } catch (e) { stop(`${file} 不是合格的 JSON：${e.message}`); }
}

// 推箱子：真的推一遍。返回最少走几步；0 推不完，-1 太复杂没算完
export function solve(rows, { ms = 15000, max = 1.5e6 } = {}) {
  const W = rows[0].length + 2; const wall = '#'.repeat(W); const s = [wall, ...rows.map((r) => `#${r}#`), wall].join(''); const goal = [...s].map((c) => '.*+'.includes(c)); const box = [...s].flatMap((c, i) => ('$*'.includes(c) ? [i] : [])); const me = [...s].findIndex((c) => '@+'.includes(c)); if (me < 0 || !box.length) return 0;
  // 箱子推到这些格子就再也出不来了：从每个圈倒着拉，拉不到的
  const live = new Set(goal.flatMap((g, i) => (g ? [i] : []))); for (const i of live) for (const d of [-W, 1, W, -1]) if (s[i + d] !== '#' && s[i + d * 2] !== '#') live.add(i + d);
  const end = Date.now() + ms; let q = [[me, box]]; const seen = new Set([`${me}|${box}`]); for (let n = 0; q.length; n++) {
    const next = []; for (const [m, b] of q) { if (b.every((i) => goal[i])) return Math.max(n, 1); for (const d of [-W, 1, W, -1]) { const t = m + d; if (s[t] === '#') continue; let c = b; const k = b.indexOf(t); if (k >= 0) { const to = t + d; if (s[to] === '#' || b.includes(to) || !live.has(to)) continue; c = b.slice(); c[k] = to; c.sort((x, y) => x - y); } const id = `${t}|${c}`; if (!seen.has(id)) { seen.add(id); next.push([t, c]); } } }
    if (seen.size > max || Date.now() > end) return -1; q = next;
  } return 0;
}
async function check(a, w) {
  let r; try { r = await call(a, 'check', { body: { w } }); } catch (e) { if (!e.bad) throw e; stop(`这几处要改：\n${e.bad.map((t) => `- ${t}`).join('\n')}`); }
  if (r.k === 'level' && r.w.game === 'box') { const n = solve(r.w.rows); if (!n) stop('这几处要改：\n- 推箱子推不完，换一换箱子和圈的位置'); r.more = n > 0 ? `，推得完，最少走 ${n} 步` : '，太复杂，没算出来推不推得完，传之前自己玩一遍'; }
  return r;
}

const ask = (text, hide) => new Promise((ok) => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true }); if (hide) rl._writeToOutput = (t) => { if (t.includes(text)) process.stdout.write(text); }; rl.question(text, (v) => { rl.close(); if (hide) process.stdout.write('\n'); ok(v.trim()); }); });
const CMD = {
  async login(a) {
    if (!process.stdin.isTTY) stop('密钥要家长自己填：请打开「终端」，运行 node make.mjs login'); const c = conf(); const who = a._[0] || '默认';
    c.url = site(a.url || await ask(`小园丁的网址（直接回车就是 ${c.url || SITE}）：`) || c.url || SITE); const key = await ask('创作密钥（粘贴以后回车，屏幕上不显示）：', true); if (!/^mk-/.test(key)) stop('创作密钥是 mk- 开头的。家庭密钥不能用在这里'); c.keys[who] = key; c.cur = who;
    process.env.GARDEN_MAKE_URL = c.url; process.env.GARDEN_MAKE_KEY = key; const r = await call({}, 'list'); save(c); console.log(`连上了${r.until ? `，能用到 ${new Date(r.until).toLocaleDateString('zh-CN')}` : ''}。`);
  },
  logout(a) { const c = conf(); const who = a._[0] || c.cur; delete c.keys[who]; c.cur = Object.keys(c.keys)[0] || ''; save(c); console.log(`「${who || '默认'}」的密钥从这台电脑上删掉了。`); },
  async list(a) { const r = await call(a, 'list'); console.log(`孩子是 ${r.grade} 年级，密钥${r.until ? `能用到 ${new Date(r.until).toLocaleDateString('zh-CN')}` : '一直能用'}。`); console.log(r.list.length ? r.list.map((x) => `${x.id}  ${KIND[x.k]}「${x.name}」 ${x.st}`).join('\n') : '还没传过作品。'); },
  async rules(a) { const k = a._[0]; if (!KIND[k]) stop(`要写做哪一种：${Object.keys(KIND).join('、')}`); const r = await call(a, 'rules', { q: { k, ...(a.game ? { game: a.game } : {}), ...(a.idea ? { idea: a.idea } : {}), ...(a.id ? { id: a.id } : {}) } }); console.log(`${r.text}\n\n把这段 JSON 写进一个文件，再运行 check。`); },
  async check(a) { const r = await check(a, read(a._[0])); console.log(`合格：${KIND[r.k]}「${r.w.name || r.w.title}」${r.more || ''}`); },
  async up(a) { const r = await check(a, read(a._[0])); const u = await call(a, 'up', { body: { w: r.w, ...(a.id ? { id: a.id } : {}) } }); console.log(`${u.same ? '没有变化，不用重传' : u.again ? '改好了' : '传上去了'}：${KIND[r.k]}「${r.w.name || r.w.title}」${r.more || ''}\n编号 ${u.id}\n孩子打开「游戏」→「我的创作」就能看到。${r.k === 'level' ? '要自己先过一次关，才能请爸妈看。' : ''}`); },
};
async function main() {
  const [name, ...rest] = process.argv.slice(2); if (!Object.hasOwn(CMD, name || '')) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2, 8).map((l) => l.replace(/^\/\/ */, '')).join('\n')); process.exitCode = name ? 1 : 0; return; }
  try { await CMD[name](args(rest)); } catch (e) { if (!(e instanceof Stop)) throw e; console.error(e.message); process.exitCode = 1; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) await main();
