// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 花园行动（12-22）：课堂里的搜打撤小游戏。大厅 → 一局（raid-game.js）→ 撤离结算，三屏都画在一张横屏画布上（raid-ui.js）
//   数学、英语、语文都能玩（大厅右边的地图卡上切换），地图、收藏三科共用
//   每天第一局（三科合起来一次）答对 2 题以上：给阳光、灵感、这一科的种子，算一次学习任务（store.recordRaid）；之后想玩就玩，只积累收藏
//   第二版（12-22）：特勤处 / 武器 / 行动榜（raid-hub.js，规则在 raid-base.js）、每局 3 张契约、两张图；每天前 3 局算数，之后是练习局
//   12-22 总方案：行动币、三档难度、配装、部门任务、整理和理赔（页面在 raid-pages.js，规则在 raid-base.js，价钱在 raid-eco.js）；出发带走的装备记 rdup go，撤出来还一半在结算的 got 里
//   没撤出来：背包里的丢掉（安全箱的留着），下一局出生点旁边有「上次丢的背包」，答对上次错的词就拿回来
import { easyWord } from './raid-words.js';
import * as S from '../../web/store.js';
import { sfx, startBgm, stopMusic } from '../../web/sound.js';
import { playVoice, storageGet, storageSet } from '../../web/platform.js';
import { LESSON } from '../../web/data.js';
import { makeAsker } from './raid-q.js';
import { ITEMS, QC, QN, MAPS, FINDS } from './raid-map.js';
import * as B from './raid-base.js';
import { base, contracts, matePack, PER_DAY, MODS, opImg } from './raid-base.js';
import * as WK from './wk.js';
import { makeHub, loadout, wan } from './raid-hub.js';
import { makePages } from './raid-pages.js';
import { FIND_COIN, LEVELS, gearWorth, profLv, tunesOn } from './raid-eco.js';
import { unitById, unitsOf } from './index.js';
import { voiceUrl } from './util.js';
import { makeStage, G, LINE, GOLD, RED, DIM, clamp, money } from './raid-ui.js';
import { runRaid, raidImages } from './raid-game.js';
import { campMode } from './raid-camp.js';

const OPS = [
  { key: 'assault', name: '突击手', perk: '弹匣多 6 发', mag: 6 },
  { key: 'scout', name: '侦察兵', perk: '跑得快一成', sp: 1.1 },
  { key: 'medic', name: '医疗兵', perk: '多带 1 个医疗包', meds: 1 },
  { key: 'rookie', name: '新兵小队员', perk: '护甲更厚', ar: 25 },
];
const BG = '/sprites/hall1/home_day_wide_v2.webp'; const SUN = '/sprites/ui/btn_sun.webp'; const nameOf = (id) => unitById(id)?.name; const SUBJ = [['math', '数学'], ['eng', '英语'], ['chn', '语文']];

// goClass(单元)：关掉行动、去课堂学这个单元。packs：每一科学过的单元 { math: [], eng: [], chn: [] }，没学过的科目空着；zh：中文读题（study.js 的 { can, say }）
// from：点的那张卡片在屏幕上的位置，画面从它那里长大，离开再收回去
export function openRaid({ packs, subj = 'eng', grade, zh, from = null, onClose, goClass } = {}) {
  const papersNow = () => S.derive().papers; let papers = papersNow(); let pi = Math.max(0, papers.findIndex((p) => !p.done)); const paper = () => papers[pi];
  const subs = [...SUBJ.filter(([k]) => packs[k]?.length), ...(papers.length ? [['paper', '试卷']] : [])]; let sj = subs.some(([k]) => k === subj) ? subj : subs[0][0];
  const kid = S.currentKid(); const ls = `garden-guard-raid-op-${kid || 'x'}`; const root = document.createElement('div'); root.className = 'arena rd-arena turning'; root.innerHTML = '<canvas class="rd-cv" data-touch="1"></canvas>';
  document.body.append(root); document.body.dataset.exercising = '1';
  const st = makeStage(root.querySelector('canvas')); const { ctx, tx, fitTx, box, cut, btn, hit, glyph, fit, cover, cell } = st;
  const hub = makeHub({ st, bg: (d) => bg(d), closeX: (fn) => closeX(fn), back: () => lobby(), steps: (b) => B.deptOf(b, units).steps, shop: () => pages.shop(), works: () => away('workshop') }); const low = grade <= 2; if (low) st.word = easyWord;
  // 部门任务的单元：本年级、按课本顺序（字母拼读那几组没有词，不算）
  const units = Object.fromEntries(SUBJ.map(([k]) => [k, unitsOf(k, grade).filter((u) => (k === 'eng' ? u.words?.length && !u.groups : u.gens?.length)).map((u, _, l) => ({ id: u.id, name: l.filter((x) => x.name === u.name).length > 1 && u.book ? `${u.name}（${u.book}册）` : u.name }))]));
  let op = OPS.find((o) => o.key === storageGet(ls)) || OPS[0]; let run = null; let shut = false;
  // 网页的滚动条占 15px：收掉、放回来时页面会变宽变窄。只在画面完全挡住页面时动它，不然看着闪一下。free：把页面还回去（滚动条、重画）
  const card = { pic: '/sprites/lobby/raid.webp', from: () => from, solid: (v) => root.classList.toggle('turning', !v) };
  const free = () => { if (shut) return; shut = true; run?.stop(); stopMusic(); delete document.body.dataset.exercising; document.body.style.overflow = ''; onClose?.(); };
  const close = () => { free(); st.stop(); root.remove(); };
  // 点关闭、去别处：趁画面还挡着先把后面的页面换好，再收回那张卡片（自测用 close，立刻关）
  const leave = (then) => { if (shut || root.classList.contains('turning')) return; free(); then?.(); if (!st.land) root.classList.add('turning'); st.swing({ ...card, ...(then ? { from: null } : {}), out: true, back: lobbyBg, done: close }); };
  const bg = (dark = 0.55) => { if (st.rot) { const R = Math.hypot(st.w, st.h) + 4; cover(BG, (st.w - R) / 2, (st.h - R) / 2, R, R); } else cover(BG, 0, 0, st.w, st.h, 0.45); /* 横过来时底图画得比屏幕大一圈：过渡时转着也盖得住四角 */ ctx.fillStyle = `rgba(6,13,14,${dark})`; ctx.fillRect(-st.w, -st.h, st.w * 3, st.h * 3); };
  const lobbyBg = () => { const { w, h } = st; bg(0.5); const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(6,13,14,.75)'); g.addColorStop(0.45, 'rgba(6,13,14,.1)'); g.addColorStop(1, 'rgba(6,13,14,.8)'); ctx.fillStyle = g; ctx.fillRect(-w, -h, w * 3, h * 3); };
  const closeX = (fn) => { const s = 32 * st.u; const x = st.w - st.TR - s; box(x, 12, s, s, 'rgba(8,14,15,.6)'); glyph('x', x + s / 2, 12 + s / 2, 15 * st.u, '#fff'); hit(x - 10, 2, s + 20, s + 20, fn); return x; };

  const away = (id) => leave(() => goClass?.(id)); // 离开行动去别处：课堂单元的编号，或 task / class / wrong / review / workshop（study.js 的 goLearn）
  const pages = makePages({ st, hub, bg, back: () => lobby(), units, low, grade, zh, go: away, begin: () => begin() });

  // ---------- 大厅 ----------
  function lobby(tkTest = null) {
    papers = papersNow(); let sk = base(); const gift = !!B.startEco(sk); if (gift) sk = base(); if (WK.startWorks(sk.wk)) sk = base(); if (tkTest) Object.assign(sk, { tk: tkTest.tk, today: tkTest.n, left: Math.max(0, tkTest.tk.open - tkTest.n) }); const kit = loadout(sk); const dep = B.deptOf(sk, units); const due = dep.due.length; let t = 0; OPS.forEach((o) => st.img(opImg(o.key, kit.gun))); raidImages(op.key, MAPS[kit.map], kit.gun).forEach(st.img); startBgm('spooky'); let msg = null;
    const say = (x) => { msg = { x, at: t }; }; const got = sk.helped.filter((x) => !storageGet(`garden-guard-raid-thx-${x.ref}`)); got.forEach((x) => storageSet(`garden-guard-raid-thx-${x.ref}`, '1')); if (got.length) say(`${S.kidName(got[0].by)}帮你把背包带回来了，${got[0].items.length} 件都进了仓库`); else if (gift) say('领到 5 万行动币，去军需处和配装看看');
    st.scene = {
      key(k) { if (k === 'escape') leave(); if (k === 'enter' || k === ' ') start(); },
      draw(dt) {
        t += dt; const { w, h, u } = st; const map = MAPS[kit.map]; const con = sk.left ? contracts(sk, { low, map }) : []; lobbyBg();
        const x0 = st.TL; const ts = 25 * u; tx('花园行动', x0, 28 * u, ts, '#fff', 'left', 900); ctx.fillStyle = G; ctx.fillRect(x0, 46 * u, 34 * u, 3);
        const xr = closeX(() => leave()); tx(wan(sk.coin), xr - 14 * u, 22 * u, 17 * u, GOLD, 'right', 900); tx('行动币', xr - 14 * u, 39 * u, 10.5 * u, '#c8d6d0', 'right');
        // 上面一排：仓库、军需处、特勤处、部门、行动榜
        { const nx = x0 + st.wide('花园行动', ts, 900) + 16 * u; const room = xr - 14 * u - Math.max(st.wide(wan(sk.coin), 17 * u, 900), 50 * u) - 12 * u - nx; const nav = [['仓库', () => hub.arms()], ['军需处', () => pages.market()], ['特勤处', () => hub.camp(), sk.total ? `${sk.total} 级` : ''], ['部门', () => pages.dept(), due ? `领 ${due}` : ''], ['行动榜', () => hub.rank()]]; const nw = Math.min(100 * u, (room - 4 * 7 * u) / 5); nav.forEach(([n, fn, sub], i) => { const x = nx + i * (nw + 7 * u); cut(x, 13, nw, 32 * u, 'rgba(8,16,16,.72)', LINE); const lw = st.wide(n, 13.5 * u, 800); const full = sub && nw > lw + st.wide(sub, 11 * u) + 22 * u; if (full) { const all = lw + 6 * u + st.wide(sub, 11 * u); tx(n, x + (nw - all) / 2, 13 + 16.5 * u, 13.5 * u, '#fff', 'left', 800); tx(sub, x + (nw - all) / 2 + lw + 6 * u, 13 + 17 * u, 11 * u, G, 'left', 700); } else { fitTx(n, x + nw / 2, 13 + 16.5 * u, nw - 8, 13.5 * u, '#fff', 'center', 800); if (n === '部门' && due) { ctx.beginPath(); ctx.arc(x + nw - 5 * u, 13 + 5 * u, 4.5 * u, 0, 6.29); ctx.fillStyle = GOLD; ctx.fill(); } } hit(x - 2, 5, nw + 4, 46 * u, () => { sfx.tap(); fn(); }); }); }
        // 干员
        const oy = Math.max(62 * u, st.CY); const oh = Math.min(62 * u, (h - oy - 12 * u) / 4 - 7); const ow = 158 * u; const ox = st.L; OPS.forEach((o, i) => { const y = oy + i * (oh + 7); const on = o === op; cut(ox, y, ow, oh, on ? 'rgba(29,242,160,.2)' : 'rgba(8,16,16,.6)', on ? G : LINE); fit(opImg(o.key, kit.gun), ox + 5, y + 3, 46 * u, oh - 6); fitTx(o.name, ox + 56 * u, y + oh * 0.36, ow - 62 * u, 14 * u, '#fff', 'left', 800); fitTx(o.perk, ox + 56 * u, y + oh * 0.69, ow - 62 * u, 11 * u, on ? G : DIM, 'left', 600); hit(ox, y, ow, oh + 6, () => { op = o; storageSet(ls, o.key); sfx.tap(); }); });
        const lift = (st.land ? 11 : 0) * u; /* 真横屏时屏幕底下有一条系统的横线 */ const cw = 276 * u; const cx = w - st.R - cw; const hw = Math.min(h * 0.68, h - 28 * u - lift - oy - (kit.mods.length ? 78 : 50) * u); /* 别顶到左上角的枪 */ const hx = (ox + ow + cx) / 2; ctx.save(); ctx.translate(hx, h - 32 * u - lift); ctx.scale(1, 0.24); ctx.beginPath(); ctx.arc(0, 0, h * 0.25, 0, 6.29); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill(); ctx.strokeStyle = 'rgba(29,242,160,.5)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); fit(opImg(op.key, kit.gun), hx - hw / 2, h - 34 * u - lift - hw + Math.sin(t / 700) * 2, hw, hw);
        { const gn = B.gunOf(kit.gun); fitTx([`${gn.name} ${profLv(sk.prof[B.baseOf(kit.gun)] || 0)} 级`, ...kit.mods.map((m) => MODS.find((x) => x.key === m).name)].join('　'), hx, h - 13 * u - lift, cx - ox - ow - 16 * u, 12.5 * u, '#dfeae5', 'center', 700); }
        // 正带着的枪和配件：点一下去仓库
        { const gn = B.gunOf(kit.gun); const x = ox + ow + 10 * u; const ms = Math.min(2, kit.mods.length); const cw1 = 100 * u; const ch1 = (ms ? 78 : 50) * u; cut(x, oy, cw1, ch1, 'rgba(8,16,16,.6)', LINE); fit(gn.img, x + 8 * u, oy + 6 * u, cw1 - 16 * u, 38 * u); kit.mods.slice(0, 2).forEach((m, i) => fit(MODS.find((q) => q.key === m).img, x + (ms > 1 ? 18 + i * 36 : 36) * u, oy + 46 * u, 28 * u, 28 * u)); hit(x, oy, cw1, ch1, () => { sfx.tap(); hub.arms(); });
          const fy = oy + ch1 + 8 * u; const fh = 44 * u; cut(x, fy, cw1, fh, 'rgba(8,16,16,.6)', LINE); fit(FINDS.find((f) => f.k === 'map').img, x + 7 * u, fy + 7 * u, 30 * u, 30 * u); tx('探索', x + 42 * u, fy + 14.5 * u, 13 * u, '#fff', 'left', 800); tx(`${sk.finds.size}/${FINDS.length}`, x + 42 * u, fy + 31 * u, 13 * u, G, 'left', 800); hit(x, fy, cw1, fh, () => { sfx.tap(); pages.finds(); }); }
        // 右边：科目、正在做的部门任务、今天第几局、3 张契约
        const cy = 58 * u; const bh = 52 * u; const by = h - 14 * u - bh; const ch = by - 10 * u - cy; box(cx, cy, cw, ch, 'rgba(8,15,16,.86)'); const pp = sj === 'paper' ? paper() : null; const sb = pp ? pp.subj : sj;
        const tw = cw / subs.length; subs.forEach(([k, name], i) => { const on = k === sj; const X = cx + i * tw; ctx.fillStyle = on ? G : 'rgba(30,46,46,.9)'; ctx.fillRect(X, cy, tw - (i < subs.length - 1 ? 1 : 0), 30 * u); tx(name, X + tw / 2, cy + 15.5 * u, 14.5 * u, on ? '#06231a' : '#dfe9e5', 'center', 900); hit(X, cy - 8, tw, 40 * u, () => { if (sj !== k) { sj = k; sfx.tap(); } }); });
        const tight = ch < 270 * u; const th = (tight ? 54 : 64) * u; const ty = cy + 36 * u; let y = ty + th + 17 * u; const row = (a, b, c = '#e6efeb') => { tx(a, cx + 13 * u, y, 12 * u, DIM); fitTx(b, cx + 74 * u, y, cw - 86 * u, 12.5 * u, c, 'left', 700); y += 20 * u; };
        cut(cx + 8 * u, ty, cw - 16 * u, th, 'rgba(29,242,160,.1)', 'rgba(29,242,160,.45)', 9);
        if (pp) { tx('试卷专练', cx + 20 * u, ty + 16 * u, 12 * u, DIM); st.dotTx(pp.title + (papers.length > 1 ? `（${pi + 1}/${papers.length}，点一下换）` : ''), cx + 78 * u, ty + 16 * u, cw - 98 * u, 13 * u, '#fff', 'left', 800); fitTx(`${pp.score == null ? `补回 ${pp.got} 分` : `${pp.score} → ${pp.now} 分`}${pp.done ? '，全补上了' : `，还差 ${pp.items.filter((x) => !x.back).length} 题`}`, cx + 20 * u, ty + th - 17 * u, cw - 40 * u, 14 * u, G, 'left', 800); if (papers.length > 1) hit(cx, ty, cw, th, () => { pi = (pi + 1) % papers.length; sfx.tap(); }); }
        else { const f = B.focusOf(dep, sb, kit.task[sb]); const dp = B.DEPTS.find((x) => x.key === sb); const is9 = 34 * u; fit(dp.img, cx + 14 * u, ty + (th - is9) / 2, is9, is9); const X = cx + 56 * u; const W = cw - 74 * u; if (f) { const keep = f.s[1]; const [n, m] = keep ? [f.n[1], B.KEEP_N] : [f.n[0], B.DO_N]; st.dotTx(f.name.replace(/^Unit (\d+)\s*/, 'U$1 '), X, ty + th * 0.27, W, 13.5 * u, '#fff', 'left', 800); fitTx(`${dp.name}　${keep ? '守' : '练'} ${n}/${m}`, X, ty + th * 0.56, W, 11.5 * u, G, 'left', 700); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(X, ty + th * 0.77, W, 5 * u); ctx.fillStyle = G; ctx.fillRect(X, ty + th * 0.77, (W * n) / m, 5 * u); } else { tx(dp.name, X, ty + th * 0.34, 13.5 * u, '#fff', 'left', 800); fitTx('去课堂学新单元，就有任务', X, ty + th * 0.68, W, 12 * u, DIM, 'left', 700); } hit(cx, ty, cw, th, () => { sfx.tap(); pages.dept(); }); }
        if (con.length) { row(`第 ${sk.today + 1}/${PER_DAY} 局`, S.derive().math.raidToday ? `完成一张契约 +${wan(LEVELS[kit.lv].con * (sk.lv.hq >= 3 ? 1.5 : 1))} 行动币` : `答对 ${LESSON.raid} 题有阳光和种子`, S.derive().math.raidToday ? '#e6efeb' : GOLD); con.forEach((c) => { const s = 26 * u; const yy = y + 3 * u; if (yy + 14 * u > cy + ch) return; ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(cx + 8 * u, yy - 13 * u, cw - 16 * u, s); ctx.fillStyle = GOLD; ctx.fillRect(cx + 8 * u, yy - 13 * u, 2.5, s); fitTx(c.text, cx + 18 * u, yy, cw - 62 * u, 13 * u, '#fff', 'left', 700); fit(ITEMS[c.pay].img, cx + cw - 38 * u, yy - 12 * u, 24 * u, 24 * u); hit(cx + 8 * u, yy - 14 * u, cw - 16 * u, s + 2, () => { sfx.tap(); say(`完成了得「${ITEMS[c.pay].n}」${c.end ? '，要撤出来才算' : '，倒下了也算'}`); }); y += 29 * u; }); } else if (sk.today >= PER_DAY || !sk.tk.next) row('练习局', '今天 3 局都打完了，东西不进仓库', '#ffb454'); else { row('门票', sk.today ? `打了 ${sk.today} 局，再开一局要：` : '先学再玩，做完一样开一局', GOLD); sk.tk.list.forEach((x) => { const s = 26 * u; const yy = y + 3 * u; ctx.fillStyle = x.ok ? 'rgba(29,242,160,.12)' : 'rgba(255,255,255,.05)'; ctx.fillRect(cx + 8 * u, yy - 13 * u, cw - 16 * u, s); ctx.fillStyle = x.ok ? G : GOLD; ctx.fillRect(cx + 8 * u, yy - 13 * u, 2.5, s); fitTx(x.t, cx + 18 * u, yy, cw - 84 * u, 13 * u, x.ok ? DIM : '#fff', 'left', 700); tx(x.ok ? '做完了' : '还没做', cx + cw - 16 * u, yy, 12 * u, x.ok ? G : GOLD, 'right', 800); y += 29 * u; }); }
        if (sk.lost.length && y + 8 * u < cy + ch) row('找回', `上次丢的 ${sk.lost.length} 件，在出生点旁边`, G);
        { const nx = !con.length && sk.today < PER_DAY ? sk.tk.next : null; const pw = nx && sk.tk.free ? 92 * u : 0; const bw = cw - (pw ? pw + 8 * u : 0); // 门票没开：大按钮带去做那一样；作业写完了旁边还能打练习局
          cut(cx, by, bw, bh, nx ? GOLD : G, null, 13); fitTx(nx ? (nx.go === 'class' ? '去课堂过一组' : sk.today ? '去写作业' : '去做任务') : con.length ? '开始行动' : '练习一局', cx + bw / 2, by + bh / 2 + 1, bw - 16 * u, 22 * u, '#06231a', 'center', 900); hit(cx - 6, by - 6, bw + 10, bh + 20, () => (nx ? away(nx.go) : start()));
          if (pw) { cut(cx + cw - pw, by, pw, bh, 'rgba(8,16,16,.8)', G, 10); fitTx('练习局', cx + cw - pw / 2, by + bh / 2 + 1, pw - 10 * u, 16 * u, '#fff', 'center', 800); hit(cx + cw - pw - 2, by - 6, pw + 8, bh + 20, () => start()); } }
        { const cl = B.claimOf(sk); if (cl) btn(hx - 78 * u, h * 0.5 + 44 * u, 156 * u, 34 * u, `装备理赔 +${wan(cl.coin)}`, () => { sfx.tap(); pages.claim(() => lobby()); }, { s: 13.5 * u, main: true }); }
        if (msg && t - msg.at < 3600) { const s = 14 * u; const nw = st.wide(msg.x, s, 800) + 34; ctx.globalAlpha = clamp((3600 - (t - msg.at)) / 300, 0, 1); ctx.fillStyle = 'rgba(8,20,20,.96)'; const mx = clamp(hx, nw / 2 + st.L, w - nw / 2 - 8); ctx.fillRect(mx - nw / 2, h * 0.5, nw, 34 * u); ctx.fillStyle = G; ctx.fillRect(mx - nw / 2, h * 0.5, 3, 34 * u); tx(msg.x, mx, h * 0.5 + 17.5 * u, s, '#fff', 'center', 800); ctx.globalAlpha = 1; }
      },
    };
  }
  const start = () => { sfx.confirm(); const b = B.base(); if (b.left || b.tk.free) pages.modes(); else lobby(); };
  // 工坊没做完的作品还缺哪些材料：局里碰到了标出来
  const needOf = (b) => { const o = {}; for (const w of WK.WORKS) if (!b.wk.done.has(w.key)) for (const m of WK.lackOf(b.wk, w, b.have).mats) o[m.k] = Math.max(o[m.k] || 0, m.n); return o; };
  // ---------- 开打 ----------
  function begin() {
    sfx.confirm(); const sk = base(); if (!sk.left && !sk.tk.free) { lobby(); return; } const kit = loadout(sk); const free = !sk.left; const lv = free ? 0 : kit.lv; const map = MAPS[kit.map]; const pack = free ? { gear: [], buy: [], coin: 0, worth: 0 } : B.packGear(sk, kit); if (pack.worth < LEVELS[lv].worth || pack.coin > sk.coin) { pages.pack(); return; }
    const go = B.setOff(sk, pack); const gear = pack.gear; const sup = gear.filter((k) => !/^(arm|ammo)/.test(k)); const cons = free ? [] : contracts(sk, { low, map }); const d = S.derive(); const last = sk.last || {}; const pp = sj === 'paper' ? paper() : null; const sb = pp ? pp.subj : sj;
    const dep = B.deptOf(sk, units); const foc = pp ? null : B.focusOf(dep, sb, kit.task[sb]); const focus = foc && (packs[sb] || []).some((x) => x.id === foc.id) ? foc.id : null; const fast = B.fastOf(); const pl = profLv(sk.prof[B.baseOf(kit.gun)] || 0);
    const spot = (k) => (packs[k]?.length ? makeAsker({ subj: k, units: packs[k], grade, zh, fast: (q) => !!fast[q]?.on }) : null);
    run = runRaid(st, { grade, op, map, gun: kit.gun, mods: kit.mods, perk: sk.perk, sup, lv, arm: free ? 0 : kit.arm, ammo: free ? 0 : kit.ammo, thr: kit.thr, tune: tunesOn(kit.gun, pl, kit.tune), gold: pl >= 10, card: free ? 0 : sk.cards, fast, nameOf, cons, pity: free ? 0 : sk.pity, mate: free ? null : matePack(), easy: clamp(sk.ease[lv], 0.7, 1.15), /* 越守越难由第几夜定，这里只微调 */ mode: campMode({ save: sk.camps[map.key], best: sk.nights }), lost: sk.lost, lostRef: sk.lostRef, first: !sk.runs,
      asker: makeAsker({ subj: sb, paper: pp, units: packs[sb] || [], mistakes: d.math.mistakes, grade, lostWords: last.miss || [], lost: last.wrong || [], zh, focus, lv, fast: (k) => !!fast[k]?.on, skipped: last.skip || [] }),
      tower: sk.wk.done.has('tower'), need: free ? {} : needOf(sk), lure: sk.wk.target?.gun && !sk.have[sk.wk.target.key] ? [sk.wk.target.gun] : B.SGUNS.filter((g) => !sk.own.has(g.key) && !sk.have[`g_${g.key}`]).map((g) => g.key),
      scene: { eng: spot('eng'), math: spot('math') }, // 局里摆在地图上的题：学过这一科才有，跟选哪一科出发没关系
      onEnd: (r) => {
        run.stop(); run = null; if (free && r.bunny) { r.pay.splice(r.pay.indexOf(r.bunny), 1); r.bunny = null; } /* 练习局的东西不入库，小兔的谢礼也一样 */ const ok = r.why === 'ok'; const got = ok ? gear.filter((k) => /^arm/.test(k) || (k === 'nade' && r.left.nade) || (k === 'med' && r.left.med)) : []; const lossV = ok ? 0 : gearWorth(gear); const small = (x) => ({ type: x.type, q: x.q, a: x.a, unit: x.unit, why: x.why, ...(x.opts ? { opts: x.opts } : {}), ...(x.tokens ? { tokens: x.tokens, n: x.n, sep: x.sep } : {}) });
        settle({ ...r, subj: sb, paper: pp?.id || null, cons, go: go?.id, gear, dep, more: { map: map.key, gun: kit.gun, ...(r.camp ? { camp: r.camp, nights: r.nights } : {}), ...(free ? { free: true } : {}), ...(lv ? { lv } : {}), ...(go?.id ? { go: go.id } : {}), ...(gear.length ? { gear } : {}), ...(got.length ? { got } : {}), ...(lossV ? { lossV } : {}), ...(lossV && pp && r.wrong.length ? { fix: r.wrong.slice(0, 5).map(small) } : {}),
          ...(r.con.length ? { con: r.con, coin: Math.round(r.con.length * LEVELS[lv].con * (sk.lv.hq >= 3 ? 1.5 : 1)) } : {}), ...(r.card ? { card: 1 } : {}), ...(focus ? { focus } : {}), ...(Object.keys(r.qt).length ? { qt: r.qt } : {}), ...(r.skip.length ? { skip: r.skip.slice(0, 3).map(small) } : {}), ...(r.pay.length ? { pay: r.pay } : {}), ...(r.found.length ? { found: r.found } : {}), ...(r.help ? { help: r.help } : {}), ...(r.back ? { back: r.back } : {}), ...(r.red ? { red: true } : {}), ...(r.crack ? { crack: 1 } : {}), ...(r.bench ? { bench: r.bench } : {}), ...(Object.keys(r.sc).length ? { sc: r.sc } : {}), streak: r.best } });
      } }); st.scene = run; st.fresh('raid', { title: map.name });
  }
  // ---------- 结算 ----------
  function settle(r) {
    const seenF = base().finds; const found = (r.more?.found || []).map((k) => FINDS.find((f) => f.k === k)).filter(Boolean); const newF = r.more?.free ? [] : found.filter((f) => !seenF.has(f.k)); found.sort((a, b) => newF.includes(b) - newF.includes(a));
    const was = r.paper && papersNow().find((p) => p.id === r.paper); let ev = null; const free = !!r.more?.free; const cons = r.cons || []; const worth = r.why !== 'quit' || r.sec > 25 || r.total > 0 || r.keep.length > 0 || !!r.con?.length; // 一进去就退出来的不记，装备退回
    if (worth) { try { r.rightIds.forEach((id) => S.fixMistake(id)); ev = S.recordRaid(r); } catch (e) { console.error(e); } } else if (r.go) B.comeBack(r.go, r.gear);
    const tidy = !!ev && !free; const next = () => (tidy ? pages.tidy(r, { was: r.dep }) : lobby()); const pNow = r.paper && papersNow().find((p) => p.id === r.paper); const half = pNow ? pNow.items.filter((x) => !x.back && x.days.size).length : 0; const good = r.why === 'ok'; if (good) st.confetti(); let t = 0; const miss = [...new Map(r.words.filter((x) => !x.ok).map((x) => [x.en, x])).values()].slice(0, 5); const items = r.keep.slice().sort((a, b) => ITEMS[b].v - ITEMS[a].v); let ticked = 0;
    st.scene = {
      key(k) { if (k === 'escape' || k === 'enter') next(); },
      draw(dt) {
        t += dt; const { w, h, u } = st; bg(0.72); const g = ctx.createLinearGradient(0, 0, w * 0.6, 0); g.addColorStop(0, good ? 'rgba(10,70,50,.75)' : 'rgba(90,20,16,.7)'); g.addColorStop(1, 'rgba(6,13,14,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        const p = clamp(t / 420, 0, 1); const x0 = st.TL; ctx.globalAlpha = p; ctx.fillStyle = good ? G : RED; ctx.fillRect(x0, 18 * u, 4, 40 * u); tx(good ? (r.nights ? `守住了 ${r.nights} 夜` : '撤离成功') : { time: '没赶上撤离', quit: '离开了行动', dead: '行动失败' }[r.why], x0 + 16 - (1 - p) * 30, 38 * u, 32 * u, '#fff', 'left', 900); ctx.globalAlpha = 1;
        // 左：干员 + 带出价值
        const lw = Math.min(210 * u, w * 0.26); fit(opImg(op.key, r.more?.gun), st.L, Math.max(72 * u, st.CY - 14 * u), lw, h - 78 * u - Math.max(72 * u, st.CY - 14 * u)); const k = clamp((t - 300) / 1100, 0, 1); const v = r.value * (1 - (1 - k) ** 3); if (k > 0 && k < 1 && r.value && t - ticked > 90) { ticked = t; sfx.rep(); } tx('带出价值', st.L + lw / 2, h - 62 * u, 12 * u, DIM, 'center'); tx(money(v), st.L + lw / 2, h - 36 * u, 27 * u, GOLD, 'center', 900);
        // 中：物资，下面是 3 张契约
        const mx = Math.max(st.TL, st.L + lw + 18 * u); const rw = Math.min(232 * u, w * 0.29); const rx = w - st.R - rw; const mw = rx - mx - 22 * u; const cols = 6; const rowsN = cons.length ? 2 : 3; const c = Math.min(mw / cols, (h - (cons.length ? (found.length ? 258 : 236) : 172) * u) / rowsN); const hy = 78 * u; tx(good ? (free ? '这局带出的（练习局不入库）' : '带出的物资') : items.length ? '安全箱保住的' : '这次没带出东西', mx, hy, 14 * u, '#fff', 'left', 800); const room = cols * rowsN;
        for (let i = 0; i < room; i++) { const x = mx + (i % cols) * c; const y = hy + 18 * u + Math.floor(i / cols) * c; box(x, y, c - 4, c - 4, 'rgba(255,255,255,.04)', 'rgba(210,235,225,.13)'); if (i === room - 1 && items.length > room) { tx(`+${items.length - room + 1}`, x + c / 2 - 2, y + c / 2 - 2, 15 * u, '#dfe9e5', 'center', 900); continue; } const it = ITEMS[items[i]]; if (it) { const q = clamp((t - 500 - i * 90) / 220, 0, 1); if (q > 0) { ctx.globalAlpha = q; cell(x, y, c - 4, c - 4, it, { QC }); ctx.globalAlpha = 1; } } }
        let my = hy + 32 * u + c * rowsN; for (const k of cons) { const ok = r.con.includes(k.k); const s = 24 * u; ctx.fillStyle = ok ? 'rgba(29,242,160,.13)' : 'rgba(255,255,255,.04)'; ctx.fillRect(mx, my - s / 2, cols * c - 4, s); ctx.fillStyle = ok ? G : 'rgba(255,255,255,.25)'; ctx.fillRect(mx, my - s / 2, 2.5, s); fitTx(k.text, mx + 10 * u, my, cols * c - 110 * u, 12.5 * u, ok ? '#fff' : DIM, 'left', 700); if (ok) { fit(ITEMS[k.pay].img, mx + cols * c - 32 * u, my - 11 * u, 22 * u, 22 * u); tx('完成', mx + cols * c - 38 * u, my, 12 * u, G, 'right', 800); } else tx('没完成', mx + cols * c - 12 * u, my, 11.5 * u, DIM, 'right', 700); my += 27 * u; }
        if (found.length) { const lb = `这局发现 ${found.length} 处`; tx(lb, mx, my + 2 * u, 12.5 * u, '#fff', 'left', 800); let fx = mx + st.wide(lb, 12.5 * u, 800) + 10 * u; found.slice(0, 7).forEach((f) => { const s = 24 * u; if (newF.includes(f)) { ctx.fillStyle = 'rgba(255,210,87,.25)'; ctx.fillRect(fx - 1, my - s / 2 + u, s + 2, s + 2); } fit(f.img, fx, my - s / 2 + 2 * u, s, s); fx += s + 5 * u; }); my += 27 * u; }
        if (r.help) fitTx(`${S.kidName(r.help.kid)}的背包还回去了，谢礼「${ITEMS[r.pay[r.pay.length - 1]].n}」进仓库了`, mx, my, mw, 12.5 * u, GOLD, 'left', 800); else if (r.bunny) fitTx(`小兔安全到家，送你「${ITEMS[r.bunny].n}」`, mx, my, mw, 12.5 * u, GOLD, 'left', 800); else if (r.gone.length) fitTx(`丢了 ${r.gone.length} 件。${free ? '' : S.kids().length > 1 ? '下一局能找回来，兄弟也能帮你捡' : '下一局出生点旁边能找回来'}`, mx, my, mw, 12.5 * u, '#ffb454', 'left', 700);
        // 右：答题、错的词、奖励
        let y = hy; const row = (a, b, col = '#fff') => { tx(a, rx, y, 12.5 * u, DIM); tx(b, rx + rw, y, 14 * u, col, 'right', 800); y += 22 * u; }; row('答对', `${r.correct}/${r.total}`, r.total && r.correct === r.total ? G : '#fff'); row('最长连对', String(r.best)); if (r.more?.coin) row('契约行动币', `+${wan(r.more.coin)}`, GOLD); if (newF.length) row('新发现行动币', `+${wan(newF.length * FIND_COIN)}`, GOLD); if (pNow) { row('试卷', pNow.score == null ? `补回 ${pNow.got} 分` : `${was?.now ?? pNow.score} → ${pNow.now} 分`, G); row('明天再对就补回', `${half} 题`, half ? GOLD : '#fff'); } else row('击倒', `${r.kills}${r.elite ? `（精英 ${r.elite}）` : ''}`); if (r.camp) row('营地', `守到第 ${r.camp.n} 夜`, r.nights ? G : '#fff'); else if (!pNow) row('用时', `${Math.floor(r.sec / 60)}:${String(r.sec % 60).padStart(2, '0')}`);
        if (ev?.sun) { box(rx, y - 5 * u, rw, 34 * u, 'rgba(255,210,87,.14)', 'rgba(255,210,87,.5)'); fit(SUN, rx + 8, y - 2 * u, 28 * u, 28 * u); tx(`+${ev.sun}`, rx + 40 * u, y + 12.5 * u, 17 * u, GOLD, 'left', 900); const [sk, sd] = Object.entries(ev.seeds || {})[0] || []; if (sd) { fit(`/sprites/icons/seed_${sk}.webp`, rx + 100 * u, y - 2 * u, 28 * u, 28 * u); tx(`+${sd}`, rx + 132 * u, y + 12.5 * u, 17 * u, GOLD, 'left', 900); } y += 46 * u; } else y += 4 * u;
        if (miss.length) { tx('再看一眼', rx, y, 12.5 * u, DIM); y += 20 * u; miss.forEach((x, i) => { const rh = (x.subj ? 39 : 25) * u; if (i && y + rh > h - 60 * u) return; /* 一局里可能有两科的题，高矮不一样 */ if (x.subj) { st.dotTx(x.en, rx, y, rw, 13 * u, '#fff'); fitTx(`答案　${x.zh}`, rx, y + 17 * u, rw, 13 * u, G, 'left', 800); y += rh; return; } glyph('say', rx + 9 * u, y, 14 * u, G); fitTx(`${x.en}　${x.zh}`, rx + 24 * u, y, rw - 26 * u, 14 * u, '#fff', 'left', 700); hit(rx - 6, y - 12 * u, rw + 6, 25 * u, () => playVoice(voiceUrl(x.en))); y += 25 * u; }); }
        const bw = (rw - 10) / 2; const byy = h - 58 * u; if (tidy) btn(rx, byy, rw, 42 * u, '下一步：整理物资', () => { sfx.confirm(); next(); }, { main: true, s: 16 * u }); else { btn(rx, byy, bw, 42 * u, '回大厅', () => { sfx.tap(); lobby(); }, { s: 15 * u }); btn(rx + bw + 10, byy, bw, 42 * u, '再来一局', () => start(), { main: true, s: 15 * u }); }
      },
    };
  }
  lobby(); st.swing({ ...card, back: lobbyBg, ready: () => [BG, card.pic, opImg(op.key, loadout(base()).gun)].every((x) => st.ok(st.img(x))), done: () => { root.classList.remove('turning'); if (!shut) { document.body.style.overflow = 'hidden'; st.resize(); } } }); st.start();
  return { st, close, lobby: () => lobby(), lobbyWith: (tk, n) => lobby({ tk, n }), /* 自测用：换一张门票看大厅 */ settle, begin, hub, pages, units, get run() { return run; } };
}
