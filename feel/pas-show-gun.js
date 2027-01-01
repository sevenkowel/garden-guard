// 枪手八个新被动，一个一个摆给人看（手机试玩屋 phone.js 用）：同一个场面先「没点」再「点满」，演完把两边的数并排写出来
import { GA } from '../public/js/dun/pas-gun.js'; GA.first = 1.2; // 屋子里弹药箱来得早一点，不用等
const put = (g, d, y = 50, k = 'grunt') => { const f = g.spawn(k, 0, 1); Object.assign(f, { x: g.h.x + d, y, z: 0, st: 'move', act: '', hp: 1e6, max: 1e6, cd: 1e9, face: d > 0 ? -1 : 1 }); return f; };
const at = (i, l, V) => { const k = l.find(([t]) => t === i); if (k) V.press(k[1]); }; const joy = (V, x, y = 0) => { V.joy.id = x || y ? 'demo' : null; V.joy.dx = x; V.joy.dy = y; };
const auto = (i, V, t = 4) => { if (i > 10 && i % t === 0) V.press('atk'); }; const count = (g) => { const o = g.wk.on; g.shot = 0; g.wk.on = (e) => { g.shot++; o?.(e); }; }; // 打了几下
const top = (g) => { const f = g.foes[0]; g.top ??= 0; if (f) { const d = (g.hp0 ?? f.hp) - f.hp; if (d > g.top) g.top = d; g.hp0 = f.hp; } }; // 最疼的一下
const pin = (g, X) => { for (const f of g.foes) if (f.x > X) f.x = X; }; // 手机竖着看不宽：怪被打退也留在画面里
// 每个场面：ty 先用哪把枪；n 几帧；x 人站哪；pre 摆怪；each 每一帧做什么；num 演完写什么数（u 是单位，f 是前面的话）
export const GN = { ga1: '手熟', ga2: '响枪', ga3: '侧步', ga4: '两种弹', ga5: '点名', ga6: '拉开', ga7: '补给', ga8: '属性弹' };
export const GSAY = { ga1: '一直打，看枪管变红', ga2: '一直打，等特别响的一枪', ga3: '一边走一边开枪', ga4: '先后跳打，再旁闪打', ga5: '大子弹打中骷髅', ga6: '站远了打', ga7: '打一会儿，去捡箱子', ga8: '下面挑一种属性' };
export const GSC = {
  ga1: { ty: 'katana', n: 430, x: 170, pre: (g) => { put(g, 165); count(g); }, each: (i, g, V) => { auto(i, V); pin(g, 345); }, num: (g) => g.shot, f: '7 秒打了', u: '下' },
  ga2: { ty: 'katana', n: 330, x: 170, pre: (g) => { put(g, 160); }, each: (i, g, V) => { auto(i, V); pin(g, 340); top(g); }, num: (g) => Math.round(g.top), f: '最疼一下', u: '' },
  ga3: { ty: 'great', n: 260, x: 70, pre: (g) => { put(g, 470); }, each: (i, g, V) => { auto(i, V); if (i === 20) g.x0 = g.h.x; joy(V, i > 20 ? 44 : 0); if (i === 258) joy(V, 0); }, num: (g) => Math.round((g.h.x - g.x0) / 40), f: '边打边走了', u: '步' },
  ga4: { ty: 'katana', n: 250, x: 205, pre: (g) => { put(g, 110); put(g, 145, 84); put(g, 65, 18); }, each: (i, g, V) => { pin(g, i < 118 ? 335 : 450); at(i, [[16, 'back'], [44, 'atk'], [132, 'dodge'], [164, 'atk']], V); if (i === 118) { g.hit1 = g.foes.filter((f) => f.hp < f.max - 1).length; g.h.x = 60; g.foes.forEach((f, k) => Object.assign(f, { x: 325 + k * 52, y: 50, z: 0, st: 'move', act: '', vx: 0, hp: f.max })); } if (i > 118 && i < 164) for (const f of g.foes) f.hp = f.max; }, num: (g) => `${g.hit1} 只、${g.foes.filter((f) => f.hp < f.max - 1).length} 只`, f: '打中', u: '' },
  ga5: { ty: 'katana', n: 250, x: 235, pre: (g) => { put(g, 105); }, each: (i, g, V) => { const f = g.foes[0]; pin(g, 345); if (f) Object.assign(f, { crk: 3, crkT: 6, crkM: 6 }); at(i, [[16, 'back'], [44, 'atk']], V); const b = g.way.n['重枪'] || 0; if (b && !g.b1) { g.b1 = i; } if (g.b1 && i === g.b1 + 20) V.press('back'); if (g.b1 && i > g.b1 + 40 && g.wk.ready() === 'big' && !g.h.act) V.press('atk'); if (b > 1 && !g.b2) g.b2 = i; }, num: (g) => (((g.b2 || 250) - g.b1) / 60).toFixed(1), f: '下一颗等了', u: '秒' },
  ga6: { ty: 'katana', n: 200, x: 70, pre: (g) => { put(g, 255); }, each: (i, g, V) => { pin(g, 330); auto(i, V); top(g); }, num: (g) => Math.round(g.top), f: '最疼一下', u: '' },
  ga7: { ty: 'katana', n: 560, x: 165, pre: (g) => { put(g, 175); }, each: (i, g, V) => { pin(g, 350); const b = g.drops.find((d) => d.k === 'ammo' && d.t > 0.5); if (b) { const dx = b.x - g.h.x; const dy = b.y - g.h.y; joy(V, Math.abs(dx) > 20 ? Math.sign(dx) * 44 : 0, Math.abs(dy) > 12 ? Math.sign(dy) * 44 : 0); } else { joy(V, 0); auto(i, V); if (!g.h.act && g.h.face < 0) g.h.face = 1; } if (i === 558) joy(V, 0); }, num: (g) => g.way.n['重枪'] || 0, f: '大子弹', u: '颗' },
  ga8: { ty: 'katana', n: 250, x: 170, pre: (g) => { put(g, 145); put(g, 205, 66); g.h.hp *= 0.5; }, each: (i, g, V) => { auto(i, V); top(g); pin(g, 375); }, num: (g) => Math.round(g.top), f: '最疼一下', u: '' },
};
export const EL = { fire: '火', ice: '冰', light: '电', dark: '暗' }; export const ELSAY = { fire: '打中会着火', ice: '打中会冻住', light: '电会打到旁边', dark: '打中自己回血' };
