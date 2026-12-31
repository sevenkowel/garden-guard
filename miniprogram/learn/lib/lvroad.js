// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 等级之路（12-19 改版，方案见 docs/design/2026-12-19-等级之路出图提示词.md）：放分包省主包。
// 背景是一张能上下接起来的小路图（ui/lv_road_tile），一张管 5 级（第 5 级是奖励石台），每一级按图里土路的位置摆在路上。
// 走过的打勾、能领的放礼物（点了领下一份）、自己这一级站着头像插小旗；上面一张大卡写等级、进度、每升一级送什么。
import { levelPack, LV_CHESTS, LV_FRAMES } from '../../web/data.js';
import * as S from '../../web/store.js';
import { sunSvg } from '../../web/art.js';

// lv_road_tile 里土路的中心（占图宽的比例），从上到下每 1/32 一个点（scripts/ship-lvroad.py 量出来写进来的，换图要重跑）
const PATH = [0.47, 0.445, 0.408, 0.366, 0.319, 0.277, 0.237, 0.221, 0.21, 0.212, 0.223, 0.253, 0.308, 0.415, 0.481, 0.544, 0.618, 0.713, 0.75, 0.773, 0.781, 0.778, 0.767, 0.744, 0.713, 0.669, 0.631, 0.589, 0.555, 0.526, 0.511, 0.494, 0.475];
const ASPECT = 111.25; // 图的高 / 宽 × 100（padding-top 用）
const pathX = (y) => { const f = Math.max(0, Math.min(1, y)) * (PATH.length - 1); const i = Math.floor(f); const t = f - i; return PATH[i] * (1 - t) + (PATH[Math.min(PATH.length - 1, i + 1)] ?? PATH[i]) * t; };
const UI = '/sprites/ui/';
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 一张图里 5 级的高度：普通级 1 份，奖励级（第 5 级）MS 份
const PER = 5; const MS = 1.8; const SPAN = PER - 1 + MS;
function slotsOfTile() {
  const out = []; let acc = 0;
  for (let i = 1; i <= PER; i++) { const w = i % 5 ? 1 : MS; out.push(0.04 + ((acc + w / 2) / SPAN) * 0.92); acc += w; }
  return out;
}
const YS = slotsOfTile();

// h：app.js 里的小工具 { lvFrameMini, lvChips, lvChestIc }
export function roadHtml(h) {
  const d = S.derive(); const p = S.profile(); const lv = d.level; const L = lv.level;
  const plant = p.avatar || 'pea'; const skin = S.skinOf(plant);
  const frame = d.frames.includes(p.frame) ? p.frame : '';
  const need = (l) => Math.max(0, 50 * l * (l - 1) - d.totalEarned);
  const claimN = S.levelClaimCount(); const nx = claimN ? S.levelClaimNext() : null;
  const nextC = nx ? (nx.retro ? L : nx.from) : 0; // 只在下一份能领的那一级放礼物（补发礼包放在现在这一级）
  const canClaim = (l) => l === nextC;
  const done = (l) => l <= d.lvClaimed;

  const head = `<div class="lr2-head"><img class="lr2-board" src="${UI}lv_head_board.webp" data-fill alt="" draggable="false">
    <div class="lr2-top">${h.lvFrameMini(frame, plant, 62, skin)}
      <div class="lr-hm"><b>Lv.${L} · ${esc(lv.title)}</b><span class="lr-bar"><i style="width:${Math.round(lv.progress * 100)}%"></i></span>
      <small>再赚 ${sunSvg(12)}${need(L + 1)} 升到 Lv.${L + 1}</small></div></div>
    <div class="lr2-each"><b>每升一级送</b><span class="lr2-chips">${h.lvChips(levelPack(L + 1))}</span></div>
    ${claimN ? `<button class="btn small sun lr2-cbtn" data-lvclaim="1"><img src="/sprites/icons/pop_gift.webp" width="22" height="22" alt="" draggable="false">${nx.retro ? '领补发礼包' : `领礼物 ×${claimN}`}</button>` : ''}
  </div>`;

  // 从「现在往回 3 级」所在的那张图开始，接 5 张（25 级）
  const t0 = Math.max(0, Math.floor((Math.max(2, L - 3) - 1) / PER));
  const tiles = [0, 1, 2, 3, 4].map((ti) => {
    const base = (t0 + ti) * PER;
    const nodes = YS.map((y, i) => {
      const l = base + i + 1; if (l < 2) return '';
      const x = pathX(y) * 100; const pos = `left:${x.toFixed(1)}%;top:${(y * 100).toFixed(2)}%`;
      const st = done(l) ? 'done' : canClaim(l) ? 'can' : l > L ? 'fut' : 'now';
      const here = l === L ? `<span class="lr2-here ${x < 50 ? 'r' : 'l'}">${h.lvFrameMini(frame, plant, 50, skin)}<img class="lr2-flag" src="${UI}lv_flag.webp" alt="" draggable="false"><i>你在这</i></span>` : '';
      const tag = st === 'can' ? 'button' : 'span'; const act = st === 'can' ? ' data-lvclaim="1"' : '';
      if (l % 5) {
        const mark = st === 'done' ? `<img class="lr2-ok" src="${UI}lv_check_v2.webp" alt="" draggable="false">` : st === 'can' ? `<img class="lr2-gift" src="/sprites/icons/pop_gift.webp" alt="" draggable="false"><i class="num-dot"></i>` : '';
        return `<${tag} class="lr2-n ${st}" style="${pos}"${act}><img class="lr2-stone" src="${UI}lv_stone.webp" alt="" draggable="false"><b>${l}</b>${mark}${here}</${tag}>`;
      }
      const pk = levelPack(l); const fr = pk.frame ? LV_FRAMES.find((f) => f.key === pk.frame) : null;
      const side = x < 50 ? 'r' : 'l'; // 木牌、「还差」放在路弯出去的另一边
      return `<${tag} class="lr2-ms ${st} ${side}" style="${pos}"${act}><img class="lr2-stage" src="${UI}lv_stage.webp" alt="" draggable="false">
        <span class="lr2-rw">${h.lvChestIc(pk.chest, 44)}${fr ? h.lvFrameMini(fr.key, plant, 36, skin) : ''}${st === 'done' ? `<img class="lr2-ok" src="${UI}lv_check_v2.webp" alt="" draggable="false">` : st === 'can' ? '<i class="num-dot"></i>' : ''}</span>
        <span class="lr2-side"><span class="lr-sign"><img data-fill src="${UI}bt_quiz_plank.webp" alt="" draggable="false"><b>Lv.${l}</b></span>
        <small>${st === 'fut' ? `还差 ${sunSvg(11)}${need(l)}` : st === 'can' ? '点我领' : st === 'done' ? '领过了' : ''}</small><small class="lr2-nm">${LV_CHESTS[pk.chest].name}${fr ? ` · ${fr.name}` : ''}</small></span>${here}</${tag}>`;
    }).join('');
    return `<div class="lr2-tile" style="padding-top:${ASPECT}%"><img class="lr2-bg" src="${UI}lv_road_tile.webp" data-fill alt="" draggable="false">${nodes}</div>`;
  }).join('');
  return `${head}<div class="lr2-road">${tiles}</div>`;
}
