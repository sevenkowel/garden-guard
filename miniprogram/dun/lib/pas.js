// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 被动，一个职业八个（27-1-2 主人定的表，TAI-113）：每一个都要一眼看得见、一句话说得清。怎么起作用在 pas-rule.js，画面在 pas-view.js
//   v 学几级是多少（百分之几），n 几道 / 几只 / 第几枪；d 一句话说它干什么；say(几级, 手里的武器) 写出真的数字。**写出来多少就是多少，别再藏别的加成**
//   字里不许出现要先懂别的才看得懂的词（满势、剑势、一口气、大子弹）；自带的本领（弹开、接满招震开、跳开打大子弹）不用学，在 way.js
//   数字是量难度量出来的：改了跑 scripts/sim-pas.mjs（一个一个开关比）和 scripts/selftest-push.sh（三个难度和以前比）
export const PAS_MAX = 5; const P = (c, n, at, d, v, say, o = {}) => ({ c, n, at0: at, at, d, v, say, ...o });
// 出来一会儿的三样（影子、武神、大炮）：武器打得慢的，要打中的次数少一点，隔多久来一次才差不多
export const NEED = { shade: { kat: 10, grt: 5, mac: 7, lit: 10 }, arsenal: { rev: 50, rfl: 20, can: 14, xbo: 40 } };
export const PASSIVE = {
  whet: P('sword', '磨剑', 2, '每一剑都更疼', [2, 4, 6, 8, 10], (l) => `每一剑多疼 ${v('whet', l)}%`),
  crit: P('sword', '会心一剑', 6, '每一剑都有机会打出双倍伤害', [5, 8, 11, 14, 17], (l) => `每一剑有 ${v('crit', l)}% 的机会打出双倍伤害`),
  wave: P('sword', '剑气', 11, '挥剑会飞出剑气，砍到远处的怪', [60, 80, 100, 100, 100], (l) => `每 3 剑飞出 ${num('wave', l)} 道，每道${pu('wave', l)}`, { n2: [1, 1, 1, 2, 3] }),
  leech: P('sword', '吸血剑', 16, '打倒怪回血，砍大王也能回血', [1, 1.5, 2, 2.5, 3], (l) => `打倒一只怪回 ${v('leech', l)}% 血，砍中大王 12 下也回这么多`),
  rage: P('sword', '越战越勇', 22, '血越少，打得越疼', [10, 15, 20, 25, 30], (l) => `血越少打得越疼，最多疼 ${v('rage', l)}%`),
  scar: P('sword', '剑痕', 26, '砍中 5 下，怪身上的剑痕一起炸开', [70, 90, 110, 130, 150], (l) => `砍中 5 下炸开一次，${pu('scar', l)}`),
  shade: P('sword', '剑影', 35, '跳出一个影子，陪你一起砍', [14, 18, 22, 26, 30], (l, k) => `砍中 ${need('shade', k)} 下，影子出来 3 秒，有你 ${v('shade', l)}% 疼`),
  swords: P('sword', '万剑归宗', 45, '每砍中 3 下，身后多一把剑；攒满 6 把，一起飞出去', [30, 35, 40, 45, 50], (l) => `6 把一起飞，每把${pu('swords', l)}`),
  iron: P('fist', '铁布衫', 2, '挨打少掉血', [4, 8, 12, 16, 20], (l) => `挨打少掉 ${v('iron', l)}% 的血`),
  crack: P('fist', '碎甲拳', 6, '打中一下，怪就脆一点，越打越疼', [2, 2.5, 3, 3.5, 4], (l) => `打中一下多疼 ${v('crack', l)}%，最多叠 5 次`),
  combo: P('fist', '连打', 11, '连着打中不停手，越打越快、越疼', [6, 9, 12, 15, 18], (l) => `连着打中，最多快 ${v('combo', l) * 2 / 3}%，多疼 ${v('combo', l)}%`),
  godstep: P('fist', '武神步', 16, '跑得更快，跑着打的第一下特别疼', [10, 20, 30, 40, 50], (l) => `跑得快 ${num('godstep', l)}%，跑着打的第一下多疼 ${v('godstep', l)}%`, { n2: [4, 5.5, 7, 8.5, 10] }),
  stand: P('fist', '打不倒', 22, '血被打光时不会倒下，马上站稳回血', [10, 15, 20, 25, 30], (l) => `血打光时不倒下，回 ${v('stand', l)}% 血，每关 1 次`),
  blast: P('fist', '爆裂拳', 26, '每 4 拳炸开一次，旁边的怪也疼', [30, 38, 46, 55, 55], (l) => `每 4 拳炸开${l > 4 ? '两下' : '一下'}，每下${pu('blast', l)}`),
  chain: P('fist', '连环撞', 35, '打飞的怪，会把别的怪也撞倒', [60, 80, 100, 120, 150], (l) => `打飞一只，最多撞倒 ${num('chain', l)} 只，撞一下${pu('chain', l)}`, { n2: [1, 2, 3, 4, 4] }),
  wargod: P('fist', '武神附体', 45, '金色武神出来，跟你一起打', [20, 30, 40, 50, 60], (l) => `打完 3 套连招，武神出来 6 秒，有你 ${v('wargod', l)}% 疼`),
  quick: P('gun', '快枪手', 2, '开枪更快', [4, 8, 12, 16, 20], (l) => `开枪快 ${v('quick', l)}%`),
  pierce: P('gun', '穿甲弹', 6, '一颗子弹能打穿好几只怪', [40, 60, 60, 80, 80], (l) => `多打穿 ${num('pierce', l)} 只，后面的有 ${v('pierce', l)}% 疼；打大王多疼 ${l + 1}%`, { n2: [1, 1, 2, 2, 3] }),
  hop: P('gun', '跳跳弹', 11, '子弹打中怪，会弹到旁边的怪身上', [100, 140, 110, 150, 150], (l) => `每 4 枪弹一次，弹 ${num('hop', l)} 下，每下${pu('hop', l)}`, { n2: [1, 1, 2, 2, 3] }),
  shield: P('gun', '能量护盾', 16, '一会儿没挨打，长出一个护盾替你挡', [1, 1.5, 2, 2.5, 3], (l) => `5 秒没挨打，长出护盾，能挡 ${v('shield', l)}% 的血`),
  bull: P('gun', '正中红心', 22, '隔几枪，一定有一枪双倍伤害', [10, 9, 8, 7, 6], (l) => `每第 ${v('bull', l)} 枪，一定是双倍伤害`),
  missile: P('gun', '追踪导弹', 26, '打中 10 枪，飞出小导弹追着怪炸', [50, 40, 50, 45, 50], (l) => `打中 10 枪，飞出 ${num('missile', l)} 枚，每枚${pu('missile', l)}`, { n2: [1, 2, 2, 3, 3] }),
  elem: P('gun', '属性子弹', 35, '给子弹选一种：火、冰、光、暗', [2, 4, 6, 8, 10], (l) => `子弹带上你选的属性，多疼 ${v('elem', l)}%`, { el: 1 }),
  arsenal: P('gun', '火力全开', 45, '背后的大炮全部展开，一起打', [30, 40, 50, 60, 70], (l, k) => `打中 ${need('arsenal', k)} 枪，大炮展开 6 秒，有你开枪 ${v('arsenal', l)}% 疼`),
};
Object.entries(PASSIVE).forEach(([k, p]) => Object.assign(p, { sheet: 'pas', cic: k }) /* 图标在 skic.js */);
const v = (k, l) => PASSIVE[k].v[l - 1]; const pu = (k, l) => (v(k, l) > 100 ? `有普攻 ${v(k, l) / 100} 倍疼` : v(k, l) === 100 ? '和普攻一样疼' : `有普攻 ${v(k, l)}% 疼`); const num = (k, l) => PASSIVE[k].n2[l - 1]; const need = (k, w) => NEED[k][w] ?? Object.values(NEED[k])[0];
export const PAS_KEYS = Object.keys(PASSIVE); export const pasV = (k, l) => (l > 0 ? v(k, Math.min(PAS_MAX, l)) : 0); export const pasN = (k, l) => (l > 0 ? num(k, Math.min(PAS_MAX, l)) : 0);
export const pasOfCls = (c) => PAS_KEYS.filter((k) => PASSIVE[k].c === c);
export const EL_SAY = { fire: '火：怪会烧起来', ice: '冰：怪会冻住', light: '光：会落下闪电', dark: '暗：打中会回血' };
// 换掉了的被动，几级能学（老记录重放时要查，和当时一样严）。花在它们身上的点全部退回：不写记录，重放到那几条时不收点，只记下花过几点（meta.js 的 sk.back），所以两台设备不会退两次、退回旧版程序也照样能用
//   第一代 p1～p8、武神步 wu；第二代 sa / fa / ga（只在 3.2.0 发布以前的试玩版里有过）。记录上的 np：没写 = 第一代，1 = 第二代，2 = 现在这一代
const A2 = { sa: [2, 6, 9, 13, 22, 16, 26, 30], fa: [2, 6, 9, 13, 30, 22, 26, 16], ga: [2, 6, 9, 13, 26, 22, 16, 30] };
export const NP = 2; export const OLD_PAS = { p1: 2, p2: 6, p3: 9, p4: 13, p5: 16, p6: 22, p7: 26, p8: 30, wu: 30, ...Object.fromEntries(Object.entries(A2).flatMap(([k, l]) => l.map((at, i) => [k + (i + 1), at]))) };
export const goneAt = (k) => (/^p\d$/.test(k) ? 1 : 2); // 从第几代起，花在它身上的点就还回来了
// 打完一关算账：挑帮得最多的几个写出来。回血的、挡掉血的和多打的没法直接比大小，所以留一格给前一种（多打的不到三个就多留），其余给多打的，从多到少
const AID = { leech: 'hp', stand: 'hp', iron: 'cut', shield: 'cut' }; const AID_SAY = { dmg: ['多打', (n) => `帮你多打了 ${n} 伤害`], hp: ['回血', (n) => `帮你回了 ${n} 血`], cut: ['挡掉', (n) => `帮你挡掉了 ${n} 血`] };
const big = (n) => (n >= 99500 ? `${Math.round(n / 10000)} 万` : n >= 9950 ? `${Math.round(n / 1000) / 10} 万` : `${Math.round(n)}`);
export const aidList = (help, n = 4) => { const l = Object.entries(help || {}).filter(([k]) => PASSIVE[k]).map(([k, q]) => [k, AID[k] || 'dmg', q[AID[k] || 'dmg']]).filter((q) => q[2] >= 1).sort((a, b) => b[2] - a[2]); const D = l.filter((q) => q[1] === 'dmg'); const B = l.filter((q) => q[1] !== 'dmg'); const b = B.slice(0, Math.max(B.length ? 1 : 0, n - D.length)); return [...D.slice(0, n - b.length), ...b].map(([k, t, v]) => ({ k, t, v: Math.round(v) })); };
export const aidSay = (q) => [`${AID_SAY[q.t][0]} ${big(q.v)}`, `${PASSIVE[q.k].n}${AID_SAY[q.t][1](big(q.v))}`];
