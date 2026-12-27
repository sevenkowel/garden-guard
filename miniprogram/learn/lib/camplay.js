// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, location, performance } from '../../dom/globals.js';
// 摄像头运动的共用流程（2026-12-23，冒险和日常运动都用；网页版、小程序一样）：
// 打开 → 全身站好 → 游戏自己倒数 → 数动作 → 看不见超过 1 秒就暂停 → 回来接着玩；打不开时说清楚（网页版还可以改手动）
// 竖屏时摄像头画面跟着阶段变大变小（12-23 第二版，孩子站在 2 米外看不清小画面）：
//   big   开始前：铺满宽度，看得清自己站好没有；提示和 3、2、1 在它下面，战场先不画
//   small 玩的时候：缩进底下的操作台（.cam-pad）左边，右边是动作图和次数；战场不用再给它让地方
//   lost  走出画面：放大到战场中间，战场变暗
// 画布可能盖在摄像头上面，big、lost 时画布上要挖个洞：游戏每帧画完调一次 veil()
import { makeCam } from './cam.js';
import { makeCounter, makeMultiCounter, fullBody, headroom, HANDS } from './pose.js';
import { camSay, camWarm, sayMs } from './camsay.js';
import { makeCoach, coachKeys, introOf } from './camcoach.js';
import { isMini, canManual } from '../../web/platform.js';
import { sfx } from '../../web/sound.js';
import { poseHtml, moodHtml } from '../../web/art.js';
import { genderOf } from '../../web/store.js';
import { esc } from '../../web/app.js';

// 底下操作台多高（H 是战场加操作台一共多高）
export const camPad = (H) => Math.round(Math.max(112, Math.min(138, H * 0.2)));
// 摄像头画面放哪儿（ar 是画面的宽 ÷ 高）
export function camBox(mode, W, H, ar) {
  const pad = camPad(H); let w; let h;
  if (mode === 'small') { h = pad - 24; w = h * ar; if (w > W * 0.4) { w = W * 0.4; h = w / ar; } return { left: 10, top: Math.round(H - pad + (pad - h) / 2), width: Math.round(w), height: Math.round(h) }; }
  const tall = mode === 'big' ? H - 10 - Math.max(170, H * 0.3) : (H - pad) * 0.66;
  w = Math.min(mode === 'big' ? W - 24 : W * 0.76, tall * ar); h = w / ar;
  return { left: Math.round((W - w) / 2), top: Math.round(mode === 'big' ? 10 : 10 + (H - pad - 10 - h) * 0.3), width: Math.round(w), height: Math.round(h) };
}
// 提示 → [说哪一句, 画面里压的几个字]
const SAY = {
  '往后退，让全身进画面': 'back', '再退后一点，脚也要看得见': 'feet', '再远一点，手也要进画面': 'reach', '看到你了，站好别动': 'seen',
  '看不见你啦！退后一点': 'lost', '两只手都要在画面里': 'hands', '两只手也要在画面里': 'hands', '画面断了，等一等': 'cut', '手机有点慢，动作做慢一点': 'slow',
};
const TIP = { lost: '退后一点', hands: '手伸进来' };

// moves：要数哪几种动作；coach：只有一种动作时一直提示下一步（日常运动）；on：
//   step(文字, 小字) 正在打开（空 = 好了，收起遮罩；面板里的「退出」data-a=quit 由游戏自己接）；ready() 站好了，该倒数了（倒数完要调 begin()）；active() 现在算不算数；
//   rep(动作)；hint(提示)；lost(提示) 看不见了要暂停（空 = 画面里已经写了，不用再提示）；back() 又看见了；fail(面板 html) 打不开；layout() 战场大小变了
//   want() 现在该做哪个动作（几种动作混着时给，教练只提醒这一种）
// target、mute：语音教练要知道做几个、哪几个不报数（那时有别的话要说）
export function playCam(root, { moves, coach = false, lenient = false, target = 0, mute = null, on }) {
  const main = root.querySelector('.arena-main'); const gaps = []; let lastAt = 0;
  const fps = () => (gaps.length < 4 ? 15 : (1000 * gaps.length) / gaps.reduce((a, b) => a + b, 0));
  const steady = () => (fps() < 11 ? 1 : 2); // 一秒不到 11 帧时，等两帧会漏
  const one = coach; const count = one ? makeCounter(moves[0], { lenient, steady }) : makeMultiCounter(moves, { lenient, steady });
  const hands = moves.some((m) => HANDS.has(m)); let started = false; let seen = 0; let bodyAt = 0; let gapAt = 0; let miss = 0; let lostAt = 0; let lost = false; let handAt = 0; let hint = ''; let slowAt = 0; let toldSlow = false; let dead = false; let live = false;
  let mode = 'big'; let tall = false; let box = null; let moveAt = 0; let okAt = 0; let failed = false;
  const talk = one ? makeCoach(moves[0], camSay, { target, mute }) : null;
  const quiet = !one && on.want ? Object.fromEntries(moves.map((m) => [m, makeCoach(m, camSay, { quiet: true })])) : null; let wantMv = '';
  const say = (t) => { if (SAY[t]) camSay(SAY[t], { gap: 5000 }); if (t !== hint) { hint = t; on.hint(t); } };
  const cam = makeCam({
    root, onSize: () => place(),
    onStep: (s) => { if (dead) return; live = failed = false; if (started) mode = 'lost'; place(); if (s === 'open') on.step('正在打开摄像头…', '第一次要点「允许」。画面只在这台设备上识别，不上传、不保存。'); else on.step('正在加载动作识别…', '第一次会慢一点'); },
    onLive: () => { if (dead) return; live = true; lastAt = 0; gaps.length = 0; seen = miss = bodyAt = gapAt = okAt = 0; hint = ''; moveAt = performance.now(); on.step(''); place(); cam.state('warn'); if (!started) { mood(3); say('往后退，让全身进画面'); } },
    onPose: (lm, gone) => { if (!dead && live) feed(lm, gone); },
    onFail: (e) => { if (dead) return; live = false; failed = true; hint = ''; lost = started; lostAt = lostAt || 1; if (!started) cam.lock(false); place(); on.fail(failHtml(e)); },
  });
  // 只有一种动作时，操作台上的小园丁跟着孩子做：孩子蹲下 TA 也蹲下；5 秒没动静就自己慢慢示范
  let mvDn = null; let mvAt = 0; let mvCls = '';
  function follow(dn, now) { if (dn !== mvDn) { mvDn = dn; mvAt = now; } const c = now - mvAt > 5000 ? '' : dn ? 'st-dn' : 'st-up'; if (c === mvCls) return; mvCls = c; const el = main.querySelector('.cam-pad .mvd'); if (el) { el.classList.toggle('st-dn', c === 'st-dn'); el.classList.toggle('st-up', c === 'st-up'); } }
  // 开始前画面下面站一个小园丁：没站好就做「往后退」的手势，站好了就给你加油
  let moodI = -1; const moodEl = main.querySelector('.cam-mood');
  function mood(i) { if (i === moodI || !moodEl) return; moodI = i; moodEl.innerHTML = i < 0 ? '' : moodHtml(i, genderOf()); }
  const frEl = main.querySelector('.cam-fr');
  function show(m) { if (m === mode) return; mode = m; moveAt = performance.now(); place(); }
  function feed(lm, gone) {
    const now = performance.now(); if (lastAt && !gone) { gaps.push(Math.min(1000, now - lastAt)); if (gaps.length > 12) gaps.shift(); } lastAt = now;
    const body = fullBody(lm);
    if (!started) {
      if (body) { bodyAt = bodyAt || now; gapAt = 0; } else { gapAt = gapAt || now; if (now - gapAt >= 500) bodyAt = 0; } // 丢一两帧不重新数
      // 手机竖着放，头顶容易不够：举手会出画面就再退一点；屋子小退不了的，全身站住 8 秒也开始
      const fit = body && (!isMini || !hands || headroom(lm) || now - bodyAt > 8000);
      if (!fit) {
        miss = miss || now; if (seen && now - miss < 500) return; seen = 0; cam.state('warn'); mood(3); // 偶尔丢一帧不重来
        say(body ? '再远一点，手也要进画面' : lm ? '再退后一点，脚也要看得见' : '往后退，让全身进画面'); return;
      }
      miss = 0; seen = seen || now; cam.state('ok'); mood(0); say('看到你了，站好别动'); if (now - seen > 1600) { started = true; mood(-1); hint = ''; cam.lock(true); on.hint('');
        if (one) { const k = introOf(moves[0]); camSay(k, { now: true, gap: 0 }); setTimeout(() => { if (!dead) on.ready(); }, sayMs(k) + 150); } else on.ready(); // 先说做什么动作，再倒数
      } return;
    }
    const r = count(lm); // 倒数时也喂：顺便记下站直的身高，深蹲要用
    if (!on.active()) { hint = ''; lostAt = 0; talk?.pause(); quiet?.[wantMv]?.pause(); return; }
    if (!r.ok) {
      okAt = 0; if (now - moveAt < 900) return; // 画面刚变大变小，先不算走开
      lostAt = lostAt || now; if (now - lostAt < 1000) return;
      if (!lost) sfx.wrong();
      if (!lost || hint !== r.hint) { lost = true; hint = r.hint; show('lost'); const tip = tall ? TIP[SAY[r.hint]] || '' : ''; cam.state('warn', tip); on.lost(tip ? '' : r.hint); }
      if (SAY[r.hint]) camSay(SAY[r.hint], { gap: 5000 }); return;
    }
    if (lost) {
      okAt = okAt || now; if (now - okAt < 400) return; // 站稳了再接着玩，别一闪一闪
      lost = false; hint = ''; cam.state('ok'); show('small'); camSay('resume', { now: true, gap: 0 }); on.back();
    }
    if (one) { follow(!!r.down, now); talk.feed(r, now); }
    if (quiet) { const w = on.want(); if (w !== wantMv) { wantMv = w; quiet[w]?.pause(); } if (r.by?.[w]) quiet[w]?.feed(r.by[w], now); }
    lostAt = 0; for (const m of one ? (r.rep ? moves : []) : r.reps) on.rep(m);
    if (fps() < 5) { slowAt = slowAt || now; } else slowAt = 0;
    if (!one && r.hands === false) handAt = handAt || now; else handAt = 0;
    if (handAt && now - handAt > 1500) say('两只手也要在画面里'); else if (slowAt && !toldSlow && now - slowAt > 5000) { say('手机有点慢，动作做慢一点'); toldSlow = true; setTimeout(() => { if (!dead && hint === '手机有点慢，动作做慢一点') say(''); }, 4000); } else if (one) say(r.hint); else if (hint === '两只手也要在画面里') say('');
  }
  function place() {
    if (dead) return; const r = main.getBoundingClientRect(); const W = r.width; const H = r.height; if (!(W > 0) || !(H > 0)) return;
    const was = tall; const pad0 = main.style.getPropertyValue('--pad'); tall = (isMini || window.innerHeight >= window.innerWidth) && !failed; // 和样式里的「竖屏」一个说法：展开的折叠屏接近正方形，也按竖屏摆
    main.classList.toggle('cam-on', tall); main.classList.toggle('cam-big', tall && mode === 'big'); main.classList.toggle('cam-lost', tall && mode === 'lost'); main.classList.toggle('cam-wait', tall && !live);
    box = tall ? camBox(mode, W, H, cam.ar()) : null; cam.place(box, r);
    if (box) {
      const b = box.top + box.height; const set = (k, v) => main.style.setProperty(k, `${Math.round(v)}px`);
      set('--pad', camPad(H)); set('--camb', b); set('--camr', mode === 'small' ? box.left + box.width : 0); set('--cdw', Math.min(210, (H - b - 24) / 1.12)); set('--mh', Math.min(200, H - b - 88));
      // 计分牌有多宽，数字就多大（孩子站在 2 米外看）
      const bw = Math.min(210, W - (box.left + box.width) - 110); set('--bdw', bw); set('--bdn', Math.min(58, bw * 0.31, (camPad(H) - 12) * 0.44));
      if (frEl) { const g = 9; for (const [k, v] of [['left', box.left - g], ['top', box.top - g], ['width', box.width + g * 2], ['height', box.height + g * 2]]) frEl.style[k] = `${v}px`; }
    }
    if (was !== tall || pad0 !== main.style.getPropertyValue('--pad')) on.layout?.();
  }
  window.addEventListener('resize', place); place();
  // 画面断了（来电话、别的软件抢了摄像头）就收不到结果：自己掐着表，超过 1 秒先暂停，别让怪物白走
  const guard = setInterval(() => {
    if (dead || !live || !started || !lastAt) return; const now = performance.now(); if (document.hidden) { lastAt = now; return; }
    if (now - lastAt < 1200 || now - moveAt < 2000 || lost || !on.active()) return; // 画面刚变大变小，有的手机会卡一下
    lost = true; hint = '画面断了，等一等'; lostAt = lostAt || lastAt; cam.state('warn'); camSay('cut'); on.lost(hint);
  }, 400);
  return {
    open() { camWarm(one ? coachKeys(moves[0], target) : quiet ? [...new Set(moves.flatMap((m) => coachKeys(m, 0).filter((k) => !/^[cfi]\d*(_|$)/.test(k))))] : []); cam.open(); }, fix() { cam.fix(); },
    begin() { if (mode === 'big') { show('small'); moveAt = performance.now(); } },
    get lost() { return lost; }, // 倒数完时要是正打不开，别让游戏自己跑起来
    // 每帧画完战场调一次：开始前整块透明；走出画面时变暗，摄像头那块挖个圆角洞
    veil(ctx, w, h) {
      if (!tall || dead) return;
      if (mode === 'big') { ctx.clearRect(0, 0, w, h); return; }
      if (mode !== 'lost' || !box) return;
      const { left: x, top: y, width: bw, height: bh } = box; const q = 16;
      ctx.save(); ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(20, 12, 6, .5)'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.moveTo(x + q, y); ctx.arcTo(x + bw, y, x + bw, y + bh, q); ctx.arcTo(x + bw, y + bh, x, y + bh, q); ctx.arcTo(x, y + bh, x, y, q); ctx.arcTo(x, y, x + bw, y, q); ctx.closePath(); ctx.fill(); ctx.restore();
    },
    stop() { if (dead) return; dead = true; clearInterval(guard); window.removeEventListener('resize', place); main.classList.remove('cam-on', 'cam-big', 'cam-lost', 'cam-wait'); cam.stop(); on.layout?.(); },
  };
}

function failHtml({ title, tip, need }) {
  const more = isMini ? esc(tip) : window.isSecureContext === false ? `平板通过家里网络打开时，Chrome 默认不给摄像头权限。请家长按说明书「平板设置」一节，在 Chrome 里把 <b>${esc(location.origin)}</b> 加入信任列表（只需要设置一次）。` : esc(tip) || '请在浏览器地址栏左边的设置里允许摄像头，然后再试一次。';
  return `<div class="panel"><div style="font-size:20px;font-weight:900">${esc(title)}</div><div class="muted" style="margin:8px 0 14px">${more}</div>
    <div class="row" style="justify-content:center"><button class="btn ghost" data-a="quit">退出</button>${canManual ? '<button class="btn ghost" data-a="manual">手动计数</button>' : ''}<button class="btn" data-a="${need ? 'fix' : 'retry'}">${need === 'sys' ? '去手机设置打开' : need ? '去打开' : '再试一次'}</button></div></div>`;
}
// 正在打开：竖屏时摄像头画面在上面，这块放到它下面（样式 .cam-wait），顶上的返回还能点
export const stepHtml = (t, sub) => `<div class="panel cam-step"><div style="font-size:20px;font-weight:900">${t}</div>${sub ? `<div class="muted" style="margin-top:6px">${sub}</div>` : ''}<div class="row cam-quit" style="justify-content:center;margin-top:12px"><button class="btn ghost" data-a="quit">退出</button></div></div>`;
// 底下操作台里的一格：动作图、次数、名字（pose 是 jack / squat / arms）
// sub 是「/ 20」这种目标：只练一种动作时才有，数字写在计分牌上
export const padTile = (pose, name, id, sub = '') => `<div class="cam-t" data-mv="${pose}"><span class="cam-p">${poseHtml(pose, genderOf())}</span>${sub ? '<span class="cam-bd"><img class="cam-bdi" data-fill="" src="/sprites/adventure/score_board.webp" alt="" draggable="false">' : ''}<span class="cam-n"><b id="${id}">0</b>${sub ? `<small>${sub}</small>` : ''}</span><em class="cam-l">${name}</em>${sub ? '</span>' : ''}</div>`;
// 操作台的木板、摄像头的相框、开始前的小人（放在 .cam-pad 前面）
export const camParts = () => '<div class="cam-desk"><img class="cam-desk-i" src="/sprites/adventure/cam_desk.webp" alt="" draggable="false"></div><div class="cam-fr"></div><div class="cam-mood"></div>';
