// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 怪物图鉴的大卡（2026-12-13 怪物精修，方案 docs/design/2026-12-13-怪物精修方案.md）
// 地下城小怪、每日对战地头怪点开看：故事、三项能力、技能 / 特性 / 天生强化、打倒几只（研究度）、打法提示、在哪儿能遇到
// 放在分包里，点开才加载（主包快满了）
import { ownArt } from '../../web/redraw.js';
import { MOBS, MAP_MOBS, MOB_SKILL_OF, MOB_TRAIT_OF, MOB_AFFIX_OF } from '../../web/monsters.js';
import { foeBadge, BADGE_RIM } from './foetext.js';
import { THEMES } from '../../web/dgcore.js';
import { BATTLE_MAPS } from '../../web/maps.js';
import { modal, esc } from '../../web/app.js';
import { ZTYPES, LEVELS, MOVES, WORLDS, BOSS_SKILL_TEXT, ADV2, ADV_MODES, modeLevel, advArt, BOSSES, ZOMBIES, ZOMBIE_DAYS, PLANTS } from '../../web/data.js';
import { isOldVoice } from './voice-old.js';
import { MOB_BOSSES, ownName } from '../../web/monsters.js';
import { SETS, EXCLUSIVES } from '../../web/gear.js';
import { MOB_LINES, BOSS_LINES, voiceFile } from './lines.js';
import { playVoiceSeq } from '../../web/platform.js';
import { uiIcon, ztypeImgUrl } from '../../web/art.js';
import { bossSkillsOf } from '../../web/adventure.js';

// 12-15：有台词的怪物、Boss，详情页列出台词，点一句听一句（语音在 sprites/voice/line/，和打仗时说的是同一份）
const LINE_TAG = { in: '出场', sk: '放技能', half: '半血' };
function linesHtml(L, pre) {
  if (!L) return '';
  return Object.entries(L).flatMap(([k, list]) => list.map((t, i) => (isOldVoice(`/sprites/voice/line/${voiceFile(`${pre}_${k}${i}`)}.mp3`) ? `<div class="md-line"><span>“${esc(t)}”</span><em>${LINE_TAG[k] || ''}</em></div>` // 还没重录的只给看
    : `<button class="md-line" data-line="/sprites/voice/line/${voiceFile(`${pre}_${k}${i}`)}.mp3">${uiIcon('sound', 26)}<span>“${esc(t)}”</span><em>${LINE_TAG[k] || ''}</em></button>`))).join('');
}
function bindLines(el) {
  for (const b of el.querySelectorAll('[data-line]')) {
    b.onclick = () => {
      for (const x of el.querySelectorAll('.md-line.on')) x.classList.remove('on');
      b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 2200);
      try { playVoiceSeq([b.dataset.line]); } catch (e) { /* 放不出来就算了 */ }
    };
  }
}

// 三项能力（1～5 格）：按它在每日对战里像哪类怪物
const ARCH = {
  walk: { name: '走路型', hp: 3, spd: 2, pow: 2 },
  tough: { name: '皮厚型', hp: 5, spd: 1, pow: 3 },
  fast: { name: '快跑型', hp: 2, spd: 5, pow: 2 },
  fly: { name: '会飞型', hp: 2, spd: 3, pow: 3 },
};
// 一句话小故事
const LORE = {
  cellar_potato: '在地窖里睡了一冬天，醒来发现自己发芽了，气得直跺脚。',
  cellar_rat: '专偷萝卜的小老鼠，跑起来尾巴都卷成一团。',
  mush_spore: '圆滚滚的孢子球，打它一下就喷出让人犯困的粉。',
  mush_bat: '倒挂在蘑菇伞下睡觉，一有动静就扑下来。',
  ice_penguin: '肚皮当滑板，没人拦着能一路滑到你家门口。',
  ice_snowman: '鼻子是偷来的胡萝卜，一口冷气能把植物冻住。',
  lava_cactus: '浑身是刺的仙人掌，谁打它谁手疼。',
  lava_chili: '辣得冒烟的辣椒，倒下时会“砰”地炸开。',
  castle_knight: '穿着生锈盔甲的老骑士，盾牌一举什么都打不进去。',
  castle_jester: '王城的小丑，最爱在你打中它之前“嗖”地闪走。',
  cellar_pumpkin: '万圣节剩下的南瓜灯，挨打就把头缩进南瓜壳里。',
  cellar_worm: '在土里钻来钻去，一眨眼就从前面冒出来。',
  cellar_scarecrow: '本来是吓乌鸦的，现在专门把乌鸦叫来捣乱。',
  cellar_crow: '一只不可怕，一群就很吵——同伴越多飞得越快。',
  mush_jelly: '在蘑菇林里飘的水母菇，发出的光能治好同伴的伤。',
  mush_snail: '背着长满苔藓的壳慢慢爬，留下一路黏糊糊的印子。',
  mush_toad: '一蹦老高，跳在空中的时候怎么打都打不着。',
  mush_shaman: '会念咒语的小蘑菇巫师，被它指一下的植物就动不了。',
  ice_hedgehog: '冰做的刺，扎一下又疼又冷。',
  ice_snowball: '越滚越大越滚越快，打它一下它就缩回去了。',
  ice_sprite: '冰晶做的小精灵，飞过的地方都冷飕飕的。',
  ice_walrus: '大块头的海象守卫，站在它旁边的同伴都更抗打。',
  lava_slime: '一碰就分成两半，倒下的地方留一摊滚烫的岩浆。',
  lava_lizard: '停下来深吸一口气——小心，它要喷火了！',
  lava_golem: '外面一层硬壳，壳一裂开就跑得飞快。',
  lava_moth: '扑棱翅膀扬起烟灰，同伴在烟里很难被打中。',
  castle_hound: '王城的猎犬，最喜欢成群结队地冲。',
  castle_mage: '还在学魔法的小学徒，最拿手的是给同伴套护盾。',
  castle_gargoyle: '屋顶上的石像鬼，受伤了就变回石头装死。',
  castle_drummer: '咚咚咚！听到鼓声，所有怪物都跟着跑快了。',
  meadow_squirrel: '把橡果当炮弹，专砸植物的脑袋。',
  meadow_stump: '林子里的老树桩，受伤了就扎下根慢慢回血。',
  farm_mole: '在菜园里打洞偷菜，从地底下钻过你的防线。',
  farm_cabbage: '一层一层的卷心菜，剥掉一层就轻一点、快一点。',
  volcano_ember: '一团跳来跳去的小火苗，身边的同伴都不怕冰了。',
  volcano_turtle: '背着熔岩石壳的乌龟，挨打就缩起来。',
  orchard_worm: '苹果里钻出来的虫子，快不行时会结茧变成蛾子。',
  orchard_hornet: '惹它一只，飞出来一群。',
  beach_crab: '横着走路的寄居蟹，一闪身就躲开了子弹。',
  beach_gull: '抢薯条的海鸥，成群的时候最凶。',
  snow_husky: '拉雪橇的小狗，一群一起跑起来像一阵风。',
  snow_yeti: '小雪人怪，从老远就能扔雪球冻住你的植物。',
  moon_owl: '夜里眼睛最亮的猫头鹰，带着一片让人看不清的夜幕。',
  moon_lantern: '提着灯笼飘来飘去，倒下后灯里的鬼火还会飞出来。',
};
// 打法提示（研究度 ★★ 才告诉你）：按技能、特性
const TIP = {
  hide: '它躲进壳里时伤害很低，用范围伤害或者等它出来再打。', dash: '会突然往前冲，路的后半段多种几株拦着。',
  spore: '打倒它时离得近的植物会睡着，用远程植物在远处打。', dive: '会从天上扑下来，多种能打飞行的植物。',
  slide: '没挨打就越滑越快，路口早点种一株先打它一下。', freeze: '会冻住植物，抗冰的、离得远的植物不怕。',
  thorns: '打它的植物会被扎，用范围攻击或者蘑菇一起打。', blast: '倒下会爆炸，别让它走到植物旁边再打倒。',
  guard: '举盾时很难打，等它放下盾再集中火力。', blink: '血少时会瞬移，后排也要留植物收尾。',
  shell: '连着挨几下就缩壳，用一下伤害很高的植物，别用连射的小豆子。', burrow: '钻进土里打不到，冒出来的地方多放几株。',
  caller: '会叫乌鸦来帮忙，优先打倒它，不然乌鸦越来越多。', slime: '黏液会让植物变慢，别让它走到植物身边。',
  leap: '跳在空中打不到，等它落地；路后段也要有植物。', hex: '会诅咒最近的植物，多种几株分开站。',
  spikes: '冰刺会冻住打它的植物，用远处的植物打。', roll: '越滚越大，一直有植物打着它就滚不起来。',
  puddle: '倒下留岩浆坑，后面的怪踩上去会跑快，路口要多守一会儿。', firebreath: '停下来喷火时正是打它的好机会。',
  crust: '血掉一半会变快，最后一截血要打得快。', ward: '会给同伴套护盾，先打倒这个学徒。',
  stone: '石化时打不动，先去打别的怪。', throw: '会扔橡果砸晕植物，多种几株，别把希望放在一株上。',
  root: '扎根时站着不动在回血，抓紧这个时候狠狠打。', peel: '剥一层叶子快一点，越到后面越要打得快。',
  cocoon: '结茧时打不动，等它变成蛾子后用能打飞行的植物。', sidestep: '会躲子弹，用范围伤害就躲不开了。',
  snowball: '能从远处冻住植物，靠后的植物也要小心。', wisp: '倒下会留一团鬼火变成小飞怪，打完还要再补一下。',
  pack: '一群在一起才快，用范围伤害一起打散它们。', scare: '旁边的植物出手会变慢，先打倒它。',
  healAura: '会给同伴回血，第一个打倒它！', frostAura: '旁边的植物会变慢，用远程植物从远处打它。',
  guardAura: '旁边的同伴更抗打，先打倒它再打别的。', smoke: '烟幕里的怪会躲子弹，用范围伤害。',
  shroud: '夜幕里的怪会躲子弹，用范围伤害。', drum: '鼓声让大家跑快，先打倒鼓手。',
  ignite: '它让同伴不怕冰，冰系植物先打它。', swarm: '倒下会飞出小蜂，准备好能打飞行的植物。',
};
const STARS = [1, 10, 50]; // 打倒几只升到 ★ / ★★ / ★★★
const dgBg = (k) => (k === 'castle' ? '/sprites/od/arena_castle2.webp' : `/sprites/dungeon/dg_${k}_fight.webp`); // 王城的底图 2027-01-01 重画过
export const mobRar = (key) => (MOB_TRAIT_OF[key] ? (MOB_AFFIX_OF[key]?.length ? '史诗' : '稀有') : '普通');

// 这只怪在哪儿能遇到
function wheres(m) {
  const out = [];
  if (m.theme) {
    const i = THEMES.findIndex((t) => t.key === m.theme); const th = THEMES[i];
    out.push(['地下城', ownName(th.name)], ['爬塔', `第 ${i * 20 + 1}～${i * 20 + 20} 层`], ['棋局', `第 ${i * 2 + 1}～${Math.min(9, i * 2 + 2)} 回合`]);
  }
  for (const [k, list] of Object.entries(MAP_MOBS)) {
    if (!list.includes(m.key)) continue;
    if (k === 'night') out.push(['夜袭', '晚上 7 点以后']);
    else if (BATTLE_MAPS[k]) out.push(['每日对战', `${BATTLE_MAPS[k].day} ${BATTLE_MAPS[k].name}`]);
  }
  return out;
}
// 12-13：属性小图标、稀有度蜡封、档案纸都换成豆包出的图（sprites/ui/zd_* / zseal_*）
const statIc = (k) => `<img class="md-sic" src="/sprites/ui/zd_stat_${k}_v2.webp" alt="" draggable="false">`;
const SEAL = { 普通: ['n', 'N'], 稀有: ['r', 'R'], 史诗: ['sr', 'SR'], 传说: ['ssr', 'SSR'], 限定: ['ssr', 'UR'] };
const seal = (rar) => { const [c, t] = SEAL[rar] || SEAL.普通; return `<span class="md-seal"><img src="/sprites/ui/zseal_${c}.webp" alt="" draggable="false"><b>${t}</b></span>`; };
const pips = (n) => `<i class="md-pips">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</i>`;
function badgeHtml(key, kind) {
  const b = foeBadge(key, 'battle'); if (!b) return '';
  const icon = b.img ? `<img src="${b.img}" alt="" width="40" height="40">` : `<span class="md-bdg" style="background:${b.color};border-color:${BADGE_RIM[b.kind]}">${esc(b.ch)}</span>`;
  const tag = { skill: '技能', trait: '特性', affix: '天生' }[kind];
  return `<div class="md-sk md-${kind}">${icon}<div><b>${esc(b.name)}<em>${tag}</em></b><span>${esc(b.desc)}</span></div></div>`;
}

export function openMob(key, d, on) {
  const m = MOBS[key]; if (!m) return;
  const a = ARCH[m.arch] || ARCH.walk;
  const kills = d.monsterDex?.kills?.[key] || 0;
  const lv = STARS.filter((n) => kills >= n).length;
  const next = STARS[lv];
  const sk = MOB_SKILL_OF[key]; const tr = MOB_TRAIT_OF[key]; const inn = MOB_AFFIX_OF[key] || [];
  const tips = [sk, tr].filter((k) => k && TIP[k]).map((k) => TIP[k]);
  const theme = m.theme || ({ meadow: 'cellar', farm: 'cellar', river: 'lava', orchard: 'lava', beach: 'ice', snow: 'ice', mushroom: 'mushroom' }[m.map]);
  const bg = m.map ? `/sprites/battle/${BATTLE_MAPS[m.map]?.bg || 'bg2_meadow'}.webp` : dgBg(theme);
  const where = wheres(m);
  const rar = mobRar(key);
  const html = on ? `
    <div class="md">
      <div class="md-art"><img class="md-bg" src="${bg}" alt="" draggable="false"><img class="md-mob" src="${ownArt(m.img)}" alt="" draggable="false">
        ${seal(rar)}${m.map ? '<span class="md-local">地头怪</span>' : ''}</div>
      <div class="md-name"><b>${esc(m.name)}</b><span class="md-arch">${a.name}</span></div>
      <div class="md-paper">
      <div class="md-lore">${esc(LORE[key] || '')}</div>
      <div class="md-stats">
        <div><span>${statIc('hp')}血量</span>${pips(a.hp)}</div><div><span>${statIc('speed')}速度</span>${pips(a.spd)}</div><div><span>${statIc('power')}力气</span>${pips(a.pow)}</div>
      </div>
      ${sk || tr || inn.length ? `<div class="md-h">本事</div>${sk ? badgeHtml(sk, 'skill') : ''}${tr ? badgeHtml(tr, 'trait') : ''}${inn.map((k) => badgeHtml(k, 'affix')).join('')}` : ''}
      ${MOB_LINES[key] ? `<div class="md-h">台词<small>点一句听一听</small></div>${linesHtml(MOB_LINES[key], `m_${key}`)}` : ''}
      <div class="md-h">研究度</div>
      <div class="md-research">
        <span class="md-stars">${[0, 1, 2].map((i) => `<i class="${i < lv ? 'on' : ''}">★</i>`).join('')}</span>
        <b>打倒 ${kills} 只</b><small>${next ? `再打倒 ${next - kills} 只升到 ${'★'.repeat(lv + 1)}` : '研究完成！'}</small>
      </div>
      ${tips.length ? (lv >= 2 ? `<div class="md-tip"><b>打法提示</b>${tips.map((t) => `<span>${esc(t)}</span>`).join('')}</div>`
        : `<div class="md-tip locked"><b>打法提示</b><span>研究到 ★★（打倒 10 只）就告诉你怎么对付它</span></div>`) : ''}
      <div class="md-h">在哪儿遇到</div>
      <div class="md-where">${where.map(([k, v]) => `<span><b>${esc(k)}</b>${esc(v)}</span>`).join('') || '<span>到处都可能遇到</span>'}</div>
      </div>
      <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" data-a="x">关闭</button></div>
    </div>` : `
    <div class="md unknown">
      <div class="md-art"><img class="md-bg" src="${bg}" alt="" draggable="false"><img class="md-mob" src="${ownArt(m.img)}" alt="" draggable="false"></div>
      <div class="md-name"><b>？？？</b></div>
      <div class="md-tip locked"><b>还没遇到过</b><span>去这些地方找找它：</span></div>
      <div class="md-where">${where.map(([k, v]) => `<span><b>${esc(k)}</b>${esc(v)}</span>`).join('')}</div>
      <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" data-a="x">关闭</button></div>
    </div>`;
  const md = modal(html, { className: 'md-modal' });
  md.el.querySelector('[data-a="x"]').onclick = () => md.close();
  bindLines(md.el);
}

// ---------- 12-13：图鉴别的几组也用同一张大卡（以前是几行字，Boss 尤其单薄）----------
// 花园怪物 / 冒险 Boss / 地下城 Boss / 每周 Boss / 坏习惯捣蛋虫。详情页从 app.js 挪到这里（主包快满了）
const ADV_LORE = {
  giant: '从草坪里站起来的一大块泥巴，一步能跨过三排花盆。', batking: '拿破雨伞当翅膀，夜里领着一大群蝙蝠出门，飞得高高的。',
  kraken: '把泳池当成自己家的大浴缸，水管胳膊一甩，水花四溅。', houqing: '古墓里的大印章，到处乱贴黄纸条，打疼了就喊手下来帮忙。',
  hanba: '砖砌的大烤炉，走到哪儿哪儿就干得冒烟，生气了会罩上火焰护盾。', yinggou: '输不起的金奖杯，古墓里数它跑得最快，一挨打就闪到远处。',
  jiangchen: '古墓最深处的老火锅：叫手下、套金甲、还会回血。', stonefist: '拳头像石头一样硬，急了会披上岩石铠甲。',
  clipper: '两只大钳子咔嚓咔嚓响，身边总跟着一群小钳怪，溜得还特别快。', curlhorn: '头上长着大犄角，会钻进地下再冒出来。',
  bluemail: '怪兽岛最后一关的大王，一身蓝甲又硬又亮，还会给自己补力气。',
};
const DG_LORE = {
  cellar: '在地窖里腌了一百年的泡菜坛，一开盖酸味能把人熏倒。', mushroom: '蘑菇洞的老巫师，自己就是一朵大蘑菇，法杖一挥孢子满天飞。',
  ice: '冰窟最里面的大雪怪，肚子是个大冰箱，一巴掌能拍碎冰墙。', lava: '熔岩温室里长疯了的大花盆，越烤越凶。', castle: '从棋盘上走下来的皇帝，坐在王城宝座上，所有怪物都听它的。',
};
const WEEK_LORE = {
  nightcap: '一张到处打哈欠的大床，被它碰到就想再睡五分钟。', snail: '背着一大卷没写完的作业慢吞吞，什么事都想“等一下再做”。',
  pillow: '一串枕头连成的毛毛虫，最怕你早早把作业写完。', phone: '屏幕都刷裂了的大手机，一刷就停不下来。',
  tv: '和沙发长在一起的老电视，一直在放“再看一集”。', chips: '张着大嘴的薯片袋，吃完一包又一包。',
  king: '所有坏习惯的老大，手下越多它越难打。', bat: '夜里不睡觉的星星窗帘，打着手电筒，熬夜越久它越强。', mech: '两个熨斗当拳头的大洗衣机，只有坚持一整周才打得动它。',
};
// 12-24 困难 / 噩梦第 10 关的新 Boss
const ADV2_LORE = {
  scarecrow_king: '被雷劈过一次的稻草人，从那以后头发一直带着电。', wolf_king: '只在红月亮的晚上出门，一声嚎叫整片森林都听得见。',
  shark_captain: '开着台风到处跑的海盗船长，最讨厌别人叫他小鱼。', sand_pharaoh: '睡在金字塔最底下，谁吵醒他，他就刮谁一脸沙子。',
  twin_dragon: '两个脑袋常常吵架，只有喷火的时候意见一样。', thorn_queen: '头上开着会咬人的花，走过的地方都长出荆棘。',
  nightmare_horse: '它从鬼火里跑出来，谁睡得晚，它就追谁。', angler_king: '头上挂着一盏灯，小鱼看见灯光游过来，就再也游不走了。',
  jade_dragon: '用玉和石头雕成的龙，守着地宫的机关，一万年没动过。', core_mech: '胸口装着一颗星星的机甲，从熔岩里自己走了出来。',
};
const SK_IMG = { summon: 'mskill_caller', shield: 'affix_shield', blink: 'mskill_blink', heal: 'trait_heal' };
const SK_NAME = { summon: '叫帮手', shield: '护盾', blink: '瞬移', heal: '回血' };
const lvPips = (v, lo, hi) => Math.max(1, Math.min(5, Math.round(1 + ((v - lo) / (hi - lo)) * 4)));
const ic = (img) => `<img src="/sprites/icons/${img}.webp" alt="" width="40" height="40" draggable="false">`;
const skRow = (img, name, tag, desc) => `<div class="md-sk">${img ? ic(img) : ''}<div><b>${esc(name)}${tag ? `<em>${esc(tag)}</em>` : ''}</b><span>${desc}</span></div></div>`;
const kv = (list) => `<div class="md-where">${list.map(([k, v]) => `<span><b>${esc(k)}</b>${v}</span>`).join('')}</div>`;
const closeRow = '<div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" data-a="x">关闭</button></div>';

function bigCard(o) {
  const art = `<div class="md-art"><img class="md-bg" src="${o.bg}" alt="" draggable="false"><span class="md-big${o.pair && !o.unknown ? ' two' : ''}">${o.art}</span>${o.rar && !o.unknown ? seal(o.rar) : ''}${o.tag && !o.unknown ? `<span class="md-local">${esc(o.tag)}</span>` : ''}</div>`;
  if (o.unknown) return `<div class="md unknown">${art}<div class="md-name"><b>？？？</b></div><div class="md-tip locked"><b>还没遇到过</b><span>${o.unknown}</span></div>${closeRow}</div>`;
  const stats = o.stats ? `<div class="md-stats">${o.stats.map(([k, l, n]) => `<div><span>${statIc(k)}${l}</span>${pips(n)}</div>`).join('')}</div>` : '';
  return `<div class="md">${art}
    <div class="md-name"><b>${esc(o.name)}</b>${o.sub ? `<span class="md-arch">${esc(o.sub)}</span>` : ''}</div>
    <div class="md-paper">${o.lore ? `<div class="md-lore">${esc(o.lore)}</div>` : ''}${stats}
      ${o.secs.filter(([, h]) => h).map(([t, h]) => `<div class="md-h">${t}</div>${h}`).join('')}
      ${o.lines ? `<div class="md-h">台词<small>点一句听一听</small></div>${o.lines}` : ''}
    </div>${closeRow}</div>`;
}

export function openDex(id, it, d) {
  const [group, key, look] = id.split(':');
  // 12-15：地下城怪物、地头怪（id 都是 mob:key）以前落到最后的坏习惯分支，点开报错没有详情页
  if (group === 'mob') { openMob(key, d, it.on); return; }
  let o = null;
  if (group === 'adv') {
    const z = ZTYPES[key]; const lv = LEVELS.filter((l) => l.waves.some(([x]) => x === key)); const w = WORLDS.find((x) => x.key === lv[0]?.world) || WORLDS[0];
    o = { bg: `/sprites/adventure/head_${w.key}.webp`, rar: it.rar, sub: z.fly ? '会飞' : '花园怪物', name: z.name, lore: z.tip || '',
      stats: [['hp', '血量', lvPips(z.hp, 3, 7)], ['speed', '速度', lvPips(z.speed, 0.8, 1.3)]],
      secs: [['怕什么动作', kv([[z.weak ? '只怕' : '都怕', esc(z.weak ? z.weak.map((m) => MOVES[m].name).join('、') : '什么动作都行')]])],
        ['在哪儿遇到', kv([...new Set(lv.map((l) => l.world))].map((wk) => [WORLDS.find((x) => x.key === wk).name, `第 ${lv.filter((l) => l.world === wk).map((l) => l.n).slice(0, 6).join('、')} 关`]))]] };
  } else if (group === 'adv2') { // 困难 / 噩梦的新怪：id 是 adv2:hard_day:rain
    const z = ZTYPES[look]; const A = ADV2[key]; const [mk, wk] = key.split('_'); const a = ARCH[z.arch]; const mv = z.weak && MOVES[z.weak[0]];
    const lv = LEVELS.filter((l) => l.world === wk).map((l) => modeLevel(l, mk)).filter((l) => l.waves.some(([x]) => x === look));
    o = { bg: advArt(key, 'head'), rar: it.rar, tag: ADV_MODES[mk].name, sub: a.name, name: z.name, lore: z.tip, stats: [['hp', '血量', a.hp], ['speed', '速度', a.spd], ['power', '力气', a.pow]],
      secs: [['怎么打', `<div class="md-tip"><span>${mv ? `只怕<b>${esc(mv.name)}</b>` : '什么动作都怕，做它那条路上写着的动作'}</span>${mv ? `<span>${esc(mv.how)}</span>` : ''}</div>`],
        ['在哪儿遇到', kv([[`${ADV_MODES[mk].name} · ${A.name}`, `第 ${lv.map((l) => l.n).slice(0, 8).join('、')} 关`]])]], pair: look, lines: linesHtml(MOB_LINES[`adv_${look}`], `m_adv_${look}`) };
  } else if (group === 'boss2') {
    const A = ADV2[key]; const [mk, wk] = key.split('_'); const l = modeLevel(LEVELS.find((x) => x.world === wk && x.n === 10), mk); const sks = bossSkillsOf(l, mk);
    o = { bg: advArt(key, 'head'), rar: it.rar, tag: '关底 Boss', sub: `${ADV_MODES[mk].name} · ${A.huge ? '巨型' : '大型'}`, name: A.bossName, lore: ADV2_LORE[A.boss], stats: [['hp', '血量', mk === 'nm' ? 5 : 4], ['speed', '速度', A.huge ? 1 : 2], ['power', '难度', mk === 'nm' ? 5 : 4]],
      secs: [['本事', sks.map((k) => skRow(SK_IMG[k.kind], k.name || SK_NAME[k.kind], '', esc(BOSS_SKILL_TEXT[k.kind](k)))).join('')],
        ['怎么打', `<div class="md-tip"><span>它会换弱点，按顺序怕：${esc(l.moves.map((m) => MOVES[m].name).join('、'))}</span>${sks.some((k) => k.kind === 'shield') ? '<span>护盾亮起来时，听清楚要做哪个动作才能打破</span>' : ''}${sks.some((k) => k.kind === 'summon') ? '<span>叫来的帮手先清掉，别让它们走到家门口</span>' : ''}</div>`],
        ['在哪儿遇到', kv([[`${ADV_MODES[mk].name} · ${A.name}`, '第 10 关']])]], pair: A.boss, unknown: it.on ? '' : `${esc(it.sub)}就能见到它`, lines: linesHtml(BOSS_LINES[A.boss], `b_${A.boss}`) };
  } else if (group === 'boss') {
    const l = LEVELS.find((x) => x.id === key); const b = l.boss; const w = WORLDS.find((x) => x.key === l.world);
    const sks = b.skills || [];
    o = { bg: `/sprites/adventure/head_${l.world}.webp`, rar: it.rar, tag: '关底 Boss', sub: `${b.huge ? '巨型' : '大型'}${b.fly ? ' · 会飞' : ''}`, name: b.name, lore: ADV_LORE[b.look] || '',
      stats: [['hp', '血量', lvPips(b.hp, 22, 42)], ['speed', '速度', b.fly ? 4 : 2], ['power', '难度', lvPips(sks.length, 0, 3)]],
      secs: [['本事', sks.length ? sks.map((k) => skRow(SK_IMG[k.kind], k.name || SK_NAME[k.kind], '', esc(BOSS_SKILL_TEXT[k.kind](k)))).join('')
          : skRow('mskill_guard', '换弱点', '', '头顶的图标会变，看到哪个动作就做哪个')],
        ['怎么打', `<div class="md-tip"><span>这一关要做：${esc(l.moves.map((m) => MOVES[m].name).join('、'))}</span>${sks.some((k) => k.kind === 'shield') ? '<span>护盾亮起来时，看清楚要做哪个动作才能打破</span>' : ''}${sks.some((k) => k.kind === 'summon') ? '<span>叫来的小怪物先清掉，别让它们走到家门口</span>' : ''}</div>`],
        ['在哪儿遇到', kv([[w.name, `第 ${l.n} 关`]])]],
      unknown: it.on ? '' : `${esc(it.sub)}就能见到它` };
  } else if (group === 'dgboss') {
    const b = MOB_BOSSES[key]; const th = THEMES.find((t) => t.key === key); const i = THEMES.indexOf(th);
    const ex = EXCLUSIVES[th.ex]; const set = SETS[th.set];
    o = { bg: dgBg(key), rar: '传说', tag: '地下城 Boss', sub: b.themeName, name: b.name, lore: DG_LORE[key] || '',
      stats: [['hp', '血量', 5], ['speed', '速度', 2], ['power', '力气', 4]],
      secs: [['本事', skRow('bskill_slam', '大招式', '轮着来', '冲过来、跳下来、撒一圈子弹，先亮红圈再打')
          + skRow('affix_rage', '发火', '半血以后', '出招更快，还会多一招')
          + skRow('affix_big_v2', '大块头', '', '血量是同一层小怪的 5 倍多')],
        ['怎么打', '<div class="md-tip"><span>看见红圈、红线就走开；它停下来的时候多打几下，大招留到它发火以后</span></div>'],
        ['打倒拿什么', kv([['专属武器', `${esc(ex.name)}（第一次通关）`], ['套装', `「${esc(set.name)}」散件`]])],
        ['在哪儿遇到', kv([['地下城', `${esc(b.themeName)} 第 3 层`], ['爬塔', `第 ${i * 20 + 10}、${i * 20 + 20} 层`]])]],
      unknown: it.on ? '' : `${esc(it.sub)}就能见到它` };
  } else if (group === 'week') {
    const b = BOSSES.find((x) => x.key === key); const n = +(it.sub.match(/打倒 (\d+)/)?.[1] || 0);
    o = { bg: `/sprites/battle/${{ small: 'bg3_meadow', mid: 'bg3_farm', big: 'bg3_mushroom' }[key]}.webp`, rar: it.rar, tag: '每周 Boss', sub: `${b.name}档`, name: it.name, lore: WEEK_LORE[look] || '',
      stats: [['hp', '血量', { small: 2, mid: 3, big: 5 }[key]], ['power', '难度', { small: 2, mid: 3, big: 5 }[key]]],
      secs: [['怎么打倒', `<div class="md-tip">${b.desc.split(/[，,+]/).map((t) => `<span>${esc(t.trim())}</span>`).join('')}</div>`],
        ['奖励', kv([['阳光', `${b.sun}`], ['植物', esc(PLANTS[b.plant].name)]])],
        ['记录', kv([['打倒', `${n} 次`]])]],
      unknown: it.on ? '' : '每周一挑 Boss 时，可能遇到这个造型；打倒一次就点亮' };
  } else {
    const z = ZOMBIES.find((x) => x.key === key);
    o = { bg: '/sprites/battle/bg3_meadow.webp', name: z.zombie, sub: '坏习惯', lore: '它们是坏习惯，不是你。',
      secs: [['代表', kv([['坏习惯', esc(z.label)]])],
        ['它来了会怎样', `<div class="md-tip"><span>偷走 ${z.sun} 阳光，在花园里待 ${ZOMBIE_DAYS} 天</span></div>`],
        ['怎么赶走', `<div class="md-tip"><span>${esc(z.redeem)}</span><span>${ZOMBIE_DAYS} 天内赶走，拿回 ${Math.floor(z.sun / 2)} 阳光</span></div>`],
        ['记录', kv([['', esc(it.sub)]])]] };
  }
  // 新怪两个样子都摆出来：左边平时，右边出招
  o.art = o.pair && it.on ? [false, true].map((b) => `<img class="zombie-img md-pair" src="${ztypeImgUrl(o.pair, b)}" alt="" draggable="false">`).join('') : it.art(150);
  // Boss 台词的 key：冒险按造型、地下城按主题、每周按造型（12-18 起每个造型各有台词）
  const bk = group === 'boss' ? LEVELS.find((x) => x.id === key)?.boss?.look : group === 'dgboss' ? key : group === 'week' ? look : null;
  if (bk && BOSS_LINES[bk]) o.lines = linesHtml(BOSS_LINES[bk], `b_${bk}`);
  if (it.on && group !== 'week') o.unknown = '';
  else if (!it.on && (group === 'adv' || group === 'adv2')) o.unknown = `去「${esc(it.sub)}」就能遇到它`;
  const md = modal(bigCard(o), { className: 'md-modal' });
  md.el.querySelector('[data-a="x"]').onclick = () => md.close();
  bindLines(md.el);
}

// 图鉴分组标题旁的问号
const HELP = {
  mob: ['地下城怪物', [['在哪儿', '地下城、爬塔、棋局'], ['点亮', '遇到一次就点亮'], ['研究度', '打倒 10 只升到 ★★，告诉你怎么对付它']]],
  local: ['地头怪', [['在哪儿', '每日对战，每张地图有自己的 2 种'], ['特点', '只在自己的地图出现，走固定的路']]],
  week: ['每周 Boss', [['怎么打', '每周一挑一只，这一周写作业、运动就是在打它'], ['造型', '每档 3 种造型，打倒过的才点亮']]],
  habit: ['坏习惯捣蛋虫', [['它是谁', '它们是坏习惯，不是你'], ['怎么来', '爸爸妈妈记一次坏习惯，花园里就来一只，还偷走阳光'], ['怎么走', '做到它要求的事就能赶走，拿回一半阳光']]],
};
export function dexHelp(k) {
  const h = HELP[k]; if (!h) return;
  const md = modal(`<div class="md qh-pop"><div class="md-name"><b>${esc(h[0])}</b></div>${h[1].map(([a, b]) => skRow('', a, '', esc(b))).join('')}${closeRow}</div>`, { className: 'md-modal' });
  md.el.querySelector('[data-a="x"]').onclick = () => md.close();
}
