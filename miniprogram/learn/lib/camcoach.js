// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 运动时的语音教练（2026-12-24）：孩子站在 2 米外看不清字，从站好到做完一路用说的教。日常运动、动作识别试验页共用
// 跟着孩子的动作说，不让孩子等：做得快就只报数；停住了才提醒下一步；做得不到位才说哪里不够
// 词和声音在 camsay.js 的 COACH_LINES
const M = {
  // slow：一个动作两三秒，中间来得及说话；ask 该做什么；more 做得不到位（轮着说）；good 做到位了；up 还没起来 / 收回来
  squat: { slow: 1, intro: 'i_squat', ask: 'squat_go', more: ['squat_more', 'squat_feet'], good: 'squat_good', up: 'squat_up' },
  rise: { slow: 1, intro: 'i_rise', ask: 'squat_go', more: ['squat_more', 'squat_feet'], good: 'rise_good', up: 'rise_up' },
  side: { slow: 1, intro: 'i_side', ask: 'side_go', more: ['side_more'], good: 'side_good', up: 'side_up' },
  jack: { intro: 'i_jack', ask: 'jack_go', more: ['jack_more'], up: 'jack_up' },
  arms: { intro: 'i_arms', ask: 'arms_go', more: ['arms_more'], up: 'arms_up' },
  knee: { intro: 'i_knee', ask: 'knee_go', more: ['knee_more'], up: 'knee_up' },
  cross: { intro: 'i_cross', ask: 'cross_go', more: ['cross_more'], up: 'knee_up' },
};
export const MAXN = 30; // 报数录到第几个
export const introOf = (mode) => M[mode]?.intro || '';
// 第 n 个怎么报：慢动作说「完成三次」，快动作只说「三」
export const countKey = (mode, n) => (n < 1 || n > MAXN ? '' : `${M[mode]?.slow ? 'f' : 'c'}${n}`);
// 要先下好哪些声音
export function coachKeys(mode, target = 10) {
  const m = M[mode]; if (!m) return [];
  return [m.intro, m.ask, ...m.more, m.good, m.up, 'over', ...Array.from({ length: Math.min(MAXN, target + 3) }, (_, i) => countKey(mode, i + 1))].filter(Boolean);
}
// quiet：一关混着几种动作时用（冒险），不报数、不夸，只在停住 2.5 秒没动、做得不到位、忘了收回来时说
// say(名字, { gap, now }) → 说了没有；mute(n)：第 n 个不报数（那时有更要紧的话）
export function makeCoach(mode, say, { target = 0, mute = null, quiet = false } = {}) {
  const m = M[mode]; let n = 0; let down = false; let at = 0; let part = 0; let k = 0; let free = 0;
  return {
    get n() { return n; },
    // 停一下再继续（休息、走出画面）：从头计时
    pause() { at = part = 0; },
    // 每认完一帧喂一次计数器的结果
    feed(r, now) {
      if (!m || !r || !r.ok) { this.pause(); return; }
      at ||= now;
      if (r.rep) { n++; at = now; part = 0; if (quiet) return; const c = countKey(mode, n); if (c && !(mute && mute(n))) say(c, { now: true, gap: 0 }); else if (!c && n % 10 === 0) say('nice', { gap: 0 }); }
      if (target && n >= target) return; // 做够了，别再催
      if (!!r.down !== down) {
        down = !!r.down; at = now; part = 0;
        // 蹲到位：头 3 个都夸一句，后面隔几个夸一次，别的时候只说「起来」
        if (down && m.slow && !quiet) say(n < 3 || n % 4 === 3 ? m.good : m.up, { now: true, gap: 0 });
        return;
      }
      if (down) { if (now - at > (m.slow ? 2200 : 1800)) say(m.up, { gap: 3000 }); return; }
      if (now < free) return;
      if ((r.part || 0) >= 0.4) { part ||= now; if (now - part > 700 && say(m.more[k % m.more.length], { gap: 3000 })) { k++; free = now + 1200; } return; }
      part = 0;
      if (now - at > (quiet ? 2500 : n ? (m.slow ? 1300 : 2600) : 300)) say(m.ask, { gap: 4500 });
    },
  };
}
