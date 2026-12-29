// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 家长中心 · 今天：等你确认的、孩子今天做了什么、可以夸哪一句；「要处理的」「今天做了什么」各是一页
import { ZOMBIES, GRAD_DAYS, GRAD_WINDOW, HABIT_SUN } from '../../web/data.js';
import * as S from '../../web/store.js';
import { zombieSvg, uiIcon, taskIcon } from '../../web/art.js';
import { toast, esc, confirmBox } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { dayLog, dayNums, praises } from './praise.js';
import { waitMakes, makeRow, makeCount } from './pc-make.js';
import { P, PAGE, ACT, H, whoKids, mixed, many, kidAv, nameOf, ta, asKid, run, undoToast, ic, head, card, note, none, main, num, link, seg, dayName, hm, pageKid, form, local, bindLocal, scopeKid } from './pc-kit.js';

const mine = () => new Set(whoKids().map((k) => k.id));
const pendings = () => { const ids = mine(); return S.allPending().filter((p) => ids.has(p.kid || S.FIRST_KID)).sort((a, b) => b.ts - a.ts); };
const allOf = (pick) => whoKids().flatMap((k) => pick(S.derive(k.id)).map((x) => ({ ...x, kid: x.kid || k.id })));
export const freshWhispers = (d) => { const from = S.addDays(d.day, -6); return d.zombies.filter((z) => z.confessed && !z.reply && z.day >= from); }; // 7 天没回的才算要处理
const findZombie = (id) => S.kids().flatMap((k) => S.derive(k.id).zombies).find((z) => z.id === id);
const findWish = (id) => S.kids().flatMap((k) => S.derive(k.id).wishes).find((w) => w.id === id);
// 等你兑现：合买的只算一张
function coupons() { const seen = new Map(); for (const k of whoKids()) for (const c of S.derive(k.id).couponsWaiting) if (!seen.has(c.id)) seen.set(c.id, { ...c, kid: k.id }); return [...seen.values()].sort((a, b) => a.ts - b.ts); }
const av = (id) => (mixed() ? `<span class="pa-av">${kidAv(id || S.FIRST_KID, 28)}</span>` : '');

// 要处理的，分几类；今天这页只写几件，点进去一类一类看
const TODO = [
  ['wait', '等确认', pendings, (p) => waitRow(p)],
  ['pay', '等兑现', coupons, (c, d) => { const n = S.daysBetween(c.day, d.day); return `<div class="pa-row">${mixed() ? `<span class="pa-av">${c.family ? uiIcon('friends', 28) : kidAv(c.kid, 28)}</span>` : ''}${main(esc(c.label), `${dayName(c.day, d.day)}换的${n >= 3 ? `，<em class="pa-late">等了 ${n} 天</em>` : ''}`)}<button class="btn small" data-a="deliver" data-id="${c.id}">兑现了</button></div>`; }],
  ['wish', '心愿', () => allOf((d) => d.wishes.filter((w) => w.status === 'pending')), (w, d) => `<div class="pa-row">${av(w.kid)}${main(esc(w.note), `${dayName(w.day, d.day)}许的愿`)}<button class="btn small" data-a="wish" data-id="${w.id}">定价</button></div>`],
  ['say', '悄悄话', () => allOf(freshWhispers), (z) => `<div class="pa-row">${av(z.kid)}${main(esc(z.label), z.note ? `“${esc(z.note)}”` : sayText(z))}<button class="btn small" data-a="whisper" data-id="${z.id}">回复</button></div>`],
  ['make', '作品', waitMakes, makeRow],
  ['grad', '可以毕业', () => allOf((d) => d.gradEligible.map((g) => ({ ...g, id: g.task.key }))), (g) => `<div class="pa-row">${av(g.kid)}<span class="pa-ic">${taskIcon(g.task, 28)}</span>${main(esc(g.task.label), `最近 ${GRAD_WINDOW} 天做了 ${g.days} 天`)}<button class="btn small" data-a="graduate" data-key="${g.task.key}" data-kid="${g.kid}">毕业</button></div>`],
];
export const todoCount = () => TODO.reduce((a, [, , list]) => a + list().length, 0);
let saying = ''; // 点了「不算」的那一件：先问是没做到，还是点错了
function waitRow(p) {
  const d = S.derive();
  if (saying === p.id) return `<div class="pa-row pa-wrap">${av(p.kid)}${main(`「${esc(p.label)}」为什么不算？`, '点错了的不会记成没做到')}<div class="pa-three"><button class="btn ghost small" data-a="no-keep">取消</button><button class="btn ghost small" data-a="no-slip" data-id="${p.id}">是点错了</button><button class="btn red small" data-a="no-real" data-id="${p.id}">没做到</button></div></div>`;
  return `<div class="pa-row">${av(p.kid)}${main(esc(p.label), `${p.day === d.day ? '' : `${dayName(p.day, d.day)} `}${hm(p.ts)}，+${p.sun} 阳光${p.reps ? `，${p.reps} 次` : ''}${p.surprise ? '，惊喜双倍' : ''}`)}<button class="btn small ghost" data-a="no" data-id="${p.id}">不算</button><button class="btn small" data-a="yes" data-id="${p.id}">确认</button></div>`;
}
const allBtn = (l) => (l.length > 1 ? `<button class="btn small" data-a="yes-all">全部确认 +${l.reduce((a, p) => a + p.sun, 0)}</button>` : '');

// ---------- 首页 ----------
// 第一次进来三件事：留 15～20 个任务、看一眼奖励价、定每天玩多久。做过一件勾一件，也可以收起来
const SETUP = [['tasks', 'check', '留 15～20 个任务', '太多孩子只挑容易的做'], ['shop', 'shop', '看一眼奖励的价格', '认真的一天约赚 100～150 阳光'], ['cap', 'r_app', '定每天玩多久', '先按上学日 40、休息日 90 分钟']];
export const setupState = () => { const s = { ...(S.settings('').pcSetup || {}) }; if (S.kids().every((k) => S.activeTasks(k.id).length <= 20)) s.tasks = 1; return s; };
export function setupDone(k) { const s = S.settings('').pcSetup || {}; if (!s[k]) S.setSettings({ pcSetup: { ...s, [k]: 1 } }); }
function setupCard() {
  const s = setupState(); const left = SETUP.filter(([k]) => !s[k]); if (s.off || !left.length) return '';
  return card(`${head(`先花 3 分钟设好`, '<button class="pa-text" data-a="setup-off">以后再说</button>')}${SETUP.map(([k, go, t, n]) => (s[k] ? `<div class="pa-row pa-ok">${ic('star', 22)}${main(t)}<span class="pa-v">好了</span></div>` : link({ pic: ic(k === 'cap' ? 'timer' : k === 'shop' ? 'shop' : 'tasks', 22), t, s: n, go }))).join('')}`);
}
function banners() {
  const y = S.getSyncStatus(); const skew = Math.round(Math.abs(y.skew || 0) / 60000); const b = (t, s, go) => `<button class="pa-warn" data-go="${go}">${main(t, s)}<i class="pa-go">›</i></button>`;
  return `${S.storage.error ? b('这台设备存不下新记录了', '请尽快同步，或者导出一份备份', 'data') : ''}${skew > 10 ? b(`这台设备的时间差了 ${skew} 分钟`, '去系统设置里打开「自动设置时间」，不然记录会记到别的日子', 'guide:trouble') : ''}${y.shut && !y.disabled ? b(esc(y.shut), '孩子照样能玩，续上以后自动补传', 'data') : ''}${!y.shut && y.until && y.until - Date.now() < 7 * 864e5 && y.until > Date.now() ? b(`家庭密钥还有 ${Math.ceil((y.until - Date.now()) / 864e5)} 天到期`, '找管理员续一下，不然到期后不能同步', 'data') : ''}${y.needKey && !y.disabled ? b('家庭密钥不对，没有同步', '点这里重新输入', 'data') : ''}`;
}
const LOG_ROW = (x, who = '') => `<div class="pa-log"><span class="pa-at">${x.at}</span>${who}${uiIcon(x.ic, 22)}${main(esc(x.t), esc(x.s))}</div>`;
PAGE.today = { title: '家长中心', draw() {
  const setup = setupCard(); const show = setup ? 2 : 3; const wait = pendings(); const others = TODO.slice(1).map(([k, t, list]) => [k, t, list().length]).filter((x) => x[2]); const kids = whoKids();
  const line = (k) => { const d = S.derive(k.id); const n = dayNums(d); const cap = S.playCap(d); return `<button class="pa-row pa-tap" data-go="day:${k.id}">${kidAv(k.id, 34)}${main(many() ? esc(k.nickname) : '今天', `做了 ${n.tasks} 件，学了 ${n.sets} 组${d.restToday ? '，今天没作业' : d.gateOpen ? '，作业写完了' : ''}`)}<span class="pa-v">玩了 ${n.play}${cap == null ? '' : `/${cap}`} 分</span><i class="pa-go">›</i></button>`; };
  const log = kids.flatMap((k) => dayLog(S.derive(k.id)).map((x) => ({ ...x, kid: k.id }))).sort((a, b) => b.ts - a.ts); const best = kids.map((k) => [k.id, dayNums(S.derive(k.id))]).sort((a, b) => b[1].tasks + b[1].sets - a[1].tasks - a[1].sets)[0][0]; const say = praises(S.derive(best))[0];
  return `${banners()}${setup}<div class="pa-cols"><div>
    ${wait.length ? card(`${head(`等你确认 ${num(wait.length)}`, allBtn(wait))}${wait.slice(0, show).map(waitRow).join('')}${wait.length > show ? `<button class="pa-more" data-go="todo:wait">还有 ${wait.length - show} 件，全部看</button>` : ''}`) : ''}
    ${others.length ? card(others.map(([k, t, n]) => link({ t, n, go: `todo:${k}` })).join('')) : ''}
    ${card(`${wait.length || others.length ? '' : `<div class="pa-calm">${uiIcon('star', 22)}<b>都处理完了</b></div>`}${kids.map(line).join('')}`)}</div><div>
    ${card(`${head('今天做了什么')}${log.slice(0, 3).map((x) => LOG_ROW(x, av(x.kid))).join('') || none('今天还没有记录')}${log.length > 3 ? `<button class="pa-more" data-go="day:${kids.length === 1 ? kids[0].id : best}">看全部 ${kids.length === 1 ? log.length : ''}</button>` : ''}`)}
    ${card(`${head(many() ? `可以夸${nameOf(best)}一句` : '可以夸一句')}<p class="pa-say">${esc(say)}</p><button class="btn small ghost" data-a="praise" data-kid="${best}">写成夸夸卡</button>`)}
    ${makeCount() ? card(link({ t: '孩子的作品', n: makeCount(), go: 'makes' })) : ''}</div></div>`;
} };
ACT['setup-off'] = () => { S.setSettings({ pcSetup: { ...(S.settings('').pcSetup || {}), off: 1 } }); toast('收起来了，这三样都在「任务和奖励」「设置」里'); };

// ---------- 要处理的 ----------
PAGE.todo = { title: '要处理的', draw(a) {
  const d = S.derive(); const l = TODO.map(([k, t, list, row]) => ({ k, t, list: list(), row })); const some = l.filter((x) => x.list.length || x.k === a); const cur = some.find((x) => x.k === (P.seg.todo || a)) || some[0];
  if (!cur) return none('都处理完了'); return `${some.length > 1 ? seg('todo', some.map((x) => [x.k, x.t, x.list.length]), cur.k) : ''}
    ${card(`${cur.k === 'wait' && cur.list.length > 1 ? head(`一共 ${cur.list.length} 件`, allBtn(cur.list)) : ''}${cur.list.map((x) => cur.row(x, d)).join('') || none('这一类处理完了')}`)}
    ${cur.k === 'grad' ? note(`${GRAD_WINDOW} 天里做满 ${GRAD_DAYS} 天就能毕业：以后孩子自己打卡，不用你输密码，每次 ${HABIT_SUN} 阳光`) : ''}`;
} };
ACT.yes = (b) => { const e = run(() => S.approve(b.dataset.id)); if (!e) return; sfx.sun(); undoToast(`确认了「${esc(e.label || '')}」`, e); };
ACT['yes-all'] = () => { const l = pendings().map((p) => run(() => S.approve(p.id))).filter(Boolean); if (!l.length) return; sfx.sun(); undoToast(`确认了 ${l.length} 件`, l); };
ACT.no = (b) => { saying = b.dataset.id; sfx.tap(); H.draw(); };
ACT['no-keep'] = () => { saying = ''; sfx.tap(); H.draw(); };
const reject = (slip) => (b) => { saying = ''; const e = run(() => S.reject(b.dataset.id, { slip })); if (e) undoToast(slip ? '拿掉了，没有记成「没做到」' : `「${esc(e.label || '')}」这次不算`, e); H.draw(); };
ACT['no-real'] = reject(false); ACT['no-slip'] = reject(true);
ACT.deliver = (b) => { const e = run(() => S.deliverCoupon(b.dataset.id)); if (e) { sfx.win(); undoToast('兑现了，孩子那边会看到「奖励到手」', e); } };
ACT.graduate = async (b) => {
  const t = S.findTask(b.dataset.key); const kid = b.dataset.kid;
  if (await confirmBox({ title: `让${S.kidName(kid)}的「${t.label}」毕业？`, body: `以后${ta(kid)}自己打卡，不用你输密码，每次 ${HABIT_SUN} 阳光。记得当面夸一句`, ok: '毕业', cancel: '再等等' }) && run(() => asKid(kid, () => S.graduate(t.key)))) { sfx.win(); toast('毕业了'); }
};
// 悄悄话：点一句现成的，或者自己写。「只是想说说」（whisper 事件，列表里带 talk）不是做错事，回信用倾听的口气
const QUICK = ['谢谢你告诉我，你很勇敢！', '没关系，我们一起想办法。', '说出来就好，爸爸妈妈不生气。'];
const HEAR = ['谢谢你愿意告诉我，我在听。', '听起来你有话想说，想不想抱一抱？', '晚上我们坐一会儿，你慢慢说给我听。'];
export const sayText = (z) => (z.talk ? '没写字，可能想和你聊聊' : '没写想说的话');
ACT.whisper = (b) => {
  const z = findZombie(b.dataset.id); if (!z) return; const def = z.talk ? null : ZOMBIES.find((x) => x.key === z.key);
  const f = form('回复悄悄话', `<div class="pa-row">${z.talk ? uiIcon('heart', 34) : zombieSvg(z.key, 40)}${main(esc(z.label), z.note ? `孩子说：${esc(z.note)}` : sayText(z))}</div><div class="pa-quick">${(z.talk ? HEAR : QUICK).map((t) => `<button data-q="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <textarea class="pa-ta" maxlength="60" rows="3" placeholder="${z.talk ? '先听，不急着讲道理' : '先肯定说出来的勇气，再一起想办法'}" aria-label="回复">${esc(z.reply?.note || '')}</textarea>${def?.redeem ? note(`赶走办法：${esc(def.redeem)}`) : ''}`, { ok: '发给孩子', onOk: (el) => { if (!run(() => S.replyConfess(z.id, el.querySelector('.pa-ta').value.trim()))) return false; sfx.win(); toast('回复好了，下次打开就能看到'); return true; } });
  f.el.addEventListener('click', (e) => { const q = e.target.closest('button[data-q]'); if (q) f.el.querySelector('.pa-ta').value = q.dataset.q; });
};
ACT.wish = (b) => {
  const w = findWish(b.dataset.id); if (!w) return; const st = { price: 300 };
  const f = form(`给「${esc(w.note)}」定价`, `<div class="pa-quick row">${[100, 300, 500, 1000].map((n) => `<button data-q="${n}">${n}</button>`).join('')}</div><div class="pa-row">${main('多少阳光', '认真的一天约赚 100～150')}${local('price', st.price, '阳光')}</div>`, { ok: '定价', cancel: '这次不行', onOk: () => { if (!run(() => S.priceWish(w.id, st.price))) return false; sfx.coin(); toast('定好了，孩子下次打开就能看到'); return true; }, onNo: () => form(`「${esc(w.note)}」这次不行`, '<textarea class="pa-ta" maxlength="60" rows="3" placeholder="比如：太贵了，我们一起换一个小一点的？" aria-label="原因"></textarea><p class="pa-note">写一句原因，孩子看得到</p>', { ok: '告诉孩子', onOk: (el) => { const v = el.querySelector('.pa-ta').value.trim(); if (!v) { toast('写一句原因吧'); return false; } if (run(() => S.declineWish(w.id, v))) toast('已经告诉孩子原因'); return true; } }) });
  bindLocal(f.el, st, { price: [50, 1, 5000] }); f.el.addEventListener('click', (e) => { const q = e.target.closest('button[data-q]'); if (q) { st.price = Number(q.dataset.q); f.el.querySelector('[data-lsin="price"]').value = st.price; } });
};

// ---------- 一个孩子的今天 ----------
const DAY_SEG = [['all', '全部'], ['task', '任务'], ['study', '学习'], ['play', '玩']];
PAGE.day = { title: '今天做了什么', draw(a) {
  const kid = P.seg.dayKid || (S.kids().some((k) => k.id === a) ? a : pageKid()); const d = S.derive(kid); const n = dayNums(d); const cap = S.playCap(d); const f = P.seg.day || 'all'; const log = dayLog(d).filter((x) => f === 'all' || x.k === f);
  return `${many() && !scopeKid() ? `<div class="pa-chips">${S.kids().map((k) => `<button class="pa-chip ${kid === k.id ? 'on' : ''}" data-seg="dayKid:${k.id}">${kidAv(k.id, 26)}<b>${esc(k.nickname)}</b></button>`).join('')}</div>` : ''}
    <div class="pa-nums"><span><b>${n.tasks}</b>件事</span><span><b>${n.sets}</b>组题</span><span><b>${n.play}</b>分钟游戏</span><span><b>${d.todayEarned}</b>阳光</span></div>
    ${card(`<div class="pa-row">${ic('gamepad')}${main(cap == null ? '今天不限时间' : S.playOver(d) ? '今天的游戏时间用完了' : `还能玩 ${S.playLeft(d)} 分钟`, cap == null ? '在「规则 → App 里玩多久」能设上限' : `今天一共 ${cap} 分钟`)}${cap == null ? '' : `<button class="btn small ghost" data-a="more-play" data-kid="${kid}">多给 10 分钟</button>`}</div>
    <div class="pa-row">${ic('calendar')}${main(d.restToday ? '今天标了没作业' : d.gateOpen ? '作业写完了' : '作业还没写完', d.restToday ? '游戏时间按休息日算' : '没作业的日子可以点右边')}${d.restToday || d.gateOpen ? '' : `<button class="btn small ghost" data-a="rest" data-kid="${kid}">今天没作业</button>`}</div>`)}
    ${seg('day', DAY_SEG, f)}${card(log.map((x) => LOG_ROW(x)).join('') || none(f === 'all' ? '今天还没有记录' : '这一类今天没有'))}`;
} };
ACT['more-play'] = (b) => { const e = run(() => S.givePlayMore(10, b.dataset.kid)); if (e) { sfx.tap(); undoToast(`今天多给${nameOf(b.dataset.kid)} 10 分钟`, e); } };
ACT.rest = async (b) => {
  const kid = b.dataset.kid; if (!await confirmBox({ title: `${S.kidName(kid)}今天没作业？`, body: '标了以后不用写作业就能玩，游戏时间按休息日算，连胜也不会断', ok: '今天没作业', cancel: '算了' })) return;
  const e = run(() => asKid(kid, () => S.markRestDay())); if (e) undoToast(`${nameOf(kid)}今天按休息日算`, e);
};
ACT.praise = (b) => { P.kid = b.dataset.kid; H.go('cards'); };
