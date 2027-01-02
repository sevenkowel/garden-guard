// 孩子和家庭。「家庭」里开一家、给密钥、定期限、续、停用、删，改东西都发 /api/family（2026-12-29 那版的全部功能，换了新样子）
import { t, S, srv, esc, num, yuan, ymd, when, ago, mins, sum, pct, range, game, head, pan, nums, empty, filters, seg, tag, hbar, code6, api, noData, why, say } from './core.js';
import { kidsOf, pick, face, play, marks, dayChart, subjTable, dayTable, delta } from './home.js';
import { redo } from './app.js';
let fresh = null; export const leave = () => { fresh = null; }; // 刚生成的密钥，只在这一页显示一次
let looked = 0;

const months = (label, now = '0', add = 0) => `<label><span>${label}</span><select name="months">${['0', '1', '3', '6', '12'].map((v) => `<option value="${v}"${v === now ? ' selected' : ''}>${v === '0' ? t('fm.ever') : t(add ? 'fm.add' : 'fm.mon', { n: v })}</option>`).join('')}</select></label>`;
const F = (op, id, inner, btn, cls = 'main') => `<form data-f="fam" data-op="${op}" data-id="${esc(id)}">${inner}<button class="${cls}">${btn}</button><p class="err" role="alert"></p></form>`;
const NAME = (v = '') => `<label><span>${t('fm.name')}</span><input type="text" name="name" maxlength="12" autocomplete="off" value="${esc(v)}" required></label>`; const box = (id, s, inner) => `<details id="${esc(id)}"><summary>${s}</summary>${inner}</details>`;
const state = (f) => (f.id === 'home' ? tag('ok', t('fm.s.ever')) : f.off ? tag('warn', t('fm.s.off', { t: ago(f.off) })) : f.shut ? tag('bad', t('fm.s.over', { d: ymd(f.until) })) : !f.until ? tag('ok', t('fm.s.ever')) : f.left <= 7 ? tag('warn', t('fm.s.soon', { n: f.left, d: ymd(f.until) })) : tag('ok', t('fm.s.till', { d: ymd(f.until) })));
function card(f) {
  const mine = f.id === 'home'; const wait = f.off ? Math.max(0, 30 - Math.floor((Date.now() - f.off) / 864e5)) : 0; const i = f.id;
  const edit = mine ? '' : f.off ? F('on', i, '', t('fm.on')) + (wait ? `<p class="dim">${t('fm.del.wait', { n: wait })}</p>` : box(`f-del-${i}`, t('fm.del'), F('del', i, `<p class="dim">${t('fm.del.w')}</p>${code6()}`, t('fm.del.go'), 'danger'))) : box(`f-until-${i}`, t(f.until ? 'fm.until' : 'fm.until0'), F('until', i, months(t('fm.until.l'), '1', 1), t('save'))) + box(`f-key-${i}`, t('fm.key'), F('key', i, `<p class="dim">${t('fm.key.w')}</p>${code6()}`, t('fm.key.go'))) + box(`f-ai-${i}`, t('fm.ai'), F('ai', i, `<label><span>${t('fm.ai.l')}</span><input type="text" name="yuan" inputmode="decimal" autocomplete="off" value="${esc(f.ai)}" required></label>`, t('save'))) + box(`f-off-${i}`, t('fm.off'), F('off', i, `<p class="dim">${t('fm.off.w')}</p>${code6()}`, t('fm.off'), 'danger'));
  return pan(esc(srv(f.name)), `${fresh?.name === f.name ? `<div class="newkey"><p><b>${t('fm.new')}</b></p><div class="key1"><code class="key">${esc(fresh.key)}</code><button data-act="copy" data-text="${esc(fresh.key)}">${t('copy')}</button></div></div>` : ''}<p>${state(f)}</p>${mine ? '' : `<p class="dim">${f.ai ? t('fm.ai.on', { a: yuan(f.ai), b: yuan(f.spent) }) : t('fm.ai.off')}</p>`}<div class="famd">${edit}${box(`f-name-${i}`, t('fm.ren'), F('name', i, NAME(f.name), t('save')))}</div>`, { sub: t('fm.sub', { n: f.kids.length, r: num(f.records), t: ago(f.lastAt) }), c: 'famc' });
}
function kidCard(k, R, names) {
  const d = k.days.slice(R.a, R.b + 1); const w = k.days.slice(R.a - R.n, R.a); const q = d.map(marks).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]); const g = {}; const subj = {}; const all = (f) => sum(d, f); const was = (f) => sum(w, f); const tile = (l, f, fmt, s, good) => ({ l, v: fmt(all(f)), d: `${delta(all(f), was(f), R.ok, good)}<em class="dl">${s}</em>` });
  for (const x of d) { for (const [m, s] of Object.entries(x.play)) g[m] = (g[m] || 0) + s; for (const [m, s] of Object.entries(x.subj)) { const y = (subj[m] ||= [0, 0]); y[0] += s.right; y[1] += s.total; } }
  return `<section class="kidc"><div class="head kidh">${face(k, 'big')}<div><h2>${esc(k.name)}</h2><p>${[srvGrade(k.grade), t('kd.last', { t: when(k.lastAt) })].filter(Boolean).join(' · ')}</p></div></div>${nums([tile(t('home.play'), play, mins, t('kd.day', { v: mins(all(play) / R.n) })), tile(t('home.lessons'), (x) => x.lessons, num, q[1] ? t('kd.right', { n: num(q[1]), p: pct(...q) }) : t('home.nomarks'), 1), tile(t('home.done'), (x) => x.tasks, num, t('kd.day', { v: num(all((x) => x.tasks) / R.n, 1) }), 1), tile(t('kd.battle'), (x) => x.battles, num, '')])}
  <div class="grid">${pan(t('home.daily'), dayChart(t('home.daily'), [k], R, play, mins), { c: 'w7', sub: t('u.min') })}${pan(t('kd.games'), hbar(Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([m, s]) => ({ n: esc(game(m, names)), v: s, c: 'pl', t: mins(s / 60) })), t('home.nogame')), { c: 'w5' })}${pan(t('home.subj'), subjTable(subj), { c: 'w5' })}${pan(t('home.table'), dayTable([k], R, `d${k.id}`), { c: 'w7' })}</div></section>`;
}
const srvGrade = (g) => { const n = '一二三四五六'.indexOf(String(g || '')[0]) + 1; return n ? t('kd.grade', { n: n }) : esc(g || ''); };
export async function family() {
  const d = await api('overview'); if (!d.ok) return noData(d, t('p.family')); if (Date.now() - looked > 10 * 60e3) { looked = Date.now(); fetch('/api/look', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin': '1' }, body: JSON.stringify({ name: d.families.map((f) => f.name).join('、') }) }).catch(() => {}); }
  const at = S.q.at === 'fam' ? 'fam' : ''; const top = head(t('p.family'), t(at ? 'fm.h' : 'kd.h'), seg('at', [['', t('kd.tab')], ['fam', t('fm.tab')]], at, t('p.family'))); if (at) return `${top}${d.families.map(card).join('')}${pan('', box('f-add', t('fm.open'), F('add', '', `<p class="dim">${t('fm.open.w')}</p>${NAME()}${months(t('fm.how'))}`, t('fm.open.go'))), { c: 'famc' })}`;
  const all = kidsOf(d); const days = all[0]?.days.map((x) => x.day) || [d.today]; const R = range(days); const L = pick(all); return `${top}${filters(days, d.families)}${L.length ? L.map((k) => kidCard(k, R, d.plays)).join('') : pan('', empty(t('kid.none')))}<p class="foot">${t('kd.foot')}</p>`;
}
export const FORMS = {
  async fam(f, err) {
    const o = { op: f.dataset.op, id: f.dataset.id }; for (const k of ['name', 'months', 'yuan', 'code']) if (f.elements[k]) o[k] = f.elements[k].value.trim(); const r = await api('family', o); if (!r.ok) { err(why(r)); return; }
    fresh = r.key ? { key: r.key, name: r.name } : null; f.closest('details')?.removeAttribute('open'); await redo(); const n = document.querySelector('.newkey'); if (n) n.scrollIntoView({ block: 'center' }); else say(t('saved'));
  },
};
