// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, Image, requestAnimationFrame, cancelAnimationFrame, performance, speechSynthesis, SpeechSynthesisUtterance } from '../../dom/globals.js';
// 运动关卡：摄像头识别动作（MediaPipe Pose，全部在本机运行，画面不上传不保存）
// 流程：站好位置 → 3、2、1 → 每做一次动作发射一颗豆子 → 打退一波怪物 → 拿阳光

import { watchImg } from '../../web/loading.js';
import { EXERCISES, BADGES, exerciseTier } from '../../web/data.js';
import * as S from '../../web/store.js';
import { plantSvg, plantImage, plantImageB, zombieSvg, zombieImage, sunSvg, medalSvg, uiIcon, poseHtml, moodHtml } from '../../web/art.js';
import { resultPanel } from '../../web/kit.js';
import { drawHouse } from '../../web/scene.js';
import { drawHpBar } from './hpbar.js';
import { initFeel, advance, hitFeel, pose, deathPose, whiteOf, shadowAt, footPad, drawBent, DIE_MS } from '../../web/feel.js';
import { foePosed, foePose, foeDown, foeUrls, plantPose, plantUrls, still as poseStill } from './foe-pose.js';
import { sfx, startMusic, stopMusic } from '../../web/sound.js';
import { toast, askPin } from '../../web/app.js';
import { canCamera, canManual, isMini } from '../../web/platform.js';
import { camParts, playCam, stepHtml, padTile } from './camplay.js';
import { camSay, camWarm } from './camsay.js';

// 开场倒数 3、2、1、开始！（2026-12-09 重做：以前是一个大字压在空地上，像山寨）
// 数字放进木头藤蔓圆环（ui/frame_ring30），下面挂牌写「准备」；「开始！」写在红色缎带（ui/ribbon）上。
// 每次换数字切换 cd-a / cd-b 两份一样的动画，才能从头再弹一次（小程序里也一样）
let countFlip = false;
const CD_SIGN = { 3: '准备', 2: '站好', 1: '要来了' };
export function countCueHtml(text) {
  if (!/^\d$/.test(text)) return `<span class="cd-go"><img src="/sprites/ui/ribbon.webp" alt="" draggable="false"><b>${text}</b></span>`;
  return `<span class="cd-ring"><i class="cd-disc"></i><img src="/sprites/ui/frame_ring30.webp" alt="" draggable="false"><b class="cd-n">${text}</b><em class="cd-sign">${CD_SIGN[text] || '准备'}</em></span>`;
}

const ZOMBIE_KINDS = {
  jack: ['sneak_game', 'hw_missed', 'talk_back'],
  squat: ['hw_missed', 'lie', 'criticized'],
  mini: ['hw_missed'],
};
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function speak(text) {
  try {
    speechSynthesis.cancel();
    speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { lang: 'zh-CN', rate: 1.05 }));
  } catch { /* 不支持语音就算了 */ }
}

// ---------- 游戏画面 ----------

function makeGame(canvas, tier, kinds, { onAllDown, onHalf, tapBar = () => false, veil }) {
  const ctx = canvas.getContext('2d');
  const lanes = 3;
  let shotAt = -1e9; let shotLane = 0; // 刚开火：那一路的植物换成出招图
  const plantImg = plantImage('pea', 200); const plantImgB = plantImageB('pea');
  // 底图：竖屏、横屏各一张训练场（12-24）；没加载好时画格子
  const houseImg = watchImg(Object.assign(new Image(), { src: '/sprites/adventure/house_day.webp' }));
  const lawnImg = { tall: watchImg(Object.assign(new Image(), { src: '/sprites/adventure/train_tall.webp' })), wide: watchImg(Object.assign(new Image(), { src: '/sprites/adventure/train_wide.webp' })) };
  const zImgs = Object.fromEntries(kinds.map((k) => [k, zombieImage(k, 200)])); const zImgsB = Object.fromEntries(kinds.map((k) => [k, zombieImage(k, 200, true)]));
  const BEAN = '/sprites/battle/fx_bean_v2.webp'; // 打出去的豆子（头朝右）
  // 一格格的动作图（foe-pose.js）：这一局的几种怪、豌豆的每一格；哪张没下好就画原来那张
  const pics = {}; for (const u of [...kinds.flatMap(foeUrls), ...plantUrls('pea'), BEAN]) pics[u] = watchImg(Object.assign(new Image(), { src: u }));
  const pic = (u) => { const i = u && pics[u]; return i && i.complete && i.width > 0 ? i : null; };
  const allIn = {}; const posed = (k) => foePosed(k) && (allIn[k] ||= foeUrls(k).every(pic));
  const zombies = [];
  const peas = [];
  const pops = [];
  let spawned = 0;
  let killed = 0;
  let halfFired = false;
  let lastSpawn = 0;
  let paused = true;
  let w = 0; let h = 0; let stops = false;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = r.width * dpr; canvas.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    w = r.width; h = r.height;
    stops = canvas.parentNode.getBoundingClientRect().bottom - r.bottom > 20; // 画布已经停在按钮、操作台上面：底下不用再留
  };
  resize();
  window.addEventListener('resize', resize);

  // 草坪从顶上铺下来（12-23 起摄像头小窗在底下的操作台里）；手动计数时底部留一条给「做了一个」大按钮
  const portrait = () => h > w;
  const top = () => 0;
  const bottom = () => (portrait() && !stops ? (tapBar() ? 112 : 96) : 0);
  // 竖屏（12-24）：和冒险一样从上往下走，用满整个画面。z.x、p.x 都是「离家多远」，画的时候用 P() 换成画面坐标
  const fieldH = () => h - top() - bottom();
  // 横屏三条道也对准图上的白线（道宽是图高的 0.232，中线在 0.264、0.496、0.728）
  const wideH = () => Math.max(h, (w * 720) / 1280);
  const laneH = () => (portrait() ? fieldH() / lanes : wideH() * 0.232);
  const laneY = (i) => (portrait() ? top() + laneH() * (i + 0.5) : h / 2 + (0.264 + i * 0.232 - 0.5) * wideH());
  const cell = () => (portrait() ? Math.min(w * 0.3, fieldH() / 5.2) : Math.min(laneH(), w / 6) * 0.9);
  const plantX = () => (portrait() ? w * 0.15 + cell() * 0.5 : cell() * 0.9);
  const LANE = [0.26, 0.5, 0.74]; // 训练场图上三条道的中线
  const laneX = (i) => w / 2 + (LANE[i] - 0.5) * Math.max(w, (h * 720) / 1280);
  const P = (a, lane, dy = 0) => (portrait() ? [laneX(lane), fieldH() - a + dy] : [a, laneY(lane) + dy]);
  const houseLine = () => plantX() + cell() * 0.9;

  function spawn() {
    if (spawned >= tier.zombies) return;
    spawned++;
    sfx.groan();
    lastSpawn = performance.now();
    zombies.push({
      lane: Math.floor(Math.random() * lanes),
      x: (portrait() ? fieldH() : w) + cell() * 0.5,
      hp: tier.hp, maxHp: tier.hp, incoming: 0,
      kind: kinds[spawned % kinds.length],
      speed: 0.012 + Math.random() * 0.008,
      flash: 0, dead: false, fall: 0,
    });
    const z = zombies[zombies.length - 1]; initFeel(z, 'walk'); if (posed(z.kind)) z.g = poseStill(z.g); // 步子画在图里了，不再另外压扁、摇摆
    z.x0 = z.x;
  }

  function fire() {
    let target = zombies.filter((z) => !z.dead && z.hp - z.incoming > 0).sort((a, b) => a.x - b.x)[0];
    if (!target) { spawn(); target = zombies[zombies.length - 1]; }
    if (!target || target.dead || target.hp - target.incoming <= 0) return;
    target.incoming++;
    shotAt = performance.now(); shotLane = target.lane;
    peas.push({ lane: target.lane, x: plantX() + cell() * 0.45, target });
    sfx.shoot();
  }

  // 横屏（网页版平板、电脑）：草坪从左到右
  function drawWide(c) {
    const bgI = lawnImg.wide;
    if (bgI.complete && bgI.width > 0) { const sc = Math.max(w / bgI.width, h / bgI.height); const sw = w / sc; const sh = h / sc; ctx.drawImage(bgI, (bgI.width - sw) / 2, (bgI.height - sh) / 2, sw, sh, 0, 0, w, h); return; }
    const lh = laneH(); ctx.fillStyle = '#7fc45b'; ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < lanes; r++) for (let k = 0; k < Math.ceil(w / c); k++) { ctx.fillStyle = (r + k) % 2 ? '#7fc45b' : '#8fd16a'; ctx.fillRect(k * c, laneY(r) - lh / 2, c + 1, lh + 1); }
  }

  let last = performance.now();
  let raf = 0;
  function frame(now) {
    const dt = Math.min(200, now - last); last = now;
    const c = cell();
    // 场地还没有尺寸（刚创建、被隐藏）：这一帧先不算不画，免得按 0 大小的格子无限循环
    if (!(c > 0) || !(w > 0)) { raf = requestAnimationFrame(frame); return; }
    if (!paused) {
      // 自动补怪物：屏幕上活着的少于 2 只，或者隔 6 秒
      const alive = zombies.filter((z) => !z.dead).length;
      if (spawned < tier.zombies && (alive < 2 || now - lastSpawn > 6000) && now - lastSpawn > 1200) spawn();
      for (const z of zombies) {
        if (z.dead) continue;
        z.x = Math.max(houseLine(), z.x - (z.speed * c * dt * advance(z, dt).mul) / 16);
        // 走到家门口就开始啃
        if (z.x <= houseLine() && now - (z.lastChomp || 0) > 1200) { z.lastChomp = now; sfx.chomp(); }
      }
    }
    for (const z of zombies) {
      if (z.dead) z.fall = Math.min(1, z.fall + dt / DIE_MS.mob);
      z.flash = Math.max(0, z.flash - dt);
    }
    for (const p of peas) {
      p.x += c * 0.012 * dt;
      if (!p.done && p.x >= p.target.x - c * 0.25) {
        p.done = true;
        const z = p.target;
        z.hp--; z.incoming--; z.flash = 120; hitFeel(z, now, 0.65, c * 0.09);
        { const [px, py] = P(p.x, p.lane, -c * 0.1); pops.push({ x: px, y: py, t: 0 }); }
        sfx.hit();
        if (z.hp <= 0 && !z.dead) {
          z.dead = true; killed++; sfx.zombieDown();
          if (killed >= tier.zombies) setTimeout(onAllDown, 700);
          else if (!halfFired && tier.zombies >= 4 && killed >= Math.ceil(tier.zombies / 2)) { halfFired = true; onHalf?.(); }
        }
      }
    }
    for (let i = peas.length - 1; i >= 0; i--) if (peas[i].done) peas.splice(i, 1);
    for (const p of pops) p.t += dt;
    while (pops.length && pops[0].t > 300) pops.shift();

    ctx.clearRect(0, 0, w, h);
    if (portrait()) {
      const bgI = lawnImg.tall; const ok = bgI.complete && bgI.width > 0;
      if (ok) { const sc = Math.max(w / bgI.width, h / bgI.height); const sw = w / sc; const sh = h / sc; ctx.drawImage(bgI, (bgI.width - sw) / 2, (bgI.height - sh) / 2, sw, sh, 0, 0, w, h); } else { ctx.fillStyle = '#8fd16a'; ctx.fillRect(0, 0, w, h); }
      if (houseImg.complete && houseImg.width > 0) drawHouse(ctx, houseImg, w, fieldH(), w * 0.2);
    } else drawWide(c);
    const still = reducedMotion.matches;
    for (let r = 0; r < lanes; r++) {
      const bob = still ? 0 : Math.sin(now / 300 + r) * 3;
      if (plantImg.complete) { const [px, py] = P(plantX(), r); const pq = r === shotLane ? performance.now() - shotAt : 1e9; const pb = pq < 400 ? pic(plantUrls('pea')[plantPose('pea', null, pq, 0, false)]) || (pq < 300 && plantImgB?.complete && plantImgB.width > 0 ? plantImgB : null) : pic(plantUrls('pea')[0]); const im = pb || plantImg; const pw = c * 0.9 * (pb ? pb.width / plantImg.width : 1); ctx.drawImage(im, px - pw / 2, py + c * 0.265 + bob - pw * 0.85, pw, pw); }
    }
    for (const p of peas) {
      const bi = pic(BEAN); if (bi) { const [bx, by] = P(p.x, p.lane, -c * 0.12); const bs = c * 0.5; ctx.save(); ctx.translate(bx, by); if (portrait()) ctx.rotate(-Math.PI / 2); ctx.drawImage(bi, -bs * 0.62, -bs / 2, bs, bs); ctx.restore(); continue; }
      ctx.beginPath();
      ctx.fillStyle = '#7ed957'; ctx.strokeStyle = '#2f7a2a'; ctx.lineWidth = 3;
      ctx.arc(...P(p.x, p.lane, -c * 0.12), c * 0.11, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    for (const z of portrait() ? [...zombies].sort((a, b) => b.x - a.x) : zombies) {
      if (z.dead && z.fall >= 1) continue;
      const imA = zImgs[z.kind]; const imB = zImgsB[z.kind]; const nearHome = !z.dead && z.x - plantX() < c * 0.9; // 快到家门口：扑过来的样子
      const fp = posed(z.kind) ? foePose(z.kind, z, now, { moving: !paused && !z.dead && z.x > houseLine(), d: z.x0 - z.x, iw: c, act: z.x <= houseLine() && now - (z.lastChomp || 0) < 420 }) : null;
      const img = fp ? pics[fp.u] : nearHome && imB?.complete && imB.width > 0 ? imB : imA; const iw = img === imA || !(imA.width > 0) ? c : (c * img.width) / imA.width;
      // 步子、挨打往后退、倒下：和冒险同一套（feel.js）
      const ps = still ? { dy: 0, sx: 1, sy: 1, rot: 0, back: 0, shadow: 1 } : pose(z, now, !paused && !z.dead); const dp = z.dead ? deathPose(z.fall) : null; if (fp && dp) foeDown(dp, z.fall);
      const [zx, y] = P(z.x + ps.back + (dp ? dp.back * c * 0.7 : 0), z.lane);
      shadowAt(ctx, zx, y + c * (0.43 - footPad(imA)), c * 0.3, (dp ? dp.alpha : 1) * ps.shadow);
      ctx.save();
      ctx.translate(zx, y + c * 0.45);
      if (dp) { ctx.translate(0, -dp.up * c); ctx.rotate((portrait() ? -1 : 1) * dp.rot); ctx.scale(dp.sx, dp.sy); ctx.globalAlpha = dp.alpha; }
      else { ctx.translate(0, ps.dy * c); ctx.rotate(ps.rot); ctx.scale(ps.sx, ps.sy); }
      let bend = 0; if (fp && !dp) { const pin = portrait() ? 0 : -fp.off; ctx.scale(1, fp.sy); ctx.translate(pin, 0); bend = -pin * 1.6 + (ps.hitBend || 0) * c; } // 踩着地的脚钉住（竖屏是往下走的，不用）
      if (img.complete) drawBent(ctx, img, -iw / 2, -c * 0.15 - iw * 0.85, iw, iw, bend, 0, 0.85);
      if (z.flash > 0 && !z.dead) { const wt = whiteOf(img); if (wt) { ctx.globalAlpha = Math.min(1, z.flash / 120) * 0.8; drawBent(ctx, wt, -iw / 2, -c * 0.15 - iw * 0.85, iw, iw, bend, 0, 0.85); } }
      ctx.restore();
      if (!z.dead) {
        if (y > 0) drawHpBar(ctx, zx, Math.max(4, y - c * 0.72), c * 0.66, 15, z.hp / z.maxHp, false);
      }
    }
    for (const p of pops) {
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${1 - p.t / 300})`;
      ctx.arc(p.x, p.y, c * 0.08 + p.t / 12, 0, Math.PI * 2);
      ctx.fill();
    }
    veil?.(ctx, w, h);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    fire,
    pause() { paused = true; },
    resume() { paused = false; lastSpawn = performance.now() - 1200; },
    resize, stop() { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); },
  };
}

// 下一枚运动勋章：勋章图 + 还差多少次 + 进度条
function nextBadgeHtml(mode) {
  const d = S.derive();
  const b = BADGES.find((x) => x.goal && !d.badges.includes(x.key) && x.desc.includes(mode === 'squat' ? '深蹲' : '开合跳'));
  if (!b) return '';
  const [cur, goal] = b.goal(d.stats);
  return `<div class="ex-nb">${medalSvg(b, false, 58)}<span class="ex-nb-t"><small>下一枚勋章</small><b>${b.name}</b><span class="ex-nb-bar"><i style="width:${Math.min(100, Math.round((cur / goal) * 100))}%"></i></span><small>还差 ${goal - cur} 次</small></span></div>`;
}

// ---------- 关卡流程 ----------

export function startExercise(mode) {
  const ex = EXERCISES[mode];
  const counterMode = ex.counter || mode;
  const d0 = S.derive();
  const tier = exerciseTier(mode, { jack: d0.jackTotal, squat: d0.squatTotal });
  const target = tier.reps;
  const rewardable = d0.todayCount(mode) < ex.max;
  const kinds = ZOMBIE_KINDS[mode];
  let reps = 0;
  let manual = false;
  let counting = false;
  let finished = false;
  let resting = false;
  let play = null; // 摄像头流程（camplay.js）
  let tip = ''; // 摄像头给的提示
  let camReps = 0; // 摄像头数过的次数：中途改成手动计数也要算进徽章
  let cdTimer = 0;
  let restTimer = null;

  document.body.dataset.exercising = '1';
  const root = document.createElement('div');
  root.className = 'arena ex-arena';
  root.innerHTML = `
    <div class="arena-top">
      <button class="cp-back top-back ic" id="ex-quit" aria-label="退出">${uiIcon('back', 40)}</button>
      ${mode === 'mini' ? '<img class="ex-clock" src="/sprites/adventure/clock_wake.webp" alt="" draggable="false">' : ''}
      <div class="arena-title"><div class="bt-tname" style="font-weight:900;font-size:18px">${ex.label}</div><div class="bt-wave" style="font-size:14px" id="ex-sub">${tier.name ? `${tier.name}档 · ` : ''}${ex.hint}</div></div>
      <span class="spacer"></span>
      <div class="count"><span id="ex-reps">0</span><small> / ${target}</small></div>
    </div>
    <div class="arena-main">
      <canvas class="game"></canvas>
      <div class="arena-cue" id="ex-cue" hidden></div>
      <div class="cam-box" hidden><video playsinline muted></video><canvas class="skel"></canvas></div>
      ${camParts()}
      <div class="cam-pad n1">${padTile(counterMode === 'squat' ? 'squat' : 'jack', ex.label.replace('关卡', ''), 'ex-pad-n', `/ ${target}`)}</div>
      <div class="arena-overlay" id="ex-overlay"></div>
    </div>`;
  document.body.append(root);
  document.body.style.overflow = 'hidden';

  const $ = (s) => root.querySelector(s);
  const overlay = $('#ex-overlay');
  const cue = $('#ex-cue');
  const setCue = (text, kind = '') => {
    cue.hidden = !text;
    if (/\bcount\b/.test(kind)) cue.innerHTML = countCueHtml(text); else cue.textContent = text || '';
    cue.className = `arena-cue ${kind}${(text || '').length > 13 ? ' long' : ''}${/\bcount\b/.test(kind) ? ` cd-${(countFlip = !countFlip) ? 'a' : 'b'}` : ''}`;
  };

  // 数的时候的提示（跳！收回来！）：竖屏写在操作台的次数下面，不挡战场；横屏还是写在上面
  const padName = ex.label.replace('关卡', '');
  function hintTo(t) {
    const pad = counting && $('.arena-main').classList.contains('cam-on'); $('.cam-pad .cam-l').textContent = (pad && t) || padName;
    if (!pad) setCue(t, 'small'); else if (!resting) setCue('');
  }
  function stopCamera() {
    play?.stop(); play = null;
  }

  function cleanup() {
    finished = true;
    stopCamera();
    clearInterval(restTimer);
    game.stop();
    try { speechSynthesis.cancel(); } catch { /* ignore */ }
    document.removeEventListener('keydown', onKey);
    document.body.style.overflow = '';
    stopMusic();
    delete document.body.dataset.exercising;
    root.remove();
  }

  function onRep() {
    if (finished || !counting || resting || reps >= target) return;
    reps++;
    $('#ex-reps').textContent = reps; $('#ex-pad-n').textContent = reps;
    sfx.rep();
    game.fire();
    if (target - reps === 5 && target >= 15) camSay('left5', { now: true });
  }

  function onKey(e) {
    if (manual && counting && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); onRep(); }
  }
  document.addEventListener('keydown', onKey);

  // 中途休息：打倒一半怪物后喘口气
  function rest() {
    resting = true; tip = '';
    $('.cam-pad .cam-l').textContent = '休息一下';
    game.pause();
    let left = 10;
    // 一圈十个点，过一秒灭一个；小人在中间喝水
    cue.hidden = false; cue.className = 'arena-cue count rest';
    cue.innerHTML = `<img class="rest-bg" data-fill="cover" src="/sprites/adventure/train_tall.webp" alt="" draggable="false"><span class="rest-in"><span class="rest-ring">${Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; return `<i class="rest-dot on" style="left:${(50 + 46 * Math.cos(a)).toFixed(1)}%;top:${(50 + 46 * Math.sin(a)).toFixed(1)}%"></i>`; }).join('')}${moodHtml(1, S.genderOf())}</span><b class="rest-t">喝口水，歇一歇</b><span class="rest-n"><b id="ex-rest">${left}</b> 秒后继续</span></span>`;
    const dots = cue.querySelectorAll('.rest-dot'); const nEl = cue.querySelector('#ex-rest');
    camSay('rest', { now: true });
    restTimer = setInterval(() => {
      left--;
      if (left <= 3 && left > 0) sfx.tap();
      nEl.textContent = Math.max(0, left); dots[9 - left]?.classList.remove('on');
      if (left <= 0) {
        clearInterval(restTimer);
        resting = false;
        setCue('');
        if (!play?.lost) game.resume();
        camSay('again', { now: true });
      }
    }, 1000);
  }

  const game = makeGame($('canvas.game'), tier, kinds, { onAllDown: win, onHalf: rest, tapBar: () => manual, veil: (c, w, h) => play?.veil(c, w, h) });

  function countdown(then) {
    clearInterval(cdTimer);
    let n = 3;
    setCue(String(n), 'count');
    sfx.tap();
    camSay('n3', { now: true });
    const t = cdTimer = setInterval(() => {
      if (finished) { clearInterval(t); return; }
      n--;
      if (n > 0) { setCue(String(n), 'count'); sfx.tap(); camSay(`n${n}`, { now: true }); return; }
      clearInterval(t);
      setCue('开始！', 'count go');
      sfx.win();
      camSay('go', { now: true });
      setTimeout(() => { if (!finished && cue.classList.contains('count')) { setCue(''); hintTo(tip); } }, 700); // 「开始！」亮完，接着给第一句提示
      counting = true; play?.begin();
      startMusic();
      if (!play?.lost) game.resume();
      then?.();
    }, 1000);
  }

  async function win() {
    if (finished) return;
    finished = true;
    counting = false;
    stopCamera();
    let result = 'practice';
    if (manual) {
      // 手动计数：家长确认才算，可以稍后确认
      if (rewardable) {
        const r = await askPin({ title: '确认孩子真的做完了', sub: `${ex.label} ${reps} 次`, allowLater: true });
        if (r === true) { S.finishExercise(mode, reps, tier.sun); result = 'paid'; } else if (r === 'later') { S.finishExercise(mode, reps, tier.sun, { pending: true }); result = 'pending'; } else result = 'none';
      } else result = 'none';
      if (result === 'none' && camReps) S.recordReps(mode, camReps);
    } else if (rewardable) {
      S.finishExercise(mode, reps, tier.sun);
      result = 'paid';
    } else {
      S.recordReps(mode, reps);
    }
    sfx.win();
    camSay('done', { now: true });
    const tip = { pending: '已经记下，等爸爸妈妈确认后就能拿到阳光', practice: '今天的阳光已经拿满了，次数照样算进勋章', none: '下次请爸爸妈妈在旁边确认，就能拿阳光' }[result];
    // 手动计数模式下遮罩层被设成了「点击穿透」，结算前要恢复，否则按钮点不到
    overlay.hidden = false;
    overlay.style.background = '';
    overlay.style.placeItems = '';
    overlay.style.pointerEvents = '';
    overlay.innerHTML = resultPanel({
      won: true, top: moodHtml(2, S.genderOf()), title: '怪物全被打跑了！',
      sub: `${counterMode === 'squat' ? '深蹲' : '开合跳'} ${reps} 次`,
      rewards: result === 'paid' ? [{ html: `${sunSvg(22)} +${tier.sun}` }] : [],
      extra: result === 'none' ? '' : nextBadgeHtml(counterMode === 'squat' ? 'squat' : 'jack'), extraCls: 'plain', tip,
      btns: [{ label: '再来一波', a: 'again' }, { label: '回花园', a: 'home' }],
    });
    overlay.onclick = (e) => {
      const a = e.target.closest('button')?.dataset.a;
      if (!a) return;
      cleanup();
      if (a === 'again') startExercise(mode);
    };
  }

  $('#ex-quit').onclick = () => {
    const done = manual ? camReps : reps;
    const wasManual = manual && !camReps;
    if (!finished && done > 0) S.recordReps(mode, done);
    const any = reps > 0; cleanup();
    if (any) toast(wasManual ? '手动计数要家长确认，这次没记下' : `做了 ${done} 次，已经算进徽章了！休息好再来 💪`);
  };

  function startManual() {
    camReps = reps; clearInterval(restTimer); clearInterval(cdTimer); resting = false; tip = '';
    manual = true;
    overlay.hidden = false;
    overlay.style.background = 'transparent';
    overlay.style.placeItems = 'end center';
    overlay.style.pointerEvents = 'none';
    // 底部一条大按钮：做完一个拍一下；有键盘的电脑上提示也能按空格
    camWarm();
    const kb = window.matchMedia('(pointer: fine)').matches;
    overlay.innerHTML = `<button class="btn ex-tap" id="ex-tap">做了一个！</button>`;
    overlay.querySelector('#ex-tap').onclick = onRep;
    $('#ex-sub').textContent = `手动计数${kb ? '（也可以按空格）' : ''} · 做完要爸爸妈妈确认才加阳光`;
    countdown();
  }

  function startCamera() {
    stopCamera();
    play = playCam(root, {
      moves: [counterMode], coach: true, lenient: tier.lenient, target, mute: (n) => target >= 15 && target - n === 5, // 那时说「还剩五个」
      on: {
        step: (t, sub) => { if (!t) { overlay.hidden = true; overlay.onclick = null; return; } overlay.hidden = false; overlay.innerHTML = stepHtml(t, sub); overlay.onclick = (e) => { if (e.target.closest('[data-a="quit"]')) $('#ex-quit').click(); }; },
        ready: () => countdown(),
        active: () => counting && !resting && !finished,
        rep: onRep,
        hint: (t) => { tip = t; if (cue.hidden || !cue.classList.contains('count')) hintTo(t); },
        lost: (t) => { tip = ''; game.pause(); setCue(t, 'warn'); },
        back: () => { game.resume(); setCue(''); },
        layout: () => game.resize(),
        fail: (html) => {
          game.pause(); overlay.hidden = false; overlay.innerHTML = html;
          overlay.onclick = (e) => {
            const a = e.target.closest('button')?.dataset.a; if (!a) return;
            if (a === 'quit') $('#ex-quit').click(); if (a === 'retry') play.open(); if (a === 'fix') play.fix();
            if (a === 'manual') { overlay.onclick = null; counting = false; stopCamera(); startManual(); }
          };
        },
      },
    });
    play.open();
  }

  // 开始前（12-24）：整页是训练场，小园丁慢慢示范，做到哪一步亮哪个词；怎么站用三格图，头几次自动摆出来，以后点「怎么站」看
  const words = counterMode === 'squat' ? ['蹲下去', '站起来'] : ['跳开，手举高', '收回来'];
  const guideOn = canCamera && d0.jackTotal + d0.squatTotal < 45;
  const wide = window.innerWidth > window.innerHeight;
  overlay.classList.add('exi-on');
  overlay.innerHTML = `
    <div class="panel exi ${guideOn ? 'gd' : ''}">
      <img class="exi-bg" data-fill="cover" src="/sprites/adventure/train_${wide ? 'wide' : 'tall'}.webp" alt="" draggable="false">
      <div class="exi-top"><span class="exi-chip">${zombieSvg(kinds[0], 34)}<b>${tier.zombies}</b> 只怪物，${counterMode === 'jack' ? '跳' : '蹲'} <b>${target}</b> 下打光</span>${canCamera ? '<button class="exi-q" data-a="how">怎么站</button>' : ''}</div>
      <div class="exi-stage"><span class="exi-man">${poseHtml(counterMode === 'squat' ? 'squat' : 'jack', S.genderOf())}</span>
        <div class="exi-words ${counterMode === 'squat' ? 'sq' : ''}"><b class="exi-w1">${words[0]}</b><b class="exi-w2">${words[1]}</b></div></div>
      ${canCamera ? `<div class="exi-guide"><img src="/sprites/hall1/guide_stand.webp" alt="" draggable="false"><div class="exi-gt"><span>${isMini ? '手机竖着立好' : '平板立好'}</span><span>退后两大步</span><span>全身进画面</span></div></div>` : canManual ? '' : '<div class="exi-no">要用摄像头数动作，请用手机打开小程序</div>'}
      <div class="exi-foot">
        ${canCamera ? `${canManual ? '<button class="btn ghost" data-a="manual">手动计数</button>' : ''}<button class="btn big exi-go" data-a="cam">开始！</button>` : canManual ? '<button class="btn big exi-go" data-a="manual">开始！</button>' : '<button class="btn" data-a="quit">知道了</button>'}
        <span class="exi-sun">${rewardable ? `${sunSvg(26)}<b>+${tier.sun}</b>` : '<small>阳光拿满了<br>这波是练习</small>'}</span>
      </div>
    </div>`;
  overlay.onclick = (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'how') { overlay.querySelector('.exi').classList.toggle('gd'); return; }
    if (a === 'cam' || a === 'manual') { overlay.onclick = null; overlay.classList.remove('exi-on'); if (a === 'cam') startCamera(); else startManual(); }
    if (a === 'quit') $('#ex-quit').click();
  };
}
