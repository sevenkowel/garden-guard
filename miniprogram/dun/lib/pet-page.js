// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 宠物页（12-31，找苔婆婆打开，01-03 起镇上底下「宠物」也能打开）：和铺子同一种素底细线（骨架是 shops.js 的 frame / sheet / ops）。左边苔婆婆，中间它自己在那儿玩（点它有反应），右边写会什么、加什么；最右一列：带上 / 收起来、关闭
//   只写已经有的：别的宠物一个字都不提。第二步（点心、长大）开着时整页换成 pet-feed.js 那一页
import { CREAM } from './ui.js'; import { PETS } from './pet.js'; import { soundPrefs } from '../../web/sound.js'; import { makeFeed } from './pet-feed.js';
export function petPage({ K, ui, c, P, init, tick, frame, sheet, ops, act, state, close, fresh }) {
  const { tx, fit, flow, hit, line } = ui; const { pet } = K; const LIT = '#e9e6dc'; const SEC = '#d9b56a'; const DIM = '#98a0b2'; const two = makeFeed({ K: Object.assign(Object.create(K), { again: fresh }), ui, c, tick, frame, sheet, ops, act, state, close });
  init.pet = () => { const { S, m } = state(); S.a = S.x = m.pet.on || Object.keys(m.pet.own)[0] || 'fox'; S.mine = 0; if (m.pet.two) two.open(); };
  P.pet = (dt) => { if (state().m.pet?.two) { two.draw(dt); return; } tick(dt); const { S, m, T } = state(); const x = S.x; const p = PETS[x]; const on = m.pet.on === x; const hid = soundPrefs().pet === false; const small = ui.W - ui.L - ui.R < 700; const nap = S.note && T < S.note[1] ? S.note[0] : null;
    const F = frame({ bg: 'pg_hall', who: 'granny', t: '小伙伴', lw: small ? 176 : 232, say: nap || (on ? '它可喜欢你啦！' : '它在我这儿睡得香着呢') }); const { x0, lw } = F; const cx = x0 + lw / 2; const y0 = 50; const fy = Math.min(ui.H - 92, 50 + (ui.H - 50) * 0.71); const k = small ? 1.7 : 2.1;
    // 它站的地方：一圈淡淡的光，脚下一块影子
    c.save(); ui.rr(x0 + 1, y0 + 1, lw - 2, ui.H - 8 - y0 - 2, 7); c.clip(); const g = c.createRadialGradient(cx, fy - 60, 10, cx, fy - 60, lw * 0.62); g.addColorStop(0, 'rgba(150,170,215,.24)'); g.addColorStop(1, 'rgba(150,170,215,0)'); c.fillStyle = g; c.fillRect(x0, y0, lw, ui.H); pet.stay({ dt, hx: 60 }); pet.drawAt(cx + 20, fy, k, x); c.restore(); hit(x0 + 8, fy - 160, lw - 16, 180, () => pet.poke(), 'pet'); tx(on ? '点点它' : '在苔婆婆这儿', cx, ui.H - 34, 13.5, DIM, 'center', 700);
    const Z = sheet(F, '#d9a05a'); fit(p.n, Z.x, 33, Z.w - 70, 20, CREAM, 'left', 900); tx(on ? '跟着你' : '歇着', Z.x + Z.w, 34, 13.5, on ? '#8fe0a0' : DIM, 'right', 800); fit(p.full, Z.x, 57, Z.w, 13.5, DIM, 'left', 700); line(Z.x, 76, Z.w); let y = 100;
    const row = (a, b, s) => { tx(a, Z.x, y, 14, SEC, 'left', 800); tx(b, Z.x + ui.wide(a, 14, 800) + 12, y, 17, CREAM, 'left', 800); y += 25; for (const v of flow(s, 14, Z.w, 700)) { tx(v, Z.x, y, 14, LIT, 'left', 700); y += 21; } y += 15; };
    row('本事', p.skill, p.say); row('属性', p.fxText, on ? p.why : '带上它才有'); if (y < ui.H - 60) row('谁能带', '三个人都能', '剑客、格斗家、枪手，换谁都跟着');
    if (hid) for (const [i, v] of flow('设置里选了「不显示」，属性照样有', 13, Z.w, 700).entries()) tx(v, Z.x, ui.H - 42 + i * 18, 13, DIM, 'left', 700);
    const go = (op, say) => { const r = act({ k: 'pet', op, x }, '', 'gear'); if (!r) return; S.note = [say, T + 3]; S.greet = 1.2; if (op === 'on') pet.poke(); };
    ops(F.col, [on ? ['收起来', () => go('off', '好，让它在我这儿歇歇')] : ['带上', () => go('on', '去吧，路上照顾好它'), { main: true }], ['关闭', close]]); };
}
