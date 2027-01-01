// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：套装展示的规矩（12-31）。只算数：每套什么颜色、几件、露哪一套。画面在 aura.js，存档里孩子选的那套是 meta.js 的 m.halo
//   背包格子：穿到 2 件就绕着转光；人物脚下：3 件；背后：5 件穿齐。同时有两套够露出来的，让孩子自己选（主人 12-31 定），没选过先露更厉害的
export const SUITS = {
  f_a: { n: '林语', of: 5, c: '#62dd6b' }, f_b: { n: '萤火', of: 3, c: '#f4ee3e' }, f_c: { n: '古树', of: 3, c: '#b97a42' },
  s_a: { n: '凌云', of: 5, c: '#d8ecff' }, s_b: { n: '流星', of: 3, c: '#b3a8ff' }, s_c: { n: '日晷', of: 3, c: '#ff9a0f' },
  w_a: { n: '深潮', of: 5, c: '#1486ff' }, w_b: { n: '珍珠', of: 3, c: '#ffa3cb' }, w_c: { n: '海螺', of: 3, c: '#ff8f7a' },
  i_a: { n: '双极', of: 5, c: '#ff5a3c', c2: '#58c8ff' }, i_b: { n: '霜花', of: 3, c: '#52e6dc' }, i_c: { n: '熔心', of: 3, c: '#ff5512' },
  z_a: { n: '弑王', of: 5, c: '#b033ff' }, z_b: { n: '血誓', of: 3, c: '#d8123f' }, z_c: { n: '残响', of: 3, c: '#ff55c8' },
};
// 够露出来的几套，厉害的在前：5 件穿齐 > 3 件穿齐 > 5 件的穿到 3 件；一样的看哪个地方更远。cnt 是 { 哪一套: 穿了几件 }（meta.js 的 stat.sets）
const FAR = 'fswiz'; export const canShow = (cnt) => Object.entries(cnt || {}).filter(([s, n]) => SUITS[s] && n >= 3).map(([s, n]) => { const five = SUITS[s].of === 5; return { s, full: five && n >= 5, v: (five ? (n >= 5 ? 3 : 1) : 2) * 10 + FAR.indexOf(s[0]) }; }).sort((a, b) => b.v - a.v);
// 露哪一套：孩子选过、现在还穿着的就是它；没选过，或者那套脱掉了，就露最厉害的。一套都不够是 null
export const shown = (cnt, halo) => { const l = canShow(cnt); const q = l.find((x) => x.s === halo) || l[0]; return q ? { s: q.s, full: q.full } : null; };
// 每套长什么样：ring 光环多宽、spin 转多快（tick：像日晷那样一格一格走）、under 垫在底下的深色（石板路很亮，没有它光就看不见）、bit 小东西怎么动、n 几个、z 多大、ph 背后是什么、beat 往外推的那圈光怎么推、pa 虚影再淡几成、lo 走路时比别的实几倍（和天、海一个颜色的要实一点才看得到）、br 光环一明一暗 [多快, 差多少]、edge 自己发红的几套：打怪时圈画淡、换成这个颜色的亮边，免得孩子当成危险圈
export const LOOK = {
  f_a: { ring: 146, spin: 0.42, under: '8,44,26', bit: 'leaf', n: 3, z: 14, ph: 'leaf', pic: 'sa_wg_f_a' },
  f_b: { ring: 142, spin: 0.16, under: '52,34,6', bit: 'fly', n: 4, br: [1.1, 0.16], z: 26, glow: 0.55 },
  f_c: { ring: 146, spin: 0.2, under: '40,20,6', bit: 'fall', n: 3, br: [0.8, 0.13], z: 18 },
  s_a: { ring: 148, spin: 0.36, under: '26,48,92', bit: 'puff', n: 2, z: 27, ph: 'cloud', lo: 1.15, pic: 'sa_cw_s_a' },
  s_b: { ring: 146, spin: 0.85, under: '32,16,74', bit: 'star', n: 3, br: [3.4, 0.1], z: 19 },
  s_c: { ring: 146, tick: 12, under: '66,30,4', bit: 'mote', n: 3, br: [6.283, 0.07], z: 16 },
  w_a: { ring: 150, spin: 0.55, under: '6,22,66', bit: 'bubble', n: 3, z: 13, ph: 'swim', lo: 1.2, up: 1, pic: 'sa_wh_w_a' },
  w_b: { ring: 146, spin: 0.3, under: '74,20,48', bit: 'hop', n: 3, br: [1.5, 0.13], z: 13 },
  w_c: { ring: 146, edge: '255,240,214', spin: 0.38, under: '74,24,18', bit: 'sway', n: 3, br: [1.9, 0.11], z: 17, beat: 'wave' },
  i_a: { ring: 150, spin: 0.7, under: '30,16,44', bit: 'pole', n: 4, z: 17, ph: 'pack', pic: 'sa_wf_i_a' },
  i_b: { ring: 146, spin: 0.24, under: '4,46,54', bit: 'snow', n: 4, br: [1.2, 0.15], z: 15 },
  i_c: { ring: 146, edge: '255,226,128', spin: 0.26, under: '46,8,2', bit: 'spark', n: 4, z: 14, beat: 'heart' },
  z_a: { ring: 150, spin: 0.32, under: '30,6,62', bit: 'shard', n: 2, z: 15, ph: 'king', lo: 1.1, pic: 'sa_kg_z_a', pics: ['sa_kg_z_a', 'sa_kg2_z_a'], rim: 'sa_ring2_z_a' },
  z_b: { ring: 146, edge: '255,226,168', spin: 0.28, under: '52,2,16', bit: 'petal', n: 3, z: 17, beat: 'heart' },
  z_c: { ring: 146, edge: '226,206,255', spin: 0.34, under: '66,8,50', bit: 'bell', n: 3, z: 20, beat: 'echo' },
};
// 一套要下哪几张；简单的不要小东西
export const auraImgs = (s, simple = false, full = true) => { const L = LOOK[s]; return L ? [L.rim || `sa_ring_${s}`, ...(simple ? [] : [`sa_bit_${s}`]), ...(L.ph && full ? L.pics || [L.pic] : [])] : []; };
