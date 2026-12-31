// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { confirm } from '../../dom/globals.js';
// 领养小狐狸那一段（12-31，约 9 秒）：就在镇上演，不换画面。镜头推近 → 篮子动了 → 探出脑袋 → 苔婆婆递饼干 → 它跳出来、闻你的手 → 蹦起来认主人 → 一张小卡写清会什么
//   点一下就跳到那张卡（没有坏处）；一开始就记下来了，半路关掉也不会丢。第一次见面以前，篮子就摆在苔婆婆脚边，露着两只耳朵
import { cl, mix, CREAM, GOLD } from './ui.js'; import { PETS } from './pet.js';
const { min, max, abs, sin, PI, floor } = Math; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
export const BX = 58; const BY = 30; const HX = 176; const CARD = 9.4; // 篮子、孩子站在苔婆婆右边多远；几秒出卡
const SAY = [[0.5, 2.7, '嘘，篮子里有个小家伙'], [3.0, 4.9, '它听见你的脚步，醒啦！'], [5.2, 7.2, '来，让它闻闻你的手'], [7.5, 9.6, '哎呀，它认准你啦！']];
export function makeAdopt({ K, ui, pet, c, img, ok, h, walkTo, npc }) {
  let t = 0; let on = false; let kind = 0; let pop = 9; let z = 0; let wait = 0; let sh = 0; const A = pet.act; const p = pet.p; const snd = (k, o) => K.snd?.(k, o); const bx = npc.at + BX;
  const ready = () => ok(img('pet_fox')) && ok(img('pet_basket')); const at = (a, dt) => t >= a && t - dt < a; const frame = (k) => { kind = k; pop = 0; };
  const start = () => { if (on) return; K.act({ k: 'pet', op: 'own', x: 'fox' }); on = true; t = 0; kind = 0; pop = 9; wait = 0; pet.busy = true; A.who = 'fox'; A.at('town'); A.reset(bx, BY + 1, 1); walkTo(npc.at + HX, 46, null, -1); };
  const seat = () => { kind = 2; A.reset(h.x - 66, h.y + 7, 1); p.sit = 1; p.idle = 1.3; };
  const skip = () => { if (t >= CARD) return; h.x = npc.at + HX; h.y = 46; h.gx = h.gy = 0; h.face = -1; walkTo(h.x, h.y); seat(); t = CARD; sh = 1; ui.pop(); };
  const done = () => { on = false; pet.busy = false; snd('confirm'); };
  const step = (dt) => {
    z += ((on ? 1 : 0) - z) * min(1, dt * 4.2); if (z < 0.004) z = 0; pop += dt; if (!on) return; if (t > 2.5 && t < 2.7 && !ready()) { wait += dt; if (wait > 8) skip(); return; } /* 图还在路上：停在篮子动的那一下等 */ const t0 = t; t += dt; if (t0 < CARD && t >= CARD) { sh = 0; ui.pop(); }
    A.tick(dt); const s = A.base(); if (at(2.75, dt)) { frame(1); snd('pop', {}); snd('yip', { vol: 0.9 }); } p.hf = h.face;
    if (t < 5) return; if (at(5, dt)) { frame(2); A.reset(bx, BY + 1, 1); p.z = 26; p.vz = 218; p.vx = 88; p.vy = 24; snd('yip', { vol: 1 }); snd('jump'); }
    if (t < 7.45) { if (p.z > 0) { s.face = 'bark'; } else if (t < 5.95) { A.still(dt); s.three = true; s.wag = [0.3, 12]; } else if (abs(h.x - 53 - p.x) > 5 && t < 6.9) { A.walk(dt, h.x - 52, h.y + 7, 120, 4); A.sniff(t, io((t - 5.95) / 0.3)); } else { A.still(dt); A.face(1); A.sniff(t, io((7.42 - t) / 0.2)); } }
    else { if (at(7.45, dt)) A.go('joy'); if (p.mode === 'joy') A.react(dt, h.x); else if (abs(h.x - 66 - p.x) > 7 && t < CARD + 1) A.walk(dt, h.x - 66, h.y + 7, 90, 5); else { A.still(dt); A.idle(dt, h.x); if (p.idle > 6.9) p.idle = 1.2; } }
    A.move(dt);
  };
  // 篮子：k 0 露着耳朵 1 探头 2 空的；换样子那一下先压扁再弹起来
  const basket = (x, y, T) => { const i = img('pet_basket'); if (!ok(i)) return; const w = i.width / 3; const k = 0.35; const u = pop < 0.42 ? sin(pop * 22) * (1 - pop / 0.42) * 0.13 : 0; const near = on ? (t > 1 && t < 1.5) || (t > 1.75 && t < 2.6) : T % 4.2 < 0.5; const r = kind === 0 && near ? sin(T * 34) * 0.045 : 0; c.fillStyle = 'rgba(30,14,40,.34)'; c.beginPath(); c.ellipse(x, y + 1, 45, 8, 0, 0, 7); c.fill(); c.save(); c.translate(x, y + 2); c.rotate(r); c.scale(1 - u * 0.7, 1 + u); c.drawImage(i, kind * w, 0, w, i.height, (-w * k) / 2, -i.height * k, w * k, i.height * k); c.restore(); };
  const line = () => { for (const [a, b, s] of SAY) if (t >= a && t < b) return [s, cl(min((t - a) / 0.15, (b - t) / 0.2))]; return null; };
  // 压在最上面的一层：上下黑边、说的话、最后那张卡。zx zy：镜头推近以后，街上一点在屏幕哪儿
  const over = (VW, VH, zx, zy) => {
    if (z > 0) { const b = 26 * io(z); c.fillStyle = '#0b0c14'; c.fillRect(0, 0, VW, b); c.fillRect(0, VH - b, VW, b); } if (!on) return; ui.block(); const l = line();
    if (l && t < CARD) { const w = ui.wide(l[0], 16, 800) + 34; const gx = zx(npc.at); const x = cl(gx, w / 2 + 12, VW - w / 2 - 12); const y = max(34, zy(npc.y) - 122 * 1.3 - 52); c.globalAlpha = l[1]; ui.rr(x - w / 2, y, w, 36, 16); c.fillStyle = '#fff8e2'; c.fill(); c.strokeStyle = '#6e4a1a'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(gx - 7, y + 35); c.lineTo(gx + 7, y + 35); c.lineTo(gx, y + 45); c.closePath(); c.fillStyle = '#fff8e2'; c.fill(); ui.tx(l[0], x, y + 18.5, 16, '#4a2a12', 'center', 800); c.globalAlpha = 1; }
    if (t < CARD) { ui.tx('点一下跳过', VW - ui.R - 4, VH - 12.5, 13, '#b9bccb', 'right', 700); ui.hit(0, 0, VW, VH, skip, 'skip'); return; }
    const P = PETS.fox; const u = io((t - CARD) / 0.28); const w = min(268, VW * 0.44); const x = VW - ui.R - w + (1 - u) * 40; const H = 262; const y = (VH - H) / 2; c.globalAlpha = u; ui.flat = true; ui.box(x, y, w, H, 10, 'rgba(24,26,34,.97)', 'rgba(255,255,255,.16)'); const X = x + 18; const W = w - 36; ui.tx('小狐狸跟着你了', X, y + 28, 20, GOLD, 'left', 800); ui.line(X, y + 47, W); let q = y + 68; const row = (a, b, s) => { ui.tx(a, X, q, 13.5, '#d9b56a', 'left', 800); ui.tx(b, X + 44, q, 16, CREAM, 'left', 800); q += 22; for (const v of ui.flow(s, 13.5, W, 700)) { ui.tx(v, X, q, 13.5, '#c3c8d6', 'left', 700); q += 19; } q += 9; };
    row('本事', P.skill, P.say); row('属性', P.fxText, P.why); ui.btn(X, y + H - 60, W, 44, '一起走', done, { main: true, z: 17 }); ui.flat = false; c.globalAlpha = 1;
  };
  /* 它站在孩子前面一点：剑尖不挡它的脸 */
  return { start, skip, done, step, basket, over, get on() { return on; }, get t() { return t; }, get z() { return io(z); }, get card() { return on && t >= CARD; }, by: BY, bx, pose: () => (on && t > 5 ? 1 : 0), ready: () => { img('pet_basket'); img('pet_fox'); }, key: (k) => { if (['enter', ' ', 'j', 'escape'].includes(k)) (t >= CARD ? done : skip)(); } };
}
void mix; void PI; void floor;
