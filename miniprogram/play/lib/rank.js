// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 小游戏排行榜（12-26 用户要的：比谁开得多、谁闯得远、谁占的关多）：三张榜共用整屏领奖台，每个游戏谁领先另开一页。算法在 rules.js 的 board()，这里只管画
import * as S from '../../web/store.js';
import { sfx } from '../../web/sound.js';
import { openPage, esc } from '../../web/app.js';
import { plantSvg, gameIcon } from '../../web/art.js';
import { podiumHtml } from '../../web/podium.js';
import { GAMES, board, playState } from './rules.js';
import { HAVE, posterOf } from './art.js';

const TABS = [['open', '解锁', '个', '开了几个小游戏'], ['lv', '闯关', '关', '小游戏一共过了几关'], ['flag', '占领', '关', '一关里分最高的人占着这一关']];
export const face = (id, n) => plantSvg(S.profile(id)?.avatar || 'pea', n);
export const flagIc = (h) => `<img class="rk-fl" src="/sprites/ui/lv_flag.webp" width="${Math.round(h * 0.67)}" height="${h}" alt="" draggable="false">`;
const pic = (g) => (HAVE.has(g) ? posterOf(g) : 'play/hall');
// 大游戏的进度：[海报, 名字, 取数, 怎么说]。只列着比，不算进闯关的总数（单位不一样）
const BIG = [['battle_n', '每日对战', (d) => Math.max(0, ...d.battles.map((b) => b.wave || 0)), '波'], ['adv_n', '冒险', (d) => d.stats.advCleared, '关'], ['dg_n', '地下城', (d) => d.stats.dgThemes, '个'], ['dg_n', '爬塔', (d) => d.stats.towerBest, '层'], ['chess', '棋局', (d) => d.stats.chessBest, '回'], ['raid', '花园行动', (d) => d.stats.rdOut, '次']];
// 三张榜同一个整屏领奖台（js/podium.js）；每个游戏谁领先另开一页，不再在台子下面铺一张大表
export function openRank(onGame, first = 'flag') {
  let tab = first; const me = S.currentKid();
  const IC = { open: gameIcon('ui_key_study', '🔑', 34), lv: gameIcon('badge_boss1_v2', '⚔️', 34), flag: flagIc(34) };
  const html = () => {
    const B = board(); const [, , unit, say] = TABS.find((x) => x[0] === tab); const l = B.rank[tab]; const many = l.length > 1;
    // 我离前一名还差多少，和一个直接过去的按钮
    const at = l.findIndex((r) => r.id === me); const mine = l[at]; const up = [...l.slice(0, at)].reverse().find((r) => r.n > mine.n); const p = playState(); const quiz = tab === 'open' || (!p.left && p.why === 'quiz');
    const tip = !many ? '家里有两个孩子，就能比一比' : up ? `再${{ open: '开', lv: '过', flag: '占' }[tab]} ${up.n - mine.n + 1} ${unit}就超过${esc(up.name)}` : mine.n ? (l.some((r) => r.id !== me && r.n === mine.n) ? '并列第一，再加把劲' : '你是第一名，要守住') : '谁先开始谁就领先';
    const go = tab === 'open' && mine.n >= GAMES.length ? '' : quiz ? '<button class="btn sun" data-rkgo="quiz">去答题</button>' : p.left ? '<button class="btn sun" data-rkgo="play">去玩</button>' : '';
    return podiumHtml({ tabs: TABS.map(([k, t]) => [k, IC[k], t]), tab, attr: 'rktab', me, tip, say, go, rows: l.map((r) => ({ ...r, avatar: S.profile(r.id)?.avatar, show: `${r.n} ${unit}`, tie: r.n > 0 && l.some((x) => x !== r && x.n === r.n) })),
      doors: many ? [['data-rklist="small"', 'play/hall', '每个小游戏', '看谁领先'], ['data-rklist="big"', 'lobby/battle_n', '大游戏', '看谁走得远']] : [] });
  };
  const pg = openPage('小游戏榜', html, (b, redraw) => {
    if (b.dataset.rktab) { sfx.tap(); tab = b.dataset.rktab; redraw(); return true; }
    if (b.dataset.rklist) { sfx.tap(); openList(b.dataset.rklist, tab, onGame); return true; }
    if (b.dataset.rkgo) { sfx.tap(); pg.m.close(); onGame(b.dataset.rkgo === 'quiz' ? 'quiz' : ''); return true; }
    return false;
  }, { full: true }); return pg;
}
// 一个游戏一张卡：海报、名字、玩过的孩子按多少排，领先的那个金底。没玩过的孩子不写
function openList(kind, first, onGame) {
  let tab = first; const me = S.currentKid();
  const heads = (l, u) => { const on = l.filter((x) => x[1]).sort((a, b) => b[1] - a[1]); const one = on.length && on[0][1] !== on[1]?.[1]; return on.map(([k, n, t], i) => `<span class="rl-k ${!i && one ? 'top' : ''} ${k.id === me ? 'me' : ''}">${face(k.id, 26)}<b>${t || n}</b>${t ? '' : `<small>${u}</small>`}</span>`).join(''); };
  const card = (src, name, body, g = '') => `<${g ? `button data-rkg="${g}"` : 'div'} class="rl"><img class="rl-p" data-fill="cover" src="/sprites/${src}.webp" alt="" draggable="false"><span class="rl-b"><b>${name}</b><span class="rl-ks">${body}</span></span></${g ? 'button' : 'div'}>`;
  const html = () => {
    const B = board();
    if (kind === 'big') { const l = BIG.map(([p, n, f, u]) => { const v = B.kids.map((k) => { try { return [k, f(S.derive(k.id)) || 0]; } catch { return [k, 0]; } }); return card(`lobby/${p}`, n, heads(v, u) || '<small>还没有人玩过</small>'); }); return `<div class="rls">${l.join('')}</div>`; }
    const val = { open: (k, g) => (k.real.has(g.key) ? [k, 99, '开了'] : [k, k.prog[g.key] || 0, k.prog[g.key] ? `${k.prog[g.key]}/${g.need} 组` : '']), lv: (k, g) => [k, k.per[g.key]?.lv || 0], flag: (k, g) => [k, k.per[g.key]?.flag || 0] }[tab];
    const all = GAMES.map((g) => [g, heads(B.kids.map((k) => val(k, g)), '关')]); const on = all.filter((x) => x[1]); const off = all.length - on.length;
    return `<div class="rk"><div class="ph-seg rk-seg">${TABS.map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-rktab="${k}">${t}</button>`).join('')}</div>
      <div class="rls">${on.map(([g, h]) => card(pic(g.key), g.name, h, g.key)).join('')}</div>${off ? `<p class="rk-none">${tab === 'open' ? `还有 ${off} 个小游戏没人打开` : `还有 ${off} 个小游戏没人过关，谁先去谁占领`}</p>` : ''}</div>`;
  };
  openPage(kind === 'big' ? '大游戏' : '每个小游戏', html, (b, redraw) => {
    if (b.dataset.rktab) { sfx.tap(); tab = b.dataset.rktab; redraw(); return true; }
    if (b.dataset.rkg) { sfx.tap(); onGame(b.dataset.rkg, redraw); return true; }
    return false;
  });
}
