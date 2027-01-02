// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 家长中心 · 周报：这一周（和上周比）、学习、玩耍、卷子、阳光流水，用分段条换，一段一屏
import { PLAYS, GRAD_DAYS } from '../../web/data.js';
import { habitName } from '../../web/foes.js';
import { goodOf, isShop } from '../../web/sunshop.js';
import * as S from '../../web/store.js';
import { taskIcon } from '../../web/art.js';
import { toast, esc, confirmBox, weekHighlights } from '../../web/app.js';
import { copyText } from '../../web/platform.js';
import { sfx } from '../../web/sound.js';
import { unitById } from './index.js';
import { paperPage, openPaper, openPaperForm } from './paper.js';
import { weekText, shopWeek } from './praise.js';
import { ratio } from './pc-act.js';
import { P, PAGE, ACT, H, nameOf, ta, run, ic, head, card, note, none, main, link, seg, dayName, hm, kidChips, pageKid, form } from './pc-kit.js';

const TABS = [['week', '这周'], ['study', '学习'], ['play', '玩耍'], ['paper', '卷子'], ['sun', '流水']];
PAGE.week = { title: '周报', draw() {
  const kid = pageKid(); const d = S.derive(kid); const t = P.seg.week || 'week';
  return `${kidChips()}${seg('week', TABS, t)}${{ week: tWeek, study: tStudy, play: tPlay, paper: tPaper, sun: tSun }[t](d, kid)}`;
} };
const two = (d) => { const ws = S.weekStart(d.day); return [ws, S.weekStats(d, ws), S.weekStats(d, S.addDays(ws, -7))]; };
const diff = (v, p, less, unit = '') => (v === p ? '<small>和上周一样</small>' : `<small class="${(v > p) !== !!less ? 'up' : 'down'}">比上周${v > p ? '多' : '少'} ${Math.abs(v - p)}${unit}</small>`);
const box = (name, v, sub) => `<span class="pa-box"><i>${name}</i><b>${v}</b>${sub}</span>`;
// 小建议：按这周和上周的数，只说最要紧的两条
export function weekTips(w, last, kid) {
  const t = []; const who = ta(kid);
  if (w.zombies > last.zombies) t.push(`捣蛋虫比上周多了 ${w.zombies - last.zombies} 只，先找${who}聊聊原因，别急着加罚。`);
  if (!w.cards) t.push(`这周还没发夸夸卡，找一件具体的小事夸夸${who}。`);
  if (w.hwDays < 4 && w.tasks) t.push('作业写完的天数偏少，看看是不是开始得太晚。');
  if (w.sport < 2) t.push('运动有点少，周末安排一次户外吧。');
  if (w.appMin + w.gameMin > last.appMin + last.gameMin + 60) t.push(`玩的时间比上周多了 ${w.appMin + w.gameMin - last.appMin - last.gameMin} 分钟，留意睡眠。`);
  if (w.process === 0 && w.tasks) t.push('这周没有「用心做」的任务，可以一起试一次「专注 25 分钟」。');
  return t.slice(0, 2);
}
const lines = (l) => l.map((x) => `<p class="pa-line">${x}</p>`).join('');
function tWeek(d, kid) {
  const [, w, p] = two(d); const good = weekHighlights(w, p).slice(0, 3); const tips = weekTips(w, p, kid); const near = d.gradStatus.filter((g) => g.days > 0 && g.days < GRAD_DAYS).length;
  return `<div class="pa-boxes">${[['任务', 'tasks'], ['作业写完', 'hwDays', 0, '天'], ['用心做', 'process'], ['运动', 'sport'], ['陪家人', 'family'], ['捣蛋虫', 'zombies', 1]].map(([n, k, less, u]) => box(n, `${w[k]}${u ? `<small>${u}</small>` : ''}`, diff(w[k], p[k], less))).join('')}</div>
    <div class="pa-cols"><div>${ratio(d, kid)}${good.length ? card(`${head('值得夸的')}${lines(good)}`) : ''}</div><div>${tips.length ? card(`${head('小建议')}${lines(tips)}`) : ''}
    ${card(`${near ? link({ pic: ic('cap', 22), t: '快毕业的任务', v: `${near} 个`, go: 'near' }) : ''}<button class="pa-row pa-tap" data-a="week-copy">${ic('scroll', 22)}${main('复制成文字', '发给家里别的大人看')}<i class="pa-go">›</i></button>`)}</div></div>`;
}
PAGE.near = { title: '快毕业的任务', draw() { const l = S.derive(pageKid()).gradStatus.filter((g) => g.days > 0 && g.days < GRAD_DAYS).sort((a, b) => b.days - a.days); return `${kidChips()}${note(`做满 ${GRAD_DAYS} 天就能毕业`)}${card(l.map((g) => `<div class="pa-row"><span class="pa-ic">${taskIcon(g.task, 26)}</span>${main(esc(g.task.label))}<span class="pa-v">${g.days}/${GRAD_DAYS} 天</span></div>`).join('') || none('还没有'))}`; } };
ACT['week-copy'] = async () => {
  const kid = pageKid(); const d = S.derive(kid); const [, w, p] = two(d); const text = weekText(d, S.kidName(kid), { good: weekHighlights(w, p), tips: weekTips(w, p, kid) });
  if (await copyText(text)) { sfx.confirm(); toast('复制好了，去微信里粘贴就行'); } else form('这一周', `<textarea class="pa-ta" rows="10" aria-label="周报文字">${esc(text)}</textarea><p class="pa-note">这台设备不让自动复制，长按选中再复制</p>`, { ok: '好的', cancel: '关闭', onOk: () => true });
};

// ---------- 学习 ----------
const real = (l) => !l.side && !l.sprint;
const rateOf = (l) => { l = l.filter((x) => !x.cls); const t = l.reduce((a, x) => a + (x.total || 0), 0); return t ? l.reduce((a, x) => a + (x.correct || 0), 0) / t : null; };
const pct = (r) => (r == null ? '—' : `${Math.round(r * 100)}%`);
const unitName = (d, id) => { const n = unitById(id)?.name || d.lessons.find((l) => l.unit === id && l.name)?.name; return n ? `${id[0] === 'e' ? '英语' : id[0] === 'c' ? '语文' : '数学'} · ${n}` : ''; };
const unitsOf = (d) => Object.entries(d.math.units).filter(([, u]) => u.total).map(([id, u]) => ({ name: unitName(d, id), rate: (u.right || 0) / u.total, sets: u.sets })).filter((x) => x.name).sort((a, b) => a.rate - b.rate);
const plain = (h) => esc(String(h).replace(/<button[\s\S]*?<\/button>/g, '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 80));
function wrongsOf(d, ws) {
  const m = {}; for (const l of [...d.lessons, ...(d.gquizzes || [])]) if (l.day >= ws) for (const w of l.wrong || []) { const x = (m[String(w.q)] ||= { w, n: 0, picks: [] }); x.n++; if (w.pick) x.picks.push(w.pick); }
  return Object.values(m).sort((a, b) => b.n - a.n);
}
function tStudy(d) {
  const ws = S.weekStart(d.day); const weekOf = (from, to) => d.lessons.filter((l) => real(l) && l.day >= from && l.day < to); const week = weekOf(ws, '9999'); const gz = (d.gquizzes || []).filter((g) => g.day >= ws);
  if (!d.lessons.length && !gz.length && !d.asks.length) return none('还没在课堂做过题');
  const trend = [3, 2, 1].map((k) => ({ k, r: rateOf(weekOf(S.addDays(ws, -7 * k), S.addDays(ws, -7 * (k - 1)))) })).concat([{ k: 0, r: rateOf(week) }]);
  const days = new Set([...week, ...gz].map((l) => l.day)).size; const units = unitsOf(d); const weak = units.filter((x) => x.rate < 0.6); const wrongs = wrongsOf(d, ws); const did = [...new Set(week.filter((l) => !l.review && !l.raid && l.unit).map((l) => l.unit))].map((u) => unitName(d, u)).filter(Boolean);
  // 游戏里答的题
  const g = gz.filter((x) => x.src === 'game').flatMap((x) => Object.values(x.ru || {})); const gT = g.reduce((a, r) => a + r[1], 0); const gR = g.reduce((a, r) => a + r[0], 0); const fixed = d.events.filter((e) => e.type === 'mfix' && !e.miss && e.day >= ws).length;
  // 互动课：课后首答、隔天首答
  const cls = week.filter((l) => l.cls); const checks = gz.filter((l) => l.check); const rec = week.flatMap((l) => Object.values(l.recall || {})); const score = (l) => (l.length ? `${l.filter((x) => x === 'first').length}/${l.length}` : '待练'); const again = [...new Set(cls.filter((l) => l.independent === false).map((l) => esc(l.name)))];
  const rr = week.filter((l) => l.raid); const arena = d.lessons.find((l) => l.arena && l.week === ws); const boss = d.lessons.some((l) => l.mbossWin === ws);
  const asks = d.asks.filter((e) => e.day >= ws);
  const more = [did.length ? `这周练的：${did.map(esc).join('、')}` : '', gT ? `游戏里答了 ${gT} 题，对 ${gR} 题` : '', fixed ? `改对错题 ${fixed} 次` : '', rr.length ? `花园行动玩了 ${rr.length} 局，正确率 ${pct(rateOf(rr))}` : '', arena ? `擂台答对 ${arena.correct}/${arena.total}` : '', boss ? '打倒了错题巨尸' : '',
    cls.length || checks.length || rec.length ? `互动课完成 ${cls.length} 节。课后首答正确 ${score(checks.map((l) => l.check.result))}，提示后改对 ${checks.filter((l) => l.check.result === 'retry').length} 道。隔天换题首答正确 ${score(rec)}` : '',
    again.length ? `可以再讲一遍：${again.join('、')}` : '', cls.some((l) => l.spoke) ? `孩子自报开口练习 ${cls.filter((l) => l.spoke).length} 次` : '', cls.some((l) => l.readMode) ? '有听力题改为看文字练习' : ''].filter(Boolean);
  return `<div class="pa-math"><div class="pa-nums"><span><b>${days}</b>天在学</span><span><b>${week.length}</b>组题</span><span><b>${pct(rateOf(week))}</b>正确率</span><span><b>${d.math.mistakes.length}</b>道错题</span></div>
    <div class="pa-cols"><div>${card(`${head('正确率，最近四周')}<div class="pa-trend">${trend.map((t) => `<span><b>${pct(t.r)}</b><i><em style="height:${t.r == null ? 0 : Math.max(6, Math.round(t.r * 100))}%"></em></i><small>${t.k ? `${t.k} 周前` : '这周'}</small></span>`).join('')}</div>`)}
    ${card(`${link({ pic: ic('pencil', 22), t: '这周错的题', v: wrongs.length ? `${wrongs.length} 道` : '没有', go: 'wrongs' })}${asks.length ? link({ pic: ic('search', 22), t: '这周拍的题', v: `${asks.length} 道`, go: 'asks' }) : ''}${link({ pic: ic('chart', 22), t: '每个单元的正确率', s: weak.length ? `还不稳：${weak.slice(0, 2).map((x) => esc(x.name)).join('、')}` : '', v: `${units.length} 个`, go: 'units' })}`)}</div>
    <div>${more.length ? card(`${head('这周还做了')}${lines(more)}`) : ''}</div></div></div>`;
}
PAGE.wrongs = { title: '这周错的题', draw() { const d = S.derive(pageKid()); return `${kidChips()}${card(wrongsOf(d, S.weekStart(d.day)).slice(0, 15).map((x) => `<div class="pa-row">${main(plain(x.w.q), `答案：${esc(String(x.w.a).slice(0, 40))}${x.picks.length ? `，孩子答的：${[...new Set(x.picks)].slice(0, 3).map((p) => esc(String(p))).join('、')}` : ''}`)}${x.n > 1 ? `<span class="pa-v">${x.n} 次</span>` : ''}</div>`).join('') || none('这周没有错题'))}`; } };
// 这周拍的题（拍题讲解）：问了什么、卡在哪一步
PAGE.asks = { title: '这周拍的题', draw() { const d = S.derive(pageKid()); const ws = S.weekStart(d.day); return `${kidChips()}${card(d.asks.filter((e) => e.day >= ws).reverse().slice(0, 30).map((e) => `<div class="pa-row">${main(esc(e.raw), `${esc(e.point)}，答案 ${esc(e.a)}。${e.stuck.length ? `卡在：${e.stuck.map(esc).join('；')}` : e.mine === false ? '自己先算错了，后来跟着做对了' : '没卡住'}`)}<span class="pa-v">${e.won === null ? '' : e.won ? '会了' : '再练'}</span></div>`).join('') || none('这周没拍过题'))}`; } };
PAGE.units = { title: '每个单元的正确率', draw() {
  const l = unitsOf(S.derive(pageKid())); const f = P.seg.unit || 'weak'; const show = l.filter((x) => (x.rate < 0.6) === (f === 'weak'));
  return `${kidChips()}${seg('unit', [['weak', `还不稳 ${l.filter((x) => x.rate < 0.6).length}`], ['ok', `学会了 ${l.filter((x) => x.rate >= 0.6).length}`]], f)}${f === 'weak' && show.length ? note('饭桌上可以聊聊这些；有「难点讲解」的单元可以陪着看一遍') : ''}${card(show.map((x) => `<div class="pa-row pa-unit">${main(esc(x.name), `练了 ${x.sets} 组`)}<i class="pa-bar"><em style="width:${Math.round(x.rate * 100)}%"></em></i><span class="pa-v">${pct(x.rate)}</span></div>`).join('') || none(f === 'weak' ? '没有不稳的单元' : '还没有'))}`;
} };

// ---------- 玩耍 ----------
function tPlay(d, kid) {
  const [, w, p] = two(d); const by = Object.entries(w.appBy).filter(([, m]) => m >= 0.5).sort((a, b) => b[1] - a[1]); const top = by[0]?.[1] || 1; const cap = S.playCap(d);
  return `<div class="pa-boxes two">${box('App 里玩', `${w.appMin}<small>分钟</small>`, diff(w.appMin, p.appMin, 1, ' 分钟'))}${box('换的游戏时间', `${w.gameMin}<small>分钟</small>`, diff(w.gameMin, p.gameMin, 1, ' 分钟'))}</div>
    ${card(`${head('App 里玩了哪些', `<span class="pa-v">今天 ${Math.round(S.playedSec(d) / 60)}${cap == null ? '' : `/${cap}`} 分</span>`)}${by.map(([k, m]) => `<div class="pa-row pa-unit">${main(esc(S.PLAY_MODES[k] || S.PLAY_MODES.other))}<i class="pa-bar"><em style="width:${Math.max(4, Math.round((m / top) * 100))}%"></em></i><span class="pa-v">${Math.max(1, Math.round(m))} 分</span></div>`).join('') || none('这周还没玩')}`)}
    ${card(link({ pic: ic('timer', 22), t: '改每天能玩多久', go: 'r_app' }))}
    ${note(`「App 里玩」算的是：${PLAYS.map((x) => x.name).join('、')}。停在画面上不动、切到后台都不算；上课、做题、做任务、日常运动也不算。「换的游戏时间」是花阳光换的、在 App 外面玩的，两样分开记。这次更新以前只记了对战、冒险和棋局`)}`;
}

// ---------- 卷子 ----------
let quota = null; let asked = 0; // 今天还剩几次、这个月用了多少：打开这一段时问一次服务器
function askQuota() { if (Date.now() - asked < 20000) return; asked = Date.now(); S.paperApi('state', { method: 'GET' }).then((r) => { quota = r; H.draw(); }).catch(() => { quota = { off: 1 }; H.draw(); }); }
const tPaper = (d, kid) => { askQuota(); return paperPage(kid, quota); };
ACT['paper-new'] = () => openPaperForm({ kid: pageKid(), grade: S.gradeNum(pageKid()) || 4, quota, hold: (v) => { P.picking = v; }, touch: () => H.touch(), done: () => { asked = 0; H.draw(); } });
ACT['paper-see'] = (b) => openPaper(b.dataset.id, { kid: pageKid(), done: () => H.draw() });

// ---------- 阳光流水 ----------
const NAME = { task: '任务', exercise: '运动', zombie: '捣蛋虫', whisper: '悄悄话', redeem: '赶走捣蛋虫', spend: '兑换', bonus: '奖励', pledge: '合买', family_buy: '合买兑换', deliver: '兑现', card: '夸夸卡', restday: '没作业', approve: '确认', reject: '这次不算', wish: '心愿', wish_price: '心愿定价', wish_decline: '心愿不行', paper: '试卷错题', paper_off: '删掉试卷', boss: 'Boss', graduate: '毕业', fusion: '融合', adventure: '冒险', upgrade: '升级', raid: '夜袭', battle: '对战', sport: '运动打卡', skin: '皮肤', activate: '激活卡牌', gift: '送种子', growth: '成长记录', playmore: '多给时间' };
const OUT = ['zombie', 'spend', 'upgrade', 'skin', 'cskin', 'pledge']; const BUY = ['spend', 'upgrade', 'skin', 'cskin', 'pledge', 'family_buy']; const BULK = ['battle', 'adventure', 'raid', 'fusion', 'activate', 'upgrade', 'gift', 'boss'];
const nameNow = (e) => (e.type === 'redeem' ? habitName(e.label) : e.label || ''); let limit = 40; const open = new Set();
function delta(e, d) {
  let n = OUT.includes(e.type) ? -(e.sun || 0) : e.sun || 0; let tag = '';
  if (['task', 'exercise', 'sport'].includes(e.type)) { const v = d.verdict.get(e.id); if (v?.type === 'reject') { tag = v.slip ? '点错了' : '不算'; n = 0; } else if (e.pending && !v) { tag = '等确认'; n = 0; } }
  if (isShop(e) && !d.shop.paid.has(e.id) && !d.undoOf.has(e.id)) { tag = '重复的，没扣'; n = 0; }
  if (e.type === 'approve' || e.type === 'reject') n = 0; if (e.type === 'zombie' && e.confessed) tag = '自己说的'; return { n, tag };
}
function tSun(d, kid) {
  const f = P.seg.sun || 'all'; const all = S.getRaw().events.filter((e) => NAME[e.type] && (e.kid || S.FIRST_KID) === kid); const sign = (n) => `<span class="pa-sun ${n < 0 ? 'neg' : ''}">${n ? `${n > 0 ? '+' : ''}${n}` : ''}</span>`;
  const rows = all.slice(-limit).reverse().map((e) => ({ e, ...delta(e, d), off: d.undoOf.has(e.id) })).filter((r) => (f === 'all' ? true : f === 'earn' ? r.n > 0 : f === 'buy' ? BUY.includes(r.e.type) : r.e.type === 'zombie'));
  // 连着的同一天、同一件事合成一组；对战、冒险这种一串的按种类合
  const key = (r) => `${r.e.day}|${r.e.type}|${BULK.includes(r.e.type) ? '' : r.e.label}|${r.off}`; const gs = []; for (const r of rows) { const g = gs[gs.length - 1]; if (g?.key === key(r)) g.l.push(r); else gs.push({ key: key(r), l: [r] }); }
  const one = (r, sub) => `<button class="pa-row pa-tap ${r.off ? 'pa-off' : ''} ${sub ? 'pa-sub' : ''}" data-a="ev" data-id="${r.e.id}">${main(esc(nameNow(r.e) || NAME[r.e.type]), `${dayName(r.e.day, d.day)} ${hm(r.e.ts)}，${NAME[r.e.type]}${r.tag ? `，${r.tag}` : ''}${r.off ? '，已撤销' : ''}`)}${sign(r.n)}</button>`;
  return `${seg('sun', [['all', '全部'], ['earn', '赚到'], ['buy', '花掉'], ['zombie', '捣蛋虫']], f)}${note(`点一条可以撤销，撤销后还能恢复${shopWeek(d) ? `。这周在游戏里花了 ${shopWeek(d)} 阳光` : ''}`)}
    ${card(gs.map((g) => { if (g.l.length === 1) return one(g.l[0]); const r = g.l[0]; const on = open.has(g.key); return `<button class="pa-row pa-tap ${r.off ? 'pa-off' : ''}" data-a="ev-open" data-k="${esc(g.key)}">${main(`${BULK.includes(r.e.type) ? NAME[r.e.type] : esc(nameNow(r.e))} ×${g.l.length}`, `${dayName(r.e.day, d.day)}，${on ? '收起' : '点开看每一条'}`)}${sign(g.l.reduce((a, x) => a + x.n, 0))}</button>${on ? g.l.map((x) => one(x, true)).join('') : ''}`; }).join('') || none('没有记录'))}
    ${all.length > limit ? '<button class="pa-more" data-a="ev-more">看更早的</button>' : ''}`;
}
ACT['ev-open'] = (b) => { const k = b.dataset.k; if (open.has(k)) open.delete(k); else open.add(k); sfx.tap(); H.draw(); };
ACT['ev-more'] = () => { limit += 60; H.draw(); };
ACT.ev = async (b) => {
  const ev = S.getRaw().events.find((x) => x.id === b.dataset.id); if (!ev) return; const kid = ev.kid || S.FIRST_KID; const d = S.derive(kid);
  if (d.undoOf.has(ev.id)) { if (await confirmBox({ title: '恢复这条记录？', body: `「${esc(nameNow(ev))}」`, ok: '恢复', cancel: '算了' })) run(() => S.restore(ev.id)); return; }
  const gain = ['task', 'exercise', 'bonus', 'card', 'redeem'].includes(ev.type) ? ev.sun || 0 : 0;
  if (isShop(ev)) { // 在游戏里花的：退多少、东西会怎样，先说清楚
    const n = d.shop.back(ev); if (await confirmBox({ title: '撤销这条记录？', body: `「${esc(nameNow(ev))}」，${n ? `${nameOf(kid)}会拿回 ${n} 阳光` : '这条本来就没扣，阳光不变'}${n && goodOf(ev.item) ? `<br>${goodOf(ev.item).back}` : ''}`, ok: '撤销', cancel: '不撤销', danger: true })) run(() => S.undo(ev.id)); return;
  }
  if (await confirmBox({ title: '撤销这条记录？', body: `「${esc(nameNow(ev))}」${gain ? `，${nameOf(kid)}会少 ${gain} 阳光` : ''}${gain > d.balance ? `<br><b>撤销后阳光会变成负数（${d.balance - gain}）</b>` : ''}`, ok: '撤销', cancel: '不撤销', danger: true })) run(() => S.undo(ev.id));
};
