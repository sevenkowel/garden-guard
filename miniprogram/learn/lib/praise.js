// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 家长中心用的几句话（12-28）：今天的时间线、夸夸卡的草稿、周报的文字版。只算字，不碰界面（自测 scripts/test-parent.mjs）
//   草稿只说记录里真的有的事：做了什么、几点做的、对了几题；不夸聪明，不猜「没人提醒」这种看不到的事
import * as S from '../../web/store.js';
import { habitName } from '../../web/foes.js';

const cut = (t, n = 60) => [...String(t)].slice(0, n).join('');
const hm = (ts) => { const t = new Date(ts); return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`; };
const clock = (ts) => { const h = new Date(ts).getHours(); return h < 12 ? `上午 ${h} 点多` : h < 13 ? '中午' : h < 18 ? `下午 ${h - 12} 点多` : `晚上 ${h - 12} 点多`; };
const min = (sec) => Math.max(1, Math.round(sec / 60));

// 一天做了什么，晚的在前面：{ ts, at 几点, ic 图标, k 种类, t 名字, s 小字 }；同一个游戏一天玩几次合成一条
export function dayLog(d, day = d.day) {
  const out = []; const plays = new Map();
  for (const e of d.events) {
    if (e.day !== day) continue; const add = (ic, k, t, s = '') => out.push({ ts: e.ts, at: hm(e.ts), ic, k, t, s, id: e.id });
    if (e.type === 'task' || e.type === 'exercise' || e.type === 'sport') { const v = d.verdict.get(e.id); add(e.type === 'task' ? 'tasks' : 'sport', 'task', e.label, v?.type === 'reject' ? (v.slip ? '点错了，拿掉了' : '这次不算') : e.pending && !v ? '等你确认' : e.sun ? `阳光 +${e.sun}` : ''); }
    else if (e.type === 'lesson' && !e.raid && !e.mbossWin) add('book', 'study', `学了${e.name || '一组题'}`, e.total ? `${e.total} 题对 ${e.correct} 题` : '');
    else if (e.type === 'play') { const k = `${e.mode}|${e.sub || ''}`; const p = plays.get(k) || { ts: 0, sec: 0, name: `${S.PLAY_MODES[e.mode] || S.PLAY_MODES.other}${e.name ? `「${e.name}」` : ''}` }; p.sec += e.sec || 0; p.ts = Math.max(p.ts, e.ts); plays.set(k, p); }
    else if (e.type === 'zombie') add(e.confessed ? 'mail' : 'zombie', 'zombie', e.confessed ? '说了一句悄悄话' : `记了一只${habitName(e.zombie) || '捣蛋虫'}`, e.confessed ? e.label || '' : e.note || '');
    else if (e.type === 'whisper') add('mail', 'talk', '说了一句悄悄话', e.label || '');
    else if (e.type === 'redeem') add('shield', 'good', habitName(e.label) || '赶走一只捣蛋虫');
    else if (e.type === 'card') add('heart', 'card', '收到你的夸夸卡', e.note || '');
    else if (e.type === 'spend' && !(e.kind === 'shop' && !d.shop.paid.has(e.id))) add(e.kind === 'game' ? 'timer' : 'gift', 'spend', e.label, `花了 ${e.sun || 0} 阳光`);
    else if (e.type === 'graduate') add('cap', 'good', e.label);
    else if (e.type === 'growth') add('star', 'good', e.note || e.label);
    else if (e.type === 'restday') add('calendar', 'rest', '今天没作业');
  }
  for (const [k, p] of plays) out.push({ ts: p.ts, at: hm(p.ts), ic: 'gamepad', k: 'play', t: p.name, s: `${min(p.sec)} 分钟`, id: k });
  return out.sort((a, b) => b.ts - a.ts);
}
// 今天的几个数：做了几件、学了几组、玩了几分钟
export function dayNums(d, day = d.day) {
  const l = d.events.filter((e) => e.day === day); const no = (e) => d.verdict.get(e.id)?.type === 'reject';
  return { tasks: l.filter((e) => (e.type === 'task' || e.type === 'exercise' || e.type === 'sport') && !no(e)).length, sets: l.filter((e) => e.type === 'lesson' && !e.raid && !e.mbossWin).length, play: Math.round(S.playedSec(d, day) / 60) };
}

// 夸夸卡的草稿：2～3 句，从今天做完的事里挑，越用心的越靠前；今天没有就从最近 3 天里找，再没有给一个能填的开头
export function praises(d) {
  const from = (day) => {
    const l = d.events.filter((e) => e.day === day && d.verdict.get(e.id)?.type !== 'reject'); const when = day === d.day ? '今天' : S.daysBetween(day, d.day) === 1 ? '昨天' : '前几天'; const out = []; const say = (t) => { if (t && !out.includes(t)) out.push(cut(t)); };
    const tasks = l.filter((e) => e.type === 'task'); const def = (e) => S.findTask(e.key);
    const hon = l.find((e) => e.type === 'zombie' && e.confessed); if (hon) say(`${when}你自己把做错的事说出来了。说实话需要勇气，我很佩服你`);
    const hw = tasks.find((e) => e.key === 'hw_all'); if (hw) say(`${when}${clock(hw.ts)}你就把作业全部写完了，说到做到，真靠得住`);
    for (const e of tasks.filter((x) => def(x)?.process).slice(0, 1)) say(`${when}你做到了「${e.label}」。这种用心的样子，我都看到了`);
    const les = l.filter((e) => e.type === 'lesson' && !e.raid && !e.side && (e.total || 0) >= 5).sort((a, b) => b.correct / b.total - a.correct / a.total)[0];
    if (les) say(les.correct === les.total ? `${when}学「${les.name}」，${les.total} 题全都答对了，一题一题想得真认真` : `${when}学了「${les.name}」，不会的题也没有跳过去，这就是在进步`);
    if (l.some((e) => e.type === 'mfix' && !e.miss)) say(`${when}你把以前错的题又做对了。肯回头再试，比一次做对更了不起`);
    const home = tasks.find((e) => ['family', 'chore'].includes(e.cat) || /碗|扫|擦|衣服|收拾|帮/.test(e.label)); if (home) say(`${when}你做了「${home.label}」，家里因为你轻松多了，谢谢你`);
    const sp = l.find((e) => e.type === 'sport' || e.type === 'exercise' || (e.type === 'task' && e.cat === 'sport')); if (sp) say(`${when}你坚持运动了：${sp.label}。出了汗还不停下，真有劲`);
    const rd = l.find((e) => e.type === 'redeem'); if (rd) say(`${when}你把答应的事做到了，还赶走了一只捣蛋虫。知道错了就改，这很难得`);
    const any = tasks.find((e) => !out.some((t) => t.includes(e.label))); if (any && out.length < 3) say(`${when}「${any.label}」你做完了，这件小事我记住了`);
    return out;
  };
  const out = []; for (let k = 0; k < 4 && out.length < 2; k++) for (const t of from(S.addDays(d.day, -k))) if (out.length < 3) out.push(t);
  return out.length ? out : ['今天我看到你……（写一件你亲眼看到的小事），我很高兴'];
}

// 周报的文字版：发给家里另一个大人、老师都行。只有数字和做过的事，没有 emoji 和标签
const strip = (h) => String(h).replace(/<[^>]+>/g, '').replace(/^[^\u4e00-\u9fa5A-Za-z0-9「]+/, '').trim();
// 这周在游戏里花掉的（撤销了的、两台买重了没扣的不算）
export const shopWeek = (d) => { const ws = S.weekStart(d.day); return d.events.filter((e) => d.shop.paid.has(e.id) && e.day >= ws).reduce((a, e) => a + e.sun, 0); };
export function weekText(d, name, { good = [], tips = [] } = {}) {
  const ws = S.weekStart(d.day); const w = S.weekStats(d, ws); const p = S.weekStats(d, S.addDays(ws, -7)); const md = (x) => x.slice(5).replace('-', '/').replace(/\b0/g, '');
  const les = d.lessons.filter((l) => l.day >= ws && !l.side && !l.sprint && !l.cls); const T = les.reduce((a, l) => a + (l.total || 0), 0); const R = les.reduce((a, l) => a + (l.correct || 0), 0);
  const by = Object.entries(w.appBy).filter(([, m]) => m >= 1).sort((a, b) => b[1] - a[1]).map(([k, m]) => `${S.PLAY_MODES[k] || S.PLAY_MODES.other} ${Math.round(m)} 分钟`);
  return [`${name}的一周（${md(ws)}～${md(d.day)}）`,
    `任务做了 ${w.tasks} 件（上周 ${p.tasks} 件），作业写完 ${w.hwDays} 天，运动 ${w.sport} 次，陪家人 ${w.family} 次。`,
    les.length ? `课堂练了 ${les.length} 组题，正确率 ${T ? Math.round((R / T) * 100) : 0}%，错题本还有 ${d.math.mistakes.length} 道。` : '这周还没在课堂做题。',
    `App 里玩了 ${w.appMin} 分钟${by.length ? `：${by.join('、')}` : ''}。换了 ${w.gameMin} 分钟游戏时间。${shopWeek(d) ? `在游戏里花了 ${shopWeek(d)} 阳光。` : ''}`,
    `你夸了 ${w.cards} 次，记了 ${w.zombies} 只捣蛋虫${w.confessed ? `，TA 主动坦白 ${w.confessed} 次` : ''}。`,
    good.length ? `值得夸的：${good.map(strip).join('；')}。` : '', tips.length ? `小建议：${tips.map(strip).join('')}` : ''].filter(Boolean).join('\n');
}

// 任务体检：刚开始用、记录还不多时，替家长先挑好留哪些——做过的都留，再从每一类里轮着各拿一个，一共 18 个；「作业全部写完」一定留
export function suggestKeep(list, count = {}, n = 18) {
  const keep = list.filter((t) => t.key === 'hw_all' || count[t.key]).map((t) => t.key); const by = {}; for (const t of list) if (!keep.includes(t.key)) (by[t.cat] ||= []).push(t);
  for (const l of Object.values(by)) l.sort((a, b) => ((b.freq || 'day') === 'day') - ((a.freq || 'day') === 'day') || !!b.process - !!a.process);
  while (keep.length < n && Object.values(by).some((l) => l.length)) for (const l of Object.values(by)) if (l.length && keep.length < n) keep.push(l.shift().key);
  return keep;
}
