// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说的宠物（12-31，第一步只有小狐狸）：有哪几只、本事、加什么、存档怎么推。只算数，Node 里能测（scripts/test-dun-pet.mjs、test-dun-petgrow.mjs）
//   三个职业共用：记录是 dn:pet 事件，不写 c（那是职业），宠物写在 x，做什么写在 op。认不得的 op、认不得的宠物一律跳过不报错，也不删，换回旧版再换回来还在
//     own 领到（同一只只认第一条）、on 带上（一次一只）、off 收起来
//   第二步「点心和长大」（2027-01-02，TAI-124，方案 docs/design/2027-01-02-宠物点心和长大.md）：喂点心、陪它玩、带它打完一趟各给「爪印」，攒够了长两次
//     试玩面板直接切年龄（2027-01-03）：dn:try 的 w: 'pet'，v 是第几个样子；没领的先领上，爪印拨到那一档的起点，后面照样往上长。只有测试模式（free）认，孩子的正式记录里当没有
//     feed 喂一块：是 store.js 的 shopBuy 记的 spend（花阳光和喂掉是同一条），从 shopGot('dn:pet') 来，撤销了的不在里面；play 陪它玩；grow 长了一次，n 是第几个样子（只加不减）；带去副本的从 dn:end 推，不另外记
//     属性不跟着长，长大只是更早知道暗门，所以没喂、没宠物的都不吃亏
export const PETS = {
  fox: { n: '小狐狸', full: '雾尾小狐', at: 5, npc: 'granny', fx: { spd: 2 }, fxText: '跑步 +2%', skill: '闻暗门', say: '打完一间，哪个罐子后面藏着暗门，它一闻就知道', why: '它跑得快，你也跟着轻快一点', img: 'pet_fox', like: 'berry',
    lv: ['打完闻出在哪个罐子后面', '一进屋就知道这间有暗门', '一出发就知道在第几间'] },
};
// 第二步的总开关：3.3.0 起开着。要先收起来就改成 false，存档不丢（关着的时候想试：网址加 ?nosync&dun=1&pet2=1，只有测试模式认）。
//   art 里的图都要在 public/sprites/dun/，半大、长大的零件要登记进 pet-brain.js 的 LOOKS；test-dun-petgrow.mjs 会查，少一样就不让开
export const PET2 = { on: true, art: ['pet_snack', 'pet_paw', 'pet_grow', 'pet_chew', 'pet_fox2', 'pet_fox3'] };
export const SNACK = { cookie: '小饼干', apple: '脆苹果', berry: '蓝莓' }; export const STAGE = ['小时候', '半大', '长大了'];
export const GROW = [0, 30, 90]; export const SHARE = [12, 24]; // 一共几个爪印长一次；每一段里点心最多算几个，光花阳光长不大
// 第二步打开以前就领了的：也从小时候养起（主人定），爪印照规则算，一个不丢。它看着变小了，第一次见面苔婆婆说一句（只说一次，记成 op: 'hi'）
export const HI = '小狐狸要从小养起。多陪陪它，会长成九尾狐！';
export const DAY = { feed: 2, play: 1, run: 3 }; // 每只每天最多几次
const mine = (x) => Object.prototype.hasOwnProperty.call(PETS, x); const good = (e) => e.win || (e.rooms || 0) >= 3; // 一趟算数：打赢，或者至少打完 3 间
// two：第二步开着没有；day：今天；free：测试模式。关着时只看领到、带上、收起来，和第一步一模一样
export const petOf = (events, { two = false, day = null, free = false } = {}) => {
  const own = {}; let on = null; const grow = {}; const G = (x) => (grow[x] ??= { n: 0, seg: 0, at: 0, stage: 0, by: { feed: 0, play: 0, run: 0 }, days: {} });
  const isTry = (e) => two && free && e?.key === 'dn:try' && e.w === 'pet' && mine(e.x) && [0, 1, 2].includes(e.v);
  const l = (events || []).filter((e) => isTry(e) || (e?.key === 'dn:pet' && mine(e.x)) || (two && e?.key === 'dn:end')).sort((a, b) => (a.ts || 0) - (b.ts || 0) || (two ? (a.id < b.id ? -1 : 1) : 0));
  // at 是照爪印算长到哪儿了，stage 是已经长成的样子（孩子看过那一下）；差一步的时候 ready
  const add = (x, w, e) => { const g = G(x); const t = (g.days[e.day] ??= { feed: 0, play: 0, run: 0 }); t[w]++; if (w === 'feed') { /* 一天几块在买的时候拦；两台没网的设备多喂了的照算，阳光不白花 */ if (g.at > 1 || g.seg >= SHARE[g.at]) return; g.seg++; } else if (t[w] > DAY[w]) return; g.n++; g.by[w]++; while (g.at < 2 && g.n >= GROW[g.at + 1]) { g.at++; g.seg = 0; } };
  for (const e of l) {
    if (e.key === 'dn:try') { own[e.x] ??= { day: e.day || null }; on = e.x; Object.assign(G(e.x), { n: GROW[e.v], at: e.v, seg: 0, stage: e.v, hi: false }); } else if (e.key === 'dn:end') { if (on && good(e)) add(on, 'run', e); } else if (e.op === 'own') { if (!own[e.x]) { own[e.x] = { day: e.day || null }; on = e.x; G(e.x).hi = !e.g; } } else if (e.op === 'on') { if (own[e.x]) on = e.x; } else if (e.op === 'off') { if (on === e.x) on = null; } else if (!two) continue;
    else if (e.op === 'feed' && e.type === 'spend') add(e.x, 'feed', e); else if (e.op === 'play') add(e.x, 'play', e); else if (e.op === 'hi') G(e.x).hi = false; else if (e.op === 'grow') { const g = G(e.x); const n = Math.min(2, e.n | 0); g.stage = Math.max(g.stage, n); if (n > g.at) { g.at = n; g.seg = 0; } }
  }
  const o = { own, on, n: Object.keys(own).length, fx: on ? PETS[on].fx : {}, two, free, grow: {} }; if (!two) return o;
  for (const x of Object.keys(own)) { const g = G(x); const t = g.days[day] || { feed: 0, play: 0, run: 0 }; o.grow[x] = { n: g.n, stage: g.stage, hi: !!g.hi && !g.stage, by: g.by, today: t, ready: g.at > g.stage, left: g.stage < 2 ? Math.max(0, GROW[g.stage + 1] - g.n) : 0, full: t.feed >= DAY.feed, enough: g.at < 2 && g.seg >= SHARE[g.at] }; }
  return o;
};
// 现在露出来的样子：0 小时候、1 半大、2 长大了
export const stageOf = (p, x) => p?.grow?.[x]?.stage || 0;
// 现在能不能喂：能就是 ''，不能就是给孩子看的话。阳光够不够归 store.js 的 shopSee 管
export const noFeed = (p, x, k) => { const g = p.grow[x]; return !p.two || !g || !Object.prototype.hasOwnProperty.call(SNACK, k) ? '现在还不行' : g.full ? '它饱啦，明天再喂吧' : g.ready ? '它要长大啦，先看看它' : g.enough ? '点心够啦，多陪陪它、带它去副本' : ''; };
// 做一件事 → 要记的那条（不行就是 null）。喂点心不走这里，走 shopBuy
const DO = { own: '领到', on: '带上', off: '收起', play: '陪它玩：', hi: '听苔婆婆说：', grow: '长大了：' };
export const petEvent = (p, op, x, v) => { const P = mine(x) && PETS[x]; if (op === 'try') return P && p.free && p.two && [0, 1, 2].includes(v) && !(p.on === x && stageOf(p, x) === v) ? { key: 'dn:try', w: 'pet', x, v, label: `雾海传说：试玩，${P.n}${STAGE[v]}` } : null; if (!P || !Object.prototype.hasOwnProperty.call(DO, op)) return null; const g = p.grow?.[x]; if (op === 'own' ? p.own[x] : !p.own[x]) return null; if ((op === 'on' || op === 'off') && (op === 'on') === (p.on === x)) return null; if (op === 'play' && !(g && g.today.play < DAY.play)) return null; if (op === 'grow' && !g?.ready) return null; if (op === 'hi' && !g?.hi) return null; return { key: 'dn:pet', op, x, ...(op === 'grow' ? { n: g.stage + 1 } : {}), ...(op === 'own' && p.two ? { g: 1 } : {}), label: `雾海传说：${DO[op]}${P.n}` }; };
