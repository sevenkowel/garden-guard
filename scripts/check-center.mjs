// 名字、按钮里的字居不居中（2027-01-01，主人在手机上看出皮肤卡的名字偏下）：check-ui.mjs 每一页都会叫它，单独一项「字没居中」
//   量的是真的画出来的墨迹，不是行高：同一页拍两张，一张字是纯色、一张字透明，两张不一样的地方就是字
//   名字牌的位置也从第二张图上认（从字的中间往外，颜色一直是牌子底色的那一块），不看样式里写的数，所以卡框图换了、配错了都量得出来
//   按钮图下面有一截厚边，亮的那一面是 6%～86%，字要在面的正中
// 差多少算歪：上下 1 像素、左右 1.5 像素（左右还有字间距那一点）
export const TOL = { y: 1, x: 1.5 }; const FACE = [0.06, 0.86];

// 在页面里执行：找出这一页要量的字，打上记号。same：量过的同一种不再量（同一种卡框 + 同样几个字 + 同样字号）
const pick = (seen) => {
  const was = new Set(seen); const out = []; let n = 0; for (const a of document.getAnimations()) { try { if (Number.isFinite(a.effect?.getComputedTiming().endTime)) a.finish(); else a.cancel(); } catch { /* 没开始的不管 */ } } document.querySelectorAll('[data-ctr]').forEach((e) => e.removeAttribute('data-ctr'));
  const show = (e, box) => { const r = e.getBoundingClientRect(); const b = box.getBoundingClientRect(); if (r.width < 4 || b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight) return null; for (let p = e.parentElement; p; p = p.parentElement) { if (getComputedStyle(p).overflowY === 'visible') continue; const q = p.getBoundingClientRect(); if (p !== document.body && p !== document.documentElement && (r.top < q.top - 1 || r.bottom > q.bottom + 1)) return null; } // 滚到框外面、看不见的不量
    const at = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)[0]; return at && (box.contains(at) || at.contains(box)) ? [r, b] : null; };
  const lines = (e) => { const g = document.createRange(); g.selectNodeContents(e); const ys = [...g.getClientRects()].filter((r) => r.width > 1 && r.height > 6).map((r) => r.top + r.height / 2); return ys.length ? Math.max(...ys) - Math.min(...ys) : 99; };
  const add = (kind, e, box, face, sig, kids = []) => { const v = show(e, box); if (!v) return; const t = e.textContent.trim(); const c = getComputedStyle(e); const key = `${kind}|${sig}|${kind === '名字' ? [...t].length : e.className}|${c.fontSize}|${Math.round(v[1].width)}x${Math.round(v[1].height)}`; if (!t || was.has(key)) return; was.add(key); e.dataset.ctr = n; for (let p = e; p; p = p.parentElement) { const q = getComputedStyle(p); if (q.opacity < 1 || /grayscale/.test(q.filter)) p.dataset.ctro = 1; } // 变淡、变灰的卡，量的时候先照平常画
    const [r, b] = v;
    out.push({ n: n++, kind, key, t: t.slice(0, 14), sel: sig, fs: c.fontSize, ff: c.fontFamily.split(',')[0], r: [r.left, r.top, r.right, r.bottom], b: [b.left, b.top, b.right, b.bottom], face, imgs: kids.map((i) => i.getBoundingClientRect()).filter((q) => q.width > 2).map((q) => [q.left, q.right]) }); };
  const file = (i) => (i?.getAttribute('src') || '').split('/').pop().replace(/\.webp.*/, '');
  for (const e of document.querySelectorAll('.ck-name')) { const c = e.closest('.ck-card'); if (c) add('名字', e, c, null, `小卡 ${file(c.querySelector('.ck-frame'))}`); }
  for (const e of document.querySelectorAll('.gv-name')) { const c = e.closest('.gv'); add('名字', e.querySelector('em,.t-em') || e, c, null, `植物卡 ${e.querySelector('.gv-plate') ? '觉醒' : file(c.querySelector('.gv-frame'))}`); }
  for (const e of document.querySelectorAll('.lh-card > b,.lh-card > .t-b')) add('名字', e, e.parentNode, null, `实验室卡 ${file(e.parentNode.querySelector('.lh-f'))}`);
  for (const e of document.querySelectorAll('.dg-eplate > b,.dg-eplate > .t-b')) add('名字', e, e.parentNode, null, `装备名牌 ${file(e.parentNode.querySelector('img'))}`);
  for (const e of document.querySelectorAll('.chs-aug-tag')) add('名字', e, e.parentNode, null, `强化卡 ${file(e.parentNode.querySelector('.chs-aug-fr'))}`);
  for (const b of document.querySelectorAll('.art-btn,.btn')) { const c = getComputedStyle(b); const art = b.matches('.art-btn') ? file(b.querySelector('.ab-m')) : (/btn_\w+?_m/.exec(c.backgroundImage) || [''])[0]; if (!art || lines(b) > 6) continue; const e = b.matches('.art-btn') ? b.querySelector(':scope > span,:scope > .bi > .t-span') || b : b; const kids = [...b.querySelectorAll('img,svg')].filter((i) => !/^ab-|art-btn-bg/.test(i.className?.baseVal ?? i.className) && getComputedStyle(i).position !== 'absolute'); add('按钮', e, b, 1, `${b.matches('.art-btn') ? 'art-btn' : 'btn'} ${art}`, kids); }
  if (out.length) { const s = document.createElement('style'); s.id = '__ctr'; s.textContent = '*,*::before,*::after{animation-play-state:paused!important;transition:none!important}[data-ctro]{opacity:1!important;filter:none!important}[data-ctr],[data-ctr] *{-webkit-text-fill-color:#f0f!important;text-shadow:none!important;-webkit-text-stroke:0!important}'; document.head.append(s); }
  return out;
};
const hide = `document.getElementById('__ctr').textContent+='[data-ctr],[data-ctr] *{-webkit-text-fill-color:transparent!important}';new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))`;
// 在页面里执行：比两张图
const gauge = async (A, B, L, FACE) => {
  const load = async (s) => { const b = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob()); const c = new OffscreenCanvas(b.width, b.height); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); return g.getImageData(0, 0, b.width, b.height); };
  const [a, b] = await Promise.all([load(A), load(B)]); const W = a.width; const k = W / innerWidth; const at = (d, x, y) => { const i = (y * W + x) * 4; return [d.data[i], d.data[i + 1], d.data[i + 2]]; }; const df = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]);
  return L.map((o) => {
    const [x0, y0, x1, y1] = o.b.map((v) => Math.round(v * k)); let l = 1e9; let r = -1; let t = 1e9; let m = -1;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const q = at(b, x, y); if (df(at(a, x, y), q) > df([255, 0, 255], q) * 0.45 && df([255, 0, 255], q) > 60) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > m) m = y; } }
    if (r < 0) return { ...o, bad: '没量到字' };
    let box; const cx = Math.round((x0 + x1) / 2);
    if (o.face) { const h = o.b[3] - o.b[1]; box = [o.b[0], o.b[1] + h * FACE[0], o.b[2], o.b[1] + h * FACE[1]]; for (const [p, q] of o.imgs) { l = Math.min(l, p * k); r = Math.max(r, q * k - 1); } } else {
      const cy = Math.round((t + m) / 2); const c = at(b, Math.round((l + r) / 2), cy); const ok = (x, y) => x >= 0 && y >= 0 && x < W && y < b.height && df(at(b, x, y), c) < 90; const w = Math.round((x1 - x0) * 0.2); const row = (y) => { let n = 0; for (let x = cx - w; x <= cx + w; x++) if (ok(x, y)) n++; return n > w * 1.8; };
      let u = cy; while (row(u - 1)) u--; let d = cy; while (row(d + 1)) d++; const q = Math.round((d - u) / 4); const col = (x) => { let n = 0; for (let y = u + q; y <= d - q; y++) if (ok(x, y)) n++; return n > (d - u - 2 * q) * 0.9; }; let f = cx; while (col(f - 1)) f--; let g = cx; while (col(g + 1)) g++; box = [f / k, u / k, (g + 1) / k, (d + 1) / k];
      // 名字牌都在卡的正中（27-1-1 量了 130 多张，最多差 0.6 像素）。认出来的牌子偏了 1.2 以上，是花纹把一边认窄了，左右就照卡的正中量；字真的偏了照样报（自检里有一张）
      const c0 = (o.b[0] + o.b[2]) / 2; if (Math.abs((box[0] + box[2]) / 2 - c0) > 1.2) { const h = Math.max(c0 - box[0], box[2] - c0); box[0] = c0 - h; box[2] = c0 + h; }
    }
    const ink = [l / k, t / k, (r + 1) / k, (m + 1) / k]; const mid = (v, i) => (v[i] + v[i + 2]) / 2; return { ...o, box, ink, dx: +(mid(ink, 0) - mid(box, 0)).toFixed(2), dy: +(mid(ink, 1) - mid(box, 1)).toFixed(2) };
  });
};

// 在页面里执行：加载页收掉、看得见的图都下完再量（最多等 20 秒）
const calm = `(async()=>{for(let i=0;i<200;i++){if(![...document.querySelectorAll('.ld')].some((x)=>x.getClientRects().length)&&[...document.images].every((x)=>{const r=x.getBoundingClientRect();return x.complete||!r.width||r.bottom<0||r.top>innerHeight}))break;await new Promise((r)=>setTimeout(r,100))}await document.fonts.ready;await new Promise((r)=>requestAnimationFrame(()=>requestAnimationFrame(r)));return 1})()`;

/** t：浏览器那一页；js：在页面里执行；seen：这种看法里量过的（Set）；pic：拍完把没改颜色的那张交出来（拼对比图用）。返回量到的每一条 { kind, sel, t, dx, dy } */
export async function center(t, js, seen, pic) {
  await js(calm); const [w, h, dpr] = await js('[innerWidth,innerHeight,devicePixelRatio]') || []; if (!w) return [{ kind: '名字', sel: '没量成', t: '', bad: '没量成' }];
  const dense = (n) => t.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: n, mobile: true }); await dense(w > 600 ? 2 : 3); // 照真机量（手机 3 倍屏、平板 2 倍屏）：1 倍屏上字只能落在整像素上，自己就差半个多像素
  try { return await measure(t, js, seen, pic); } finally { await dense(dpr); }
}
async function measure(t, js, seen, pic) {
  const shot = async () => (await t.cmd('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data; await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))');
  if (pic) pic(await shot());
  for (let i = 0; i < 3; i++) { // 机器忙的时候浏览器偶尔不回话，再量一遍；三遍都不行才报
    const L = await js(`(${pick})(${JSON.stringify([...seen])})`); if (L && !L.length) return [];
    await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))'); const A = L && await shot(); if (A) await js(hide); const B = A && await shot();
    const R = B ? await js(`(${gauge})(${JSON.stringify(A)},${JSON.stringify(B)},${JSON.stringify(L)},${JSON.stringify(FACE)})`) : null;
    await js(`document.querySelectorAll('#__ctr').forEach((e)=>e.remove());document.querySelectorAll('[data-ctr],[data-ctro]').forEach((e)=>{e.removeAttribute('data-ctr');e.removeAttribute('data-ctro')})`);
    if (R && (i === 2 || !R.some((o) => o.bad))) { R.forEach((o) => seen.add(o.key)); return R; } // 有没量到的（正好在冒出来）再量一遍
  }
  return [{ kind: '名字', sel: '没量成', t: '', bad: '没量成' }];
}
// 前后有感叹号、问号这种全角标点的，墨迹本来就偏一边，左右按放宽的量
const wide = (o) => (/^[（「《]|[！？。，…）」》]$/.test(o.t) ? parseFloat(o.fs) * 0.4 : 0);
export const off = (o) => o.bad || Math.abs(o.dy) > TOL.y || Math.abs(o.dx) > TOL.x + wide(o);
export const said = (o) => o.bad || [Math.abs(o.dy) > TOL.y && `${o.dy > 0 ? '低' : '高'}了 ${Math.abs(o.dy).toFixed(1)}`, Math.abs(o.dx) > TOL.x + wide(o) && `偏${o.dx > 0 ? '右' : '左'} ${Math.abs(o.dx).toFixed(1)}`].filter(Boolean).join('、') + ' 像素';
