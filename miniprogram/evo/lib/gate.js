// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window } from '../../dom/globals.js';
// 万象进化的门口（12-26，12-27 第二版）：每天几局（和花园行动、青青世界、木剑传说合用，raid-base.js）、出发前做题带东西、记成绩、家底和比赛
//   打满 30 秒才算一局；成绩记成 rdup 事件 evo:end（kills win t lv met kings clean dun fruit rank endless），果子、装备、成就都由 meta.js 从事件里推
import * as S from '../../web/store.js';
import { confirmBox } from '../../web/app.js';
import { isDev } from '../../web/platform.js';
import { goLearn, playQuiz } from '../../web/study.js';
import { openEvo } from './view.js';
import { DUNS } from './data.js';
import { metaOf, fruitOf, shardsAt, weekSeed, rankBest, FIRST } from './meta.js';

export const evoRuns = (d) => d.events.filter((e) => e.type === 'rdup' && e.key === 'evo:end');
export async function openGate(after, more) {
  const { base } = await require.async('../../learn/lib/raid-base.js'); const kid = S.currentKid(); const b = base(kid); const free = b.test || isDev; const left = free ? 99 : b.left; const mine = () => S.derive(kid).events; const best = evoRuns(S.derive(kid)).reduce((a, e) => Math.max(a, e.kills || 0), 0);
  if (!left) {
    const next = b.tk.next; const go = next && await confirmBox({ title: '再来一局', body: `${next.t}。几个大游戏一起算，一天最多 3 局`, ok: next.go === 'class' ? '去课堂' : '去做任务' });
    if (go) goLearn(next.go, after); else if (!next) await confirmBox({ title: '今天玩够啦', body: '几个大游戏一起算，一天 3 局。明天再来打大王', ok: '好的', cancel: '回大厅' }); return;
  }
  let begun = false; const count = () => { if (begun || free) return; begun = true; S.addEvent({ type: 'rdup', key: 'evo:go', kid, label: '万象进化：打一局', sun: 0 }); }; let mem = null; const meta = () => (mem ??= metaOf(mine(), { free })); const add = (e) => { S.addEvent({ type: 'rdup', kid, sun: 0, ...e }); mem = null; };
  const week = weekSeed(S.derive(kid).day); const list = S.kids().map((q) => ({ id: q.id, name: q.nickname, e: rankBest(S.derive(q.id).events, week) })).sort((a, c) => (c.e ? (c.e.win ? 1e6 - c.e.t : c.e.kills) : -1) - (a.e ? (a.e.win ? 1e6 - a.e.t : a.e.kills) : -1));
  window.__evo = await openEvo({
    easy: (S.gradeNum(kid) || 4) <= 2, tip: free ? '撑满 10 分钟，打倒最后的大王' : `今天第 ${b.today + 1} 局`, meta, buy: add, rank: { seed: week * 7919 + 13, list },
    pack: (cb, show) => playQuiz((r) => { if (!r) { cb(null); return; } const n = (r.answered || []).filter((a) => a.ok).length; cb({ heart: n >= 2 ? 1 : 0, card: n >= 4 ? 1 : 0 }); }, '出发前准备').then(show), // 答对 2 题血条长一截，4 题再多翻一张牌；不做也能出发
    tick(t) { if (t > 30) count(); },
    end({ win, kills, t, met, best: q, lv, kings, clean, mode, dun }) {
      const m0 = meta(); const rank = mode === 'rank'; const endless = mode === 'endless'; const fruit = fruitOf({ kills, kings, lv }, rank ? 0 : m0.top); const first = win && !rank && !endless && lv > m0.top;
      if (t > 30) { count(); add({ key: 'evo:end', kills, win, t, met, q, lv, kings, clean, fruit, ...(dun ? { dun } : {}), ...(rank ? { rank: week } : {}), ...(endless ? { endless: true } : {}), label: `万象进化：打倒 ${kills} 只${win ? `，赢了难度 ${lv}` : ''}` }); } const m1 = meta(); const had = new Set(m0.ach.filter((a) => a.ok).map((a) => a.n)); const line = rank ? '这周的比赛成绩记下来了' : first && lv === 1 ? '装备和属性打开了，回去看看' : first ? `难度 ${lv} 第一次赢` : kills > best && best ? `新纪录！以前最多 ${best} 只` : best ? `最多打倒过 ${Math.max(best, kills)} 只` : '';
      return t > 30 ? { line, more: free || left - (begun ? 1 : 0) > 0, fruit: fruit + (first ? FIRST.fruit : 0), any: first ? FIRST.any : 0, shard: dun?.win ? [DUNS[dun.k].set, shardsAt(lv)] : null, fresh: [...m1.forms].filter((f) => !m0.forms.has(f)), ach: m1.ach.filter((a) => a.ok && !had.has(a.n)) } : { line: '不到半分钟，不算一局', more: true };
    },
    leave() { after?.(); }, again() { openGate(after); }, ...more,
  });
}
