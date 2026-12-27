// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 家长中心 · 表现：夸夸卡、记捣蛋虫、赶走捣蛋虫、悄悄话、成长记录，各是一页
import { ZOMBIES, ZOMBIE_DAYS } from '../../web/data.js';
import * as S from '../../web/store.js';
import { zombieSvg, uiIcon } from '../../web/art.js';
import { toast, esc, confirmBox, growthItems } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { praises } from './praise.js';
import { freshWhispers, sayText } from './pc-today.js';
import { P, PAGE, ACT, IN, H, whoKids, mixed, many, kidAv, nameOf, ta, asKid, run, undoToast, ic, head, card, note, none, main, link, seg, dayName, kidChips, pageKid, form, icons, bindIcons } from './pc-kit.js';

const each = (pick) => whoKids().flatMap((k) => pick(S.derive(k.id)).map((x) => ({ ...x, kid: k.id })));
const zomb = () => each((d) => d.activeZombies);
PAGE.act = { title: '表现', draw() {
  const n = each(freshWhispers).length; const z = zomb().length;
  return `${card(`${link({ pic: ic('heart'), t: '发一张夸夸卡', s: '按今天做的事，草稿已经写好了', go: 'cards' })}
    ${link({ pic: ic('mail'), t: '悄悄话', s: n ? '孩子在等你回复' : '孩子写来的话，看看、回一句', n, go: 'whisper' })}
    ${link({ pic: ic('star'), t: '成长记录', s: '第一次骑车、第一次自己睡', go: 'growth' })}`)}
    ${card(`${link({ pic: ic('zombie'), t: '记一只捣蛋虫', s: '冷静下来，当面说清楚再记', go: 'zombie' })}
    ${link({ pic: ic('shield'), t: '赶走捣蛋虫', s: z ? '做到了就马上帮孩子赶走' : '草坪上没有捣蛋虫', n: z, go: 'redeem' })}`)}
    ${whoKids().map((k) => ratio(S.derive(k.id), k.id)).join('')}`;
} };
// 近 7 天：鼓励和捣蛋虫的比例，过了虚线（4 比 1）最好
export function ratio(d, kid) {
  const tot = d.weekPositive + d.weekZombies; const low = d.weekZombies > 0 && d.weekPositive < d.weekZombies * 4;
  return card(`<div class="pa-ratio ${low ? 'low' : ''}">${mixed() ? kidAv(kid, 26) : ''}${main(`近 7 天：鼓励 ${d.weekPositive} 次，捣蛋虫 ${d.weekZombies} 只`, low ? '提醒比鼓励多了，先找一件做得好的事夸夸' : '绿条过了竖线（4 比 1）最好')}</div><i class="pa-bar big"><em style="width:${tot ? Math.round((d.weekPositive / tot) * 100) : 0}%"></em><u></u></i>`);
}

// ---------- 夸夸卡 ----------
let words = { kid: '', text: null, sun: 0 };
const cur = (kid) => { if (words.kid !== kid) words = { kid, text: null, sun: 0 }; if (words.text == null) words.text = praises(S.derive(kid))[0]; return words; };
PAGE.cards = { title: '夸夸卡', draw() {
  const kid = pageKid(); const d = S.derive(kid); const w = cur(kid); const l = praises(d);
  return `${kidChips()}${card(`${head('点一句，再改成你自己的话')}<div class="pa-quick">${l.map((t) => `<button class="${w.text === t ? 'on' : ''}" data-a="card-pick" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <textarea class="pa-ta" data-in="card" maxlength="60" rows="3" placeholder="夸一件具体的事" aria-label="想说的话">${esc(w.text)}</textarea>
    <div class="pa-row">${main('再送一点阳光')}<span class="pa-pick">${[0, 5, 10].map((n) => `<button class="${w.sun === n ? 'on' : ''}" data-a="card-sun" data-n="${n}">${n ? `+${n}` : '不送'}</button>`).join('')}</span></div>
    <button class="btn pa-wide" data-a="card-send">发给${nameOf(kid)}</button>`)}
    ${d.cards.length ? card(link({ pic: ic('scroll', 22), t: '发过的夸夸卡', v: `${d.cards.length} 张`, go: 'cardlog' })) : ''}`;
} };
PAGE.cardlog = { title: '发过的夸夸卡', draw() { const d = S.derive(pageKid()); return `${kidChips()}${card(d.cards.slice(-20).reverse().map((c) => `<div class="pa-row">${main(esc(c.note), `${dayName(c.day, d.day)}${c.sun ? `，送了 ${c.sun} 阳光` : ''}`)}</div>`).join('') || none('还没发过'))}`; } };
IN.card = (el) => { cur(pageKid()).text = el.value; };
ACT['card-pick'] = (b) => { cur(pageKid()).text = b.dataset.t; sfx.tap(); H.draw(); };
ACT['card-sun'] = (b) => { cur(pageKid()).sun = Number(b.dataset.n); sfx.tap(); H.draw(); };
ACT['card-send'] = () => { const kid = pageKid(); const w = cur(kid); if (/……/.test(w.text)) { toast('把「……」换成你看到的那件事'); return; } const e = run(() => asKid(kid, () => S.sendCard(w.text.trim(), w.sun))); if (!e) return; words = { kid: '', text: null, sun: 0 }; sfx.win(); undoToast(`发出去了，${ta(kid)}下次打开就能看到`, e); H.draw(); };

// ---------- 记捣蛋虫 ----------
PAGE.zombie = { title: '记一只捣蛋虫', draw() {
  const kid = pageKid(); const d = S.derive(kid); const room = Math.max(0, S.settings(kid).penaltyCap - d.todayPenalty); const had = new Set(d.zombies.filter((z) => z.day === d.day).map((z) => z.key));
  return `${kidChips()}${note(`今天还能扣 ${room} 阳光。同一件事一天只记一只；孩子主动说出来的，请孩子去「悄悄话」里说，不扣阳光`)}
    <div class="pa-grid">${ZOMBIES.map((z) => `<button class="pa-cell" data-a="zombie" data-key="${z.key}" ${had.has(z.key) ? 'disabled' : ''}>${zombieSvg(z.key, 44)}<b>${esc(z.label)}</b><small>${had.has(z.key) ? '今天记过了' : `扣 ${z.sun}`}</small></button>`).join('')}</div>`;
} };
ACT.zombie = (b) => {
  const kid = pageKid(); const d = S.derive(kid); const z = ZOMBIES.find((x) => x.key === b.dataset.key); const room = Math.max(0, S.settings(kid).penaltyCap - d.todayPenalty);
  form(`给${nameOf(kid)}记一只「${esc(z.zombie)}」？`, `<div class="pa-row">${zombieSvg(z.key, 52)}${main(esc(z.label), `扣 ${Math.min(z.sun, room, d.balance)} 阳光。${ZOMBIE_DAYS} 天内做到「${esc(z.redeem)}」就能赶走，还回一半`)}</div><textarea class="pa-ta" maxlength="60" rows="3" placeholder="写一句原因，孩子看得到" aria-label="原因"></textarea>`, { ok: '记下来', cancel: '算了', onOk: (el) => {
    const v = el.querySelector('.pa-ta').value.trim(); if (!v) { toast('写一句原因吧'); return false; } const e = run(() => asKid(kid, () => S.addZombie(z.key, v))); if (!e) return false; sfx.zombieDown(); undoToast(`记了一只${esc(e.zombie)}${e.sun ? `，扣 ${e.sun} 阳光` : '，今天扣分到上限了，没再扣'}`, e); return true;
  } });
};
PAGE.redeem = { title: '赶走捣蛋虫', draw() {
  return card(zomb().map((z) => { const def = ZOMBIES.find((x) => x.key === z.key); return `<div class="pa-row">${mixed() ? `<span class="pa-av">${kidAv(z.kid, 28)}</span>` : ''}${zombieSvg(z.key, 40)}${main(esc(z.zombie), `要做到：${esc(def?.redeem || '')}，还剩 ${z.daysLeft} 天`)}<button class="btn small" data-a="redeem" data-id="${z.id}">赶走${z.sun ? ` +${Math.floor(z.sun / 2)}` : ''}</button></div>`; }).join('') || none('草坪上没有捣蛋虫'));
} };
ACT.redeem = (b) => { const e = run(() => S.redeem(b.dataset.id)); if (e) { sfx.win(); undoToast('赶走了，记得当面夸一句', e); } };

// ---------- 悄悄话 ----------
PAGE.whisper = { title: '悄悄话', draw() {
  const d = S.derive(); const all = each((x) => x.zombies.filter((z) => z.confessed)).sort((a, b) => b.ts - a.ts); const f = P.seg.say || 'no'; const l = all.filter((z) => !z.reply === (f === 'no')).slice(0, 30);
  return `${seg('say', [['no', '没回复', all.filter((z) => !z.reply).length], ['yes', '回复过']], f)}${card(l.map((z) => `<div class="pa-row">${mixed() ? `<span class="pa-av">${kidAv(z.kid, 28)}</span>` : ''}${main(`${esc(z.label)}`, `${dayName(z.day, d.day)}${z.note ? `：“${esc(z.note)}”` : z.talk ? `，${sayText(z)}` : ''}${z.reply ? `<br>你回：${esc(z.reply.note)}` : ''}`)}<button class="btn small ${z.reply ? 'ghost' : ''}" data-a="whisper" data-id="${z.id}">${z.reply ? '改' : '回复'}</button></div>`).join('') || none(f === 'no' ? '都回复过了' : '还没有'))}`;
} };

// ---------- 成长记录 ----------
const GROW = ['🌟', '🚲', '📚', '🏆', '💪', '❤️', '🎨', '🎵', '🧠', '🌱', '🤝', '🏊'];
PAGE.growth = { title: '成长记录', draw() {
  const kid = pageKid(); const d = S.derive(kid); const items = growthItems(d); const f = P.seg.grow || 'all'; const l = items.filter((g) => f === 'all' || g.by === 'parent').slice(0, 30);
  return `${kidChips()}<button class="btn pa-wide" data-a="grow">记一条${many() ? `${nameOf(kid)}的` : ''}成长</button>${seg('grow', [['all', '全部'], ['me', '你记的']], f)}
    ${card(l.map((g) => `<div class="pa-row"><span class="pa-emo">${esc(g.icon)}</span>${main(esc(g.text), dayName(g.day, d.day))}${g.by === 'parent' ? `<button class="btn small ghost" data-a="grow-del" data-id="${g.id}">删除</button>` : ''}</div>`).join('') || none('还没有成长记录'))}`;
} };
ACT.grow = () => { const st = { icon: GROW[0] }; const kid = pageKid(); const f = form(`记一条${nameOf(kid)}的成长`, `${icons(GROW, st.icon)}<textarea class="pa-ta" maxlength="60" rows="3" placeholder="比如：第一次自己骑车去上学" aria-label="成长记录"></textarea>`, { ok: '记下来', onOk: (el) => { if (!run(() => asKid(kid, () => S.addGrowth(el.querySelector('.pa-ta').value, st.icon)))) return false; sfx.win(); toast(`记下了，${ta(kid)}下次打开就能看到`); return true; } }); bindIcons(f.el, st); };
ACT['grow-del'] = async (b) => { if (await confirmBox({ title: '删除这条成长记录？', ok: '删除', cancel: '不删', danger: true })) run(() => S.undo(b.dataset.id)); };
