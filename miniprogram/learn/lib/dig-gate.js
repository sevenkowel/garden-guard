// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 青青世界的门口（12-26）：每天几局、进度存哪儿、课堂本事。玩的部分在 js/dig/（网页盖一层，小程序单独一页），两边都从 openGate 进
//   局数和花园行动合用（raid-base.js 的 ticketOf，一天最多 3 局），一局 10 分钟；没玩满就出来的，当天回来接着玩，不另算一局
//   进度：本机随时存一份，离开时再存进全家的设置 dig@<孩子>（按字段合并，不会盖掉别的）；两份不一样时用玩得久的那份，不会倒退
import * as S from '../../web/store.js';
import { confirmBox } from '../../web/app.js';
import { openDig, storageGet, storageSet, isDev, isTest, isMini, apiBase } from '../../web/platform.js';
import { setSoundPrefs, soundPrefs, stopMusic } from '../../web/sound.js';
import { base } from './raid-base.js';
import { unitById } from './units.js';
import { goLearn } from '../../web/study.js';
import { oneGame } from '../../web/usage.js';

export const SECS = 600;
const SKILL = { 1: '1a4', 2: '2a4', 3: '3a7', 4: '4a5', 5: '5a1' }; // 大方锤：每个年级学会一个单元就能换，以前学会的也算
const lsKey = (kid) => `gg_dig_${kid}${isTest ? '_t' : ''}`;
const parse = (s) => { try { return JSON.parse(s) || null; } catch { return null; } };
export function loadDig(kid) { const a = parse(storageGet(lsKey(kid))); const b = S.getRaw().settings?.[`dig@${kid}`] || null; return !a || (b && (b.t || 0) > (a.t || 0)) ? b : a; }
export function skillOf(kid) {
  const id = SKILL[S.gradeNum(kid)] || SKILL[5]; const m = S.derive(kid).math.units;
  return { id, name: unitById(id)?.name || '', ok: !S.mathOn(kid) || Object.values(SKILL).some((u) => m[u]?.best > 0) }; // best：过关过（一颗星以上）
}
export function gate(kid = S.currentKid()) {
  const b = base(); const old = loadDig(kid); const free = b.test || isDev; const rest = old && old.day === b.day && old.rest > 5 ? old.rest : 0;
  return { kid, old, free, rest, left: free ? 99 : b.left, n: b.today + 1, next: b.tk.next, day: b.day };
}
export async function openGate(after) {
  const g = gate(); const { kid } = g;
  if (!g.rest && !g.left) {
    const go = g.next && await confirmBox({ title: '再开一局', body: `${g.next.t}。几个大游戏一起算，一天最多 3 局`, ok: g.next.go === 'class' ? '去课堂' : '去做任务' });
    if (go) goLearn(g.next.go, after); else if (!g.next) await confirmBox({ title: '今天玩够啦', body: '几个大游戏一起算，一天 3 局。东西都存好了，明天接着挖', ok: '好的', cancel: '回大厅' });
    return;
  }
  const sk = skillOf(kid); const snd = soundPrefs(); stopMusic(); let begun = false; let last = ''; let spare = !g.old; const T0 = g.rest || SECS; let logged = 0; let told = false; // logged：这一趟已经记了多少秒（计时用它自己的倒计时，小程序里是单独一页，playtime.js 看不到）
  openDig({
    save: g.old, rest: g.rest || SECS, learned: sk.ok, cls: `学会「${sk.name}」`, easy: S.gradeNum(kid) <= 2, know: Object.fromEntries(Object.entries(S.derive(kid).math.units).filter(([, u]) => u.best > 0).map(([id]) => [id, true])), // 学会的课：地标里多一句提示、换东西便宜一点
    vol: snd.sfx ? snd.sv : 0, setVol: (n) => setSoundPrefs(n ? { sfx: true, sv: n } : { sfx: false }), pic: `${apiBase}/sprites/`,
    tip: g.rest ? '接着刚才的玩' : g.free ? '带上小锤子出发' : `今天第 ${g.n} 局${g.left > 1 ? `，后面还有 ${g.left - 1} 局` : ''}`,
    start() { if (begun) return; begun = true; if (!g.rest && !g.free) S.addEvent({ type: 'rdup', key: 'dig:go', kid, label: '青青世界：玩一局', sun: 0 }); }, // 真的打开了才算一局
    keep(p, rest, end) { const sec = T0 - rest - logged; if (end && isMini && !told) { told = true; oneGame('dig', sec); } if (end && sec >= 20) { S.logPlay('dig', sec, { kid }); logged += sec; } if (!spare) { spare = true; if ((g.old.t || 0) > (p.t || 0) + 1) storageSet(`${lsKey(kid)}_old`, JSON.stringify(g.old)); } /* 旧存档没读进来（玩的时间倒退了）：先留一份底，再存新的 */ const o = { ...p, rest: Math.round(rest), day: g.day }; const s = JSON.stringify(o); storageSet(lsKey(kid), s); if (end && s !== last) { last = s; S.setSettings({ [`dig@${kid}`]: o }); } },
    leave(learn) { if (learn) goLearn(sk.id, after); else after?.(); },
  });
}
