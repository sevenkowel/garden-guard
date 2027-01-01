// 雾海传说：三套新被动换上以后，老被动花的点退得对不对（TAI-79）。node scripts/test-dun-pas2.mjs，约 3 秒
//   同一份编的旧存档，开关关着放一遍、开着放一遍，两边比：别的一样不许变，点正好多出花在老被动上的那些
import * as D from '../public/js/dun/data.js'; import * as M from '../public/js/dun/meta.js'; import { useCls } from '../public/js/dun/cls.js'; import { PAS2, P2_OF, OLD_PAS } from '../public/js/dun/pas2.js'; import { waiting, backOf } from '../public/js/dun/skill-tip.js';
let bad = 0; let n = 0; const ok = (v, t) => { n++; if (!v) { bad++; if (bad < 20) console.log('✗', t); } }; const CS = ['sword', 'fist', 'gun']; const SHIP = JSON.stringify({ ...PAS2 }); const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0); let id = 0; const J = JSON.stringify;
const ev = (e) => ({ id: `e${++id}`, ts: 1000 + id, type: 'rdup', day: '2026-12-20', ...e }); const at = (cls, on, l) => { PAS2[cls] = on; useCls(cls); return M.metaOf(l, { day: '2026-12-20', free: true }); };
const run = (sd, ns = 2) => ev({ key: 'dn:end', dun: 'z3', diff: 0, win: true, seed: sd, rooms: 6, grade: 'A', loot: [], ...(ns ? { ns } : {}) });
const keep = (m) => { const { back, backOk, pas, more, el, ...sk } = m.sk; return J({ sk, lv: m.lv, exp: m.exp, gold: m.gold, mats: m.mats, by: m.by, on: m.on, slot: m.slot, clear: m.clear, qGot: m.qGot, ach: [...m.achSet], aw: m.aw, wu: pas.wu || 0 }); };
// 按「当时手里的样子」一步一步玩出来的旧存档：to 打到几级；how 怎么花点；ns 是哪一版记的
const play = (cls, to, how, ns, seed) => { let r = seed; const R = () => { r = (r * 16807) % 2147483647; return r / 2147483647; }; const l = []; const push = (op) => { const m = at(cls, false, l); const e = M.eventOf(m, op); if (e) l.push(ev(e)); return !!e; };
  let m = at(cls, false, l); let g = 0; while (m.lv < to && g < 400) { l.push(run(++g * 7 + seed, ns)); m = at(cls, false, l); if (how === 'none' || (how !== 'full' && g % 3)) continue;
    for (let k = 0; k < 6; k++) { const open = Object.keys(D.PASSIVE).filter((p) => D.PASSIVE[p].at <= m.lv); const own = D.ownSkills(m.lv).filter((s) => s !== 'ult'); const v = R();
      if (how === 'half' && m.sp <= D.spAt(m.lv) / 2) break; if (how === 'mix' && v < 0.06) push({ k: 'reset' }); else if (how === 'full' || v < 0.6) { const p = open[Math.floor(R() * open.length)]; if (p) push({ k: 'pas', p, lv: Math.min(5, (m.sk.pas[p] || 0) + 1 + Math.floor(R() * 2)) }); } else { const s = own[Math.floor(R() * own.length)]; push({ k: 'sk', s, lv: (m.sk.lv[s] || 1) + 1 }); if (how === 'mix' && v > 0.9) { /* 另一台设备上也按了一下，点其实不够：以前不算，换新以后也不许算 */ l.push(ev({ key: 'dn:sk', s: 's1', lv: 10 })); l.push(ev({ key: 'dn:pas', p: 'p1', lv: 5 })); } } m = at(cls, false, l); } if (how === 'mix' && D.PASSIVE.p8.at <= m.lv && R() < 0.3) push({ k: 'el', el: 'ice' }); }
  return l; };
let saves = 0; let most = 0;
for (const cls of CS) for (const [how, to, ns, seed] of [['none', 24, 2, 3], ['half', 34, 0, 5], ['half', 22, 1, 6], ['full', 44, 2, 7], ['full', 12, 0, 8], ['mix', 36, 2, 9], ['mix', 48, 0, 11], ['mix', 30, 1, 13], ['mix', 40, 2, 17]]) {
  const l = play(cls, to, how, ns, seed); const t = `${cls} ${how} ${to} 级 ns${ns}`; const a = at(cls, false, l); const spent = sum(a.sk.pas) - (a.sk.pas.wu || 0); saves++; most = Math.max(most, spent); ok(!backOf(a) && waiting(a) !== 'back', `${t}：开关关着就该和以前一样`);
  const b = at(cls, true, l); ok(b.sp === a.sp + spent, `${t}：该退 ${spent} 点，${a.sp} → ${b.sp}`); ok(backOf(b) === spent, `${t}：说退了 ${backOf(b)}，其实花了 ${spent}`); ok(keep(a) === keep(b), `${t}：别的东西变了`); ok(!Object.keys(b.sk.pas).some((k) => OLD_PAS[k]), `${t}：老被动还在`); if (how === 'none') ok(spent === 0 && waiting(b) !== 'back', `${t}：没花过点的不提醒`); else ok(spent > 0 && waiting(b) === 'back', `${t}：该提醒`);
  ok(J(at(cls, true, l).sk) === J(b.sk) && J(at(cls, true, [...l, ...l]).sk) === J(b.sk), `${t}：再放一遍、同一条来两次，要一样`); ok(!Object.keys(OLD_PAS).some((p) => M.eventOf(b, { k: 'pas', p, lv: 5 })), `${t}：老被动不许再点`);
  // 看过一次就不再弹；两台设备都点了「知道了」也没事；再打、再退点也不再弹
  const np = (e) => ev({ ...e, np: 1 }); const L = [...l]; if (spent) { const e = M.eventOf(b, { k: 'skback' }); L.push(np(e), np(e)); ok(waiting(at(cls, true, L)) !== 'back', `${t}：看过还弹`); ok(!M.eventOf(at(cls, true, L), { k: 'skback' }), `${t}：不能再记一次`); }
  // 用新的：点能花在新被动上，按职业、等级开；花完退点，拿回来的正好是全部
  let c = at(cls, true, L); const sp0 = c.sp; const open = Object.keys(P2_OF[cls]).filter((p) => P2_OF[cls][p] <= c.lv); let used = 0; for (const p of open) { const e = M.eventOf(c, { k: 'pas', p, lv: 2 }); if (e) { L.push(np(e)); used += 2; c = at(cls, true, L); } } ok(c.sp === sp0 - used && used > 0, `${t}：新被动扣点 ${sp0} - ${used} ≠ ${c.sp}`); for (const o of CS) if (o !== cls) ok(!M.eventOf(c, { k: 'pas', p: Object.keys(P2_OF[o])[0], lv: 1 }), `${t}：学到别人的被动了`);
  // 还没更新的那台又记了一条老被动：不认、不多退、不再提醒
  { const x = at(cls, true, [...L, ev({ key: 'dn:pas', p: 'p3', lv: 5 })]); ok(x.sp === c.sp && waiting(x) !== 'back', `${t}：旧设备又点了老被动，点数变了`); }
  { const e = M.eventOf(c, { k: 'reset' }); ok(e, `${t}：退点`); if (e) { const x = at(cls, true, [...L, np(e)]); ok(x.sp === D.spAt(x.lv) + x.spx && waiting(x) !== 'back', `${t}：退点以后要一个不少：${x.sp}`); } }
  // 以后升级：新被动能学了照旧说一声；换新以前升的级不补说
  ok(!b.sk.more.length, `${t}：换新以前的不一个个补说`); { const X = [...L]; const v0 = c.lv; let x = c; let g = 0; while (x.lv < Math.min(v0 + 5, 40) && g++ < 60) { X.push({ ...run(9000 + g), np: 1 }); x = at(cls, true, X); } const want = Object.keys(P2_OF[cls]).filter((p) => P2_OF[cls][p] > v0 && P2_OF[cls][p] <= x.lv); ok(want.every((p) => x.sk.more.includes(p)) && x.sk.more.every((p) => p === 'wu' || want.includes(p)), `${t}：该说 ${want}，说了 ${x.sk.more}`); }
  // 退回旧版程序（开关关着）：花在老被动上的点还在原处，新的那些不认，不报错
  { const x = at(cls, false, L); ok(x.lv === a.lv && sum(x.sk.pas) === sum(a.sk.pas) && x.sp === a.sp, `${t}：退回旧版以后点数不对`); }
}
// 说明的字、名单
for (const c of CS) { at(c, true, []); const l = Object.keys(P2_OF[c]); ok(l.length === 8 && l.every((k) => D.PASSIVE[k].at === P2_OF[c][k]) && Object.keys(OLD_PAS).every((k) => D.PASSIVE[k].at > 99), `${c} 的八个`); for (const k of l) for (let v = 1; v <= 5; v++) { const s = D.PASSIVE[k].say(D.pasV(k, v)); ok(s.length <= 28 && !/NaN|undefined|\.\d{2}|装弹|弹匣/.test(s.replace(/0\.0\d/, '')), `${k} ${s}`); } ok((D.PASSIVE.wu.at < 99) === (c === 'fist'), '武神步只有格斗家有'); at(c, false, []); ok(l.every((k) => D.PASSIVE[k].at > 99) && D.PASSIVE.p1.at === 2, `${c} 关着时看不到新的`); }
// 一个职业一个开关：没开的职业还是老的八个，打法也不开；开了的才有新打法
for (const a of CS) { for (const c of CS) PAS2[c] = c === a; for (const c of CS) { useCls(c); const m = M.metaOf([], { day: '2026-12-20' }); const l = D.PAS_KEYS.filter((k) => D.PASSIVE[k].at <= 60 && k !== 'wu'); ok(!!m.stat.way === (c === a) && J([...l].sort()) === J(Object.keys(c === a ? P2_OF[c] : OLD_PAS).sort()), `只开 ${a}：${c} 看到 ${l}，打法 ${m.stat.way}`); } }
ok(SHIP === J({ sword: false, fist: true, gun: true }), `游戏里现在开着哪几个：${SHIP}`); /* 剑客的规则写好、主人点头以前不许开：学了没用 */ console.log(bad ? `✗ ${bad} 处不对（查了 ${n} 条）` : `✓ 老被动退点：${saves} 份编的旧存档，最多的一份退 ${most} 点，都对（查了 ${n} 条）`); process.exit(bad ? 1 : 0);
