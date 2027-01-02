#!/usr/bin/env node
// 后台的文字：中英文一样多、占位一样、用到的键都在、没有没人用的、页面里不直接写中文、服务器回的句子都有英文。不到 1 秒，在 check.sh 里
import fs from 'node:fs';
import { W, SRV, ACTS, FIND, OSN } from '../admin/public/words.js';

const ZH = /[\u4e00-\u9fff]/; const dir = new URL('../admin/public/', import.meta.url); const bad = []; const no = (s) => bad.push(s);
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'words.js'); const src = Object.fromEntries(files.map((f) => [f, fs.readFileSync(new URL(f, dir), 'utf8')]));
const all = Object.values(src).join('\n');
/** 去掉注释（字符串里的 // 前面是冒号或引号，不会误伤） */
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}),])\/\/[^\n]*/g, '$1');

// 1. 每一句都有中文和英文，占位一样
const slots = (s) => [...new Set([...s.matchAll(/\{(\w+)(?:\||\})/g)].map((m) => m[1]))].sort().join();
for (const [k, w] of Object.entries(W)) {
  if (!Array.isArray(w) || w.length !== 2 || !w[0] || !w[1]) { no(`${k}：要写 [中文, 英文]`); continue; }
  if (ZH.test(w[1])) no(`${k}：英文里有中文「${w[1]}」`);
  if (slots(w[0]) !== slots(w[1].replace(/\{(\w+)\|[^}]*\}/g, (m, n) => (w[1].includes(`{${n}}`) || w[0].includes(`{${n}}`) ? m : '')))) no(`${k}：占位不一样，中文 {${slots(w[0])}}，英文 {${slots(w[1])}}`);
  if (/[！]|、$/.test(w[0]) && k !== 'and') no(`${k}：别用感叹号，也别留半截顿号`);
}
// 2. 用到的键都在；拼出来的键，开头那一截至少有一句
const used = new Set([...all.matchAll(/\b(?:t|both|has)\('([^'$]+)'/g)].map((m) => m[1])); for (const k of used) if (!Object.hasOwn(W, k)) no(`页面用了「${k}」，words.js 里没有`);
const pre = new Set([...all.matchAll(/`([a-z]+\.[\w.]*)\$\{/g)].map((m) => m[1]).filter((p) => Object.keys(W).some((k) => k.split(".")[0] === p.split(".")[0]))); for (const p of pre) if (p && !Object.keys(W).some((k) => k.startsWith(p))) no(`页面用了「${p}…」，words.js 里一句都没有`);
for (const [k, to] of FIND) { if (!W[k]) no(`FIND：没有「${k}」`); if (!/^[a-z]+(\/[a-z]+)?(\?[a-z]+=\w+)?$/.test(to)) no(`FIND：网址不对 ${to}`); }
// 3. 没人用的字（改了页面忘了删）
const quoted = new Set([...[...all.matchAll(/['"`]([\w.]+)['"`]/g)].map((m) => m[1]), ...Object.values(OSN)]);
for (const k of Object.keys(W)) if (!used.has(k) && !quoted.has(k) && !quoted.has(k.replace(/\.w$/, '')) && !FIND.some((f) => f[0] === k) && ![...pre].some((p) => p && k.startsWith(p))) no(`「${k}」没有人用`);
// 4. 页面里不直接写中文
const KEEP = ['lang="zh-CN">中文<', 'console.error(`words.js', "'一二三四五六'.indexOf"]; // 换语言的按钮两种语言都写自己的名字；给写代码的人看的；认年级用的
for (const [f, s] of Object.entries(src)) bare(s).split('\n').forEach((l, i) => { if (KEEP.some((k) => l.includes(k))) return; const m = /[^\s'"`<>]*[\u4e00-\u9fff][^'"`<>]*/.exec(l); if (m) no(`${f}:${i + 1} 直接写了中文「${m[0].slice(0, 40)}」，要放进 words.js`); });
if (/style="/.test(bare(all))) no('页面里写了 style="…"，安全设置会拦');
// 5. 服务器回给页面的中文都有英文
globalThis.localStorage = { getItem: (k) => (k === 'gg-adm-lang' ? 'en' : null), setItem() {} }; const { srv } = await import('../admin/public/core.js');
const SERVER = ['admin/server.js', 'admin/auth.js', 'admin/mail.js', 'admin/bill.js', 'families.js', 'ai-hub.js']; let n = 0; const NOT = ['太大', '忙', '样子不对', '这个家庭停用了，要用的话找管理员', '家庭密钥到期了，找管理员续一下。记录都还在']; // 前三句页面不显示，后两句是回给孩子设备的
for (const f of SERVER) {
  const s = bare(fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')); const out = new Set();
  for (const m of s.matchAll(/(?:error|why|note|name|say)\s*[:=]\s*(['`])((?:(?!\1).)*[\u4e00-\u9fff](?:(?!\1).)*)\1/g)) out.add(m[2]);
  for (const m of s.matchAll(/(?:no|fail|bad|err|Error|oops)\((?:\d+,\s*)?(['`])((?:(?!\1).)*[\u4e00-\u9fff](?:(?!\1).)*)\1/g)) out.add(m[2]);
  for (const x of out) { const one = x.replace(/\$\{[^}]*\}/g, '7'); n++; if (ZH.test(srv(one)) && !ACTS[x] && !NOT.includes(x)) no(`${f} 回的「${x}」没有英文`); }
}
const sv = fs.readFileSync(new URL('../admin/server.js', import.meta.url), 'utf8');
for (const m of [...sv.matchAll(/audit\(req, (?:[^'(]*\? )?'([^']+)'(?: : '([^']+)')?/g)].flatMap((x) => [x[1], x[2]]).concat([...sv.matchAll(/_SAY = \{([^}]*)\}/g)].flatMap((x) => [...x[1].matchAll(/'([^']*[\u4e00-\u9fff][^']*)'/g)].map((y) => y[1])))) if (m && ZH.test(m) && !ACTS[m]) no(`操作记录「${m}」没有英文`);

if (bad.length) { console.log(bad.map((x) => `✗ ${x}`).join('\n')); process.exit(1); }
console.log(`✓ 后台文字：${Object.keys(W).length} 句中英文对得上，服务器的 ${n} 句都有英文（对照表 ${SRV.length} 条）`);
