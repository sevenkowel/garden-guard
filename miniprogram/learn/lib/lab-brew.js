// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document } from '../../dom/globals.js';
// 实验室：开锅的过程（整屏）和结果弹框（2026-12-26 重做，方案 docs/design/2026-12-26-实验室重做方案.md）
// 用户定：不管成功还是没成功都要弹框，写清花掉了什么、拿到了什么、下一步做什么
// brew：植物跳进锅 → 点锅加三把火（不点也会自己烧开）→ 先亮颜色（看得出多稀有）→ 冲出来；成不成都走同一段，最后才分开
// showWin：接在白光后面，白色剪影 → 揭晓 → 花掉 / 拿到 + 两个按钮；showResult：没成功、种子不够、已经有了
import { plantSvg, rarityTag } from '../../web/art.js';
import { elIcon } from '../../web/kit.js';
import { elementsOf } from '../../web/traits.js';
import { modal, esc, reducedMotion } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { confetti, flash } from '../../web/fx.js';

const LI = (n) => `/sprites/lab/${n}.webp`;
const at = (n) => `/sprites/${n}.webp`;
const pic = (src, cls) => `<img class="${cls}" src="${src}" alt="" draggable="false">`;
const RAR = { 普通: 'n', 稀有: 'r', 史诗: 'e', 传说: 'l', 限定: 'l' };
export const potBg = (wide = window.innerWidth > window.innerHeight) => LI(`room_bg${wide ? '_wide' : ''}`);

// ---------- 开锅 ----------
const T_IN = 1200; const T_FIRE = 520; // 植物都跳进去要 1.2 秒；没人点，半秒多自己旺一下
// ks：放进去的植物；rar：结果多稀有（没成功传 null，亮灰绿色）；返回 Promise，白光那一下才 resolve
export function brew({ ks, rar = null }) {
  return new Promise((done) => {
    const el = document.createElement('div');
    el.className = `brw c-${RAR[rar] || 'x'}`;
    el.innerHTML = `<img class="brw-bg" data-fill="cover" src="${potBg()}" alt="" draggable="false">
      <div class="brw-mid">${pic(at('ui/ui_mvp_glow'), 'brw-rays')}${pic(LI('room_rays'), 'brw-star')}${pic(LI('lab_rune_ring'), 'brw-rune')}
        <div class="brw-pot">${pic(LI('room_pot_idle'), 'brw-p1')}${pic(LI('room_pot_lid'), 'brw-p2')}${pic(LI(rar ? 'room_pot_hot' : 'room_pot_idle'), 'brw-p3')}${pic(LI('room_fire_s'), 'brw-w w1')}${pic(LI('room_fire_m'), 'brw-w w2')}${pic(LI('room_fire_l'), 'brw-w w3')}</div>
        ${ks.map((k, i) => `<div class="brw-in ${['a', 'b', 'c'][i]}">${plantSvg(k, 92)}</div>`).join('')}
        ${[1, 2, 3].map((i) => pic(LI('fx_suck_glow'), `brw-suck s${i}`)).join('')}${pic(LI('lab_puff'), 'brw-puff')}</div>
      <div class="brw-tip"><b>点锅，加把火！</b><span class="brw-fire">${[1, 2, 3].map((i) => `<i class="brw-f f${i}">${elIcon('fire', 38)}</i>`).join('')}</span></div>`;
    document.body.append(el);
    let fire = 0; let early = 0; let ready = false; let tm = 0;
    const cls = (c) => el.classList.add(c);
    const later = (f, ms) => { tm = setTimeout(f, reducedMotion.matches ? ms * 0.5 : ms); };
    const end = () => { cls('bw-pop'); (rar ? sfx.win : sfx.lose)?.(); later(() => { if (rar) flash('#ffffff'); done(); setTimeout(() => el.remove(), 60); }, 460); };
    const step = () => {
      clearTimeout(tm); fire++; cls(`bw${fire}`); sfx.pop?.();
      if (fire < 3) { later(step, T_FIRE); return; }
      ready = false; later(() => { cls('bw-glow'); sfx.fusion?.(); later(end, 640); }, 260);
    };
    el.addEventListener('click', () => { if (ready) step(); else if (!fire) early = Math.min(3, early + 1); });
    later(() => { cls('bw-boil'); ready = true; if (early) { const go = () => { if (early-- > 0 && ready) { step(); if (ready) setTimeout(go, 150); } }; go(); } else later(step, T_FIRE); }, T_IN);
  });
}

// ---------- 结果弹框的几块 ----------
const box2 = (l, r) => `<div class="lr-two"><div><small>${l[0]}</small><p>${l[1]}</p></div><div><small>${r[0]}</small><p>${r[1]}</p></div></div>`;
const btnRow = (btns) => `<div class="lr-btns">${btns.map(([t, , main], i) => `<button class="btn ${main ? 'sun' : 'ghost'}" data-lr="${i}">${esc(t)}</button>`).join('')}</div>`;
const wire = (m, btns) => m.el.addEventListener('click', (e) => {
  const b = e.target.closest('[data-lr]'); if (!b) return;
  sfx.tap(); m.close(); btns[Number(b.dataset.lr)][1]?.();
});
// 没成功 / 种子不够 / 已经有了。art 台子上放什么、left / right 两个格子（[标题, 内容]）、mid 中间一排、say 一句话、sub 小字、btns [[字, 点了做什么, 主按钮]]
export function showResult({ kind, stage = 'n', art, title, left, right, mid = '', say = '', sub = '', btns }) {
  const m = modal(`<div class="lr k-${kind}"><div class="lr-stage"><img class="lr-bg" data-fill="cover" src="${LI(`lab_stage_${stage}`)}" alt="" draggable="false"><div class="lr-art">${art}</div></div>
    <h3>${title}</h3>${box2(left, right)}${mid}${say ? `<p class="lr-say">${say}</p>` : ''}${sub ? `<small class="lr-sub">${sub}</small>` : ''}${btnRow(btns)}</div>`, { className: 'lr-modal' });
  wire(m, btns);
  return m;
}

// ---------- 成功：白色剪影 → 揭晓 ----------
// kind：fuse 普通融合；secret 秘境（先掉下一颗蛋，摇一摇裂开）；duo 双生（两种元素从左右撞上）；shiny 闪光（金光 + 星星圈 + 盖章）
// 剪影只盖植物自己（白图叠在上面再淡掉），别给外面一层加 brightness(0)，光圈会一起变黑
const BOOM = { fire: 'aw_burst_fire', ice: 'aw_burst_ice', earth: 'aw_burst_earth', thunder: 'aw_burst_light', light: 'aw_burst_light', poison: 'aw_burst' };
export function showWin({ key, kind = 'fuse', name, rarity, desc, title = '新植物！', left, right, say = '', btns }) {
  const els = elementsOf(key);
  const booms = kind === 'shiny' ? ['aw_burst_light'] : kind === 'duo' ? [BOOM[els[0]], BOOM[els[1]]] : [kind === 'secret' ? 'aw_burst' : BOOM[els[0]] || 'aw_burst_light'];
  const m = modal(`<div class="fx2 k-${kind}">
      <img class="fx2-bg" data-fill="cover" src="${LI(`lab_stage_${RAR[rarity] || 'n'}`)}" alt="" draggable="false">
      ${pic(at('ui/ui_mvp_glow'), 'fx2-rays')}
      ${kind === 'duo' ? booms.map((n, i) => pic(at(`cards/${n}`), `fx2-half ${i ? 'r' : 'l'}`)).join('') : ''}
      ${booms.map((n, i) => pic(at(`cards/${n}`), `fx2-boom${booms.length > 1 ? (i ? ' r' : ' l') : ''}`)).join('')}
      ${kind === 'secret' ? `<div class="fx2-egg">${pic(LI('lab_egg'), 'fx2-egg1')}${pic(LI('lab_egg_crack'), 'fx2-egg2')}</div>` : ''}
      ${kind === 'shiny' ? `${pic(LI('fx_shiny_aura'), 'fx2-aura')}${pic(LI('fx_shiny_sparkles'), 'fx2-stars')}` : ''}
      <div class="fx2-out">${plantSvg(key, 150)}<span class="fx2-white">${plantSvg(key, 150)}</span></div>
      ${kind === 'shiny' ? pic(LI('lab_stamp_shiny'), 'fx2-stamp') : ''}
    </div>
    <div class="lr k-win wait"><small class="lr-kick">${esc(title)}</small>
      <div class="lr-name"><b>${esc(name)}</b>${rarity ? rarityTag(rarity) : ''}</div>
      ${desc ? `<p class="lr-say">${esc(desc)}</p>` : ''}${box2(left, right)}${say ? `<p class="lr-say">${say}</p>` : ''}${btnRow(btns)}
    </div>`, { dismissible: false, className: 'fusion-modal fx2-modal lr-modal' });
  const box = m.el.querySelector('.fx2');
  const on = (ms, cls, f) => setTimeout(() => { box?.classList.add(cls); f?.(); }, ms);
  const up = kind === 'secret' ? 1500 : 260; const lit = up + 950; // 秘境多等一颗蛋
  on(30, 'popped');
  if (kind === 'secret') on(up - 250, 'crack', () => sfx.pop?.());
  on(up, 'rise');
  on(lit, 'lit', () => { flash('#fff6d0'); confetti(rarity === '传说' || rarity === '限定' || kind !== 'fuse' ? 120 : 70); sfx.levelup?.(); });
  setTimeout(() => { m.el.querySelector('.lr')?.classList.remove('wait'); wire(m, btns); }, lit + 350); // 字先占着位置，揭晓后才露出来，弹框不会跳高
  return m;
}
