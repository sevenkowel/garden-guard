// 地图纵深和人物大小的小样（TAI-116，2027-01-02）：只改试玩屋那一份拷贝里的雾海代码，正式游戏一个字不动。node feel/depth-patch.mjs <拷贝里的 public/js/dun>
//   规则里上下的位置本来是 0（最里，贴墙）～98（最外）。加宽 = 最外那条边的数变大（YM），墙、门、罐子还在 0 那头；画面上最外那条边不动，地面往上长
//   大家一起缩小 = 人、怪、大王、特效那一层整个缩小一点，背景单独按原来的大小画。所以人和怪、武器、血条、称号、虚影的比例一点没变
//   __D.s 人物大小、__D.D 上下加宽几倍、__D.yx 多出来多少、__D.hy 上下够得着的范围跟着放几倍。s、D 都是 1 时和正式游戏一模一样（depth-check.mjs 逐像素比）
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2]; if (!dir || !/试玩屋/.test(path.resolve(dir))) { console.error('只许改试玩屋里的拷贝'); process.exit(1); }
let total = 0; const edit = (f, list) => { const p = path.join(dir, `${f}.js`); let s = fs.readFileSync(p, 'utf8'); for (const [a, b, n = 1] of list) { let k = 0; if (typeof a === 'string') { k = s.split(a).length - 1; s = s.split(a).join(b); } else s = s.replace(a, (...m) => { k++; return typeof b === 'function' ? b(...m) : b.replace(/\$(\d)/g, (_, i) => m[+i]); }); if (k !== n) { console.error(`✗ ${f}.js 里「${a}」该有 ${n} 处，找到 ${k} 处`); process.exit(1); } total += k; } fs.writeFileSync(p, s); };
// ---------- 走得到哪里：夹住上下位置的，最外那头跟着往外 ----------
const far = (n) => [/, ([1-3]?\d), (8\d|9\d|100|11\d)\)/g, ', $1, $2 + __D.yx)', n];
// 打得到的上下范围：只放宽主角打怪的，怪打主角的、挡路的（24 那种）不动。写法是把「上下差多少」除以 hy，后面的数不用动
const hit = (v, to, n) => { const a = `abs(${v}.y - ${to}) <`; return [a, `abs(${v}.y - ${to}) / __D.hy <`, n]; };
// 挡路的那几处（abs(f.y - h.y) < 24）先换个写法躲开，不放宽
edit('core', [far(7), ['abs(f.y - h.y) < 24)', 'abs(h.y - f.y) < 24)'], hit('f', 'y', 1), hit('f', 'h.y', 4), hit('f', 's.y', 5), ['(f.y - s.y) * 2.2)', '(f.y - s.y) * 2.2 / __D.hy)'],
  ['y: 22 + R() * 66,', 'y: 22 + R() * (66 + __D.yx),'], ['y: 55, z: 0', 'y: 55 + __D.yx / 2, z: 0', 2], ['x: b - 190, y: 50,', 'x: b - 190, y: 50 + __D.yx / 2,'],
  ['y: i ? 15 + R() * 75 : h.y', 'y: i ? 15 + R() * (75 + __D.yx) : h.y'], ['ty = 50 + cos(f.slotA) * 40;', 'ty = 50 + __D.yx / 2 + cos(f.slotA) * (40 + __D.yx / 2);'], ['ty = h.y + sin(f.slotA) * 46;', 'ty = h.y + sin(f.slotA) * 46 * __D.hy;'],
  ['abs(f.y - a.y) < box[1]', 'abs(f.y - a.y) / (a.me ? __D.hy : 1) < box[1]'], ['s.y > 130', 's.y > 130 + __D.yx'], ['h.y < 52 ?', 'h.y < 52 + __D.yx / 2 ?']]);
edit('boss', [far(4), ['h.y > 50 ?', 'h.y > 50 + __D.yx / 2 ?'], [/1([24]) \+ R\(\) \* (78|80|74)/g, '1$1 + R() * ($2 + __D.yx)', 3], ['y: 14 + i * 25', 'y: 14 + i * 25 * __D.hy']]);
edit('boss-bell', [far(3), ['h.y > 50 ?', 'h.y > 50 + __D.yx / 2 ?'], ['12 + R() * 80', '12 + R() * (80 + __D.yx)']]);
edit('boss-mist', [['min(f.y, D.back || 34), 86)', 'min(f.y, D.back || 34), 86 + __D.yx)']]);
edit('pet-brain', [far(3)]);
edit('cls', [far(3), ['abs(f.y - h.y) < 24)', 'abs(h.y - f.y) < 24)'], hit('f', 'h.y', 6), hit('f', 'y', 1), hit('q', 'h.y', 1), hit('f', 's.y', 1), ['abs(f.y - s.y) > s.ry', 'abs(f.y - s.y) / __D.hy > s.ry']]);
edit('fist3', [far(3), hit('boss', 'h.y', 1), hit('f', 'h.y', 1), hit('q', 'h.y', 1), ['(e.y - y) * 2.4)', '(e.y - y) * 2.4 / __D.hy)']]);
edit('flash', [far(2), hit('p', 'f.y', 1)]); edit('gun2', [far(1), ['-126, 34)', '-126, 34 + __D.yx * 1.04)', 2]]); edit('gun3', [far(2), hit('f', 'h.y', 1), hit('f', 'b.y', 1), hit('f', 'y', 1)]);
edit('roll', [far(1), hit('f', 'h.y', 1)]); edit('tiger', [hit('f', 'h.y', 1), hit('e', 'h.y', 1)]); edit('way', [hit('q', 'h.y', 1)]);
edit('wk', [['min(98, max(4,', 'min(98 + __D.yx, max(4,'], ['abs(f.y - h.y) < 24)', 'abs(h.y - f.y) < 24)'], hit('f', 'h.y', 2), hit('f', 'y', 2), hit('f', 't0.y', 1)]); edit('pas-rule', [hit('f', 's.y', 1), hit('f', 'y', 1), hit('p', 'f.y', 1)]);
// ---------- 画面 ----------
edit('boss-view', [['(320 - foot + h)', '(320 - foot + h * __D.s)', 2], ['(390 - foot + h)', '(390 - foot + h * __D.s)', 2]]);
for (const f of ['s0-view', 's4-view']) edit(f, [['const y0 = V.sy(q.y); const Z = V.zoom();', 'const y0 = __D.ft(q.y); const Zb = V.zoom(); const Z = Zb * __D.s;'], ['(y0 * Z + 390 * (Z < 1 ? 1 : 0.82) * (1 - Z))', '(y0 * Zb + 390 * (Zb < 1 ? 1 : 0.82) * (1 - Zb))']]);
edit('view', [
  // 镜头：zoom 说的还是「背景放多大」，人那一层再乘 s；上下挪多少，让两层最外那条边对齐
  ['const o9 = zx * VW * (1 - zoom);', 'const zm = zoom * __D.s; const o9 = zx * VW * (1 - zm);'], ['(s - o9) / zoom;', '(s - o9) / zm;'],
  ['sy(B.y), VW - st.TR', '__D.ft(B.y), VW - st.TR'], ['BV.intro(B, sy(B.y)', 'BV.intro(B, __D.ft(B.y)', 2],
  ['const Z = zoom + punch * (0.5 + 0.5 * shakeK());', 'const Zb = zoom + punch * (0.5 + 0.5 * shakeK()); const Z = Zb * __D.s;'],
  ['const oy = VH * (Z < 1 ? 1 : 0.82) * (1 - Z) + sh.y + ry + (cls === \'sword\' ? max(S0V.pan, S4V.pan) : 0);', 'const oyb = VH * (Zb < 1 ? 1 : 0.82) * (1 - Zb) + sh.y + ry + (cls === \'sword\' ? max(S0V.pan, S4V.pan) : 0); const oy = __D.same ? oyb : oyb + Zb * __D.bot - Z * (GY + __D.YM * 1.04); bgv = [Zb, oyb];'],
  ['let vw9 = [1, 0, 0];', 'let vw9 = [1, 0, 0]; let bgv = [1, 0];'],
  // 背景那一层：在人那一层的坐标里换回背景自己的大小来画，画完还原
  ['const back = () => { if (g.trial)', `const bgOn = (fn) => { if (__D.same || g.trial) { fn(); return; } const v0 = vw9; const [Z, ox, oy] = v0; const [Zb, oyb] = bgv; const one = bgOf(g.D.bg).length === 1; const c0 = cam; const oxb = one ? ox + (Z - Zb) * ((g.D.w + PADR - PADX) / 2 - cam) : ox; c.save(); c.translate((oxb - ox) / Z, (oyb - oy) / Z); c.scale(Zb / Z, Zb / Z); if (!one) cam *= __D.s; vw9 = [Zb, oxb, oyb]; fn(); cam = c0; vw9 = v0; c.restore(); };
    /* 路面：上边那条草、栏杆整条往上挪，不拉长；草底下的地一条一条往下铺，慢慢拉长一点补满 */ const road = (n) => { const up = __D.up; if (up <= 0) return tile(n, cam, 226, 170); const i = img(n); if (!ok(i)) return; const e = __D.edge[g.D.bg] || 42; const H = 170 - e; const at = (t) => 226 - up + e + t * H + up * (0.6 * t + 0.4 * t * t); const w = (i.width * 170) / i.height; const f = i.height / 170; let k = floor((cam - 70) / w); const N = 15; for (let x = k * w - cam; x < VW + 70; x += w, k++) { c.save(); if (k % 2) { c.translate(x + w, 0); c.scale(-1, 1); } else c.translate(x, 0); c.drawImage(i, 0, 0, i.width, e * f, 0, 226 - up, w + 0.6, e + 0.3); for (let j = 0; j < N; j++) { const a = at(j / N); const b = at((j + 1) / N); c.drawImage(i, 0, (e + (H * j) / N) * f, i.width, (H / N) * f, 0, a, w + 0.6, b - a + 0.3); } c.restore(); } return true; };
    const back = () => { if (g.trial)`],
  ['c.save(); if (e9 > 0) { c.translate(VW / 2, 262);', 'const up = __D.up; const K = up > 0 ? (262 - up + e9 + 2 + 26) / 262 : 1; const ex = K < 1 ? VW * (1 / K - 1) : 0; c.save(); if (up > 0) { c.translate(0, 262 - up); c.scale(K, K); c.translate(0, -262); } else if (e9 > 0) { c.translate(VW / 2, 262);'],
  ['-8, 356);', '-8, 356, ex);'], ['cave ? 204 : old ? 276 : 250); c.restore();', 'cave ? 204 : old ? 276 : 250, ex); c.restore();'],
  ['const m = c.createLinearGradient(0, 150, 0, 262);', 'const hz9 = 262 - __D.up; const m = c.createLinearGradient(0, hz9 - 112, 0, hz9);'], ['c.fillRect(x, y, w, 262 - y); } tile(l[2], cam, 226, 170); };', 'c.fillRect(x, y, w, hz9 - y); } road(l[2]); };'],
  ["cls); back(); if (g.D.bg !== 'boss') rays(); gateDraw();", "cls); bgOn(back); if (g.D.bg !== 'boss') bgOn(rays); gateDraw();"], ["(cls === 'fist' && F3.red)) front();", "(cls === 'fist' && F3.red)) bgOn(front);"], ["(cls === 'fist' && F3.red)) air(paused ? 0 : dt);", "(cls === 'fist' && F3.red)) bgOn(() => air(paused ? 0 : dt));"],
  ['[[88, gate2]]', '[[88 + __D.yx, gate2]]'], ['sy(88)', 'sy(88 + __D.yx)'],
]);
fs.writeFileSync(path.join(dir, 'depth.js'), `// 试玩屋才有：人物大小、上下宽度现在是多少（depth-patch.mjs）
const D = (globalThis.__D = { s: 1, D: 1, set(s, d) { D.s = s; D.D = d; D.same = s === 1 && d === 1; D.YM = (98 * d) / s; D.yx = D.YM - 98; D.hy = D.YM / 98; D.up = 101.92 * (d - 1); }, bot: 266 + 98 * 1.04, ft: (y) => D.bot - D.s * 1.04 * (D.YM - y), /* 站在 y 的脚，在背景那一层是多高 */ edge: {} }); D.set(1, 1);
`);
{ const p = path.join(dir, 'view.js'); fs.writeFileSync(p, `import './depth.js';\n${fs.readFileSync(p, 'utf8')}`); const q = path.join(dir, 'core.js'); fs.writeFileSync(q, `import './depth.js';\n${fs.readFileSync(q, 'utf8')}`); }
console.log(`· 改了 ${total} 处`);
