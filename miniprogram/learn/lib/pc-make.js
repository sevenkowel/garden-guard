// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 家长中心 ·「我的创作」（2026-12-29）：孩子想分享的作品，内容全文列出来，点头以后家里人才玩得到；同意过的随时能收回
//   这里只看字，不画卡面、不放课（那些在 cls 分包，跨分包拿不到）；规矩在 cls/mk-rule.js，状态在 ../make-log.mjs
import { PLANTS } from '../../web/data.js';
import { plantSvg } from '../../web/art.js';
import * as S from '../../web/store.js';
import { toast, esc } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { PAGE, ACT, H, whoKids, mixed, kidAv, nameOf, ta, head, card, none, note, main, dayName, form } from './pc-kit.js';

const EL = { fire: '火', ice: '冰', poison: '毒', thunder: '电', light: '光', earth: '土' }; const SUBJ = { math: '数学', eng: '英语', chn: '语文', curio: '好奇' };
const ids = () => new Set(whoKids().map((k) => k.id)); const KIND = { card: '卡牌', lesson: '一节课', skin: '皮肤', level: '一关游戏' }; const kind = (x) => KIND[x.k]; const title = (x, w = x.w) => esc(w.name || w.title);
const GAME = { box: '推箱子', pac: '豆园迷宫', mush: '蘑菇跑跑', tank: '花盆守卫队' }; const use = (x) => (x.k === 'skin' ? '穿' : '玩');
const say = (x, o) => S.addEvent({ type: 'mk', key: x.id, kid: x.kid, sun: 0, label: '家长看了作品', ...o });
export const waitMakes = () => { const s = ids(); return S.makes().waiting().filter((x) => s.has(x.kid)); };
export const makeRow = (x, d) => `<div class="pa-row">${mixed() ? `<span class="pa-av">${kidAv(x.kid, 28)}</span>` : ''}${main(title(x), `${kind(x)}，${dayName(S.dayOf(x.askTs), d.day)}想分享`)}<button class="btn small" data-a="mk-see" data-id="${x.id}">看看</button></div>`;
const PIC = { dots: '一排排的点', clock: '钟面', rect: '长方形', bar: '线段图', angle: '角', vert: '竖式', img: '贴图' }; const pic = (p) => (p ? `<small class="mk-pt">配图：${PIC[p.k] || '图'} ${esc([...(p.t || []), ...p.n].join(' '))}</small>` : '');
// 孩子写的字一个不少地列出来
function full(x, w) {
  if (x.k === 'skin') return `<div class="pa-read"><div class="mk-pic1">${plantSvg(w.plant, 170, false, { made: w })}</div><p><b>名字</b>${esc(w.name)}</p><p><b>给谁穿</b>${esc(PLANTS[w.plant]?.name || '植物')}</p></div>`;
  if (x.k === 'level') return `<div class="pa-read"><p><b>名字</b>${esc(w.name)}</p><p><b>哪个游戏</b>${GAME[w.game] || ''}</p><p><b>过得去吗</b>${x.clear === x.v ? `能，${ta(x.kid)}自己过关了${w.game === 'box' && x.par ? `，推了 ${x.par} 下` : ''}` : '还没有过关'}</p></div>`;
  if (x.k === 'card') return `<div class="pa-read"><p><b>样子</b>${esc(PLANTS[w.plant]?.name || '植物')}，${EL[w.el] || ''}属性${w.look ? '，穿着自己做的皮肤' : ''}</p>${w.look ? `<div class="mk-pic1">${plantSvg(w.plant, 130, false, { made: w.look })}</div>` : ''}<p><b>点数</b>血量 ${w.hp}，力气 ${w.atk}，速度 ${w.spd}</p>${(w.lines || []).map((t, i) => (t ? `<p><b>${i ? '放绝招说' : '出场说'}</b>${esc(t)}</p>` : '')).join('')}</div>`;
  return `<div class="pa-read"><p><b>哪一科</b>${SUBJ[w.subj] || ''}</p>${w.cards.map((c, i) => `<p><b>讲解 ${i + 1}</b>${esc(c.t)}${pic(c.pic)}</p>`).join('')}${w.qs.map((q, i) => `<p><b>第 ${i + 1} 题</b>${esc(q.q)}${pic(q.pic)}<small>${q.type === 'num' ? '' : `选项：${esc(q.opts.join('、'))}；`}答案：${esc(q.a)}</small><small>答错时提醒：${esc(q.hint)}</small>${q.why ? `<small>为什么：${esc(q.why)}</small>` : ''}</p>`).join('')}${w.end ? `<p><b>最后说</b>${esc(w.end)}</p>` : ''}</div>`;
}
const WHY = ['有一道题的答案再算一遍', '有的话改得友好一点', '再检查一下错别字'];
ACT['mk-see'] = (b) => {
  const x = S.makes().get(b.dataset.id); if (!x) return; const v = x.v;
  form(`${nameOf(x.kid)}做的「${title(x)}」`, `${full(x, x.w)}${note('同意以后，家里别的孩子就能${use(x)}。只在自己家里看得到。')}`, { ok: '可以分享', cancel: '先不分享', onOk: () => { say(x, { op: 'ok', v }); sfx.win(); toast(`家里人能${use(x)}了`); H.draw(); }, onNo: () => why(x, v) }); // v：同意的是看到的这一版，看的时候孩子又改了的不算
};
function why(x, v) {
  const f = form('想让孩子改哪里？', `<div class="pa-quick">${WHY.map((t) => `<button data-q="${t}">${t}</button>`).join('')}</div><textarea class="pa-ta" maxlength="40" rows="2" placeholder="写一句，${ta(x.kid)}会看到" aria-label="想让孩子改哪里"></textarea>`, { ok: '告诉孩子', cancel: '以后再说', onOk: (el) => { say(x, { op: 'no', v, why: el.querySelector('.pa-ta').value.trim().slice(0, 40) }); toast('孩子会在「我的创作」里看到'); H.draw(); } });
  f.el.addEventListener('click', (e) => { const q = e.target.closest('button[data-q]'); if (q) f.el.querySelector('.pa-ta').value = q.dataset.q; });
}
ACT['mk-back'] = (b) => { const x = S.makes().get(b.dataset.id); if (!x) return; say(x, { op: 'back' }); toast(`「${title(x, x.pub || x.w)}」收回来了，只有${nameOf(x.kid)}自己能看`); H.draw(); };
export const makeCount = () => { const s = ids(); return S.makes().list.filter((x) => s.has(x.kid)).length; };
PAGE.makes = { title: '孩子的作品', draw() {
  const d = S.derive(); const s = ids(); const l = S.makes().list.filter((x) => s.has(x.kid)); const wait = waitMakes(); const pub = l.filter((x) => x.pub && !x.off); const own = l.filter((x) => !x.pub && x.st !== 'wait'); const av = (x) => (mixed() ? `<span class="pa-av">${kidAv(x.kid, 28)}</span>` : '');
  const num = (x) => `${kind(x)}，${x.likes.size} 个赞，${use(x)}过 ${x.plays} 次`; if (!l.length) return none('还没有作品。孩子在「游戏」里点「我的创作」就能做');
  return `${wait.length ? card(`${head('想分享的')}${wait.map((x) => makeRow(x, d)).join('')}`) : ''}${pub.length ? card(`${head('家里人能玩、能穿的')}${pub.map((x) => `<div class="pa-row">${av(x)}${main(title(x, x.pub), num(x))}<button class="btn small ghost" data-a="mk-back" data-id="${x.id}">收回</button></div>`).join('')}`) : ''}${own.length ? card(`${head('只有自己看得到')}${own.map((x) => `<div class="pa-row">${av(x)}${main(title(x), x.off ? '管理员收起来了' : kind(x))}</div>`).join('')}`) : ''}`;
} };
