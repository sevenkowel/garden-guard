// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 中文读题（2026-12-08，学习加强第 2 步）：一、二年级的孩子不认字也能自己做题
// 题目是程序拼出来的，不能整句预先录好，所以拆成「一段段文字 + 数字」：
//   文字段（两个标点 / 数字之间的中文）用 scripts/gen-voice-zh.mjs 预先生成，文件名是这段文字的哈希；
//   数字 0～1000 每个一条，更大的数按「几万 + 几千 + 几百几十几」拼起来读；小数读「几点几几」
// 都放在服务器 /sprites/voice/zh/（和英语读音一样，不占小程序包）。生成过哪些段记在 zh-voice-list.js
// 有一段没生成过：网页版用浏览器自带的朗读（speechSynthesis），小程序里就不读（不读半句）
import { ZH_LIST } from './zh-voice-list.js';

const have = new Set(ZH_LIST ? ZH_LIST.split(' ') : []);
// 文字段的文件名：FNV-1a 32 位哈希，36 进制
export function zhKey(text) {
  let h = 0x811c9dc5;
  for (const ch of text) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}
const SYM = [[/[+＋]/g, '加'], [/[−\-－]/g, '减'], [/[×＊*]/g, '乘'], [/÷/g, '除以'], [/[=＝]/g, '等于'], [/○/g, '圈'], [/[□_＿]+|（\s*）|\(\s*\)/g, '方框'], [/>/g, '大于'], [/</g, '小于'], [/%/g, '百分之']];
// 题目 HTML → 要读的纯文字：去掉标签和按钮（英语听力按钮、拼音小字不读），符号换成中文读法
export function zhPlain(html) {
  let s = String(html)
    .replace(/<button[\s\S]*?<\/button>/g, '')
    .replace(/<rt>[\s\S]*?<\/rt>|<small>[\s\S]*?<\/small>/g, '')
    .replace(/<br\s*\/?>/g, '，')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
  for (const [re, w] of SYM) s = s.replace(re, w);
  return s;
}
const isZh = (s) => /[一-龥]/.test(s);
// 读一个数要哪几条：0～1000 整条；更大的拆开；小数点后一位一位读
export function numParts(str) {
  const [int, frac] = String(str).split('.');
  const out = [];
  const small = (n) => { // 1～9999
    if (n <= 1000) return [`n${n}`];
    const q = Math.floor(n / 1000); const r = n % 1000;
    return [`n${q}`, 'u千', ...(r ? [...(r < 100 ? ['n0'] : []), `n${r}`] : [])];
  };
  const n = Number(int);
  if (!Number.isFinite(n) || n > 99999999) return null;
  if (n <= 9999) out.push(...small(n));
  else {
    const w = Math.floor(n / 10000); const r = n % 10000;
    out.push(...small(w), 'u万', ...(r ? [...(r < 1000 ? ['n0'] : []), ...small(r)] : []));
  }
  if (frac) { out.push('u点'); for (const c of frac) out.push(`n${c}`); }
  return out;
}
// 拆成要读的段：文字段（中文）和数字段；只剩标点、英文、拼音的段不读
export function zhSegments(html) {
  const s = zhPlain(html);
  const out = [];
  for (const part of s.split(/(\d+(?:\.\d+)?)/)) {
    if (!part) continue;
    if (/^\d/.test(part)) { const p = numParts(part); if (p) out.push(...p.map((k) => ({ k }))); continue; }
    for (const t of part.split(/[，。？！、：；,.!?:;（）()「」“”《》『』…—\s~～·]+/)) {
      const c = t.replace(/[a-zA-Zāáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜü']/g, '').trim();
      if (c && isZh(c)) out.push({ t: c, k: `t${zhKey(c)}` });
    }
  }
  return out;
}
// 能不能全部用录好的读：能就返回一串地址，不能返回 null
export const ZH_BASE = '/sprites/voice/zh/';
export function zhUrls(html) {
  const segs = zhSegments(html);
  if (!segs.length) return null;
  for (const x of segs) if (!have.has(x.k)) return null;
  return segs.map((x) => `${ZH_BASE}${x.k}.m4a`);
}
// 这道题有没有中文要读
export const zhHasText = (html) => zhSegments(html).some((x) => x.t);
// 生成脚本用：这道题要录的文字段
export const zhTexts = (html) => zhSegments(html).filter((x) => x.t).map((x) => x.t);
