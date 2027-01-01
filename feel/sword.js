// 手机上看四种剑（2027-01-01）：竖着拿就能玩，上面挑剑，中间是真的游戏画面，下面摇杆和大按钮。只给家里 Wi-Fi 用，feel/sword.sh 开；不读写存档，角色是编的
import { openView } from '/public/js/dun/view.js'; import { useCls } from '/public/js/dun/cls.js'; import { statAt, labOf } from './lab.js';
const $ = (q) => document.querySelector(q); const S = { ty: 'katana' };
const W = [['katana', '太刀', '四下连着砍，顺不顺？'], ['mace', '钝器', '砸下去，有没有分量？'], ['great', '巨剑', '两只手有没有都握着剑？'], ['ext', '光剑', '光刃是不是从手里出来？']];
let V = null; const stat = () => ({ ...statAt('sword', 30, true, S.ty, 'none') }); let meta = null; const make = () => { useCls('sword'); meta = { stat: stat(), clear: {}, wins: 9 }; }; make();
// 一直是这两只怪：打不死、不还手，想看挨打就点「挨一下」
const lab = () => { const l = labOf({ lv: 30, diff: 0, boss: 0, n: 1 }); l.rooms[0].waves = [{ at: 0, lk: [40, 960], foes: ['grunt', 'grunt'] }]; return l; };
const calm = () => { const g = V?.g; if (!g) return; g.h.hp = g.h.max; for (const f of g.foes) { f.cd = 9; if (!f.fat) { f.fat = 1; f.max *= 6; f.hp = f.max; } if (!f.dead && f.hp < f.max * 0.6) f.hp = f.max; } };
const go = () => { make(); if (V) { V.paused = false; V.start('i1', 0, 0); } paint(); };
const btn = (box, t, fn) => { const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = t; b.addEventListener('click', fn); $(box).append(b); return b; };
const wb = W.map(([ty, n]) => btn('#top', n, () => { if (S.ty !== ty) { S.ty = ty; go(); } }));
const hurt = (big) => { const g = V?.g; if (!g || V.page !== 'play' || V.paused) return; g.h.inv = 0; g.hurtMe(5, -g.h.face, big); }; btn('#hit', '挨一下', () => hurt(false)); btn('#hit', '打飞', () => hurt(true));
const paint = () => { wb.forEach((b, i) => { b.className = W[i][0] === S.ty ? 'btn sun' : 'btn ghost'; }); $('#say').textContent = `请你看：${W.find((w) => w[0] === S.ty)[2]}`; }; paint();
// 画面放哪儿：宽不小于高，游戏才不会自己转成横的
const fit = () => { const w = innerWidth; const h = innerHeight; const land = w > h && h <= 520; const t0 = $('#top').offsetHeight; const row = $('#row'); row.style.top = `${t0}px`; const t = land ? 0 : t0 + 46; const H = land ? h : Math.min(w, 520, h - t - 232); const r = $('#rm').style; document.documentElement.style.setProperty('--t', `${t}px`); document.documentElement.style.setProperty('--h', `${Math.round(H)}px`); r.setProperty('--t', `${t}px`); r.setProperty('--h', `${Math.round(H)}px`); V?.st.resize(); }; fit();
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300));
// 摇杆、按钮：直接交给游戏，和它自己的按键走同一条路
const J = $('#joy'); let jid = null; const mv = (e) => { const r = J.getBoundingClientRect(); let x = e.clientX - r.left - r.width / 2; let y = e.clientY - r.top - r.height / 2; const l = Math.hypot(x, y); const k = l > 52 ? 52 / l : 1; x *= k; y *= k; $('#knob').style.transform = `translate(${x}px,${y}px)`; if (V) { V.joy.id = 'p'; V.joy.dx = x; V.joy.dy = y; } };
const off = () => { jid = null; $('#knob').style.transform = ''; if (V) { V.joy.id = null; V.joy.dx = V.joy.dy = 0; } };
J.addEventListener('pointerdown', (e) => { e.preventDefault(); jid = e.pointerId; try { J.setPointerCapture(jid); } catch { /* 旧浏览器 */ } mv(e); }); J.addEventListener('pointermove', (e) => { if (e.pointerId === jid) mv(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) J.addEventListener(n, (e) => { if (e.pointerId === jid) off(); });
for (const [k, t] of [['atk', '普攻'], ['jump', '跳'], ['dodge', '闪身'], ['back', '后跳']]) { const b = document.createElement('button'); b.className = `k ${k}`; b.textContent = t; $('#pad').append(b); const up = () => { b.classList.remove('on'); V?.held.delete(`k${k}`); }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* 旧浏览器 */ } b.classList.add('on'); if (V?.page === 'play') { V.held.set(`k${k}`, { k, t: 0 }); V.press(k); } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up); }
for (const n of ['touchstart', 'touchmove']) document.addEventListener(n, (e) => { if (!e.target.closest?.('.btn')) e.preventDefault(); }, { passive: false }); document.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { off(); if (!document.hidden && V) setTimeout(() => { V.paused = false; }, 50); }); // 切出去再回来接着玩
V = await openView({ cls: () => 'sword', meta: () => meta, easy: 0.8, dun: 'i1', diff: 0, test: true, lab, labEsc: () => { }, labEnd: () => go(), labDraw: calm }); V.leave = V.close = () => { }; V.clean = true; fit(); window.__feel = { V, S, go };
