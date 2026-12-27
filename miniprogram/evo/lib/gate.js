// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window } from '../../dom/globals.js';
// 小芽大进化的门口（12-26）：每天几局（和花园行动、青青世界、木剑传说合用，raid-base.js）、出发前做题带东西、记成绩
//   打满 30 秒才算一局；成绩记成 rdup 事件 evo:end（kills 打倒几只、win、met 变成过谁），以后做排行和进化册都从这里推
import * as S from '../../web/store.js';
import { confirmBox } from '../../web/app.js';
import { isDev } from '../../web/platform.js';
import { goLearn, playQuiz } from '../../web/study.js';
import { openEvo } from './view.js';

export const evoRuns = (d) => d.events.filter((e) => e.type === 'rdup' && e.key === 'evo:end');
export async function openGate(after) {
  const { base } = await require.async('../../learn/lib/raid-base.js'); const kid = S.currentKid(); const b = base(kid); const free = b.test || isDev; const left = free ? 99 : b.left; const runs = evoRuns(S.derive(kid)); const best = runs.reduce((a, e) => Math.max(a, e.kills || 0), 0);
  if (!left) {
    const next = b.tk.next; const go = next && await confirmBox({ title: '再来一局', body: `${next.t}。几个大游戏一起算，一天最多 3 局`, ok: next.go === 'class' ? '去课堂' : '去做任务' });
    if (go) goLearn(next.go, after); else if (!next) await confirmBox({ title: '今天玩够啦', body: '几个大游戏一起算，一天 3 局。明天再来打大王', ok: '好的', cancel: '回大厅' }); return;
  }
  let begun = false; const count = () => { if (begun || free) return; begun = true; S.addEvent({ type: 'rdup', key: 'evo:go', kid, label: '小芽大进化：打一局', sun: 0 }); };
  window.__evo = await openEvo({
    easy: (S.gradeNum(kid) || 4) <= 2, best, tip: free ? '撑满 10 分钟，打倒最后的大王' : `今天第 ${b.today + 1} 局，撑满 10 分钟打大王`,
    pack: (cb, show) => playQuiz((r) => { if (!r) { cb(null); return; } const n = (r.answered || []).filter((a) => a.ok).length; cb({ heart: n >= 2 ? 1 : 0, card: n >= 4 ? 1 : 0 }); }, '出发前准备').then(show), // 答对 2 题多一颗心，4 题再多翻一张牌；不做也能出发
    tick(t) { if (t > 30) count(); },
    end({ win, kills, t, met, best: q }) { if (t > 30) S.addEvent({ type: 'rdup', key: 'evo:end', kid, kills, win, t, met, q, label: `小芽大进化：打倒 ${kills} 只${win ? '，赢了' : ''}`, sun: 0 }); return { line: kills > best ? (best ? `新纪录！以前最多 ${best} 只` : '') : `最多打倒过 ${best} 只`, more: free || left - (begun ? 1 : 0) > 0 }; },
    leave() { after?.(); }, again() { openGate(after); },
  });
}
