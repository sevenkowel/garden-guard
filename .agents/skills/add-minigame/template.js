// 接露珠：左右挪花盆，接住掉下来的露珠，别接到田鼠
//   （样板：复制到 public/js/play/<key>.js 再改。能直接跑，接上名单就能玩）
import { FX, PL, W, rng, soft } from './kit.js';

const DROP = FX('fx_xp_bubble');
const HEART = FX('ui_heart');
const BUG = '/sprites/zombies/mon_mole_a.webp';
const POT = '/sprites/bank/pot.webp';
const BG = '/sprites/play/fruit_bg.webp'; // 借别的游戏的图：写进 IMGS 就会先下好
export const IMGS = [DROP, HEART, BUG, POT, BG, PL('sprout'), FX('fx_star_hit'), FX('fx_poof')];

// 第几关要接几颗、掉多快。soft：过了第 20 关慢慢爬，难度别靠越来越快
export const goalOf = (lv, easy) => Math.round((8 + soft(lv, 20) * 0.6) * (easy ? 0.75 : 1));

export function make(K, lv, { easy = false } = {}) {
  const R = rng(lv * 131 + 7); // 种子跟着关号：抢占领时大家碰到的一样
  const goal = goalOf(lv, easy);
  const fall = (150 + soft(lv, 20) * 5) * (easy ? 0.8 : 1); // 一秒掉多远
  const gap = Math.max(520, 1000 - soft(lv, 20) * 18); // 隔多久掉一颗
  const tops = easy ? 4 : 3;
  let hp = tops; let got = 0; let score = 0; let combo = 0; let x = W / 2; let to = x; let wait = 400; let done = 0; let t = 0;
  const things = [];
  const floor = () => K.y1 - 60; // 高度每台手机不一样，一律从 K.y0 / K.y1 算，每次现取
  K.say('左右挪花盆，接住露珠');

  const grab = (q) => {
    if (q.bug) { hp--; combo = 0; K.sfx.hit(); K.shake(6); K.fx({ i: FX('fx_poof'), x: q.x, y: q.y, s: 60 }); return; }
    got++; combo++; const n = 10 + Math.min(10, combo - 1); score += n;
    K.sfx.catch(); K.num(`+${n}`, q.x, q.y - 20, '#fff3a8'); K.fx({ i: FX('fx_star_hit'), x: q.x, y: q.y, s: 46 });
  };

  return {
    now: () => score, // 追赶条和占领看的分，要和 K.end 报的一样
    dbg: { get hp() { return hp; }, get got() { return got; }, goal, things, get x() { return x; }, set to(v) { to = v; } }, // 给自测里的假人用
    // dt 是毫秒。暂停、结果面板打开时不会调
    step(dt) {
      t += dt;
      if (done) { if ((done -= dt) <= 0) K.end({ win: hp > 0, score, text: hp > 0 ? `接住了 ${got} 颗露珠` : '碰到太多田鼠了，再试一次' }); return; }
      if (K.joy[0]) to = x + K.joy[0] * 60; // 电脑上的左右键
      to = Math.max(34, Math.min(W - 34, to)); x += (to - x) * Math.min(1, dt / 70);
      if ((wait -= dt) <= 0) { wait = gap; things.push({ x: 34 + R() * (W - 68), y: K.y0 + 10, bug: R() < 0.22 }); }
      for (const q of things) {
        q.y += (fall * dt) / 1000;
        if (q.y > floor() - 44 && q.y < floor() && Math.abs(q.x - x) < 40) { q.out = true; grab(q); } else if (q.y > floor() + 20) { q.out = true; if (!q.bug) combo = 0; }
      }
      for (let i = things.length; i--;) if (things[i].out) things.splice(i, 1);
      if (hp <= 0 || got >= goal) done = 500; // 停半秒再出结果，看得见最后一下
    },
    draw() {
      if (!K.cover(BG, 0, K.y0, W, K.H - K.y0)) { K.ctx.fillStyle = '#9ccbe6'; K.ctx.fillRect(0, K.y0, W, K.H); }
      for (const q of things) if (q.bug) K.pic(BUG, q.x, q.y, 46, { rot: Math.sin(t / 160 + q.x) * 0.15 }); else K.pic(DROP, q.x, q.y, 34);
      K.shadow(x, floor() + 26, 34); K.pic(POT, x, floor() + 26, 66, { foot: 1 }); K.pic(PL('sprout'), x, floor() - 24, 44, { foot: 1 });
      // 字压在画上：先垫一块深色，再写浅色字，最小 14
      const y = K.y0 + 66; K.noteY = 12;
      K.pill(10, y - 15, 96, 30); K.pic(DROP, 28, y, 20); K.tx(`${got}/${goal}`, 66, y + 1, 17, '#fff3cf');
      K.pill(W - 16 - tops * 26, y - 15, tops * 26 + 6, 30); for (let i = 0; i < tops; i++) K.pic(HEART, W - 26 - i * 26, y, 22, { a: i < hp ? 1 : 0.25 });
    },
    down(px) { to = px; },
    move(px) { to = px; },
  };
}
