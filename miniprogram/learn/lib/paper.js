// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, Image, URL } from '../../dom/globals.js';
// 试卷错题（12-22）：家长中心「周报」里传卷子照片 → 盖住姓名 → 服务器让 AI 找错题（paper-ai.js）→ 家长核对 → 花园行动里「试卷专练」
//   补分：同一道错题（或它的同类题）在两个不同的日子都答对，这道题扣的分就补回来（store.js 的 papersOf）
//   先只开数学；照片不存：手机上缩小、盖好再传，服务器认完就丢
import * as S from '../../web/store.js';
import { sfx } from '../../web/sound.js';
import { modal, toast, confirmBox, esc } from '../../web/app.js';
import { uiIcon } from '../../web/art.js';
import { SUBJECTS, gradeOf, unitById } from './index.js';

const MAX = 6; const LONG = 1900;
const pts = (v) => (v == null ? '—' : String(Math.round(v * 10) / 10));
export const paperScore = (p) => (p.score == null ? `补回 ${pts(p.got)} 分` : `${pts(p.score)} → ${pts(p.now)} 分`);

// ---------- 周报「卷子」那一段 ----------
// q：服务器说的 { on, left 今天还剩几次, max, month 这个月认了几张, yuan 这个月大约花了几块 }；还没问到是 null，没连上是 { off }
export const paperQuota = (q) => (!q ? '正在看今天还剩几次' : q.off ? '没连上，看不到今天还剩几次' : !q.on ? '这个家还没开通识别卷子' : `今天还剩 ${q.left} 次，这个月认了 ${q.month || 0} 张，约 ${(q.yuan || 0).toFixed(1)} 元`);
export function paperPage(kid, q) {
  const list = S.derive(kid).papers;
  return `<div class="pa-card"><div class="pa-h"><b>传一张数学卷子</b></div><p class="pa-line">认出来的错题会变成花园行动里的专门练习，练对了补回扣的分</p>
      <p class="pa-line"><b>约 0.5 元一张</b>，${paperQuota(q)}</p><button class="btn pa-wide" data-a="paper-new" ${q && !q.off && (!q.on || q.left <= 0) ? 'disabled' : ''}>${q && q.on && q.left <= 0 ? '今天的次数用完了' : '拍照或选图'}</button></div>
    ${list.length ? `<div class="pa-card">${list.slice(0, 12).map((p) => `<button class="pa-row pa-tap" data-a="paper-see" data-id="${p.id}"><span class="pa-m"><b>${esc(p.title)}</b><small>${esc(p.day.slice(5).replace('-', ' 月 '))} 日，错 ${p.items.length} 题，补上 ${p.items.filter((x) => x.back).length} 题</small></span><span class="pa-v">${paperScore(p)}</span><i class="pa-go">›</i></button>`).join('')}</div>` : ''}`;
}
// ---------- 一张卷子的汇总 ----------
export function openPaper(id, { kid, done } = {}) {
  const p = S.derive(kid).papers.find((x) => x.id === id); if (!p) return;
  const by = new Map(); for (const x of p.items) { const g = by.get(x.point) || { lost: 0, got: 0, list: [] }; g.lost += x.lost; if (x.back) g.got += x.lost; g.list.push(x); by.set(x.point, g); }
  const state = (x) => (x.back ? '<em class="pp-st ok">补上了</em>' : x.days.size ? '<em class="pp-st half">对过一天</em>' : x.n ? '<em class="pp-st">还不稳</em>' : '<em class="pp-st">没练到</em>');
  const pm = modal(`<div class="bm-head"><h3>${esc(p.title)}</h3></div>
    <div class="pp-total"><span><small>卷面</small><b>${pts(p.score)}</b></span><i>→</i><span class="now"><small>补到</small><b>${pts(p.now ?? p.got)}</b></span>${p.full ? `<small class="pp-full">满分 ${pts(p.full)}</small>` : ''}</div>
    <div class="pp-note">同类题在两个不同的日子都答对，扣的分就补回来；答错了重新算。</div>
    <div class="pp-list">${[...by].sort((a, b) => (b[1].lost - b[1].got) - (a[1].lost - a[1].got)).map(([name, g]) => `<div class="pp-pt"><div class="pp-pt-h"><b>${esc(name)}</b><span>${pts(g.got)}/${pts(g.lost)} 分</span></div>${g.list.map((x) => `<div class="pp-q"><span><b>${esc(x.no)}　${esc(x.raw)}</b><small>孩子答 ${esc(x.kidA || '空着')}，正确 ${esc(x.right)}${x.n ? ` · 练了 ${x.n} 次，对 ${x.r} 次` : ''}</small></span>${state(x)}</div>`).join('')}</div>`).join('')}</div>
    <div class="row even-btns modal-foot"><button class="btn ghost" data-r="del">删掉这张</button><button class="btn" data-r="x">好的</button></div>`, { wide: true, className: 'pc-paper' });
  pm.el.addEventListener('click', async (e) => {
    const r = e.target.closest('button')?.dataset.r; if (!r) return; if (r === 'x') { pm.close(); return; }
    if (await confirmBox({ title: '删掉这张卷子？', body: '专练里不再出它的题，补回的分数也没有了。', ok: '删掉', danger: true })) { S.dropPaper(p.id, kid); pm.close(); toast('删掉了'); done?.(); }
  });
}

// ---------- 照片：缩小、盖住姓名 ----------
async function load(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('这张照片打不开')); i.src = url; });
    const pg = { img, rot: 0, hide: [], url: '' }; await preview(pg); return pg;
  } finally { URL.revokeObjectURL(url); }
}
// 把（转过的）照片的一块画出来，盖住的地方涂灰。手机照片有时是躺着、倒着的，各家画布处理不一样，所以预览也用这里画出来的：看到什么样，传出去就什么样
async function cut(pg, [x0, x1], [y0, y1], long, q) {
  const sw = (x1 - x0) * pg.w; const sh = (y1 - y0) * pg.h; const k = Math.min(2.4, long / Math.max(sw, sh)); const c = document.createElement('canvas'); c.width = Math.round(sw * k); c.height = Math.round(sh * k);
  const g = c.getContext('2d'); const W = pg.w * k; const H = pg.h * k; const r = pg.rot; const side = r % 2;
  g.translate(-x0 * W, -y0 * H); g.save(); if (r === 1) g.translate(W, 0); else if (r === 2) g.translate(W, H); else if (r === 3) g.translate(0, H); g.rotate(r * Math.PI / 2); g.drawImage(pg.img, 0, 0, side ? H : W, side ? W : H); g.restore();
  g.fillStyle = '#9a9a9a'; for (const h of pg.hide) g.fillRect(h.x * W, h.y * H, h.w * W, h.h * H);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q)); if (!blob) throw new Error('照片处理不了，换一张试试'); return blob;
}
async function preview(pg) {
  const w = pg.img.naturalWidth; const h = pg.img.naturalHeight; if (!w || !h) throw new Error('这张照片打不开'); pg.w = pg.rot % 2 ? h : w; pg.h = pg.rot % 2 ? w : h;
  const blob = await cut(pg, [0, 1], [0, 1], 1200, 0.8); if (pg.url) URL.revokeObjectURL(pg.url); pg.url = URL.createObjectURL(blob);
}
// 盖好以后马上切好，原图就放掉（几张大照片一起留着，手机内存不够）
async function finish(pg) { pg.head = await cut(pg, [0, 1], [0, 1], 1600, 0.86); pg.parts = await tiles(pg); await preview(pg); pg.img = null; }
// 切成几块再传（AI 一次看一小块才看得清孩子的字）：横的一大张切 2×2，竖的一页切上下两块；块和块之间重叠一点，切断的题在另一块里是完整的
async function tiles(pg) {
  const out = []; for (const x of pg.w > pg.h * 1.1 ? [[0, 0.53], [0.47, 1]] : [[0, 1]]) for (const y of [[0, 0.56], [0.44, 1]]) out.push(await cut(pg, x, y, LONG, 0.88)); return out;
}
// 整屏：点哪里盖哪里，再点一下灰条就去掉。图片放在哪是自己算的，不用量（小程序里量位置不准）
function hideName(pg) {
  return new Promise((ok) => {
    const W = window.innerWidth; const H = window.innerHeight; const top = 104; let k; let iw; let ih; let x0; let y0; let bw; let bh; let busy = false;
    const fit = () => { k = Math.min((W - 16) / pg.w, (H - top - 96) / pg.h); iw = pg.w * k; ih = pg.h * k; x0 = (W - iw) / 2; y0 = top + (H - top - 96 - ih) / 2; bw = Math.min(84, iw * 0.3); bh = Math.min(26, ih * 0.07); };
    const el = document.createElement('div'); el.className = 'pp-hide'; let hide = [];
    const paint = () => { el.innerHTML = `<div class="pp-hide-t"><b>点一下，盖住姓名和班级</b><small>灰条的地方不会传出去，再点一下灰条就去掉</small></div>
      <div class="pp-hide-pic" data-xy="1" style="left:${x0}px;top:${y0}px;width:${iw}px;height:${ih}px"><img src="${pg.url}" alt="" data-fill="cover" draggable="false">${hide.map((r) => `<i style="left:${r.x * 100}%;top:${r.y * 100}%;width:${r.w * 100}%;height:${r.h * 100}%"></i>`).join('')}</div>
      <div class="pp-hide-b"><button class="btn ghost" data-h="turn">转一下</button><button class="btn" data-h="ok">${hide.length ? '盖好了' : '没有姓名，直接用'}</button></div>`; };
    fit(); paint(); document.body.append(el);
    el.addEventListener('click', async (e) => {
      if (busy) return; const b = e.target.closest('button')?.dataset.h;
      if (b === 'turn') { busy = true; sfx.tap(); pg.rot = (pg.rot + 1) % 4; hide = []; try { await preview(pg); } catch { /* 转不了就还是原来的样子 */ } busy = false; fit(); paint(); return; }
      if (b === 'ok') { pg.hide = hide; el.remove(); ok(); return; } if (!e.target.closest('.pp-hide-pic')) return;
      const x = (e.clientX - x0) / iw; const y = (e.clientY - y0) / ih; if (x < 0 || y < 0 || x > 1 || y > 1) return; const i = hide.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (i >= 0) hide.splice(i, 1); else { const w = bw / iw; const h = bh / ih; hide.push({ x: Math.max(0, Math.min(1 - w, x - w / 2)), y: Math.max(0, Math.min(1 - h, y - h / 2)), w, h }); } sfx.tap(); paint();
    });
  });
}

// 拍题讲解（cls/ask.js）用：一张照片，盖住姓名，缩小 → { blob, url }
export async function onePhoto(file) { const pg = await load(file); await hideName(pg); const blob = await cut(pg, [0, 1], [0, 1], 1600, 0.86); await preview(pg); pg.img = null; return { blob, url: pg.url }; }

// ---------- 传 → 认 → 核对 ----------
// hold(true / false)：选照片时手机会切到相册，家长中心别自动锁；touch：有动静就别算「太久没操作」
export function openPaperForm({ kid, grade, quota, hold, touch, done }) {
  const pages = []; let step = 'pick'; let res = null; let msg = ''; let closed = false; let slow = false; const units = SUBJECTS.find((s) => s.key === 'math').units.filter((u) => gradeOf(u) <= grade && u.gens?.length);
  const pm = modal('<div></div>', { wide: true, dismissible: false, className: 'pc-paper', onClose: () => { closed = true; hold(false); for (const p of pages) URL.revokeObjectURL(p.url); } });
  const pick = () => `<div class="bm-head"><h3>传一张数学卷子</h3></div>
    <div class="pp-pages">${pages.map((p, i) => `<span class="pp-pg"><img src="${p.url}" alt="" data-fill="cover" draggable="false"><small>${p.hide.length ? '盖好了' : '没盖'}</small><button class="pp-pg-x" data-p="del" data-i="${i}" aria-label="去掉这张">×</button></span>`).join('')}${pages.length < MAX ? `<label class="pp-add"><b>${pages.length ? '再加一页' : '拍照或选图'}</b><input type="file" accept="image/*" data-full="1" hidden></label>` : ''}</div>
    <div class="pp-note">一页拍一张，拍正、拍清楚，老师的红笔要看得见。照片会发给火山方舟（豆包）识别，认完就丢，不存。约 0.5 元一张，${paperQuota(quota)}</div>${msg ? `<div class="pp-err">${esc(msg)}</div>` : ''}
    <div class="row even-btns modal-foot"><button class="btn ghost" data-p="x">取消</button><button class="btn" data-p="go" ${pages.length ? '' : 'disabled'}>开始识别</button></div>`;
  const wait = (t) => `<div class="bm-head"><h3>正在看卷子</h3></div><div class="pp-wait"><i class="pp-spin"></i><b>${t}</b><small>${slow ? '识别服务有点忙，正在自动再试，不用重新点' : '一般一两分钟，可以先放着'}</small></div><div class="row modal-foot"><button class="btn ghost block" data-p="x">不等了</button></div>`;
  const qtxt = (q) => `${esc(q.q)}${q.type === 'choice' ? `<small>${q.opts.map(esc).join(' / ')}</small>` : ''}`;
  const maybeBox = () => { const l = res.items.map((x, i) => [x, i]).filter(([x]) => x.maybe && x.off); return l.length ? `<details class="pc-more pp-maybe"><summary>${l.length} 道拿不准的</summary><div class="pp-note">看着是对的，但老师好像画了红笔。真错了的点「要」。</div>${l.map(([x, i]) => `<div class="pp-q"><span><b>${esc(x.no)}　${esc(x.raw)}</b><small>孩子答 ${esc(x.kid || '空着')}，正确 ${esc(x.right)}</small></span><button class="btn small ghost" data-p="off" data-i="${i}">要</button></div>`).join('')}</details>` : ''; };
  const check = () => `<div class="bm-head"><h3>核对一下</h3></div>
    <div class="pp-top"><label>卷子名字<input data-f="title" maxlength="24" value="${esc(res.title)}"></label><label class="s">得分<input data-f="score" type="number" min="0" max="200" value="${res.score ?? ''}"></label><label class="s">满分<input data-f="full" type="number" min="1" max="200" value="${res.full ?? 100}"></label></div>
    <div class="pp-note">找到 ${res.items.filter((x) => !x.maybe).length} 道错题。得分和标红的题请对一眼原卷，认错的改掉，不对的点「不要」。</div>
    <div class="pp-list">${res.items.map((x, i) => (x.maybe && x.off ? '' : `<div class="pp-it ${x.off ? 'off' : ''} ${x.sure ? '' : 'doubt'}">
      <div class="pp-it-h"><b>${esc(x.no)}</b><span>${esc(x.point)}</span>${x.maybe ? '<em>拿不准</em>' : x.sure ? '' : '<em>请核对</em>'}<button class="btn small ghost" data-p="off" data-i="${i}">${x.off ? '还是要' : '不要'}</button></div>
      ${x.off ? '' : `<p>${esc(x.raw)}</p><small>孩子答 ${esc(x.kid || '空着')}　正确 ${esc(x.right)}</small>${x.reason ? `<small>${esc(x.reason)}</small>` : ''}
      <div class="pp-ed"><label class="s">扣几分<input data-f="lost" data-i="${i}" type="number" min="0.5" max="50" step="0.5" value="${x.lost}"></label>${x.ask ? `<label>答案${x.ask.type === 'num' ? `<input data-f="a" data-i="${i}" value="${esc(x.ask.a)}">` : `<select data-f="a" data-i="${i}">${x.ask.opts.map((o) => `<option ${o === x.ask.a ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`}</label>` : ''}</div>
      ${x.ask ? `<label class="pp-askq">游戏里这样考<textarea data-f="q" data-i="${i}" rows="2" maxlength="90">${esc(x.ask.q)}</textarea></label>` : ''}
      ${x.similar.length ? `<details class="pc-more"><summary>同类题 ${x.similar.length} 道</summary>${x.similar.map((q, j) => `<div class="pp-sim"><span>${qtxt(q)}</span><b>${esc(q.a)}</b><button class="pp-sim-x" data-p="sim" data-i="${i}" data-j="${j}" aria-label="去掉">×</button></div>`).join('')}</details>` : x.unit && unitById(x.unit) ? `<small>同类题用课堂「${esc(unitById(x.unit).name)}」的题库</small>` : ''}`}
    </div>`)).join('')}</div>${maybeBox()}${msg ? `<div class="pp-err">${esc(msg)}</div>` : ''}
    <div class="row even-btns modal-foot"><button class="btn ghost" data-p="x">不存了</button><button class="btn" data-p="save">放进试卷专练</button></div>`;
  const draw = () => { if (closed) return; pm.el.innerHTML = step === 'pick' ? pick() : step === 'check' ? check() : wait(step === 'up' ? '正在上传照片' : step === 'make' ? '错题找到了，正在出同类题' : step === 'solve' ? '正在重新算两遍，核对答案' : '正在找错题'); const f = pm.el.querySelector('input[type=file]'); if (f) { f.onclick = () => hold(true); f.addEventListener('cancel', () => hold(false)); f.onchange = onFile; } };
  async function onFile(e) {
    hold(false); const file = (e.currentTarget || e.target).files[0]; if (!file) return; msg = '';
    try { const pg = await load(file); await hideName(pg); if (closed) { URL.revokeObjectURL(pg.url); return; } await finish(pg); pages.push(pg); } catch (err) { msg = err.message; } touch(); draw();
  }
  const read = () => { // 改过的先记下来，再重画
    for (const el of pm.el.querySelectorAll('[data-f]')) {
      const f = el.dataset.f; const v = String(el.value).trim(); const x = res.items[el.dataset.i];
      if (f === 'title') res.title = v; else if (f === 'score' || f === 'full') res[f] = v === '' || !(Number(v) >= 0) ? null : Number(v); else if (f === 'lost') x.lost = Math.min(50, Math.max(0.5, Number(v) || 1)); else if (f === 'q') x.ask.q = v; else if (f === 'a') x.ask.a = x.ask.type === 'num' ? (/^\d{1,8}(\.\d{1,4})?$/.test(v) ? Number(v) : v) : v;
    }
  };
  const useResult = (r) => { res = r; for (const x of r.items) if (x.maybe) x.off = true; r.items.sort((a, b) => !!a.maybe - !!b.maybe); res.title ||= '数学卷子'; step = 'check'; msg = r.items.length ? '' : '没找到错题。看看照片清不清楚，重新传一张。'; draw(); };
  async function go() {
    try {
      msg = ''; slow = false; step = 'up'; draw(); const imgs = []; const send = async (t) => { touch(); return (await S.paperApi('img', { body: await t.arrayBuffer(), type: 'image/jpeg' })).id; };
      const head = await send(pages[0].head); for (const p of pages) for (const t of p.parts) imgs.push(await send(t));
      const { job } = await S.paperApi('read', { body: JSON.stringify({ imgs, head, subj: 'math', grade, units: units.map((u) => ({ id: u.id, name: u.name })) }), type: 'application/json' }); step = 'run'; draw(); let bad = 0;
      for (let t = 0; t < 200 && !closed; t++) {
        await new Promise((z) => setTimeout(z, 3000)); touch(); let j; try { j = await S.paperApi(`job?id=${job}`, { method: 'GET' }); bad = 0; } catch (err) { if (++bad > 5 || err.status === 404) throw err; continue; } // 手机切后台时偶尔断一下，接着问
        if (closed) return; if (j.state === 'err') throw new Error(j.error); if (j.state === 'ok') { sfx.win(); useResult(j.result); return; } const s = { make: 'make', check: 'solve' }[j.step] || 'run'; if (s !== step || slow !== !!j.slow) { step = s; slow = !!j.slow; draw(); }
      }
      if (!closed) throw new Error('等太久了，重新传一次试试');
    } catch (err) { if (closed) return; msg = err.message || '网络不通，再试一次'; step = 'pick'; draw(); }
  }
  pm.el.addEventListener('input', touch);
  pm.el.addEventListener('click', async (e) => {
    touch(); const b = e.target.closest('button[data-p]'); if (!b) return; const p = b.dataset.p; const i = Number(b.dataset.i); sfx.tap(); if (step === 'check') read();
    if (p === 'x') { if (step === 'check' && res.items.length && !(await confirmBox({ title: '不存了？', body: '这次认出来的错题就没有了。', ok: '不存了', danger: true }))) return; pm.close(); } else if (p === 'del') { URL.revokeObjectURL(pages.splice(i, 1)[0].url); draw(); } else if (p === 'go') go(); else if (p === 'off') { res.items[i].off = !res.items[i].off; draw(); } else if (p === 'sim') { res.items[i].similar.splice(Number(b.dataset.j), 1); draw(); } else if (p === 'save') {
      const items = res.items.filter((x) => !x.off); const wrong = items.find((x) => x.ask && (!x.ask.q || (x.ask.type === 'num' && typeof x.ask.a !== 'number'))); if (wrong) { msg = `「${wrong.no}」的题目或答案没填好：填数题的答案只能是数字`; draw(); return; }
      try { S.addPaper({ subj: 'math', title: res.title, full: res.full, score: res.score, items }, kid); } catch (err) { msg = err.message; draw(); return; }
      sfx.win(); pm.close(); toast('放进花园行动的「试卷」里了'); done?.();
    }
  });
  draw(); return { useResult, pages, get step() { return step; }, el: pm.el, close: () => pm.close() };
}
