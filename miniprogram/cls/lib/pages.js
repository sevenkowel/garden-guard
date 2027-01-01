// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 几个点开的弹框：选计划、运动记录、背包、全家榜、日历（12-22 从 app.js 挪进分包，给小程序主包腾地方；点开才加载）
import { TROPHY, CATEGORIES, PLAN_BONUS, PLAN_SIZE, SPORTS, sportSun, SEED_TYPES } from '../../web/data.js';
import { podiumHtml, stageBg } from '../../web/podium.js';
import * as S from '../../web/store.js';
import { plantSvg, zombieSvg, sunSvg, seedSvg, uiIcon, gameIcon, taskIcon, artIcon } from '../../web/art.js';
import { sfx } from '../../web/sound.js';
import { confetti } from '../../web/fx.js';
import {
  esc, modal, toast, askPin, openPage, fmtAmount, emptySprout, laterToast,
} from '../../web/app.js';

// 比什么：[key, 图标, 兜底 emoji, 短名字, 比大小的值, 台子上怎么写, 我和前一名怎么比, 一句话说明, [按钮字, 按钮属性], 上周的自己（写了这个就只和自己比，不和兄弟姐妹比）]
const FB_ROWS = [
  ['hw', 'task_hw_all', '📝', '作业', (r) => r.hwDone, (r) => `${r.hwDone} 天`, null, '和上周的自己比，赶上了就有王冠', ['去写作业', 'data-go="tasks:today"'], (r) => r.hwLast],
  ['streak', 'badge_streak3', '🔥', '连胜', (r) => r.streak, (r) => `${r.streak} 天`, null, '和上周的自己比，赶上了就有王冠', ['去写作业', 'data-go="tasks:today"'], (r) => r.streakLast],
  ['study', 'cat_study', '📖', '课堂', (r) => r.classDays, (r) => `${r.classDays} 天`, (u, m) => `离${u.name}还差 ${u.classDays - m.classDays} 天`, '这周有几天去课堂学了', ['去课堂', 'data-go="study"']],
  ['wave', 'badge_boss1_v2', '⚔️', '对战', (r) => r.bestWave, (r) => `${r.bestWave} 波`, (u, m) => `离${u.name}还差 ${u.bestWave - m.bestWave} 波`, '这周每日对战最多打到第几波', ['去对战', 'data-act="battle"']],
  ['ups', 'badge_upgrade5_v2', '⬆️', '升级', (r) => r.ups, (r) => `${r.ups} 次`, (u, m) => `离${u.name}还差 ${u.ups - m.ups} 次`, '这周给植物升了几次级', ['去升级', 'data-go="plants:cards"']],
];

const crownIc = (size) => gameIcon('rcat_family', '👑', size);

// 进度条按孩子分颜色（谁做了多少看得见），下面 3 个宝箱：攒够了就跳，点一下自己开
const TEAM_COLORS = ['#5fb84a', '#4a9be0', '#f2a33a', '#b678e0'];

const teamColor = (id) => TEAM_COLORS[Math.max(0, S.kids().findIndex((k) => k.id === id)) % TEAM_COLORS.length];

// 全家宝箱（兄弟合力目标）：12-26 从家庭榜里拿出来，单独一页，整屏一个场景。不比谁多，只说「我们」还差几个
const TEAM_BG = 'team'; // 藏宝小山坡
function teamHtml() {
  const t = S.derive().team; const g = t.now; const me = S.currentKid();
  // 进度条三段一样长，每段正下方是这一段的宝箱，再下面一排是孩子：两排格子一个样子，对得齐（12-26 用户嫌箱子跟着刻度走、左边空一块）
  const fill = Math.max(g.target, g.total);
  const bar = g.per.filter((p) => p.n).map((p) => `<i style="width:${((p.n / fill) * 100).toFixed(2)}%;background:${teamColor(p.kid)}"></i>`).join('');
  const chest = (x) => {
    const st = x.opened ? 'opened' : x.reached ? 'ready' : 'locked';
    return `<button class="tz-c ${st}" data-chest="${x.i}" data-week="${g.week}" ${st === 'ready' ? '' : 'disabled'} aria-label="第 ${x.i + 1} 个宝箱"><img src="/sprites/chess/chest_wk_${Math.min(3, x.i + 1)}.webp" data-fill="contain" alt="" draggable="false"><b>${st === 'ready' ? '点我开' : `${x.need} 件`}</b><small>${x.opened ? '开过了' : `+${x.sun} 阳光`}</small></button>`;
  };
  const next = g.tiers.find((x) => !x.reached); const old = t.last?.ready.length ? t.last : null; const sun = old ? old.ready.reduce((a, x) => a + x.sun, 0) : 0; // 上周没开的给一个大按钮，这周的直接点亮着的箱子
  const [big, small] = old ? [`上周还有 ${old.ready.length} 个宝箱没开`, '开了再攒这周的'] : g.ready.length ? ['宝箱攒满了', '家里每个人都能开一份'] : next ? [`再完成 ${next.need - g.total} 件`, `开第 ${next.i + 1} 个宝箱，每人 +${next.sun} 阳光`] : ['这周的宝箱都开了', '下周一重新开始'];
  return `<div class="pz">${stageBg(TEAM_BG)}
    <div class="tz-say"><b>${big}</b><small>${small}</small></div>
    <div class="pz-st ${old ? 'old' : ''}"><img class="tz-hero" src="/sprites/ui/tg_team_v3.webp" width="511" height="375" alt="" draggable="false">${old ? `<button class="btn sun big tz-open" data-chest="all" data-week="${old.week}">打开 +${sun}</button>` : ''}</div>
    <div class="pz-dock tz-dock"><div class="tz-n"><b>${g.total}</b><small>任务、课堂都算，满 ${g.target} 件全开</small></div>
      <div class="tz-bar"><img src="/sprites/ui/tg_track.webp" alt="" data-fill draggable="false"><div>${bar}${g.tiers.slice(0, -1).map((x) => `<s style="left:${((x.need / g.target) * 100).toFixed(2)}%"></s>`).join('')}</div></div>
      <div class="tz-r">${g.tiers.map(chest).join('')}</div>
      <div class="tz-r">${g.per.map((p) => { const k = S.profile(p.kid) || {}; return `<span class="tz-c ${p.kid === me ? 'me' : ''}">${plantSvg(k.avatar || 'pea', 50)}<b>${esc(k.nickname || '')}</b><small><i style="background:${teamColor(p.kid)}"></i>${p.n} 件</small></span>`; }).join('')}</div></div></div>`;
}
function openTeam(done) {
  openPage('全家宝箱', teamHtml, (b, redraw) => {
    if (!b.dataset.chest) return false;
    try { const sun = S.openTeamChest(b.dataset.week, b.dataset.chest === 'all' ? null : Number(b.dataset.chest)); sfx.win(); confetti(80); toast(`全家宝箱打开了，+${sun} 阳光`, 'badge'); } catch (err) { toast(esc(err.message)); }
    redraw(); done?.(); return true;
  }, { full: true });
}

// 只和自己比的两样：台上站「这周的我」和「上周的我」，兄弟姐妹站在草地上，赶上自己的才写一句
function selfRows(m, rows, me) {
  const r = rows.find((x) => x.kid === me); const n = m[4](r) || 0; const was = m[9](r) || 0;
  const now = { id: me, name: r.name, avatar: r.avatar, n, show: `${n} 天` }; const old = { id: 'last', name: '上周的我', avatar: r.avatar, n: was, show: `${was} 天`, crown: false };
  const list = [...(was > n ? [old, now] : was ? [now, old] : [now]), ...rows.filter((x) => x.kid !== me).map((x) => ({ id: x.kid, name: x.name, avatar: x.avatar, n: 0, note: x.crowns.includes(m[0]) ? '赶上上周了' : '' }))];
  const tip = !n && !was ? '写完今天的作业，就站上来' : n > was ? (was ? `比上周的自己多 ${n - was} 天` : `这周已经 ${n} 天了`) : n === was ? '赶上上周的自己了' : m[0] === 'streak' ? `再连 ${was - n} 天，赶上上周的自己` : `再写完 ${was - n} 天，赶上上周的自己`;
  return { list, tip };
}
// 本周家庭榜（12-26 重做）：整屏领奖台，一次只看一样；「王冠」是总的，别的几样各发一顶（怎么算在 store.js 的 familyBoard）
function familyHtml(tab) {
  const rows = S.familyBoard(); const me = S.currentKid(); const many = rows.length > 1; const d = S.derive();
  const m = FB_ROWS.find((x) => x[0] === tab); const mineR = rows.find((r) => r.kid === me); const miss = m || FB_ROWS.find((x) => !mineR.crowns.includes(x[0]));
  let list; let tip;
  if (m?.[9]) ({ list, tip } = selfRows(m, rows, me));
  else {
    const val = m ? (r) => m[4](r) || 0 : (r) => r.crowns.length;
    const l = rows.map((r) => ({ id: r.kid, name: r.name, avatar: r.avatar, r, n: val(r) })).sort((a, b) => b.n - a.n || (m ? 0 : b.r.todayDone - a.r.todayDone));
    list = l.map((x) => ({ ...x, show: m ? m[5](x.r) : `${x.n} 顶`, pet: m ? '' : TROPHY[S.derive(x.id).trophy]?.[1] || '', tie: l.some((y) => y !== x && y.n === x.n && x.n > 0) }));
    const at = l.findIndex((x) => x.id === me); const mine = l[at]; const lead = l[0].n > mine.n ? [...l.slice(0, at)].reverse().find((x) => x.n > mine.n) : null;
    // 「王冠」这一页：挑一顶我还没拿到的，直接带过去
    if (!m) tip = miss ? `去拿「${miss[3]}」这顶王冠` : `${FB_ROWS.length} 顶王冠都是你的`; else if (!many) tip = '家里有两个孩子，就能比一比';
    else tip = lead ? m[6](lead.r, mine.r) : !mine.n ? '还没有人上台，你先来' : list[at].tie ? '并列第一，再加把劲' : '这顶王冠现在是你的';
  }
  const team = d.team?.now; const box = (team?.ready.length || 0) + (d.team?.last?.ready.length || 0);
  return podiumHtml({
    tabs: [['crown', gameIcon('rcat_family', '👑', 34), '王冠'], ...FB_ROWS.map(([k, ic, emo, t]) => [k, gameIcon(ic, emo, 34), t])], tab, attr: 'fbtab', rows: list, me, tip, say: miss ? miss[7] : '每周一重新开始',
    go: miss ? `<button class="btn sun" ${miss[8][1]}>${miss[8][0]}</button>` : '',
    doors: [...(team ? [['data-fbteam="1"', 'ui/tg_team_v3', '全家宝箱', box ? '可以开了' : `${team.total}/${team.target}`, box]] : []), ...(many ? [['data-act="playrank"', 'icons/rcat_game', '小游戏榜', '谁占的关多']] : []), ['data-go="badges"', 'ui/ui_trophy', '我的成就', `${d.badges?.length ?? ''} 枚`]],
  });
}
export function openFamilyBoard(first) {
  let tab = 'crown';
  const pg = openPage('家庭榜', () => familyHtml(tab), (b, redraw) => {
    if (b.dataset.fbtab) { sfx.tap(); tab = b.dataset.fbtab; redraw(); return true; }
    if (b.dataset.fbteam) { sfx.tap(); openTeam(redraw); return true; }
    return false;
  }, { full: true });
  if (first === 'team' && S.derive().team) openTeam(pg.redraw);
}

const WEEK_CN = ['日', '一', '二', '三', '四', '五', '六'];

const ymAdd = (ym, n) => { const [y, mo] = ym.split('-').map(Number); const t = y * 12 + (mo - 1) + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; };

const ymLabel = (ym) => `${ym.slice(0, 4)} 年 ${Number(ym.slice(5))} 月`;

// 月历的一天（第 13 轮）：一个小花盆。种了东西的长出当天最多的那种植物；作业全写完是金花盆；休息日盆上一个月亮
const CAL_DIR = '/sprites/garden/';

function calCell(d, day, st) {
  const sun = st?.sun || 0;
  const order = ['study', 'sport', 'star', 'chore', 'life'];
  const topCat = st ? Object.entries(st.cats).sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0]))[0]?.[0] : null;
  const plant = sun > 0 ? `<span class="cal-plant">${plantSvg(CATEGORIES[topCat]?.plant || 'sunflower', 40)}</span>` : d.restDays.has(day) ? `<span class="cal-rest">${uiIcon('moon', 18)}</span>` : '';
  return `${plant}<img class="cal-pot" src="${CAL_DIR}${st?.hw ? 'cal_pot_gold' : 'cal_pot'}.webp" alt="">`;
}

function calendarPageHtml(d, v) {
  const today = d.day;
  const nowYm = today.slice(0, 7); const bornYm = v.born.slice(0, 7);
  let picker = '';
  if (v.picker) {
    picker = `<div class="cal-picker">
      <div class="cal-py"><button class="cal-nav" data-pyear="-1" ${v.pyear <= Number(bornYm.slice(0, 4)) ? 'disabled' : ''} aria-label="上一年">‹</button><b>${v.pyear} 年</b><button class="cal-nav" data-pyear="1" ${v.pyear >= Number(nowYm.slice(0, 4)) ? 'disabled' : ''} aria-label="下一年">›</button></div>
      <div class="cal-months">${Array.from({ length: 12 }, (_, i) => { const ym = `${v.pyear}-${String(i + 1).padStart(2, '0')}`; return `<button data-pmonth="${ym}" class="${ym === v.ym ? 'on' : ''}" ${ym > nowYm || ym < bornYm ? 'disabled' : ''}>${i + 1} 月</button>`; }).join('')}</div>
    </div>`;
  }
  // 这个月的格子：周一开头，前后空格补齐
  const first = `${v.ym}-01`;
  const lead = (new Date(`${first}T12:00:00`).getDay() + 6) % 7;
  const days = new Date(Number(v.ym.slice(0, 4)), Number(v.ym.slice(5)), 0).getDate();
  const cells = Array.from({ length: lead }, () => '<span class="cal-cell blank"></span>');
  let mSun = 0; let mPlants = 0; let mHw = 0;
  for (let n = 1; n <= days; n++) {
    const day = `${v.ym}-${String(n).padStart(2, '0')}`;
    const st = d.dayStats.get(day);
    const off = day > today || day < v.born;
    if (!off && st) { mSun += st.sun || 0; mPlants += st.items.length; if (st.hw) mHw++; }
    cells.push(`<button class="cal-cell v2 ${off ? 'off' : ''} ${st?.hw ? 'hw' : ''} ${day === today ? 'today' : ''} ${day === v.sel ? 'sel' : ''}" ${off ? 'disabled' : `data-cal="${day}"`}>
      ${day === today ? `<img class="cal-ring" src="${CAL_DIR}cal_today.webp" alt="">` : ''}
      ${off ? `<img class="cal-soil" src="${CAL_DIR}cal_soil.webp" alt="">` : calCell(d, day, st)}<span class="cal-n">${n}</span>${!off && st?.zombies ? `<img class="cal-zh" src="/sprites/hall1/bug_mark.webp" alt="">` : ''}</button>`);
  }
  while (cells.length % 7) cells.push('<span class="cal-cell blank"></span>');
  // 选中那天的记录
  const st = d.dayStats.get(v.sel);
  const items = st?.items || [];
  const zs = d.zombies.filter((z) => z.day === v.sel && !z.talk);
  const notes = (d.growth || []).filter((g) => g.day === v.sel);
  const wd = WEEK_CN[new Date(`${v.sel}T12:00:00`).getDay()];
  const empty = !items.length && !zs.length && !notes.length;
  const detail = `<div class="cal-detail">
    <div class="cd-head"><b>${Number(v.sel.slice(5, 7))} 月 ${Number(v.sel.slice(8))} 日</b><span class="muted">周${wd}${v.sel === today ? ' · 今天' : ''}</span></div>
    ${empty ? `<div class="cd-empty">${d.restDays.has(v.sel) ? `${uiIcon('moon', 28)}这天是休息日` : `<img class="cd-empty-art" src="/sprites/hall1/cal_empty.webp" alt=""><span>这天花园空着，没关系，明天再种！</span>`}</div>` : `
    <div class="cd-chips">
      <span class="cd-chip sun">${sunSvg(18)} +${st?.sun || 0}</span>
      <span class="cd-chip">${gameIcon('badge_first_plant', '🌱', 18)} 种了 ${items.length} 株</span>
      ${st?.hw ? `<span class="cd-chip gold">${gameIcon('task_hw_all', '🏁', 18)} 作业全部写完</span>` : ''}
      ${zs.length ? `<span class="cd-chip red">${uiIcon('zombie', 18)} 捣蛋虫 ${zs.length}</span>` : ''}
    </div>
    ${items.length ? `<div class="cd-list">${items.map((e) => `<div class="cd-row">${plantSvg(CATEGORIES[e.cat]?.plant || 'nut', 34)}<span>${esc(e.label)}${e.habit ? ' <span class="chip">好习惯</span>' : ''}</span><b class="plus">+${e.sun}</b></div>`).join('')}</div>` : ''}
    ${zs.length ? `<div class="cd-sub">来过的捣蛋虫</div><div class="cd-list">${zs.map((z) => `<div class="cd-row z">${zombieSvg(z.key, 34)}<span>${esc(z.zombie || '捣蛋虫')}</span><small>${z.confessed ? '自己坦白' : z.redeemedBy ? '已赶走' : z.expired ? '已离开' : '还在草坪上'}</small></div>`).join('')}</div>` : ''}
    ${notes.length ? `<div class="cd-sub">爸爸妈妈记下的成长</div><div class="cd-list">${notes.map((g) => `<div class="cd-row note"><span class="cd-gi">${esc(g.icon || '🌟')}</span><span>${esc(g.note)}</span></div>`).join('')}</div>` : ''}`}
  </div>`;
  return `<div class="cal-page">
    <div class="panel cal-card">
      <div class="cal-bar v2"><img class="cal-head-bg" src="${CAL_DIR}cal_head.webp" alt="" draggable="false">
        <button class="cal-nav prev" data-calnav="-1" ${v.ym <= bornYm ? 'disabled' : ''} aria-label="上个月">‹</button>
        <button class="cal-title" data-calpick>${ymLabel(v.ym)} <i>▾</i></button>
        <button class="cal-nav next" data-calnav="1" ${v.ym >= nowYm ? 'disabled' : ''} aria-label="下个月">›</button>
      </div>
      ${picker || `
      <div class="cal-sum"><span>${gameIcon('badge_first_plant', '🌱', 18)} ${mPlants} 株</span><span>${gameIcon('task_hw_all', '🏁', 18)} 作业写完 ${mHw} 天</span><span>${sunSvg(18)} ${mSun}</span></div>
      <div class="cal-week">${['一', '二', '三', '四', '五', '六', '日'].map((w) => `<span>${w}</span>`).join('')}</div>
      <div class="cal-month">${cells.join('')}</div>
      <div class="cal-legend"><span><img class="lg-img" src="${CAL_DIR}cal_pot_gold.webp" alt="">作业全部写完</span><span><img class="lg-img" src="/sprites/hall1/bug_mark.webp" alt="">来了捣蛋虫</span>${v.ym !== nowYm || v.sel !== today ? '<button class="cal-today" data-caltoday>回到今天</button>' : ''}</div>`}
    </div>
    ${detail}
  </div>`;
}

export function openCalendar() {
  const d0 = S.derive();
  const v = { sel: d0.day, ym: d0.day.slice(0, 7), picker: false, pyear: Number(d0.day.slice(0, 4)), born: S.dayOf(S.profile().createdAt || Date.now()) };
  // 导入的旧数据可能早于建档日：从最早有记录的那天算起
  for (const day of d0.dayStats.keys()) if (day < v.born) v.born = day;
  if (v.born > d0.day) v.born = d0.day;
  openPage('我的花园月历', () => calendarPageHtml(S.derive(), v), (b, redraw) => {
    const ds = b.dataset;
    if (ds.calnav) { v.ym = ymAdd(v.ym, Number(ds.calnav)); sfx.tap(); redraw(); return true; }
    if (ds.calpick != null) { v.picker = !v.picker; v.pyear = Number(v.ym.slice(0, 4)); sfx.tap(); redraw(); return true; }
    if (ds.pyear) { v.pyear += Number(ds.pyear); redraw(); return true; }
    if (ds.pmonth) { v.ym = ds.pmonth; v.picker = false; sfx.tap(); redraw(); return true; }
    if (ds.cal) { v.sel = ds.cal; sfx.tap(); redraw(); return true; }
    if (ds.caltoday != null) { v.sel = S.dayOf(); v.ym = v.sel.slice(0, 7); sfx.tap(); redraw(); return true; }
    return false;
  });
}

export function openSportLog(kind) {
  const sp = SPORTS.find((x) => x.key === kind);
  let amount = sp.quick[1] ?? sp.quick[0];
  const draw = () => {
    const d = S.derive();
    const room = Math.max(0, sp.cap - (d.todaySportSun[kind] || 0));
    const sun = Math.min(room, sportSun(sp, amount));
    return `
      <div class="sport-log">
        <div class="sl-icon">${gameIcon(`sport_${sp.key}`, sp.icon, 72)}</div>
        <h3>${sp.name}</h3>
        <div class="muted">今天做了多少？（单位：${sp.unit}）</div>
        <div class="quick">${sp.quick.map((q) => `<button data-q="${q}" class="${q === amount ? 'sel' : ''}">${q}<small>${sp.unit}</small></button>`).join('')}</div>
        <div class="row" style="justify-content:center;margin-top:10px">
          <button class="btn small ghost" data-step="-1">−</button>
          <input id="sl-amt" type="number" inputmode="decimal" min="0" step="${sp.step}" value="${amount}">
          <span class="muted">${sp.unit}</span>
          <button class="btn small ghost" data-step="1">＋</button>
        </div>
        <div class="sl-sun">${sunSvg(28)} +${sun}${room <= 0 ? '<div class="muted">今天这项阳光已满，记录照样算进总里程</div>' : sun < sportSun(sp, amount) ? `<div class="muted">今天这项最多还能拿 ${room} 阳光</div>` : ''}</div>
        ${d.sportPB[kind] ? `<div class="muted">${uiIcon('trophy', 18)} 你的最好成绩：${fmtAmount(d.sportPB[kind])} ${sp.unit}${amount > d.sportPB[kind] ? ' · <b style="color:#c62828">这次要破纪录啦！</b>' : ''}</div>` : ''}
        <div class="row even-btns" style="margin-top:16px"><button class="btn ghost" data-a="x">取消</button><button class="btn" data-a="ok">记下来</button></div>
      </div>`;
  };
  const m = modal(draw(), { dismissible: false });
  const sync = () => { m.el.innerHTML = draw(); m.el.querySelector('#sl-amt').oninput = (e) => { amount = Math.max(0, Number(e.target.value) || 0); const v = m.el.querySelector('.sl-sun'); if (v) { const d = S.derive(); const room = Math.max(0, sp.cap - (d.todaySportSun[kind] || 0)); v.firstChild && (v.innerHTML = `${sunSvg(28)} +${Math.min(room, sportSun(sp, amount))}`); } }; };
  sync();
  m.el.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.q) { amount = Number(b.dataset.q); sfx.tap(); sync(); return; }
    if (b.dataset.step) { amount = Math.max(0, Math.round((amount + Number(b.dataset.step) * sp.step) * 100) / 100); sync(); return; }
    if (b.dataset.a === 'x') { m.close(); return; }
    if (b.dataset.a === 'ok') {
      if (!(amount > 0)) { toast('先填一个数量'); return; }
      const prevPB = S.derive().sportPB[kind] || 0;
      m.close();
      const r = await askPin({ title: `确认：${sp.name} ${fmtAmount(amount)} ${sp.unit}`, sub: '请爸爸妈妈确认一下', allowLater: true });
      if (!r) return;
      let ev;
      try { ev = S.logSport(kind, amount, { approved: r === true }); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      if (r === true) {
        sfx.sun();
        toast(`${gameIcon(`sport_${sp.key}`, sp.icon, 24)} ${fmtAmount(amount)} ${sp.unit}  ${sunSvg(18)}+${ev.sun}${amount > prevPB && prevPB ? '  🏆 破纪录！' : ''}`, amount > prevPB && prevPB ? 'badge' : '');
      } else laterToast(ev);
    }
  });
}

export function openBag() {
  const d = S.derive();
  const shardSum = Object.entries(d.shards || {}).filter(([k, n]) => d.unlockedPlants.has(k) && n > 0).reduce((a, [, n]) => a + n, 0);
  const row = (icon, name, n, from, use) => `<div class="bag-row"><span class="bag-ic"><img class="bag-slot" src="/sprites/ui/bag_slot_v2.webp" alt="" draggable="false">${icon}</span><div class="bag-m"><b>${name}<em>${n}</em></b><small><i>从哪来</i>${from}</small><small><i>干什么</i>${use}</small></div></div>`;
  // 第 16 轮：顶上一个打开的背包，每样东西放进木格子
  modal(`<div class="bag-hero"><img class="bag-hero-img" src="/sprites/ui/bag_head_v2.webp" alt="" draggable="false"><h3>我的背包</h3></div><div class="bag-list v2">
    ${row(sunSvg(36), '阳光', d.balance, '做任务、运动、对战、冒险', '换奖励和零花钱，升级卡片、买皮肤')}
    ${row(artIcon('ui_key_study', 'key', 36), '学习钥匙', d.keysLeft, '学习任务、课堂练习各 1 把，写完作业再 2 把', '地下城、爬塔、棋局，每次 1 把，当天有效')}
    ${row(seedSvg('pea', 36), '种子', `<span class="bag-seeds">${SEED_TYPES.map((k) => `<span>${seedSvg(k, 18)}${d.seeds[k] || 0}</span>`).join('')}</span>`, '做任务、课堂过关、对战首胜、冒险首通', '实验室融合、坩埚试组合、卡牌觉醒')}
    ${row(uiIcon('puzzle', 36), '卡牌碎片', shardSum, '每日对战、派遣、冒险困难关', '给这张卡升级、升星')}
    ${row(uiIcon('puzzle', 36), '万能碎片', d.lab.wild, '课堂单元第一次 3 星、坩埚没成功', '哪张卡缺碎片都能补')}
    ${row('<img src="/sprites/lab/lab_spark.webp" width="36" alt="">', '灵感', d.lab.insp, '课堂答题、今日复习', '揭开配方书、隐藏植物的原料')}
    ${row(artIcon('ui_enhance_stone', 'spark', 36), '强化石', d.dg.stones, '地下城、爬塔、分解装备', '强化装备、打造卡牌信物')}
  </div>`, { close: true, wide: true, className: 'bag-modal' });
}

export function openPlanPicker() {
  const d = S.derive();
  if (d.todayPlan) { toast('今天的计划已经定好啦'); return; }
  // 只能选今天还没做的任务（防止选已经做完的拿奖励）；荣誉类不由自己决定，不放进来
  const choices = S.activeTasks().filter((t) => t.cat !== 'star' && (t.freq || 'day') === 'day' && d.periodCount(t) === 0);
  const mustHw = !d.gateOpen && choices.some((t) => t.key === 'hw_all');
  const picked = new Set(mustHw ? ['hw_all'] : []);
  // 「常做的」：最近 14 天做得最多的 6 件（作业必选时放第一个）；其余按分类收起，点开再选（以前 60 多件排成一长列，五屏多）
  const from = S.addDays(d.day, -13);
  const freq = new Map();
  for (const e of S.getRaw().events) if (e.type === 'task' && (e.kid || S.FIRST_KID) === d.kid && e.day >= from) freq.set(e.key, (freq.get(e.key) || 0) + 1);
  const ranked = [...choices].filter((t) => freq.get(t.key)).sort((a, b) => freq.get(b.key) - freq.get(a.key));
  const top = [...(mustHw ? choices.filter((t) => t.key === 'hw_all') : []), ...ranked.filter((t) => !(mustHw && t.key === 'hw_all'))].slice(0, 6);
  const fill = top.length < 6 ? choices.filter((t) => !top.includes(t)).slice(0, 6 - top.length) : [];
  const first = [...top, ...fill];
  const rest = choices.filter((t) => !first.includes(t));
  const btn = (t) => `<button data-k="${t.key}" class="${picked.has(t.key) ? 'sel' : ''}" ${mustHw && t.key === 'hw_all' ? 'data-locked="1"' : ''}><span>${taskIcon(t, 28)}</span>${esc(t.label)}</button>`;
  // 第 15 轮：顶上是任务页那块告示板，选一件就在一张纸条上写名字，点纸条取消
  const label = (k) => choices.find((t) => t.key === k)?.label || '';
  const slips = () => { const ks = [...picked]; return [1, 2, 3].map((i) => { const k = ks[i - 1]; return k ? `<button class="tk-slip s${i} on" data-k="${k}" ${mustHw && k === 'hw_all' ? 'data-locked="1"' : ''}>${esc(label(k))}</button>` : `<b class="tk-slip s${i}">?</b>`; }).join(''); };
  const m = modal(`
    <h3>今天想完成哪 ${PLAN_SIZE} 件事？</h3>
    <div class="tk-board plan"><img class="tk-board-bg" src="/sprites/ui/tk_plan_board.webp" alt="" draggable="false"><div class="tk-slips">${slips()}</div></div>
    <div class="muted plan-tip">全做完 +${PLAN_BONUS} 阳光${mustHw ? ' · 作业必选' : ''} · 选好就不能改</div>
    <div class="plan-sec">${ranked.length ? '常做的' : '先从这些选'}</div>
    <div class="plan-pick">${first.map(btn).join('')}</div>
    ${Object.entries(CATEGORIES).map(([k, c]) => {
      const list = rest.filter((t) => t.cat === k);
      return list.length ? `<details class="plan-cat"><summary>${gameIcon(`cat_${k}`, '', 26)}<b>${c.name}</b><span>${list.length} 件</span></summary><div class="plan-pick">${list.map(btn).join('')}</div></details>` : '';
    }).join('')}
    <div class="row even-btns" style="margin-top:14px"><button class="btn ghost" data-a="x">先不选</button><button class="btn" data-a="ok" disabled>还差 ${PLAN_SIZE - picked.size} 件</button></div>`,
  { dismissible: false });
  const okBtn = m.el.querySelector('[data-a="ok"]');
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.k) {
      if (b.dataset.locked) { toast('作业这项不能去掉哦'); return; }
      if (picked.has(b.dataset.k)) picked.delete(b.dataset.k);
      else if (picked.size < PLAN_SIZE) picked.add(b.dataset.k);
      else { toast(`最多选 ${PLAN_SIZE} 件`); return; }
      m.el.querySelectorAll(`.plan-pick [data-k="${b.dataset.k}"]`).forEach((x) => x.classList.toggle('sel', picked.has(b.dataset.k)));
      m.el.querySelector('.tk-slips').innerHTML = slips();
      okBtn.disabled = picked.size !== PLAN_SIZE;
      // 灰着的时候写清楚还差几件，选够了再换成「就这 3 件！」
      okBtn.textContent = picked.size === PLAN_SIZE ? `就这 ${PLAN_SIZE} 件！` : `还差 ${PLAN_SIZE - picked.size} 件`;
      sfx.tap();
    } else if (b.dataset.a === 'x') m.close();
    else if (b.dataset.a === 'ok') {
      S.setPlan([...picked]);
      m.close();
      sfx.sun();
      toast('🎯 计划定好了，加油！');
    }
  });
}
