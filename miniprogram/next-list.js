// 自动生成（scripts/ship-sprites.py）：还没发布、和线上同名的新图，手机开发版去 /sprites/_next/ 拿；空的就是没有
const L = {
  'voice/dun': 'index.json',
  'voice/line': 'index.json',
};
export const NEXT = new Set(Object.keys(L).flatMap((d) => L[d].split(' ').map((n) => `${d}/${n}${n.includes('.') ? '' : '.webp'}`)));
