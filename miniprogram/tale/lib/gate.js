// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 木剑传说的门口（12-26）：每天几局、存档、包袱、阳光。局数和花园行动、青青世界合用（raid-base.js），一局 10 分钟
//   没玩满就出来的，当天回来接着走，不另算一局；时间到了等这段话说完、这场打完再收
//   存档：本机随时存，离开时再存进全家的设置 tale@<孩子>；两份不一样时用玩得久的那份，不会倒退
import * as S from '../../web/store.js';
import { confirmBox } from '../../web/app.js';
import { storageGet, storageSet, isDev, isTest } from '../../web/platform.js';
import { PLANTS } from '../../web/data.js';
import { roleOf, ROLES } from '../../web/battle.js';
import { goLearn, playQuiz } from '../../web/study.js';

export const SECS = 600; const SUN = 15; // 走完一章给一次阳光，八章一共 120
const lsKey = (kid) => `gg_tale_${kid}${isTest ? '_t' : ''}`; const parse = (s) => { try { return JSON.parse(s) || null; } catch { return null; } };
export function loadTale(kid) { const a = parse(storageGet(lsKey(kid))); const b = S.getRaw().settings?.[`tale@${kid}`] || null; return !a || (b && (b.t || 0) > (a.t || 0)) ? (b && JSON.parse(JSON.stringify(b))) : a; }
// 孩子自己的植物，按本事分四种：会打、会挡、会补、会闹；一种挑一株等级最高的，再加上次带的那株
const jobOf = (k) => { const r = roleOf(k); return r === ROLES.nut ? 'tank' : r === ROLES.flower ? 'heal' : r === ROLES.mushroom ? 'trick' : 'atk'; };
export function petsOf(kid, last) {
  const d = S.derive(kid); const l = [...d.unlockedPlants].filter((k) => PLANTS[k]).sort((a, b) => (d.plantLevels[b] || 1) - (d.plantLevels[a] || 1)); const out = []; const add = (k) => { if (k && PLANTS[k] && !out.some((p) => p.key === k)) out.push({ key: k, name: PLANTS[k].name, img: `plants/${k}`, k: jobOf(k) }); };
  if (l.includes(last)) add(last); for (const j of ['atk', 'tank', 'heal', 'trick']) add(l.find((k) => jobOf(k) === j)); for (const k of l) if (out.length < 5) add(k); for (const k of ['pea', 'nut', 'sunflower']) if (out.length < 3) add(k); return out.slice(0, 5);
}
export async function openGate(after, moves = {}) { // moves：主角的动作（play/man.js 战斗、play/pup.js 走路），主包一起拿来的，没拿到就用老图
  const { base } = await require.async('../../learn/lib/raid-base.js'); const kid = S.currentKid(); const b = base(kid); const save = loadTale(kid); const free = b.test || isDev; const left = free ? 99 : b.left; const rest = save && save.day === b.day && save.rest > 5 ? save.rest : 0;
  if (!rest && !left) {
    const next = b.tk.next; const go = next && await confirmBox({ title: '再走一段', body: `${next.t}。几个大游戏一起算，一天最多 3 局`, ok: next.go === 'class' ? '去课堂' : '去做任务' });
    if (go) goLearn(next.go, after); else if (!next) await confirmBox({ title: '今天玩够啦', body: '几个大游戏一起算，一天 3 局。走到哪儿都记着，明天接着走', ok: '好的', cancel: '回大厅' }); return;
  }
  let begun = false; let last = ''; const { openTale } = await require.async('./view.js'); const d = S.derive(kid); const done = new Set(d.events.filter((e) => e.type === 'rdup' && String(e.key).startsWith('tale:')).map((e) => e.key));
  await openTale({
    ...moves, save, resume: !!rest, rest: rest || SECS, pets: petsOf(kid, save?.pet), look: S.genderOf(kid) === 'girl' ? 'girl' : 'boy', easy: (S.gradeNum(kid) || 4) <= 2, packed: [],
    tip: rest ? `接着刚才的走，还有 ${Math.ceil(rest / 60)} 分钟` : free ? '一次走 10 分钟' : `今天第 ${b.today + 1} 局${left > 1 ? `，后面还有 ${left - 1} 局` : ''}，一局 10 分钟`,
    pack: rest ? null : (cb, show) => playQuiz((r) => { if (!r) { cb(null); return; } const n = Math.min(3, Math.ceil((r.answered || []).filter((a) => a.ok).length / 2)); cb([['绿草药', 3], ['樱桃雷', 1], ['百花蜜', 1]].slice(0, n)); }, '收拾包袱').then(show), // 答对越多带得越多，不答也能出发
    start() { if (begun) return; begun = true; if (!rest && !free) S.addEvent({ type: 'rdup', key: 'tale:go', kid, label: '木剑传说：走一段', sun: 0 }); },
    sun(k, label) { const key = `tale:sun:${k}`; if (done.has(key) || free) return; done.add(key); S.addEvent({ type: 'rdup', key, kid, label, sun: S.gameSunOf(SUN, kid) }); },
    keep(s, r, end) { const o = { ...s, rest: Math.round(r), day: b.day }; const j = JSON.stringify(o); storageSet(lsKey(kid), j); if (end && j !== last) { last = j; S.setSettings({ [`tale@${kid}`]: JSON.parse(j) }); } },
    leave() { after?.(); },
  });
}
