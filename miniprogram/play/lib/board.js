// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 棋盘类小游戏公用的几样：绿格子桌布、上面一排（对手 + 说的话 + 第几档）、面对面时的牌子
import { W } from './kit.js';
export const RIVAL = ['刚学会的', '学了一阵的', '认真下的', '很会算的', '最厉害的'];
export function felt(K) { const { ctx } = K; ctx.fillStyle = '#5f8f7a'; ctx.fillRect(0, 0, W, K.H); ctx.fillStyle = '#578571'; for (let i = 0; i < 9; i++) for (let j = 0; j < 15; j++) if ((i + j) % 2) ctx.fillRect(i * 46, K.y0 + j * 62, 46, 62); }
export function talker(K, pic, text, right) { const y = K.y0 + 40; K.pic(pic, 44, y + 4, 60); K.paper(82, y - 18, Math.min(236, K.wide(text, 16) + 28), 36, 14); K.tx(text, 96, y + 1, 16, '#5a3414', 'left'); if (right) K.tx(right, W - 14, y + 1, 14, '#fff3cf', 'right'); }
// 上面那个人看的：转 180°，坐在对面正好是正的
const flipAt = (K, cy, fn) => { const { ctx } = K; ctx.save(); ctx.translate(W / 2, cy); ctx.rotate(Math.PI); ctx.translate(-W / 2, -cy); fn(); ctx.restore(); };
// 两个人面对面下（12-26）：棋盘放正中，上下各一块牌子 + 一排按钮，上面那份倒过来
//   twoTop：棋盘画多高 → 顶边在哪；上下各要留 TWO 这么高
export const TWO = 90;
export const twoTop = (K, h) => K.y0 + (K.y1 - K.y0 - h) / 2;
//   s：0 下面（先走的）/ 1 上面。tag(s) → [字, 轮到没有]；btns(s) → [{ t 字, fn, kind, on 现在能不能点 }]
export function twoSides(K, top, bot, tag, btns) {
  for (const s of [0, 1]) {
    const row = s ? top - 90 : bot + 46; const ty = s ? top - 23 : bot + 23; const [t, on] = tag(s); const list = btns(s); const n = list.length; const w = n > 2 ? 112 : 140; const gap = n > 2 ? 10 : 20; const x0 = (W - w * n - gap * (n - 1)) / 2;
    const face = (cy, fn) => (s ? flipAt(K, cy, fn) : fn()); const tw = Math.max(136, K.wide(t, 16) + 30);
    face(ty, () => { K.pill((W - tw) / 2, ty - 15, tw, 30, on ? '#fff6dc' : 'rgba(255,246,220,.35)'); K.tx(t, W / 2, ty + 1, 16, on ? '#7a4416' : '#fff3cf'); });
    face(row + 22, () => list.forEach((o, i) => { const x = x0 + i * (w + gap); if (o.on) { K.btn(x, row, w, 44, o.t, null, o.kind || 'cream', 16); return; } K.pill(x + 3, row + 3, w - 6, 37, 'rgba(255,246,220,.2)'); K.tx(o.t, x + w / 2, row + 22, 16, 'rgba(255,243,207,.75)'); }));
    list.forEach((o, i) => { const x = x0 + i * (w + gap); if (o.on) K.hit(s ? W - x - w : x, row, w, 44, () => { K.sfx.tap(); o.fn(); }); });
  }
}
// 认输要点两下：第一下变成「真的认输？」，3 秒不点就算了
export function giveUp(K, fn) { let who = -1; let till = 0; return (s) => { const ask = who === s && K.T < till; return { t: ask ? '真的认输？' : '认输', kind: ask ? 'yellow' : 'cream', on: true, fn: () => { if (ask) { who = -1; fn(s); } else { who = s; till = K.T + 3000; } } }; }; }
