// 小园丁 Wiki（2026-12-25 素材库，12-26 加了使用说明、功能、小游戏、素材玩法、规范）：node scripts/wiki.mjs（约 5 秒）→ public/_mock/wiki/index.html，双击就能开
// 文章在 docs/wiki/*.md（写法见 docs/wiki/写法.md），由 scripts/wiki-docs.mjs 读；发到外网：./deploy/wiki.sh
// 自动收 public/sprites/ 里的全部图，植物、怪物、招式的名字从游戏代码里读；评审结论在 scripts/wiki-review.mjs，设计规范和页面在 scripts/wiki-page.html
// 动效（普攻、大招）另外录：node scripts/wiki-clips.mjs；页面截图用 check-ui.mjs --shots 存的那一批。这个文件夹不进仓库
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { boot, testState } from './mini-test/bg-lib.mjs';
import { RULES, CLIPS, BATCH, PLAN } from './wiki-review.mjs';
import { guide } from './wiki-docs.mjs'; import { dunData } from './wiki-dun-read.mjs'; import { lobbyData } from './wiki-games.mjs'; import { studyData } from './wiki-study.mjs';
const GPD = Object.fromEntries((fs.readFileSync(new URL('../public/js/learn/mv-text.js', import.meta.url), 'utf8').split('for (const l of `')[1] || '').split('`')[0].split('\n').map((l) => { const [k, d] = l.split('|'); return [`gp_${k}`, d]; })); // 小游戏限定植物的一句介绍在分包里

const ROOT = fileURLToPath(new URL('../', import.meta.url)); const SP = `${ROOT}public/sprites/`; const OUT = `${ROOT}public/_mock/wiki/`;
fs.mkdirSync(`${OUT}shots`, { recursive: true });
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd: ROOT, maxBuffer: 1 << 28 }).toString();

const m = await boot({ storage: testState() }); for (const e of ['uncaughtException', 'unhandledRejection']) process.removeAllListeners(e); /* 自测环境会把报错收走：不去掉的话，出了错不说话，看着像卡死（12-28） */ await m.load('web/store.js').loadWardrobe(); const closet = m.load('web/art.js').plantSkins; // 专属衣橱在分包里，要先装上才读得到
// ---------- 每张图：大小、日期、谁画的、结论 ----------
const dates = {}; let cur = '';
for (const l of git('log', '--format=@%cs', '--name-only', '--relative', '--', 'public/sprites').split('\n')) { if (l[0] === '@') cur = l.slice(1); else if (l && !dates[l]) dates[l] = cur; }
const fresh = new Set(git('status', '--porcelain', '-uall', '--', 'public/sprites').split('\n').map((l) => l.slice(3).replace(/^"|"$/g, '')).filter(Boolean).map((p) => p.slice(p.indexOf('public/sprites/'))));
const day = (t) => new Date(t).toLocaleDateString('sv-SE');
function size(b) { // 只读 webp、png 文件头
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  const t = b.toString('latin1', 12, 16);
  if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (t === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  return [0, 0];
}
const maker = (p, d) => { // 12-22 以后的图是 codex 画的；几类用现成图拼的单独算
  if (p.startsWith('howto/')) return 'mix';
  if (d < '2026-12-22') return 'old';
  if (p.startsWith('raid/') && !p.startsWith('raid/walk_') && d === '2026-12-22' && !fs.existsSync(`${ROOT}art-inbox/2026-12-22-walk/${path.basename(p, '.webp')}.png`)) return 'old';
  return /^(ui|cards|icons|battle|base)\//.test(p) ? 'mix' : 'codex';
};
const files = walk(SP).filter((f) => /\.(webp|png)$/.test(f) && !/\/_next\//.test(f)).map((f) => {
  const p = f.slice(SP.length); const b = fs.readFileSync(f); const g = `public/sprites/${p}`; const d = fresh.has(g) || !dates[g] ? day(fs.statSync(f).mtime) : dates[g];
  const [w, h] = size(b); const r = RULES.find((x) => x[0].test(p) && !(x[1] === 'redo' && d >= '2026-12-25')); const o = { p, w, h, kb: Math.round(b.length / 102.4) / 10, d, m: maker(p, d) };
  if (r) { o.st = r[1]; o.b = r[2]; o.why = r[3]; } return o;
}).sort((a, b) => (a.p < b.p ? -1 : 1));
const has = new Set(files.map((f) => f.p)); const pic = (p) => (has.has(p) ? p : null);
for (const f of files) { const k = /^skins\/(\w+)\.webp$/.exec(f.p)?.[1]; if (k && m.load('web/art.js').isCharSkin(k)) Object.assign(f, { st: 'dead', b: 0, why: '旧系列皮肤的小人，已经换成「植物穿衣服」' }); }

// ---------- 从游戏代码里读名字 ----------
const D = m.load('web/data.js'); const B = m.load('web/battle.js'); const M = m.load('web/monsters.js'); const F = m.load('web/foes.js'); const A = m.load('web/art.js'); const { ULTS } = m.load('learn/lib/ult-info.js');
const clip = (id, n = 24) => (fs.existsSync(`${OUT}clips/${id}.webp`) ? { id, n } : null);
const ownSkins = {}; for (const [s, k] of Object.entries(A.SKIN_OWNER)) (ownSkins[k] ||= []).push(s);
const skinName = Object.fromEntries([...D.SKINS, ...closet.values()].map((s) => [s.key, s.name]));
const plants = Object.entries(D.PLANTS).filter(([k]) => has.has(`plants/${k}.webp`)).map(([k, v]) => {
  const r = B.roleText(k) || {}; const u = ULTS[k];
  return { k, name: v.name, rar: v.rarity, desc: v.desc || GPD[k], img: `plants/${k}.webp`, way: r.name, tip: r.desc || r.tip, atk: clip(`atk_${k}`),
    aw: pic(`awaken/${k}_a.webp`) && [`awaken/${k}_a.webp`, `awaken/${k}_b.webp`], ult: u && { name: u[0], tip: u[1], img: pic(`awaken/ult_${k}.webp`), clip: clip(`ult_${k}`) },
    skins: (ownSkins[k] || []).map((s) => ({ k: s, name: skinName[s] || s, imgs: ['idle', 'charge', 'breath'].map((x) => pic(`skins/${s}_${k}_${x}.webp`)).filter(Boolean) })).filter((s) => s.imgs.length) };
});
const foes = []; const foe = (id, name, group, imgs, note = '') => { imgs = imgs.filter((x) => x && has.has(x)); if (imgs.length && !foes.some((f) => f.id === id)) foes.push({ id, name, group, imgs, note }); };
const ab = (n) => [`zombies/${n}_a.webp`, `zombies/${n}_b.webp`];
for (const [k, z] of Object.entries(D.ZTYPES)) if (!z.mode) foe(k, z.name, '花园怪物', [`battle/zombie_${k}.webp`, `zombies/zombie_${k}.webp`]);
for (const [k, a] of Object.entries(D.ADV2)) {
  const g = k.startsWith('hard') ? '冒险 · 困难' : '冒险 · 噩梦';
  for (const t of a.z.split(' ')) foe(t, D.ZTYPES[t].name, g, ab(`mon_${t}`), a.name); foe(a.boss, a.bossName, g, ab(`boss_${a.boss}`), `${a.name} · Boss`);
}
for (const v of Object.values(M.MOBS)) { const local = Object.entries(M.LOCAL_MOBS).some(([, l]) => l.some(([k]) => k === v.key)); foe(v.key, v.name, local ? '对战地头怪' : '地下城小怪', [`dungeon/mob_${v.key}.webp`], [F.AFFIXES[F.MOB_AFFIX_OF[v.key]?.[0]]?.name].filter(Boolean).join('')); }
for (const v of Object.values(M.MOB_BOSSES)) foe(`dg_${v.key}`, v.name, '地下城 Boss', [v.img.replace(/^\/sprites\//, '').replace(/\?.*/, '')], v.themeName);
for (const l of D.LEVELS) if (l.boss?.look) foe(`boss_${l.boss.look}`, l.boss.name, '冒险 Boss（普通）', [`zombies/boss_${l.boss.look}.webp`], '');
for (const l of Object.values(D.BOSS_VARIANTS)) for (const v of l) foe(`boss_${v.look}`, v.name, '每周 Boss', [`zombies/boss_${v.look}.webp`]);
for (const z of D.ZOMBIES) foe(`habit_${z.key}`, z.zombie, '坏习惯', [`zombies/habit_${z.key}.webp`], z.label);
const known = new Set(foes.flatMap((f) => f.imgs)); // 没对上名字的也列出来，别漏
for (const f of files) if (/^battle\/zombie_|^zombies\/|^dungeon\/(mob|boss)_/.test(f.p) && !known.has(f.p) && !f.p.endsWith('_b.webp')) foe(path.basename(f.p, '.webp'), path.basename(f.p, '.webp'), '还没对上名字', [f.p, f.p.replace('_a.webp', '_b.webp')].filter((x, i, l) => l.indexOf(x) === i));
const moves = Object.entries(D.MOVES).map(([k, v]) => ({ k, name: v.name, shot: v.shot, how: v.how || v.hint || '', pic: v.pic ? pic(`battle/fx_${v.pic}.webp`) : null }));
const worlds = Object.fromEntries((Array.isArray(D.WORLDS) ? D.WORLDS : Object.values(D.WORLDS)).map((w) => [w.key, w.name]));
const medals = Object.fromEntries(D.BADGES.map((b) => [b.key, b.name]));

// ---------- 页面截图：有就拷一份 ----------
const copy = (from, to) => { try { fs.copyFileSync(from, `${OUT}shots/${to}`); return to; } catch { return null; } };
const ls = (d) => { try { return fs.readdirSync(d); } catch { return []; } };
const T = `${ROOT}scripts/mini-test/out/`;
const pages = ls(`${T}ui`).filter((f) => f.startsWith('全解锁-')).map((f) => ({ k: f.slice(4, -4), f: copy(`${T}ui/${f}`, `ui_${f.slice(4)}`) }));
const adv = ls(`${T}adv2`).filter((f) => f.endsWith('.jpg')).map((f) => ({ k: f.slice(0, -4), f: copy(`${T}adv2/${f}`, `adv_${f}`) }));
const css = fs.readFileSync(`${ROOT}public/styles.css`, 'utf8'); const vars = {}; for (const b of css.matchAll(/:root *\{([^}]*)\}/g)) for (const v of b[1].matchAll(/--([\w-]+): *([^;]+);/g)) vars[v[1]] = v[2].trim();

// ---------- 卡片：wiki-cards.mjs 拍的 ----------
const json = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
const ORDER = ['植物卡', '小卡', '怪物卡', '实验室', '每日对战', '地下城', '商店', '勋章卡', '头像框'];
const cards = Object.values(json(`${OUT}cards/index.json`)).flat().sort((a, b) => ORDER.findIndex((x) => a.group.startsWith(x)) - ORDER.findIndex((x) => b.group.startsWith(x)));

// ---------- 声音：台词的字从 index.json 读（录音时用的就是它），再和代码里的台词对一遍 ----------
const V = `${SP}voice/`; const Ln = m.load('learn/lib/lines.js'); const Cs = m.load('learn/lib/camsay.js'); const kb = (f) => Math.round(fs.statSync(f).size / 102.4) / 10;
const vi = { ...json(`${V}line/index.json`), ...json(`${V}samples/index.json`) }; const said = {}; const noRec = []; const reworded = [];
const lines = []; const KIND = { in: '出场', ult: '大招', win: '胜利', half: '半血', sk: '放技能' };
const foeOf = (pre, k) => (pre === 'm_' ? [k.replace(/^adv_/, ''), k] : [`boss_${k}`, `dg_${k}`, k]).find((id) => foes.some((f) => f.id === id));
for (const [t, pre, src] of [['植物', '', Ln.PLANT_LINES], ['皮肤', 's_', m.load('learn/lib/skin-lines.js').SKIN_LINES], ['皮肤', 's_', Object.fromEntries(closet)], ['Boss', 'b_', Ln.BOSS_LINES], ['小怪', 'm_', Ln.MOB_LINES]]) for (const [k, o] of Object.entries(src)) {
  const sk = pre === 's_' && (closet.get(k) || D.SKINS.find((s) => s.key === k)); const dir = pre === 's_' && closet.has(k) ? 'samples' : 'line'; const id = sk ? m.load('web/art.js').SKIN_OWNER[k] : pre ? foeOf(pre, k) : k; const l = []; let who = null;
  for (const [kind, arr] of Object.entries(o)) if (Array.isArray(arr)) arr.forEach((text, i) => {
    const f = Ln.voiceFile(`${pre}${k}_${kind}${i}`); const x = vi[f]?.split('|'); const ok = fs.existsSync(`${V}${dir}/${f}.mp3`); said[f] = 1;
    if (!ok) noRec.push(`${f}：${text}`); else if (x && !vi[f].replace(/\[\w+\]/g, '').includes(text)) reworded.push(`${f}：${text}`);
    if (x) who ||= [x[0].replace(/^multi_(fe)?male_|_v3_uranus_bigtts$/g, ''), x[3]]; l.push([f, text, KIND[kind] || kind, ok ? 1 : 0, ...(dir === 'line' ? [] : [dir])]);
  });
  lines.push({ t, k, id: id || '', name: sk ? sk.name : pre ? foes.find((f) => f.id === id)?.name || k : D.PLANTS[k]?.name || k, who, l });
}
const orphan = Object.keys(vi).filter((f) => !said[f]);
const ci = json(`${V}cam/index.json`); const cam = [...Object.entries(Cs.CAM_LINES), ...Object.entries(Cs.COACH_LINES)].map(([k, t]) => [k, t, fs.existsSync(`${V}cam/${k}.mp3`) ? 1 : 0, Cs.CAM_LINES[k] ? 1 : 0]);
const read = (d) => Object.entries(json(`${V}${d}/index.json`)).filter(([f]) => fs.existsSync(`${V}${d}/${f}`)).map(([f, v]) => [f, v.split('|').pop()]);
const AU = `${ROOT}public/audio/`; const snd = fs.readFileSync(`${ROOT}public/js/sound.js`, 'utf8'); const FILES = new Function(`return ${/const FILES = (\{[\s\S]*?\n\});/.exec(snd)[1]}`)();
const useOf = {}; for (const [k, l] of Object.entries(FILES)) for (const f of l) useOf[f] = k;
const songs = new Function(`return ${/const \w+ = (\{\n(?:  \/\/.*\n)*  meadow:[\s\S]*?\n\});/.exec(fs.readFileSync(`${ROOT}scripts/gen-bgm.mjs`, 'utf8'))?.[1] || '{}'}`)();
const audio = walk(AU).filter((f) => /\.(mp3|m4a|ogg)$/.test(f)).map((f) => { const p = f.slice(AU.length); const b = /^bgm\/(\w+)/.exec(p)?.[1]; return { p, kb: kb(f), use: b || p === 'bgm.mp3' ? 'bgm' : useOf[p] || '', song: b ? songs[b] : null }; });
const { TUNE, SE } = m.load('play/lib/tune.js'); const { GAMES } = m.load('play/lib/rules.js');
for (const a of audio) { const x = /^play\/(?:bgm\/)?([a-z]+\d?)_(.+)\.mp3$/.exec(a.p); if (!x || a.use) continue; const k = x[1] === 'sl' ? 'slice' : x[1]; const g = GAMES.find((y) => y.key === k); if (g && (TUNE[k] || SE[k])) { a.use = a.p.includes('/bgm/') ? 'gbgm' : 'gse'; a.game = k; a.gname = g.name; } }
const spare = audio.filter((a) => !a.use).length;

// ---------- 字体、应用图标、代码画的小图标 ----------
const fonts = [`${ROOT}public/fonts/`, `${SP}fonts/`].flatMap((d) => walk(d).filter((f) => f.endsWith('.woff2')).map((f) => ({ p: f.slice(`${ROOT}public/`.length), kb: kb(f) })));
const app = fs.readdirSync(`${ROOT}public`).filter((f) => /\.(png|svg|ico)$/.test(f)).map((p) => ({ p, kb: kb(`${ROOT}public/${p}`) }));
const art = fs.readFileSync(`${ROOT}public/js/art.js`, 'utf8'); const ico = art.slice(art.indexOf('const ICO = {'), art.indexOf('const UI_IMG = {'));
const drawn = [...ico.matchAll(/^ {2}(\w+): `/gm)].map((x) => x[1]).filter((k) => !A.uiImgUrl(k) && k !== 'star').map((k) => [k, A.uiIcon(k, 48)]);
// 收齐了没有：public 里每一种文件都要有地方放
const left = walk(`${ROOT}public/`).filter((f) => !/\/sprites\/.*\.png$|\/_mock\/|\/js\/|\/vendor\/|\.DS_Store|\.(webp|mp3|m4a|ogg|woff2|css|html|md|txt|json|webmanifest)$|\/(sw|door)\.js$/.test(f) && !app.some((a) => f.endsWith(`/${a.p}`))).map((f) => f.slice(ROOT.length));

const G = guide({ m, ROOT, OUT, has });
const LB = await lobbyData({ m, D, M, OUT, ROOT, files, foes, plants, games: G.games, audio, songs, pages, kb: G.kb });
const data = { study: await studyData({ ROOT, OUT }), lobby: LB.lobby, mini: LB.mini, docs: G.docs, games: G.games, kb: G.kb, at: new Date().toLocaleString('sv-SE').slice(0, 16), files, plants, foes, moves, worlds, medals, pages, adv, vars, batch: BATCH, plan: PLAN, clips: CLIPS, cards, lines, cam, en: read('en'), zh: read('zh'), audio, fonts, app, drawn, dun: { ...dunData({ ROOT, OUT }), shots: Object.fromEntries(fs.readdirSync(`${OUT}shots`).filter((f) => /^dun_\w+\.jpg$/.test(f)).map((f) => [f.slice(4, -4), f])) } };
fs.writeFileSync(`${OUT}data.js`, `window.W = ${JSON.stringify(data)};\n`); fs.copyFileSync(new URL('./wiki-page.html', import.meta.url), `${OUT}index.html`);
const n = (f) => files.filter(f).length;
console.log(`${files.length} 张图（codex ${n((f) => f.m === 'codex')}，更早的 ${n((f) => f.m === 'old')}，后期拼的 ${n((f) => f.m === 'mix')}），植物 ${plants.length}，怪物 ${foes.length}，普攻动效 ${plants.filter((p) => p.atk).length}，大招动效 ${plants.filter((p) => p.ult?.clip).length}`);
console.log(Object.entries(BATCH).map(([b, t]) => `${t} ${n((f) => String(f.b) === b)}`).join('，'), `，没人用 ${n((f) => f.st === 'dead')}`);
console.log(Object.entries(foes.reduce((a, f) => ({ ...a, [f.group]: (a[f.group] || 0) + 1 }), {})).map((x) => x.join(' ')).join('，'));
console.log(`卡片 ${cards.length}，台词 ${lines.reduce((a, x) => a + x.l.length, 0)} 句（没录音 ${noRec.length}，录音和字对不上 ${reworded.length}，多出来的录音 ${orphan.length}），教练 ${cam.length}（没录音 ${cam.filter((c) => !c[2]).length}），英语 ${data.en.length}，中文 ${data.zh.length}，音效音乐 ${audio.length}（没人用 ${spare}），代码画的图标 ${drawn.length}`);
for (const [t, l] of [['没录音', noRec], ['对不上', reworded], ['多出来', orphan], ['没地方放的文件', left], ['文章里要改的', G.miss], ['没认出是谁的台词', lines.filter((x) => !x.id).map((x) => x.t + x.k)]]) if (l.length) console.log(`${t}：${l.slice(0, process.env.ALL ? 999 : 8).join('，')}`);
m.end(); process.exit(0);
