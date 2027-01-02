// Wiki 的文章和玩法数据（2026-12-26，scripts/wiki.mjs 用）：docs/wiki/*.md → 网页；小游戏的关数、Boss、装备、限定植物、音乐、图从游戏代码里读
// 文章怎么写见 docs/wiki/写法.md
import fs from 'node:fs';
import path from 'node:path'; import { PASSIVE as PAS, pasOfCls } from '../public/js/dun/pas.js';
// 文章里写 @PAS:sword@，换成这个职业八样被动的表（数字从代码现读，调了不用改文章）
const say = (p, l) => `${p.say(l)}${p.more ? `。${p.more(l)}` : ''}`; const pasTable = (c) => ['| 几级学 | 名字 | 有什么用 | 学 1 级 | 学满 5 级 |', '| --- | --- | --- | --- | --- |', ...pasOfCls(c).map((k) => { const p = PAS[k]; return `| ${p.at0} | ${p.n} | ${p.d} | ${say(p, 1)} | ${say(p, 5)} |`; })].join('\n');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 只认写法.md 里说的那几样；图片地址里的 @SP@ 是素材、@SH@ 是截图，网页打开时再换成真的
export function markdown(src, img) {
  const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((#\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
  const L = src.replace(/\r/g, '').split('\n'); const out = []; const toc = []; let i = 0;
  const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()));
  while (i < L.length) {
    const l = L[i]; let m;
    if (!l.trim()) { i++; continue; }
    if ((m = /^(#{2,4}) +(.+)/.exec(l))) { const n = m[1].length; if (n === 2) toc.push(m[2].trim()); out.push(`<h${n}${n === 2 ? ` id="t${toc.length}"` : ''}>${inline(m[2])}</h${n}>`); i++; continue; }
    if (/^!\[/.test(l.trim())) { const pics = []; while (i < L.length && /^!\[/.test(L[i].trim())) { for (const x of L[i].matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)) { const u = img(x[2]); if (u) pics.push(`<figure><a href="${esc(u.url)}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(u.url)}" alt="${esc(x[1])}"></a>${x[1] ? `<figcaption>${inline(x[1])}</figcaption>` : ''}</figure>`); } i++; } if (pics.length) out.push(`<div class="figs n${Math.min(4, pics.length)}">${pics.join('')}</div>`); continue; }
    if (/^\|/.test(l.trim()) && /^\|?[\s:|-]+\|?$/.test((L[i + 1] || '').trim())) { const head = cells(l); i += 2; const rows = []; while (i < L.length && /^\|/.test(L[i].trim())) rows.push(cells(L[i++])); out.push(`<div class="scroll"><table><tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`); continue; }
    if (/^> ?/.test(l)) { const t = []; while (i < L.length && /^>/.test(L[i])) t.push(L[i++].replace(/^> ?/, '')); out.push(`<div class="note">${t.filter(Boolean).map((x) => `<p>${inline(x)}</p>`).join('')}</div>`); continue; }
    if (/^```/.test(l)) { const t = []; i++; while (i < L.length && !/^```/.test(L[i])) t.push(L[i++]); i++; out.push(`<pre><code>${esc(t.join('\n'))}</code></pre>`); continue; }
    if (/^\s*([-*]|\d+\.) +/.test(l)) {
      const root = /^\s*\d/.test(l) ? 'ol' : 'ul'; const items = [];
      while (i < L.length && (/^\s*([-*]|\d+\.) +/.test(L[i]) || (/^\s{2,}\S/.test(L[i]) && items.length))) { const x = /^(\s*)(?:[-*]|\d+\.) +(.*)/.exec(L[i]); if (!x) items[items.length - 1].t += ' ' + L[i].trim(); else if (x[1].length >= 2 && items.length) items[items.length - 1].sub.push(x[2]); else items.push({ t: x[2], sub: [] }); i++; }
      out.push(`<${root}>${items.map((x) => `<li>${inline(x.t)}${x.sub.length ? `<ul>${x.sub.map((s) => `<li>${inline(s)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</${root}>`); continue;
    }
    const t = [l.trim()]; i++; while (i < L.length && L[i].trim() && !/^(#{2,4} |!\[|\||>|```|\s*([-*]|\d+\.) )/.test(L[i])) t.push(L[i++].trim());
    out.push(`<p>${inline(t.join(''))}</p>`);
  }
  return { html: out.join('\n'), toc };
}
const plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&(amp|lt|gt|quot);/g, (_, c) => ({ amp: '&', lt: '<', gt: '>', quot: '"' }[c])).replace(/\s+/g, ' ').trim();

// ctx：{ m 后台跑起来的游戏, ROOT, OUT, has 有哪些图 }
export function guide({ m, ROOT, OUT, has }) {
  const DIR = `${ROOT}docs/wiki/`; const T = `${ROOT}scripts/mini-test/out/`; const miss = [];
  const BAN = /^(land|bank)\/|二维码/; // 这些截图里有孩子的真名或二维码，不能放进来
  const copy = (from, to) => { try { fs.copyFileSync(from, `${OUT}shots/${to}`); return true; } catch { return false; } };
  const imgOf = (at) => (u) => {
    if (u.startsWith('shot:')) { const k = u.slice(5); if (['全解锁', '平常'].some((v) => copy(`${T}ui/${v}-${k}.jpg`, `ui_${k}.jpg`))) return { url: `@SH@ui_${k}.jpg` }; miss.push(`${at}：没有截图 ${u}`); return null; }
    if (u.startsWith('out:')) { const k = u.slice(4); if (BAN.test(k)) { miss.push(`${at}：不能用 ${u}`); return null; } const to = `out_${k.replace(/[/\\]/g, '_')}`; if (copy(T + k, to)) return { url: `@SH@${encodeURIComponent(to)}` }; miss.push(`${at}：没有 ${u}`); return null; }
    if (u.startsWith('doc:')) { const k = u.slice(4); const to = `doc_${k}`; if (copy(`${ROOT}docs/design/${k}`, to)) return { url: `@SH@${encodeURIComponent(to)}` }; miss.push(`${at}：没有 ${u}`); return null; }
    if (has.has(u)) return { url: `@SP@${u}` }; miss.push(`${at}：没有素材 ${u}`); return null;
  };
  const read = (f) => { const s = fs.readFileSync(f, 'utf8'); const x = /^---\n([\s\S]*?)\n---\n/.exec(s); const meta = {}; if (x) for (const l of x[1].split('\n')) { const y = /^(\w+): *(.*)$/.exec(l); if (y) meta[y[1]] = y[2].trim(); } return { meta, body: (x ? s.slice(x[0].length) : s).replace(/^@PAS:(\w+)@$/gm, (_, c) => pasTable(c)) }; };
  const ls = (d) => { try { return fs.readdirSync(d); } catch { return []; } };
  const docs = {};
  for (const f of ls(DIR).filter((x) => x.endsWith('.md') && x !== '写法.md')) {
    const k = f.slice(0, -3); const { meta, body } = read(DIR + f); const { html, toc } = markdown(body, imgOf(k));
    if (!meta.sec || !meta.title) miss.push(`${k}：开头缺 sec 或 title`); if (meta.cover && !has.has(meta.cover)) { miss.push(`${k}：封面没有 ${meta.cover}`); delete meta.cover; }
    docs[k] = { ...meta, html, toc, text: plain(html) };
  }

  // ---------- 小游戏 ----------
  const P = (f) => m.load(`play/lib/${f}`); const R = P('rules.js'); const { artOf } = P('art.js'); const { GEAR } = P('gear.js'); const B = P('bosses.js'); const { TUNE, SE } = P('tune.js'); const D = m.load('web/data.js');
  const reg = P('plane-lv.js').REG; const runDef = P('run-boss.js').defOf; const strip = (u) => u.replace(/^\/sprites\//, '').replace(/\?.*/, '');
  const AU = `${ROOT}public/audio/play/`; const au = new Set([...ls(AU), ...ls(`${AU}bgm`).map((f) => `bgm/${f}`)]);
  const games = R.GAMES.map((g) => {
    const f = `${DIR}games/${g.key}.md`; let art = { html: '', toc: [] }; if (fs.existsSync(f)) art = markdown(read(f).body, imgOf(`games/${g.key}`)); else miss.push(`小游戏 ${g.key} 还没写`);
    const bosses = []; if (g.boss) for (let lv = g.boss; lv <= g.levels; lv += g.boss) { const b = g.key === 'plane' ? { n: reg[Math.floor((lv - 1) / 5)].end.n } : g.key === 'run' ? runDef(lv) : B.bossAt(g.key, lv); if (b) bosses.push({ lv, n: b.n, img: (b.img || []).slice(0, 1).map((x) => `zombies/boss_${x}.webp`).find((x) => has.has(x)) || null }); }
    const x = GEAR[g.key]; const kinds = x?.kinds.map((c) => ({ n: c.n, max: c.max || 0, list: c.list.map((i) => ({ n: i.n, say: i.say || '', sk: i.sk || '', how: i.cost ? `${i.cost} 张图纸` : i.need ? `过第 ${i.need} 关送` : '一开始就有', img: [i.art && typeof i.art === 'string' && `play/${i.art}.webp`, i.img && typeof i.img === 'string' && (i.img.includes('/') ? `${i.img}.webp` : `plants/${i.img}.webp`)].find((p) => p && has.has(p)) || null })) }));
    const files = [...new Set([`play/${g.key}.webp`, ...artOf(g.key).map(strip)])].filter((p) => has.has(p));
    const se = [...au].filter((p) => !p.startsWith('bgm/') && p.startsWith(`${g.key === 'slice' ? 'sl' : g.key}_`)).sort();
    return { k: g.key, name: g.name, sub: g.sub, cat: g.cat, need: g.need, per: g.per, levels: g.levels, zones: g.zones || [], every: g.boss || 0, two: !!g.two, keep: !!g.keep, from: g.from || 0, bosses, room: x?.room || '', part: x?.part || '', kinds: kinds || [],
      plants: D.GAME_PLANTS.filter((p) => p.game === g.key).map((p) => ({ k: p.key, name: p.name, lv: p.lv, n: p.n, rar: p.rarity })), songs: Object.keys(TUNE[g.key] || []).map((_, i, a) => [i === 3 && a.length === 4 ? '大 Boss 的曲子' : `第 ${i + 1} 首`, `play/bgm/${g.key}_${i === 3 ? 'b' : i + 1}.mp3`]).filter(([, p]) => au.has(p.slice(5))), se: se.map((p) => `play/${p}`), files, html: art.html, toc: art.toc, text: plain(art.html) };
  });

  // ---------- 素材玩法：元素、羁绊、打法、皮肤本事、怪的本事 ----------
  const Tr = m.load('web/traits.js'); const Ba = m.load('web/battle.js'); const Fo = m.load('web/foes.js'); const Fx = m.load('learn/lib/foetext.js'); const Mo = m.load('web/monsters.js'); const A = m.load('web/art.js');
  const own = Object.keys(D.PLANTS).filter((k) => has.has(`plants/${k}.webp`));
  const el = Object.entries(Tr.ELEMENTS).filter(([k]) => k !== 'none').map(([k, e]) => ({ k, name: e.name, color: e.dark, desc: e.desc, l: own.filter((p) => Tr.elementsOf(p).includes(k)) }));
  const none = own.filter((p) => Tr.elementsOf(p)[0] === 'none');
  const roles = {}; for (const p of own) { const r = Ba.roleOf(p); const b = Object.keys(Ba.ROLES).find((x) => Ba.ROLES[x] === r); (roles[b] ||= { k: b, name: r.name, desc: r.desc, l: [] }).l.push([p, Ba.roleText(p).name, Ba.roleText(p).desc]); }
  const foeName = Object.fromEntries(Object.values(Mo.MOBS).map((x) => [x.key, x.name]));
  const by = (o) => { const r = {}; for (const [f, v] of Object.entries(o)) for (const s of [].concat(v)) (r[s] ||= []).push(foeName[f] || f); return r; };
  const sk = by(Fo.MOB_SKILL_OF); const tr = by(Fo.MOB_TRAIT_OF); const af = by(Fo.MOB_AFFIX_OF);
  const row = (o, who) => Object.entries(o).map(([k, v]) => ({ name: v.name, desc: v.desc, color: v.color, who: who?.[k] || [] }));
  const themes = Object.entries(D.SKIN_THEMES).map(([k, t]) => ({ k, ...t, l: D.SKINS.filter((s) => s.theme === k).map((s) => ({ k: s.key, name: s.name, desc: s.desc || '', price: s.price, own: A.SKIN_OWNER[s.key] || s.own, imgs: ['idle', 'breath'].map((x) => `skins/${s.key}_${A.SKIN_OWNER[s.key] || s.own}_${x}.webp`).filter((p) => has.has(p)) })) }));
  const groups = {}; for (const s of A.plantSkins.values()) (groups[s.group] ||= { ...s.themeDef, like: D.SKIN_THEMES[s.theme].name, cover: `cards/stage_sample_${s.key}.webp`, l: [] }).l.push({ k: s.key, name: s.name, desc: s.desc, act: s.action, price: s.price, gift: s.gift, limited: !!s.limited, own: s.plant, imgs: ['idle', 'breath'].map((x) => `skins/${s.key}_${s.plant}_${x}.webp`).filter((p) => has.has(p)) });
  return { docs, games, miss, kb: { closet: Object.values(groups), el, none, bonds: Tr.BONDS.map((b) => ({ name: b.name, desc: b.desc, how: b.how })), power: Tr.ELEMENT_POWER, roles: Object.values(roles), affix: row(Fo.AFFIXES, af), skill: row(Fx.MOB_SKILLS, sk), trait: row(Fx.MOB_TRAITS, tr), bskill: row(Fx.BOSS_SKILLS), themes } };
}
