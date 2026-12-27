// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, Image, URL } from '../../dom/globals.js';
// 家长中心 · 任务和奖励：任务（按分类）、任务体检、本周主攻、奖励（按分类）、皮肤，各是一页
import { CATEGORIES, FREQ_NAME, REWARD_CATS, SKIN_THEMES, PLANTS } from '../../web/data.js';
import * as S from '../../web/store.js';
import { plantSvg, SKIN_OWNER, gameIcon, taskIcon, skinImgOk } from '../../web/art.js';
import { modal, toast, esc, confirmBox } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { suggestKeep } from './praise.js';
import { setupDone } from './pc-today.js';
import { P, PAGE, ACT, CH, IN, H, scopeKid, many, nameOf, asKid, run, ic, card, note, none, main, link, seg, toggle, local, bindLocal, icons, bindIcons, form, setEntry, scopeBar, kidChips, pageKid, undoToast } from './pc-kit.js';

const onT = (t) => S.isTaskEnabled(t, scopeKid()); const onR = (r) => S.isRewardEnabled(r);
PAGE.lib = { title: '任务和奖励', draw() {
  const t = S.taskList(); const r = S.rewardList(); const kid = pageKid(); const f = S.focusTask(kid);
  return `${card(`${link({ pic: ic('tasks'), t: '任务', s: '开哪些、每个给几点阳光', v: `开着 ${t.filter(onT).length} 个`, go: 'tasks' })}
    ${link({ pic: ic('chart'), t: '任务体检', s: '哪些从来没做过，一起关掉', go: 'check' })}
    ${link({ pic: ic('target'), t: '本周主攻', s: '选一个习惯，这周阳光加倍', v: f ? esc(S.findTask(f)?.label || '') : '还没选', go: 'focus' })}`)}
    ${card(`${link({ pic: ic('shop'), t: '奖励', s: '上架哪些、卖多少阳光', v: `上架 ${r.filter(onR).length} 个`, go: 'shop' })}
    ${link({ pic: ic('shirt'), t: '皮肤', s: '改价格、下架、自己做一件', go: 'skins' })}`)}`;
} };

// ---------- 任务 ----------
let query = '';
// 和全家不一样的标出来：看全家时写是哪个孩子，看孩子时写全家是多少
function taskOwn(t) {
  if (!many()) return ''; const say = (k) => (S.isTaskEnabled(t, k) ? `${S.taskSun(t, k)} 阳光` : '关'); const all = say(''); const k = scopeKid();
  if (k) return say(k) === all ? '' : `<em class="pa-own">单独的，全家是${all}</em>`; return S.kids().filter((x) => say(x.id) !== all).map((x) => `<em class="pa-own">${nameOf(x.id)}单独：${say(x.id)}</em>`).join('');
}
const taskRow = (t) => { const on = onT(t); return `<div class="pa-row ${on ? '' : 'pa-dim'}"><button class="pa-in" data-a="task" data-key="${t.key}"><span class="pa-ic">${taskIcon(t, 28)}</span>${main(esc(t.label), `${S.taskSun(t, scopeKid())} 阳光${(t.freq || 'day') !== 'day' ? `，${FREQ_NAME[t.freq]}` : ''}${t.custom ? '，自己加的' : ''}${taskOwn(t)}`)}</button>${toggle('task', t.key, on, t.label)}</div>`; };
PAGE.tasks = { title: (a) => (CATEGORIES[a] ? CATEGORIES[a].name : '任务'), draw(a) {
  const all = S.taskList(); const c = CATEGORIES[a];
  if (c) { const l = all.filter((t) => t.cat === a); const f = P.seg.lib || (l.some(onT) ? 'on' : 'off'); return `${scopeBar()}${seg('lib', [['on', `开着 ${l.filter(onT).length}`], ['off', `没开 ${l.filter((t) => !onT(t)).length}`]], f)}${card(l.filter((t) => onT(t) === (f === 'on')).map(taskRow).join('') || none('没有'))}${note('点名字能改阳光')}<button class="btn ghost pa-wide" data-a="task-new" data-cat="${a}">加一个新任务</button>`; }
  const q = query.trim(); const found = q ? all.filter((t) => t.label.includes(q)) : [];
  return `${scopeBar()}<input class="pa-inp" type="search" data-in="libq" value="${esc(query)}" placeholder="搜任务" aria-label="搜任务">
    ${q ? card(found.slice(0, 20).map(taskRow).join('') || none('没找到，可以加一个新的')) : `<div class="pa-grid two">${Object.entries(CATEGORIES).map(([k, x]) => { const l = all.filter((t) => t.cat === k); return l.length ? `<button class="pa-cell row" data-go="tasks:${k}">${gameIcon(`cat_${k}`, '', 30)}<b>${x.name}</b><small>${l.filter(onT).length}/${l.length}</small></button>` : ''; }).join('')}</div>`}
    <button class="btn ghost pa-wide" data-a="task-new">加一个新任务</button>`;
} };
IN.libq = (el) => { query = el.value; H.draw(); };
CH.task = async (key, on) => { await setEntry('enabledTasks', key, !!on); };
ACT.task = (b) => {
  const t = S.findTask(b.dataset.key); if (!t) return; const sk = scopeKid(); const st = { sun: S.taskSun(t, sk) };
  const f = form(esc(t.label), `<div class="pa-row">${main('做一次给多少', many() ? `改的是${sk ? nameOf(sk) : '全家'}` : '')}${local('sun', st.sun, '阳光')}</div>${t.custom ? '<button class="pa-text bad" data-del="1">删掉这个任务</button>' : ''}`, { onOk: () => { if (st.sun !== S.taskSun(t, sk)) setEntry('taskSun', t.key, st.sun); return true; } });
  bindLocal(f.el, st, { sun: [1, 0, 500] });
  f.el.addEventListener('click', async (e) => { if (!e.target.closest('[data-del]')) return; f.close(); if (await confirmBox({ title: '删掉这个任务？', body: `「${esc(t.label)}」做过的记录和阳光都会留着`, ok: '删掉', cancel: '不删', danger: true })) S.removeCustomTask(t.key); });
};
const ICONS = ['⭐', '📝', '📚', '🎯', '🏃', '⚽', '🚴', '🧹', '🍳', '🪴', '🐶', '🎹', '🎨', '✂️', '🧩', '💬', '🤝', '❤️', '🙏', '😄', '🌙', '⏰', '🎁', '🏆'];
const opts = (o, cur) => Object.entries(o).map(([k, c]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${c.name || c}</option>`).join('');
ACT['task-new'] = (b) => {
  const st = { icon: ICONS[0], sun: 10, max: 1 };
  const f = form('加一个新任务', `<input class="pa-inp" data-f="label" maxlength="30" placeholder="比如：陪妹妹玩 20 分钟" aria-label="任务名字"><div class="pa-two"><select class="pa-inp" data-f="cat" aria-label="分类">${opts(CATEGORIES, b.dataset.cat || 'family')}</select><select class="pa-inp" data-f="freq" aria-label="多久一次">${opts(FREQ_NAME, 'day')}</select></div>
    <div class="pa-row">${main('做一次给多少')}${local('sun', 10, '阳光')}</div><div class="pa-row">${main('每次最多做几遍')}${local('max', 1, '遍')}</div>${icons(ICONS, st.icon)}`, { ok: '加上', onOk: (el) => { const v = (n) => el.querySelector(`[data-f="${n}"]`).value; const t = run(() => S.addCustomTask({ ...st, label: v('label').trim(), cat: v('cat'), freq: v('freq') })); if (!t) return false; sfx.confirm(); toast(`加好了「${esc(t.label)}」`); return true; } });
  bindLocal(f.el, st, { sun: [1, 0, 500], max: [1, 1, 5] }); bindIcons(f.el, st);
};

// ---------- 任务体检：30 天没做过的默认勾上，一起关掉。刚开始用、没什么记录的，按分类挑 18 个留下 ----------
let ck = { kid: '', off: null, few: false };
const rare = (t) => (t.freq || 'day') === 'once' || t.cat === 'star' || t.key === 'hw_all';
PAGE.check = { title: '任务体检', draw() {
  const kid = pageKid(); const { days, count } = S.taskUsage(kid); const list = S.activeTasks(kid); const did = list.filter((t) => count[t.key]).length; const few = did < 8;
  if (ck.kid !== kid || !ck.off) { const keep = few ? new Set(suggestKeep(list, count)) : null; ck = { kid, few, off: new Set(list.filter((t) => (few ? !keep.has(t.key) : !count[t.key] && !rare(t))).map((t) => t.key)) }; }
  const g = [['never', '没做过', list.filter((t) => !count[t.key])], ['some', '偶尔做', list.filter((t) => count[t.key] > 0 && count[t.key] <= 3)], ['often', '常做', list.filter((t) => count[t.key] > 3)]]; const f = P.seg.check || g.find((x) => x[2].length)?.[0] || 'never'; const l = g.find((x) => x[0] === f)[2].slice().sort((a, b) => ck.off.has(b.key) - ck.off.has(a.key) || (count[b.key] || 0) - (count[a.key] || 0)); const n = list.filter((t) => ck.off.has(t.key)).length;
  return `${kidChips()}${card(`<div class="pa-row">${ic('tasks')}${main(`${nameOf(kid)}开着 ${list.length} 个任务`, few ? '记录还不多，先按分类挑好 18 个留下，勾上的会关掉' : `最近 ${days} 天做过 ${did} 个。建议留 15～20 个，太多了孩子只挑容易的做`)}</div>
    <div class="pa-two"><button class="btn ghost" data-a="ck-ok">就这些，不关</button><button class="btn" data-a="ck-off" ${n ? '' : 'disabled'}>关掉勾上的 ${n} 个</button></div>`)}
    ${seg('check', g.map(([k, t, x]) => [k, `${t} ${x.length}`]), f)}
    ${card(l.map((t) => `<label class="pa-row pa-tap"><input class="pa-ck" type="checkbox" data-ch="ck" data-key="${t.key}" ${ck.off.has(t.key) ? 'checked' : ''}><i class="pa-tick"></i><span class="pa-ic">${taskIcon(t, 24)}</span>${main(esc(t.label), t.key === 'hw_all' ? '作业全写完，别关' : CATEGORIES[t.cat]?.name || '')}<span class="pa-v">${count[t.key] ? `${count[t.key]} 次` : ''}</span></label>`).join('') || none('没有'))}`;
} };
CH.ck = (key, on) => { if (on) ck.off.add(key); else ck.off.delete(key); H.draw(); };
ACT['ck-ok'] = () => { setupDone('tasks'); sfx.confirm(); toast('好，任务就这些'); H.back(); };
ACT['ck-off'] = async () => {
  const kid = ck.kid; const keys = S.activeTasks(kid).filter((t) => ck.off.has(t.key)).map((t) => t.key); if (!await confirmBox({ title: `关掉${S.kidName(kid)}的 ${keys.length} 个任务？`, body: '孩子的任务页里不再显示，以前的记录都在，随时能在「任务」里再打开', ok: '关掉', cancel: '再看看' })) return;
  S.setTasksEnabled(keys, false, many() ? kid : 'all'); setupDone('tasks'); ck = { kid: '', off: null }; sfx.confirm();
  toast(`关掉了 ${keys.length} 个`, '', { action: '撤销', ms: 6000, onAction: () => { S.setTasksEnabled(keys, true, many() ? kid : 'all'); H.draw(); } }); H.draw();
};

// ---------- 本周主攻 ----------
const lead = (t) => (t.process ? 2 : t.cat === 'study' ? 1 : 0);
PAGE.focus = { title: '本周主攻', draw() {
  const kid = pageKid(); const cur = S.focusTask(kid); const l = S.activeTasks(kid).filter((t) => (t.freq || 'day') === 'day' && t.key !== 'hw_all').sort((a, b) => lead(b) - lead(a)); const f = P.seg.focus || 'heart'; const show = l.filter((t) => (lead(t) === 2) === (f === 'heart')).slice(0, 30);
  return `${kidChips()}${cur ? card(`<div class="pa-row"><span class="pa-ic">${taskIcon(S.findTask(cur), 30)}</span>${main(esc(S.findTask(cur).label), `这周的主攻。看到${nameOf(kid)}做到了，可以直接帮忙记一次`)}</div><div class="pa-two"><button class="btn ghost" data-a="fo-off">不设了</button><button class="btn" data-a="fo-log">帮${nameOf(kid)}记一次</button></div>`) : note('选一个想重点练的习惯：这周它的阳光加倍，排在任务页最上面。下周一自动清空')}
    ${seg('focus', [['heart', '用心做的'], ['more', '别的']], f)}${card(show.map((t) => `<button class="pa-row pa-tap ${t.key === cur ? 'on' : ''}" data-a="fo" data-key="${t.key}"><span class="pa-ic">${taskIcon(t, 26)}</span>${main(esc(t.label), CATEGORIES[t.cat]?.name || '')}${t.key === cur ? '<span class="pa-v">这周</span>' : ''}</button>`).join('') || none('没有'))}`;
} };
ACT.fo = (b) => { S.setFocusTask(pageKid(), b.dataset.key); sfx.confirm(); toast(`${nameOf(pageKid())}这周主攻「${esc(S.findTask(b.dataset.key).label)}」`); };
ACT['fo-off'] = () => { S.setFocusTask(pageKid(), null); sfx.tap(); };
ACT['fo-log'] = () => { const kid = pageKid(); const e = run(() => asKid(kid, () => S.completeTask(S.focusTask(kid), { approved: true }))); if (e) { sfx.sun(); undoToast('记上了', [e, e.autoHw]); } };

// ---------- 奖励 ----------
const catOf = (r) => r.cat || 'toy';
PAGE.shop = { title: (a) => (REWARD_CATS[a] ? REWARD_CATS[a].name : '奖励'), draw(a) {
  const all = S.rewardList(); const c = REWARD_CATS[a];
  if (!c) return `${note('认真的一天约赚 100～150 阳光。小奖励 50～100，中奖励 200～400，大奖励 700 以上')}<div class="pa-grid two">${Object.entries(REWARD_CATS).map(([k, x]) => { const l = all.filter((r) => catOf(r) === k); return l.length ? `<button class="pa-cell row" data-go="shop:${k}">${gameIcon(`rcat_${k}`, x.icon, 30)}<b>${x.name}</b><small>${l.filter(onR).length}/${l.length}</small></button>` : ''; }).join('')}</div><button class="btn ghost pa-wide" data-a="reward-new">加一个新奖励</button>
    ${S.settings('').pcSetup?.shop ? '' : '<button class="btn pa-wide" data-a="shop-ok">价格看过了，就这样</button>'}`;
  const l = all.filter((r) => catOf(r) === a); const f = P.seg.shop || (l.some(onR) ? 'on' : 'off');
  return `${seg('shop', [['on', `上架 ${l.filter(onR).length}`], ['off', `没上架 ${l.filter((r) => !onR(r)).length}`]], f)}${card(l.filter((r) => onR(r) === (f === 'on')).map((r) => `<div class="pa-row ${onR(r) ? '' : 'pa-dim'}"><button class="pa-in" data-a="reward" data-key="${r.key}"><span class="pa-ic">${gameIcon(`reward_${r.key}`, r.icon, 28)}</span>${main(esc(r.label), `${S.rewardPrice(r)} 阳光${r.yuan > 0 ? `（${r.yuan} 元）` : ''}${S.canPool(r) ? '，可以合买' : ''}${r.custom ? '，自己加的' : ''}`)}</button>${toggle('reward', r.key, onR(r), r.label)}</div>`).join('') || none('没有'))}${note('点名字能改价格')}<button class="btn ghost pa-wide" data-a="reward-new" data-cat="${a}">加一个新奖励</button>`;
} };
ACT['shop-ok'] = () => { setupDone('shop'); sfx.confirm(); toast('好，价格就这样'); H.back(); };
CH.reward = (key, on) => { S.setRewardEnabled(key, on); sfx.tap(); };
ACT.reward = (b) => {
  const r = S.rewardList().find((x) => x.key === b.dataset.key); if (!r) return; const st = { p: S.rewardPrice(r) };
  const f = form(esc(r.label), `${r.yuan > 0 ? note(`按人民币定的：${r.yuan} 元 = ${st.p} 阳光。汇率在「规则 → 零花钱」里改`) : `<div class="pa-row">${main('价格')}${local('p', st.p, '阳光')}</div>`}${r.custom ? '<button class="pa-text bad" data-del="1">删掉这个奖励</button>' : ''}`, { onOk: () => { if (!(r.yuan > 0)) S.setRewardPrice(r.key, st.p); return true; } });
  if (!(r.yuan > 0)) bindLocal(f.el, st, { p: [10, 1, 99999] });
  f.el.addEventListener('click', async (e) => { if (!e.target.closest('[data-del]')) return; f.close(); if (await confirmBox({ title: '删掉这个奖励？', body: `「${esc(r.label)}」`, ok: '删掉', cancel: '不删', danger: true })) S.removeCustomReward(r.key); });
};
const RICONS = ['🎁', '🍦', '🍔', '🧋', '🍬', '📕', '✏️', '🧱', '🎬', '🎡', '🦁', '⛺', '🎮', '⏰', '🎵', '🛋️', '🌛', '🧭', '🎖️', '🏊', '🚲', '🎨', '🧸', '⚽'];
ACT['reward-new'] = (b) => {
  const st = { icon: RICONS[0], sun: 100, yuan: 0 };
  const f = form('加一个新奖励', `<input class="pa-inp" data-f="label" maxlength="30" placeholder="比如：周末去吃火锅" aria-label="奖励名字"><select class="pa-inp" data-f="cat" aria-label="分类">${opts(REWARD_CATS, b.dataset.cat || 'toy')}</select>
    <div class="pa-row">${main('价格')}${local('sun', 100, '阳光')}</div><div class="pa-row">${main('或者按人民币', `填了就按 ${S.settings().moneyRate || 100} 阳光 = 1 元算`)}${local('yuan', 0, '元')}</div>${many() ? '<label class="pa-row"><input class="pa-ck" type="checkbox" data-f="family"><i class="pa-tick"></i><span class="pa-m"><b>几个孩子可以合买</b></span></label>' : ''}${icons(RICONS, st.icon)}`, { ok: '上架', onOk: (el) => { const v = (n) => el.querySelector(`[data-f="${n}"]`); const r = run(() => S.addCustomReward({ ...st, label: v('label').value.trim(), cat: v('cat').value, family: !!v('family')?.checked })); if (!r) return false; sfx.confirm(); toast(`上架了「${esc(r.label)}」`); return true; } });
  bindLocal(f.el, st, { sun: [10, 1, 99999], yuan: [1, 0, 9999] }); bindIcons(f.el, st);
};

// ---------- 皮肤 ----------
const groups = () => [...Object.entries(SKIN_THEMES).map(([k, x]) => [k, x.name, (sk) => sk.theme === k]), ['own', '家里做的', (sk) => sk.custom], ['old', '下架的旧皮肤', (sk) => sk.old]];
PAGE.skins = { title: (a) => groups().find(([k]) => k === a)?.[1] || '皮肤', draw(a) {
  const all = S.allSkins(); const g = groups().find(([k]) => k === a);
  if (!g) { const ed = all.filter((x) => x.edited && !x.old).length; return `<div class="pa-grid two">${groups().map(([k, n, f]) => `<button class="pa-cell row" data-go="skins:${k}">${SKIN_THEMES[k] ? `<img src="/sprites/skins/badge_${k}.webp" width="30" height="30" alt="" draggable="false">` : ic('shirt', 26)}<b>${n}</b><small>${all.filter(f).length} 个</small></button>`).join('')}</div><button class="btn ghost pa-wide" data-a="skin-new">自己做一件</button>${ed ? `<button class="pa-text" data-a="skin-reset">改过的 ${ed} 件全部恢复默认</button>` : ''}`; }
  const old = a === 'old'; return `${card(all.filter(g[2]).map((sk) => { const who = SKIN_OWNER[sk.key] || 'pea'; const n = old ? S.skinOwners(sk.key) : 0; const art = `<span class="pa-skin">${plantSvg(who, 48, false, sk.key)}</span>`; return old ? `<div class="pa-row">${art}${main(esc(sk.name), n ? `${n} 个孩子还留着` : '没有孩子留着')}</div>` : link({ pic: art, t: esc(sk.name), s: `${sk.custom ? '自己做的' : esc(PLANTS[who]?.name || '')}，${sk.price} 阳光${sk.edited ? '，改过' : ''}${sk.off ? '，已下架' : ''}`, a: 'skin', attrs: `data-key="${sk.key}"` }); }).join('') || none('还没有'))}${a === 'own' ? '<button class="btn ghost pa-wide" data-a="skin-new">自己做一件</button>' : ''}`;
} };
ACT['skin-new'] = () => skinForm(null); ACT.skin = (b) => skinForm(b.dataset.key);
ACT['skin-reset'] = async () => { if (await confirmBox({ title: '改过的皮肤都恢复默认？', body: '名字、价格、图片、下架都改回来，自己做的不受影响', ok: '恢复', cancel: '算了', danger: true })) { S.resetAllSkins(); toast('都恢复了'); } };
// 手机上先缩小再传：最长边 400，留着透明背景
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('这张图片打不开')); i.src = url; }); const k = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const to = (t, q) => new Promise((r) => c.toBlob(r, t, q)); const b = await to('image/webp', 0.86); return b && b.type === 'image/webp' ? b : await to('image/png');
  } finally { URL.revokeObjectURL(url); }
}
function skinForm(key) {
  const sk = key ? S.findSkin(key) : null; const theme = !!sk?.theme; const st = sk ? { name: sk.name, price: sk.price, rarity: sk.rarity, series: sk.series, desc: sk.desc || '', img: sk.img || null } : { name: '', price: 500, rarity: '史诗', series: 'basic', desc: '', img: null }; let busy = false; // 主题皮肤是画好的一整套，只能改名字、价格、介绍、上下架
  const pic = () => (skinImgOk(st.img) ? `<svg viewBox="0 -4 100 104" width="110" height="110"><image href="img/${st.img}" x="0" y="-4" width="100" height="100" preserveAspectRatio="xMidYMid meet"/></svg>` : sk?.builtin ? plantSvg(SKIN_OWNER[sk.key] || 'pea', 110, false, theme ? sk.key : { ...(sk.orig || sk), img: null }) : note('还没有图片'));
  const draw = () => `<div class="pa-ft">${sk ? `改「${esc(sk.name)}」` : '自己做一件皮肤'}</div><div class="pa-skinpic">${pic()}${theme ? '' : `<label class="btn small ghost pa-file">${busy ? '上传中' : st.img ? '换一张图' : '选一张图'}<input type="file" accept="image/*" hidden ${busy ? 'disabled' : ''}></label>${note('透明背景的最好看')}${st.img && sk?.builtin ? '<button class="pa-text" data-f="noimg">用原来的图</button>' : ''}`}</div>
    <input class="pa-inp" data-v="name" maxlength="16" value="${esc(st.name)}" placeholder="名字，比如：太空园丁" aria-label="名字"><input class="pa-inp" data-v="desc" maxlength="30" value="${esc(st.desc)}" placeholder="一句介绍，可以不写" aria-label="介绍">
    ${theme ? '' : `<select class="pa-inp" data-v="rarity" aria-label="稀有度">${S.SKIN_RARITIES.map((r) => `<option ${st.rarity === r ? 'selected' : ''}>${r}</option>`).join('')}</select>`}<div class="pa-row">${main('价格')}${local('price', st.price, '阳光')}</div>
    ${sk ? `<div class="pa-links"><button class="pa-text" data-f="off">${sk.off ? '重新上架' : '下架'}</button>${sk.edited ? '<button class="pa-text" data-f="reset">恢复默认</button>' : ''}${sk.custom ? '<button class="pa-text bad" data-f="del">删掉</button>' : ''}</div>` : ''}<div class="pa-two"><button class="btn ghost" data-f="x">取消</button><button class="btn" data-f="ok">保存</button></div>`;
  const m = modal(draw(), { dismissible: false, className: 'pa-form' }); const read = () => { for (const n of ['name', 'desc', 'rarity']) { const el = m.el.querySelector(`[data-v="${n}"]`); if (el) st[n] = el.value; } };
  const redraw = () => { m.el.innerHTML = draw(); bind(); };
  const bind = () => { const i = m.el.querySelector('input[type=file]'); if (!i) return; i.onclick = () => { P.picking = true; }; i.addEventListener('cancel', () => { P.picking = false; }); i.onchange = async () => { P.picking = false; const file = i.files[0]; if (!file) return; read(); busy = true; redraw(); try { st.img = await S.uploadImage(await shrink(file)); sfx.confirm(); } catch (err) { toast(`⚠️ ${esc(err.message)}`); } busy = false; redraw(); }; };
  window.addEventListener('focus', () => { setTimeout(() => { P.picking = false; }, 1500); }, { once: true }); // 从相册回来没选图，也要恢复自动锁
  bind(); bindLocal(m.el, st, { price: [50, 1, 99999] });
  m.el.addEventListener('click', async (e) => {
    const f = e.target.closest('button[data-f]')?.dataset.f; if (!f) return; if (f === 'x') { m.close(); return; } if (f === 'noimg') { read(); st.img = null; redraw(); return; }
    if (f === 'off') { if (run(() => { S.editSkin(sk.key, { off: !sk.off }); return true; })) { m.close(); toast(sk.off ? '重新上架了' : '下架了，买过的孩子还能穿'); } return; }
    if (f === 'reset') { if (await confirmBox({ title: `把「${esc(sk.orig?.name || sk.name)}」恢复默认？`, body: '孩子已经买到的不受影响', ok: '恢复', cancel: '算了' })) { S.resetSkin(sk.key); m.close(); } return; }
    if (f === 'del') { const n = S.skinOwners(sk.key); if (await confirmBox({ title: `删掉「${esc(sk.name)}」？`, body: n ? `有 ${n} 个孩子买过，删掉后植物会变回原样，阳光不退。只想暂时不卖，用「下架」` : '', ok: '删掉', cancel: '不删', danger: true })) { S.removeCustomSkin(sk.key); m.close(); } return; }
    read(); const v = { name: st.name, price: st.price, desc: st.desc, ...(theme ? {} : { rarity: st.rarity, series: st.series, img: st.img }) }; if (run(() => { if (sk) S.editSkin(sk.key, v); else S.addCustomSkin(v); return true; })) { m.close(); sfx.win(); toast(sk ? '保存了' : '上架了'); }
  });
}
