// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, localStorage } from '../../dom/globals.js';
// 新地下城的门口（12-27）：家底从 dn:* 事件里推（meta.js），打完一趟记一条 dn:end，养装备、学技能、领奖各记一条；都是 rdup 事件，不动阳光
//   现在只在 ?nosync / 开发版看得到，局数不限；正式放出来以后和花园行动、万象进化合用每天的局数（raid-base.js，打过第一间才算一局）
//   直接打开：?nosync&dun=1 到镇上；dun=f3 直接打那一处，再加 diff=1（勇士）room=6（从第几间开始）
import { PAS2 } from './pas2.js'; import { fileOf } from './rig.js'; import * as S from '../../web/store.js'; import { confirmBox } from '../../web/app.js'; import { isDev, isTest } from '../../web/platform.js'; import { goLearn } from '../../web/study.js'; import { whyNot } from '../../web/playtime.js';
import { openView } from './view.js'; import { metaOf, can, eventOf, itemInfo, rollLoot, rewardOf, cheat, lootTags } from './meta.js'; import { DUN, isOpen } from './data.js'; import { townImgs } from './town.js'; import { CARDS } from './items.js'; import { CLS, CLS_KEYS, useCls } from './cls.js'; import { petOf, petEvent, PETS } from './pet.js';
// 进镇子之前要到齐的图（整条街），加载页按这张单子数。直接开打的不用
export const firstImgs = (more = {}) => { if (more.dun) return []; const l = S.derive(S.currentKid()).events.filter((e) => e?.key === 'dn:cls').sort((a, b) => (a.ts || 0) - (b.ts || 0)); const k = more.cls || l.pop()?.c; const pt = petOf(S.derive(S.currentKid()).events).on; return [...townImgs(CLS_KEYS.includes(k) ? k : 'sword'), ...(pt ? [PETS[pt].img] : [])].map((n) => `/sprites/dun/${fileOf(n)}.webp`); };
export async function openGate(after, more = {}) {
  const { base } = await require.async('../../learn/lib/raid-base.js'); const kid = S.currentKid(); const low = (S.gradeNum(kid) || 4) <= 2; const b = base(kid); const free = b.test || isDev; let mem = null; let begun = 0; let day = S.derive(kid).day;
  // 三个职业各算各的：事件上写 c（没写的是剑客）；现在玩哪个也是一条事件，换设备也记得
  const dnOf = () => S.derive(kid).events.filter((e) => e?.type === 'rdup' && typeof e.key === 'string' && e.key.startsWith('dn:')); const last = () => dnOf().filter((e) => e.key === 'dn:cls').sort((a, b) => (a.ts || 0) - (b.ts || 0)).pop()?.c; const asked = !!more.cls; let cls = useCls(more.cls || CLS_KEYS.find((k) => k === last()) || 'sword'); delete more.cls; const mine = (c) => dnOf().filter((e) => (e.c || 'sword') === c && e.key !== 'dn:cls' && e.key !== 'dn:pet'); let pets = null; const petNow = () => (pets ??= petOf(dnOf())); /* 宠物三个职业共用 */
  const meta = () => { const t = S.derive(kid).day; if (t !== day) { day = t; mem = pets = null; kins = {}; } return (mem ??= metaOf(mine(cls), { free, day, pet: petNow() })); };
  // 换人页要看另外两个人几级、拿什么：推一次记住，有新记录再重推（以前每一帧都推）
  let kins = {}; const kin = (c) => { const m = meta(); /* 过了一天、有新记录会把 kins 清掉 */ return c === cls ? m : (kins[c] ??= metaOf(mine(c), { free, day, pet: petNow() })); };
  // ns：这条是会提醒「学会新招」的新版记的（12-30，skill-tip.js）。升级学会的招有空位就放进去、说一声，满了才问；没写的是以前的记录，不补说。写 2 的（12-30 晚起）被动能学了也说一声
  const NS = ['dn:end', 'dn:claim', 'dn:claimall', 'dn:slots']; const add = (e, who = cls) => { S.addEvent({ type: 'rdup', kid, sun: 0, ...(who === 'sword' ? {} : { c: who }), ...(NS.includes(e.key) ? { ns: 2 } : {}), ...(PAS2[who] && e.key.startsWith('dn:') ? { np: 1 } : {}), ...e }); mem = pets = null; kins = {}; };
  // 装备图鉴（12-29）：每个职业第一次用新版打开时记一条，从这一条起按图鉴的规矩算。只认第一条，两台设备都记了也没事
  const toBook = () => { if (!mine(cls).some((e) => e.key === 'dn:book')) add({ key: 'dn:book', label: '雾海传说：装备图鉴' }); };
  // 打到一半先存一份在这台机器上：点「回大厅」、直接关掉、手机没电，下次打开补记，捡到的不会丢。同一趟（seed）只算一次，补重了也没事
  const KEEP = `dn-run${isTest ? '-test' : ''}-${kid}`; const keep = (r) => { try { if (r) localStorage.setItem(KEEP, JSON.stringify(r)); else localStorage.removeItem(KEEP); } catch { /* 存不下就算了，打完照样会记 */ } }; const late = () => { let r = null; try { r = JSON.parse(localStorage.getItem(KEEP) || 'null'); } catch { /* 存坏了 */ } keep(null); const D = r && DUN.find((q) => q.id === r.dun); const who = CLS[r?.cls] ? r.cls : 'sword'; if (!D || !(r.rooms > 0) || mine(who).some((e) => e.key === 'dn:end' && e.seed === r.seed && e.dun === r.dun)) return; add({ key: 'dn:end', ...r, label: `雾海传说：${D.n}${r.win ? '，打赢了' : ''}` }, who); };
  late(); toBook(); const left = () => (free ? 99 : base(kid).left);
  // 每天的局数用完了：在镇上照样能养装备、练技能，只是不能出发
  const ask = async (o) => { const r = window.__dun?.root; if (r) r.style.zIndex = '90'; try { return await confirmBox(o); } finally { if (r) r.style.zIndex = ''; } }; // 弹框的层级比整屏游戏低，问的时候先把游戏放低
  const closed = () => { const no = whyNot('dun'); if (no) ask(no); return !!no; }; // 总开关、家长、今天的时间：正在打的那一局不管，下一局（觉醒试炼也算）出发前才拦
  const allow = async () => { if (closed()) return false; if (left() > 0) return true; const n = base(kid).tk.next; const go = n && await ask({ title: '再来一局', body: `${n.t}。几个大游戏一起算，一天最多 3 局`, ok: n.go === 'class' ? '去课堂' : '去做任务' }); if (go) { window.__dun?.close(); goLearn(n.go, after); } else if (!n) await ask({ title: '今天玩够啦', body: '几个大游戏一起算，一天 3 局。装备和技能还可以接着弄', ok: '好的', cancel: '' }); return false; };
  // 第一次进来（first.js）：打过的老存档不管；四步看完记 how_dun，走到哪一步只存在这台机器上。网址直接打开的（自测、录像）不弹，加 first=1 才弹
  const FK = `dn-first${isTest ? '-test' : ''}-${kid}`; const direct = more.first === false || (asked && !more.first) /* 指定了职业的也是自测、网址 */; delete more.first; const played = () => dnOf().some((e) => e.key !== 'dn:book' && e.key !== 'dn:cls');
  const first = { at() { if (direct || played()) return null; let v = null; try { v = JSON.parse(localStorage.getItem(FK) || 'null'); } catch { /* 存坏了就从头 */ } if (S.guideSeen('how_dun', kid)) return v?.s === 'go' ? { s: 'go' } : null; return v?.s === 'how' ? { s: 'how', n: Math.min(3, Math.max(0, v.n | 0)) } : { s: 'pick' }; }, set(v) { try { if (v) localStorage.setItem(FK, JSON.stringify(v)); else localStorage.removeItem(FK); } catch { /* 存不下：下次从头看 */ } }, done() { S.markGuide('how_dun', kid); } };
  const d = more.dun; delete more.dun; const at = d && DUN.some((q) => q.id === d) ? { dun: d } : {};
  window.__dun = await openView({ easy: low ? 0.5 : 0.8, test: free, meta, allow, closed, info: (it) => itemInfo(it, meta()),
    act(op) { const m = meta(); if (op.k === 'pet') { const ev = petEvent(m.pet, op.op, op.x); if (!ev) return { ok: false, why: '现在还不行' }; add(ev, 'sword'); /* 'sword' = 不写职业 */ return { ok: true, ev, m: meta() }; } const r = can(m, op); if (!r.ok) return r; const ev = eventOf(m, op); if (!ev) return { ok: false, why: '现在还不行' }; add(ev); return { ...r, ok: true, ev, m: meta() }; },
    first, cls: () => cls, lvOf: (c) => kin(c).lv, lookOf: (c) => kin(c).stat?.look, setCls(c) { if (!CLS[c] || c === cls) return; add({ key: 'dn:cls', c, label: `雾海传说：换成${CLS[c].n}` }); cls = useCls(c); mem = null; kins = {}; toBook(); },
    cheat(lv, aw) { if (free) add(cheat(lv, aw, 1)); }, keep: (r) => keep(r), tags: (l) => lootTags(meta(), l),
    // 局里看图鉴用：存档加上这一趟捡到的。只给看，不记
    withRun(r) { if (!r.loot?.length) return null; const m = meta(); const z = metaOf([...mine(cls), { type: 'rdup', id: 'peek', ts: Date.now(), day, key: 'dn:end', ...r }], { free, day }); return { ...m, book: z.book, by: { ...m.by, ...z.by }, on: z.on, have: z.have }; },
    roll: ({ dun, diff, n, src, seed, have }) => { void have; const m = meta(); return rollLoot({ dun, diff, n, src, seed, have: m.have, luck: luckOf(m) }); },
    go() { if (!free && !begun) { begun = 1; add({ key: 'dn:go', label: '雾海传说：打一趟' }); } },
    // 一趟打完：记下来，再把升了几级、拿到哪些件算给结算页
    end(r) { const m0 = meta(); begun = 0; keep(null); const tags = lootTags(m0, r.loot); const w = rewardOf({ dun: r.dun, diff: r.diff, win: r.win, grade: r.grade, rooms: r.rooms, lv: m0.lv, first: r.win && (m0.clear[r.dun] ?? -1) < r.diff }); const D = DUN.find((q) => q.id === r.dun); add({ key: 'dn:end', ...r, label: `雾海传说：${D.n}${r.win ? '，打赢了' : ''}` }); const m1 = meta(); const plain = m1.bag.filter((p) => !m0.by[p.uid]); const loot = tags.map((x) => { /* 每件去了哪儿：图鉴里的拿现在那件，普通的按顺序找背包里新来的那件，变成材料的只给看一眼 */ if (x.tag === 'bag') { const i = plain.findIndex((p) => p.id === x.p.id && p.r === x.p.r); return i < 0 ? { ...x.p, uid: '', tag: 'full' } : Object.assign(plain.splice(i, 1)[0], { tag: 'bag' }); } return { ...x.p, uid: x.tag === 'same' ? '' : m1.book[x.p.id], tag: x.tag, gain: x.gain }; }); const mats = ['gold', 'stone', 'ore', 'frag'].map((k) => [k, (w[k] || 0) + (r.mats?.[k] || 0)]).filter((x) => x[1]); const i = DUN.indexOf(D); const nx = DUN[i + 1];
      return { win: r.win, grade: { n: r.grade }, s: { time: r.t, best: r.best, hurt: r.hurt, breaks: r.breaks, perfect: r.perfect }, dun: r.dun, diff: r.diff, exp: w.exp, from: { lv: m0.lv, exp: m0.exp, need: m0.need }, loot, mats, gems: r.mats?.gems || [], cards: (r.cards || []).map((k) => cardOf(k, D)).filter(Boolean), next: r.win && nx && isOpen(nx.id, r.diff, m1.clear) ? nx.id : null }; },
    leave: () => { window.__dun = null; after?.(); }, ...at, ...more }); return window.__dun;
}
const cardOf = (c, D) => (!c ? null : c === 'boss' ? D.boss : CARDS[c] ? c : `${D.reg}_${c}`); const luckOf = (m) => (m.stat?.procs || []).reduce((a, [k, v]) => a + (k === 'loot' ? v : 0), 0);
