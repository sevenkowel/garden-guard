// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 家长中心 ·「我的创作」（2026-12-29）：孩子想分享的作品，内容全文列出来，点头以后家里人才玩得到；同意过的随时能收回
//   这里只看字，不画卡面、不放课（那些在 cls 分包，跨分包拿不到）；规矩在 cls/mk-rule.js，状态在 ../make-log.mjs
import { PLANTS } from '../../web/data.js';
import { plantSvg, PLANT_IMG } from '../../web/art.js';
import { copyText } from '../../web/platform.js';
import * as S from '../../web/store.js';
import { toast, esc } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { PAGE, ACT, H, whoKids, mixed, kidAv, nameOf, ta, head, card, none, note, main, link, ic, dayName, ago, form } from './pc-kit.js';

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
  form(`${nameOf(x.kid)}做的「${title(x)}」`, `${full(x, x.w)}${note(`同意以后，家里别的孩子就能${use(x)}。只在自己家里看得到。`)}`, { ok: '可以分享', cancel: '先不分享', onOk: () => { say(x, { op: 'ok', v }); sfx.win(); toast(`家里人能${use(x)}了`); H.draw(); }, onNo: () => why(x, v) }); // v：同意的是看到的这一版，看的时候孩子又改了的不算
};
function why(x, v) {
  const f = form('想让孩子改哪里？', `<div class="pa-quick">${WHY.map((t) => `<button data-q="${t}">${t}</button>`).join('')}</div><textarea class="pa-ta" maxlength="40" rows="2" placeholder="写一句，${ta(x.kid)}会看到" aria-label="想让孩子改哪里"></textarea>`, { ok: '告诉孩子', cancel: '以后再说', onOk: (el) => { say(x, { op: 'no', v, why: el.querySelector('.pa-ta').value.trim().slice(0, 40) }); toast('孩子会在「我的创作」里看到'); H.draw(); } });
  f.el.addEventListener('click', (e) => { const q = e.target.closest('button[data-q]'); if (q) f.el.querySelector('.pa-ta').value = q.dataset.q; });
}
ACT['mk-back'] = (b) => { const x = S.makes().get(b.dataset.id); if (!x) return; say(x, { op: 'back' }); toast(`「${title(x, x.pub || x.w)}」收回来了，只有${nameOf(x.kid)}自己能看`); H.draw(); };
export const makeCount = () => { const s = ids(); return S.makes().list.filter((x) => s.has(x.kid)).length; };
PAGE.makes = { title: '孩子的作品', draw() {
  const d = S.derive(); const s = ids(); const l = S.makes().list.filter((x) => s.has(x.kid)); const wait = waitMakes(); const pub = l.filter((x) => x.pub && !x.off); const own = l.filter((x) => !x.pub && x.st !== 'wait'); const av = (x) => (mixed() ? `<span class="pa-av">${kidAv(x.kid, 28)}</span>` : '');
  const num = (x) => `${kind(x)}，${x.likes.size} 个赞，${use(x)}过 ${x.plays} 次`; const pc = card(link({ pic: ic('lock', 24), t: '在电脑上做', s: '你陪着孩子，用自己的 AI 做好传进来', a: 'mkk' })); if (!l.length) return `${none('还没有作品。孩子在「游戏」里点「我的创作」就能做')}${pc}`;
  return `${wait.length ? card(`${head('想分享的')}${wait.map((x) => makeRow(x, d)).join('')}`) : ''}${pub.length ? card(`${head('家里人能玩、能穿的')}${pub.map((x) => `<div class="pa-row">${av(x)}${main(title(x, x.pub), num(x))}<button class="btn small ghost" data-a="mk-back" data-id="${x.id}">收回</button></div>`).join('')}`) : ''}${own.length ? card(`${head('只有自己看得到')}${own.map((x) => `<div class="pa-row">${av(x)}${main(title(x), x.off ? '管理员收起来了' : kind(x))}</div>`).join('')}`) : ''}${pc}`;
} };

// ---------- 创作密钥：在电脑上用命令行传作品（服务器 make-cli.js，说明在 .agents/skills/garden-make） ----------
//   一把只管一个孩子，只能查、传作品；密钥只在开的那一次看得到
export const KS = { list: null, err: '' }; const DAYS = [[7, '7 天'], [30, '30 天'], [0, '一直能用']];
const about = (kid) => { const plants = {}; for (const k of S.derive(kid).unlockedPlants) if (PLANT_IMG.has(k) && PLANTS[k]) plants[k] = PLANTS[k].name; return { kid, grade: S.gradeNum(kid) || 4, plants }; };
const call = async (name, body) => { try { return await S.mkKeyApi(name, body); } catch (e) { toast(esc(e.message)); return null; } };
async function loadKeys() { try { KS.list = (await S.mkKeyApi('state')).list; KS.err = ''; for (const x of KS.list) if (x.live) S.mkKeyApi('plants', about(x.kid)).catch(() => {}); } catch (e) { KS.err = e.message; } H.draw(); } // 顺便把新得到的伙伴报上去
ACT.mkk = () => { KS.list = null; KS.err = ''; H.go('mkkey'); loadKeys(); };
ACT['mkk-again'] = () => { KS.err = ''; H.draw(); loadKeys(); };
PAGE.mkkey = { title: '在电脑上做', draw() {
  const d = S.derive(); const of = (kid) => KS.list?.find((x) => x.kid === kid); const row = (k) => { const x = of(k.id); const s = !x ? '还没开' : !x.live ? '到期了' : `${x.until ? `能用到 ${dayName(S.dayOf(x.until), d.day)}` : '一直能用'}${x.n ? `，传过 ${x.n} 次，上次 ${ago(x.last)}` : '，还没传过'}`; const at = `data-kid="${k.id}"`; return `<div class="pa-row"><span class="pa-av">${kidAv(k.id, 28)}</span>${main(nameOf(k.id), s)}${x ? `<button class="btn small ghost" data-a="mkk-off" ${at}>关掉</button>` : ''}<button class="btn small" data-a="mkk-new" ${at}>${x ? '换一把' : '开一把'}</button></div>`; };
  return `${card(`${head('创作密钥')}${KS.list ? whoKids().map(row).join('') : KS.err ? `<div class="pa-row">${main('没连上', esc(KS.err))}<button class="btn small" data-a="mkk-again">再试一次</button></div>` : `<div class="pa-row">${main('正在看…')}</div>`}`)}
    ${card(`${head('怎么用')}<ul class="pa-ul"><li>在这里给孩子开一把密钥。</li><li>在电脑上用 Claude Code 或 Codex 打开小园丁的文件夹，说「用 garden-make 做一张卡牌」。</li><li>第一次它会告诉你密钥填在哪儿，填一次就行。</li><li>做好的会出现在孩子的「我的创作」里。</li></ul>`)}
    ${card(`${head('这把密钥能做什么')}<ul class="pa-ul"><li>只能查作品、传作品，看不到打卡、阳光和孩子的名字。</li><li>传进来的先只有孩子自己看得到，要给兄弟玩，还是你点头。</li><li>不用了就关掉，传好的作品还在。</li></ul>`)}`;
} };
ACT['mkk-new'] = (b) => {
  const { kid } = b.dataset; const had = KS.list?.some((x) => x.kid === kid);
  form(`给${nameOf(kid)}开一把`, `<div class="pa-row">${main('能用多久')}<select class="pa-inp pa-sel" aria-label="能用多久">${DAYS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>${had ? note('原来那把马上就不能用了') : ''}`, { ok: '开一把', onOk: (el) => { const days = Number(el.querySelector('select').value); call('new', { ...about(kid), days }).then((r) => { if (!r) return; KS.list = [...(KS.list || []).filter((x) => x.kid !== kid), r]; H.draw(); showKey(r.key, kid); }); } });
};
export const showKey = (key, kid) => form(`${nameOf(kid)}的创作密钥`, `<textarea class="pa-ta" rows="2" readonly aria-label="创作密钥">${esc(key)}</textarea>${note('只显示这一次，忘了就换一把。运行 login 的时候粘进去，不要发在聊天里')}`, { ok: '复制', cancel: '抄好了', onOk: () => { copyText(key).then((ok) => { if (ok) sfx.confirm(); toast(ok ? '复制好了' : '这台设备不让复制，照着抄下来'); }); return false; } });
ACT['mkk-off'] = async (b) => { const r = await call('off', { kid: b.dataset.kid }); if (!r) return; KS.list = r.list; toast('关掉了，这把密钥不能用了'); H.draw(); };
