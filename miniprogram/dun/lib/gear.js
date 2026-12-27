// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 新地下城的装备（12-27，先只做样子和简单的数字）：打完能看、能换上，换上以后攻击、血真的变。关掉页面就没了，不写进孩子的数据
//   pic 是 loot.webp 第几格；q 品质 0 蓝白 1 紫 2 粉 3 橙金；atk 攻击 hp 血 crit 暴击(%) spd 跑得快(%) cd 技能转得快(%)
export const QN = ['精良', '稀有', '神器', '传说']; export const QC = ['#8fd3ff', '#c08bff', '#ff8ac4', '#ffb52e'];
export const SLOT = { sword: '武器', head: '帽子', body: '衣服', hand: '手套', foot: '鞋子', neck: '项链', ring: '戒指', belt: '腰带', badge: '徽章' };
export const GEAR = [
  { id: 'sw0', slot: 'sword', q: 0, pic: 0, name: '新叶长剑', atk: 6 }, { id: 'sw1', slot: 'sword', q: 1, pic: 1, name: '晨露之刃', atk: 10, crit: 3 }, { id: 'sw2', slot: 'sword', q: 2, pic: 2, name: '夜藤大剑', atk: 14, crit: 5 }, { id: 'sw3', slot: 'sword', q: 3, pic: 3, name: '树心圣剑', atk: 20, crit: 8, cd: 10 },
  { id: 'hd', slot: 'head', q: 1, pic: 4, name: '林卫头盔', hp: 18 }, { id: 'bd', slot: 'body', q: 1, pic: 5, name: '藤编胸甲', hp: 26 }, { id: 'gl', slot: 'hand', q: 0, pic: 6, name: '猎手手套', crit: 4 }, { id: 'ft', slot: 'foot', q: 0, pic: 7, name: '迷雾短靴', spd: 6 },
  { id: 'nk', slot: 'neck', q: 2, pic: 8, name: '露珠项链', atk: 7, hp: 12 }, { id: 'rg', slot: 'ring', q: 2, pic: 9, name: '年轮戒指', atk: 8, crit: 4 }, { id: 'bt', slot: 'belt', q: 1, pic: 10, name: '树皮腰带', hp: 16, cd: 6 }, { id: 'bg', slot: 'badge', q: 3, pic: 11, name: '守卫者徽章', atk: 10, hp: 20, cd: 8 },
];
export const byId = (id) => GEAR.find((g) => g.id === id);
const BAG = { have: [], on: {} }; export const bag = () => BAG; // 这次打开页面以来拿到的、穿着的
export const addGear = (ids) => { for (const id of ids) if (!BAG.have.includes(id)) BAG.have.push(id); }; export const wear = (id) => { const g = byId(id); if (!g) return; if (BAG.on[g.slot] === id) delete BAG.on[g.slot]; else BAG.on[g.slot] = id; };
export const stats = (on = BAG.on) => { const o = { atk: 30, hp: 120, crit: 8, spd: 0, cd: 0 }; for (const id of Object.values(on)) { const g = byId(id); if (g) for (const k of Object.keys(o)) o[k] += g[k] || 0; } return o; };
export const lines = (g) => [['atk', '攻击', ''], ['hp', '血量', ''], ['crit', '暴击', '%'], ['spd', '跑速', '%'], ['cd', '技能加快', '%']].filter(([k]) => g[k]).map(([k, n, u]) => `${n} +${g[k]}${u}`);
