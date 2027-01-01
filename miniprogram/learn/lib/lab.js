// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 实验室（2026-12-01 重做；2026-12-11 改版，方案见 docs/design/2026-12-11-实验室改版方案和出图提示词.md）
// 2026-12-11 挪进分包 learn/（小程序主包快满了）：app.js 第一次打开实验室时才 import
// 2026-12-26 重做成「坩埚房」（方案 docs/design/2026-12-26-实验室重做方案.md）：整屏一间屋子，不能滑。大锅在正中，前面是底座，
//   墙边四样东西是配方 / 秘境 / 双生 / 闪光（各开一页），下面是植物盘，点一张卡就跳上底座，再点一下拿回来
//   放好先看冷 / 暖 / 很烫（「正好是配方」和「差一株」都是很烫，开锅才知道）；开锅的过程和结果弹框在 lab-brew.js
//   配方书里没有的配方 → 弹「发现新配方」，点了才花种子；隐藏植物 → 花种子直接长出来；都不是 → 花掉种子，一半变成万能碎片
// 第三期（2026-12-11）：有了第一批隐藏植物后多一座底座（第二批秘境要三株）；已经有的植物再融合几次能变闪光
import * as S from '../../web/store.js';
import { PLANTS, FUSIONS, HIDDEN_PLANTS, SEED_TYPES, CATEGORIES, LAB, AWAKEN, GIFT_DAILY } from '../../web/data.js';
import { plantSvg, plantImgUrl, seedSvg, sunSvg, uiIcon, rarityTag, PLANT_ART, pill3 } from '../../web/art.js';
import { cardTile, elIcon, cardName } from '../../web/kit.js';
import { elementsOf, ELEMENTS, specialOf } from '../../web/traits.js';
import { modal, toast, esc, go, openCard, taskSecOf } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { brew, showResult, showWin, potBg } from './lab-brew.js';

const famOf = (k) => PLANT_ART[k]?.body || 'pea';
// 实验室的图（2026-12-01 出图；12-11 第二期换了融合台、魔法书卡框、封印、谜之蛋、星空、礼物盒）：/sprites/lab/
const LI = (n) => `/sprites/lab/${n}.webp`;
const img = (n, cls = '', w = '') => `<img class="${cls}" src="${LI(n)}" ${w ? `width="${w}"` : ''} alt="" draggable="false">`;
const sparkIc = (s) => img('lab_spark', 'lab-spark', s);
const FAM_NAME = { pea: '豆子', nut: '坚果', flower: '花', mushroom: '蘑菇', star: '星星', spring: '弹簧', rocket: '火箭', corn: '玉米', dragon: '火龙果', cherry: '樱桃' };
const FAMS = ['pea', 'nut', 'flower', 'mushroom', 'star'];
// 种子叫「豌豆种子」，不叫「弹弓小豆」（2026-12-11 孩子以为送的是植物）
const SEED_NAME = { pea: '豌豆种子', nut: '坚果种子', sunflower: '葵花种子', broom: '蘑菇种子', star: '星星种子' };
const seedName = (k) => SEED_NAME[k] || `${PLANTS[k]?.name || ''}种子`;
const elText = (k) => { const e = elementsOf(k).filter((x) => x !== 'none')[0]; return e ? `，带${ELEMENTS[e].name}` : ''; };
// 种子从哪类任务来（CATEGORIES 的 seed）
const seedSources = (k) => Object.values(CATEGORIES).filter((c) => c.seed === k).map((c) => c.name);

let benchA = null; let benchB = null; let benchC = null;
const benchList = () => [benchA, benchB, benchC].filter(Boolean);
const setBench = (a = null, b = null, c = null) => { benchA = a; benchB = b; benchC = c; };
let trayFam = 'all'; // 植物盘翻到哪个家族
let popSeal = null; let popEgg = null; // 刚揭开原料：封印 / 谜之蛋裂开时弹一下
let bookTab = 'all'; let labSec = ''; // 空的 = 坩埚那一页；book / hidden / duo / shiny 各是单独一页
export const setLabSec = (k) => { labSec = k; }; export const labTitle = () => ({ book: '配方书', hidden: '秘境', duo: '双生', shiny: '闪光' })[labSec] || '';
// 从配方、秘境里「放进坩埚」：回到坩埚那一页（借返回键走，历史记录才对得上）
const toBench = () => { if (labSec) setTimeout(() => document.querySelector('[data-plback]')?.click(), 80); };
 let bookFam = 'all'; let bookLimit = 12;
const HID = Object.fromEntries(HIDDEN_PLANTS.map((h) => [h.key, h]));
// 一个配方（配方书的或隐藏植物的）要哪两株
const needOf = (r) => (HID[r] ? HID[r].need : FUSIONS.find((f) => f.result === r)?.need || []);
const HIDN = HIDDEN_PLANTS.filter((h) => !h.duo); const DUO = HIDDEN_PLANTS.filter((h) => h.duo); // 12-19 双生植物另开书签
const HID1 = HIDDEN_PLANTS.filter((h) => h.need.length === 2); const HID2 = HIDDEN_PLANTS.filter((h) => h.need.length === 3);

// ---------- 小工具 ----------
const owned = (d, k) => d.unlockedPlants.has(k);
const stateOf = (f, d) => {
  if (owned(d, f.result)) return 'owned';
  if (!d.lab.known.has(f.result)) return 'secret';
  if (f.need.some((k) => !owned(d, k))) return 'locked';
  if (Object.entries(f.cost).some(([k, n]) => (d.seeds[k] || 0) < n)) return 'poor';
  return 'can';
};
// 一个组合离「没发现的配方」有多近：有一株对了 → 暖；另一株和该放的是同一家族 → 烫
function heatOf(a, b, d) {
  let best = null;
  const list = [...FUSIONS.filter((f) => !d.lab.known.has(f.result)), ...HID1.filter((h) => !owned(d, h.key)).map((h) => ({ result: h.key, need: h.need }))];
  for (const f of list) {
    const [x, y] = f.need;
    let pair = null;
    if (x === a) pair = [y, b]; else if (y === a) pair = [x, b]; else if (x === b) pair = [y, a]; else if (y === b) pair = [x, a];
    if (!pair) continue;
    const score = famOf(pair[0]) === famOf(pair[1]) ? 2 : 1;
    if (!best || score > best.score) best = { f, want: pair[0], score };
  }
  return best;
}
// 三株的秘境配方：放的几株里有几株对上了一个还没探索出来的（2 株就算烫）
function heat3(ks, d) {
  let m = 0;
  for (const h of HID2) if (!owned(d, h.key)) m = Math.max(m, new Set(ks.filter((k) => h.need.includes(k))).size);
  return m;
}
// 第三座底座：有了第一批隐藏植物才出来（第二批秘境配方里都有一株第一批的）
const threeOn = (d) => !!benchC || HID1.some((h) => owned(d, h.key));
const trayKey = (ks) => [...ks].sort().join('|'); // 和 store.js 记「试过的组合」同一种写法
// 都放好、还没点「开始融合」：先给温度。k：own 已经有它了 / book 配方书里有 / hot / warm / cold / tried 试过没成
// 「正好是配方」和「差一株」都只说很烫（2026-12-26 用户定）：先告诉孩子会不会成，开锅就没意思了
function heatNow(ks, d) {
  const [a, b, c] = ks; const f = c ? null : S.recipeOf(a, b); const h = c ? S.hidden3Of(a, b, c) : S.hiddenOf(a, b);
  if (h && owned(d, h.key)) return { k: 'own', key: h.key };
  if (f && d.lab.known.has(f.result)) return { k: owned(d, f.result) ? 'own' : 'book', key: f.result };
  if (f || h) return { k: 'hot' };
  if (d.lab.tried.has(trayKey(ks))) return { k: 'tried' };
  const n = heat3(ks, d);
  if (c) return { k: n >= 2 ? 'hot' : n ? 'warm' : 'cold' };
  if (n >= 2 && threeOn(d)) return { k: 'hot' };
  return { k: ['cold', 'warm', 'hot'][heatOf(a, b, d)?.score || 0] };
}
const POT = { own: 'warm', book: 'hot', hot: 'hot', warm: 'warm', cold: 'cold', tried: 'cold' }; const FIRE = { own: 's', book: 'l', hot: 'l', warm: 'm' }; // 哪种温度用哪张锅、多大的火
const HEAT = { own: ['book', '已经有它了'], book: ['book', '配方书里有它'], hot: ['fire', '很烫！'], warm: ['star', '有点暖'], cold: ['cold', '冷冰冰，多半不成'], tried: ['notebook', '这一组试过，没成'] };
const lackOf = (cost, d) => Object.entries(cost).filter(([k, n]) => (d.seeds[k] || 0) < n);
// 今天是这周第几天（周一 0）、离下周一还有几天
const dayIdx = () => (new Date().getDay() + 6) % 7;

// ---------- 页面 ----------
export function labHtml(d) {
  if (!d.lab.mystery) { try { if (S.pickMystery()) d = S.derive(); } catch (e) { /* 没有可挑的 */ } }
  if (labSec) return `<div class="lab2 one">${labSec === 'duo' ? duoHtml(d) : labSec === 'hidden' ? hiddenHtml(d) : labSec === 'shiny' ? shinyHtml(d) : bookHtml(d)}</div>`;
  const ks = benchList(); const full = ks.length >= 2; const three = threeOn(d);
  const ht = full ? heatNow(ks, d) : null;
  const cost = !full || ht.k === 'own' ? {} : ht.k === 'book' ? FUSIONS.find((f) => f.result === ht.key).cost : S.labTryCost(...ks);
  const lack = lackOf(cost, d);
  // 底座：空着时符文光圈一明一暗；放上植物，底座点亮，再点一下拿下来
  const slot = (k, i) => `<button class="lbr-slot s${i} ${k ? 'on' : 'empty'} ${three ? '' : 'two'}" data-bench="${i}" aria-label="${k ? `拿下${esc(PLANTS[k].name)}` : '空底座'}">${img('lab_rune_ring_v2', 'lbr-rune')}${img(k ? 'lab_pedestal_on_v2' : 'lab_pedestal_v2', 'lbr-ped')}
    <span class="lbr-pl">${k ? plantSvg(k, 80) : img('lab_ing_plus_v2', 'lbr-plus')}</span><b>${k ? esc(cardName(PLANTS[k].name)) : i === 2 ? '第三株' : '放一株'}</b></button>`;
  const canN = FUSIONS.filter((f) => d.lab.known.has(f.result) && stateOf(f, d) === 'can').length;
  const DOOR = { book: 'book', hidden: 'secret', shiny: 'shiny', duo: 'duo' };
  const doors = [['book', '配方'], ['hidden', '秘境'], ['duo', '双生'], ['shiny', '闪光']]
    .map(([k, l]) => `<button class="lbr-door d-${k}" data-labsec="${k}"><img src="/sprites/room/door_${DOOR[k]}.webp" alt="" draggable="false"><b>${l}</b>${k === 'book' && canN ? `<i class="num-dot green" aria-label="${canN} 个能融合">${canN}</i>` : ''}</button>`).join('');
  const seeds = Object.entries(cost).map(([k, n]) => `<span class="lbr-c ${(d.seeds[k] || 0) < n ? 'lack' : ''}">${seedSvg(k, 24)}${n}</span>`).join('');
  const goBtn = !full ? `<button class="btn ghost big lbr-go" data-labgo="1">${ks.length ? '再放一株' : '先放两株植物'}</button>`
    : ht.k === 'own' ? '<button class="btn big lbr-go" data-labgo="1">看看它</button>'
      : `<button class="btn big lbr-go ${lack.length ? 'ghost' : 'sun'}" data-labgo="1">${lack.length ? '种子不够' : '开始融合'} ${seeds}</button>`;
  return `<div class="rm lbr">
    <div class="lbr-stage"><img class="rm-bg" data-fill="cover" src="${potBg()}" alt="" draggable="false">
      ${doors}
      ${ht ? `<div class="lbr-heat h-${ht.k}">${HEAT[ht.k][0] === 'fire' ? elIcon('fire', 24) : uiIcon(HEAT[ht.k][0], 24)}<b>${HEAT[ht.k][1]}</b></div>` : ''}
      <div class="lbr-pot ${full ? `on h-${ht.k}` : ''}">${full ? `<img class="lbr-glow" src="/sprites/cards/aw_burst_${{ hot: 'fire', cold: 'ice', tried: 'ice' }[ht.k] || 'light'}_v2.webp" alt="" draggable="false">` : ''}${img(`room_pot_${full ? POT[ht.k] : 'idle'}`, 'lbr-potimg')}${full && FIRE[ht.k] ? img(`room_fire_${FIRE[ht.k]}`, 'lbr-fire') : ''}</div>
      ${slot(benchA, 0)}${slot(benchB, 1)}${three ? slot(benchC, 2) : ''}
      <div class="lbr-foot"><button class="lbr-jar" data-seedroom="1">${img('lab_jar_pea_v2', 'lbr-jarimg')}<b>种子</b></button>${goBtn}
        <button class="lbr-res" data-wildinfo="1"><span>${sparkIc(20)}${d.lab.insp}</span><span>${uiIcon('puzzle', 18)}${d.lab.wild}</span></button></div>
    </div>
    ${trayHtml(d, ks, three)}
  </div>`;
}

// ---------- 植物盘：自己有的植物全在这儿，按家族翻；和台上那几株试过、已经有的标出来 ----------
const inFam = (k, f) => f === 'all' || (f === 'other' ? !FAMS.includes(famOf(k)) : famOf(k) === f);
function trayHtml(d, ks, three) {
  const all = Object.keys(PLANTS).filter((k) => owned(d, k));
  const tabs = [['all', '全部'], ...FAMS.map((f) => [f, FAM_NAME[f]]), ['other', '其他']].filter(([f]) => all.some((k) => inFam(k, f)));
  if (!tabs.some(([f]) => f === trayFam)) trayFam = 'all';
  // 台上已经有几株时，再放这一株会怎样：放得下就是加一株，满了就是换掉最后一株
  const max = three ? 3 : 2; const base = ks.length < max ? ks : ks.slice(0, max - 1);
  const mark = (k) => {
    if (ks.includes(k)) return ['sel', '台上'];
    if (!base.length) return ['', null];
    const g = [...base, k]; const t = d.lab.tried.has(trayKey(g));
    const f = g.length === 2 ? S.recipeOf(...g) : null; const h = g.length === 3 ? S.hidden3Of(...g) : S.hiddenOf(...g);
    const r = f && d.lab.known.has(f.result) ? f.result : h && owned(d, h.key) ? h.key : null;
    if (r) return owned(d, r) ? ['dim', '有了'] : ['can', '能融合'];
    return t ? ['dim', '试过了'] : ['', null];
  };
  return `<div class="lbr-tray"><div class="lbr-tabs">${tabs.map(([f, l]) => `<button class="lbr-tab ${trayFam === f ? 'on' : ''}" data-tfam="${f}">${l}</button>`).join('')}</div>
    <div class="lbr-cards">${all.filter((k) => inFam(k, trayFam)).map((k) => { const [c, b] = mark(k); return cardTile(k, d, { cls: `ck-mini lbr-pc ${c}`, size: 44, plain: true, noEl: true, noLv: true, star: 0, attrs: `data-tpk="${k}"`, badge: b }); }).join('')}</div></div>`;
}
// 点植物盘里的一张：在台上就拿下来，不在就放上去（满了换掉最后一株）
function putPlant(k, d) {
  const ks = benchList(); const i = [benchA, benchB, benchC].indexOf(k);
  if (i >= 0) { const s = [benchA, benchB, benchC]; s[i] = null; setBench(...s); return; }
  if (!benchA) benchA = k; else if (!benchB) benchB = k; else if (threeOn(d)) benchC = k; else benchB = k;
  if (ks.length === 1) sfx.plant?.();
}

// ---------- 本周神秘配方（2026-12-11）：周一一条线索，周三、周五各多一条 ----------
function mysteryClues(f) {
  const di = dayIdx();
  const [a, b] = f.need;
  const eb = elementsOf(b).filter((x) => x !== 'none')[0];
  const out = [`结果是一株${PLANTS[f.result].rarity}植物`, `一株原料是「${FAM_NAME[famOf(a)] || '其他'}」家族`];
  if (di >= 2) out.push(eb ? `另一株原料带${ELEMENTS[eb].name}` : `另一株原料是「${FAM_NAME[famOf(b)] || '其他'}」家族`);
  if (di >= 4) out.push(`其中一株是「${esc(PLANTS[a].name)}」`);
  return out;
}
function mysteryHtml(d) {
  const m = d.lab.mystery;
  if (!m) return '';
  const left = 7 - dayIdx();
  if (m.done) return `<div class="lab-mys done">${sparkIc(30)}<div><b>本周神秘配方找到了！</b><small>是「${esc(PLANTS[m.r].name)}」的配方 · 下周一换新的</small></div><span class="lab-mys-tag">✓</span></div>`;
  const f = FUSIONS.find((x) => x.result === m.r);
  const c = mysteryClues(f);
  return `<button class="lab-mys" data-mys="1">${img('lab_mystery', 'lab-mys-img')}<div><b>本周神秘配方</b><small>${c.slice(1).join(' · ')}</small></div>
    <span class="lab-mys-r"><em>灵感 +${LAB.mystery.insp}</em><em>碎片 +${LAB.mystery.wild}</em><small>还剩 ${left} 天</small></span></button>`;
}
function openMystery() {
  const d = S.derive();
  const m = d.lab.mystery;
  if (!m) return;
  const f = FUSIONS.find((x) => x.result === m.r);
  const di = dayIdx();
  const more = di < 2 ? '周三再多一条线索' : di < 4 ? '周五再多一条线索' : '线索全给你了';
  const md = modal(`<div class="lab-mysm">${img('lab_mystery', 'lab-mys-img big')}<h3>本周神秘配方</h3>
    <p class="muted">这周在坩埚里试出它，额外得 <b>灵感 +${LAB.mystery.insp}</b>、<b>万能碎片 +${LAB.mystery.wild}</b></p>
    <ol class="lab-mys-list">${mysteryClues(f).map((x) => `<li>${x}</li>`).join('')}</ol>
    <small class="muted">${more} · 还剩 ${7 - di} 天，过期不扣东西，下周换一个</small>
    <button class="btn block sun" data-a="ok">去坩埚试试</button></div>`, { close: true, className: 'lab-mysmodal' });
  md.el.querySelector('[data-a="ok"]').onclick = () => { md.close(); toBench(); };
}

// ---------- 魔法书 · 配方：按结果的家族分页，两列小卡；点开看详情 ----------
// 卡框：普通木框、稀有蓝宝石框、史诗紫水晶框、传说（限定）金框；封印：揭开过原料就裂开
const CARD_OF = { 普通: 'n', 稀有: 'r', 史诗: 'e', 传说: 'l', 限定: 'l' };
const sealImg = (hinted, cls = 'rcp-seal') => img(hinted ? 'lab_seal_break' : 'lab_seal', cls);
// ---------- 详情弹框的图（2026-12-12，lab_v4）：展台按稀有度、名字缎带、原料圈、种子罐、火漆章 ----------
// 配方、秘境植物、闪光三个弹框共用
// 双生、闪光有自己的展台（12-25）：星空底 + 半火半冰 / 彩虹水晶的台子
const stageHero = (rar, inner, cls = '') => `<div class="lab-stage ${cls}"><img class="lab-stagebg" data-fill="cover" src="${LI(/^(duo|shiny)$/.test(cls) ? 'lab_secret_bg' : `lab_stage_${CARD_OF[rar] || 'n'}_v2`)}" alt="" draggable="false">${/^(duo|shiny)$/.test(cls) ? img(`lab_stage_${cls}_v2`, 'lab-stageplat') : ''}<span class="lab-stagerar">${rarityTag(rar)}</span><div class="lab-stagein">${inner}</div></div>`;
// 点开的大卡：框和列表里是同一张细框（12-26 用户嫌原来的大框太复杂、太亮），热闹只留身后的星空和几颗光点
const PLATE = { cq_sec_e: 'lh-p1', cq_sec_l: 'lh-p1', cq_lock: 'lh-p1', cq_shiny: 'lh-p2' }; // 名字牌高低和别的框不一样的（样式里的 --ny）
const luxCard = ({ f, art, back = '', over = '', name }) => `<div class="lab-lux"><img class="lab-stagebg" data-fill="cover" src="${LI('lab_secret_bg')}" alt="" draggable="false"><span class="lh-card lux ${PLATE[f] || ''} ${back ? 'two' : ''}">${back}<img class="lh-f" data-fill="" src="/sprites/cards/${f}.webp" alt="" draggable="false"><span class="lh-art">${art}</span>${over}<b>${esc(name)}</b></span></div>`;
const luxShiny = (key, name) => luxCard({ f: 'cq_shiny', art: plantSvg(key, 120), over: img('fx_shiny_sparkles', 'lh-spark'), name });
const nameRow = (name) => `<div class="lab-nrow"><div class="lab-ribbon"><img class="lab-ribimg" data-fill="" src="${LI('lab_name_ribbon')}" alt="" draggable="false"><b>${esc(name)}</b></div></div>`;
// 秘境线索词：每个词写在一条小缎带上，中间金色加号
export const clueRow = (clues) => `<div class="lab-clues">${clues.map((c) => `<span class="lab-clue"><img class="lab-clueimg" data-fill="" src="${LI('lab_name_ribbon')}" alt="" draggable="false"><b>${esc(c)}</b></span>`).join(img('lab_ing_plus_v2', 'lab-clueplus'))}</div>`;
// 原料圈：k 为空 = 还不知道（问号圈）
export const ingRing = (d, k, size = 64, note = '') => (k
  ? `<div class="lab-ing ${owned(d, k) ? '' : 'miss'}"><span class="lab-ingc" style="width:${size}px;height:${size}px">${img('lab_ing_ring', 'lab-ingring')}<span class="lab-ingp">${plantSvg(k, Math.round(size * 0.62), !owned(d, k))}</span></span><b>${esc(PLANTS[k].name)}</b><small>${owned(d, k) ? note || '已拥有' : '还没有'}</small></div>`
  : `<div class="lab-ing q"><span class="lab-ingc" style="width:${size}px;height:${size}px">${img('lab_ing_ring_q', 'lab-ingring')}</span><b>？？？</b><small>还不知道</small></div>`);
export const ingRow = (parts) => `<div class="lab-ings ${parts.length === 3 ? 'n3' : ''}">${parts.join(img('lab_ing_plus_v2', 'lab-ingplus'))}</div>`;
// 要花的种子：种子罐 + 有几颗 / 要几颗（够了绿、不够橙）
const jarCost = (cost, d) => `<div class="lab-jcost">${Object.entries(cost).map(([k, n]) => { const have = d.seeds[k] || 0; return `<div class="lab-jc ${have >= n ? 'ok' : 'lack'}">${img(`lab_jar_${k}_v2`, 'lab-jcimg')}<b>${Math.min(have, n)}<small>/${n}</small></b></div>`; }).join('')}</div>`;
const stamp = (kind, text) => `<div class="lab-stamp ${kind}">${img(`lab_stamp_${kind}`, 'lab-stampimg')}<b>${text}</b></div>`;
const famKey = (k) => (FAMS.includes(famOf(k)) ? famOf(k) : 'other');
function bookHtml(d) {
  const all = FUSIONS.map((f) => ({ f, st: stateOf(f, d) }));
  const inFam = all.filter((x) => bookFam === 'all' || famKey(x.f.result) === bookFam);
  const order = { can: 0, poor: 1, locked: 2, secret: 3, owned: 4 };
  const pass = (st) => bookTab === 'all' || (bookTab === 'can' ? st === 'can' || st === 'poor' : bookTab === 'secret' ? st === 'secret' : bookTab === 'owned' ? st === 'owned' : true);
  const shown = inFam.filter((x) => pass(x.st)).sort((a, b) => order[a.st] - order[b.st]);
  const cnt = (st) => inFam.filter((x) => (st === 'can' ? x.st === 'can' || x.st === 'poor' : x.st === st)).length;
  const famN = (k) => { const l = all.filter((x) => k === 'all' || famKey(x.f.result) === k); return `${l.filter((x) => d.lab.known.has(x.f.result) || x.st === 'owned').length}/${l.length}`; };
  const famL = [['all', '全部'], ...FAMS.map((k) => [k, FAM_NAME[k]]), ['other', '其他']].filter(([k]) => k === 'all' || all.some((x) => famKey(x.f.result) === k));
  const famCols = famL.length <= 7 ? famL.length : Math.ceil(famL.length / 2); // 12-19：7 个以内一行排满，多了分两行（不用右滑）
  const fams = `<div class="lab-fams" style="grid-template-columns: repeat(${famCols}, minmax(0, 1fr))">${famL
    .map(([k, l]) => `<button data-bookfam="${k}" class="${bookFam === k ? 'on' : ''}"><b>${l}</b><small>${famN(k)}</small></button>`).join('')}</div>`;
  const ing = (f, i) => {
    const k = f.need[i];
    if (!(d.lab.known.has(f.result) || (d.lab.hints[f.result] || []).includes(i))) return `<span class="rcp-in q">${img('lab_ing_ring_q', 'rcp-ring')}</span>`;
    return `<span class="rcp-in ${owned(d, k) ? '' : 'miss'}">${img('lab_ing_ring', 'rcp-ring')}<span class="rcp-inp">${plantSvg(k, 28, !owned(d, k))}</span></span>`;
  };
  const FOOT = { owned: '已拥有', can: '能融合！', poor: '还差种子', locked: '缺原料植物' };
  const card = ({ f, st }) => {
    const rar = PLANTS[f.result].rarity;
    const hinted = (d.lab.hints[f.result] || []).length;
    const sealed = st === 'secret';
    return `<button class="rcp st-${st} rq-${rar}" data-rcp="${f.result}"><img class="rcp-frame" data-fill="" src="${LI(`lab_card_${CARD_OF[rar] || 'n'}`)}" alt="" draggable="false">
      <span class="rcp-art">${sealed ? sealImg(hinted) : plantSvg(f.result, 60, st !== 'owned')}</span>
      <b>${sealed ? '？？？' : esc(PLANTS[f.result].name)}</b><em class="rcp-rar rar-${rar}">${rar}</em>
      <span class="rcp-ing">${ing(f, 0)}${img('lab_ing_plus_v2', 'rcp-plus')}${ing(f, 1)}</span>
      <span class="rcp-foot">${sealed ? (hinted ? `揭开 ${hinted}/2` : '没发现') : FOOT[st]}</span>
    </button>`;
  };
  return `${mysteryHtml(d)}${fams}
    <div class="seg filter-seg lab-filter pills">${[['can', '能做的', cnt('can')], ['secret', '没发现', cnt('secret')], ['owned', '已拥有', cnt('owned')], ['all', '全部', inFam.length]].map(([k, l, n]) => `<button data-booktab="${k}" class="${bookTab === k ? 'on' : ''}">${pill3(bookTab === k ? 'green' : 'cream')}${l}<small class="lf-n">${n}</small></button>`).join('')}</div>
    ${bookTab === 'secret' ? '<div class="muted lab-tip">在坩埚里自己试，或点开用灵感揭开原料</div>' : ''}
    ${shown.length ? `<div class="rcp-grid">${shown.slice(0, bookLimit).map(card).join('')}</div>` : `<div class="lab-empty v2"><img src="/sprites/lab/room_pot_idle.webp" alt="" draggable="false"><span>${bookTab === 'owned' ? '这一页还没融合出植物' : '这一页空着'}<small>去坩埚放两株植物试试</small></span></div>`}
    ${shown.length > bookLimit ? `<div class="more-btn more-auto" data-more="book">往下滑，还有 ${shown.length - bookLimit} 个</div>` : ''}`;
}
// 配方详情：原料（没揭开的花灵感揭开）、要的种子、融合 / 放上坩埚
function openRecipe(result, rerender) {
  const f = FUSIONS.find((x) => x.result === result);
  if (!f) return;
  const m = modal('', { close: true, wide: true, className: 'bm-modal lab-rcpm' });
  const draw = () => {
    const d = S.derive();
    const st = stateOf(f, d);
    const rar = PLANTS[result].rarity;
    const hints = d.lab.hints[result] || [];
    const show = (i) => d.lab.known.has(result) || hints.includes(i);
    const both = show(0) && show(1);
    const canBench = both && f.need.every((k) => owned(d, k));
    const hero = st === 'secret' ? sealImg(hints.length, `rcp-seal big ${popSeal === result ? 'pop' : ''}`) : st === 'owned' ? shinyArt(result, 120, d.lab.shiny.has(result)) : plantSvg(result, 120, true);
    m.el.innerHTML = `${stageHero(rar, hero, `st-${st}`)}
      ${nameRow(st === 'secret' ? '？？？' : PLANTS[result].name)}
      ${st === 'owned' ? `<p class="lab-hdesc">${esc(PLANTS[result].desc || '')}</p>` : ''}
      ${ingRow(f.need.map((k, i) => ingRing(d, show(i) ? k : null)))}
      ${st === 'secret' ? '' : jarCost(f.cost, d)}
      <div class="lab-rbtns">
        ${st === 'can' ? `<button class="btn big block sun" data-fuse="${result}">${uiIcon('flask', 20)} 开始融合！</button>` : ''}
        ${st === 'poor' ? '<div class="lab-hdone poor">种子还不够，多做任务攒一攒</div>' : ''}
        ${st === 'locked' ? `<div class="lab-hdone poor">${uiIcon('lock', 16)} 先拿到原料植物</div>` : ''}
        ${st === 'owned' ? `${d.lab.shiny.has(result) ? '' : stamp('owned', '已经融合出来了')}${shinyBtn(d, result)}` : ''}
        ${st === 'secret' && !both ? `<button class="btn lab-hintbtn" data-rhint="1" ${d.lab.insp >= LAB.hintCost ? '' : 'disabled'}>${sparkIc(18)} 揭开${hints.length ? '另一个' : '一个'}原料<small>花 ${LAB.hintCost} · 有 ${d.lab.insp}</small></button>` : ''}
        ${st === 'secret' && both ? `<button class="btn big block sun" data-rbench="1" ${canBench ? '' : 'disabled'}>${canBench ? `${uiIcon('flask', 20)} 放上坩埚试试` : '先拿到这两株原料'}</button>` : ''}
      </div>`;
  };
  draw();
  m.el.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    if (t.dataset.rhint) {
      const got = S.derive().lab.hints[result] || []; const i = got.includes(0) ? 1 : 0;
      try { S.labHint(result, i); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      popSeal = result; sfx.levelup?.(); draw(); popSeal = null; rerender(); return;
    }
    if (t.dataset.shinygo) { m.close(); openShiny(result, rerender); return; }
    if (t.dataset.rbench) { setBench(...f.need); sfx.tap(); m.close(); rerender(); toBench(); return; }
    if (t.dataset.fuse) {
      m.close(); fuseNow(result, rerender);
    }
  });
}

// ---------- 魔法书 · 秘境：隐藏植物（有图的显示剪影，没图的显示问号；下面是两个关键词）----------
const AURA = { fire: 'fire', ice: 'ice', earth: 'earth', poison: 'poison', thunder: 'thunder' };
// 秘境、双生、闪光的卡（12-25 codex 画的卡框）：f 卡框图、art 窗口里的东西、back 窗口最底下、over 盖在最上面；说明写在卡的下面
const labCard = ({ attr, cls = '', f, back = '', art, over = '', name, sub }) => `<button class="lab-hc v3 ${cls}" ${attr}><span class="lh-card ${PLATE[f] || ''}">${back}<img class="lh-f" data-fill="" src="/sprites/cards/${f}.webp" alt="" draggable="false"><span class="lh-art">${art}</span>${over}<b>${name}</b></span><small>${sub}</small></button>`;
// 横幅：左边写进度，右边是画
const labBan = (k, t, n, all) => `<div class="lab-ban"><img class="lab-banimg" data-fill="cover" src="${LI(`banner_${k}`)}" alt="" draggable="false"><b>${t}</b><i><em style="width:${all ? Math.round((n / all) * 100) : 0}%"></em></i></div>`;
const hidArt = (h, d, size) => {
  if (owned(d, h.key)) return plantSvg(h.key, size);
  const url = plantImgUrl(h.key);
  return url ? `<img class="lab-sil" src="${url}" width="${size}" alt="" draggable="false">` : '';
};
function hiddenHtml(d) {
  const got = HIDN.filter((h) => owned(d, h.key)).length;
  const all = got === HIDN.length;
  const n2 = HID2.filter((h) => owned(d, h.key)).length;
  const card = (h) => {
    const on = owned(d, h.key);
    return labCard({ attr: `data-hid="${h.key}"`, cls: on ? 'on' : 'off', f: on ? `cq_sec_${h.rarity === '传说' ? 'l' : 'e'}` : 'cq_lock', art: on ? hidArt(h, d, 64) : '',
      over: on ? '' : (d.lab.hints[h.key] || []).length ? '<em class="lh-tag">有线索</em>' : '', name: on ? esc(cardName(h.name)) : '？？？', sub: h.clue.map(esc).join(' · ') });
  };
  return `<div class="lab-list">
    <div class="lab-hintro ${all ? 'all' : 'ban'}">${all ? `<div class="lab-hall">${img('lab_secret_done_v2', 'lab-halldone')}<div><b>秘境集齐！</b><small>${HIDN.length} 株隐藏植物全探索出来了 · 去「闪光」里收集闪光版</small></div></div>`
      : `${labBan('secret', `已探索 ${got}/${HIDN.length}`, got, HIDN.length)}<small>只能在坩埚里探索 · 点开看线索</small>`}</div>
    <div class="lab-hsec"><b>两株秘境</b><small>两株植物一起放进坩埚</small></div>
    <div class="lab-hgrid">${HID1.map(card).join('')}</div>
    <div class="lab-hsec"><b>三株秘境</b><small>${n2}/${HID2.length} · 三株一起放，其中一株要用「两株秘境」里的植物</small></div>
    <div class="lab-hgrid">${HID2.map(card).join('')}</div></div>`;
}

// ---------- 魔法书 · 双生（12-19）：两个元素、两种打法；两株原料都到 10 级 2 星，花两倍种子 + 300 阳光融合，原料不消耗 ----------
const DUO_LV = 10; const DUO_ST = 2; const DUO_SUN = 300;
const DUO_SP = {
  duo_lychee: ['冰火蒸汽', '常常炸一团白汽，又烧又冻'],
  duo_lotus_root: ['避雷针', '常常插一根避雷针，天雷一直劈旁边的'],
  duo_haw_stick: ['酸雨云', '常常飘一朵酸雨云'],
  duo_roast_yam: ['天降红薯', '常常砸一个烫红薯，烧地又裂地'],
  duo_mint: ['冰电流', '常常连一道冰电，又电又冻'],
  duo_pepper: ['麻雷', '常常劈一道麻雷，分叉 2 只还着火'],
  duo_snow_apple: ['冰苹果', '常常滚出冰苹果把最前面的撞回去'],
  duo_kumquat: ['金桔灯笼', '常常照亮一片，怪物挨打更疼'],
  duo_konjac: ['臭气圈', '常常冒一圈臭气，熏得怪物掉头往回走'],
  duo_snow_pear: ['糖霜午睡', '常常让一只怪物裹着糖霜睡着'],
  duo_passion: ['毒电籽', '常常连电 3 只还下毒'],
  duo_wheat: ['点金', '常常把残血的一只变成金像'],
};
// 融合：放在分包里（主包快满了），直接写事件：先长出来（lab_try grow，花两倍种子），再花 300 阳光
function duoGrow(key) {
  const d = S.derive(); const h = HID[key];
  if (owned(d, key)) throw new Error('已经有了');
  for (const k of h.duo) if (!ingOk(d, k)) throw new Error(`${PLANTS[k].name}要先练到 ${DUO_LV} 级 ${DUO_ST} 星`);
  const cost = S.labTryCost(...h.duo); for (const k in cost) { cost[k] *= 2; if ((d.seeds[k] || 0) < cost[k]) throw new Error(`${PLANTS[k].name}种子不够（要 ${cost[k]} 颗）`); }
  if (d.balance < DUO_SUN) throw new Error(`阳光不够（要 ${DUO_SUN}）`);
  S.addEvent({ type: 'lab_try', a: h.duo[0], b: h.duo[1], found: key, hidden: true, grow: true, cost, label: `实验室：融合出双生植物「${h.name}」`, sun: 0 });
  S.addEvent({ type: 'spend', kind: 'duo', key, label: `双生：${h.name}`, sun: DUO_SUN });
}
const elNames = (h) => [].concat(h.el).map((e) => ELEMENTS[e]?.name || '').join(' + ');
const ingOk = (d, k) => owned(d, k) && (d.plantLevels[k] || 1) >= DUO_LV && (d.stars[k] || 0) >= DUO_ST;
function duoHtml(d) {
  const got = DUO.filter((h) => owned(d, h.key)).length;
  const card = (h) => {
    const on = owned(d, h.key); const ready = !on && h.duo.every((k) => ingOk(d, k));
    const [a, b] = [].concat(h.el);
    return labCard({ attr: `data-duo="${h.key}"`, cls: on ? 'on duo' : 'off duo', f: 'cq_duo', art: hidArt(h, d, 64), back: `${img(`bg_duo_${a}`, 'lh-half a')}${img(`bg_duo_${b}`, 'lh-half b')}`,
      over: `<i class="lh-el a">${elIcon(a, 14)}</i><i class="lh-el b">${elIcon(b, 14)}</i>`, name: esc(cardName(h.name)), sub: ready ? '<em class="lh-go">可以融合！</em>' : elNames(h) });
  };
  return `<div class="lab-list">
    <div class="lab-hintro ban">${labBan('duo', `双生 ${got}/${DUO.length}`, got, DUO.length)}
      <small>一株同时有两个元素、两种打法。两株原料都练到 ${DUO_LV} 级 ${DUO_ST} 星，再花种子和 ${DUO_SUN} 阳光就能融合（原料不会用掉）</small></div>
    <div class="lab-hgrid">${DUO.map(card).join('')}</div></div>`;
}
function openDuo(key, rerender) {
  const h = HID[key];
  const m = modal('', { close: true, wide: true, className: 'bm-modal lab-hidm' });
  const draw = () => {
    const d = S.derive(); const mine = owned(d, key); const sp = DUO_SP[key] && { name: DUO_SP[key][0], desc: DUO_SP[key][1] };
    const cost = S.labTryCost(...h.duo); for (const k in cost) cost[k] *= 2;
    const seedOk = Object.entries(cost).every(([k, n]) => (d.seeds[k] || 0) >= n); const sunOk = d.balance >= DUO_SUN;
    const ready = h.duo.every((k) => ingOk(d, k));
    const line = (ok, t) => `<div class="lab-hsp" style="opacity:${ok ? 1 : 0.75}"><b>${ok ? '✓' : '·'}</b><span>${t}</span></div>`;
    const req = h.duo.map((k) => line(ingOk(d, k), `${esc(PLANTS[k].name)}：${owned(d, k) ? `${d.plantLevels[k] || 1} 级 ${d.stars[k] || 0} 星` : '还没有'}（要 ${DUO_LV} 级 ${DUO_ST} 星）`)).join('')
      + line(seedOk, `种子：${Object.entries(cost).map(([k, n]) => `${esc(PLANTS[k].name)} ${n} 颗（有 ${d.seeds[k] || 0}）`).join('、')}`) + line(sunOk, `阳光 ${DUO_SUN}（有 ${d.balance}）`);
    const art = `<span class="lab-stwrap"><img class="lab-staura" src="/sprites/cards/aw_aura_${AURA[[].concat(h.el)[0]] || 'light'}.webp" alt="">${hidArt(h, d, 120)}</span>`;
    const [ea, eb] = [].concat(h.el);
    const hero = !mine ? `${stageHero(h.rarity, art, 'duo')}${nameRow(h.name)}` : luxCard({ f: 'cq_duo', art: plantSvg(key, 120), name: h.name,
      back: `${img(`bg_duo_${ea}`, 'lh-half a')}${img(`bg_duo_${eb}`, 'lh-half b')}`, over: `<i class="lh-el a">${elIcon(ea, 26)}</i><i class="lh-el b">${elIcon(eb, 26)}</i>` });
    m.el.innerHTML = `${hero}
      <p class="lab-hdesc">${esc(h.desc)}（${elNames(h)}）</p>${sp ? `<div class="lab-hsp"><b>${esc(sp.name)}</b><span>${esc(sp.desc)}</span></div>` : ''}
      ${ingRow(h.duo.map((k) => ingRing(d, k, 64)))}
      ${mine ? stamp('owned', '已经融合出来了') : `${req}<button class="btn big block sun" data-duogo="1" ${ready && seedOk && sunOk ? '' : 'disabled'}>${uiIcon('flask', 20)} 双生融合！</button>`}`;
  };
  draw();
  m.el.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || t.disabled || !t.dataset.duogo) return;
    try { duoGrow(key); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
    m.close();
    const cost = S.labTryCost(...h.duo); for (const k in cost) cost[k] *= 2;
    playReveal({ ks: h.duo, key, kind: 'duo', title: '双生植物', cost, sun: DUO_SUN, book: ['双生', `${DUO.filter((x) => owned(S.derive(), x.key)).length} / ${DUO.length}`] }, rerender);
  });
}

// ---------- 魔法书 · 闪光（第三期）：已经有的融合植物 / 隐藏植物再融合满 LAB.shiny.need 次就变闪光（2.33 起不靠运气） ----------
let shinyLimit = 24;
// 滑到底自动加载下一批（2026-12-13，和卡册一样，以前点「再看 N 个」）：app.js 的 autoMore 调这里，返回新卡要接到哪个格子里
export function labMore(kind) {
  if (kind === 'book') { bookLimit += 12; return '.rcp-grid'; }
  if (kind === 'shiny') { shinyLimit += 24; return '.lab-hgrid'; }
  return null;
}
const shinyArt = (k, size, on) => (on ? `<span class="lab-shart">${img('fx_shiny_aura', 'lab-shaura')}${plantSvg(k, size)}${img('fx_shiny_sparkles', 'lab-shspark')}</span>` : plantSvg(k, size));
const canShiny = (d, k) => owned(d, k) && !!S.shinyCost(k);
const shinyBtn = (d, k) => (d.lab.shiny.has(k) ? stamp('shiny', '已经有闪光版了')
  : `<button class="btn big block lab-shinybtn" data-shinygo="1"><img class="lab-shbtnimg" src="/sprites/icons/skill_star_v2.webp" alt="" draggable="false"> 再融合，攒闪光</button>`);
function shinyHtml(d) {
  const list = Object.keys(PLANTS).filter((k) => canShiny(d, k));
  const on = list.filter((k) => d.lab.shiny.has(k));
  const rest = list.filter((k) => !d.lab.shiny.has(k)).sort((a, b) => (d.lab.shinyMiss[b] || 0) - (d.lab.shinyMiss[a] || 0));
  const shown = [...on, ...rest];
  const card = (k) => {
    const sh = d.lab.shiny.has(k); const miss = d.lab.shinyMiss[k] || 0;
    return labCard({ attr: `data-shiny="${k}"`, cls: sh ? 'on shiny' : 'plain', f: sh ? 'cq_shiny' : 'cq_lock', art: plantSvg(k, 64), over: '', name: esc(cardName(PLANTS[k].name)), sub: sh ? '对战伤害 +5%' : `${miss} / ${LAB.shiny.need} 次` });
  };
  return `<div class="lab-list">
    <div class="lab-hintro ban">${labBan('shiny', `闪光 ${on.length}/${list.length}`, on.length, list.length)}
      <small>已经有的融合植物、隐藏植物，再融合满 ${LAB.shiny.need} 次就变闪光</small></div>
    ${list.length ? `<div class="lab-hgrid ${list.length < 3 ? 'few' : ''}">${shown.slice(0, shinyLimit).map(card).join('')}</div>` : '<div class="lab-empty v2"><span>还没有融合植物<small>先去配方书融合一株</small></span></div>'}
    ${shown.length > shinyLimit ? `<div class="more-btn more-auto" data-more="shiny">往下滑，还有 ${shown.length - shinyLimit} 株</div>` : ''}</div>`;
}
function openShiny(key, rerender) {
  const m = modal('', { close: true, wide: true, className: 'bm-modal lab-shm' });
  const draw = () => {
    const d = S.derive();
    const sh = d.lab.shiny.has(key);
    const cost = S.shinyCost(key);
    const miss = d.lab.shinyMiss[key] || 0; const left = LAB.shiny.need - miss;
    const ok = Object.entries(cost).every(([k, n]) => (d.seeds[k] || 0) >= n);
    m.el.innerHTML = `${sh ? luxShiny(key, `闪光${PLANTS[key].name}`) : `${stageHero(PLANTS[key].rarity, shinyArt(key, 120, false), 'shiny')}${nameRow(PLANTS[key].name)}`}
      ${sh ? `<p class="lab-hdesc">身上一直闪闪发光，对战里伤害 +5%</p>${stamp('shiny', '已经有闪光版了')}` : `
      <p class="lab-hdesc">满 ${LAB.shiny.need} 次就长出闪光版，对战伤害 +5%<br>没满的时候，每次都给万能碎片</p>
      ${jarCost(cost, d)}
      <small class="lab-shpity">${left <= 1 ? '这一次就闪光！' : `已经融合 ${miss} 次，再融合 ${left} 次就闪光`}</small>
      <button class="btn big block sun" data-shinytry="1" ${ok ? '' : 'disabled'}>${ok ? `${uiIcon('flask', 20)} 再融合一次` : '种子不够，多做任务攒一攒'}</button>`}`;
  };
  draw();
  m.el.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || t.disabled || !t.dataset.shinytry) return;
    m.close(); shinyGo(key, rerender);
  });
}
// 再融合一次：每次都开一次锅，没满就告诉孩子花了多少、还差几次
function shinyGo(key, rerender) {
  const cost = S.shinyCost(key); let ev;
  try { ev = S.fuseShiny(key); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
  const ks = needOf(key); const d = S.derive();
  if (ev.shiny) {
    playReveal({ ks, key, kind: 'shiny', name: `闪光${PLANTS[key].name}`, desc: '身上一直闪闪发光，对战里伤害 +5%', title: '闪光变异！', cost, book: ['闪光', `${d.lab.shiny.size} 株`] }, rerender); return;
  }
  const left = LAB.shiny.need - (d.lab.shinyMiss[key] || 0); const lack = lackOf(cost, d);
  brew({ ks }).then(() => {
    rerender();
    showResult({ kind: 'miss', art: `${plantSvg(key, 110)}`, title: `离闪光更近了 ${LAB.shiny.need - left} / ${LAB.shiny.need}`, left: ['花掉了', seedsMinus(cost)], right: ['拿到了', wildPlus(ev.wild)], say: left <= 1 ? '下一次就闪光！' : `再融合 ${left} 次就闪光`, sub: `${esc(PLANTS[key].name)}还在，没有丢`,
      btns: [['先不试了'], lack.length ? ['去攒种子', () => toSeeds(lack[0][0]), true] : ['再来一次', () => shinyGo(key, rerender), true]] });
  });
}

// ---------- 种子仓库：从融合台的种子条点开（种子罐、换种子、心愿、万能碎片）----------
function openSeedRoom(rerender, focus = null) {
  const d = S.derive();
  const wish = d.seedWishes[S.currentKid()];
  const m = modal(`<div class="lab-room"><h3>种子仓库</h3><small class="muted">点罐子：看它从哪来、换种子、设成心愿</small>
    <div class="lab-jars">${SEED_TYPES.map((k) => {
    const n = d.seeds[k] || 0;
    return `<button class="lab-jar ${focus === k ? 'on' : ''}" data-jar="${k}"><span class="lab-glass ${n ? '' : 'empty'}">${img(`lab_jar_${k}_v2`, 'lab-jarimg')}</span><b>${n}</b><small>${seedName(k)}</small>${wish?.seed === k ? '<em>心愿</em>' : ''}</button>`;
  }).join('')}</div>
    <div class="lab-card lab-wildc"><span class="lab-wildic">${uiIcon('puzzle', 30)}</span><div class="lab-ch"><b>万能碎片 ${d.lab.wild}</b><small>没成功时得到；哪张卡缺碎片都能补</small></div></div>
    <div class="lab-card lab-wildc"><span class="lab-wildic">${sparkIc(30)}</span><div class="lab-ch"><b>灵感 ${d.lab.insp}</b><small>试新组合、上课能得到；用来揭开配方里的原料</small></div></div>
    ${S.kids().length > 1 ? `<button class="btn block sun" data-labgift="1">${uiIcon('gift', 20)} 送种子给兄弟</button>` : ''}</div>`, { close: true, wide: true, className: 'bm-modal lab-roomm' });
  m.el.addEventListener('click', (e) => {
    if (e.target.closest('[data-labgift]')) { sfx.tap(); m.close(); openGift(rerender); return; }
    const b = e.target.closest('[data-jar]');
    if (!b) return;
    sfx.tap(); m.close(); openJar(b.dataset.jar, rerender);
  });
}

// ---------- 送种子给兄弟（2026-12-11 重做：从 app.js 挪过来；写清楚「你会得到」）----------
const BRO_TIERS = [[20, '铜', '小小分享家'], [50, '银', '热心园丁'], [100, '金', '好兄弟']]; // 和 data.js 的 gift_seed20 / 50 / 100 徽章对应
export function openGift(rerender = () => {}) {
  const others = S.kids().filter((k) => k.id !== S.currentKid());
  if (!others.length) return;
  const wishOf = (id) => S.derive().seedWishes[id];
  let to = others[0].id;
  const pickSeed = () => { const w = wishOf(to)?.seed; const d = S.derive(); return (w && (d.seeds[w] || 0) > 0 ? w : null) || SEED_TYPES.find((k) => (d.seeds[k] || 0) > 0) || SEED_TYPES[0]; };
  let seed = pickSeed();
  let n = 1;
  let note = '';
  const NOTES = ['加油！', '送你的', '谢谢你帮我', '一起打 Boss！', '生日快乐'];
  const m = modal('', { wide: true, close: true, className: 'bm-modal gf-modal' });
  const draw = () => {
    const d = S.derive();
    const room = Math.max(0, GIFT_DAILY - d.giftedToday);
    const max = Math.min(room, d.seeds[seed] || 0);
    n = Math.max(1, Math.min(n, max || 1));
    const w = wishOf(to)?.seed;
    const sent = d.stats.giftSeedsSent || 0;
    const next = BRO_TIERS.find(([t]) => sent < t);
    const back = d.giftedToday === 0
      ? `${esc(S.kidName(to))}说谢谢，你拿回 <b>${seed === w ? LAB.thanks * 2 : LAB.thanks}</b> 颗${seedName(seed)}${seed === w ? '（送的是他的心愿，翻倍）' : w ? `（送他的心愿能拿回 ${LAB.thanks * 2} 颗）` : ''}`
      : '今天的回礼已经拿过了，这次送出去是纯心意';
    const bro = next ? `已经送了 <b>${sent}</b> 颗，送满 ${next[0]} 颗拿${next[1]}徽章「${next[2]}」` : `一共送了 <b>${sent}</b> 颗，你已经是「好兄弟」了！`;
    m.el.innerHTML = `<div class="gf">
      <div class="gf-head">${img('gift_box', 'gf-headimg')}<div><h3>送种子给兄弟</h3><small>今天还能送 <b>${room}</b> 颗</small></div></div>
      <div class="gf-h">送给谁</div>
      <div class="gf-to">${others.map((k) => { const kw = wishOf(k.id)?.seed; return `<button class="gf-kid ${to === k.id ? 'on' : ''}" data-to="${k.id}"><span class="gf-av">${plantSvg(k.avatar || 'pea', 44)}</span><b>${esc(k.nickname)}</b>${kw ? `<span class="gf-wish">${seedSvg(kw, 16)}最想要${seedName(kw)}</span>` : '<span class="gf-wish none">还没许心愿</span>'}</button>`; }).join('')}</div>
      <div class="gf-h">送哪种种子</div>
      <div class="gf-seeds">${SEED_TYPES.map((k) => `<button class="gf-seed ${seed === k ? 'on' : ''}" data-gseed="${k}" ${(d.seeds[k] || 0) ? '' : 'disabled'}>${img(`lab_jar_${k}_v2`, 'gf-jar')}<b>${seedName(k).replace('种子', '')}</b><small>${d.seeds[k] || 0} 颗</small>${w === k ? '<em>心愿</em>' : ''}</button>`).join('')}</div>
      <div class="gf-row"><span class="gf-h">送几颗</span><div class="stepper"><button data-gn="-1" ${n <= 1 ? 'disabled' : ''}>−</button><b>${n}<small>颗</small></b><button data-gn="1" ${n >= max ? 'disabled' : ''}>＋</button></div></div>
      <div class="gf-h">说一句话<small>可以不写</small></div>
      <div class="gf-notes">${NOTES.map((t) => `<button class="gf-note ${note === t ? 'on' : ''}" data-gnote="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <div class="gf-get"><b>${uiIcon('gift', 18)} 你会得到</b><span>${back}</span><span class="gf-bro"><img class="gf-broimg" src="/sprites/medal/gift1.webp" alt="" draggable="false"><span>${bro}</span></span></div>
      <button class="btn big block sun gf-send" data-a="send" ${max ? '' : 'disabled'}>${uiIcon('gift', 20)} ${max ? `送出 ${n} 颗` : room ? '这种种子没有了' : '今天送完了'}</button></div>`;
  };
  draw();
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.to) { to = b.dataset.to; seed = pickSeed(); }
    else if (b.dataset.gseed) { seed = b.dataset.gseed; n = 1; }
    else if (b.dataset.gn) n += Number(b.dataset.gn);
    else if (b.dataset.gnote != null) note = note === b.dataset.gnote ? '' : b.dataset.gnote;
    else if (b.dataset.a === 'send') {
      const first = S.derive().giftedToday === 0;
      try { S.giftSeeds(to, seed, n, note); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      // 种子包系上丝带飞出去
      m.el.innerHTML = `<div class="gift-fly"><img class="gift-packimg" src="/sprites/lab/gift_box_open.webp" alt=""><b>送出去了！</b><small>${esc(S.kidName(to))}下次打开就能收到</small>${first ? `<span class="gf-back">他说谢谢后，你会拿回 ${seed === wishOf(to)?.seed ? LAB.thanks * 2 : LAB.thanks} 颗${seedName(seed)}</span>` : ''}</div>`;
      sfx.win(); rerender();
      setTimeout(() => m.close(), 1600);
      return;
    } else return;
    sfx.tap();
    draw();
  });
}

// ---------- 开锅 ----------
const recipeBy = (r) => FUSIONS.find((x) => x.result === r);
const seedsMinus = (cost, sun = 0) => { const l = Object.entries(cost); return l.length || sun ? `${l.map(([k, n]) => `<span>${seedSvg(k, 24)}−${n}</span>`).join('')}${sun ? `<span>${sunSvg(22)}−${sun}</span>` : ''}` : '没花种子'; };
const wildPlus = (wild, insp = 0) => `<span>${uiIcon('puzzle', 22)}+${wild}</span>${insp ? `<span>${sparkIc(22)}+${insp}</span>` : ''}`;
// 去攒哪种种子：给这种种子的任务那一页
const toSeeds = (seed) => { const c = Object.keys(CATEGORIES).find((k) => CATEGORIES[k].seed === seed); go('tasks', taskSecOf(c) || 'today'); };
// 开锅 → 揭晓 → 弹框。book：右边那一格写什么（配方书到第几个…）
export function playReveal({ ks, key, kind = 'fuse', name = PLANTS[key].name, desc = PLANTS[key].desc, rarity = PLANTS[key].rarity, title = '新植物！', cost = {}, sun = 0, book, say = '', skip = false }, rerender = () => {}) {
  return (skip ? Promise.resolve() : brew({ ks, rar: rarity })).then(() => {
    rerender();
    return showWin({ key, kind, name, rarity, desc, title, say, left: ['花掉了', seedsMinus(cost, sun)], right: book || ['拿到了', '一株新植物'],
      btns: [['再融合一株', () => { setBench(); rerender(); }], ['去看看它', () => { setBench(); rerender(); openCard(key); }, true]] });
  });
}
const bookNow = () => { const d = S.derive(); return ['配方书', `${FUSIONS.filter((f) => d.lab.known.has(f.result) || owned(d, f.result)).length} / ${FUSIONS.length}`]; };
// 花种子融合一个知道的配方（skip：刚开过锅发现的，不用再煮一遍）
function fuseNow(r, rerender, skip = false) {
  const f = recipeBy(r);
  try { S.fuse(r); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
  playReveal({ ks: f.need, key: r, cost: f.cost, book: bookNow(), skip }, rerender);
}
const ring = (k, note = '', q = '') => `<span class="lr-ring">${img(k ? 'lab_ing_ring' : 'lab_ing_ring_q', 'lr-rimg')}${k ? `<span class="lr-rp">${plantSvg(k, 46)}</span>` : ''}${note ? `<em class="${q}">${note}</em>` : ''}</span>`;
const eqRow = (parts) => `<div class="lr-eq">${parts.join(img('lab_ing_plus_v2', 'lr-plus'))}</div>`;
// 发现了配方（开过锅）：写清要花几颗，点了才花；种子不够就说还差几颗
function foundBox(r, ev, rerender) {
  const d = S.derive(); const f = recipeBy(r); const lack = lackOf(f.cost, d);
  const mys = ev?.mystery ? `本周神秘配方！灵感 +${ev.mInsp}、碎片 +${ev.mWild}` : '';
  showResult({ kind: 'found', stage: CARD_OF[PLANTS[r].rarity] || 'n', art: '<img class="lr-book" src="/sprites/room/door_book.webp" alt="" draggable="false">', title: ev ? '发现新配方！' : '种子还不够', mid: eqRow(f.need.map((k) => ring(k))),
    left: lack.length ? ['花掉了', '没花种子'] : ['融合要花', Object.entries(f.cost).map(([k, n]) => `<span>${seedSvg(k, 24)}${n}</span>`).join('')],
    right: lack.length ? ['还差', lack.map(([k, n]) => `<span>${seedSvg(k, 24)}${n - (d.seeds[k] || 0)}</span>`).join('')] : ['会得到', '一株新植物'],
    say: mys, sub: '配方记在配方书里了，随时能来', btns: lack.length ? [['知道了'], ['去攒种子', () => toSeeds(lack[0][0]), true]] : [['等等再说'], ['马上融合', () => fuseNow(r, rerender, true), true]] });
}
// 已经有它了：不花种子；能碰闪光的给闪光的入口
function ownBox(key, fresh, rerender) {
  const d = S.derive(); const sh = canShiny(d, key) && !d.lab.shiny.has(key);
  showResult({ kind: 'own', stage: CARD_OF[PLANTS[key].rarity] || 'n', art: plantSvg(key, 120), title: esc(PLANTS[key].name), left: ['花掉了', '没花种子'], right: fresh ? bookNow() : ['你已经', '有它了'],
    say: fresh ? '配方对了！不过你已经有它了' : '', sub: sh ? '再融合几次，能变成闪光版' : '', btns: [['换一株', () => { benchB = null; benchC = null; rerender(); }], sh ? ['去攒闪光', () => openShiny(key, rerender), true] : ['看看它', () => openCard(key), true]] });
}
// 没成功：哪几株放对了、还缺哪个家族的。keep 留在台上的，fam 植物盘翻到哪一家
function clueOf(ks, d) {
  const best = HID2.filter((h) => !owned(d, h.key)).map((h) => ks.filter((k) => h.need.includes(k))).sort((x, y) => y.length - x.length)[0] || [];
  if (ks.length === 3) return { heat: best.length >= 2 ? 2 : best.length, keep: best, parts: ks.map((k) => (best.includes(k) ? ring(k, '放对了') : ring(k, '换掉它', 'x'))), say: best.length >= 2 ? '换掉那一株再试' : best.length ? `${esc(PLANTS[best[0]].name)}放对了，另外两株换一换` : '这三株合不来，换几株试试' };
  if (best.length >= 2 && threeOn(d)) return { heat: 2, keep: ks, parts: [...ks.map((k) => ring(k, '放对了')), ring(null, '还缺一株', 'x')], say: '这两株都对，还要再放一株', third: true };
  const h = heatOf(...ks, d);
  if (!h) return { heat: 0, keep: [], parts: ks.map((k) => ring(k, '不对', 'x')), say: '这两株合不来，换两株试试' };
  const good = ks.find((k) => k !== h.want && (h.f.need.includes(k))); const fam = famKey(h.want); const name = `${FAM_NAME[famOf(h.want)] || '其他'}家的`;
  return { heat: h.score, keep: [good], fam, parts: [ring(good, '放对了'), ring(null, name, 'x')], say: `${esc(PLANTS[good].name)}放对了，另一株在「${FAM_NAME[famOf(h.want)] || '其他'}」家族${h.score >= 2 ? elText(h.want) : ''}`, sub: owned(d, h.want) ? '' : '那一株你还没有，去冒险、抽卡找找' };
}
let brewing = false;
function tryBench(rerender) {
  const ks = benchList(); if (ks.length < 2) { toast(ks.length ? '再点一张卡，放上底座' : '点下面的卡，放上底座'); return; }
  if (brewing) return;
  const d0 = S.derive(); const ht = heatNow(ks, d0);
  if (ht.k === 'own') { ownBox(ht.key, false, rerender); return; }
  if (ht.k === 'book') { if (lackOf(recipeBy(ht.key).cost, d0).length) foundBox(ht.key, null, rerender); else fuseNow(ht.key, rerender); return; }
  const cost = S.labTryCost(...ks); const lack = lackOf(cost, d0);
  if (lack.length) {
    showResult({ kind: 'lack', art: `<span class="lr-jars">${lack.map(([k]) => img(`lab_jar_${k}_v2`, 'lr-jar')).join('')}</span>`, title: '种子还不够', left: ['这次要花', Object.entries(cost).map(([k, n]) => `<span>${seedSvg(k, 24)}${n}</span>`).join('')], right: ['还差', lack.map(([k, n]) => `<span>${seedSvg(k, 24)}${n - (d0.seeds[k] || 0)}</span>`).join('')],
      sub: '做任务能攒种子，也能用别的种子换', btns: [['换种子', () => openSeedRoom(rerender, lack[0][0])], ['去攒种子', () => toSeeds(lack[0][0]), true]] }); return;
  }
  let ev;
  try { ev = S.labTry(...ks); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
  // 事情已经记好了，下面只是演给孩子看：中途关掉也不会丢
  if (ev.hidden) {
    const n = HIDN.filter((x) => owned(S.derive(), x.key)).length;
    playReveal({ ks, key: ev.found, kind: 'secret', title: '探索出隐藏植物！', cost, book: ['秘境', `${n} / ${HIDN.length}`] }, rerender); return;
  }
  const clue = ev.found ? null : clueOf(ks, d0);
  brewing = true;
  brew({ ks, rar: ev.found ? PLANTS[ev.found].rarity : null }).then(() => {
    brewing = false; rerender();
    if (ev.found) { if (owned(S.derive(), ev.found)) ownBox(ev.found, true, rerender); else foundBox(ev.found, ev, rerender); return; }
    const redo = () => { setBench(...clue.keep); trayFam = clue.fam || 'all'; rerender(); };
    showResult({ kind: 'fail', art: img('room_goo', 'lr-puff'), title: ['合不来……', '有点意思！', '差一点点！'][clue.heat], left: ['花掉了', seedsMinus(cost)], right: ['拿到了', wildPlus(ev.wild, ev.insp)], mid: eqRow(clue.parts), say: clue.say, sub: clue.sub || '植物都还在，没有丢',
      btns: [['先不试了'], [clue.third ? '再放一株' : '换一株再试', redo, true]] });
  });
}

// ---------- 隐藏植物详情：关键词、原料（花灵感揭开）、揭开两个就能一键放上坩埚 ----------
function openHidden(key, rerender) {
  const h = HID[key];
  const m = modal('', { close: true, wide: true, className: 'bm-modal lab-hidm' });
  const draw = () => {
    const d = S.derive();
    const mine = owned(d, key);
    const hints = d.lab.hints[key] || [];
    const show = (i) => mine || hints.includes(i);
    const sp = specialOf(key);
    const both = h.need.every((_, i) => show(i));
    const canBench = both && h.need.every((k) => owned(d, k));
    const nw = h.need.length === 3 ? '三' : '两';
    // 展台上：探索出来了 = 植物 + 元素光焰；没探索 = 谜之蛋（里面隐约有剪影）
    const egg = mine ? (d.lab.shiny.has(key) ? shinyArt(key, 120, true) : `<span class="lab-stwrap"><img class="lab-staura" src="/sprites/cards/aw_aura_${AURA[[].concat(h.el)[0]] || 'light'}.webp" alt="">${hidArt(h, d, 120)}</span>`)
      : `<span class="lab-stwrap egg">${img(hints.length ? 'lab_egg_crack_v2' : 'lab_egg_v2', `lab-steggimg ${popEgg === key ? 'pop' : ''}`)}${hidArt(h, d, 44)}</span>`;
    const hero = !mine ? `${stageHero(h.rarity, egg)}${nameRow('？？？')}` : d.lab.shiny.has(key) ? luxShiny(key, h.name)
      : luxCard({ f: `cq_sec_${h.rarity === '传说' ? 'l' : 'e'}`, art: plantSvg(key, 120), name: h.name });
    m.el.innerHTML = `${hero}
      ${clueRow(h.clue)}
      ${mine ? `<p class="lab-hdesc">${esc(h.desc)}</p>${sp ? `<div class="lab-hsp"><b>${esc(sp.name)}</b><span>${esc(sp.desc)}</span></div>` : ''}` : ''}
      ${ingRow(h.need.map((k, i) => ingRing(d, show(i) ? k : null, h.need.length === 3 ? 54 : 64)))}
      ${mine ? `${d.lab.shiny.has(key) ? '' : stamp('owned', '已经探索出来了')}${shinyBtn(d, key)}`
        : both ? `<button class="btn big block sun" data-hbench="1" ${canBench ? '' : 'disabled'}>${canBench ? `${uiIcon('flask', 20)} 把这${nw}株放上坩埚` : `先拿到这${nw}株原料`}</button>`
          : `<button class="btn lab-hintbtn" data-hhint="1" ${d.lab.insp >= LAB.hiddenHint ? '' : 'disabled'}>${sparkIc(18)} 揭开${hints.length ? '下一个' : '一个'}原料<small>花 ${LAB.hiddenHint} · 有 ${d.lab.insp}</small></button>`}`;
  };
  draw();
  m.el.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    if (t.dataset.hhint) {
      const got = S.derive().lab.hints[key] || []; const i = h.need.findIndex((_, j) => !got.includes(j));
      try { S.labHint(key, i); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      popEgg = key; sfx.levelup?.(); draw(); popEgg = null; rerender(); return;
    }
    if (t.dataset.shinygo) { m.close(); openShiny(key, rerender); return; }
    if (t.dataset.hbench) {
      setBench(...h.need); sfx.tap(); m.close(); rerender();
      toBench();
    }
  });
}

// ---------- 种子罐详情：来源、用途、换种子、心愿 ----------
function openJar(k, rerender) {
  let to = SEED_TYPES.find((x) => x !== k); let n = 1;
  const m = modal('', { close: true, wide: true, className: 'bm-modal lab-jarm' });
  const draw = () => {
    const d = S.derive();
    const have = d.seeds[k] || 0;
    const need = FUSIONS.filter((f) => d.lab.known.has(f.result) && !owned(d, f.result) && f.cost[k]);
    const left = Math.max(0, LAB.swapDaily - d.lab.swapsToday);
    const maxN = Math.min(left, Math.floor(have / LAB.swapRate));
    n = Math.max(1, Math.min(n, maxN || 1));
    const wish = d.seedWishes[S.currentKid()];
    m.el.innerHTML = `<div class="lab-jh">${seedSvg(k, 56)}<div><b>${seedName(k)}</b><span>现在有 <em>${have}</em> 颗</span></div></div>
      <div class="lab-jrow"><b>从哪来</b><span>${seedSources(k).map(esc).join('、')}任务，每完成 1 个得 1 颗；打倒每周 Boss、冒险第一次通关也送</span></div>
      <div class="lab-jrow"><b>拿来干什么</b><span>${need.length ? `${need.length} 个知道的配方要用它` : '知道的配方暂时用不上它'}；卡牌觉醒每种要 ${AWAKEN.seeds} 颗；坩埚里试新组合也要花</span></div>
      <div class="lab-swap"><b>种子换种子</b><small>${LAB.swapRate} 颗换 1 颗，今天还能换 ${left} 次</small>
        <div class="lab-swap-to">${SEED_TYPES.filter((x) => x !== k).map((x) => `<button class="${to === x ? 'on' : ''}" data-to="${x}">${seedSvg(x, 26)}<small>${seedName(x).replace('种子', '')}</small></button>`).join('')}</div>
        <div class="lab-swap-row"><div class="stepper"><button data-n="-1" ${n <= 1 ? 'disabled' : ''}>−</button><b>${n}</b><button data-n="1" ${n >= maxN ? 'disabled' : ''}>＋</button></div>
          <button class="btn lab-swap-go" data-swap="1" ${maxN ? '' : 'disabled'}>换 ${n} 颗</button></div>
        <small class="lab-swap-cost">用 ${n * LAB.swapRate} 颗${seedName(k)}，换 ${n} 颗${seedName(to)}</small></div>
      ${S.kids().length > 1 ? `<div class="lab-wish"><small>${wish?.seed === k ? '兄弟能看到你想要这种种子' : '设成心愿，兄弟就知道你想要这种种子'}</small><button class="btn lab-wish-go ${wish?.seed === k ? 'ghost' : 'sun'}" data-wish="1">${wish?.seed === k ? '取消心愿' : '设成心愿'}</button></div>` : ''}`;
    // 2026-12-08：按钮只写短短一句、不折行（以前「3 颗换 1 颗弹弓小豆」「设成心愿：告诉兄弟我想要……」在手机上折成两行，按钮又大又挤），说明挪到旁边的小字
  };
  draw();
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    try {
      if (b.dataset.to) { to = b.dataset.to; sfx.tap(); draw(); return; }
      if (b.dataset.n) { n += Number(b.dataset.n); sfx.tap(); draw(); return; }
      if (b.dataset.swap) { S.seedSwap(k, to, n); sfx.coin?.(); toast(`换好了：+${n} 颗${seedName(to)}`); n = 1; draw(); rerender(); return; }
      if (b.dataset.wish) {
        const cur = S.derive().seedWishes[S.currentKid()];
        S.setSeedWish(cur?.seed === k ? '' : k); sfx.tap();
        toast(cur?.seed === k ? '心愿取消了' : '心愿设好了：兄弟送种子时会看到'); draw(); rerender(); return;
      }
    } catch (err) { toast(`⚠️ ${esc(err.message)}`); }
  });
}

// ---------- 点击 ----------
export function onLabClick(b, rerender) {
  if (b.dataset.bench != null) {
    const s = [benchA, benchB, benchC]; const i = Number(b.dataset.bench);
    if (!s[i]) { toast('点下面的卡，放上底座'); return true; }
    s[i] = null; setBench(...s); sfx.tap(); rerender(); return true;
  }
  if (b.dataset.tpk) { sfx.tap(); putPlant(b.dataset.tpk, S.derive()); rerender(); return true; }
  if (b.dataset.tfam) { trayFam = b.dataset.tfam; sfx.tap(); rerender(); const c = document.querySelector('.lbr-cards'); if (c) c.scrollTop = 0; return true; }
  if (b.dataset.labgo) { sfx.tap(); tryBench(rerender); return true; }
  if (b.dataset.seedroom) { sfx.tap(); openSeedRoom(rerender); return true; }
  if (b.dataset.mys) { sfx.tap(); openMystery(); return true; }
  if (b.dataset.bookfam) { bookFam = b.dataset.bookfam; bookLimit = 12; sfx.tap(); rerender(); return true; }
  if (b.dataset.booktab) { bookTab = b.dataset.booktab; bookLimit = 12; sfx.tap(); rerender(); return true; }
  if (b.dataset.rcp) { sfx.tap(); openRecipe(b.dataset.rcp, rerender); return true; }
  if (b.dataset.hid) { sfx.tap(); openHidden(b.dataset.hid, rerender); return true; }
  if (b.dataset.duo) { sfx.tap(); openDuo(b.dataset.duo, rerender); return true; }
  if (b.dataset.shiny) { sfx.tap(); openShiny(b.dataset.shiny, rerender); return true; }
  if (b.dataset.wildinfo) { sfx.tap(); openSeedRoom(rerender); return true; }
  return false;
}
