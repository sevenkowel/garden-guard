// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 小节课教案里用的小图（2026-12-28）：返回一段网页代码，放在题目、线索、选项和动手板里都行。读题时会自动跳过
const SRC = (n) => `/sprites/${/^(pea|sunflower|star|nut)$/.test(n) ? `icons/seed_${n}` : /\//.test(n) ? n : /^(cat|dog|elephant|lion|tiger|wolf)$/.test(n) ? `hall1/w_${n}` : `cls/w_${n}`}.webp`;
export const im = (n, cls = '') => `<img class="cw-i ${cls}" src="${SRC(n)}" alt="" draggable="false">`;
// 一排一样的东西；gap 大一点就排得稀
export const row = (n, k = 'pea', cls = '') => `<span class="cw-pics ${cls}">${im(k).repeat(n)}</span>`;
// 十格盒子：放了 a 颗
export const ten = (a, k = 'pea') => `<span class="lq-ten">${Array.from({ length: 10 }, (_, i) => `<i>${i < a ? `<img src="${SRC(k)}" alt="" draggable="false">` : ''}</i>`).join('')}</span>`;
// 小棒：t 捆（一捆十根）和 o 根
export const sticks = (t, o) => `<span class="cw-sticks">${`<i class="b">${'<u></u>'.repeat(10)}</i>`.repeat(t)}${'<i><u></u></i>'.repeat(o)}</span>`;
// 格子条：n 格，前 on 格涂上颜色；txt(i) 是格子里的字
export const cells = (n, on = n, txt = () => '') => `<span class="cw-bar">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : ''}">${txt(i)}</i>`).join('')}</span>`;
// 珠子：r 红 y 黄 b 蓝 g 绿 k 黑 w 白 o 橙 p 粉
export const bead = (s) => `<span class="cw-beads">${[...s].map((c) => `<i class="cw-c ${c}"></i>`).join('')}</span>`;
// 平面图形：sq 正方形 re 长方形 tr 三角形 ci 圆 pa 平行四边形
export const shape = (k) => svg(76, 60, { sq: '<rect x="15" y="7" width="46" height="46"/>', re: '<rect x="6" y="14" width="64" height="34"/>', tr: '<path d="M38 6L68 54H8Z"/>', td: '<path d="M8 8H68L22 54Z"/>', ci: '<circle cx="38" cy="30" r="24"/>', pa: '<path d="M22 12H70L54 48H6Z"/>' }[k], 'fill="#ffd36b" stroke="#7a4a22" stroke-width="3" stroke-linejoin="round"');
function svg(w, h, body, g = '') { return `<svg class="cw-svg" xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g ${g}>${body}</g></svg>`; }
const P = (cx, cy, r, d) => [cx + r * Math.sin((d * Math.PI) / 180), cy - r * Math.cos((d * Math.PI) / 180)].map((x) => Math.round(x * 10) / 10);
// 钟面：几时几分（时针会跟着分针走一点）；s 有就加一根秒针
export const clock = (h, m, size = 132) => {
  const c = 66; const hand = (d, r, w, col) => { const [x, y] = P(c, c, r, d); return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`; };
  return `<svg class="cw-svg" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 132 132"><circle cx="66" cy="66" r="62" fill="#fffdf5" stroke="#7a4a22" stroke-width="6"/>${Array.from({ length: 60 }, (_, i) => { const [a, b] = P(c, c, 57, i * 6); const [x, y] = P(c, c, i % 5 ? 54 : 50, i * 6); return `<line x1="${a}" y1="${b}" x2="${x}" y2="${y}" stroke="#7a4a22" stroke-width="${i % 5 ? 1 : 2.5}"/>`; }).join('')}${Array.from({ length: 12 }, (_, i) => { const [x, y] = P(c, c, 41, (i + 1) * 30); return `<text x="${x}" y="${y + 5}" font-size="14" font-weight="800" text-anchor="middle" fill="#3d2817" font-family="PingFang SC,Microsoft YaHei,sans-serif">${i + 1}</text>`; }).join('')}${hand((h % 12) * 30 + m / 2, 25, 6.5, '#b3401c')}${hand(m * 6, 42, 4, '#1d5f8d')}<circle cx="66" cy="66" r="5" fill="#7a4a22"/></svg>`;
};
// 一个角：多少度、边画多长（长短只是为了骗眼睛）、整个转一点
export const angle = (deg, len = 60, turn = 0) => {
  const at = (d) => [Math.cos((d * Math.PI) / 180) * len, -Math.sin((d * Math.PI) / 180) * len]; const a = at(turn); const b = at(turn + deg); const xs = [0, a[0], b[0]]; const ys = [0, a[1], b[1]]; const x0 = Math.min(...xs) - 8; const y0 = Math.min(...ys) - 8; const w = Math.round(Math.max(...xs) - x0 + 8); const h = Math.round(Math.max(...ys) - y0 + 8); const f = ([x, y]) => `${(x - x0).toFixed(1)} ${(y - y0).toFixed(1)}`;
  return svg(w, h, `<path d="M${f(a)}L${f([0, 0])}L${f(b)}"/>`, 'fill="none" stroke="#1d5f8d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"');
};
// 折线：vals 是每个点的数，labs 是底下的字
export const line = (vals, labs) => {
  const top = Math.max(...vals); const X = (i) => 34 + (i * 250) / (vals.length - 1); const Y = (v) => Math.round(112 - (v / top) * 88);
  return svg(310, 146, `<path d="M20 116H300" stroke="#7a4a22" stroke-width="2"/><path d="M${vals.map((v, i) => `${X(i)} ${Y(v)}`).join('L')}" fill="none" stroke="#1d5f8d" stroke-width="4" stroke-linejoin="round"/>${vals.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="5" fill="#f6b62c" stroke="#7a4a22" stroke-width="2"/><text x="${X(i)}" y="${Y(v) - 10}" font-size="13" font-weight="800" text-anchor="middle" fill="#3d2817" font-family="PingFang SC,sans-serif">${v}</text><text x="${X(i)}" y="135" font-size="13" font-weight="700" text-anchor="middle" fill="#74553a" font-family="PingFang SC,sans-serif">${labs[i]}</text>`).join('')}`);
};
// 小表格：第一行是表头
export const table = (rows) => `<span class="cw-tab">${rows.map((r, i) => `<span class="${i ? '' : 'h'}">${r.map((x) => `<i>${x}</i>`).join('')}</span>`).join('')}</span>`;
