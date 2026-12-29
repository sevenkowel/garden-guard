// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window } from '../../dom/globals.js';
// 我的创作里的「皮肤」（2026-12-29，第二次）：选谁穿 → 换颜色、加特效 → 戴配件（画布上用手指拖）→ 起名字。配件、颜色、位置都在 ../made.js，规矩在 mk-rule.js
import { esc } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { PLANTS } from '../../web/data.js';
import { PARTS, GLOWS, TINTS, PART_MAX, PART_LIM, madeLayout } from '../../web/made.js';
import { plantSvg, tintImg } from '../../web/art.js';
import * as R from './mk-rule.js';
import { stage, clamp } from './shell.js';

const KINDS = [['帽子', ['straw', 'crown', 'pirate', 'santa', 'flowers', 'cone', 'tophat', 'helmet', 'frost', 'flame', 'patch', 'band']], ['身上', ['shades', 'phones', 'cape', 'cloak', 'pack', 'acorn', 'clover']], ['手里', ['sword', 'blade', 'bow', 'hammer', 'staff', 'can', 'shovel']], ['别的', ['boots', 'shoes', 'star', 'sun']]];
const T = 12; const Z = 366; const HI = 390; // 画布里植物那块方图放哪儿、多大
export const skinPic = (w, s) => plantSvg(w.plant, s, false, { made: w });
export const skinHtml = (w, cls = '', attrs = '', extra = '') => { const inner = `<span class="mk-sk">${skinPic(w, 92)}<b>${esc(w.name)}</b></span>${extra}`; return attrs ? `<button class="mk-c ${cls}" ${attrs}>${inner}</button>` : `<div class="mk-c ${cls}">${inner}</div>`; };
const name = (u) => u.slice(9, -5); // '/sprites/skins/x.webp' → 'skins/x'

export function skinPages(U) {
  const { q, qa, page, btn, hd, tip } = U; const D = () => U.draft.w; const N = 4; let sel = -1; let cat = 0; const back = [];
  const info = (w) => `<div class="mk-big">${skinPic(w, 190)}</div><p class="mk-num mk-mid">给${esc(PLANTS[w.plant]?.name || '一株植物')}穿的${w.parts.length ? `，戴了${w.parts.map((p) => PARTS[p.p][0]).join('、')}` : ''}</p>`;

  function step(i) {
    const w = D(); const go = (n) => { U.keep(); step(n); }; const base = { title: '做皮肤', top: (i + 1) / N, rt: `${i + 1} / ${N}`, back: i ? () => go(i - 1) : U.home }; const next = { next: () => { sfx.tap(); go(i + 1); } }; const nb = btn('下一步', 'next');
    if (i === 0) {
      page({ ...base, body: `${hd('做好了它就能穿上', '给谁做一件？')}<div class="mk-pl">${Object.keys(U.plants).map((k) => `<button class="${k === w.plant ? 'on' : ''}" data-k="pl" data-v="${k}" aria-label="${esc(U.plants[k])}">${plantSvg(k, 58, false, null)}</button>`).join('')}</div>`, foot: nb, on: { ...next, pl: (v) => { w.plant = v; qa('.mk-pl button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); } } }); return;
    }
    if (i === 1) {
      const see = () => { q('.mk-big').innerHTML = skinPic(w, window.innerHeight < 720 ? 108 : 168); }; const pick = (k, v) => { w[k] = v; sfx.tap(); qa(`[data-k="${k}"]`).forEach((b) => b.classList.toggle('on', b.dataset.v === v)); see(); };
      page({ ...base, body: `<div class="mk-big"></div><h3 class="mk-h">换个颜色</h3><div class="mk-ts">${Object.keys(TINTS).map((k) => `<button class="${k === w.tint ? 'on' : ''}" data-k="tint" data-v="${k}" aria-label="${TINTS[k][0]}">${skinPic({ plant: w.plant, tint: k, glow: '', parts: [] }, 52)}</button>`).join('')}</div>
        <h3 class="mk-h">身后的特效</h3><div class="mk-ts g">${[['', '没有'], ...Object.entries(GLOWS).map(([k, v]) => [k, v[0], v[1]])].map(([k, n, u]) => `<button class="${k === w.glow ? 'on' : ''}" data-k="glow" data-v="${k}">${u ? `<img src="${u}" width="40" height="40" alt="" draggable="false">` : ''}<small>${n}</small></button>`).join('')}</div>`, foot: nb, on: { ...next, tint: (v) => pick('tint', v), glow: (v) => pick('glow', v) } }); see(); return;
    }
    if (i === 2) { dress(base, nb, next); return; }
    page({ ...base, get: () => { w.name = R.str(q('.mk-name').value, R.SKIN_NAME); }, body: `${hd('最后一步', '给这件皮肤起个名字')}<input class="mk-in mk-name" maxlength="${R.SKIN_NAME}" placeholder="最多 ${R.SKIN_NAME} 个字" value="${esc(w.name)}" aria-label="名字"><div class="mk-big">${skinPic(w, 200)}</div><button class="ak-link" data-k="ai">请 AI 出个主意</button>`, foot: btn('做好了', 'save'), on: { save: U.save, ai: () => { w.name = R.str(q('.mk-name').value, R.SKIN_NAME); U.ai(); } } });
  }

  // 戴配件：画布上拖着放，底下的按钮改大小、转、翻面、放到身后
  function dress(base, nb, next) {
    const w = D(); let st = null; let drag = null; if (sel >= w.parts.length) sel = -1; back.length = 0; const snap = () => { back.push(JSON.stringify(w.parts)); if (back.length > 30) back.shift(); };
    const stop = () => { st?.stop(); st = null; }; const at = (p) => [T + p.x * Z, T + p.y * Z, p.s * Z, p.s * PARTS[p.p][2] * Z];
    page({ ...base, back: () => { stop(); base.back(); }, body: `<div class="mk-cv"><canvas class="cl-cv" data-touch="1"></canvas></div><div class="mk-tools"></div><div class="mk-chips mk-cats" data-long>${KINDS.map(([n], j) => `<button class="${j === cat ? 'on' : ''}" data-k="cat" data-v="${j}">${n}</button>`).join('')}</div><div class="mk-pts" data-long></div>`, foot: nb,
      on: { next: () => { stop(); next.next(); }, cat: (v) => { cat = +v; qa('.mk-cats button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); list(); }, add: (k) => { if (w.parts.length >= PART_MAX) { tip(`最多戴 ${PART_MAX} 样，先拿掉一样`); return; } snap(); const [, , , [x, y, s], b] = PARTS[k]; w.parts.push({ p: k, x, y, s, r: 0, ...(b ? { b: 1 } : {}) }); sel = w.parts.length - 1; sfx.pop?.(); redo(); },
        t: (k) => { if (k === 'undo') { const l = back.pop(); if (!l) return; w.parts = JSON.parse(l); sel = Math.min(sel, w.parts.length - 1); redo(); return; } const p = w.parts[sel]; if (!p) return; snap(); sfx.tap(); const [a, b] = PART_LIM.s; if (k === 'big') p.s = Math.min(b, p.s * 1.12); else if (k === 'small') p.s = Math.max(a, p.s / 1.12); else if (k === 'left') p.r = ((p.r - 15 + 540) % 360) - 180; else if (k === 'right') p.r = ((p.r + 15 + 540) % 360) - 180; else if (k === 'flip') { if (p.f) delete p.f; else p.f = 1; } else if (k === 'behind') { if (p.b) delete p.b; else p.b = 1; } else { w.parts.splice(sel, 1); sel = -1; } redo(); } } });
    const list = () => { q('.mk-pts').innerHTML = KINDS[cat][1].map((k) => `<button data-k="add" data-v="${k}" aria-label="${PARTS[k][0]}"><img src="${PARTS[k][1]}" alt="" draggable="false" style="${PARTS[k][2] > 1 ? 'height:46px' : 'width:46px'}"></button>`).join(''); };
    const tools = () => { const p = w.parts[sel]; q('.mk-tools').innerHTML = p ? [['small', '小'], ['big', '大'], ['left', '左转'], ['right', '右转'], ['flip', '翻面'], ['behind', p.b ? '放前面' : '放后面'], ['del', '拿掉']].map(([k, n]) => `<button data-k="t" data-v="${k}">${n}</button>`).join('') : `<p>${w.parts.length ? '点一下它身上的东西，就能改' : '在下面挑一样，再用手指拖'}</p>${back.length ? '<button data-k="t" data-v="undo">退一步</button>' : ''}`; };
    const redo = () => { tip(''); tools(); U.keep(); st?.draw(); };
    const hit = (x, y) => { const l = w.parts.map((p, j) => [p, j]); l.sort((a, b) => (a[0].b ? 0 : 1) - (b[0].b ? 0 : 1)); if (sel >= 0) l.push([w.parts[sel], sel]); for (let j = l.length - 1; j >= 0; j--) { const [p, k] = l[j]; const [a, b, m, n] = at(p); const r = (-p.r * Math.PI) / 180; const dx = x - a; const dy = y - b; if (Math.abs(dx * Math.cos(r) - dy * Math.sin(r)) < Math.max(24, m * 0.46) && Math.abs(dx * Math.sin(r) + dy * Math.cos(r)) < Math.max(24, n * 0.46)) return k; } return -1; };
    st = stage(q('.cl-cv'), HI, {
      draw(g) {
        const { c } = g; g.box(0, 0, 390, g.H, 18, '#dff0c4'); const lay = madeLayout(w); const one = (l) => g.pic(name(l.url), T + l.x * Z, T + l.y * Z, l.w * Z, l.w * l.ar * Z, { rot: (l.r * Math.PI) / 180, flip: l.f });
        lay.back.forEach(one); let i = g.img(`plants/${w.plant}`); if (i.complete !== false && i.width) { if (lay.tint) i = tintImg(i, lay.tint); c.drawImage(i, T + lay.base.x * Z, T + lay.base.y * Z, lay.base.w * Z, lay.base.w * Z); } lay.front.forEach(one);
        const p = w.parts[sel]; if (p) { const [a, b, m, n] = at(p); c.save(); c.translate(a, b); c.rotate((p.r * Math.PI) / 180); c.setLineDash?.([8, 6]); g.box(-m / 2 - 5, -n / 2 - 5, m + 10, n + 10, 10, null, '#e0621a', 3); c.setLineDash?.([]); c.restore(); }
      },
      hand(ph, x, y) { if (ph === 'down') { sel = hit(x, y); if (sel >= 0) { snap(); const p = w.parts[sel]; drag = { p, dx: p.x - (x - T) / Z, dy: p.y - (y - T) / Z, x: p.x, y: p.y }; } tools(); } else if (ph === 'move' && drag) { drag.p.x = clamp((x - T) / Z + drag.dx, 0, 1); drag.p.y = clamp((y - T) / Z + drag.dy, 0, 1); } else if (ph === 'up') { if (drag) { if (drag.p.x === drag.x && drag.p.y === drag.y) back.pop(); U.keep(); } drag = null; } },
    }); list(); tools(); U.stopper(stop); dbg.st = st;
  }
  const dbg = { get sel() { return sel; }, st: null, T, Z }; return { step, info, dbg };
}
