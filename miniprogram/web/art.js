// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document, screen, Image } from '../dom/globals.js';
// 卡通植物和怪物（SVG），都是自己画的
// 「零件式」画法：身体形状 + 配色 + 配件自由组合，60 种植物风格统一又各有特点
// 立体感来自：径向渐变 + 粗描边 + 高光 + 地面阴影

import { ownArt } from './redraw.js';
import { TINTS, tintCss, madeLayout } from './made.js';
import { query } from './platform.js';
import { watchImg } from './loading.js';
import { SKINS, SKIN_THEMES, SKIN_V3, SKIN_V3_KIDS, SKIN_V3_READY, PLANTS, CARD_SKILLS, CARD_SKILL_OF_BODY, RARITY_TAG, HIDDEN_PLANTS, GAME_PLANTS, ZTYPES, ADV_BOSS2 } from './data.js';

// 渐变 id 要全页唯一：带随机前缀，即使同一页面里有多份图也不会串色
const PFX = Math.random().toString(36).slice(2, 6);
let seq = 0;
const uid = () => `g${PFX}${(seq++).toString(36)}`;

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// 把颜色 a 往 b 混合 t（0~1）
function mix(a, b, t) {
  const x = hex(a); const y = hex(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const light = (c, t = 0.45) => mix(c, '#ffffff', t);
const dark = (c, t = 0.45) => mix(c, '#000000', t);

function radial(id, c) {
  return `<radialGradient id="${id}" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="${light(c, 0.5)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${dark(c, 0.25)}"/></radialGradient>`;
}
function linear(id, c) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light(c, 0.35)}"/><stop offset="1" stop-color="${dark(c, 0.2)}"/></linearGradient>`;
}

const OUT = '#2b2113'; // 统一的深色描边
const SW = 3.2;

// ---------- 通用零件 ----------

const shadow = (rx = 26) => `<ellipse cx="50" cy="95" rx="${rx}" ry="4.5" fill="#000" opacity=".18"/>`;

function eyes(x, y, s = 1, { look = 1, angry = false, sleepy = false } = {}) {
  const e = (ex) => sleepy
    ? `<path d="M${ex - 4.5 * s} ${y} Q${ex} ${y + 3.5 * s} ${ex + 4.5 * s} ${y}" stroke="${OUT}" stroke-width="${2.4 * s}" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="${ex}" cy="${y}" rx="${4.6 * s}" ry="${5.6 * s}" fill="#fff" stroke="${OUT}" stroke-width="${1.6 * s}"/>
       <circle cx="${ex + 1.2 * s * look}" cy="${y + 0.8 * s}" r="${2.7 * s}" fill="${OUT}"/>
       <circle cx="${ex + 2.2 * s * look}" cy="${y - 0.6 * s}" r="${1 * s}" fill="#fff"/>`;
  const brows = angry
    ? `<path d="M${x - 11 * s} ${y - 9 * s} L${x - 3 * s} ${y - 5.5 * s} M${x + 11 * s} ${y - 9 * s} L${x + 3 * s} ${y - 5.5 * s}" stroke="${OUT}" stroke-width="${2.4 * s}" stroke-linecap="round"/>`
    : '';
  return e(x - 6.5 * s) + e(x + 6.5 * s) + brows;
}
const smile = (x, y, s = 1) => `<path d="M${x - 5 * s} ${y} Q${x} ${y + 5.5 * s} ${x + 5 * s} ${y}" stroke="${OUT}" stroke-width="${2.2 * s}" fill="${dark('#c0392b', 0.1)}" stroke-linecap="round"/>`;
const cheeks = (x, y, s = 1) => `<ellipse cx="${x - 12 * s}" cy="${y}" rx="${3.4 * s}" ry="${2.2 * s}" fill="#ff7f8f" opacity=".5"/><ellipse cx="${x + 12 * s}" cy="${y}" rx="${3.4 * s}" ry="${2.2 * s}" fill="#ff7f8f" opacity=".5"/>`;
const shine = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".55" transform="rotate(-25 ${x} ${y})"/>`;

function stem(id) {
  return `
    <path d="M50 95 Q47 78 50 62" stroke="${OUT}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M50 95 Q47 78 50 62" stroke="#4fa944" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M49 86 Q32 80 22 90 Q36 98 49 89Z" fill="url(#${id})" stroke="${OUT}" stroke-width="${SW - 0.6}" stroke-linejoin="round"/>
    <path d="M51 83 Q68 74 80 84 Q66 93 51 86Z" fill="url(#${id})" stroke="${OUT}" stroke-width="${SW - 0.6}" stroke-linejoin="round"/>
    <path d="M47 88 Q36 87 28 90 M53 85 Q64 82 73 84" stroke="${dark('#5cc24f', 0.35)}" stroke-width="1.2" fill="none"/>`;
}

// ---------- 身体 ----------

function peaHead(cx, cy, r, g, c) {
  return `
    <path d="M${cx - r * 0.75} ${cy - r * 0.55} Q${cx - r * 1.35} ${cy - r * 1.25} ${cx - r * 0.55} ${cy - r * 1.2} Q${cx - r * 0.7} ${cy - r * 0.95} ${cx - r * 0.35} ${cy - r * 0.85}Z" fill="url(#${g})" stroke="${OUT}" stroke-width="${SW - 0.8}" stroke-linejoin="round"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${g})" stroke="${OUT}" stroke-width="${SW}"/>
    <path d="M${cx + r * 0.55} ${cy - r * 0.36} h${r * 0.75} a${r * 0.12} ${r * 0.12} 0 0 1 ${r * 0.12} ${r * 0.12} v${r * 0.48} a${r * 0.12} ${r * 0.12} 0 0 1 -${r * 0.12} ${r * 0.12} h-${r * 0.75}Z" fill="url(#${g})" stroke="${OUT}" stroke-width="${SW - 0.4}" stroke-linejoin="round"/>
    <ellipse cx="${cx + r * 1.4}" cy="${cy}" rx="${r * 0.2}" ry="${r * 0.42}" fill="url(#${g})" stroke="${OUT}" stroke-width="${SW - 0.6}"/>
    <ellipse cx="${cx + r * 1.42}" cy="${cy}" rx="${r * 0.1}" ry="${r * 0.26}" fill="${dark(c, 0.55)}"/>
    ${shine(cx - r * 0.42, cy - r * 0.45, r * 0.32, r * 0.18)}
    ${eyes(cx - r * 0.05, cy - r * 0.12, r / 22)}`;
}

const BODY = {
  pea(s, g) {
    const heads = s.heads || 1;
    if (heads === 1) return stem(g.leaf) + peaHead(44, 42, 22, g.body, s.c);
    if (heads === 2) return stem(g.leaf) + peaHead(36, 50, 17, g.body, s.c) + peaHead(46, 28, 17, g.body, s.c);
    return stem(g.leaf) + peaHead(30, 56, 14, g.body, s.c) + peaHead(48, 46, 14, g.body, s.c) + peaHead(36, 24, 14, g.body, s.c);
  },
  nut(s, g) {
    const tall = s.tall;
    const ry = tall ? 44 : 37;
    const cy = tall ? 50 : 56;
    return `${shadow(28)}
      <ellipse cx="50" cy="${cy}" rx="31" ry="${ry}" fill="url(#${g.body})" stroke="${OUT}" stroke-width="${SW}"/>
      <path d="M30 ${cy - 18} q6 -4 10 2 M64 ${cy - 22} q6 3 3 9 M28 ${cy + 16} q6 -4 9 2 M66 ${cy + 18} q-5 -3 -8 3" stroke="${dark(s.c, 0.35)}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      ${shine(38, cy - ry * 0.55, 9, 5)}
      ${eyes(50, cy - 4, 1.05)}${cheeks(50, cy + 6)}${smile(50, cy + 8)}`;
  },
  flower(s, g) {
    let petals = '';
    const n = s.petalCount || 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 360;
      petals += `<ellipse cx="50" cy="15" rx="8" ry="13" fill="url(#${g.petal})" stroke="${OUT}" stroke-width="2" transform="rotate(${a} 50 40)"/>`;
    }
    return `${stem(g.leaf)}${petals}
      <circle cx="50" cy="40" r="19" fill="url(#${g.body})" stroke="${OUT}" stroke-width="${SW}"/>
      ${shine(43, 33, 6, 3.5)}${eyes(50, 37, 0.85)}${cheeks(50, 45, 0.8)}${smile(50, 46, 0.8)}`;
  },
  mushroom(s, g) {
    return `${shadow(22)}
      <path d="M34 58 Q32 92 50 93 Q68 92 66 58Z" fill="url(#${g.stemC})" stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round"/>
      ${eyes(50, 70, 0.8)}${cheeks(50, 78, 0.75)}${smile(50, 79, 0.7)}
      <path d="M10 58 Q10 12 50 10 Q90 12 90 58 Q70 66 50 64 Q30 66 10 58Z" fill="url(#${g.body})" stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round"/>
      <ellipse cx="32" cy="32" rx="8" ry="6" fill="${light(s.c, 0.75)}" stroke="${OUT}" stroke-width="1.5"/>
      <ellipse cx="60" cy="22" rx="6" ry="5" fill="${light(s.c, 0.75)}" stroke="${OUT}" stroke-width="1.5"/>
      <ellipse cx="72" cy="44" rx="5" ry="4" fill="${light(s.c, 0.75)}" stroke="${OUT}" stroke-width="1.5"/>
      ${shine(26, 22, 9, 4)}`;
  },
  star(s, g) {
    return `${stem(g.leaf)}
      <path d="M50 6 L61 30 L88 33 L68 51 L74 78 L50 64 L26 78 L32 51 L12 33 L39 30Z" fill="url(#${g.body})" stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round"/>
      ${shine(42, 26, 7, 4)}${eyes(50, 42, 0.8)}${cheeks(50, 51, 0.75)}${smile(50, 52, 0.7)}`;
  },
  cherry(s, g) {
    const one = (x, y) => `<circle cx="${x}" cy="${y}" r="21" fill="url(#${g.body})" stroke="${OUT}" stroke-width="${SW}"/>${shine(x - 8, y - 9, 6, 3.5)}${eyes(x, y - 2, 0.65, { angry: s.angry })}`;
    return `${shadow(30)}
      <path d="M34 54 Q42 22 56 12 Q60 24 66 50" stroke="${OUT}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M34 54 Q42 22 56 12 Q60 24 66 50" stroke="#4fa944" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M56 12 Q72 6 80 16 Q66 24 56 12Z" fill="url(#${g.leaf})" stroke="${OUT}" stroke-width="2"/>
      ${one(32, 70)}${one(68, 66)}`;
  },
  corn(s, g) {
    let kernels = '';
    for (let y = 22; y < 82; y += 9) for (let x = 38; x < 64; x += 8) kernels += `<rect x="${x}" y="${y}" width="6" height="7" rx="2.5" fill="${light(s.c, 0.35)}" opacity=".7"/>`;
    return `${shadow(26)}
      <path d="M30 92 Q16 60 32 36 Q36 70 46 92Z" fill="url(#${g.leaf})" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M70 92 Q84 60 68 36 Q64 70 54 92Z" fill="url(#${g.leaf})" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/>
      <ellipse cx="50" cy="52" rx="19" ry="38" fill="url(#${g.body})" stroke="${OUT}" stroke-width="${SW}"/>
      ${kernels}${shine(43, 30, 5, 9)}${eyes(50, 48, 0.8)}${smile(50, 58, 0.7)}`;
  },
  dragon(s, g) {
    let spikes = '';
    [[22, 32, -50], [78, 32, 50], [18, 56, -80], [82, 56, 80], [50, 8, 0], [34, 14, -25], [66, 14, 25]].forEach(([x, y, r]) => {
      spikes += `<path d="M${x - 6} ${y + 6} Q${x} ${y - 12} ${x + 6} ${y + 6}Z" fill="url(#${g.leaf})" stroke="${OUT}" stroke-width="2" transform="rotate(${r} ${x} ${y})"/>`;
    });
    return `${stem(g.leaf)}${spikes}
      <ellipse cx="50" cy="44" rx="28" ry="31" fill="url(#${g.body})" stroke="${OUT}" stroke-width="${SW}"/>
      ${[[38, 32], [60, 30], [44, 58], [64, 52], [32, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${OUT}"/>`).join('')}
      ${shine(38, 28, 8, 4.5)}${eyes(50, 42, 0.9, { angry: s.angry })}${smile(50, 53, 0.8)}`;
  },
  spring(s, g) {
    return `${shadow(22)}
      <path d="M34 92 Q66 86 34 78 Q66 72 34 64 Q66 58 38 52" stroke="${OUT}" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path d="M34 92 Q66 86 34 78 Q66 72 34 64 Q66 58 38 52" stroke="#5cc24f" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="50" cy="32" r="21" fill="url(#${g.body})" stroke="${OUT}" stroke-width="${SW}"/>
      ${shine(42, 24, 6, 3.5)}${eyes(50, 30, 0.85)}${cheeks(50, 39, 0.8)}${smile(50, 40, 0.75)}`;
  },
  rocket(s, g) {
    return `${shadow(26)}
      <path d="M26 82 L14 96 L36 90Z M74 82 L86 96 L64 90Z" fill="url(#${g.petal})" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/>
      <ellipse cx="50" cy="56" rx="27" ry="36" fill="url(#${g.body})" stroke="${OUT}" stroke-width="${SW}"/>
      <path d="M38 22 Q50 2 62 22Z" fill="url(#${g.petal})" stroke="${OUT}" stroke-width="2.4"/>
      <circle cx="50" cy="38" r="9" fill="#bfe9ff" stroke="${OUT}" stroke-width="2.6"/>${shine(47, 35, 3, 2)}
      ${eyes(50, 60, 0.85)}${smile(50, 70, 0.75)}`;
  },
};

// ---------- 配件 ----------

const ACC = {
  helmet: (s) => `<path d="M24 34 Q26 10 46 9 Q64 10 66 30 Q46 22 24 34Z" fill="url(#ACC_METAL)" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/><path d="M30 22 Q44 14 58 18" stroke="#fff" stroke-width="2" opacity=".6" fill="none"/>`,
  flame: () => `<path d="M32 22 Q30 2 42 8 Q44 -6 54 6 Q62 -2 62 16 Q66 22 58 26 Q46 30 36 28Z" fill="#ffb12b" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/><path d="M40 22 Q40 12 46 14 Q50 8 54 16 Q56 22 48 24Z" fill="#fff36b"/>`,
  ice: () => `<g stroke="#e8f8ff" stroke-width="2.6" stroke-linecap="round"><path d="M20 18 l8 8 M24 14 v16 M16 22 h16"/><path d="M74 66 l6 6 M77 63 v12 M71 69 h12"/></g><g stroke="${OUT}" stroke-width=".8" opacity=".5"><path d="M20 18 l8 8 M24 14 v16 M16 22 h16"/></g>`,
  crown: () => `<path d="M32 16 L36 0 L44 9 L50 -3 L56 9 L64 0 L68 16Z" fill="#ffd700" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="50" cy="9" r="2.4" fill="#e53935"/>`,
  chef: () => `<path d="M34 18 Q26 2 40 4 Q46 -6 56 4 Q72 0 66 18Z" fill="#fff" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/><rect x="34" y="16" width="32" height="7" rx="2" fill="#fff" stroke="${OUT}" stroke-width="2.2"/>`,
  shield: () => `<path d="M62 60 L82 64 L80 84 Q72 94 72 94 Q72 94 64 86 L62 64Z" fill="url(#ACC_METAL)" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/><path d="M72 68 v18 M66 76 h12" stroke="#1f6fc4" stroke-width="3"/>`,
  sparkle: () => `<g fill="#fff6a8" stroke="#d4a200" stroke-width="1.4"><path d="M16 14 L19 21 L26 22 L19 24 L16 32 L13 24 L6 22 L13 21Z"/><path d="M84 46 L86 51 L91 52 L86 53 L84 59 L82 53 L77 52 L82 51Z"/></g>`,
  spores: () => `<g fill="#c7a6ff" stroke="${OUT}" stroke-width="1.2"><circle cx="16" cy="24" r="4"/><circle cx="84" cy="20" r="3"/><circle cx="12" cy="44" r="2.6"/><circle cx="88" cy="40" r="3.4"/></g>`,
  wizard: () => `<path d="M30 20 L54 -6 L70 22Z" fill="#5a3ba8" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 22 Q50 14 76 22" stroke="${OUT}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M46 8 l2 4 l4 .5 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 -.5z" fill="#ffd23f"/>`,
  heart: () => `<path d="M78 14 q-4 -6 -9 -1 q-5 -5 -9 1 q-2 6 9 13 q11 -7 9 -13z" fill="#ff5c93" stroke="${OUT}" stroke-width="2"/><path d="M22 60 q-3 -4 -6 -.7 q-3 -3.3 -6 .7 q-1.5 4 6 8.5 q7.5 -4.5 6 -8.5z" fill="#ff5c93" stroke="${OUT}" stroke-width="1.6"/>`,
  glow: (s) => `<circle cx="50" cy="44" r="46" fill="${light(s.c2 || '#ffe27a', 0.3)}" opacity=".35"/>`,
  goggles: () => `<g stroke="${OUT}" stroke-width="2.2"><rect x="28" y="30" width="16" height="12" rx="5" fill="#9ad1ff" opacity=".85"/><rect x="48" y="30" width="16" height="12" rx="5" fill="#9ad1ff" opacity=".85"/><path d="M44 36 h4"/></g>`,
  bow: () => `<path d="M50 14 L36 6 L36 22Z M50 14 L64 6 L64 22Z" fill="#ff5c93" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="50" cy="14" r="4" fill="#ff8fb4" stroke="${OUT}" stroke-width="2"/>`,
  lightning: () => `<path d="M78 6 L66 30 L76 30 L68 52 L88 22 L78 22 L86 6Z" fill="#ffe14d" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/>`,
  bubbles: () => `<g fill="#d9f4ff" stroke="#2a7fb8" stroke-width="1.6" opacity=".9"><circle cx="82" cy="18" r="6"/><circle cx="90" cy="34" r="3.5"/><circle cx="14" cy="30" r="4.5"/></g>`,
  leafCrown: () => `<path d="M30 20 Q34 4 42 14 Q46 0 52 12 Q58 0 62 14 Q70 4 70 20Z" fill="#5cc24f" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/>`,
  gem: () => `<path d="M50 2 L60 12 L50 26 L40 12Z" fill="#7be0ff" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/><path d="M44 12 h12" stroke="#fff" stroke-width="1.4"/>`,
  clock: () => `<circle cx="80" cy="18" r="12" fill="#fff" stroke="${OUT}" stroke-width="2.4"/><path d="M80 18 V10 M80 18 L86 21" stroke="${OUT}" stroke-width="2.2" stroke-linecap="round"/><path d="M71 8 l-4 -4 M89 8 l4 -4" stroke="${OUT}" stroke-width="2.4" stroke-linecap="round"/>`,
  note: () => `<g fill="${OUT}"><path d="M78 6 v16 a4 3 0 1 1 -2 -2.6 V8 l10 -3 v13 a4 3 0 1 1 -2 -2.6 V8z"/></g>`,
  steam: () => `<g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"><path d="M24 18 q-6 -6 0 -12 q6 -6 0 -12"/><path d="M76 18 q-6 -6 0 -12"/></g>`,
};

// ---------- 60 种植物的外形（key 与 data.js 的 PLANTS 一一对应） ----------

const G = '#7ed957'; // 豆绿
const N = '#d9a05b'; // 坚果
const Y = '#ffd23f'; // 阳光黄
const P = '#a07ce6'; // 蘑菇紫
const O = '#ffb03a'; // 星橙
const F = '#ff7a3d'; // 火
const I = '#8fd8ff'; // 冰
const R = '#e53935'; // 樱桃红
const K = '#ff5c9a'; // 粉
const AU = '#ffd700'; // 金

export const PLANT_ART = {
  // 基础
  pea: { body: 'pea', c: G },
  nut: { body: 'nut', c: N },
  sunflower: { body: 'flower', c: '#9a6431', petal: Y },
  broom: { body: 'mushroom', c: P },
  star: { body: 'star', c: O },
  // 徽章 / Boss 奖励
  fire_pea: { body: 'pea', c: F, acc: ['flame'] },
  ice_pea: { body: 'pea', c: I, acc: ['ice'] },
  spring: { body: 'spring', c: G },
  rocket: { body: 'rocket', c: '#8b5a2b', petal: R },
  shield: { body: 'flower', c: '#3b82c4', petal: '#9ad1ff', acc: ['shield'] },
  chef: { body: 'mushroom', c: '#ff9a5c', acc: ['chef'] },
  heart: { body: 'flower', c: '#ff5c93', petal: '#ffb3cc', acc: ['heart'] },
  gold: { body: 'flower', c: '#ffb300', petal: AU, acc: ['sparkle'] },
  cherry: { body: 'cherry', c: R },
  peace_apple: { body: 'star', c: '#e53935', acc: ['sparkle'] },
  corn: { body: 'corn', c: Y },
  dragon: { body: 'dragon', c: K },
  crown: { body: 'flower', c: '#b8862b', petal: '#ffe27a', acc: ['crown', 'sparkle'] },
  // 融合一阶
  iron_pea: { body: 'pea', c: mix(G, N, 0.35), acc: ['helmet'] },
  sun_pea: { body: 'pea', c: mix(G, Y, 0.5), acc: ['sparkle'] },
  spore_pea: { body: 'pea', c: mix(G, P, 0.45), acc: ['spores'] },
  star_pea: { body: 'pea', c: mix(G, O, 0.4), acc: ['gem'] },
  sun_nut: { body: 'nut', c: mix(N, Y, 0.45), acc: ['leafCrown'] },
  mush_nut: { body: 'nut', c: mix(N, P, 0.4), acc: ['spores'] },
  star_nut: { body: 'nut', c: mix(N, O, 0.4), acc: ['gem'] },
  glow_shroom: { body: 'mushroom', c: mix(P, Y, 0.45), acc: ['glow'], c2: Y },
  twin_sun: { body: 'star', c: '#9a6431', petal: mix(Y, O, 0.4), petalCount: 16, acc: ['sparkle'] },
  magic_shroom: { body: 'mushroom', c: mix(P, O, 0.3), acc: ['wizard'] },
  double_pea: { body: 'pea', c: G, heads: 2 },
  tall_nut: { body: 'nut', c: N, tall: true },
  big_sun: { body: 'flower', c: '#9a6431', petal: Y, petalCount: 18, acc: ['glow'], c2: Y },
  giant_shroom: { body: 'mushroom', c: dark(P, 0.15), acc: ['bubbles'] },
  super_star: { body: 'star', c: mix(O, AU, 0.5), acc: ['sparkle', 'glow'], c2: AU },
  // 融合二阶
  triple_pea: { body: 'pea', c: G, heads: 3 },
  tank_pea: { body: 'pea', c: mix(G, '#6d7b86', 0.5), heads: 2, acc: ['helmet'] },
  solar_pea: { body: 'pea', c: mix(Y, F, 0.3), acc: ['sparkle', 'glow'], c2: Y },
  toxic_pea: { body: 'pea', c: mix(G, '#7a3bb0', 0.55), acc: ['spores', 'bubbles'] },
  galaxy_pea: { body: 'pea', c: '#5b5fd6', acc: ['sparkle', 'gem'] },
  wall_nut: { body: 'nut', c: dark(N, 0.1), tall: true, acc: ['helmet'] },
  golden_nut: { body: 'nut', c: AU, acc: ['sparkle'] },
  puff_nut: { body: 'nut', c: mix(N, P, 0.6), acc: ['bubbles'] },
  meteor_nut: { body: 'nut', c: mix(N, F, 0.5), acc: ['flame'] },
  sun_king: { body: 'flower', c: '#b8862b', petal: AU, petalCount: 18, acc: ['crown', 'glow'], c2: AU },
  aurora: { body: 'flower', c: '#5b5fd6', petal: '#8ef0c8', petalCount: 16, acc: ['sparkle'] },
  lantern: { body: 'mushroom', c: '#ff9f43', acc: ['glow'], c2: '#ffcf6b' },
  cannon_shroom: { body: 'mushroom', c: mix(P, G, 0.4), acc: ['goggles'] },
  wizard: { body: 'mushroom', c: '#5a3ba8', acc: ['wizard', 'sparkle'] },
  comet: { body: 'pea', c: mix(O, '#5b5fd6', 0.4), acc: ['flame', 'sparkle'] },
  // 特殊组合
  steam_pea: { body: 'pea', c: mix(F, I, 0.5), heads: 2, acc: ['steam'] },
  blaze_pea: { body: 'pea', c: F, heads: 2, acc: ['flame'] },
  frost_nut: { body: 'nut', c: mix(N, I, 0.55), acc: ['ice'] },
  cherry_pea: { body: 'pea', c: mix(R, G, 0.25), acc: ['bow'] },
  bomb_nut: { body: 'nut', c: mix(R, N, 0.5), acc: ['lightning'] },
  popcorn: { body: 'corn', c: '#fff1b8', acc: ['sparkle'] },
  butter_sun: { body: 'flower', c: '#e8a200', petal: '#fff1b8', acc: ['leafCrown'] },
  dragon_fire: { body: 'dragon', c: F, angry: true, acc: ['flame'] },
  bounce_nut: { body: 'nut', c: mix(N, G, 0.4), acc: ['leafCrown', 'bubbles'] },
  pizza_shroom: { body: 'mushroom', c: '#ff9a5c', acc: ['chef', 'sparkle'] },
  love_flower: { body: 'flower', c: '#ff5c93', petal: '#ffd6e5', petalCount: 14, acc: ['heart', 'bow'] },
  guardian: { body: 'nut', c: '#7d8ea0', tall: true, acc: ['shield', 'helmet'] },
  company: { body: 'nut', c: '#ff7a9c', petal: '#ffc2d4', petalCount: 10, acc: ['heart', 'bow'] },
  kindbell: { body: 'mushroom', c: '#3b9ad9', acc: ['note'] },
  brush: { body: 'mushroom', c: '#e25fd0', acc: ['spores', 'sparkle'] },
  sprout: { body: 'spring', c: '#2ecc9a', acc: ['leafCrown'] },
  clockflower: { body: 'flower', c: '#607d8b', petal: '#cfd8dc', acc: ['clock'] },
  // 第三批融合
  hug_pea: { body: 'pea', c: '#ff8fb4', acc: ['heart'] },
  cozy_nut: { body: 'nut', c: '#f0a868', acc: ['bow'] },
  family_sun: { body: 'flower', c: '#b8862b', petal: '#ffb3cc', petalCount: 14, acc: ['heart', 'sparkle'] },
  picnic_shroom: { body: 'mushroom', c: '#e53935', acc: ['heart'] },
  wish_star: { body: 'star', c: '#ff9ccc', acc: ['sparkle', 'glow'], c2: '#ffd6e5' },
  polite_pea: { body: 'pea', c: '#7cc4f0', acc: ['note'] },
  calm_nut: { body: 'nut', c: '#9fd3e8', acc: ['bubbles'] },
  smile_flower: { body: 'flower', c: '#3b9ad9', petal: '#bfe6ff', acc: ['sparkle'] },
  angel_star: { body: 'star', c: '#fff1b8', acc: ['glow', 'sparkle'], c2: '#ffffff' },
  harmony_bell: { body: 'mushroom', c: '#2ec4b6', acc: ['note', 'heart'] },
  paint_pea: { body: 'pea', c: '#e25fd0', acc: ['spores'] },
  rainbow_flower: { body: 'flower', c: '#ffcc33', petal: '#ff7ab8', petalCount: 16, acc: ['sparkle', 'glow'], c2: '#c9f0ff' },
  muse_star: { body: 'star', c: '#a07ce6', acc: ['note', 'sparkle'] },
  clay_nut: { body: 'nut', c: '#d9714a', acc: ['leafCrown'] },
  melody_shroom: { body: 'mushroom', c: '#5b5fd6', acc: ['note', 'sparkle'] },
  scholar_pea: { body: 'pea', c: '#2ecc9a', acc: ['goggles'] },
  coach_nut: { body: 'nut', c: '#e8a24a', acc: ['helmet'] },
  growth_flower: { body: 'flower', c: '#2f7a2a', petal: '#9be58f', acc: ['leafCrown'] },
  inventor_shroom: { body: 'mushroom', c: '#16a085', acc: ['goggles', 'lightning'] },
  genius_star: { body: 'star', c: '#ffd23f', acc: ['gem', 'glow'], c2: '#c9f0ff' },
  timer_pea: { body: 'pea', c: '#90a4ae', acc: ['clock'] },
  guard_nut: { body: 'nut', c: '#78909c', acc: ['shield'] },
  dawn_flower: { body: 'flower', c: '#e8730a', petal: '#ffcc80', acc: ['clock', 'glow'], c2: '#ffe0a3' },
  focus_star: { body: 'star', c: '#5b8def', acc: ['clock'] },
  fruit_cannon: { body: 'corn', c: '#ff7043', acc: ['sparkle', 'flame'] },
  popcorn_dragon: { body: 'dragon', c: '#ffd23f', acc: ['sparkle'] },
  trampoline: { body: 'spring', c: '#2ecc9a', acc: ['bubbles'] },
  space_rocket: { body: 'rocket', c: '#3949ab', petal: '#ff5c5c', acc: ['sparkle', 'glow'], c2: '#c9d6ff' },
  family_chef: { body: 'mushroom', c: '#ff7043', acc: ['chef', 'heart'] },
  cosmic_gatling: { body: 'pea', c: '#5b5fd6', heads: 3, acc: ['gem', 'sparkle', 'glow'], c2: '#c9d6ff' },
  fortress: { body: 'nut', c: '#7d8ea0', tall: true, acc: ['helmet', 'shield', 'gem'] },
  sun_god: { body: 'flower', c: '#b8862b', petal: '#ffe27a', petalCount: 20, acc: ['crown', 'glow', 'sparkle'], c2: '#fff1a8' },
  archmage: { body: 'mushroom', c: '#3a2a7e', acc: ['wizard', 'glow', 'sparkle'], c2: '#ffcf6b' },
  phoenix: { body: 'dragon', c: '#ff5722', angry: true, acc: ['flame', 'glow', 'sparkle'], c2: '#ffd27a' },
  happy_home: { body: 'flower', c: '#ff5c93', petal: '#ffe0ec', petalCount: 18, acc: ['crown', 'heart', 'glow'], c2: '#ffd6e5' },
  wisdom_star: { body: 'star', c: '#ffcc33', acc: ['crown', 'gem', 'glow'], c2: '#fff1a8' },
  masterpiece: { body: 'flower', c: '#7b1fa2', petal: '#ff9ccc', petalCount: 16, acc: ['crown', 'note', 'sparkle'] },
  midas: { body: 'flower', c: '#b8862b', petal: AU, acc: ['gem', 'sparkle', 'glow'], c2: AU },
};
// 隐藏植物（data.js 的 HIDDEN_PLANTS）：手绘图到之前用矢量图，元素给一个配件
const EL_ACC = { fire: ['flame'], ice: ['ice'], poison: ['spores'], thunder: ['lightning'], light: ['sparkle'], earth: [], none: [] };
for (const h of [...HIDDEN_PLANTS, ...GAME_PLANTS]) PLANT_ART[h.key] ||= { body: h.body, c: h.c, ...(h.petal ? { petal: h.petal } : {}), acc: EL_ACC[[].concat(h.el)[0]] || [] };

const METAL = `<linearGradient id="ACC_METAL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6edf3"/><stop offset=".5" stop-color="#9aa8b4"/><stop offset="1" stop-color="#5d6b77"/></linearGradient>`;

// ---------- 皮肤 ----------

// 不同身体的「头顶 / 眼睛」位置，配件按这个放
const ANCHOR = {
  pea: { cx: 44, top: 18, eye: 38 }, nut: { cx: 50, top: 19, eye: 52 }, flower: { cx: 50, top: 19, eye: 37 },
  mushroom: { cx: 50, top: 9, eye: 70 }, star: { cx: 50, top: 6, eye: 42 }, cherry: { cx: 50, top: 44, eye: 66 },
  corn: { cx: 50, top: 13, eye: 48 }, dragon: { cx: 50, top: 12, eye: 42 }, spring: { cx: 50, top: 10, eye: 30 }, rocket: { cx: 50, top: 18, eye: 60 },
};
const SKIN_ACC = {
  shades: (a) => `<g><rect x="${a.cx - 17}" y="${a.eye - 6}" width="15" height="10" rx="4" fill="#1d1d2b" stroke="${OUT}" stroke-width="1.6"/><rect x="${a.cx + 2}" y="${a.eye - 6}" width="15" height="10" rx="4" fill="#1d1d2b" stroke="${OUT}" stroke-width="1.6"/><path d="M${a.cx - 2} ${a.eye - 2} h4" stroke="${OUT}" stroke-width="2"/><path d="M${a.cx - 14} ${a.eye - 4} l4 0" stroke="#fff" stroke-width="1.6" opacity=".7"/></g>`,
  bowtie: (a) => `<g transform="translate(${a.cx} ${a.eye + 22})"><path d="M0 0 L-12 -7 L-12 7Z M0 0 L12 -7 L12 7Z" fill="#e53935" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/><circle r="3.5" fill="#ff6f61" stroke="${OUT}" stroke-width="1.6"/></g>`,
  headphones: (a) => `<g><path d="M${a.cx - 24} ${a.eye + 2} Q${a.cx - 26} ${a.top - 10} ${a.cx} ${a.top - 10} Q${a.cx + 26} ${a.top - 10} ${a.cx + 24} ${a.eye + 2}" stroke="#333" stroke-width="5" fill="none"/><rect x="${a.cx - 30}" y="${a.eye - 6}" width="10" height="16" rx="4" fill="#ff5c9a" stroke="${OUT}" stroke-width="2"/><rect x="${a.cx + 20}" y="${a.eye - 6}" width="10" height="16" rx="4" fill="#ff5c9a" stroke="${OUT}" stroke-width="2"/></g>`,
  flower_crown: (a) => `<g>${[-18, -9, 0, 9, 18].map((dx, i) => `<circle cx="${a.cx + dx}" cy="${a.top - 2 + Math.abs(dx) / 4}" r="4.6" fill="${['#ff8fb4', '#ffd23f', '#9ad1ff', '#ffd23f', '#ff8fb4'][i]}" stroke="${OUT}" stroke-width="1.4"/><circle cx="${a.cx + dx}" cy="${a.top - 2 + Math.abs(dx) / 4}" r="1.6" fill="#fff"/>`).join('')}</g>`,
  santa: (a) => `<g><path d="M${a.cx - 18} ${a.top + 2} Q${a.cx - 6} ${a.top - 30} ${a.cx + 22} ${a.top - 18} L${a.cx + 18} ${a.top + 2}Z" fill="#e53935" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/><rect x="${a.cx - 21}" y="${a.top - 1}" width="42" height="8" rx="4" fill="#fff" stroke="${OUT}" stroke-width="2"/><circle cx="${a.cx + 23}" cy="${a.top - 19}" r="5" fill="#fff" stroke="${OUT}" stroke-width="2"/></g>`,
  pirate: (a) => `<g><path d="M${a.cx - 26} ${a.top + 4} Q${a.cx} ${a.top - 22} ${a.cx + 26} ${a.top + 4} Q${a.cx} ${a.top - 4} ${a.cx - 26} ${a.top + 4}Z" fill="#2b2b2b" stroke="${OUT}" stroke-width="2.4"/><path d="M${a.cx - 4} ${a.top - 8} l4 -4 l4 4 l-4 4z" fill="#fff"/><ellipse cx="${a.cx + 6.5}" cy="${a.eye}" rx="6" ry="6.5" fill="#111"/><path d="M${a.cx - 18} ${a.eye - 10} L${a.cx + 18} ${a.eye - 4}" stroke="#111" stroke-width="2"/></g>`,
  astronaut: (a) => `<g><circle cx="${a.cx}" cy="${a.eye - 2}" r="31" fill="#bfe9ff" opacity=".28" stroke="#fff" stroke-width="3"/><circle cx="${a.cx}" cy="${a.eye - 2}" r="31" fill="none" stroke="${OUT}" stroke-width="1.6"/><path d="M${a.cx - 20} ${a.eye - 20} q8 -8 18 -8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${a.cx}" cy="${a.eye - 34}" r="3.5" fill="#ff5c5c" stroke="${OUT}" stroke-width="1.4"/></g>`,
  mini_crown: (a) => `<g transform="translate(${a.cx} ${a.top - 2})"><path d="M-12 4 L-14 -10 L-6 -3 L0 -14 L6 -3 L14 -10 L12 4Z" fill="#ffd700" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/><circle cy="-2" r="2.4" fill="#e53935"/></g>`,
};

// ---- 日常装扮、江湖冒险的零件（图没下到时顶着用） ----

// 画在植物后面的零件
const SKIN_BACK = {
  cape: (a) => `<path d="M${a.cx - 20} ${a.top + 22} Q${a.cx - 34} ${a.top + 60} ${a.cx - 26} 94 L${a.cx + 26} 94 Q${a.cx + 34} ${a.top + 60} ${a.cx + 20} ${a.top + 22}Z" fill="#c62828" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/>`,
  // 剑背在身后：剑柄从右肩上方露出来，剑尖从左下方露出来
  sword: (a) => `<g transform="rotate(40 ${a.cx} 52)"><rect x="${a.cx - 3}" y="-4" width="6" height="15" rx="2" fill="#6d3b1a" stroke="${OUT}" stroke-width="1.6"/><circle cx="${a.cx}" cy="-6" r="3.4" fill="#ffd23f" stroke="${OUT}" stroke-width="1.4"/><rect x="${a.cx - 11}" y="11" width="22" height="5" rx="2" fill="#b8862b" stroke="${OUT}" stroke-width="1.6"/><path d="M${a.cx - 3.5} 16 H${a.cx + 3.5} V94 L${a.cx} 101 L${a.cx - 3.5} 94Z" fill="url(#ACC_METAL)" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/></g>`,
  ninja: (a) => `<path d="M${a.cx + 22} ${a.eye - 8} q14 4 20 16 M${a.cx + 22} ${a.eye - 6} q10 10 12 22" stroke="#2b4c9b" stroke-width="4" fill="none" stroke-linecap="round"/>`,
};

Object.assign(SKIN_ACC, {
  ninja: (a) => `<g><rect x="${a.cx - 24}" y="${a.eye - 15}" width="48" height="8" rx="3" fill="#2b4c9b" stroke="${OUT}" stroke-width="1.8"/><rect x="${a.cx - 9}" y="${a.eye - 16}" width="18" height="10" rx="2" fill="url(#ACC_METAL)" stroke="${OUT}" stroke-width="1.6"/><text x="${a.cx}" y="${a.eye - 8.5}" font-size="7" font-weight="900" text-anchor="middle" fill="#2b2113">忍</text></g>`,
  dino: (a) => `<g>${[-18, -9, 0, 9, 18].map((dx) => { const y = a.top + 2 + Math.abs(dx) / 3; return `<path d="M${a.cx + dx - 5} ${y + 2} L${a.cx + dx} ${y - 11 + Math.abs(dx) / 4} L${a.cx + dx + 5} ${y + 2}Z" fill="#43a047" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>`; }).join('')}<path d="M${a.cx - 26} ${a.eye - 12} l-6 -8 l9 3Z M${a.cx + 26} ${a.eye - 12} l6 -8 l-9 3Z" fill="#fff8e1" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/></g>`,
  bamboo_hat: (a) => `<g><path d="M${a.cx - 33} ${a.top + 7} L${a.cx} ${a.top - 17} L${a.cx + 33} ${a.top + 7} Q${a.cx} ${a.top + 13} ${a.cx - 33} ${a.top + 7}Z" fill="#d9b26f" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/><path d="M${a.cx} ${a.top - 17} L${a.cx - 16} ${a.top + 9} M${a.cx} ${a.top - 17} L${a.cx + 16} ${a.top + 9} M${a.cx} ${a.top - 17} V${a.top + 11}" stroke="#a57c3a" stroke-width="1.2"/><path d="M${a.cx - 14} ${a.top + 9} Q${a.cx - 18} ${a.eye + 18} ${a.cx} ${a.eye + 22} Q${a.cx + 18} ${a.eye + 18} ${a.cx + 14} ${a.top + 9}" stroke="#8d6e3a" stroke-width="1.2" fill="none"/></g>`,
});

// ---------- Q 版小人（花园特战队：图没下到时顶着用） ----------
// k = { hairC 头发颜色, top 上衣, bottom 裤子, belt 腰带, shoes 鞋, fierce 皱着眉 }

const kidHair = (c) => `<path d="M25 40 Q21 8 50 7 Q79 8 75 40 L71 30 Q66 19 55 23 L50 18 L46 26 Q36 19 30 28 L29 40 Z" fill="${c}" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/><path d="M38 12 Q46 9 54 10" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".35"/>`;

function kidSvg(k, size) {
  const id = uid(); const T = `url(#${id}t)`; const B = `url(#${id}b)`; const K = `url(#${id}k)`;
  const defs = `<defs>${radial(`${id}k`, '#ffd9b3')}${radial(`${id}t`, k.top)}${radial(`${id}b`, k.bottom)}</defs>`;
  const body = `<rect x="39" y="83" width="9" height="11" rx="3" fill="${B}" stroke="${OUT}" stroke-width="2"/><rect x="52" y="83" width="9" height="11" rx="3" fill="${B}" stroke="${OUT}" stroke-width="2"/>
    <path d="M37 92 h12 v3 q0 3 -3 3 h-9 q-3 0 -3 -3Z M51 92 h12 v3 q0 3 -3 3 h-9 q-3 0 -3 -3Z" fill="${k.shoes}" stroke="${OUT}" stroke-width="1.8"/>
    ${[[-1, 35, 26], [1, 65, 74]].map(([d, sx, ex]) => `<path d="M${sx} 60 Q${ex - d} 64 ${ex} 74" stroke="${OUT}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M${sx} 60 Q${ex - d} 64 ${ex} 74" stroke="${K}" stroke-width="6.5" fill="none" stroke-linecap="round"/><circle cx="${ex}" cy="77" r="4.8" fill="${K}" stroke="${OUT}" stroke-width="1.8"/>`).join('')}
    <path d="M33 62 Q33 55 41 55 L59 55 Q67 55 67 62 L66 82 Q50 86 34 82 Z" fill="${T}" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M34 78 L66 78 L66 88 Q58 89 52 88 L50 84 L48 88 Q42 89 34 88 Z" fill="${B}" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="33.5" y="76" width="33" height="5" rx="2" fill="${k.belt}" stroke="${OUT}" stroke-width="1.6"/>`;
  const head = `<circle cx="27" cy="38" r="4.6" fill="${K}" stroke="${OUT}" stroke-width="1.8"/><circle cx="73" cy="38" r="4.6" fill="${K}" stroke="${OUT}" stroke-width="1.8"/>
    <circle cx="50" cy="34" r="23.5" fill="${K}" stroke="${OUT}" stroke-width="2.6"/>
    <path d="M36 ${k.fierce ? 29 : 30} L46 ${k.fierce ? 33 : 31} M64 ${k.fierce ? 29 : 30} L54 ${k.fierce ? 33 : 31}" stroke="${OUT}" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="42" cy="38" rx="3.8" ry="5.2" fill="#1e1e1e"/><ellipse cx="58" cy="38" rx="3.8" ry="5.2" fill="#1e1e1e"/><circle cx="43.3" cy="36" r="1.5" fill="#fff"/><circle cx="59.3" cy="36" r="1.5" fill="#fff"/>
    <path d="M45 46 Q50 ${k.fierce ? 47 : 50} 55 46" stroke="${OUT}" stroke-width="2" fill="${k.fierce ? 'none' : '#e57373'}" stroke-linecap="round"/>
    <ellipse cx="36" cy="44" rx="3.6" ry="2" fill="#ff8a80" opacity=".45"/><ellipse cx="64" cy="44" rx="3.6" ry="2" fill="#ff8a80" opacity=".45"/>${kidHair(k.hairC)}`;
  return `<svg viewBox="0 -14 100 114" width="${size}" height="${size}" class="plant-svg kid-svg" aria-hidden="true" overflow="visible">${defs}${shadow(24)}${body}${head}</svg>`;
}

// ---------- 植物新图（/sprites/plants/{植物}.webp，AI 出图，按批次接入） ----------
// 有新图、没穿皮肤：输出 <img>（类名还是 plant-svg，样式通用）；没有新图或者穿了皮肤：用下面的矢量图
// 小程序里 SVG 是存成本地文件再显示的，SVG 里引用的服务器图片加载不出来，所以新图必须用 <img>
// 每接入一批，把植物名加进这里；重画了已有的图（文件名不变），要把 public/sw.js 里的 SPRITES 版本号加一
// 游戏限定植物：切好一株往这里加一株（scripts/ship-gameplants.py 会提醒），没到的先用矢量图
const gp = (s) => s.split(' ').map((k) => 'gp_' + k); const GP_AWK = gp('all bomb2 bubble2 match2 mush2 pac2 plane2 run2 snow2 tank2'); const GP_IMG = [...GP_AWK, ...gp('bomb box brick2 bubble dig duo five go gold high hill jump jungle link match moto mush pac pipe plane race road run slice snake snow sudoku tank xq')];
export const PLANT_IMG = new Set([
  ...GP_IMG,
  'pea', 'nut', 'sunflower', 'broom', 'star', 'cherry', 'dragon', 'rocket', 'peace_apple',
  // 第 1 批：豆子家族（一）
  'fire_pea', 'ice_pea', 'double_pea', 'iron_pea', 'sun_pea', 'spore_pea', 'star_pea', 'hug_pea', 'polite_pea', 'paint_pea', 'scholar_pea', 'timer_pea',
  // 第 2 批：豆子家族（二）
  'triple_pea', 'tank_pea', 'solar_pea', 'toxic_pea', 'galaxy_pea', 'comet', 'blaze_pea', 'steam_pea', 'cherry_pea', 'cosmic_gatling',
  // 第 3 批：坚果家族（一）
  'tall_nut', 'sun_nut', 'mush_nut', 'star_nut', 'cozy_nut', 'calm_nut', 'clay_nut', 'coach_nut', 'guard_nut',
  // 第 4 批：坚果家族（二）
  'wall_nut', 'golden_nut', 'puff_nut', 'meteor_nut', 'frost_nut', 'bomb_nut', 'bounce_nut', 'guardian', 'fortress',
  // 第 5、6 批：花家族
  'shield', 'heart', 'gold', 'company', 'clockflower', 'smile_flower', 'twin_sun', 'big_sun', 'dawn_flower', 'love_flower', 'butter_sun',
  'crown', 'family_sun', 'rainbow_flower', 'growth_flower', 'sun_king', 'aurora', 'midas', 'sun_god', 'happy_home', 'masterpiece',
  // 第 7、8 批：蘑菇家族
  'chef', 'kindbell', 'brush', 'picnic_shroom', 'glow_shroom', 'magic_shroom', 'giant_shroom', 'melody_shroom',
  'harmony_bell', 'inventor_shroom', 'lantern', 'cannon_shroom', 'wizard', 'pizza_shroom', 'family_chef', 'archmage',
  // 第 9 批：星星家族
  'super_star', 'wish_star', 'angel_star', 'muse_star', 'genius_star', 'focus_star', 'wisdom_star',
  // 第 10 批：弹簧、玉米、火龙、火箭
  'spring', 'sprout', 'trampoline', 'corn', 'popcorn', 'fruit_cannon', 'dragon_fire', 'popcorn_dragon', 'phoenix', 'space_rocket',
  // 2026-12-02：24 株隐藏植物（data.js 的 HIDDEN_PLANTS）
  ...HIDDEN_PLANTS.map((h) => h.key),
]);
export const PLANT_IMG_DIR = '/sprites/plants/';
// 觉醒立绘（/sprites/awaken/{植物}.webp，构图和植物新图一样）：觉醒了、没穿皮肤的卡用它
// 2026-12-13：冰霜豆、王冠花等 14 株的植物图重画了，觉醒图也照新植物图重出了（提示词 docs/design/2026-12-13-觉醒立绘重出提示词.md）
// 12-22 重做的觉醒图：整个换了样子，平时 _a、出招 _b 两张（scripts/ship-awaken.py 切的），对战里画大一圈、身上不再套光
export const AWAKEN2 = new Set('ice_pea dragon_fire corn archmage sun_god thunder_phoenix rocket cherry dragon fruit_cannon popcorn_dragon phoenix cherry_pea bomb_nut popcorn pumpkin_knight lava_coconut pineapple_bomb volcano_nut ice_dragon fortress butter_sun guardian shroom_castle mecha_pea peace_apple crown space_rocket cosmic_gatling happy_home wisdom_star masterpiece midas moon_flower rainbow_pea star_dragon unicorn_grass candy_castle moon_rabbit steam_pea duo_lychee sakura grape_gatling duo_lotus_root duo_haw_stick duo_roast_yam duo_mint duo_pepper duo_snow_apple duo_kumquat duo_konjac duo_snow_pear duo_passion duo_wheat'.split(' ').concat(GP_AWK));
// 分几格的特效（12-25 重画，scripts/ship-1225.py）：原名是最亮的那格，<名字>_f0… 是按先后的每一格；没列在这里的只有一张图
export const FXF = Object.fromEntries([...'explosion hit impact impact_crit ko shockwave petal_whirl earth_crack sky_bolt wash sk_whirl poof slash slash_crit ground_ring mf_crack mf_sweep mf_bolt mf_wave'.split(' ').map((k) => [`fx_${k}`, 4]),
  ...['star_shot', 'star_hit', 'spring_glove', 'glove_hit', 'shield_bubble', 'shield_hit', 'sound_shot', 'sound_hit', ...['fire', 'ice', 'poison', 'electric', 'earth', 'light'].flatMap((e) => [`el_${e}_shot`, `el_${e}_hit`])].map((k) => [`fx_${k}`, 2]),
  ...Object.keys(SKIN_THEMES).map((k) => [`fx_theme_${k}`, 4]), ...[...SKIN_V3].filter((k) => !SKIN_V3_KIDS.has(k)).flatMap((k) => [[`fx_${k}_shot`, 2], [`fx_${k}_hit`, 2]])]); // 12-26 新皮肤的主题本事、子弹
// 放到第几格：u 是 0～1 的进度；四格的起手短、散开长，两格的对半（飞行中的来回换，像在烧）
export const fxFrame = (n, u) => (n === 4 ? (u < 0.14 ? 0 : u < 0.46 ? 1 : u < 0.76 ? 2 : 3) : u < 0.45 ? 0 : 1);
// 出招图（12-25 codex 重画，scripts/ship-1225.py 切的）：平时那张同名，出手那张在后面加 _b；画布可能大一点，按宽度的比例放大着画，脚都在 85% 高。
// 只有平时、没有出招图的植物写在这里（现在一株都没有）
const NO_POSE_B = new Set([]);
export function poseB(u) {
  if (!u) return null;
  if (/_a\.webp$/.test(u)) return u.replace('_a.webp', '_b.webp');
  const m = /\/sprites\/(plants|zombies|dungeon)\/([a-z0-9_]+)\.webp$/.exec(u);
  if (m) return m[1] === 'plants' ? (NO_POSE_B.has(m[2]) ? null : u.replace('.webp', '_b.webp')) : m[1] === 'zombies' || /^(mob|boss)_/.test(m[2]) ? u.replace('.webp', '_b.webp') : null;
  return /^zombie_[a-z]+$|^boss_king$/.test(u) ? `${u}_b` : /\/battle\/(zombie_[a-z]+|boss_king)\.webp$/.test(u) ? u.replace('.webp', '_b.webp') : null; // 对战里有的只写名字
}
export const AWAKEN_IMG = AWAKEN2; // 12-23 起 54 株全有新图
export const awakenUrl = (key, pose = 'a') => `/sprites/awaken/${key}${AWAKEN2.has(key) ? `_${pose}` : ''}.webp`;
let awakeOf = () => false; // battle.js 接上 store：这张卡现在的孩子觉醒了没有
export const setAwakeOf = (fn) => { awakeOf = fn; };

// ---------- 正式图标（出图工具画的，代替放大当主图的 emoji）：/sprites/icons/{名字}.webp ----------
// 每接入一批，把名字加进这里；没有图的还是显示原来的 emoji（家长自己加的任务和奖励也是）
const ICON_SETS = {
  sport: 'run walk_fast hike bike swim rope badminton basketball football pingpong tennis skate dance martial',
  move: 'jack squat arms mini',
  world: 'day night pool tomb kaiju',
  rcat: 'game food toy outing family',
  reward: 'weekend_30 weekend_60 new_level snack icecream drink pick_dinner burger bake sticker stationery book lego toy big_toy friend movie trip zoo park camping music skip_chore late_15 pick_weekend captain pajama',
  pop: 'retry praise levelup freeze plan wish_no wish_price zombie_gone week gift',
  cat: 'study family sport life chore character hobby skill screen star',
  skill: 'pea nut mushroom flower star dragon rocket corn cherry spring',
  sskill: 'light quest delta',
  task: 'admit ask_q award badminton bag ball bath bathroom boardgame book_done breakfast call_elders calm chess clock clothes_ready contest cook cook_together correction craft create desk diary dictation dishes egg english_read exam_up experiment eye_ex family_photo family_trip find_reason focus25 fold fruit game_stop greet grocery grow_plant help_elder help_friend hike hug hw_all hw_chinese hw_english hw_math hw_no_phone hw_start jog keep_promise kind_words laundry lego make_bed map_read massage math_extra mental_math mistake_book money nails neat_writing new_song no_complain no_picky no_screen_bed outdoor outdoor_swap patience pc_skill pet phone_free_day phone_no plan_hw plan_weekend play_sibling poem practice praise preview pushup read_together reading recite ride_bike roll room rope rubik safety school_talk science_talk self_check share_joy share_toy shoes sing situps sleep socks stairs stick_hard stretch sweep swim table teach_back teeth thanks think_first tie_shoe timer_set trash video_limit wake walk water water_plants windows writing',
  // 2.0 新图（出图提示词：docs/design/2026-11-29-2.0出图提示词.md）
  ui: 'star_up key_study knowledge_shield shield_break mistake_book math_star coin_cny money_ticket coin_game refresh level_up vs enhance_stone dungeon_key star_gold block',
  // 2.0 第二轮（docs/design/2026-11-30-2.0第二轮出图提示词.md）：装备特殊词条
  perk: 'lifesteal double thorns execute boss shield killheal cdr',
  bond: 'wall icefire storm poison sunlight family grassroots rocket bounce earth',
  piggy: 'empty half full',
  node: 'fight elite chest camp shop boss',
  chest: 'wood_closed wood_open silver_closed silver_open gold_closed gold_open',
  // 第 23 轮（docs/design/2026-12-07-第23轮派遣宝箱结算和种子出图提示词.md）：阳光、碎片、五种种子
  res: 'sun shard',
  seed: 'pea nut sunflower broom star',
  eq: 'weapon_shovel weapon_can weapon_slingshot weapon_sword weapon_knight weapon_staff weapon_bow weapon_hammer hat_straw hat_helmet hat_flower cloth_overall cloth_vest cloth_cloak pants_work pants_shorts pants_armor shoe_boots shoe_sneaker shoe_sandal ring_flower ring_seed ring_leaf neck_seed neck_clover neck_acorn',
  set: 'scarecrow_hat scarecrow_cloth scarecrow_pants scarecrow_shoe frost_hat frost_cloth frost_pants frost_shoe flame_hat flame_cloth flame_pants flame_shoe nut_hat nut_cloth nut_pants nut_shoe seedheart_ring seedheart_neck clover_ring clover_neck',
  ex: 'weapon_comet_can weapon_sun_staff weapon_vine_whip weapon_frost_hoe weapon_thunder_rake token_base',
  badge: 'streak3 first_plant boss1 boss_big upgrade5 gift_brothers', // 勋章自己的图在 /sprites/medal/（medalUrl）；这几张是别处当小图标用的
};
const ICON_IMG = new Set(Object.entries(ICON_SETS).flatMap(([pre, names]) => names.split(' ').map((n) => `${pre}_${n}`)));
// 没单独出图的任务 / 勋章，借用同类的图
const TASK_ICON_ALIAS = { swim_learn: 'swim', cook_dish: 'cook', rope_trick: 'rope', rope100: 'rope', class_duty: 'sweep', pack_out: 'bag' };
export const iconImgUrl = (name) => (ICON_IMG.has(name) ? `/sprites/icons/${name}.webp` : null);
// 小园丁示范动作（12-24，codex 画，scripts/ship-sport.py 切）：一张图横着 4 格（站好、一半、到位、收回），样式 .mvd 连着放。
// 大小由外面的 --mh（高）定；加 st-up / st-dn 就停在站好 / 到位（日常运动时跟着孩子做）。b 有男孩图、g 有女孩图；没图的动作先用旧的单张
const POSE_ART = { jack: 'bg', squat: 'bg', arms: 'bg', knee: 'bg', side: 'bg', cross: 'bg', rise: 'bg' };
// 小园丁的四种样子（一张图 4 格）：0 加油、1 喝水休息、2 胜利、3 请往后退
export const moodHtml = (i, gender) => `<span class="mvd"><img class="mvd-i mvd-s" style="transform:translateX(-${i * 25}%)" data-fill="" src="/sprites/adventure/mood_${gender === 'girl' ? 'girl' : 'boy'}.webp" alt="" draggable="false"></span>`;
export function poseHtml(mv, gender) {
  const has = POSE_ART[mv]; if (!has) return `<img class="mvd-one" data-fill="contain" src="/sprites/adventure/pose_${mv}.webp" alt="" draggable="false">`;
  return `<span class="mvd mvd-${mv}"><img class="mvd-i" data-fill="" src="/sprites/adventure/pose_${mv}_${gender === 'girl' && has.includes('g') ? 'girl' : 'boy'}.webp" alt="" draggable="false"></span>`;
}
export function gameIcon(name, emoji, size = 40) {
  const url = iconImgUrl(name);
  return url ? `<img class="game-icon" src="${url}" width="${size}" height="${size}" alt="" draggable="false">`
    : `<span class="emoji-ic" style="font-size:${Math.round(size * 0.8)}px">${emoji || ''}</span>`;
}
// 有正式图就用图，没有就用矢量小图标 uiIcon（2.0 新界面用：装备、节点、羁绊、钥匙……）
export function artIcon(name, ui, size = 28, cls = '') {
  const url = iconImgUrl(name);
  return url ? `<img class="game-icon${cls ? ` ${cls}` : ''}" src="${url}" width="${size}" height="${size}" alt="" draggable="false">` : uiIcon(ui, size);
}
// 五角星（ui_star_gold 图）：卡牌星级、关卡星、小课堂星、难度星……全部用它。off：没拿到的那几颗（灰）
export const starImg = (size = 16, off = false) => `<img class="star-ic${off ? ' off' : ''}" src="/sprites/icons/ui_star_gold.webp" width="${size}" height="${size}" alt="" draggable="false">`;
// 一排星：n 颗亮的，补到 max 颗（多出来的是灰的）
export const starRow = (n, max = n, size = 16) => `<span class="star-row">${Array.from({ length: Math.max(n, max) }, (_, i) => starImg(size, i >= n)).join('')}</span>`;
// 羁绊图标：bond_*（远程炮兵、草根小队的图名和羁绊 key 不一样）
const BOND_IMG = { artillery: 'rocket', grass: 'grassroots' };
export const bondIcon = (b, size = 16) => artIcon(`bond_${BOND_IMG[b.key] || b.key}`, b.icon, size, 'bond-ic');
// 冰霜植物（冰霜豆、冰霜坚果、冰火双子）：打中的怪物会变慢（冒险和每日对战都有效）
export const ICE_SLOW = { ms: 2000, k: 0.5 };
export const isIcy = (key) => { const a = PLANT_ART[key]?.acc || []; return a.includes('ice') || a.includes('steam'); };

// 任务、奖励、勋章的图标：内置的用正式图，家长自己加的用他们选的 emoji
export const taskIcon = (t, size = 44) => gameIcon(`task_${TASK_ICON_ALIAS[t?.key] || t?.key}`, t?.icon, size);
export const rewardImgUrl = (r) => iconImgUrl(`reward_${r?.key}`);
export const badgeIcon = (b, size = 40) => `<img class="game-icon" src="${medalUrl(b)}" width="${size}" height="${size}" alt="" draggable="false">`;
// ---------- 皮肤新图（/sprites/skins/，出图提示词：docs/design/2026-11-19-皮肤和攻击特效出图提示词.md） ----------
// 角色皮肤：植物整只换成角色图。构图和植物新图一样（384 方图，土堆底边 y=325），卡片、对战、冒险直接替换
// 装饰皮肤：叠在植物新图上——head 戴在头顶 / back 放在身后 / around 一圈飘在周围；涂装再给植物染色
// 家长上传了图片的皮肤（img）不走这里，还是整只换成上传的图；没出新图的皮肤走原来的矢量图
export const SKIN_IMG_DIR = '/sprites/skins/';
const CHAR_SKINS = new Set('delta_rookie delta_radio delta_assault delta_medic delta_scout delta_engineer delta_shield delta_smoke delta_captain delta_ace'.split(' '));
// ar：图片高 / 宽。head：w = 帽子宽 / 植物头宽（再夹在方图的 min～max 之间，默认 0.28～0.6），up = 帽子有多少露在头顶上面（其余压在头上）
// back / around：w = 占方图多宽，cy = 中心在方图的多高
const ACC_SKINS = {
  mini_crown: { layer: 'head', ar: 0.76, w: 0.78, up: 0.76 },
  shades: { layer: 'head', ar: 0.44, w: 1, up: 0.55 },
  bowtie: { layer: 'head', ar: 0.85, w: 0.72, up: 0.8 },
  headphones: { layer: 'head', ar: 0.93, w: 1.32, up: 0.52, min: 0.34, max: 0.66, behind: true }, // 放在植物身后：头梁从头顶露出来，耳罩从两侧露出来，不挡脸
  flower_crown: { layer: 'head', ar: 0.68, w: 1.05, up: 0.55 },
  santa: { layer: 'head', ar: 0.69, w: 1, up: 0.64 },
  pirate: { layer: 'head', ar: 0.59, w: 1.15, up: 0.66 },
  ninja: { layer: 'head', ar: 0.48, w: 1.15, up: 0.36 },
  dino: { layer: 'head', ar: 0.9, w: 0.9, up: 0.72 },
  bamboo_hat: { layer: 'head', ar: 0.64, w: 1.35, up: 0.72 }, // 2026-12-01 重出：尖顶浅圆锥斗笠
  cape: { layer: 'back', ar: 0.82, w: 0.9, cy: 0.56 },
  astronaut: { layer: 'back', ar: 0.94, w: 0.9, cy: 0.52 },
  // 剑客·全套（2026-12-01 重出）：身后斜背一把剑，头上再戴侠客斗笠那张图（with）
  swordsman: { layer: 'back', ar: 0.99, w: 0.86, cy: 0.49, with: 'bamboo_hat' },
  ice: { layer: 'around', ar: 0.99, w: 1, cy: 0.5, paint: 'ice' },
  shadow: { layer: 'around', ar: 0.97, w: 1, cy: 0.5, paint: 'shadow' },
  gold: { layer: 'around', ar: 0.98, w: 1, cy: 0.5, paint: 'gold' },
  rainbow: { layer: 'around', ar: 1, w: 1, cy: 0.5, paint: 'rainbow' },
};
// 涂装给植物染色：网页用 CSS 滤镜（styles.css 的 .paint-*）；画布支持 filter 才染（小程序画布不染，只飘周围的小东西）
const PAINT_FILTER = {
  ice: 'sepia(.55) hue-rotate(155deg) saturate(1.5) brightness(1.12)',
  shadow: 'sepia(.5) hue-rotate(215deg) saturate(1.3) brightness(.68)',
  gold: 'sepia(1) saturate(2.6) hue-rotate(-10deg) brightness(1.06)',
  rainbow: 'saturate(1.4) hue-rotate(60deg)',
};
// 植物新图的头：头中心 x、头宽、头顶 y（384 方图里的像素，从图片量出来的）。帽子按这个戴
// 头顶不算头上的小芽、细叶子、茎（坚果头上的芽、樱桃的茎）：从上往下第一行够宽（≥ 上半身最宽那行的一半）的才算头；
// 豌豆头上那一对大叶子：叶子和脑袋之间有一段变窄的「脖子」，头顶从最窄那行算；
// 量不准的几株手动定的：ice_pea solar_pea tank_pea cherry_pea cosmic_gatling
// 2026-12-13 第二到四批新图（花、蘑菇、坚果 51 株）是对着网格手量的：头宽取看得见的头宽 × 0.62（和以前量的口径一样）；豌豆戴的都是变身图，用不到这里
// 2026-12-12 第五批新图（星星 8 株 + 弹簧草、技能芽、蹦床草）和晚上补的 7 株（心愿星、天使星、灵感星、松果城墙、要塞坚果、火箭椰、太空火箭）也是对着网格手量的
const PLANT_HEAD = Object.fromEntries(('peace_apple:209,143,30 duo_wheat:195,162,51 duo_passion:185,120,72 duo_snow_pear:194,140,89 duo_konjac:192,84,152 duo_kumquat:178,42,182 duo_snow_apple:196,134,118 duo_pepper:193,153,57 duo_mint:179,175,53 duo_roast_yam:186,191,81 duo_haw_stick:202,100,128 duo_lotus_root:196,106,50 duo_lychee:192,117,70 volcano_nut:188,157,83 angel_star:192,100,50 archmage:192,133,40 aurora:185,93,45 big_sun:208,105,70 blaze_pea:197,150,105 bomb_nut:190,118,95 '
  + 'bounce_nut:184,128,73 broom:190,143,51 brush:192,142,51 butter_sun:207,138,50 calm_nut:200,105,37 cannon_shroom:192,133,45 '
  + 'chef:190,130,40 cherry:193,134,110 cherry_pea:188,160,92 clay_nut:175,124,100 clockflower:190,130,55 coach_nut:191,147,51 '
  + 'comet:196,146,116 company:190,183,77 corn:197,139,94 cosmic_gatling:204,120,94 cozy_nut:198,126,62 crown:185,99,30 '
  + 'dawn_flower:192,155,45 double_pea:197,155,91 dragon:196,117,95 dragon_fire:198,162,38 family_chef:212,120,55 family_sun:189,125,78 '
  + 'fire_pea:192,115,117 focus_star:128,52,92 fortress:193,140,64 frost_nut:195,124,40 fruit_cannon:192,159,45 galaxy_pea:193,118,116 '
  + 'genius_star:190,160,80 giant_shroom:170,118,55 glow_shroom:205,81,30 gold:190,93,35 golden_nut:190,130,70 growth_flower:194,102,44 '
  + 'guard_nut:192,128,40 guardian:190,93,65 happy_home:192,141,60 harmony_bell:190,124,100 heart:190,99,80 hug_pea:195,149,112 '
  + 'ice_pea:167,140,86 inventor_shroom:195,127,50 iron_pea:189,133,116 kindbell:191,164,51 lantern:200,112,55 love_flower:190,124,45 '
  + 'magic_shroom:194,197,51 masterpiece:190,130,40 melody_shroom:190,124,65 meteor_nut:176,211,60 midas:195,93,40 muse_star:190,70,35 '
  + 'mush_nut:200,124,75 nut:185,136,60 paint_pea:197,125,116 pea:192,115,116 phoenix:210,292,103 picnic_shroom:192,143,50 '
  + 'pizza_shroom:200,143,40 polite_pea:192,139,122 popcorn:195,141,50 popcorn_dragon:161,169,41 puff_nut:195,78,95 rainbow_flower:190,124,40 '
  + 'rocket:178,80,92 scholar_pea:191,116,116 shield:190,87,35 smile_flower:192,115,50 solar_pea:190,150,94 space_rocket:218,70,62 '
  + 'spore_pea:200,120,85 spring:193,75,58 sprout:190,95,35 star:162,108,38 star_nut:200,124,60 star_pea:192,127,118 '
  + 'steam_pea:195,173,121 sun_god:190,74,65 sun_king:206,166,33 sun_nut:185,93,90 sun_pea:192,121,116 sunflower:186,146,63 '
  + 'super_star:186,90,85 tall_nut:185,114,35 tank_pea:201,135,58 timer_pea:198,140,44 toxic_pea:191,118,116 trampoline:196,120,100 '
  + 'triple_pea:197,196,88 twin_sun:202,166,59 wall_nut:185,78,58 wisdom_star:178,95,62 wish_star:188,216,40 wizard:218,135,98 '
  // 隐藏植物（2026-12-02 量的）
  + 'bamboo_pea:195,179,59 bamboo_rocket:193,124,73 bubble_flower:196,243,59 bunny_grass:152,118,110 cactus_nut:191,257,82 candy_pea:152,166,51 crystal_shroom:190,208,65 dandelion:188,167,46 grape_gatling:195,240,64 hourglass_flower:193,100,42 lava_coconut:205,156,38 lemon_battery:202,151,46 lotus:199,192,68 moon_flower:191,271,56 pineapple_bomb:186,197,67 pitcher_plant:190,163,38 pumpkin_knight:176,177,40 rainbow_pea:175,174,123 sakura:192,279,87 shroom_castle:190,200,88 star_dragon:188,199,49 thunder_shroom:193,216,77 unicorn_grass:182,207,70 windmill_flower:183,223,94')
  .split(' ').map((s) => { const [k, v] = s.split(':'); return [k, v.split(',').map(Number)]; }));
// 攻击特效：穿了这个系列（或这件皮肤）的，冒险和每日对战里的子弹、命中闪光换成这一套（图是 battle/fx_re_<名字>_shot|hit，2027-01-01 重画，四格：离手、飞、炸开、散掉）
// key 是系列名或者皮肤名（皮肤自己的一套优先，见 skinFxOf）
const SKIN_FX = new Set(['basic', 'quest', 'delta', 'ninja', 'bamboo_hat', 'dino']);
// 四格的子弹（植物专属的在 cls/wardrobe.js 里登记）：刚离手的 0.11 秒放第 1 格，后面一直是第 2 格；36 件主题皮肤的还是两格来回换
export const GO_FX = new Set(); export const addGoFx = (k) => { GO_FX.add(k); FXF[`fx_${k}_shot`] = FXF[`fx_${k}_hit`] = 2; };
for (const k of SKIN_FX) addGoFx(`re_${k}`);
export const GO_TILT = 0.55; // 第 1 格是抬着头画的，画的时候往下转这么多，才和飞的方向一样
export const shotFrame = (k, now, age = 1e9) => (GO_FX.has(k) ? (age < 110 ? 0 : 1) : fxFrame(2, (now / 160) % 1));

export const plantSkins = new Map();
// 孩子自己做的（made.js）：编号 mk 开头，store.js 告诉这里是哪一件；做的时候直接传 { made: 样子 }
let madeOf = () => null; export const setMadeOf = (fn) => { madeOf = fn; }; export const isMade = (skin) => typeof skin === 'string' && /^mk/.test(skin);
const skinDef = (skin) => (!skin ? null : typeof skin === 'object' ? skin : isMade(skin) ? madeOf(skin) : plantSkins.get(skin) || SKIN_DEFS[skin] || null);
// 这件皮肤带哪一套攻击特效（没有就 null）：先看这件皮肤自己有没有单独的一套（SKIN_FX 里用皮肤 key，
// 名字是 re_<皮肤>），没有再用它所在系列的那套
export function skinFxOf(skin) {
  const sk = skinDef(skin);
  if (!sk || isV3(sk)) return null; // 新皮肤的子弹走 v3Fx
  const k = SKIN_FX.has(sk.key) ? sk.key : sk.series; return SKIN_FX.has(k) ? `re_${k}` : null;
}

// 变身皮肤（2026-12-03 round10）：整株植物换成变身图，按身体分开画；2027-01-01 整批重画，平时、出手两张 re_<皮肤>_<身体>_idle|breath（scripts/ship-skin0101.py）
// 还没画的身体退回原来的「叠一顶帽子」。画好了别的身体就往对应数组里加
const MORPH_SKINS = { ninja: ['pea'], dino: ['pea'], bamboo_hat: ['pea'], swordsman: ['pea'] };
// 第 18 轮：日常装扮 13 件整套变身，豌豆、坚果、花、蘑菇四种身子都画了（以前的叠配饰 / 染色不再用到）
for (const k of 'shades bowtie headphones flower_crown santa pirate cape astronaut mini_crown ice shadow gold rainbow'.split(' ')) MORPH_SKINS[k] = ['pea', 'nut', 'flower', 'mushroom'];
// 旧系列皮肤只剩江湖冒险 4 件、花园特战队 10 件（12-27 用户定：照有名角色画的 68 件彻底下架）：不把植物换成人，植物还是它自己，穿上衣服、换发型。每件只有一株主人（SKIN_OWNER），
// 三个姿势：_idle 平时、_charge 蓄力、_breath 出手（scripts/ship-awaken.py 切的）
// 12-26 新皮肤（SKIN_V3）：只有两张，_idle 平时、_breath 出手；子弹、打中的图在 battle/ 里分两格（FXF），图没到齐的先露植物自己
export const isV3 = (skin) => SKIN_V3.has(skinDef(skin)?.key);
export const v3Ready = (skin) => SKIN_V3_READY.has(skinDef(skin)?.key);
export const v3Kid = (skin) => { const k = skinDef(skin)?.key; return SKIN_V3_READY.has(k) && SKIN_V3_KIDS.has(k) ? `${SKIN_IMG_DIR}kid_${k}` : null; }; // 小兵的图（不带后缀）
export const v3Fx = (skin) => { const k = skinDef(skin)?.key; return SKIN_V3_READY.has(k) && FXF[`fx_${k}_shot`] ? k : null; };
// 2027-01-01 对战里植物图都当成朝左的；这些皮肤的出手图是往右打的（冰锥、火球、泡泡画在右边），出手时左右翻一下，才对得上子弹
export const BREATH_R = new Set('auroraweaver bamboomage bobablaster candytower caramelchef claymolder clown conecannon dreamcount discowboy gearsmith gearshift glacierbeast harmony heartpost hippopicnic huangzhong icewatch lanternspirit lavatwins lunarblades luckypost mintfan mirrorqueen mistbutler mistcourier guanyu cactusmine berrytea cameraring magmachef moonprobe moonrabbit narwhal peacock peakqueen pelicanchef petalfan popcornship prismwing ribbonartist sailpilot sakurablade seedspy skymason sledpost sodabubble sparkherald sparktrident sunballoon stormdoctor stormshade threeskewers twinforge vineharp voidpilot wallchief sunrise yueying zhangliao zhouyu wishkite'.split(' '));
export const skin2Url = (key, skin, pose = 'idle') => { const sk = skinDef(skin); if (sk && SKIN_V3.has(sk.key) && (!SKIN_V3_READY.has(sk.key) || pose === 'charge')) return null; return sk && !sk.img && !sk.custom && SKIN_OWNER[sk.key] === key ? `${SKIN_IMG_DIR}${sk.key}_${key}_${pose}.webp` : null; };
const morphUrl = (key, sk, pose = 'idle') => {
  if (!sk || sk.img) return null;
  if (CHAR_SKINS.has(sk.key)) return `${SKIN_IMG_DIR}re_${sk.key}_${SKIN_OWNER[sk.key]}_${pose}.webp`; // 不是主人在穿（只有很老的存档）：画主人穿着的样子
  const b = PLANT_ART[key]?.body || 'pea';
  return MORPH_SKINS[sk.key]?.includes(b) ? `${SKIN_IMG_DIR}re_${sk.key}_${b}_${pose}.webp` : null;
};
export const morphB = (key, skin) => (skin2Url(key, skin) ? null : morphUrl(key, skinDef(skin), 'breath')); // 变身皮肤出手那张
// 整只换成角色图的皮肤（对战里脚下补一个作用小图标，免得认不出是射手还是坚果）
// 颜色偏深的角色（量过亮度）：对战里描一圈淡淡的亮边，不然在夜里、深色地图上看不清
const DARK_SKINS = new Set('delta_ace delta_shield delta_assault delta_captain delta_engineer delta_rookie delta_scout delta_radio delta_smoke delta_medic shadow'.split(' '));
export const isDarkSkin = (skin) => DARK_SKINS.has(skinDef(skin)?.key);
export const isCharSkin = (skin) => { const sk = skinDef(skin); return !!sk && !sk.img && CHAR_SKINS.has(sk.key); };
export function plantImgUrl(key, skin = null) {
  const sk = skinDef(skin);
  if (sk?.made) return PLANT_IMG.has(key) ? ownArt(`${PLANT_IMG_DIR}${key}.webp`) : null;
  const s2 = skin2Url(key, skin); if (s2) return s2;
  if (isV3(skin)) return PLANT_IMG.has(key) ? ownArt(`${PLANT_IMG_DIR}${key}.webp`) : null;
  const mu = morphUrl(key, sk); if (mu) return mu;
  if (sk && (sk.img || !ACC_SKINS[sk.key])) return null; // 上传图片的 / 没出新图的皮肤：走矢量图
  if (!sk && AWAKEN_IMG.has(key) && awakeOf(key)) return awakenUrl(key);
  return PLANT_IMG.has(key) ? ownArt(`${PLANT_IMG_DIR}${key}.webp`) : null;
}

// 装饰皮肤的排版（都是占植物方图的比例）：植物缩小一点给装饰让位置，以土堆底边为中心缩，土堆位置不变
export function skinLayout(key, skin) {
  const sk = skinDef(skin); if (sk?.made) return PLANT_IMG.has(key) ? madeLayout(sk.made) : null;
  const acc = sk && !sk.img && ACC_SKINS[sk.key];
  if (!acc || !PLANT_IMG.has(key) || morphUrl(key, sk)) return null; // 变身皮肤是整张图，不叠装饰
  const s = acc.layer === 'head' ? 0.8 : 0.86;
  const by = (326 / 384) * (1 - s);
  const base = { s, x: (1 - s) / 2, y: by, w: s };
  const place = (a, k) => {
    let l;
    if (a.layer === 'head') {
      const [hx, hw, ht] = PLANT_HEAD[key] || [192, 190, 30];
      const w = Math.min(a.max || 0.6, Math.max(a.min || 0.28, (hw / 384) * s * a.w));
      l = { x: base.x + (hx / 384) * s - w / 2, y: by + (ht / 384) * s - w * a.ar * a.up, w };
    } else {
      l = { x: 0.5 - a.w / 2, y: a.cy - (a.w * a.ar) / 2, w: a.w };
    }
    l.url = `${SKIN_IMG_DIR}${k}.webp`;
    return l;
  };
  const l = place(acc, sk.key);
  const back = acc.layer === 'back' || acc.behind;
  const out = { base, paint: acc.paint || null, back: back ? [l] : [], front: back ? [] : [l] };
  // 全套：再叠一层别的皮肤图（比如剑客＝背后的剑 + 头上的斗笠）
  const w2 = acc.with && ACC_SKINS[acc.with];
  if (w2) { const l2 = place(w2, acc.with); if (w2.layer === 'back' || w2.behind) out.back.push(l2); else out.front.push(l2); }
  return out;
}

const pct = (v) => `${(v * 100).toFixed(1)}%`;
export function plantSvg(key, size = 64, locked = false, skin = null) {
  const sk = locked ? null : skin;
  const url = plantImgUrl(key, sk);
  if (!url) return plantVector(key, size, locked, skin);
  const lay = sk && skinLayout(key, sk);
  if (!lay) return `<img class="plant-svg plant-img${locked ? ' locked' : ''}" src="${url}" width="${size}" height="${size}" alt="" draggable="false">`;
  // 装饰皮肤：一个外框（宽度和普通植物图一样由外面定），植物在里面缩小，装饰按比例叠上去
  const layer = (l) => `<img class="sk-l" src="${l.url}" style="left:${pct(l.x)};top:${pct(l.y)};width:${pct(l.w)}${l.r || l.f ? `;transform:rotate(${l.r || 0}deg)${l.f ? ' scaleX(-1)' : ''}` : ''}" alt="" draggable="false">`;
  return `<span class="plant-svg plant-img skinned${lay.paint ? ` paint-${lay.paint}` : ''}" style="width:${size}px">${lay.back.map(layer).join('')}`
    + `<img class="sk-base" src="${url}" style="transform:scale(${lay.base.s})${lay.tint ? `;filter:${tintCss(lay.tint)}` : ''}" alt="" draggable="false">${lay.front.map(layer).join('')}</span>`;
}

// 画布上的装饰皮肤：各层图片（加载一次缓存起来）+ 植物本体怎么缩、怎么染
const layerCache = {};
const layerImg = (u) => { let im = layerCache[u]; if (!im) { im = watchImg(new Image()); im.src = u; layerCache[u] = im; } return im; };
export function skinCanvas(key, skin) {
  const lay = skinLayout(key, skin);
  if (!lay) return null;
  const withImg = (l) => ({ ...l, img: layerImg(l.url) });
  return { ...lay, back: lay.back.map(withImg), front: lay.front.map(withImg), filter: PAINT_FILTER[lay.paint] || '' };
}
// 自己做的皮肤换颜色：小程序、老 Safari 的画布没有 ctx.filter，一张图换一次颜色存起来（算法和样式里的 hue-rotate 一样，白和黑不变）
const tinted = new WeakMap();
export function tintImg(img, k) {
  if (!img.complete || !img.width) return img; let m = tinted.get(img); if (!m) tinted.set(img, m = {}); if (m[k]) return m[k];
  try {
    const n = Math.min(384, img.width); const c = document.createElement('canvas'); c.width = n; c.height = Math.round((n * img.height) / img.width); const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height); const p = d.data;
    const [, deg, sat, lum] = TINTS[k]; const a = (deg * Math.PI) / 180; const C = Math.cos(a); const N = Math.sin(a); const H = [0.213 + C * 0.787 - N * 0.213, 0.715 - C * 0.715 - N * 0.715, 0.072 - C * 0.072 + N * 0.928, 0.213 - C * 0.213 + N * 0.143, 0.715 + C * 0.285 + N * 0.14, 0.072 - C * 0.072 - N * 0.283, 0.213 - C * 0.213 - N * 0.787, 0.715 - C * 0.715 + N * 0.715, 0.072 + C * 0.928 + N * 0.072];
    const cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
    for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const r = p[i]; const e = p[i + 1]; const b = p[i + 2]; const x = cl(H[0] * r + H[1] * e + H[2] * b); const y = cl(H[3] * r + H[4] * e + H[5] * b); const z = cl(H[6] * r + H[7] * e + H[8] * b); const q = 0.213 * x + 0.715 * y + 0.072 * z; p[i] = cl((q + (x - q) * sat) * lum); p[i + 1] = cl((q + (y - q) * sat) * lum); p[i + 2] = cl((q + (z - q) * sat) * lum); }
    g.putImageData(d, 0, 0); return (m[k] = c);
  } catch { return (m[k] = img); } // 换不了就用原来的颜色，别不见了
}
// 在画布的 (x, y, w, h) 方框里：先画身后的装饰，再画植物（缩小、染色），最后画头顶 / 周围的
export function drawSkinned(ctx, img, sc, x, y, w, h) {
  const layers = (list) => {
    for (const l of list) {
      const im = l.img;
      if (!im.complete || !im.width) continue;
      const lw = l.w * w;
      if (l.r || l.f) { const lh = ((lw * im.height) / im.width) * (h / w); ctx.save(); ctx.translate(x + l.x * w + lw / 2, y + l.y * h + lh / 2); ctx.rotate(((l.r || 0) * Math.PI) / 180); if (l.f) ctx.scale(-1, 1); ctx.drawImage(im, -lw / 2, -lh / 2, lw, lh); ctx.restore(); continue; }
      ctx.drawImage(im, x + l.x * w, y + l.y * h, lw, ((lw * im.height) / im.width) * (h / w));
    }
  };
  layers(sc.back); if (sc.tint) img = tintImg(img, sc.tint);
  const f = sc.filter && 'filter' in ctx ? sc.filter : '';
  if (f) ctx.filter = f;
  ctx.drawImage(img, x + sc.base.x * w, y + sc.base.y * h, sc.base.w * w, sc.base.w * h);
  if (f) ctx.filter = 'none';
  layers(sc.front);
}

// 植物的出招图（冒险、运动、棋局、地下城共用）：主题皮肤、变身皮肤有自己的，江湖和特战那 14 件没有；觉醒的用觉醒出招图。没有就返回 null
export function plantImageB(key, skin = null) {
  const v3 = isV3(skin); if (v3 && v3Ready(skin)) return watchImg(Object.assign(new Image(), { src: skin2Url(key, skin, 'breath') }));
  const u = skinDef(skin) && !v3 ? morphB(key, skin) : poseB(plantImgUrl(key, null)); if (!u) return null;
  const img = watchImg(new Image()); img.src = u; return img;
}
// 画布上用的植物图（对战、冒险、运动）：有新图用新图，加载失败退回矢量图
export function plantImage(key, size = 160, skin = null) {
  const img = watchImg(new Image());
  const vector = () => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(plantVector(key, size, false, skin).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
  const url = plantImgUrl(key, skin);
  if (url) img.onerror = () => { img.onerror = null; img.src = vector(); };
  img.src = url || vector();
  return img;
}

// 家长上传的皮肤图片名：只认服务器存图时起的名字（20 位十六进制 + 后缀，和 server.js 的 IMG_NAME 一样）。
// 图片名存在 settings.customSkins 里、跟着同步走，会被直接拼进页面：别的样子的（带引号、尖括号、路径）一律不画（12-27）
const IMG_NAME = /^[a-f0-9]{20}\.(png|webp|jpg)$/;
export const skinImgOk = (name) => typeof name === 'string' && IMG_NAME.test(name);
export function plantVector(key, size = 64, locked = false, skin = null) {
  let s = PLANT_ART[key] || PLANT_ART.pea;
  // skin 可以是皮肤名，也可以直接传皮肤定义（家长编辑时预览系统原样用）
  const sk = skinDef(skin);
  // 有图片的皮肤（家长上传的）：植物整个换成这张图。图片名是跟着设置同步来的，不是服务器起的那种名字就当没有图（见 skinImgOk）
  if (skinImgOk(sk?.img) && !locked) {
    return `<svg viewBox="0 -4 100 104" width="${size}" height="${size}" class="plant-svg skin-img" aria-hidden="true" overflow="visible">${shadow(26)}<image href="img/${sk.img}" x="0" y="-4" width="100" height="100" preserveAspectRatio="xMidYMid meet"/></svg>`;
  }
  if (sk?.type === 'kid' && sk.kid && !locked) return kidSvg(sk.kid, size);
  if (sk?.color) s = { ...s, c: sk.color, petal: s.petal ? light(sk.color, 0.35) : s.petal };
  const g = { body: uid(), leaf: uid(), petal: uid(), stemC: uid() };
  const defs = `<defs>${radial(g.body, s.c)}${radial(g.leaf, '#5cc24f')}${radial(g.petal, s.petal || s.c)}${linear(g.stemC, '#f6ead2')}${METAL}</defs>`;
  const acc = s.acc || [];
  const a = ANCHOR[s.body] || ANCHOR.pea;
  // 皮肤零件：配件皮肤是它自己；套装（combo）是一组零件；有的零件分前后两部分
  const parts = sk?.type === 'acc' ? [sk.key] : sk?.type === 'combo' ? sk.parts || [] : [];
  const skinBack = parts.map((k) => SKIN_BACK[k]?.(a) || '').join('');
  const skinFront = parts.map((k) => SKIN_ACC[k]?.(a) || '').join('');
  const behind = acc.filter((x) => x === 'glow').map((x) => ACC[x](s)).join('') + skinBack;
  const front = acc.filter((x) => x !== 'glow').map((x) => ACC[x](s)).join('') + skinFront;
  const body = (BODY[s.body] || BODY.pea)(s, g);
  const pad = s.body === 'nut' || s.body === 'mushroom' || s.body === 'cherry' || s.body === 'corn' || s.body === 'spring' || s.body === 'rocket' ? '' : shadow(20);
  return `<svg viewBox="0 -4 100 104" width="${size}" height="${size}" class="plant-svg${locked ? ' locked' : ''}${sk?.anim === 'pulse' ? ' skin-pulse' : sk?.anim ? ' skin-rainbow' : ''}" aria-hidden="true" overflow="visible">${defs}${behind}${pad}${body}${front}</svg>`;
}

// 皮肤定义从 data.js 注入（避免 art.js 依赖 data.js）
let SKIN_DEFS = {};
export function registerSkins(list) {
  SKIN_DEFS = Object.fromEntries(list.map((x) => [x.key, x]));
}

// 皮肤商店里的预览：角色皮肤就是角色本身；装饰皮肤给 plant（默认豆豆炮手，商店里传孩子的出战植物）戴上
// 皮肤谁能穿（第 18 轮，2026-12-05）：日常装扮 13 件（没有系列的配饰 / 涂装）每种身子只画了一张图，
// 12-22 起只给图上画的那 4 株穿（BASIC_WEAR）：以前冰霜豆一穿就变成普通绿豌豆、王冠花变成向日葵；
// 角色系列每件一株主人（SKIN_OWNER，2026-12-05 定，见第 18 轮说明第 11 节）；主人没解锁不能买；家长自己做的都能穿
export const BASIC_WEAR = ['pea', 'nut', 'sunflower', 'giant_shroom'];
export const SKIN_OWNER = {
  ...Object.fromEntries(SKINS.filter((s) => s.own).map((s) => [s.key, s.own])), // 12-26 新皮肤：主人写在 data.js 那张表里
  // 江湖（现在的图都是豌豆身子）
  ninja: 'timer_pea', dino: 'hug_pea', bamboo_hat: 'polite_pea', swordsman: 'star_pea',
  // 花园特战队（第 26 轮）：带枪的给豌豆，扛盾的给护盾花，治疗给爱心花，炸弹给爆炸坚果
  delta_rookie: 'scholar_pea', delta_radio: 'melody_shroom', delta_assault: 'paint_pea', delta_medic: 'love_flower', delta_scout: 'lantern', delta_engineer: 'trampoline', delta_shield: 'shield', delta_smoke: 'bomb_nut', delta_captain: 'sun_king', delta_ace: 'cherry_pea',
};
export const plantBody = (k) => PLANT_ART[k]?.body || 'pea';
const skinRule = (sk) => {
  if (!sk || sk.custom) return null;
  if (SKIN_OWNER[sk.key]) return { owner: SKIN_OWNER[sk.key] };
  if ((!sk.series || sk.series === 'basic') && (sk.type === 'acc' || sk.type === 'paint')) return { plants: BASIC_WEAR };
  return null;
};
export function canWear(skin, plant) {
  const r = skinRule(skinDef(skin));
  return !r || (r.owner ? r.owner === plant : r.plants.includes(plant));
}
// 皮肤卡上的一行「谁能穿」；都能穿时返回空
export function wearLabel(skin) {
  const r = skinRule(skinDef(skin));
  if (!r) return '';
  return r.owner ? `${PLANTS[r.owner]?.name || ''}专属` : `${r.plants.map((k) => PLANTS[k]?.name || '').join('、')}能穿`;
}

// 谁能穿：用小植物图代替那串名字；专属的画主人 +「专属」
export function wearIcons(skin, size = 30) {
  const r = skinRule(skinDef(skin));
  if (!r) return '';
  if (r.owner) return `<span class="wear-ics own"><span>${plantSvg(r.owner, size)}</span><b>${PLANTS[r.owner]?.name || ''}专属</b></span>`;
  return `<span class="wear-ics">${r.plants.map((k) => `<span>${plantSvg(k, size)}</span>`).join('')}<b>能穿</b></span>`;
}

export function skinPreview(skin, size = 72, plant = 'pea') {
  return plantSvg(plant, size, false, skin);
}

// 稀有度字母徽章：N / R / SR / SSR / UR
export function rarityTag(rarity, cls = '') {
  const t = RARITY_TAG[rarity];
  return t ? `<span class="rtag rtag-${t} ${cls}">${t}</span>` : '';
}

// ---------- 植物卡技能：按植物长相分类（进攻 / 防守 / 辅助），稀有度决定强弱 ----------
export function cardSkill(key) {
  const p = PLANTS[key];
  if (!p) return null;
  const kind = CARD_SKILL_OF_BODY[(PLANT_ART[key] || {}).body] || 'sup';
  const def = CARD_SKILLS[kind];
  const n = def.n[p.rarity] || 1;
  return { kind, n, icon: def.icon, type: def.type, name: def.name, desc: def.desc(n) };
}

// ---------- 勋章（12-24）：每枚一张完整的图（172 张，scripts/ship-medal.py 切的），文件名就是成就的 key；还没拿到：整张变灰 + 一把锁 ----------
export const medalUrl = (b) => `/sprites/medal/${b.key}.webp`;
export function medalSvg(b, got = true, size = 80) {
  const w = Math.round(size * 1.12);
  return `<span class="medal-svg medal-wrap ${got ? '' : 'locked'}" style="width:${w}px;height:${w}px"><img class="medal-base" data-fill="" src="${medalUrl(b)}" alt="" draggable="false">${got ? '' : `<i class="medal-lock">${uiIcon('lock', 18)}</i>`}</span>`;
}
const TIER_COIN = { 铜: 'bronze', 银: 'silver', 金: 'gold' };

// 等级徽章：金边盾牌 + 绿色珐琅 + 等级数字，顶上一颗星，两侧月桂
export function levelSvg(level, size = 84) {
  const id = uid();
  const leaf = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="8" fill="url(#${id}l)" stroke="${OUT}" stroke-width="1.3" transform="rotate(${r} ${x} ${y})"/>`;
  const leaves = [[22, 92, -40], [13, 80, -22], [8, 66, -8], [7, 52, 6]].map(([x, y, r]) => leaf(x, y, r) + leaf(100 - x, y, -r)).join('');
  return `<svg viewBox="-4 -6 108 116" width="${size}" height="${Math.round(size * 1.07)}" class="lv-svg" aria-hidden="true">
    <defs>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6b8"/><stop offset=".45" stop-color="#ffc61a"/><stop offset="1" stop-color="#a8740a"/></linearGradient>
      <linearGradient id="${id}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cd35a"/><stop offset="1" stop-color="#2e7d32"/></linearGradient>
      <linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9ccc65"/><stop offset="1" stop-color="#4f8a2b"/></linearGradient>
    </defs>
    ${leaves}
    <path d="M50 8 L84 19 L82 56 Q78 84 50 100 Q22 84 18 56 L16 19 Z" fill="url(#${id}g)" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M50 16.5 L75.5 25 L74 55 Q71 76 50 89.5 Q29 76 26 55 L24.5 25 Z" fill="url(#${id}e)" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M27 28 L50 20.5 L50 50 Q38 50 27.5 56 Z" fill="#fff" opacity=".16"/>
    <text x="50" y="44" text-anchor="middle" font-size="13" font-weight="900" fill="#fff59d" font-family="GG Kuaile, sans-serif" letter-spacing="1">LV</text>
    <text x="50" y="${level >= 10 ? 76 : 79}" text-anchor="middle" font-size="${level >= 10 ? 30 : 38}" font-weight="900" fill="#fff" stroke="#1b4d1f" stroke-width="4" paint-order="stroke" font-family="GG Kuaile, sans-serif">${level}</text>
    <path d="M50 -4 L54.3 5.5 L64.5 6.5 L56.8 13.3 L59.2 23.5 L50 18.2 L40.8 23.5 L43.2 13.3 L35.5 6.5 L45.7 5.5 Z" fill="#fff59d" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`;
}

// 勋章等级的小金币（铜 / 银 / 金），用在分区标题和统计条里
export function tierCoinSvg(tier, size = 32) {
  const t = TIER_COIN[tier] || TIER_COIN.铜;
  return `<img class="tier-coin" src="/sprites/ui/tier_${t}.webp" width="${size}" height="${size}" alt="" draggable="false">`;
}

// ---------- 怪物 ----------

const ZOMBIE_LOOK = {
  criticized: { skin: '#a9c29a', coat: '#6b5a8e', prop: 'paper' },
  hw_missed: { skin: '#b3c49a', coat: '#5d7a8e', prop: 'nightcap', sleepy: true },
  lie: { skin: '#b9c79f', coat: '#8e6b5a', prop: 'nose' },
  sneak_game: { skin: '#9fb8ae', coat: '#3f5e8e', prop: 'phone' },
  violence: { skin: '#c7a39a', coat: '#8e3f3f', prop: 'steam', angry: true },
  talk_back: { skin: '#adbb9f', coat: '#7a6b3f', prop: 'megaphone', angry: true },
};

const ZPROP = {
  paper: `<g transform="rotate(-8 74 58)"><rect x="62" y="46" width="24" height="28" rx="2" fill="#fff" stroke="${OUT}" stroke-width="2.2"/><path d="M66 52 h14 M66 58 h10" stroke="#aaa" stroke-width="1.6"/><path d="M68 62 L80 72 M80 62 L68 72" stroke="#e53935" stroke-width="3" stroke-linecap="round"/></g>`,
  nightcap: `<path d="M26 22 Q40 -4 70 8 Q84 14 88 30 L80 28 Q70 16 58 18Z" fill="#5d7a8e" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="86" cy="32" r="5" fill="#fff" stroke="${OUT}" stroke-width="2"/><text x="74" y="4" font-size="12" font-weight="900" fill="#5d7a8e" stroke="#fff" stroke-width=".6">Zz</text>`,
  nose: `<path d="M50 36 L88 30 Q90 34 86 37 L52 42Z" fill="#d9a066" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/>`,
  phone: `<rect x="64" y="48" width="16" height="26" rx="3" fill="#222" stroke="${OUT}" stroke-width="2"/><rect x="66.5" y="51" width="11" height="18" fill="#5cf"/><circle cx="72" cy="60" r="10" fill="#5cf" opacity=".25"/>`,
  steam: `<g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M22 10 q-5 -5 0 -10"/><path d="M76 10 q5 -5 0 -10"/></g><g fill="none" stroke="${OUT}" stroke-width="1" opacity=".4"><path d="M22 10 q-5 -5 0 -10"/><path d="M76 10 q5 -5 0 -10"/></g>`,
  megaphone: `<path d="M62 52 L84 42 L84 72 L62 62Z" fill="#ffcc33" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/><rect x="56" y="52" width="8" height="10" rx="2" fill="#e8a200" stroke="${OUT}" stroke-width="2"/><path d="M88 48 q4 9 0 18" stroke="${OUT}" stroke-width="2" fill="none"/>`,
};

// 怪物：驼背、两只手往前伸（带爪子）、破衣服、张着的大嘴和参差的牙；Boss 还有暗色光环、肩甲尖刺、发红光的眼睛
function zombieBody(look, { crown = false, cape = false, aura = false } = {}) {
  const sk = uid(); const co = uid(); const au = uid();
  const skin = look.skin;
  const skinD = dark(skin, 0.18);
  const boss = crown || aura;
  const glowEyes = boss || look.angry;
  const claw = (x, y, c) => `<g stroke="${OUT}" stroke-width="1.4" stroke-linejoin="round">${[-5, 0, 5].map((dy, i) => `<path d="M${x + 1} ${y + dy * 0.7} L${x - 8 - (i === 1 ? 2 : 0)} ${y + dy} L${x - 4} ${y + dy * 0.5 + 1.5}Z" fill="${c}"/><path d="M${x - 8 - (i === 1 ? 2 : 0)} ${y + dy} l-2.5 ${dy > 0 ? 1 : dy < 0 ? -1 : 0.3}" stroke="#f3ead2" stroke-width="1.8" stroke-linecap="round"/>`).join('')}</g>`;
  const eye = (x, y, r, big) => glowEyes
    ? `<circle cx="${x}" cy="${y}" r="${r * 1.9}" fill="url(#${au})" opacity=".9"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffd54f" stroke="${OUT}" stroke-width="2"/><ellipse cx="${x - 0.5}" cy="${y + 0.5}" rx="${r * 0.28}" ry="${r * 0.75}" fill="#7a0d0d"/>`
    : look.sleepy
      ? `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6d6" stroke="${OUT}" stroke-width="2"/><circle cx="${x - 1}" cy="${y + 2}" r="${r * 0.42}" fill="${OUT}"/><path d="M${x - r - 1} ${y} A${r + 1} ${r + 1} 0 0 1 ${x + r + 1} ${y}Z" fill="${skinD}" stroke="${OUT}" stroke-width="2"/>`
      : `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6d6" stroke="${OUT}" stroke-width="2"/>${big ? `<path d="M${x + r * 0.3} ${y - r * 0.7} l-2 3 M${x + r * 0.7} ${y + r * 0.2} l-3 -1" stroke="#e57373" stroke-width="1" fill="none"/>` : ''}<circle cx="${x - r * 0.25}" cy="${y + r * 0.15}" r="${r * 0.42}" fill="#c62828"/><circle cx="${x - r * 0.25}" cy="${y + r * 0.15}" r="${r * 0.2}" fill="${OUT}"/>`;
  return `<defs>${METAL}${radial(sk, skin)}${linear(co, look.coat)}<radialGradient id="${au}"><stop offset="0" stop-color="#ff5252" stop-opacity=".95"/><stop offset="1" stop-color="#ff1744" stop-opacity="0"/></radialGradient><radialGradient id="${au}b"><stop offset=".45" stop-color="#4a148c" stop-opacity=".55"/><stop offset="1" stop-color="#4a148c" stop-opacity="0"/></radialGradient></defs>
    ${boss ? `<ellipse cx="48" cy="50" rx="56" ry="60" fill="url(#${au}b)"/><ellipse cx="48" cy="52" rx="46" ry="50" fill="url(#${au})" opacity=".45"/><ellipse cx="46" cy="97" rx="40" ry="7" fill="#2a0a3a" opacity=".45"/><path d="M14 98 L26 94 L22 99 L36 95 M60 96 L74 93 L70 98 L84 95" stroke="${OUT}" stroke-width="1.6" fill="none" opacity=".55"/>` : ''}
    ${cape ? `<path d="M28 54 Q10 84 18 100 L36 94 L46 100 L56 94 L66 100 L80 98 Q88 84 72 54Z" fill="#7a1010" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/><path d="M30 60 Q18 84 24 96" stroke="#b71c1c" stroke-width="2" fill="none"/>` : ''}
    <ellipse cx="46" cy="97" rx="26" ry="4.5" fill="#000" opacity=".25"/>
    <path d="M60 58 Q40 56 18 50" stroke="${OUT}" stroke-width="11" stroke-linecap="round" fill="none"/>
    <path d="M60 58 Q40 56 18 50" stroke="${skinD}" stroke-width="7" stroke-linecap="round" fill="none"/>
    ${claw(16, 50, skinD)}
    <path d="M41 84 L35 97 M57 84 L62 96" stroke="${OUT}" stroke-width="9" stroke-linecap="round"/>
    <path d="M41 84 L35 97 M57 84 L62 96" stroke="${dark(look.coat, 0.35)}" stroke-width="5.5" stroke-linecap="round"/>
    <ellipse cx="32" cy="98" rx="7" ry="3.4" fill="#4a3424" stroke="${OUT}" stroke-width="1.8"/>
    <path d="M60 97 l6 -1 l1 2 l-6 1.4Z" fill="${skinD}" stroke="${OUT}" stroke-width="1.4"/>
    <path d="M31 57 Q30 49 38 48 L60 48 Q68 49 68 57 L67 84 L63 89 L59 84 L54 90 L50 84 L45 89 L41 84 L36 88 L33 83Z" fill="url(#${co})" stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M44 48 L48 58 L52 48" fill="#e8e2cf" stroke="${OUT}" stroke-width="1.6"/>
    <path d="M47 56 L42 72 L45 76 L49 71 L50 56Z" fill="#a01e1e" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>
    <rect x="56" y="64" width="9" height="8" rx="1" fill="${light(look.coat, 0.25)}" stroke="${OUT}" stroke-width="1.4" transform="rotate(8 60 68)"/><path d="M57 66 l2 1.5 M57 69 l2 1.5 M62 65 l1.5 1.5" stroke="${OUT}" stroke-width="1"/>
    <path d="M36 74 l3 2 l-2 3Z M50 78 l2 3 l-3 1Z" fill="${dark(look.coat, 0.55)}"/>
    <path d="M36 58 Q22 62 8 60" stroke="${OUT}" stroke-width="12" stroke-linecap="round" fill="none"/>
    <path d="M36 58 Q28 60 22 60.5" stroke="url(#${co})" stroke-width="8" stroke-linecap="round" fill="none"/>
    <path d="M22 60.5 Q15 60.6 9 60" stroke="${skin}" stroke-width="7.5" stroke-linecap="round" fill="none"/>
    <path d="M24 56.5 l-2 3 l2 1 l-1.5 3.5" stroke="${OUT}" stroke-width="1.3" fill="none"/>
    ${claw(8, 60, skin)}
    <path d="M24 30 C24 14 34 6 48 6 C63 6 72 15 71 30 C70 40 66 46 60 50 L36 50 C29 46 24 40 24 30Z" fill="url(#${sk})" stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round"/>
    <ellipse cx="38" cy="29" rx="11" ry="10" fill="${dark(skin, 0.35)}" opacity=".35"/><ellipse cx="57" cy="27" rx="8" ry="7.5" fill="${dark(skin, 0.35)}" opacity=".3"/>
    <circle cx="62" cy="38" r="3.2" fill="${dark(skin, 0.25)}" opacity=".5"/><circle cx="31" cy="16" r="2.4" fill="${dark(skin, 0.25)}" opacity=".5"/>
    <path d="M40 10 L52 14 M42 9 l-1 3 M46 10.5 l-1 3 M50 12 l-1 3" stroke="${OUT}" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    <path d="M44 6 l-2 -6 M50 6 l1 -7 M56 7 l4 -5" stroke="${OUT}" stroke-width="1.6" stroke-linecap="round"/>
    ${eye(38, 29, 8, true)}${eye(57, 27, 5.5, false)}
    <path d="M28 ${glowEyes ? 17 : 19} L46 ${glowEyes ? 23 : 21}" stroke="${OUT}" stroke-width="${glowEyes ? 4 : 3}" stroke-linecap="round"/><path d="M51 ${glowEyes ? 21 : 20} L64 ${glowEyes ? 16 : 18}" stroke="${OUT}" stroke-width="${glowEyes ? 3.6 : 2.6}" stroke-linecap="round"/>
    <path d="M32 40 Q45 37 60 39 Q57 49 46 51 Q36 50 32 40Z" fill="#3a0d0d" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M35 40 l2 4 l2 -4 M42 39 l2.2 5 l2 -5 M50 39 l2 4.5 l2 -4.6 M56 39.5 l1.6 3.5 l1.4 -3.3" fill="#f3ead2" stroke="${OUT}" stroke-width=".9" stroke-linejoin="round"/>
    <path d="M40 50 l2 -3.5 l2 3.4 M49 50.4 l2 -3.4 l1.8 3" fill="#f3ead2" stroke="${OUT}" stroke-width=".9"/>
    <path d="M37 47 q-1 5 1 8" stroke="#b9e6a0" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/>
    ${shine(40, 13, 6, 2.6)}
    ${boss ? `<g stroke="${OUT}" stroke-linejoin="round"><path d="M24 54 Q24 44 36 46 L40 56 Q31 60 24 54Z" fill="url(#ACC_METAL)" stroke-width="2.2"/><path d="M60 46 Q72 44 73 54 Q66 60 57 56Z" fill="url(#ACC_METAL)" stroke-width="2.2"/><path d="M26 47 L18 36 L31 45Z M33 45 L31 33 L38 45Z M70 47 L78 36 L66 45Z M63 45 L65 33 L59 45Z" fill="#eef2f5" stroke-width="1.6"/></g>` : ''}
    ${crown ? `<path d="M28 12 L31 -10 L39 2 L44 -16 L50 0 L56 -16 L61 2 L69 -10 L70 12Z" fill="#ffd700" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/><path d="M29 8 H69" stroke="#b8860b" stroke-width="2"/><circle cx="50" cy="4" r="3.2" fill="#e53935" stroke="${OUT}" stroke-width="1.2"/><circle cx="38" cy="6" r="2" fill="#40c4ff"/><circle cx="62" cy="6" r="2" fill="#40c4ff"/>` : ''}`;
}

export function zombieVector(key, size = 72) {
  const look = ZOMBIE_LOOK[key] || { skin: '#a3b596', coat: '#6b5a8e' };
  return `<svg viewBox="0 -10 100 110" width="${size}" height="${size}" class="zombie-svg" aria-hidden="true" overflow="visible">${zombieBody(look)}${look.prop ? ZPROP[look.prop] : ''}</svg>`;
}

// 每周 Boss：大号怪物 + 王冠 + 披风；look = 本周轮换的造型
const BOSS_LOOK = {
  small: { skin: '#b3c49a', coat: '#5d7a8e', sleepy: true },
  mid: { skin: '#9fb8ae', coat: '#3f5e8e' },
  big: { skin: '#b89ac7', coat: '#4a2a5e', angry: true },
};
const BOSS_PROP = {
  nightcap: ZPROP.nightcap,
  snail: `<g transform="translate(58 66)"><ellipse cx="14" cy="16" rx="16" ry="6" fill="#c9a77a" stroke="${OUT}" stroke-width="2"/><circle cx="16" cy="6" r="11" fill="#e8a24a" stroke="${OUT}" stroke-width="2.4"/><path d="M16 6 m-6 0 a6 6 0 1 1 6 6" stroke="${OUT}" stroke-width="2" fill="none"/></g>`,
  pillow: `<rect x="56" y="46" width="34" height="22" rx="9" fill="#fff" stroke="${OUT}" stroke-width="2.4"/><path d="M62 52 q11 6 22 0" stroke="#ccc" stroke-width="2" fill="none"/>`,
  phone: ZPROP.phone,
  tv: `<rect x="56" y="44" width="34" height="26" rx="4" fill="#333" stroke="${OUT}" stroke-width="2.4"/><rect x="60" y="48" width="26" height="18" fill="#7be0ff"/><path d="M66 44 l-6 -10 M80 44 l6 -10" stroke="${OUT}" stroke-width="2"/>`,
  chips: `<path d="M60 44 L88 44 L84 76 L64 76Z" fill="#ff5c5c" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="74" cy="58" r="7" fill="#ffd23f" stroke="${OUT}" stroke-width="1.6"/>`,
  king: '',
  bat: `<path d="M24 52 Q4 36 0 58 Q10 54 14 62 Q18 54 26 60Z M72 52 Q92 36 98 58 Q88 54 84 62 Q80 54 72 60Z" fill="#3a2a4e" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/>`,
  mech: `<rect x="28" y="54" width="42" height="30" rx="4" fill="url(#ACC_METAL)" stroke="${OUT}" stroke-width="2.6"/><circle cx="49" cy="68" r="6" fill="#7be0ff" stroke="${OUT}" stroke-width="2"/><defs><linearGradient id="ACC_METAL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6edf3"/><stop offset=".5" stop-color="#9aa8b4"/><stop offset="1" stop-color="#5d6b77"/></linearGradient></defs>`,
};
export function bossVector(tier, size = 120, look) {
  const base = BOSS_LOOK[tier] || BOSS_LOOK.small;
  const key = look || { small: 'nightcap', mid: 'phone', big: 'king' }[tier];
  const b = { ...base, sleepy: key === 'nightcap' || key === 'pillow' || key === 'snail' ? true : base.sleepy };
  const head = key === 'nightcap' ? ZPROP.nightcap : '';
  return `<svg viewBox="0 -14 100 114" width="${size}" height="${size}" class="zombie-svg boss" aria-hidden="true" overflow="visible">${zombieBody(b, { crown: key !== 'nightcap', cape: true })}${key === 'nightcap' ? head : (BOSS_PROP[key] || '')}</svg>`;
}

// 冒险关卡的怪物种类
const TYPE_LOOK = {
  normal: { skin: '#a3b596', coat: '#6b5a8e' },
  cone: { skin: '#a9c29a', coat: '#5d7a8e' },
  bucket: { skin: '#9fb8ae', coat: '#4a5a6e' },
  balloon: { skin: '#b3c49a', coat: '#8e5a6b' },
  pole: { skin: '#adbb9f', coat: '#3f7a5e' },
  duck: { skin: '#9fb59a', coat: '#3f6e8e' },
  diver: { skin: '#9fc2b8', coat: '#2a4e6e' },
  bat: { skin: '#b89ac7', coat: '#3a2a4e', angry: true },
  giant: { skin: '#9fb08a', coat: '#5a4a3a', angry: true },
  batking: { skin: '#b89ac7', coat: '#2a1a3e', angry: true },
  kraken: { skin: '#8fc2b0', coat: '#1f4e6e', angry: true },
  houqing: { skin: '#a8c4b8', coat: '#2e7d6e', angry: true },
  hanba: { skin: '#d9a58a', coat: '#b23a1e', angry: true },
  yinggou: { skin: '#a99bc4', coat: '#3b2559', angry: true },
  jiangchen: { skin: '#b9c2a0', coat: '#c9961a', angry: true },
};
// 古墓荒原的老怪物：清朝官帽 + 额头一张黄符（卡通画法，不吓人）
const qingHat = (dome, bead, feather = '') => `<g stroke="${OUT}" stroke-linejoin="round">${feather}<path d="M27 13 Q27 -8 48 -10 Q69 -8 69 13Z" fill="${dome}" stroke-width="2.6"/><path d="M36 -4 Q48 -12 60 -4 L62 6 Q48 0 34 6Z" fill="#d84a3a" stroke-width="1.6"/><path d="M40 -2 v7 M46 -5 v9 M52 -5 v9 M58 -2 v7" stroke="#a52a1e" stroke-width="1.2"/><ellipse cx="48" cy="13" rx="31" ry="5.5" fill="${dark(dome, 0.25)}" stroke-width="2.4"/><circle cx="48" cy="-12" r="4.6" fill="${bead}" stroke-width="1.8"/><circle cx="46.6" cy="-13.4" r="1.4" fill="#fff" stroke="none" opacity=".8"/></g>`;
const talisman = `<g transform="rotate(-8 48 26)"><rect x="42" y="12" width="13" height="28" rx="1.5" fill="#ffe066" stroke="${OUT}" stroke-width="1.8"/><path d="M48.5 16 q-4 3 0 6 q4 3 0 6 q-4 3 0 6 M44.5 18 h8" stroke="#d32f2f" stroke-width="1.8" fill="none" stroke-linecap="round"/></g>`;
const flames = (o, i) => `<g transform="translate(48 98) scale(1.35 1.3) translate(-48 -98)" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"><path d="M8 98 Q-4 62 14 40 Q14 58 24 62 Q20 36 38 16 Q38 40 48 42 Q52 16 70 4 Q66 36 76 40 Q86 26 94 38 Q104 66 90 98Z" fill="${o}"/><path d="M20 98 Q12 74 24 58 Q26 70 34 72 Q34 52 48 38 Q50 58 60 58 Q64 44 76 40 Q86 64 80 98Z" fill="${i}" stroke="none"/></g>`;
const TYPE_BACK = {
  hanba: flames('#ff7043', '#ffca28'),
  yinggou: `<path d="M26 52 Q-2 14 -14 46 Q-2 42 2 54 Q8 44 14 56 Q18 46 26 58Z M70 52 Q98 14 110 46 Q98 42 94 54 Q88 44 82 56 Q78 46 70 58Z" fill="#2a1840" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/><path d="M22 52 L-6 34 M22 54 L4 48 M74 52 L102 34 M74 54 L92 48" stroke="#6a4a8e" stroke-width="1.6"/>`,
  jiangchen: `<g opacity=".85">${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M48 44 L${(48 + Math.cos(a - 0.12) * 70).toFixed(1)} ${(44 + Math.sin(a - 0.12) * 70).toFixed(1)} L${(48 + Math.cos(a + 0.12) * 70).toFixed(1)} ${(44 + Math.sin(a + 0.12) * 70).toFixed(1)}Z" fill="#ffe082"/>`; }).join('')}</g>`,
};
const TYPE_PROP = {
  cone: `<path d="M34 16 L48 -14 L62 16Z" fill="#ff8c1a" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/><path d="M39 6 h18 M43 -3 h10" stroke="#fff" stroke-width="3"/><rect x="30" y="13" width="36" height="6" rx="2" fill="#e8730a" stroke="${OUT}" stroke-width="2.2"/>`,
  bucket: `<path d="M28 18 L32 -8 L64 -8 L68 18Z" fill="url(#ACC_METAL)" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M36 -2 v16 M48 -4 v18 M60 -2 v16" stroke="#5d6b77" stroke-width="1.6" opacity=".6"/><defs><linearGradient id="ACC_METAL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6edf3"/><stop offset=".5" stop-color="#9aa8b4"/><stop offset="1" stop-color="#5d6b77"/></linearGradient></defs>`,
  balloon: `<path d="M74 40 Q76 20 78 6" stroke="${OUT}" stroke-width="1.6" fill="none"/><ellipse cx="80" cy="-6" rx="14" ry="17" fill="#ff5c5c" stroke="${OUT}" stroke-width="2.4"/><ellipse cx="75" cy="-12" rx="4" ry="6" fill="#fff" opacity=".6"/>`,
  pole: `<path d="M8 96 L92 10" stroke="#8b5a2b" stroke-width="5" stroke-linecap="round"/><path d="M8 96 L92 10" stroke="${OUT}" stroke-width="1" opacity=".5"/>`,
  duck: `<ellipse cx="48" cy="80" rx="30" ry="10" fill="#ffd23f" stroke="${OUT}" stroke-width="2.6"/><ellipse cx="48" cy="80" rx="18" ry="5" fill="#5bc0eb"/><circle cx="76" cy="70" r="7" fill="#ffd23f" stroke="${OUT}" stroke-width="2.2"/><path d="M82 70 l7 2 l-7 2z" fill="#ff8c1a" stroke="${OUT}" stroke-width="1.4"/>`,
  diver: `<rect x="30" y="22" width="36" height="14" rx="7" fill="#7be0ff" opacity=".85" stroke="${OUT}" stroke-width="2.4"/><path d="M66 28 h8 v-24" stroke="#ff8c1a" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  bat: BOSS_PROP.bat,
  giant: `<path d="M8 40 L22 30 L18 80 L6 82Z" fill="#8b5a2b" stroke="${OUT}" stroke-width="2.4"/>`,
  batking: BOSS_PROP.bat,
  kraken: `<g fill="#3fa58f" stroke="${OUT}" stroke-width="2.4"><path d="M20 90 Q4 70 14 56 Q18 72 30 84Z"/><path d="M80 90 Q96 70 86 56 Q82 72 70 84Z"/></g>`,
  houqing: qingHat('#1f4f47', '#4fc3f7') + talisman,
  hanba: `<g stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"><path d="M27 16 Q24 -2 34 -8 Q35 4 41 2 Q40 -14 51 -20 Q52 -4 58 -2 Q62 -12 69 -8 Q74 4 69 16Z" fill="#ff5722"/><path d="M34 14 Q33 4 38 0 Q40 8 45 6 Q46 -6 52 -10 Q54 2 59 4 Q63 -2 65 2 Q66 10 63 14Z" fill="#ffca28" stroke="none"/></g>`,
  yinggou: qingHat('#2a1840', '#ab47bc') + talisman,
  jiangchen: qingHat('#8a5a00', '#ffd700', `<path d="M60 -6 Q84 -20 94 -4 Q82 -10 66 0Z" fill="#26a69a" stroke-width="2"/><circle cx="88" cy="-8" r="4" fill="#1565c0" stroke-width="1.4"/><circle cx="88" cy="-8" r="1.8" fill="#ffd700" stroke="none"/>`) + talisman,
};
// 体型巨大的 Boss（冒险古墓荒原、怪兽岛）
export const HUGE_BOSS = new Set(['houqing', 'hanba', 'yinggou', 'jiangchen', 'stonefist', 'clipper', 'curlhorn', 'bluemail']);

// 怪兽岛的四个大王，简化卡通版（脸朝左，往房子走）
const kEye = (x, y, r, c = '#fff6d6') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${OUT}" stroke-width="1.8"/><circle cx="${x - r * 0.3}" cy="${y + r * 0.1}" r="${r * 0.48}" fill="${OUT}"/><circle cx="${x - r * 0.45}" cy="${y - r * 0.15}" r="${r * 0.18}" fill="#fff"/>`;
const kClaw = (x, y, c) => `<path d="M${x} ${y} l-7 -3 M${x} ${y + 3} l-8 1 M${x} ${y + 6} l-6 4" stroke="${OUT}" stroke-width="3.4" stroke-linecap="round"/><path d="M${x} ${y} l-7 -3 M${x} ${y + 3} l-8 1 M${x} ${y + 6} l-6 4" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`;
const KAIJU = {
  // 石拳大王（12-13 改成原创）：大肚子、小脑袋、一圈圈的鳞甲
  stonefist: () => `<g stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round">
    <path d="M68 78 Q94 80 102 96 Q86 94 66 92Z" fill="#d4b35f"/>
    <path d="M34 80 L30 98 L48 98 L48 80Z M56 80 L56 98 L74 98 L68 80Z" fill="#c9a24e"/>
    <path d="M28 86 Q16 50 32 26 Q44 12 56 24 Q76 46 72 86Z" fill="#e2c46e"/>
    <path d="M30 46 Q50 40 70 48 M28 58 Q50 52 72 60 M28 70 Q50 64 72 72" fill="none" stroke="#8d6e3f" stroke-width="2.2"/>
    <path d="M40 40 Q50 37 58 41 M38 52 Q50 48 62 53 M36 64 Q50 60 64 65" fill="none" stroke="#f5dfa0" stroke-width="1.6"/>
    <path d="M34 44 Q20 44 14 52" fill="none" stroke="${OUT}" stroke-width="8" stroke-linecap="round"/><path d="M34 44 Q20 44 14 52" fill="none" stroke="#d4b35f" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="38" cy="18" rx="10" ry="9" fill="#e2c46e"/>
    <path d="M29 21 Q36 28 43 22 Z" fill="#7a1f1f" stroke-width="1.6"/><path d="M32 22 l1.5 2.4 l1.5 -2.2 M37 22.6 l1.5 2.4 l1.4 -2.4" fill="#fff" stroke-width=".8"/>
    <path d="M30 10 L39 13" fill="none" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M60 30 l7 -3 l-1 7 M66 44 l8 -2 l-3 7 M70 58 l7 0 l-4 6" fill="#c9a24e" stroke-width="1.8"/></g>
    ${kClaw(12, 50, '#f3ead2')}${kEye(34, 16, 3.6)}`,
  // 钳钳大王：两只大钳子
  clipper: () => `<g stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round">
    <path d="M40 96 L42 56 L58 56 L60 96 L52 96 L50 72 L48 96Z" fill="#3b4a7a"/>
    <path d="M36 70 Q34 48 50 44 Q66 48 64 70Z" fill="#4a5a8e"/>
    <path d="M38 46 Q32 14 50 0 Q68 14 62 46Z" fill="#5c6bc0"/>
    <path d="M50 2 V44" fill="none" stroke="#3949ab" stroke-width="2"/>
    <path d="M44 4 L36 -16 M56 4 L64 -16" fill="none" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="41" cy="26" rx="5" ry="9" fill="#ffd54f"/><ellipse cx="59" cy="26" rx="5" ry="9" fill="#ffd54f"/>
    <path d="M38 54 Q24 54 20 46" fill="none" stroke="${OUT}" stroke-width="8" stroke-linecap="round"/><path d="M38 54 Q24 54 20 46" fill="none" stroke="#7986cb" stroke-width="5" stroke-linecap="round"/>
    <path d="M22 48 Q4 46 2 30 Q8 38 16 36 Q8 30 12 20 Q22 28 24 42Z" fill="#9fa8da"/>
    <path d="M62 54 Q76 54 80 46" fill="none" stroke="${OUT}" stroke-width="8" stroke-linecap="round"/><path d="M62 54 Q76 54 80 46" fill="none" stroke="#7986cb" stroke-width="5" stroke-linecap="round"/>
    <path d="M78 48 Q96 46 98 30 Q92 38 84 36 Q92 30 88 20 Q78 28 76 42Z" fill="#9fa8da"/></g>`,
  // 弯角大王：棕色恐龙，头上一对弯弯的大犄角
  curlhorn: () => `<g stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round">
    <path d="M66 74 Q96 74 104 94 Q86 92 64 90Z" fill="#8d6e4f"/>
    <path d="M34 80 L30 98 L48 98 L48 80Z M56 80 L56 98 L72 98 L68 80Z" fill="#7b5e42"/>
    <path d="M26 86 Q20 54 34 36 Q50 26 64 38 Q78 58 72 86Z" fill="#8d6e4f"/>
    <path d="M36 50 Q40 44 50 44 Q58 56 56 86 L38 86 Q32 66 36 50Z" fill="#e0a060"/>
    <path d="M40 56 h14 M38 66 h18 M38 76 h18" fill="none" stroke="#b5773a" stroke-width="1.6"/>
    <path d="M36 50 Q22 50 16 58" fill="none" stroke="${OUT}" stroke-width="8" stroke-linecap="round"/><path d="M36 50 Q22 50 16 58" fill="none" stroke="#a1825f" stroke-width="5" stroke-linecap="round"/>
    <path d="M14 30 Q12 16 30 12 Q46 12 50 24 Q48 36 30 40 Q18 40 14 30Z" fill="#a1825f"/>
    <path d="M24 14 Q12 -2 22 -16 Q22 0 32 10Z" fill="#f3ead2"/>
    <path d="M40 14 Q44 -4 60 -10 Q50 2 48 16Z" fill="#f3ead2"/>
    <path d="M14 26 l-6 -3 l5 -3Z" fill="#f3ead2"/>
    <path d="M16 34 Q24 37 32 34" fill="none" stroke-width="1.8"/>
    <path d="M60 40 l6 -6 l2 8 M66 50 l7 -5 l1 8" fill="#6d5236"/></g>
    ${kClaw(14, 56, '#f3ead2')}${kEye(28, 23, 4.2)}`,
  // 蓝甲大王：黑色身子、胸口一串黄色的光、头上两根触角
  bluemail: () => `<defs><radialGradient id="ZTG"><stop offset="0" stop-color="#fff59d"/><stop offset="1" stop-color="#ffd600" stop-opacity="0"/></radialGradient></defs>
    <g stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round">
    <path d="M36 80 L32 98 L48 98 L48 80Z M54 80 L54 98 L70 98 L66 80Z" fill="#2b2b2b"/>
    <path d="M28 88 Q22 56 36 36 Q50 26 64 36 Q78 56 72 88Z" fill="#212121"/>
    <path d="M30 50 Q24 46 22 40 M70 50 Q76 46 78 40" fill="none" stroke="#9e9e9e" stroke-width="5" stroke-linecap="round"/>
    <path d="M40 40 L46 86 M60 40 L54 86" fill="none" stroke="#616161" stroke-width="1.6"/>
    <path d="M36 48 Q22 50 16 58" fill="none" stroke="${OUT}" stroke-width="9" stroke-linecap="round"/><path d="M36 48 Q22 50 16 58" fill="none" stroke="#e0e0e0" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M38 38 Q34 16 50 12 Q66 16 62 38Z" fill="#212121"/>
    <path d="M42 18 Q30 4 36 -16 M58 18 Q70 4 64 -16" fill="none" stroke-width="4" stroke-linecap="round"/>
    <path d="M42 26 Q50 22 58 26 L56 32 Q50 30 44 32Z" fill="#ffd600"/></g>
    ${[50, 62, 74].map((y) => `<ellipse cx="50" cy="${y}" rx="11" ry="7" fill="url(#ZTG)"/><ellipse cx="50" cy="${y}" rx="5" ry="3.4" fill="#ffeb3b" stroke="${OUT}" stroke-width="1.6"/>`).join('')}
    ${kClaw(14, 56, '#9e9e9e')}`,
};
KAIJU.clone = KAIJU.clipper;
const KAIJU_AURA = { stonefist: '#ff7043', clipper: '#7c4dff', curlhorn: '#ff8f00', bluemail: '#ffd600' };
function kaijuSvg(type, size) {
  const aura = KAIJU_AURA[type];
  const glow = aura ? `<defs><radialGradient id="KA${type}"><stop offset=".3" stop-color="${aura}" stop-opacity=".55"/><stop offset="1" stop-color="${aura}" stop-opacity="0"/></radialGradient></defs><ellipse cx="50" cy="46" rx="60" ry="62" fill="url(#KA${type})"/><ellipse cx="50" cy="98" rx="40" ry="6" fill="#000" opacity=".25"/>` : '<ellipse cx="50" cy="98" rx="20" ry="4" fill="#000" opacity=".2"/>';
  return `<svg viewBox="0 -24 100 124" width="${size}" height="${size}" class="zombie-svg${aura ? ' boss' : ''}" aria-hidden="true" overflow="visible">${glow}${KAIJU[type]()}</svg>`;
}
export function ztypeVector(type, size = 80) {
  if (KAIJU[type]) return kaijuSvg(type, size);
  const look = TYPE_LOOK[type] || TYPE_LOOK.normal;
  const huge = HUGE_BOSS.has(type);
  const big = huge || type === 'giant' || type === 'batking' || type === 'kraken';
  const back = TYPE_BACK[type] || (type === 'bat' || type === 'batking' ? TYPE_PROP[type] : '');
  const front = TYPE_BACK[type] || !back ? (TYPE_PROP[type] || '') : '';
  return `<svg viewBox="0 -24 100 124" width="${size}" height="${size}" class="zombie-svg${big ? ' boss' : ''}" aria-hidden="true" overflow="visible">${back}${zombieBody(look, { crown: big && !huge, aura: huge, cape: big })}${front}</svg>`;
}

// ---------- 怪物新图：有图输出 <img>（类名还是 zombie-svg），没图用上面的矢量图 ----------
// 普通、路障、铁桶、气球、撑杆、蝙蝠直接用对战素材；其余在 /sprites/zombies/。重画了已有的图要把 public/sw.js 的 SPRITES 加一
const BATTLE_Z = new Set(['normal', 'cone', 'bucket', 'balloon', 'pole', 'bat']);
const Z_IMG_TYPES = new Set(['duck', 'diver', 'clone']);
const Z_IMG_BOSSES = new Set(['giant', 'batking', 'kraken', 'houqing', 'hanba', 'yinggou', 'jiangchen', 'stonefist', 'clipper', 'curlhorn', 'bluemail']);
const WEEK_BOSS_IMG = new Set(['nightcap', 'snail', 'pillow', 'phone', 'tv', 'chips', 'king', 'bat', 'mech']);
const HABIT_IMG = new Set(['criticized', 'hw_missed', 'lie', 'sneak_game', 'violence', 'talk_back']);
// 困难、噩梦的新怪和新 Boss（12-24）：一只两张，a 平时、b 出招
export const ztypeImgUrl = (t, b = false) => { const u = ztypeUrlA(t); return ownArt(b && u ? poseB(u) || u : u); };
// 2027-01-01 冒险的怪一只六格（scripts/ship-hall.py mobs 切）：平时、走 A、走 B、出招、挨打、倒下。图到了把名字写进来；平时、出招另存 _a / _b 给图鉴、关卡页用
export const MOB6 = new Set('angler_king armadillo beetle centipede core_mech crab croc diver_old drill eel flyfish jackbox jade_dragon jar lantern lava_zombie lifeguard lobster mantis meteor mole mower mudsnail mummy nightmare_horse pillow_ghost pumpkin rain rocketbug sand_pharaoh scarab scarecrow_king scorpion shark_captain stone_guard terracotta thorn_knight thorn_queen twin_dragon wolf_king'.split(' '));
export const mob6Url = (t) => (MOB6.has(t) ? `/sprites/hall1/${ADV_BOSS2[t] ? 'boss' : 'mon'}_${t}_6.webp` : null);
const ztypeUrlA = (t) => (MOB6.has(t) ? `/sprites/hall1/${ADV_BOSS2[t] ? 'boss' : 'mon'}_${t}_a.webp` : ZTYPES[t]?.mode ? `/sprites/zombies/mon_${t}_a.webp` : ADV_BOSS2[t] ? `/sprites/zombies/boss_${t}_a.webp` : BATTLE_Z.has(t) ? `/sprites/battle/zombie_${t}.webp` : Z_IMG_TYPES.has(t) ? `/sprites/zombies/zombie_${t}.webp` : Z_IMG_BOSSES.has(t) ? `/sprites/zombies/boss_${t}.webp` : null);
const bossLook = (tier, look) => look || { small: 'nightcap', mid: 'phone', big: 'king' }[tier] || 'nightcap';
const bossImgUrl = (tier, look) => { const k = bossLook(tier, look); return WEEK_BOSS_IMG.has(k) ? ownArt(`/sprites/zombies/boss_${k}.webp`) : null; };
const habitImgUrl = (key) => (key === 'talk' ? '/sprites/ui/wh_envelope.webp' : HABIT_IMG.has(key) ? ownArt(`/sprites/zombies/habit_${key}.webp`) : null);
const zImgTag = (url, size, boss) => `<img class="zombie-svg zombie-img${boss ? ' boss' : ''}" src="${url}" width="${size}" height="${size}" alt="" draggable="false">`;

export function ztypeSvg(type, size = 80) {
  const url = ztypeImgUrl(type);
  return url ? zImgTag(url, size, Z_IMG_BOSSES.has(type) || !!ADV_BOSS2[type]) : ztypeVector(type, size);
}
export function bossSvg(tier, size = 120, look) {
  const url = bossImgUrl(tier, look);
  return url ? zImgTag(url, size, true) : bossVector(tier, size, look);
}
export function zombieSvg(key, size = 72) {
  const url = habitImgUrl(key);
  return url ? zImgTag(url, size, false) : zombieVector(key, size);
}
// 画布上用的怪物图（冒险、运动）：有新图用新图，加载失败退回矢量图
function loadImage(url, vectorSvg) {
  const img = watchImg(new Image());
  const vector = () => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(vectorSvg().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
  if (url) img.onerror = () => { img.onerror = null; img.src = vector(); };
  img.src = url || vector();
  return img;
}
export const ztypeImage = (type, size = 200, b = false) => loadImage(ztypeImgUrl(type, b), () => ztypeVector(type, size));
export const zombieImage = (key, size = 200, b = false) => loadImage(b ? poseB(habitImgUrl(key)) : habitImgUrl(key), () => zombieVector(key, size));

// ---------- 院子场景（首页花园的背景）：天空、篱笆、房子，白天 / 傍晚 / 夜晚会变 ----------

export { timeOfDay } from './tod.js';

const SKY = {
  morning: ['#8fd3ff', '#ffe0c2'], day: ['#6ec3ff', '#d6f0ff'],
  dusk: ['#4b3f8f', '#ff8a65', '#ffd180'], night: ['#0a1238', '#28366f'],
};
// 简单的伪随机：同样的种子每次画出来都一样（星星、草叶不会每次乱跳）
const rnd = (seed) => { let x = seed * 9301 + 49297; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; }; };

export function yardSkySvg(tod) {
  const id = uid();
  const night = tod === 'night';
  const stops = SKY[tod];
  const r = rnd(7);
  const stars = night ? Array.from({ length: 28 }, (_, i) => { const x = r() * 1000; const y = r() * 85; const s = 0.8 + r() * 1.6; return `<circle class="star" style="animation-delay:${(i % 7) * 0.4}s" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(1)}" fill="#fff"/>`; }).join('') : '';
  const sun = {
    morning: `<circle cx="150" cy="96" r="44" fill="#fff3c4" opacity=".55"/><circle cx="150" cy="96" r="28" fill="#ffd54f"/>`,
    day: `<g class="sky-sun"><circle cx="870" cy="48" r="60" fill="#fff8c4" opacity=".45"/>${Array.from({ length: 12 }, (_, i) => `<path d="M870 48 L${870 + Math.cos(i * Math.PI / 6 - 0.12) * 62} ${48 + Math.sin(i * Math.PI / 6 - 0.12) * 62} L${870 + Math.cos(i * Math.PI / 6 + 0.12) * 62} ${48 + Math.sin(i * Math.PI / 6 + 0.12) * 62} Z" fill="#ffe082" opacity=".7"/>`).join('')}<circle cx="870" cy="48" r="30" fill="#ffd23f" stroke="#f0a500" stroke-width="3"/></g>`,
    dusk: `<circle cx="520" cy="118" r="70" fill="#ffcc80" opacity=".45"/><circle cx="520" cy="118" r="42" fill="#ff7043"/>`,
    night: `<circle cx="860" cy="46" r="46" fill="#fffde7" opacity=".12"/><circle cx="860" cy="46" r="26" fill="#fff9c4"/><circle cx="872" cy="38" r="22" fill="${stops[0]}"/>`,
  }[tod];
  const hill = { morning: '#a5d97a', day: '#9ad46b', dusk: '#8a7a5a', night: '#1c3a2e' }[tod];
  const hill2 = { morning: '#8cc864', day: '#7fc45b', dusk: '#6d6046', night: '#16302a' }[tod];
  const tree = { morning: '#5aa83a', day: '#4f9d34', dusk: '#4a4a32', night: '#0f2620' }[tod];
  const hedge = night ? '#2f5a35' : tod === 'dusk' ? '#5f7a3a' : '#4caf50';
  const fence = night ? '#9aa3c4' : tod === 'dusk' ? '#ffe0c0' : '#ffffff';
  const fenceS = night ? '#5a6488' : '#8d6e63';
  const trees = [70, 230, 340, 610, 720, 940].map((x, i) => `<rect x="${x - 3}" y="${78 - (i % 2) * 6}" width="6" height="22" fill="${tree}" opacity=".9"/><circle cx="${x}" cy="${70 - (i % 2) * 6}" r="${16 + (i % 3) * 3}" fill="${tree}"/>`).join('');
  const pickets = Array.from({ length: 37 }, (_, i) => { const x = i * 28; return `<path d="M${x + 4} 150 V112 L${x + 13} 100 L${x + 22} 112 V150 Z" fill="${fence}" stroke="${fenceS}" stroke-width="2"/>`; }).join('');
  const bushes = Array.from({ length: 22 }, (_, i) => `<circle cx="${i * 48 + 10}" cy="${108 + (i % 3) * 3}" r="${20 + (i % 4) * 3}" fill="${hedge}"/>`).join('');
  return `<svg viewBox="0 0 1000 150" preserveAspectRatio="xMidYMax slice" class="yard-sky-svg" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>
    <rect width="1000" height="150" fill="url(#${id})"/>${stars}${sun}
    <path d="M0 92 Q120 60 260 84 T520 80 T780 74 T1000 86 V150 H0Z" fill="${hill}"/>
    <path d="M0 104 Q160 84 330 98 T680 94 T1000 100 V150 H0Z" fill="${hill2}"/>
    ${trees}${bushes}
    <rect x="0" y="118" width="1000" height="5" fill="${fence}" stroke="${fenceS}" stroke-width="1.5"/>
    <rect x="0" y="136" width="1000" height="5" fill="${fence}" stroke="${fenceS}" stroke-width="1.5"/>
    ${pickets}
  </svg>`;
}

// 房子：画成侧面的一面墙（门、窗、台阶），夜里窗户和门灯会亮
export function yardHouseSvg(tod) {
  const night = tod === 'night';
  const dusk = tod === 'dusk';
  const wall = night ? '#8a7c6e' : '#f3e1c0';
  const siding = night ? '#776a5d' : '#e2c99e';
  const glass = night ? '#ffd54f' : dusk ? '#ffcc80' : '#9fd8ff';
  return `<svg viewBox="0 0 100 400" preserveAspectRatio="xMaxYMid slice" class="yard-house-svg" aria-hidden="true">
    <rect width="100" height="400" fill="${wall}"/>
    ${Array.from({ length: 24 }, (_, i) => `<path d="M0 ${40 + i * 16} H100" stroke="${siding}" stroke-width="2"/>`).join('')}
    <path d="M0 0 H100 V30 L0 44 Z" fill="${night ? '#5d2c22' : '#a0412d'}"/>
    ${Array.from({ length: 6 }, (_, i) => `<path d="M${i * 18 - 4} ${38 - i * 2.3} q9 8 18 0" stroke="${night ? '#43201a' : '#7a2e1f'}" stroke-width="2" fill="none"/>`).join('')}
    ${night ? '<ellipse cx="50" cy="110" rx="70" ry="60" fill="#ffd54f" opacity=".18"/>' : ''}
    <rect x="18" y="70" width="64" height="78" rx="4" fill="#fff8ec" stroke="${OUT}" stroke-width="3"/>
    <rect x="25" y="77" width="50" height="64" fill="${glass}"/>
    <path d="M50 77 V141 M25 109 H75" stroke="#fff8ec" stroke-width="4"/>
    ${night ? '' : '<path d="M30 82 l14 14 M55 82 l14 14" stroke="#fff" stroke-width="3" opacity=".6"/>'}
    <path d="M25 77 Q32 100 27 141 L25 141 Z M75 77 Q68 100 73 141 L75 141 Z" fill="#e57373" opacity=".9"/>
    <rect x="14" y="146" width="72" height="8" rx="2" fill="#fff8ec" stroke="${OUT}" stroke-width="2"/>
    <rect x="12" y="200" width="76" height="140" rx="6" fill="#fff8ec" stroke="${OUT}" stroke-width="3"/>
    <rect x="20" y="208" width="60" height="132" rx="4" fill="${night ? '#5d3a22' : '#8d5a33'}" stroke="${OUT}" stroke-width="2.5"/>
    <rect x="28" y="218" width="44" height="44" rx="3" fill="none" stroke="${night ? '#4a2d1a' : '#6d4325'}" stroke-width="3"/>
    <rect x="28" y="272" width="44" height="56" rx="3" fill="none" stroke="${night ? '#4a2d1a' : '#6d4325'}" stroke-width="3"/>
    <circle cx="70" cy="278" r="4.5" fill="#ffd23f" stroke="${OUT}" stroke-width="1.5"/>
    ${night ? '<circle cx="92" cy="226" r="26" fill="#ffd54f" opacity=".3"/>' : ''}
    <rect x="86" y="214" width="12" height="18" rx="3" fill="${night ? '#ffe082' : '#fff8ec'}" stroke="${OUT}" stroke-width="2"/>
    <rect x="0" y="340" width="100" height="16" fill="#a1887f" stroke="${OUT}" stroke-width="2"/>
    <rect x="0" y="356" width="100" height="16" fill="#8d6e63" stroke="${OUT}" stroke-width="2"/>
    <rect x="0" y="372" width="100" height="28" fill="#795548" stroke="${OUT}" stroke-width="2"/>
    <path d="M10 348 H90 M10 364 H90" stroke="#6d4c41" stroke-width="1.5" opacity=".6"/>
    <rect x="92" y="0" width="8" height="400" fill="#000" opacity=".12"/>
    ${night ? '<rect width="100" height="400" fill="#0a1238" opacity=".25"/>' : ''}
  </svg>`;
}

export function cloudSvg(w = 140) {
  return `<svg viewBox="0 0 140 60" width="${w}" aria-hidden="true"><path d="M20 50 Q4 50 6 38 Q8 26 24 28 Q26 10 48 12 Q62 0 80 12 Q100 6 106 24 Q128 22 132 38 Q134 52 116 52 Z" fill="#fff" opacity=".92"/><path d="M24 44 Q50 48 116 46" stroke="#dbeefa" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
}

export function butterflySvg(c = '#ff8ac0') {
  return `<svg viewBox="0 0 40 30" width="28" aria-hidden="true"><g class="wings"><path d="M20 15 Q8 0 3 8 Q0 18 20 16Z M20 15 Q32 0 37 8 Q40 18 20 16Z" fill="${c}" stroke="${OUT}" stroke-width="1.4"/><path d="M20 16 Q10 26 6 22 Q6 18 20 16Z M20 16 Q30 26 34 22 Q34 18 20 16Z" fill="${light(c, 0.3)}" stroke="${OUT}" stroke-width="1.4"/></g><path d="M20 9 V22" stroke="${OUT}" stroke-width="2.4" stroke-linecap="round"/><path d="M20 9 q-3 -5 -5 -6 M20 9 q3 -5 5 -6" stroke="${OUT}" stroke-width="1.2" fill="none"/></svg>`;
}

// ---------- 统一风格的手绘图标（导航、顶栏、标题用，代替表情符号：各家手机显示的表情不一样） ----------
const ICO = {
  star: `<path d="M24 5 L29.5 17 L42.5 18.5 L32.8 27.3 L35.6 40 L24 33.5 L12.4 40 L15.2 27.3 L5.5 18.5 L18.5 17 Z" fill="#ffd23f"/><path d="M18 18 l3 -2" stroke="#fff" stroke-width="2.4" opacity=".8"/>`,
  // ---------- 商店奖励 ----------
};
// 2026-12-09：有现成图的图标直接用图（统一画风，小程序里也不用把 SVG 写成文件）；没有图的才用上面代码画的
const UI_IMG = {
  puzzle: 'icons/res_shard', trophy: 'ui/ui_trophy', sword: 'ui/st_atk', heart: 'battle/ui_heart', timer: 'ui/goal_timer',
  target: 'icons/pop_plan', coins: 'icons/ui_coin_game', sync: 'icons/ui_refresh', switch: 'ui/ui_swap', gamepad: 'ui/nav_game',
  mail: 'ui/wh_envelope', home: 'ui/nav_home', shop: 'ui/nav_shop', flask: 'icons/task_experiment', lock: 'ui/ui_lock_s',
  gift: 'study/ic_rules', book: 'ui/nav_study', spark: 'lab/lab_spark', zombie: 'hall1/bug_mark', medal: 'ui/week_rosette',
  pencil: 'icons/task_writing', moon: 'icons/task_sleep', notebook: 'icons/task_diary', ticket: 'icons/ui_money_ticket',
  shield: 'icons/ui_block', up: 'cards/arrow_up', palette: 'icons/cat_hobby', sport: 'icons/cat_sport', scroll: 'ui/ob_step_scroll', bag: 'icons/task_bag',
  // 2026-12-09 补图
  gear: 'icons/ui_gear', sound: 'icons/ui_speaker', mute: 'icons/ui_mute', map: 'icons/ui_map', compass: 'icons/ui_compass',
  cards: 'icons/ui_cardbook', calendar: 'icons/ui_calendar', cap: 'icons/ui_gradcap',
  back: 'icons/ui_back', // 12-12 左上角返回 / 退出
  // 12-13 美术盘点：这些以前是代码画的，找到了现成的图
  tasks: 'ui/nav_tasks', trash: 'icons/task_trash', friends: 'icons/cat_family', chart: 'battle/stat_btn', plants: 'icons/badge_first_plant',
  shirt: 'skins/hanger', music: 'icons/reward_music', badges: 'ui/week_rosette', cold: 'cards/el_ice',
  // 12-26 换奖励的图标早就有画好的图（reward_*），以前代码画的那几个删掉
  candy: 'icons/reward_snack', icecream: 'icons/reward_icecream', boba: 'icons/reward_drink', noodle: 'icons/reward_pick_dinner', burger: 'icons/reward_burger',
  cupcake: 'icons/reward_bake', sticker: 'icons/reward_sticker', brick: 'icons/reward_lego', heli: 'icons/reward_big_toy', film: 'icons/reward_movie', lion: 'icons/reward_zoo',
  coaster: 'icons/reward_park', tent: 'icons/reward_camping', sofa: 'icons/reward_skip_chore', pillow: 'icons/reward_pajama', cloud: 'icons/ui_refresh', inbox: 'ui/wh_envelope',
  tag: 'ui/ui_tag', // 12-13 界面美化 24 张：导航 5 个（home / tasks / book / gamepad / shop）、小锁、奖杯、换人、称号牌都换成新出的同一套画风
};
export const uiImgUrl = (name) => (UI_IMG[name] ? `/sprites/${UI_IMG[name]}.webp` : null);
// 12-13：手绘药丸底（ui/btn_cream|green|yellow 三段：左头、中间拉长、右头），垫在按钮 / 分段条下面（样式 .p3）。
// 小程序里样式表的 url() 背景图加载不到，所以用 <img> 叠在底下；按钮要 position: relative
// slice3：任意三段图（<名字>_l / _m / _r），比如阳光的凹槽 ui/slot、答题木牌 ui/qz_opt
// 类名 p3l / p3m / p3r 要原样写出来：小程序样式转换只认代码里直接出现的类名（拼出来的会被当成没用的样式去掉）
export const slice3 = (src, cls = '') => `<span class="p3 ${cls}" aria-hidden="true"><img class="p3l" src="/sprites/${src}_l.webp" alt="" data-fill draggable="false"><img class="p3m" src="/sprites/${src}_m.webp" alt="" data-fill draggable="false"><img class="p3r" src="/sprites/${src}_r.webp" alt="" data-fill draggable="false"></span>`;
export const pill3 = (color, cls = '') => slice3(`ui/btn_${color}`, cls);
// 页内大分段条（.big-seg）：木头凹槽（ui/seg_groove2，scripts/ship-woodbars.py 切的）+ 选中那格绿色药丸
export const SEG_TRACK = slice3('ui/seg_groove2', 'sg-track');
// 顶栏、二级页顶栏的木板：一整条通到屏幕两边，没有断头和叶子（scripts/ship-topbar.py 出）
export const TOP_BG = '<img class="tp-bg" src="/sprites/ui/topwood.webp" alt="" data-fill draggable="false">';
export const segOn = (on) => (on ? pill3('green', 'sg-on') : '');
export function uiIcon(name, size = 28) {
  if (name === 'star') return starImg(size);
  if (UI_IMG[name]) return `<img class="ui-ic" src="/sprites/${UI_IMG[name]}.webp" width="${size}" height="${size}" alt="" draggable="false">`;
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" class="ui-ic" aria-hidden="true" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${ICO[name] || ''}</svg>`;
}

export function sunSvg(size = 28) {
  // 2026-12-09：阳光统一用 icons/res_sun 图（以前是代码画的 12 道光芒，和别处的阳光图不一样）
  return `<img class="game-icon sun-ic" src="/sprites/icons/res_sun.webp" width="${size}" height="${size}" alt="" draggable="false">`;
}
// 种子（融合材料）小图标
export function seedSvg(plantKey, size = 28) {
  // 第 23 轮：种子重画成图（icons/seed_*，ICON_SETS 的 seed 组），有图就用图，没接图前还是程序画的水滴
  const img = iconImgUrl(`seed_${plantKey}`);
  if (img) return `<img class="game-icon seed-ic" src="${img}" width="${size}" height="${size}" alt="" draggable="false">`;
  const s = PLANT_ART[plantKey] || PLANT_ART.pea;
  const g = uid();
  const c = s.petal && s.body === 'flower' ? s.petal : s.c;
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><defs>${radial(g, c)}</defs>
    <path d="M50 8 Q84 40 76 70 Q68 94 50 94 Q32 94 24 70 Q16 40 50 8Z" fill="url(#${g})" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>
    <ellipse cx="40" cy="42" rx="8" ry="14" fill="#fff" opacity=".5" transform="rotate(-20 40 42)"/></svg>`;
}
