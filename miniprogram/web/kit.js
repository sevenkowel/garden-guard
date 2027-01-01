// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 公共界面小组件（2026-12-01）：每日对战、冒险、棋局、地下城共用
// - cardTile：一张卡（品质边框、品质角标、等级、星级）
// - resultPanel：一局打完的结算面板（星级、MVP、奖励一项项弹出、上场卡的碎片进度、再来一局）

import * as S from './store.js';
import { PLANTS, SHARD_COST, MAX_PLANT_LEVEL, SKINS } from './data.js';
import { plantSvg, uiIcon, starImg, starRow, isMade } from './art.js';
import { ELEMENTS, elementsOf } from './traits.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const RQ = { 普通: 'N', 稀有: 'R', 史诗: 'SR', 传说: 'SSR', 限定: 'UR' };
export const rqOf = (k) => RQ[PLANTS[k]?.rarity] || 'N';

// 穿上主题皮肤，整张卡跟着变（12-26 用户要的）：图、卡面里的风景、名字都换成皮肤的；没穿、露着觉醒样子的还是原来那张
const TH = new Map(SKINS.filter((s) => s.theme).map((s) => [s.key, s.theme]));
export function lookOf(k, plain = false) {
  const skin = plain ? null : S.skinOf(k); const th = S.wardrobe.has(skin) ? skin : TH.get(skin) || '';
  return { skin, th, name: th || isMade(skin) ? S.findSkin(skin)?.name || PLANTS[k].name : PLANTS[k].name };
}

// 一张卡。opts：
//   plain：不管穿着什么，都画原来的样子和名字（实验室要对着配方认植物）
//   tag：'button'（默认）/ 'div'；attrs：额外属性（data-xxx）；cls：额外 class
//   size：图多大；sub：名字下面的一行小字；corner：右上角的小字（带队力、费用）
//   lv / star：不传就读这个孩子的；noLv：不显示等级；noEl：不显示右下的元素图标；badge：卡顶上的小圆牌（✓、差 N、×）
//   mark：卡面底边正中的小对号（地下城同一张对号图 mark_sel）（选中，12-15：以前是卡中间的大绿圈，挡住植物）；keepSt：没有星也留出星星那一行（一排卡下面的字对齐）
export function cardTile(k, d, opts = {}) {
  const p = PLANTS[k];
  if (!p) return '';
  const { tag = 'button', attrs = '', cls = '', size = 52, sub = '', corner = '', noLv = false, noEl = false, badge = null, mark = false, keepSt = false, plain = false } = opts;
  const lk = lookOf(k, plain);
  const lv = opts.lv ?? (d?.plantLevels?.[k] || 1);
  const st = opts.star ?? (d?.stars?.[k] || 0);
  const rq = rqOf(k); const small = /ck-mini/.test(cls);
  return `<${tag} class="ck rq-${rq} ${corner ? 'has-corner' : ''} ${cls}" ${attrs}>
    ${cardFace(rq, plantSvg(k, size, false, lk.skin), small ? cardName(lk.name) : lk.name, `${corner ? `<em class="ck-corner">${corner}</em>` : ''}${noEl ? '' : elIcons(k)}${d?.awakened?.has(k) ? '<img class="ck-awk" src="/sprites/cards/aw_badge.webp" alt="已觉醒" draggable="false">' : ''}${mark ? '<i class="ck-mark"><img data-fill="" src="/sprites/dungeon/mark_sel_v2.webp" alt="已选" draggable="false"></i>' : ''}`, noLv ? null : lv, small, lk.th)}
    ${st ? `<span class="ck-st">${starRow(st, st, 11)}</span>` : keepSt ? '<span class="ck-st ck-st-none"></span>' : ''}
    ${sub ? `<small class="ck-sub">${sub}</small>` : ''}
    ${badge != null ? `<i class="ck-badge">${badge}</i>` : ''}
  </${tag}>`;
}

// 卡面（2026-12-03 round12 卡框图）：卡框 + 窗口里的图 + 左上宝石 + 名字牌；extra 是叠在卡面上的角标、等级牌。
// 外面要包一层 class="ck rq-X"（定位变量在 .ck 上），植物卡、商店皮肤卡、试衣间共用
// 小卡（第 18 轮）：对战选能力、结算 MVP、棋局商店用的品质卡面，和「选出战卡」同一套卡框；cls 用来定宽
export const qCard = (k, size = 60, cls = '', extra = '') => { const lk = lookOf(k); return `<span class="ck rq-${rqOf(k)} qk ${cls}">${cardFace(rqOf(k), plantSvg(k, size, false, lk.skin), cardName(lk.name), extra, null, /chs-ck/.test(cls), lk.th)}</span>`; };

// 小卡片上的名字（12-23）：五个字的塞不下，以前把字缩到 7 像素，孩子看不清；现在小卡上用四个字的短名，点开还是全名
const SHORT = { 金好习惯花: '金习惯花', 火龙果卫士: '火龙卫士', 极品平安果: '极品平安', 全家福石榴: '全家石榴', 教练西兰花: '西兰教练', 打鸣鸡冠花: '打鸣鸡冠', 宇宙连珠豆: '宇宙连珠', 孢子几维鸟: '几维鸟',
  高个胡萝卜: '高个萝卜', 菠萝蜜坦克: '菠萝坦克', 羊肚菌巫师: '羊肚巫师', 蹦蹦哈密瓜: '蹦蹦蜜瓜', 酸酸糖葫芦: '酸酸葫芦', 白雪毒苹果: '白雪苹果', 雷毒百香果: '雷毒百香' };
export const cardName = (n) => SHORT[n] || n;

// lv：给了就把品质宝石换成写着等级的盾牌；small：小卡，用名牌高一些的卡框（scripts/mini-frames.py）
export function cardFace(rq, art, name, extra = '', lv = null, small = false, th = '') {
  return `<span class="${small ? 'ck-card ck-s' : 'ck-card'}">${cardFrame(rq, small, th)}
      <span class="ck-art">${art}</span>
      ${lv == null ? rqGem(rq) : lvShield(rq, lv)}${extra}
      <b class="ck-name${name.length >= 6 ? ' nl6' : name.length === 5 ? ' nl5' : ''}">${esc(name)}</b>
    </span>`;
}

// 卡框、空卡位、稀有度宝石（字母程序写）。卡框图本身撑出卡的高度（按宽度等比），别的都叠在上面
const FRAME = { N: 'card_n', R: 'cq_r', SR: 'cq_sr', SSR: 'cq_ssr', UR: 'cq_ur' };
// 六个老主题有整张卡面。植物专属的传皮肤代号：按主人的品质选窗口镂空的框（fo_*，scripts/skin-frames-open.py 出），这件的场景垫在后面，看着和老主题一样满窗
// 场景是正方形，必须写 data-fill="cover"：不写的话小程序按原图比例定高度，盖不满窗口，框的下半截是透的
// 机甲、海盗、特战这三个主题的卡面和舞台 2027-01-01 重画过，新图叫 th2_* / stage_th2_*（scripts/ship-skin0101.py）
const TH2 = new Set(['mech', 'sea', 'swat']); export const thSrc = (th) => `th${TH2.has(th) ? 2 : ''}_${th}`;
export const frameSrc = (rq, th = '') => (th && !S.wardrobe.has(th) ? `${thSrc(th)}_${rq.toLowerCase()}` : th ? `fo_${rq.toLowerCase()}` : FRAME[rq] || 'card_n');
export const cardFrame = (rq, small, th = '', cls = 'ck-frame') => (S.wardrobe.has(th) ? `<img class="skin-scene ${rq === 'SSR' ? 'scene-tall' : ''}" data-fill="cover" src="/sprites/cards/stage_sample_${th}.webp" alt="" draggable="false">` : '')
  + `<img class="${cls}" src="/sprites/cards/${frameSrc(rq, th)}${small ? '_s' : ''}.webp" width="360" height="480" alt="" draggable="false">`;
export const emptyCard = (attrs = '', cls = '') => `<button class="ck ck-empty ${cls}" ${attrs} aria-label="选一张卡"><span class="ck-card"><img class="ck-frame" src="/sprites/cards/card_empty.webp" width="360" height="480" alt="" draggable="false"></span></button>`;
// 左上角唯一的角标（12-25 用户选的）：盾牌颜色是品质，数字是等级；卡册、详情、选卡的小卡共用。传说用竖盾 ssr2，和另外四种一套
const SHIELD = { N: 'n', R: 'r', SR: 'sr', SSR: 'ssr2', UR: 'ur' };
export const lvShield = (rq, lv) => `<span class="lvs g-${rq}"><img data-fill="" src="/sprites/cards/card_rq_${SHIELD[rq] || 'n'}.webp" alt="" draggable="false"><b>${lv}</b></span>`;
const elIcons = (k) => { const es = elementsOf(k).filter((e) => e !== 'none'); return es.length ? `<span class="ck-els"><span class="ck-els-in">${es.map((e) => elIcon(e, 16)).join('')}</span></span>` : ''; };

// 元素小图标（火冰毒电光土）、带队力叶子、作用图标（round12 出图）
const EL_IMG = new Set(['fire', 'ice', 'poison', 'thunder', 'light', 'earth']);
export const elIcon = (e, size = 18, cls = '') => (EL_IMG.has(e)
  ? `<img class="el-ic ${cls}" data-fill="contain" src="/sprites/cards/el_${e}_v2.webp" style="width:${size}px;height:${size}px" alt="${ELEMENTS[e].name}" draggable="false">`
  : `<i class="el-ic el-dot ${cls}" style="--elc:${ELEMENTS[e]?.color};width:${size}px;height:${size}px;font-size:${Math.round(size * 0.62)}px">${ELEMENTS[e]?.name || ''}</i>`);
export const leafIcon = (size = 16, cls = '') => `<img class="leaf-ic ${cls}" data-fill="contain" src="/sprites/cards/lead_leaf.webp" style="width:${size}px;height:${size}px" alt="" draggable="false">`;
const ROLE_IMG = { heal: 'heal_v2', shield: 'shield_v2', shot: 'shot_v2', bounce: 'shot_v2', splash: 'bomb_v2', area: 'area', stun: 'stun_v2' };
export const roleImg = (kind, size = 18, cls = '') => (ROLE_IMG[kind] ? `<img class="role-ic ${cls}" data-fill="contain" src="/sprites/cards/role_${ROLE_IMG[kind]}.webp" style="width:${size}px;height:${size}px" alt="" draggable="false">` : uiIcon('star', size));
// 传说用写得下 SSR 的宽盾牌（12-25）
export const rqGem = (rq, cls = '') => `<span class="ck-gem g-${rq} ${cls}"><img data-fill="" src="/sprites/cards/${rq === 'SSR' ? 'card_rq_ssr' : 'rq_gem'}.webp" alt="" draggable="false"><b>${rq}</b></span>`;

// 结算面板（放进各玩法自己的弹层里）。r：
//   won、title、sub（标题下一行）、stars（0～3，null 不显示）、mvp { key, text }
//   rewards：[{ html }]（一项项弹出来）、cards：[{ key, gain }]（这局拿到的碎片，显示离下一级的进度）
//   extra：奖励下面多一块（比如「这关做了 48 个开合跳」）、tip：一句建议、best：最好成绩那行
//   btns：[{ label, a, cls }]，第一个是主按钮
export function resultPanel(r, d = S.derive()) {
  let n = 0;
  const pop = () => `style="--d:${(n++ * 0.12 + 0.25).toFixed(2)}s"`;
  const stars = r.stars == null ? '' : `<div class="rs-stars">${[0, 1, 2].map((i) => `<i class="${i < r.stars ? 'on' : ''}" style="--d:${(0.15 + i * 0.22).toFixed(2)}s">${starImg(40, i >= r.stars)}</i>`).join('')}</div>`;
  const mvp = r.mvp && PLANTS[r.mvp.key] ? `<div class="rs-mvp rs-pop" ${pop()}>
      ${qCard(r.mvp.key, 64, 'rs-mvp-ck')}
      <span class="rs-mvp-t"><em>本局 MVP</em><b>${esc(PLANTS[r.mvp.key].name)}</b><small>${esc(r.mvp.text || '')}</small></span>
    </div>` : '';
  const rewards = (r.rewards || []).filter(Boolean).map((x) => `<span class="rs-rw rs-pop" ${pop()}>${x.html}</span>`).join('');
  const cards = (r.cards || []).filter((c) => PLANTS[c.key]).map((c) => {
    const lv = d.plantLevels[c.key] || 1; const have = d.shards[c.key] || 0; const need = SHARD_COST[lv] || 0;
    const bar = lv >= MAX_PLANT_LEVEL ? '<small>满级</small>'
      : need ? `<span class="rs-bar"><i style="width:${Math.min(100, Math.round((have / need) * 100))}%"></i></span><small>${have >= need ? '碎片够升级了' : `${have}/${need}`}</small>`
        : '<small>升下一级不用碎片</small>';
    return `<div class="rs-card rs-pop" ${pop()}><span class="rs-card-ic rq-${rqOf(c.key)}">${plantSvg(c.key, 34, false, S.skinOf(c.key))}${rqGem(rqOf(c.key), 'rs-gem')}</span><span class="rs-card-t"><b>${esc(PLANTS[c.key].name)}</b>${c.gain ? `<em>碎片 +${c.gain}</em>` : ''}</span><span class="rs-prog">${bar}</span></div>`;
  }).join('');
  // 三个按钮时主按钮单独占一行，另外两个并排
  const many = (r.btns || []).length >= 3;
  const btns = (r.btns || []).map((b, i) => `<button class="btn ${i ? 'ghost' : ''} ${!i && many ? 'rs-wide' : ''} ${b.cls || ''}" data-a="${b.a}">${b.label}</button>`).join('');
  return `<div class="panel rs ${r.won ? 'won' : 'lost'}">
    ${r.top ? `<div class="rs-top">${r.top}</div>` : ''}
    ${r.img ? `<img class="rs-img" src="${r.img}" width="88" height="88" alt="">` : ''}
    <div class="rs-title">${r.title}</div>
    ${stars}
    ${r.sub ? `<div class="rs-sub">${r.sub}</div>` : ''}
    ${mvp}
    ${rewards ? `<div class="rs-rws">${rewards}</div>` : ''}
    ${r.extra ? `<div class="rs-extra ${r.extraCls || ''} rs-pop" ${pop()}>${r.extra}</div>` : ''}
    ${cards ? `<div class="rs-cards"><em class="rs-cards-hd">卡牌碎片</em>${cards}</div>` : ''}
    ${r.tip ? `<div class="rs-tip">${uiIcon('spark', 18)}<span>${r.tip}</span></div>` : ''}
    ${r.best ? `<div class="rs-best">${r.best}</div>` : ''}
    <div class="rs-btns">${btns}</div>
  </div>`;
}

// ---------- 出图的界面套件（2026-12-03 round9）：木框弹框、图片按钮 ----------
// 木框：九宫格切好的 8 张图（/sprites/ui/panel_*.webp），四个角带花不变形，边拉伸；中间是浅色纸（CSS）
// 用法：弹框加 class「art-panel」，内容最前面放 woodFrame()；样式见 styles.css 的「出图界面套件」
export const woodFrame = () => `<div class="fr9" aria-hidden="true"><i class="fr9-c"></i>${['tl', 't', 'tr', 'l', 'r', 'bl', 'b', 'br'].map((k) => `<img class="fr9-${k}" data-fill="" src="/sprites/ui/panel_${k}.webp" alt="" draggable="false">`).join('')}</div>`;
// 图片按钮：green 开始 / 确定，yellow 开战 / 领取，cream 返回 / 取消。attrs 原样写进 <button>
// 按钮图切成左、中、右三段（btn_<色>_l / _m / _r）：两头圆角原样，中间拉长，按钮多宽都不变形
// 缎带标题（ui/ribbon.webp，字由程序写）：页面里分段的小标题
export const ribbonTitle = (text, cls = '') => `<div class="rb-title ${cls}"><img data-fill="" src="/sprites/ui/ribbon.webp" alt="" draggable="false"><b>${text}</b></div>`;
export const artBtn = (color, inner, attrs = '') => `<button class="art-btn ${color}" ${attrs}>${['l', 'm', 'r'].map((k) => `<img class="ab-${k}" data-fill="" src="/sprites/ui/btn_${color}_${k}.webp" alt="" draggable="false">`).join('')}<span>${inner}</span></button>`;

// 只改变了的地方：见 patch.js
export { patchHtml, patchOne } from './patch.js';
