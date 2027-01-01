// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, location, Image, requestAnimationFrame, cancelAnimationFrame, performance, speechSynthesis } from '../../dom/globals.js';
// 冒险关卡本身（runLevel）：小程序主包快满了，2026-12-07 从 adventure.js 挪进分包 learn，进关卡时才加载
import { watchImg } from '../../web/loading.js';
import { LEVELS, WORLDS, ZTYPES, MOVES, plantDamage, advChallenge, ADV_STAR_TEXT, modeLevel, advArt, worldLook } from '../../web/data.js';
import * as S from '../../web/store.js';
import { plantImage, plantImageB, ztypeImage, ztypeImgUrl, mob6Url, seedSvg, uiIcon, gameIcon, starImg, isIcy, ICE_SLOW, skinCanvas, drawSkinned, skinFxOf, shotFrame, GO_FX, GO_TILT, isV3, v3Ready, v3Fx, fxFrame } from '../../web/art.js';
import { enter } from '../../web/playtime.js';
import { sfx, startBgm, bgmFor, stopMusic } from '../../web/sound.js';
import { askPin, esc } from '../../web/app.js';
import { speak, countCueHtml } from './exercise.js';
import { playCam, stepHtml, padTile, camParts } from './camplay.js';
import { poseHtml, moodHtml } from '../../web/art.js';
import { camSay, camWarm, camHold, camBusy } from './camsay.js';
import { yardLayer, fieldLayer, makeParticles } from '../../web/scene.js';
import { drawHpBar } from './hpbar.js';
import { advBossPose, bossPoseUrls, downPose } from '../../web/boss-pose.js';
import { foePosed, foeUrls, foePose, foeDown, still as poseStill } from './foe-pose.js';
import { bossLine, mobLine, plantLine, talk, drawTalk } from './lines.js';
import { resultPanel } from '../../web/kit.js';
import { canCamera, canManual } from '../../web/platform.js';
import { ZARCH } from '../../web/monsters.js';
import { initFeel, advance, hitFeel, pose, deathPose, whiteOf, shadowAt, footPad, DIE_MS, drawBent } from '../../web/feel.js';
import { HEARTS, reducedMotion, BOSS_PHASES, levelScale, bookOf, mainPlant, plantSkill, openLevel, bossSkillsOf, drawMove, shuffleWaves, moveOf } from '../../web/adventure.js';
const SHOT_PACE = 0.6; // 子弹飞行速度倍率（越小飞得越慢）
const LANE_ORDER = ['arms', 'jack', 'side', 'cross', 'knee', 'squat', 'rise']; // 路的顺序：横屏从上到下、竖屏从左到右
const MV_SHORT = (mv) => (mv === 'arms' ? '举手' : MOVES[mv].name);
const BIG = { terracotta: 1.35, mummy: 1.15, centipede: 1.15, eel: 1.15, croc: 1.15, flyfish: 1.15 }; // 出招时伸得很长的，平时那张就显得小，画的时候放大一点
const REST_SEC = 20; // 噩梦打到一半歇一次

export function runLevel(lv, { manual, mode = 'normal', sealed = false }) {
  manual = canManual && (manual || !canCamera); // 没有摄像头的（开发者工具、旧电脑）只能手动计数；手机小程序没有手动计数
  const d0 = S.derive();
  lv = modeLevel(lv, mode); // 困难 / 噩梦换自己的地图、怪和动作（12-24）；图没到齐的还是原来的
  const sc = levelScale(lv, mode);
  const M = sc.M;
  const challenge = advChallenge(lv, mode, sc);
  // sealed：开打前答对了知识护盾的题，去掉一个回血（优先）或召唤技能
  const skills0 = lv.boss ? bossSkillsOf(lv, mode) : [];
  const cut = sealed ? (skills0.find((k) => k.kind === 'heal') || skills0.find((k) => k.kind === 'summon')) : null;
  const bossDef = lv.boss ? { ...lv.boss, skills: skills0.filter((k) => k !== cut) } : null;
  let played = 0; // 真正在打的时间（毫秒，暂停不算）：限时挑战用
  let bounces = 0; // 用错动作「铛！」的次数：不用错挑战用
  const mp = mainPlant();
  // 冰霜植物出战：子弹是冰蓝色，打中的怪物变慢一会儿
  const icy = isIcy(mp);
  const dmg = plantDamage(d0.plantLevels[mp] || 1);
  // 皮肤效果：暴击几率 + 系列技能（每关一次）
  const perk = S.skinPerk(mp);
  // 卡牌技能：进攻型前几发必暴击，辅助型挡下前几次被咬
  const skill = plantSkill(mp, d0);
  let sureCrits = skill?.kind === 'atk' ? skill.n : 0;
  let leafShields = skill?.kind === 'sup' ? skill.n : 0;
  let dropUsed = false;
  const world = WORLDS.find((w) => w.key === lv.world); const pic = worldLook(world, mode).pic;
  const queue = shuffleWaves(sc.waves);
  // 第 24 轮：一个动作管一条路（上 / 左：举手打天上飞的；中：开合跳打普通的；下 / 右：深蹲打硬壳的）
  // 这关有几个动作就几条路；怪物按自己怕的动作走那条路，做哪个动作就打哪条路最前面那只。Boss 横跨中间，按阶段换动作
  const laneMoves = LANE_ORDER.filter((m) => lv.moves.includes(m));
  const lanes = laneMoves.length;
  const midLane = (lanes - 1) / 2;
  const laneOf = (mv) => Math.max(0, laneMoves.indexOf(mv));
  // 怪物走哪条路：怕的动作这关有就走那条；不挑动作的走开合跳那条（这关没有开合跳就走第一个动作，和 levelScale 的算法一致）
  const zMove = (t) => moveOf(lv, t);
  const reps = Object.fromEntries((lv.mode ? lv.moves : ['jack', 'squat', 'arms']).map((k) => [k, 0]));
  const total = () => Object.values(reps).reduce((a, b) => a + b, 0);
  const sumText = (gap) => Object.keys(reps).filter((k) => reps[k]).map((k) => `${MV_SHORT(k)} ${reps[k]}`).join(gap);
  // 噩梦歇一次：打 Boss 的在 Boss 出来前歇，别的打完一半歇；一分钟以内的关不歇
  let resting = false; let rested = !(lv.mode && mode === 'nm' && sc.sec >= 45); let restTimer = null;
  let hearts = HEARTS;
  let finished = false;
  let counting = false;
  let play = null; // 摄像头流程（camplay.js）
  let raf = 0;
  let bossSpawned = false;
  let tipUntil = 0; let camHint = '';
  let combo = 0; let lastFire = -1e9; let comboAt = -1e9; let comboR = 0; // 连击；comboR：牌子往右上角挪了多少

  document.body.dataset.exercising = '1';
  const root = document.createElement('div');
  root.className = `arena adv-arena world-${world.key}`;
  root.innerHTML = `
    <div class="arena-top">
      <button class="cp-back top-back ic" id="adv-quit" aria-label="退出">${uiIcon('back', 40)}</button>
      <span class="adv-ico">${gameIcon(`world_${world.key}`, world.icon, 36)}</span>
      <div class="arena-title"><div class="bt-tname" style="font-weight:900;font-size:18px">${esc(lv.name)}${mode === 'normal' ? '' : ` <span class="arena-mode ${mode}">${M.name}</span>`}</div><div class="bt-wave" style="font-size:14px"><span id="adv-left"></span>${challenge.kind === 'time' ? ` · <span id="adv-timer">0/${challenge.sec} 秒</span>` : ''}</div></div>
      <span class="spacer"></span>
      <div class="hearts" id="adv-hearts"></div>
    </div>
    <div class="arena-main">
      <canvas class="game"></canvas>
      <div class="arena-cue" id="adv-cue" hidden></div>
      <div class="cam-box" hidden><video playsinline muted></video><canvas class="skel"></canvas></div>
      ${manual ? '' : camParts()}
      <div class="move-bar" id="adv-moves">${laneMoves.map((mv) => `<button class="btn sun mv-btn" data-move="${mv}" ${manual ? '' : 'tabindex="-1"'}><span class="mv-ic">${poseHtml(mv, S.genderOf())}</span><span class="mv-n">${MOVES[mv].name}</span><b id="cnt-${mv}">0</b></button>`).join('')}</div>
      ${manual ? '' : `<div class="cam-pad n${laneMoves.length}">${laneMoves.map((mv) => padTile(mv, MOVES[mv].name, `pad-${mv}`)).join('')}</div>`}
      <div class="arena-overlay" id="adv-overlay" hidden></div>
    </div>`;
  document.body.append(root);
  document.body.style.overflow = 'hidden';
  const $ = (s) => root.querySelector(s);
  const canvas = $('canvas.game');
  const ctx = canvas.getContext('2d');
  const cue = $('#adv-cue');
  const overlay = $('#adv-overlay');
  if (!manual) $('#adv-moves').classList.add('passive');

  let cdFlip = false;
  const setCue = (text, kind = 'small') => {
    cue.hidden = !text;
    const cd = /\bcount\b/.test(kind);
    if (cd) cue.innerHTML = countCueHtml(text); else cue.textContent = text || '';
    cue.className = `arena-cue ${kind}${(text || '').length > 13 ? ' long' : ''}${cd ? ` cd-${(cdFlip = !cdFlip) ? 'a' : 'b'}` : ''}`;
  };
  const said = new Set(); // 哪种怪这一局说过话了
  const drawHearts = () => { $('#adv-hearts').innerHTML = Array.from({ length: HEARTS }, (_, i) => `<i class="${i < hearts ? 'on' : ''}">❤</i>`).join(''); };
  const drawLeft = () => { const n = queue.length + zombies.filter((z) => !z.dead).length + (lv.boss && !bossSpawned ? 1 : 0); $('#adv-left').textContent = challenge.kind === 'time' ? `剩 ${n} 只` : `还有 ${n} 只怪物`; };

  // 画布
  let w = 0; let h = 0;
  let barGap = 70; // 画布最下面留给动作按钮的高度（按钮一行 54 + 下边距）
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    // 小程序：原生画布不能压在按钮上，样式里画布底边已经停在按钮上面了，草地就不用再给按钮留地方（以前两边都留，门和按钮中间空一大截）
    const mr = $('.arena-main').getBoundingClientRect();
    barGap = mr.bottom - r.bottom > 20 ? 0 : 70;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = r.width * dpr; canvas.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    w = r.width; h = r.height;
  };
  resize();
  window.addEventListener('resize', resize);
  const portrait = () => h > w;
  // 草地铺满整个画面（12-23 起摄像头小窗放在底下的操作台里，不再占上面）
  const top = () => 0;
  const bottom = () => barGap;
  // 竖屏（2026-12-01）：草地比宽高很多时改成三列，怪物从上往下走、植物在最下面一排，和孩子上下跳的方向一致，角色也能放大一倍。
  // 游戏逻辑里的 z.x、s.x 都是「沿路离家多远」，画的时候用 P() 换成画面坐标。路长都按约 7 个格子算（cell），横竖屏难度一样
  const fieldH = () => h - top() - bottom();
  const vert = () => fieldH() > w * (manual ? 1.15 : 0.95); // 摄像头模式底下的操作台高一点，竖着的平板也要走竖版
  const laneH = () => (vert() ? w / lanes : (h - top() - bottom()) / lanes);
  const laneY = (i) => top() + laneH() * (i + 0.5);
  const L = () => (vert() ? fieldH() : w); // 沿路方向有多长
  const cell = () => (vert() ? Math.min((w / lanes) * 0.85, (fieldH() / 6.5) * 0.92) : Math.min(laneH(), w / 6.5) * 0.92);
  const plantX = () => cell() * 0.85;
  const houseLine = () => plantX() + cell() * 0.8;
  // 沿路位置 a、第几路 → 画面坐标；dy 永远是画面上的上下偏移（头顶的字、飞着的怪物往上偏）
  const P = (a, lane, dy = 0) => (vert() ? [(w * (lane + 0.5)) / lanes, top() + fieldH() - a + dy] : [a, laneY(lane) + dy]);

  const plantImg = plantImage(mp, 200, S.skinOf(mp)); const plantImgB = plantImageB(mp, S.skinOf(mp)); // 出手那一下换成出招图
  // 竖屏战场的底图：世界的竖版图（选关页用的同一张）
  // 家门口的图（12-24 起，画好一个世界加一个；没有的还是代码画的篱笆）
  const houseImg = ['day', 'night', 'pool', 'tomb', 'kaiju'].includes(world.key) ? watchImg(Object.assign(new Image(), { src: `/sprites/adventure/house_${world.key}.webp` })) : null;
  const tallBg = watchImg(Object.assign(new Image(), { src: advArt(pic, 'tall') }));
  let wideImg = null; const wideBg = () => (vert() ? null : (wideImg ||= watchImg(Object.assign(new Image(), { src: advArt(pic, 'wide') })))); // 平板横着玩用横版战场；手机竖着不下它
  // 皮肤：装饰皮肤的各层（头顶 / 身后 / 周围）；系列皮肤的子弹和命中特效（冰冻植物还是冰的样子）
  const plantSkinL = skinCanvas(mp, S.skinOf(mp));
  const shotFx = skinFxOf(S.skinOf(mp));
  const fx4 = (n) => { const f = (t) => [0, 1].map((i) => watchImg(Object.assign(new Image(), { src: `/sprites/battle/fx_${n}_${t}_f${i}.webp` }))); return { shot: f('shot'), hit: f('hit') }; }; // 一套子弹：离手、飞 + 炸开、散掉
  const fxImgs = shotFx ? fx4(shotFx) : null;
  const fxReady = (k, i = k === 'shot' ? 1 : 0) => { const im = fxImgs?.[k][i]; return im?.complete && im.width ? im : null; };
  // 江湖开局剑气：一道大剑气（fx_re_quest_wave 四格：涌起、卷高、最高、碎成浪花；浪头在右边）从家门口扫过整条路，扫到第一只怪物时它闪一下再消失
  let sweep = null;
  const skill4 = (n) => [0, 1, 2, 3].map((i) => watchImg(Object.assign(new Image(), { src: `/sprites/skins/fx_re_${n}_f${i}.webp` }))); const waveImg = perk.skill === 'quest' ? skill4('quest_wave') : null;
  // 特战队「呼叫空投」：挂降落伞的炸弹（fx_re_delta_drop 四格：伞刚开、左晃、右晃、落地）从天上掉到目标头上再炸开
  let drop = null;
  const dropImg = perk.skill === 'delta' ? skill4('delta_drop') : null;
  // 12-26 新皮肤的主题本事（和每日对战一样三种）：一关最多放 2 次，出现了提示就看得见，不挡着孩子做动作
  // 怪清得快的孩子：做满 8 下还没放过，怪走到半路（或只有一只）也放，保证一关看得到一次
  // 西游：分身站到旁边，接下来 5 下都多打半下；恐龙：怪快到家时吼一声，全部退两格；魔法：同时有 2 只怪时下星星雨，一起变慢 4 秒
  // 机甲：怪快到家时护盾把最近那只弹回去四格；特战：同时有 3 只怪时空投，炸 5 次半下；海盗：做满 10 下船炮齐射，5 颗各半下（和分身一样多）
  const theme = perk.theme || null; const v3sk = S.skinOf(mp); let themeN = 0; let themeAt = -1e9; let twinLeft = 0; let twinAt = 0; let twinL = 0; // 分身站哪：主角那一路旁边一点
  const themeImg = (n) => watchImg(Object.assign(new Image(), { src: `/sprites/battle/${n}.webp` }));
  const TH_FALL = { west: 'fx_poof', dino: 'fx_shockwave', magic: 'fx_el_light_hit', mech: 'fx_shield_hit', swat: 'fx_explosion', sea: 'fx_explosion' };
  const thReady = theme && v3Ready(v3sk);
  const v3n = v3sk && v3Fx(v3sk); const v3Img = v3n ? fx4(v3n) : null; const ownFx = S.wardrobe.has(v3sk) && v3Img; // 植物专属的皮肤：放本事也用它自己的四格
  const themeF = !theme ? [] : ownFx ? [ownFx.shot[1], ownFx.hit[0], ownFx.hit[0], ownFx.hit[1]] : thReady ? [0, 1, 2, 3].map((i) => themeImg(`fx_theme_${theme}_f${i}`)) : [themeImg(TH_FALL[theme])];
  const v3At = (k, i) => { const im = v3Img?.[k][i]; return im?.complete && im.width ? im : null; };
  const thFx = []; // { x, y, r, t0, dur, rot }
  const thDrop = []; // 空投、炮弹：{ list 砸谁（空投一箱砸好几下）, x, y, t0, fall, r, dx, h }
  const live5 = (live) => { const l = live.slice().sort((a, b) => a.x - b.x); return Array.from({ length: 5 }, (_, i) => l[i % l.length]); }; // 5 次半下怎么分：从离家最近的开始轮着来
  // 落地：先从第 2 格放（第 1 格是掉下来的样子）；打中走子弹那一套结算，护盾上的不算
  function thLand(d, now) {
    thFx.push({ x: d.x, y: d.y, r: d.r, t0: now - 90, dur: 640 }); fx.shake(d.list.length > 1 ? 6 : 3, 200); sfx.boom();
    for (let z of d.list) { if (z.dead || z.hp <= z.incoming) z = zombies.find((q) => !q.dead && q.hp > q.incoming && !(q.shield > 0)); if (!z || z.shield > 0) continue; z.incoming += 0.5; shots.push({ mv: z.mv || lv.moves[0], lane: z.lane, x: z.x, target: z, power: 0.5, crit: false, shielded: false, big: 0.8, twin: true }); }
  }
  const twinXY = () => { const [x, y] = P(plantX() - cell() * 0.1, twinL); return [Math.max(cell() * 0.42, Math.min(w - cell() * 0.42, x)), y]; }; // 别站到屏幕外面
  function useTheme(now, x, y, r, dur, rot = 0) { if (!themeN && !camBusy()) { const l = plantLine(mp, 'sk'); if (l) { talk(l); camHold(400 + l.text.length * 200); } } themeN++; themeAt = now; thFx.push({ x, y, r, t0: now, dur, rot }); setCue(`${perk.themeDef.skill}！`, 'warn'); tipUntil = now + 1500; }
  // 背景（院子）画好存起来；粒子：火花、烟、伤害数字；植物开火时的后坐
  let bg = null; let bgKey = '';
  const fx = makeParticles();
  const recoil = Array(lanes).fill(-1e9);
  let shakeUntil = 0;
  const SHOT_COLOR = { jack: '#9ccc65', squat: '#d7a35a', arms: '#ffd23f', knee: '#ffcf70', side: '#b8e986', cross: '#ffc93c', rise: '#ff9a4a' };
  // 每个动作打出去的样子（12-25 codex 重画，/sprites/adventure/）：飞行两格来回换，打中两格（炸开、散掉）。冰系植物的开合跳打冰锥
  const ADV_SHOT = { jack: 'bean', squat: 'nut', arms: 'star', knee: 'quake', side: 'whirl', cross: 'cross', rise: 'rocket' };
  const FLAT = new Set(['knee', 'side']); // 贴着地走的、立着转的：竖屏往上飞时图不转
  const shotImgs = Object.fromEntries(lv.moves.filter((k) => ADV_SHOT[k]).map((k) => { const b = icy && k === 'jack' ? '/sprites/battle/fx_el_ice' : `/sprites/adventure/fx_${ADV_SHOT[k]}`; const two = (t) => [0, 1].map((i) => watchImg(Object.assign(new Image(), { src: `${b}_${t}_f${i}.webp` }))); return [k, { shot: two('shot'), hit: two('hit') }]; }));
  const shotAt = (mv, t, i) => { const im = shotImgs[mv]?.[t][i]; return im?.complete && im.width > 0 ? im : null; };
  const zImgs = {};
  // b：出招的样子（12-25 起普通难度的怪也有）
  const twoPose = (t) => !!ztypeImgUrl(t);
  const zImg = (t, b = false) => (zImgs[`${t}${b ? '|b' : ''}`] ||= ztypeImage(t, 200, b));
  for (const t of [...lv.waves.map(([x]) => x), ...(lv.boss ? [lv.boss.look] : [])]) { zImg(t); if (twoPose(t)) zImg(t, true); } // 先下好，别出招时闪一下
  const poseImgs = {}; const bossU = lv.boss ? ztypeImgUrl(lv.boss.look) : null; const poseImg = (u) => u && (poseImgs[u] ||= watchImg(Object.assign(new Image(), { src: u }))); const bossPs = bossPoseUrls(bossU); bossPs.forEach(poseImg); // 12-31 老 Boss 的姿势图
  // 2027-01-01 花园怪一格格动作（和每日对战同一套图）：这一种的图全到了才用，不然还是老的两张
  for (const [t] of lv.waves) foeUrls(t).forEach(poseImg); const posed = (z) => !z.boss && foePosed(z.type) && foeUrls(z.type).every((u) => { const i = poseImgs[u]; return i?.complete && i.width > 0; });
  // 现在该画哪张：钻地弹起的一上一下换；挨打、咬门、放技能时换成出招的
  const act = (z, ms) => { z.actUntil = Math.max(z.actUntil || 0, performance.now() + ms); };
  const showB = (z, now) => twoPose(z.type) && !z.dead && (performance.now() < (z.actUntil || 0) || (z.mv === 'rise' && !reducedMotion.matches && !paused && (now / 700 + z.wob) % 2 > 1.1));
  // 六格的怪（art.js 的 MOB6）：走路两步换着迈，挨打、倒下各有一张。第一次用到时把一整条切成六张小画布，后面画、闪白、量脚底都和普通图一样用
  const sixImg = {}; const sixCut = {};
  for (const t of [...new Set([...lv.waves.map(([x]) => x), lv.boss?.look])]) { const u = t && mob6Url(t); if (u) sixImg[t] = watchImg(Object.assign(new Image(), { src: u })); }
  const six = (t) => {
    const im = sixImg[t]; if (!im || sixCut[t]) return sixCut[t] || null; if (!im.complete || !(im.width > 0)) return null;
    const h = im.height; try { sixCut[t] = Array.from({ length: 6 }, (_, i) => { const k = document.createElement('canvas'); k.width = k.height = h; k.getContext('2d').drawImage(im, i * h, 0, h, h, 0, 0, h, h); return k; }); } catch { delete sixImg[t]; }
    return sixCut[t] || null;
  };
  const SIX_W = 1.34; // 六格图一格比平时那张宽多少（ship-hall.py 的 WIDE）
  // 六格的怪腿是真的在迈，一步走的路要和图上腿跨开的宽度差不多，不然看着原地倒腿：跑得快的、大王按老步子快了一倍（走的速度没变）
  const SIX_STEP = { fast: 1.7, boss: 1.9 };
  const DOWN = 0.36; // 倒下演到这儿换成躺着的那格，前面是挨打的那格往后仰
  const sixAt = (z, now) => {
    if (z.dead) return z.fall < DOWN ? 4 : 5;
    if (now - (z.hitT ?? -1e9) < 230) return 4;
    if (showB(z, now)) return 3;
    if (reducedMotion.matches || paused || now < (z.stopUntil || 0)) return 0;
    if (z.g?.fly) return 1 + Math.floor((z.ph || 0) * 4) % 2;
    const rest = z.boss ? 0.3 : 0.2; // 脚着地那一下是平时的样子，迈到一半是跨开的；大王一步一歇
    return z.ph > rest && z.ph < 1 - rest ? (z.side > 0 ? 1 : 2) : 0;
  };
  // 怪说话：每种怪一局只在第一次出场、第一次咬门时说；教练正在教动作就只冒气泡
  function mobTalk(z, kind) {
    const k = `${z.type}:${kind}`; if (z.boss || !ZTYPES[z.type]?.mode || said.has(k)) return; said.add(k);
    const l = mobLine(`adv_${z.type}`, kind); if (!l) return; z.talk = { text: l.text, t0: performance.now(), dur: 2600 };
    if (!camBusy() && counting) { talk(l); camHold(400 + l.text.length * 200); }
  }
  const zombies = [];
  // 测试模式（?nosync）：把怪物列表挂出来，方便脚本按真实节奏试玩、调难度
  if (/[?&]nosync/.test(location.search)) window.__advTest = { zombies, at: (z) => [...(z.huge && !vert() ? [z.x, laneY(lanes - 1)] : sp(z.x, z)), cell()], get hearts() { return hearts; }, get played() { return played; }, get theme() { return themeN; } };
  const shots = [];
  const pops = [];
  let lastSpawn = 0;
  let paused = true;

  function spawn(type, isBoss = false) {
    const def = isBoss ? { hp: lv.boss.hp, speed: lv.boss.huge ? 0.3 : 0.55, fly: lv.boss.fly } : ZTYPES[type];
    // 血量单位是「下」：普通一发打掉 1，深蹲打铁桶 / 潜水 / Boss 打掉 2
    // 新关卡的血量是按动作次数算好的（一下能打掉几「下」看 MOVES 的 pow）
    const hp = lv.mode ? (isBoss ? sc.bossUnits : sc.hits(type)) : Math.max(1, Math.round(def.hp * sc.m));
    const z = {
      type: isBoss ? lv.boss.look : type, boss: isBoss,
      lane: isBoss ? midLane : laneOf(zMove(type)), mv: isBoss ? null : zMove(type),
      x: L() + cell() * 0.6, hp, maxHp: hp, incoming: 0,
      speed: (0.011 + Math.random() * 0.004) * def.speed * (lv.speed || 1) * M.speed * (isBoss ? sc.bossWalk : sc.walk),
      fly: !!def.fly, weak: isBoss ? null : [zMove(type)],
      phases: isBoss ? lv.boss.phases || BOSS_PHASES[lv.boss.look] || [null] : null,
      flash: 0, dead: false, fall: 0, wob: Math.random() * 6, lastChomp: 0,
      huge: isBoss && !!lv.boss.huge, skills: isBoss ? bossDef.skills.map((k) => ({ ...k })) : null, shield: 0,
    };
    initFeel(z, isBoss ? (def.fly ? 'fly' : 'boss') : ZTYPES[type].arch || ZARCH[type] || 'walk');
    if (mob6Url(z.type)) z.stepMs *= SIX_STEP[z.arch] || 1;
    zombies.push(z);
    lastSpawn = performance.now();
    if (isBoss) {
      // Boss 登场：屏幕震动 + 红光一闪 + 大大的警告
      sfx.boss(); speak(`${lv.boss.name}来了！`); setCue(`${lv.boss.name}来了！`, 'warn'); tipUntil = performance.now() + 2500; fx.shake(8, 500);
      root.classList.remove('boss-shake'); void root.offsetWidth; root.classList.add('boss-shake');
      const warn = document.createElement('div');
      warn.className = 'boss-warning';
      warn.innerHTML = `<div class="bw-stripe"></div><div class="bw-text">BOSS 来袭<small>${esc(lv.boss.name)}</small></div><div class="bw-stripe"></div>`;
      root.append(warn);
      setTimeout(() => warn.remove(), 2600);
      startBgm('boss'); // Boss 来了换 Boss 战音乐
      // 12-13 台词：警告播完（读完「xx来了」）再喊一句；半血时冒一句气泡（那时技能提示在读，不放语音）
      setTimeout(() => { if (z.dead || finished) return; const t = talk(bossLine(lv.boss.look, 'in'), true); if (t) { camHold(600 + t.length * 230); z.talk = { text: t, t0: performance.now(), dur: 2800 }; act(z, 2400); } }, 2800);
    } else { sfx.groan(); setTimeout(() => { if (!z.dead && !finished) mobTalk(z, 'in'); }, 900); }
    drawLeft();
    return z;
  }

  // 巨型 Boss 的技能：血量掉到一定比例时放一次
  function bossSkills(z, now) {
    const c = cell();
    const say = (text) => { setCue(text, 'warn'); tipUntil = now + 2600; speak(text.replace(/^\S+ /, '')); };
    for (const k of z.skills) {
      if (k.used || z.hp <= 0 || z.hp / z.maxHp > k.at) continue;
      k.used = true; act(z, 1300);
      if (k.kind === 'summon') {
        for (let i = 0; i < k.n; i++) { const m = spawn(k.type); m.x = Math.min(L() - c * 0.3, z.x + c * (0.3 + i * 0.6)); }
        fx.smoke(...zp(z), 12);
        say(`${lv.boss.name}${k.name ? `使出${k.name}，` : ''}叫来了 ${k.n} 只${ZTYPES[k.type].name}！`);
      } else if (k.kind === 'shield') {
        z.shield = k.hits; z.shieldMax = k.hits; z.shieldMove = k.move; z.shieldName = k.name || '护盾';
        sfx.confirm();
        say(`${lv.boss.name}罩上了${z.shieldName}！快${MOVES[k.move].name}！`);
      } else if (k.kind === 'blink') {
        fx.smoke(...zp(z), 14);
        z.x = Math.min(L() - c * 0.9, z.x + c * 1.8);
        fx.smoke(...zp(z), 14);
        sfx.shoot();
        say(`${lv.boss.name}${k.name || '一闪'}，退到远处了！`);
      } else if (k.kind === 'heal') {
        const add = Math.round(z.maxHp * k.pct);
        z.hp = Math.min(z.maxHp, z.hp + add);
        fx.burst(...zp(z), '#b2ff59', 18, 0.4); fx.text(...zp(z, -c * 1.6), `+${Math.round(add * dmg)}`, '#b2ff59', 1.4);
        sfx.levelup();
        say(`${lv.boss.name}${k.name || '吸收月光'}，回血了！`);
      }
    }
  }

  // 当前这只怪物怕什么动作
  function weakOf(z) {
    if (z.shield > 0) return [z.shieldMove];
    if (z.boss) {
      const ph = z.phases[Math.min(z.phases.length - 1, Math.floor((1 - z.hp / z.maxHp) * z.phases.length))];
      return ph ? [ph] : null;
    }
    return z.weak;
  }
  const canHit = (z, mv) => { const wk = weakOf(z); return !wk || wk.includes(mv); };

  function fire(mv) {
    if (!counting || finished || !(mv in reps)) return;
    reps[mv]++;
    const b = $(`#cnt-${mv}`); if (b) b.textContent = reps[mv];
    const pn = $(`#pad-${mv}`); if (pn) pn.textContent = reps[mv];
    const btn = root.querySelector(`[data-move="${mv}"]`); btn?.classList.remove('pulse'); void btn?.offsetWidth; btn?.classList.add('pulse');
    let alive = zombies.filter((z) => !z.dead && z.hp - z.incoming > 0).sort((a, c) => a.x - c.x);
    if (!alive.length) {
      if (restDue()) return;
      if (queue.length) { spawn(queue.shift()); alive = [zombies[zombies.length - 1]]; } else return;
    }
    // 打自己这条路最前面那只；Boss 横跨几条路，只看阶段对不对
    const target = alive.find((z) => (z.boss ? canHit(z, mv) : z.mv === mv));
    const front = alive[0];
    sfx.shoot();
    // 连击：2.5 秒内接着做就连上，打错动作断掉；到 5 / 10 / 20 / 30 喊一声，子弹也越来越大
    const tNow = performance.now();
    combo = target && tNow - lastFire < 2500 ? combo + 1 : target ? 1 : 0;
    lastFire = tNow; comboAt = tNow;
    if ([5, 10, 20, 30, 50].includes(combo)) { sfx.levelup(); if (lv.moves.length > 1 || manual) camSay('nice'); fx.text(w / 2, top() + fieldH() * 0.42, combo >= 10 ? `连击 ×${combo}！` : '好棒！', '#ffd23f', 1.8); }
    if (!target) {
      bounces++;
      if (front.boss) {
        // Boss 这个阶段不怕这个动作：弹开，告诉孩子换什么
        shots.push({ mv, lane: front.lane, x: plantX() + cell() * 0.4, target: front, bounce: true });
        camSay(weakOf(front)[0]); poke(weakOf(front)[0]);
        return;
      }
      // 这条路上没怪物：子弹沿路飞出去打空，提示看哪条路有怪物
      shots.push({ mv, lane: laneOf(mv), x: plantX() + cell() * 0.4, target: { x: L() + cell(), fly: false, huge: false, fake: true }, miss: true });
      camSay(front.mv); poke(front.mv);
      return;
    }
    const sure = sureCrits > 0;
    if (sure) sureCrits--;
    const crit = sure || (perk.crit > 0 && Math.random() < perk.crit);
    // 一发打掉几「下」：深蹲打铁桶 / 潜水 / Boss 是 2，暴击再 ×1.5（植物等级只影响屏幕上冒出来的伤害数字）
    const power = (lv.mode ? MOVES[mv].pow || 1 : mv === 'squat' && (target.type === 'bucket' || target.type === 'diver' || target.boss) ? 2 : 1) * (crit ? 1.5 : 1);
    const shielded = target.shield > 0; // 打在护盾上：不算伤害
    if (!shielded) target.incoming += power;
    shots.push({ mv, lane: target.lane, x: plantX() + cell() * 0.4, target, power, crit, shielded, big: 1 + Math.min(combo, 20) * 0.03 });
    if (twinLeft > 0) { twinLeft--; twinAt = performance.now(); if (!shielded) { target.incoming += 0.5; shots.push({ mv, lane: target.lane, x: plantX() + cell() * 0.1, target, power: 0.5, crit: false, shielded: false, big: 0.8, twin: true }); } } // 分身跟着打半下
    recoil[target.boss ? laneOf(mv) : target.lane] = performance.now();
  }

  function lose() {
    if (finished) return;
    finished = true;
    counting = false;
    stopCamera();
    sfx.lose();
    camSay('lose', { now: true });
    if (!manual && total() > 0) S.finishAdventure(lv.id, 0, reps, mode, mp);
    showResult(0);
  }

  async function win() {
    if (finished) return;
    finished = true;
    counting = false;
    stopCamera();
    // 三颗星：守住 1 颗；掉心不超过 1 颗再 1 颗；完成挑战再 1 颗（后两颗互相独立）
    const goals = [true, HEARTS - hearts <= 1, challengeDone()];
    const stars = goals.filter(Boolean).length;
    if (manual) {
      const ok = await askPin({ title: '确认孩子真的做完了', sub: `${lv.name}：${sumText('、')}` });
      if (ok !== true) { showResult(stars, { unrecorded: true, goals }); return; }
    }
    const before = bookOf(S.derive(), mode)[lv.id] || 0;
    S.finishAdventure(lv.id, stars, reps, mode, mp);
    sfx.win();
    camSay(stars === 3 ? 'win3' : 'win', { now: true });
    showResult(stars, { first: !before, newBest: stars > before, goals });
  }
  function challengeDone() {
    if (challenge.kind === 'time') return played / 1000 <= challenge.sec;
    if (challenge.kind === 'clean') return bounces === 0;
    if (challenge.kind === 'perfect') return hearts >= HEARTS;
    if (challenge.kind === 'balance') return lv.moves.every((mv) => reps[mv] >= challenge.n);
    return false;
  }

  function showResult(stars, { first = false, newBest = false, unrecorded = false, goals = null } = {}) {
    const idx = LEVELS.findIndex((l) => l.id === lv.id);
    const nextLv = LEVELS[idx + 1];
    const canNext = stars > 0 && nextLv && nextLv.world === lv.world && S.derive().advUnlocked(nextLv.id, mode);
    const goalText = [ADV_STAR_TEXT[0], ADV_STAR_TEXT[1], `挑战：${challenge.text}`];
    overlay.hidden = false;
    // 公共结算面板（kit.js）：三颗星各是什么、这关做了多少个动作（大概相当于爬几层楼）、第一次通关奖励
    const sum = total(); const parts = sumText(' · ');
    const floors = Math.max(1, Math.round(sum / 15)); // 粗略换算：15 个动作 ≈ 爬一层楼的运动量
    const goalHtml = goals ? `<div class="adv-goals">${goals.map((ok, i) => `<div class="${ok ? 'ok' : ''}"><i>${starImg(16, !ok)}</i><span>${esc(goalText[i])}</span></div>`).join('')}</div>` : '';
    overlay.innerHTML = resultPanel({
      won: stars > 0,
      top: moodHtml(stars ? 2 : 0, S.genderOf()),
      title: stars ? '过关啦！' : '怪物冲进房子了！',
      stars,
      sub: challenge.kind === 'time' && goals ? `用时 ${Math.round(played / 1000)} 秒` : '',
      extra: `${goalHtml}${sum ? `<div class="adv-moves-sum"><b>这关一共做了 ${sum} 个动作</b><small>${parts}${sum >= 10 ? ` · 差不多相当于爬了 ${floors} 层楼` : ''}</small></div>` : ''}`,
      rewards: first && !unrecorded ? [
        { html: `第一次通关 ${seedSvg(lv.seed, 18)} ×${lv.seedN * M.seedMult}` },
        M.shards ? { html: `${uiIcon('puzzle', 16)} 碎片 ×${M.shards}` } : null,
      ] : newBest ? [{ html: '新纪录！' }] : [],
      tip: unrecorded ? '手动计数没有家长确认，这次成绩没记下' : !stars ? '动作已经算进徽章了，休息一下再来！' : '',
      btns: [
        ...(canNext ? [{ label: '下一关 →', a: 'next' }] : []),
        { label: '再玩一次', a: 'again' },
        { label: '回地图', a: 'map' },
      ],
    });
    overlay.onclick = (e) => {
      const a = e.target.closest('button')?.dataset.a;
      if (!a) return;
      cleanup();
      if (a === 'again' && enter('adventure')) runLevel(lv, { manual, mode });
      if (a === 'next') openLevel(nextLv.id, mode);
    };
  }

  // ---------- 噩梦中途歇 20 秒（12-24）：怪不出来、动作不数，喝口水 ----------
  const restDue = () => !rested && !resting && counting && !finished && (lv.boss ? !queue.length && !bossSpawned : queue.length <= Math.floor(sc.count / 2));
  function rest() {
    rested = resting = true; counting = false; paused = true; combo = 0;
    let left = REST_SEC; setCue('休息', 'count rest');
    cue.innerHTML = `<img class="rest-bg" data-fill="cover" src="${advArt(pic, 'tall')}" alt="" draggable="false"><span class="rest-in"><span class="rest-ring">${Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; return `<i class="rest-dot on" style="left:${(50 + 46 * Math.cos(a)).toFixed(1)}%;top:${(50 + 46 * Math.sin(a)).toFixed(1)}%"></i>`; }).join('')}${moodHtml(1, S.genderOf())}</span><b class="rest-t">${lv.boss ? 'Boss 要来了，先喝口水' : '喝口水，歇一歇'}</b><span class="rest-n"><b id="adv-rest">${left}</b> 秒后继续</span></span>`;
    const dots = cue.querySelectorAll('.rest-dot'); const nEl = cue.querySelector('#adv-rest');
    camSay('rest20', { now: true });
    restTimer = setInterval(() => {
      if (finished) { clearInterval(restTimer); return; }
      left--; nEl.textContent = Math.max(0, left); if (left % 2 === 0) dots[9 - left / 2]?.classList.remove('on');
      if (left <= 3 && left > 0) { sfx.tap(); camSay(`n${left}`, { now: true }); }
      if (left > 0) return;
      clearInterval(restTimer); resting = false; setCue(''); camSay('go', { now: true }); counting = true; paused = !!play?.lost; lastSpawn = performance.now() - sc.gap + 600;
    }, 1000);
  }

  // 做错动作不弹字：该做的那个小人闪两下，再说一声（12-24）
  let pokeT = 0;
  function poke(mv) {
    const els = [...root.querySelectorAll('.cam-t'), ...root.querySelectorAll('.mv-btn')]; clearTimeout(pokeT);
    els.forEach((el) => { const on = (el.dataset.mv || el.dataset.move) === mv; const b = on && el.classList.contains('poke-a'); el.classList.toggle('poke-a', on && !b); el.classList.toggle('poke-b', on && b); });
    pokeT = setTimeout(() => els.forEach((el) => el.classList.remove('poke-a', 'poke-b')), 1300);
  }
  // 摄像头模式：操作台上该做的动作放大（离家最近的怪物怕什么），换动作时说一声；剩最后一只也说
  let nowMv = ''; let mvAt = 0; let toldMv = ''; let toldLast = false;
  function guide(now) {
    const live = zombies.filter((z) => !z.dead); let f = null; for (const z of live) if (!f || z.x < f.x) f = z;
    const mv = f ? (f.boss ? (weakOf(f) || [])[0] : f.mv) || nowMv : nowMv;
    if (mv !== nowMv) { nowMv = mv; mvAt = now; root.querySelectorAll('.cam-t').forEach((t) => t.classList.toggle('on', t.dataset.mv === mv)); }
    if (!counting || paused || finished) return;
    if (laneMoves.length > 1 && nowMv && nowMv !== toldMv && now - mvAt > 500 && camSay(nowMv, { gap: 2500 })) toldMv = nowMv;
    if (!toldLast && live.length === 1 && !queue.length && (!lv.boss || bossSpawned) && played > 8000 && now - mvAt > 900) toldLast = lv.boss ? true : camSay('last');
  }

  function frame(now) {
    const dt = Math.min(200, now - (frame.last || now)); frame.last = now;
    const c = cell();
    if (!manual) guide(now);
    if (!paused && !finished) {
      const alive = zombies.filter((z) => !z.dead).length;
      played += dt;
      if (challenge.kind === 'time') {
        const sec = Math.floor(played / 1000);
        if (sec !== frame.sec) { frame.sec = sec; const t = $('#adv-timer'); if (t) { t.textContent = `${sec}/${challenge.sec} 秒`; t.classList.toggle('over', sec > challenge.sec); } }
      }
      if (restDue()) { if (!alive) { rest(); } } // 场上清空了才歇，等的时候不再出新的
      else if (queue.length && alive < sc.maxAlive && now - lastSpawn > sc.gap) spawn(queue.shift());
      else if (!resting && !queue.length && !alive && lv.boss && !bossSpawned) { // 要用 else：不然最后一只小怪和 Boss 同一瞬间出来，还把歇一歇跳过了
        bossSpawned = true; spawn(null, true); }
      if (sweep) {
        const p = (now - sweep.t0) / sweep.dur;
        const z = sweep.target;
        if (p >= 0 && !z.dead && plantX() + p * (L() + c) >= z.x) {
          z.hp = 0; z.incoming = 0; z.dead = true; z.flash = 300;
          fx.burst(...zp(z, -c * 0.3), '#9fd8ff', 22, 0.45); fx.shake(5, 250);
          { const [px, py] = zp(z, -c * 0.3); pops.push({ x: px, y: py, t: 0, text: '剑气！' }); }
          setCue('剑气！消灭了一只怪物', 'warn'); tipUntil = now + 1800; drawLeft();
        }
        if (p >= 1) sweep = null;
      }
      if (theme && themeN < 2 && now - themeAt > 9000) {
        const live = zombies.filter((z) => !z.dead);
        if (theme === 'west' && live.length && total() >= (themeN ? 14 : 4)) { twinLeft = 5; twinAt = now; const tl = live.reduce((a, z) => (z.x < a.x ? z : a)).lane; twinL = tl + (lanes > 1 && tl >= lanes - 1 ? -0.45 : 0.45); const [tx, ty] = twinXY(); useTheme(now, tx, ty, c * 0.75, 620); sfx.pop(); }
        else if (theme === 'dino' && live.some((z) => !z.huge && z.x <= (themeN || total() < 8 ? houseLine() + c * 1.3 : houseLine() + (L() - houseLine()) * 0.6))) { const near = live.reduce((a, z) => (z.x < a.x ? z : a)); const [tx, ty] = P(plantX() + c, near.lane, -c * 0.2); useTheme(now, tx, ty, c * 1.1, 620, vert() ? -Math.PI / 2 : 0); sfx.roar(); fx.shake(5, 260); for (const z of live) if (!z.huge) z.backTo = Math.min(L() + c * 0.5, z.x + c * (z.boss ? 0.7 : 2)); }
        else if (theme === 'magic' && live.length >= (themeN || total() < 8 ? 2 : 1)) { const [ax, ay] = live.map((z) => zp(z, -c * 0.4)).reduce((a, b) => [a[0] + b[0] / live.length, a[1] + b[1] / live.length], [0, 0]); useTheme(now, ax, ay, c * 1.7, 1100); sfx.sun(); for (const z of live) z.slowUntil = Math.max(z.slowUntil || 0, now + 4000); }
        else if (theme === 'mech' && live.some((z) => !z.huge && z.x <= (themeN || total() < 8 ? houseLine() + c * 1.3 : (total() < 10 ? houseLine() + (L() - houseLine()) * 0.6 : L())))) { const near = live.filter((z) => !z.huge).reduce((a, z) => (z.x < a.x ? z : a)); const [tx, ty] = zp(near, -c * 0.35); useTheme(now, tx, ty, c * 0.8, 760); sfx.clang(); fx.shake(4, 200); near.backTo = Math.min(L() + c * 0.5, near.x + c * (near.boss ? 1.4 : 4)); }
        else if (theme === 'swat' && live.length >= (themeN || total() < 8 ? 3 : 1)) { const list = live5(live); const [ax, ay] = zp(list[0], -c * 0.35); useTheme(now, -c * 9, 0, 1, 1); thDrop.push({ list, x: ax, y: ay, t0: now, fall: 620, r: c * 0.95, dx: 0, h: c * 3 }); }
        else if (theme === 'sea' && live.length && total() >= (themeN ? 20 : 10)) { useTheme(now, -c * 9, 0, 1, 1); live5(live).forEach((z, i) => { const [ax, ay] = zp(z, -c * 0.35); thDrop.push({ list: [z], x: ax, y: ay, t0: now + i * 170, fall: 380, r: c * 0.6, dx: c * 1.4, h: c * 2.6 }); }); sfx.shoot(); }
      }
      for (let i = thDrop.length - 1; i >= 0; i--) { const d = thDrop[i]; if (now - d.t0 < d.fall) { if (!d.list[0].dead) [d.x, d.y] = zp(d.list[0], -c * 0.35); continue; } thDrop.splice(i, 1); thLand(d, now); }
      // 特战队：第一次同时有 3 只怪物在场，呼叫空投，炸掉离家最近的 2 只（Boss 只掉 1/4 血）
      if (perk.skill === 'delta' && !dropUsed && alive >= 3) {
        dropUsed = true;
        drop = { t0: now, dur: 900, targets: zombies.filter((z) => !z.dead).sort((a, b) => a.x - b.x).slice(0, 2) };
        sfx.shoot(); speak('呼叫空投！'); setCue('呼叫空投！', 'warn'); tipUntil = now + 1800;
      }
      if (drop && now - drop.t0 >= drop.dur) {
        for (const z of drop.targets) {
          if (z.dead) continue;
          fx.burst(...zp(z, -c * 0.3), '#ff9f43', 20, 0.45); fx.smoke(...zp(z, -c * 0.2), 10);
          { const [px, py] = zp(z, -c * 0.6); pops.push({ x: px, y: py, t: 0, text: '空投！' }); }
          if (z.boss) { z.hp = Math.max(1, z.hp - Math.ceil(z.maxHp * 0.25)); z.flash = 200; hitFeel(z, now, 1, c * 0.1); continue; }
          z.hp = 0; z.incoming = 0; z.dead = true; z.flash = 300;
        }
        fx.shake(7, 320); sfx.zombieDown(); drawLeft(); drop = null;
        if (!queue.length && zombies.every((q) => q.dead) && (!lv.boss || bossSpawned)) setTimeout(win, 700);
      }
      for (const z of zombies) {
        if (z.dead) continue;
        const chill = now < (z.slowUntil || 0) ? (z.boss ? 1 - ICE_SLOW.k / 2 : 1 - ICE_SLOW.k) : 1;
        // 一步一步走（feel.js）：脚离地快、落地慢，平均速度不变；挨了重击顿一下；硬壳和 Boss 落地冒灰
        if (now >= (z.stopUntil || 0)) {
          const st = advance(z, dt, chill);
          z.x = Math.max(houseLine(), z.x - z.speed * chill * c * dt / 16 * st.mul);
          if (st.landed && z.g.dust && !z.fly && !reducedMotion.matches) { fx.burst(...zp(z, c * 0.42), '#cdb89c', z.boss ? 6 : 3, z.boss ? 0.1 : 0.07); if (z.boss) fx.shake(z.huge ? 3 : 1.6, 140); }
        }
        if (z.backTo) { z.x += (z.backTo - z.x) * Math.min(1, dt / 90); if (z.backTo - z.x < c * 0.05) z.backTo = 0; } // 被吼回去：滑过去，不是一下闪过去
        if (z.x <= houseLine() && played - z.lastChomp > 2500) { // 按真正玩的时间算，暂停的不算
          z.lastChomp = played; act(z, 700); mobTalk(z, 'sk');
          if (z.lastChomp && z.chomped) {
            if (leafShields > 0) {
              leafShields--; sfx.confirm(); setCue(`守护叶挡住了！${leafShields ? `还剩 ${leafShields} 次` : ''}`, 'warn'); tipUntil = now + 1800;
            } else {
              hearts--; drawHearts(); sfx.chomp();
              if (hearts <= 0) { lose(); break; }
            }
          }
          z.chomped = true;
        }
      }
      if (now > tipUntil && cue.classList.contains('warn') && !play?.lost) setCue(camHint); // 摄像头的提示还没解决就接着亮
    }
    for (const z of zombies) {
      if (z.dead) {
        z.fall = Math.min(1, z.fall + dt / (z.boss ? DIE_MS.boss : DIE_MS.mob));
        // 被打飞落地：冒一团烟 + 几颗小星星
        if (z.fall >= 0.7 && !z.poofed) { z.poofed = true; const zs = z.huge ? c * 2.8 : z.boss ? c * 2 : c; const [px, py] = sp(z.x + 0.55 * zs * 0.7, z, c * 0.3); fx.smoke(px, py, z.boss ? 12 : 5); fx.burst(px, py, '#ffe082', z.boss ? 10 : 4, 0.18); if (z.boss) fx.shake(6, 320); }
      }
      z.flash = Math.max(0, z.flash - dt);
    }
    for (const s of shots) {
      // SHOT_PACE（2026-12-07）：孩子觉得子弹飞太快看不清，飞行速度放慢到原来的 0.6（打多少下、伤害都不变）
      s.x += c * (s.mv === 'squat' ? 0.009 : 0.013) * SHOT_PACE * dt;
      if (!s.done && s.x >= s.target.x - c * 0.25) {
        s.done = true;
        const z = s.target;
        if (s.miss) continue;
        if (s.bounce) { sfx.hit(); const [px, py] = sp(s.x, z, -c * 0.2); pops.push({ x: px, y: py, t: 0, text: '铛！' }); continue; }
        if (z.shield > 0) {
          z.shield--; z.flash = 120;
          fx.burst(...sp(s.x, z, -c * 0.15), '#ffb74d', 10, 0.3);
          fx.text(...zp(z, -c * 1.6), z.shield ? `护盾还剩 ${z.shield}` : '护盾碎了！', '#ffb74d', 1.2);
          sfx.hit(); shakeUntil = now + 120;
          if (!s.shielded) z.incoming -= s.power;
          if (!z.shield) { setCue(`${z.shieldName}碎了！`, 'warn'); tipUntil = now + 1800; }
          continue;
        }
        // 12-12：连着挨打只闪第一下（隔 1 秒没挨打才再闪）
        z.hp -= s.power; if (!s.shielded) z.incoming -= s.power; if (now - (z.hitAt ?? -1e9) > 1000) z.flash = 110; z.hitAt = now;
        // 打击感：压扁 + 往后退一下；暴击顿 60 毫秒
        hitFeel(z, now, s.crit ? 1 : 0.65, c * (s.crit ? 0.16 : 0.09) * (z.huge ? 0.25 : z.boss ? 0.45 : 1));
        if (s.crit) z.stopUntil = now + 60;
        if (s.mv === 'cross') act(z, 420); // 挡在前面的手被打开
        if (z.hp < 0.01) z.hp = 0;
        if (icy) z.slowUntil = now + ICE_SLOW.ms;
        { const [hx, hy] = sp(s.x, z, -c * 0.15); if (shotAt(s.mv, 'hit', 0) || (!icy && !MOVES[s.mv].pic && fxReady('hit'))) pops.push({ x: hx, y: hy, t: 0, hit: s.mv, k: (s.crit ? 1.25 : 1) * Math.min(1.5, s.big || 1) }); }
        fx.burst(...sp(s.x, z, -c * 0.15), icy ? '#9fe3ff' : SHOT_COLOR[s.mv] || '#fff', s.crit ? 12 : 7, s.crit ? 0.35 : 0.25);
        const shown = Math.round(s.power * dmg);
        fx.text(...zp(z, -c * (z.huge ? 1.6 : z.boss ? 1.4 : 0.85)), s.crit ? `暴击 -${shown}` : `-${shown}`, s.crit ? '#ffd23f' : '#ffffff', s.crit ? 1.35 : 1);
        if (z.boss) shakeUntil = now + 160;
        sfx.hit();
        if (z.skills) bossSkills(z, now);
        if (z.hp <= 0 && !z.dead) {
          z.dead = true; sfx.zombieDown(); drawLeft();
          fx.burst(...zp(z, -c * 0.3), '#fff', z.boss ? 14 : 7, 0.32);
          if (z.boss) { fx.ring(...zp(z, -c * 0.4), c * 2.2, '#ffd23f', 650); fx.shake(8, 420); }
          if (!queue.length && zombies.every((q) => q.dead) && (!lv.boss || bossSpawned)) setTimeout(win, 700);
        }
      }
    }
    for (let i = shots.length - 1; i >= 0; i--) if (shots[i].done) shots.splice(i, 1);
    for (const p of pops) p.t += dt;
    fx.update(dt);
    while (pops.length && pops[0].t > 500) pops.shift();
    draw(now);
    raf = requestAnimationFrame(frame);
  }
  // 巨型 Boss 站在最下面一路、身子跨过三条路；打中的位置算它的胸口（中间一路）
  // 怪物身上某个位置的画面坐标：sp 用沿路位置 a（子弹打到的地方），zp 用怪物自己的位置；飞的怪物往上偏
  const sp = (a, z, dy = 0) => (z.huge ? (vert() ? P(a, midLane, dy) : [a, laneY(midLane) + dy]) : P(a, z.lane, dy - (z.fly ? cell() * 0.35 : 0)));
  const zp = (z, dy = 0) => sp(z.x, z, dy);

  function draw(now) {
    const c = cell();
    ctx.clearRect(0, 0, w, h);
    // 院子背景：尺寸变了才重画
    const key = `${w}x${h}b${barGap}`;
    const tallReady = vert() && tallBg.complete && tallBg.width > 0;
    const house = houseImg?.complete && houseImg.width > 0 ? houseImg : null;
    const wide = wideBg(); const wideReady = wide?.complete && wide.width > 0;
    const key2 = `${key}${vert() ? `v${tallReady ? 1 : 0}${house ? 1 : 0}` : wideReady ? 'w' : ''}`;
    if (!bg || bgKey !== key2) { bg = vert() ? fieldLayer({ w, h, top: top(), fieldH: fieldH(), lanes, cell: c, world: pic === world.key ? world : { ...world, water: false }, img: tallReady ? tallBg : null, house, houseH: plantX() - c * 0.3 }) : yardLayer({ w, h, top: top(), lanes, laneH: laneH(), cell: c, houseW: c * 0.38, world, img: wideReady ? wide : null }); bgKey = key2; }
    const still = reducedMotion.matches;
    ctx.save();
    if (!still && now < shakeUntil) ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    if (!still) { const [ox, oy] = fx.offset(); ctx.translate(ox, oy); }
    ctx.drawImage(bg, 0, 0, w, h);
    for (let r = 0; r < lanes; r++) {
      const bob = still ? 0 : Math.sin(now / 300 + r) * 3;
      // 开火：往后一缩再弹回来，嘴前一团亮光
      const rt = now - recoil[r];
      const k = !still && rt < 180 ? Math.sin((rt / 180) * Math.PI) : 0;
      const pw = c * 0.9 * (1 + k * 0.08); const ph = c * 0.9 * (1 - k * 0.1);
      const pB = !plantSkinL && rt >= 0 && rt < 320 && plantImgB?.complete && plantImgB.width > 0 ? plantImgB : null;
      if (plantImg.complete) {
        const [cx0, cy0] = P(plantX() - k * c * 0.06, r);
        const px = cx0 - pw / 2; const py = cy0 - c * 0.55 + bob + (c * 0.9 - ph);
        if (plantSkinL) drawSkinned(ctx, plantImg, plantSkinL, px, py, pw, ph);
        else if (pB) { const q = pB.width / plantImg.width; ctx.drawImage(pB, cx0 - pw * q / 2, py + ph * 0.85 * (1 - q), pw * q, ph * q); } // 脚都在图的 85% 高
        else ctx.drawImage(plantImg, px, py, pw, ph);
      }
      // 这条路做什么动作：植物左下角一个小圆牌（只有一条路时不用）
      if (lanes > 1) {
        const [ix, iy] = P(plantX(), r); const rr = c * 0.2; const cx = ix - c * 0.38; const cy = iy + c * 0.2;
        ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = '#7a5528'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (!drawMove(ctx, laneMoves[r], cx, cy, rr * 1.75)) { ctx.font = `${Math.round(rr * 1.2)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(MOVES[laneMoves[r]].icon, cx, cy); }
      }
      if (k > 0.3 && !(v3n && v3At('shot', 0)) && !(shotFx && fxReady('shot', 0))) { const [mx, my] = P(plantX() + c * 0.42, r, -c * 0.12 + bob); ctx.globalAlpha = k; ctx.fillStyle = '#fff59d'; ctx.beginPath(); ctx.arc(mx, my, c * 0.1 * k, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    }
    const twA = twinLeft > 0 ? 1 : Math.max(0, 1 - (now - twinAt - 300) / 400); // 分身：打完 5 下就淡掉
    if (theme === 'west' && twA > 0 && twinAt && plantImg.complete) {
      const [tx, ty] = twinXY(); const rt = now - twinAt; const pB = rt < 320 && twinLeft < 5 && plantImgB?.complete && plantImgB.width > 0 ? plantImgB : null; const im = pB || plantImg; const pw = c * 0.72 * (im.width / plantImg.width);
      ctx.save(); ctx.globalAlpha = twA * 0.92 * Math.min(1, Math.max(0, (now - themeAt - 200) / 220)); ctx.fillStyle = 'rgba(255,214,110,.35)'; ctx.beginPath(); ctx.ellipse(tx, ty + c * 0.22, c * 0.34, c * 0.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.drawImage(im, tx - pw / 2, ty + c * 0.24 - pw * 0.85, pw, pw); ctx.restore();
    }
    for (const s of shots) {
      // 子弹在目标那一路上飞；dy 是画面上的上下偏移（举手的星星镖划一道弧）
      const dy0 = -c * 0.12;
      const dyT = (s.target.fly && !s.target.huge ? -c * 0.35 : 0) - c * 0.12;
      const prog = Math.min(1, (s.x - plantX()) / Math.max(1, s.target.x - plantX()));
      const dy = (s.mv === 'arms' ? dy0 + (dyT - dy0) * prog - Math.sin(prog * Math.PI) * c * 0.4 : dy0) + (s.mv === 'squat' ? c * 0.2 : 0);
      const lane = s.target.huge && vert() ? midLane : s.lane;
      const [bx, by] = P(s.x, lane, dy);
      const big = s.big || 1; // 连击越多子弹越大
      const own = !icy && fxReady('shot') && !MOVES[s.mv].pic; const goF = (n) => shotFrame(n, now, now - (s.sk0 ??= now)); const tilt = (n, f) => { if (!f && GO_FX.has(n)) ctx.rotate(GO_TILT); }; // 穿系列皮肤：基本动作打它自己的子弹
      const v3F = v3n ? goF(v3n) : 0; const v3S = !MOVES[s.mv].pic && v3At('shot', v3F); // 新皮肤自己的子弹
      if (v3S) { const bw = c * 0.66 * big; const bh = bw * v3S.height / v3S.width; ctx.save(); ctx.translate(bx, by); if (vert()) ctx.rotate(-Math.PI / 2); tilt(v3n, v3F); ctx.drawImage(v3S, -bw * 0.62, -bh / 2, bw, bh); ctx.restore(); continue; }
      const si = !own && shotAt(s.mv, 'shot', s.mv === 'jack' && !icy ? (now - (s.sk0 ??= now) < 110 ? 1 : 0) /* 豆子：刚飞出去拉长、带三道线，之后就是圆的 */ : Math.floor(now / 90) % 2);
      if (si) { // 图头朝右：竖屏转成朝上；震地波、旋风立着走，不转
        const bw = c * (s.mv === 'knee' ? 0.8 : 0.68) * big; const bh = bw * si.height / si.width; const turn = vert() && !FLAT.has(s.mv);
        ctx.save(); ctx.translate(bx, by + (s.mv === 'knee' ? c * 0.3 : 0)); if (turn) ctx.rotate(-Math.PI / 2);
        ctx.drawImage(si, turn || !vert() ? -bw * 0.65 : -bw / 2, -bh / 2, bw, bh); ctx.restore(); continue;
      }
      // 系列皮肤的子弹：图朝右飞，自带拖尾（竖屏转成朝上）
      const fxF = shotFx ? goF(shotFx) : 0; const fxShot = !icy && fxReady('shot', fxF);
      if (fxShot) {
        const bw = c * 0.62 * big; const bh = bw * fxShot.height / fxShot.width;
        ctx.save(); ctx.translate(bx, by); if (vert()) ctx.rotate(-Math.PI / 2); tilt(shotFx, fxF);
        ctx.drawImage(fxShot, -bw * 0.62, -bh / 2, bw, bh); ctx.restore();
        continue;
      }
      // 拖尾
      if (!still) {
        for (let t = 1; t <= 3; t++) {
          const [tx, ty] = P(s.x - t * c * 0.11, lane, dy);
          ctx.globalAlpha = 0.28 - t * 0.07; ctx.fillStyle = icy ? '#9fe3ff' : SHOT_COLOR[s.mv];
          ctx.beginPath(); ctx.arc(tx, ty, c * (0.1 - t * 0.015) * big, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      ctx.save();
      ctx.translate(bx, by - (s.mv === 'squat' ? c * 0.2 : 0)); if (big !== 1) ctx.scale(big, big);
      if (s.mv === 'jack') { ctx.fillStyle = icy ? '#c9f1ff' : '#7ed957'; ctx.strokeStyle = icy ? '#2f7fb8' : '#2f7a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, c * 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      if (s.mv === 'squat') { ctx.rotate(s.x / 20); ctx.fillStyle = icy ? '#bfe6f7' : '#c98a3c'; ctx.strokeStyle = icy ? '#2f7fb8' : '#5a3412'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, c * 0.2, c * 0.16, c * 0.14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      if (s.mv === 'arms') { ctx.rotate(s.x / 12); ctx.fillStyle = icy ? '#e3f6ff' : '#ffd23f'; ctx.strokeStyle = icy ? '#2f7fb8' : '#a06d00'; ctx.lineWidth = 2.5; star(ctx, c * 0.13); }
      ctx.restore();
    }
    // 开局剑气：每一路画一道大剑气，从家门口扫到最远处，快到头时淡出
    if (sweep && waveImg) {
      const p = (now - sweep.t0) / sweep.dur; const wi = waveImg[p < 0.14 ? 0 : p < 0.8 ? 1 + (Math.floor(now / 130) % 2) : 3];
      if (p >= 0 && p <= 1 && wi.complete && wi.width) {
        const a = plantX() + p * (L() + c);
        const bw = c * 2.8; const bh = bw * wi.height / wi.width;
        ctx.globalAlpha = p > 0.9 ? (1 - p) / 0.1 : 1;
        for (let r = 0; r < lanes; r++) {
          const [bx, by] = P(a, r, -c * 0.15);
          ctx.save(); ctx.translate(bx, by); if (vert()) ctx.rotate(-Math.PI / 2);
          ctx.drawImage(wi, -bw * 0.8, -bh / 2, bw, bh); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
    }
    for (const z of zombies) {
      if (z.dead && z.fall >= 1) continue;
      const imgA = zImg(z.type); const bpU = z.boss ? advBossPose(bossU, z, now, { acting: showB(z, now), half: z.hp <= z.maxHp / 2, moving: !paused && !z.dead && !still }) : null; const fp = posed(z) ? foePose(z.type, z, now, { moving: !paused && !z.dead && !still && now >= (z.stopUntil || 0), d: 1e5 - z.x, iw: c * (BIG[z.type] || 1), act: showB(z, now) }) : null; if (fp && !z.gs0) { z.gs0 = z.g; z.g = poseStill(z.g); } const bpI = poseImg(fp?.u || bpU); const imgB = bpI?.complete && bpI.width > 0 ? bpI : showB(z, now) ? zImg(z.type, true) : null; const s6 = six(z.type); const at6 = s6 ? sixAt(z, now) : 0; const img = s6 ? s6[at6] : imgB?.complete && imgB.width > 0 ? imgB : imgA;
      const size = z.huge ? c * 2.8 : z.boss ? c * 2 : c * (BIG[z.type] || 1);
      // 打击感（feel.js）：步子、挨打往后退（沿路往回）、倒下被打飞；巨型 Boss 横屏站在最下面一路、竖屏站在中间一列
      const ps = still ? { dy: 0, sx: 1, sy: 1, rot: 0, back: 0, shadow: 1 } : pose(z, now, !paused && !z.dead);
      const dp = z.dead ? (fp ? foeDown(deathPose(z.fall), z.fall) : imgB && imgB === bpI ? downPose(deathPose(z.fall), z.fall) : deathPose(z.fall)) : null;
      const ax = z.x + ps.back + (dp ? dp.back * size * 0.7 : 0);
      const [zx, y] = z.huge ? (vert() ? P(ax, midLane) : [ax, laneY(lanes - 1)]) : sp(ax, z);
      shadowAt(ctx, zx, y + c * 0.45 - size * (0.05 + footPad(imgA)) + size * 0.02 + (z.fly ? c * 0.35 : 0), size * 0.3, (dp ? dp.alpha : 1) * ps.shadow, z.fly ? 0.16 : 0.22);
      ctx.save();
      ctx.translate(zx, y + c * 0.45);
      if (dp) { ctx.translate(0, -dp.up * size); if (!(s6 && at6 === 5)) ctx.rotate((vert() && !s6 ? -1 : 1) * dp.rot); ctx.scale(dp.sx, dp.sy); ctx.globalAlpha = dp.alpha; }
      else { ctx.translate(0, ps.dy * size); ctx.rotate(ps.rot); ctx.scale(ps.sx, ps.sy); }
      let bend = 0; if (fp && !dp) { const pin = vert() ? 0 : -fp.off; ctx.scale(1, fp.sy); ctx.translate(pin, 0); bend = -pin * 1.6; } // 踩着地的脚钉住（竖屏是往下走的，不用）
      const iq = s6 ? SIX_W : img === imgA || !(imgA.width > 0) ? 1 : img.width / imgA.width; const iw = size * iq; const iy = -size * 0.2 - iw * 0.85; // 出招图画布大一圈：同样的比例，脚对齐
      if (s6 || img.complete) { if (bend) drawBent(ctx, img, -iw / 2, iy, iw, iw, bend, 0, 0.85); else ctx.drawImage(img, -iw / 2, iy, iw, iw); }
      if (z.boss) {
        z.talkAt = [zx, y + c * 0.45 - size * (bossPs.length ? 1.14 : 1)]; // 有姿势图的跳起来更高：气泡、血条一起抬高，不横在脸上
        if (!z.halfSaid && !z.dead && z.hp <= z.maxHp / 2) { z.halfSaid = true; const l = bossLine(lv.boss.look, 'half'); if (l && lv.mode && !camBusy()) { talk(l, true); camHold(400 + l.text.length * 220); } if (l) z.talk = { text: l.text, t0: performance.now(), dur: 2800 }; }
      }
      // 闪白：沿着怪的轮廓（小程序画布没有 filter，用白色剪影盖一层）
      if (z.flash > 0 && !z.dead) { const wt = whiteOf(img); if (wt) { ctx.globalAlpha = Math.min(1, z.flash / 120) * 0.8; if (bend) drawBent(ctx, wt, -iw / 2, iy, iw, iw, bend, 0, 0.85); else ctx.drawImage(wt, -iw / 2, iy, iw, iw); ctx.globalAlpha = 1; } }
      ctx.restore();
      if (!z.dead && now < (z.slowUntil || 0)) {
        const cy = y + c * 0.45 - size * 0.55;
        ctx.save();
        ctx.globalAlpha = 0.3; ctx.fillStyle = '#9fe3ff';
        ctx.beginPath(); ctx.ellipse(zx, cy, size * 0.36, size * 0.48, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.95; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2f7fb8'; ctx.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) {
          const a = (still ? 0 : now / 650) + i * (Math.PI / 2);
          ctx.beginPath(); ctx.arc(zx + Math.cos(a) * size * 0.32, cy + Math.sin(a) * size * 0.42, c * 0.035, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
      if (!z.dead && z.shield > 0) {
        // 护盾：一圈一闪一闪的火光
        ctx.save();
        ctx.globalAlpha = still ? 0.35 : 0.3 + 0.12 * Math.sin(now / 140);
        ctx.fillStyle = '#ff9800'; ctx.strokeStyle = '#ffe082'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(zx, y + c * 0.45 - size * 0.55, size * 0.42, size * 0.52, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.8; ctx.stroke();
        ctx.restore();
      }
      if (!z.dead) {
        const bw = z.huge ? c * 1.8 : z.boss ? c * 1.3 : c * 0.72;
        const bh = z.huge ? 20 : 16;
        const by = z.huge ? Math.max(top() + 4, y + c * 0.45 - size * (bossPs.length ? 1.12 : 0.98)) : y - (z.boss ? c * (bossPs.length ? 1.72 : 1.36) : c * 0.8) - bh / 2;
        drawHpBar(ctx, zx, by, bw, bh, z.hp / z.maxHp, z.boss);
        if (z.shield > 0) { ctx.fillStyle = '#ffb74d'; ctx.fillRect(zx - bw / 2 + bh * 0.4, by + bh, (bw - bh * 0.8) * (z.shield / z.shieldMax), 5); }
        const wk = z.boss ? weakOf(z) : null; // 小怪物不用头顶图标了：走哪条路就做哪个动作
        if (wk) {
          // 头顶的弱点图标：有新图画图，没加载好用 emoji
          const fs = Math.round(c * (z.huge ? 0.4 : 0.28));
          const ix = z.huge ? zx - bw / 2 - c * 0.28 : zx;
          const iy = z.huge ? by + c * 0.3 : by - 6;
          const rr = fs * 0.8; const cy = z.huge ? iy : iy - rr;
          ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = '#7a5528'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(ix, cy, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          if (!drawMove(ctx, wk[0], ix, cy, rr * 1.75)) { ctx.font = `${fs}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(MOVES[wk[0]].icon, ix, iy); }
        }
      }
    }
    fx.draw(ctx, c);
    for (const z of zombies) {
      if (!z.talk || !z.talkAt) continue;
      const age = performance.now() - z.talk.t0; // 小程序的 rAF 时间和 performance.now 不一定同一个起点
      if (age > z.talk.dur || z.dead) z.talk = null; else drawTalk(ctx, z.talkAt[0], z.talkAt[1], z.talk.text, age, z.talk.dur, c * 6, true);
    }
    ctx.restore();
    // 连击条：画面上方正中，连到 3 下以上才出现，每多一下弹一下。竖屏时大王就从正中走下来，牌子滑到右上角，不盖它的脸和血条
    comboR += ((vert() && zombies.some((z) => z.boss) ? 1 : 0) - comboR) * 0.18;
    if (combo >= 3 && now - lastFire < 2500) {
      const pop = Math.max(0, 1 - (now - comboAt) / 200);
      const fs = Math.round(Math.max(16, c * 0.28) * (1 + pop * 0.25));
      const txt = `连击 ×${combo}`;
      ctx.font = `900 ${fs}px "GG Kuaile", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(txt).width + fs * 1.4; const th = fs * 1.7; const cx = w / 2 + (w / 2 - tw / 2 - 8) * comboR; const x0 = cx - tw / 2; const y0 = top() + 10;
      ctx.globalAlpha = Math.min(1, (2500 - (now - lastFire)) / 400);
      ctx.fillStyle = 'rgba(62,31,0,.78)'; ctx.beginPath(); ctx.arc(x0 + th / 2, y0 + th / 2, th / 2, Math.PI / 2, Math.PI * 1.5); ctx.arc(x0 + tw - th / 2, y0 + th / 2, th / 2, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill();
      // 下面一条进度：离断掉还有多久
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x0 + th * 0.4, y0 + th - 4, (tw - th * 0.8) * Math.max(0, 1 - (now - lastFire) / 2500), 3);
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, fs / 6); ctx.strokeStyle = '#3e1f00'; ctx.strokeText(txt, cx, y0 + th / 2); ctx.fillStyle = combo >= 10 ? '#ffd23f' : '#fff'; ctx.fillText(txt, cx, y0 + th / 2);
      ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
    }
    // 空投炸弹：从目标头顶上方 3 格处往下掉，越落越快
    const di = drop && dropImg ? dropImg[(now - drop.t0) / drop.dur < 0.2 ? 0 : (now - drop.t0) / drop.dur > 0.94 ? 3 : 1 + (Math.floor(now / 190) % 2)] : null;
    if (di?.complete && di.width) {
      const p = Math.min(1, (now - drop.t0) / drop.dur);
      const bh = c * 1.3; const bw = bh * di.width / di.height;
      for (const z of drop.targets) {
        if (z.dead) continue;
        const [bx, by] = zp(z, -c * 0.4);
        ctx.drawImage(di, bx - bw / 2, by - bh - c * 3 * (1 - p * p), bw, bh);
      }
    }
    for (const d of thDrop) { // 正在掉下来的箱子、炮弹
      const k = (now - d.t0) / d.fall; const im = themeF[0]; if (k < 0 || !im?.complete || !im.width) continue;
      const q = Math.max(0, 1 - k); const s = d.r * 2; const hh = s * im.height / im.width; ctx.save(); ctx.globalAlpha = Math.min(1, k * 5); ctx.translate(d.x + d.dx * q, d.y - d.h * q); if (ownFx) { ctx.rotate(Math.atan2(d.h, -d.dx)); if (d.dx > 0) ctx.scale(1, -1); } ctx.drawImage(im, -s / 2, -hh / 2, s, hh); ctx.restore();
    }
    for (let i = thFx.length - 1; i >= 0; i--) {
      const f = thFx[i]; const t = (now - f.t0) / f.dur; if (t >= 1) { thFx.splice(i, 1); continue; }
      const im = ownFx ? (theme === 'dino' ? ownFx.shot[1] : ownFx.hit[t < 0.45 ? 0 : 1]) : themeF[themeF.length > 1 ? fxFrame(4, t) : 0]; if (!im?.complete || !im.width) continue;
      const s = f.r * 2 * (themeF.length > 1 ? 1 : 0.6 + 0.5 * t); const hh = s * im.height / im.width;
      ctx.save(); ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3; ctx.translate(f.x, f.y); if (f.rot) ctx.rotate(f.rot); ctx.drawImage(im, -s / 2, -hh / 2, s, hh); ctx.restore();
    }
    for (const p of pops) {
      if (p.hit) { // 打中：先炸开、再散掉（0.36 秒）
        const t = p.t / 360; const im = t < 1 && ((!MOVES[p.hit].pic && (v3At('hit', t < 0.4 ? 0 : 1) || (!icy && fxReady('hit', t < 0.4 ? 0 : 1)))) || shotAt(p.hit, 'hit', t < 0.4 ? 0 : 1)); if (!im) continue;
        const bs = c * 0.95 * p.k * (0.85 + t * 0.25); ctx.globalAlpha = t < 0.6 ? 1 : (1 - t) / 0.4; ctx.drawImage(im, p.x - bs / 2, p.y - bs / 2, bs, bs); ctx.globalAlpha = 1;
      } else if (p.text) {
        ctx.font = `bold ${Math.round(c * 0.3)}px sans-serif`; ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(255,255,255,${1 - p.t / 500})`; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineJoin = 'round'; ctx.lineWidth = 3;
        ctx.strokeText(p.text, p.x, p.y - p.t / 20); ctx.fillText(p.text, p.x, p.y - p.t / 20);
      } else if (!icy && fxReady('hit')) {
        // 系列皮肤的命中闪光：边变大边淡掉
        const t = Math.min(1, p.t / 500); const bs = c * (0.62 + t * 0.35);
        ctx.globalAlpha = Math.max(0, 1 - t * t); ctx.drawImage(fxReady('hit', t < 0.45 ? 0 : 1) || fxReady('hit'), p.x - bs / 2, p.y - bs / 2, bs, bs); ctx.globalAlpha = 1;
      } else {
        ctx.beginPath(); ctx.fillStyle = `rgba(255,255,255,${1 - p.t / 500})`; ctx.arc(p.x, p.y, c * 0.08 + p.t / 16, 0, Math.PI * 2); ctx.fill();
      }
    }
    play?.veil(ctx, w, h); // 摄像头放大时，画布上给它让出地方
  }

  function star(c2, r) {
    c2.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 ? r * 0.45 : r;
      c2.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c2.closePath(); c2.fill(); c2.stroke();
  }

  function stopCamera() {
    play?.stop(); play = null;
  }
  function cleanup() {
    finished = true;
    stopCamera(); clearInterval(restTimer);
    cancelAnimationFrame(raf);
    stopMusic();
    window.removeEventListener('resize', resize);
    document.removeEventListener('keydown', onKey);
    try { speechSynthesis.cancel(); } catch { /* ignore */ }
    document.body.style.overflow = '';
    delete document.body.dataset.exercising;
    root.remove();
  }

  // 键盘：1 开合跳 2 深蹲 3 举手；困难 / 噩梦的新关卡按路的顺序（手动模式，方便在电脑上玩）
  const keyMap = lv.mode ? Object.fromEntries(laneMoves.map((mv, i) => [`Digit${i + 1}`, mv])) : { Digit1: 'jack', Digit2: 'squat', Digit3: 'arms' };
  function onKey(e) {
    if (!manual) return;
    const mv = keyMap[e.code];
    if (mv && lv.moves.includes(mv)) { e.preventDefault(); fire(mv); }
  }
  document.addEventListener('keydown', onKey);
  $('#adv-moves').addEventListener('click', (e) => {
    const b = e.target.closest('[data-move]');
    if (b && manual) fire(b.dataset.move);
  });
  $('#adv-quit').onclick = () => {
    if (!manual && !finished && total() > 0) S.finishAdventure(lv.id, 0, reps, mode, mp, false);
    cleanup();
  };

  function countdown() {
    if (finished) return;
    let n = 3;
    setCue(String(n), 'count'); sfx.tap(); camSay('n3', { now: true });
    const t = setInterval(() => {
      if (finished) { clearInterval(t); return; }
      n--;
      if (n > 0) { setCue(String(n), 'count'); sfx.tap(); camSay(`n${n}`, { now: true }); return; }
      clearInterval(t);
      setCue('开始！', 'count go'); sfx.win(); camSay('go', { now: true });
      setTimeout(() => { if (!finished && cue.classList.contains('count')) setCue(''); }, 700);
      counting = true; paused = !!play?.lost; play?.begin();
      // 江湖：开局一道剑气，直接少一只怪物
      if (perk.skill === 'quest' && queue.length > 1) {
        spawn(queue.shift());
        sweep = { t0: performance.now() + 250, dur: 900, target: zombies[zombies.length - 1] };
        sfx.shoot(); speak('剑气！');
      }
      lastSpawn = performance.now() - sc.gap + 600;
      startBgm(bgmFor('world', lv.world)); // 12-13：每个世界自己的背景音乐
    }, 1000);
  }

  function startCamera() {
    const shut = () => { overlay.hidden = true; overlay.innerHTML = ''; overlay.onclick = null; };
    camHint = '';
    play = playCam(root, {
      moves: lv.moves, coach: lv.moves.length === 1, target: Infinity, lenient: lv.world === 'day' && lv.n <= 3,
      on: {
        step: (t, sub) => { if (!t) { shut(); return; } overlay.hidden = false; overlay.innerHTML = stepHtml(t, sub); overlay.onclick = (e) => { if (e.target.closest('[data-a="quit"]')) $('#adv-quit').click(); }; },
        ready: countdown,
        active: () => counting && !finished,
        rep: fire,
        want: () => nowMv,
        hint: (t) => { camHint = t; if (t) { if (!counting || performance.now() > tipUntil) setCue(t, 'small'); } else if (cue.classList.contains('small')) setCue(''); },
        lost: (t) => { camHint = ''; paused = true; setCue(t, 'warn'); },
        back: () => { paused = false; if (cue.classList.contains('warn') && performance.now() > tipUntil) setCue(''); },
        layout: resize,
        fail: (html) => {
          paused = true; overlay.hidden = false; overlay.innerHTML = html;
          overlay.onclick = (e) => {
            const a = e.target.closest('button')?.dataset.a; if (!a) return;
            if (a === 'quit') $('#adv-quit').click(); if (a === 'retry') play.open(); if (a === 'fix') play.fix();
            if (a === 'manual') { if (total() > 0) S.finishAdventure(lv.id, 0, reps, mode, mp, false); cleanup(); runLevel(lv, { manual: true, mode, sealed }); }
          };
        },
      },
    });
    play.open();
  }

  drawHearts();
  drawLeft();
  raf = requestAnimationFrame(frame);
  if (manual) {
    setCue(window.matchMedia('(pointer: fine)').matches ? '点下面的按钮，或按键盘 1 / 2 / 3' : '做一个动作，就点一下对应的按钮', 'small');
    camWarm(); setTimeout(countdown, 1200);
  } else {
    startCamera();
  }
}
