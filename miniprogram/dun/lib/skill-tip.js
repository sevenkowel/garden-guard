// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 学会新招，提醒孩子换上（12-30，主人定的）：难度测试里，后学的招没人提醒，50 级还带着最早的七招，王者几乎打不过
//   位置有空：直接放进去，只说一声「学会了某某，已经放好了」；位置满了：让孩子自己挑一招换下来。一次学会几招，先说放好的，再一个个问
//   谁该提醒记在 meta.js 的 m.sk：got 放好了还没说的、ask 位置满了还没问过的、fresh 还没带过也没看过的（技能页写「新」）、more 新能学、还没说的被动、hi 用新版记过了
//   被动到级能学了也说一声（12-30，主人定的）：排在主动招后面，一次几个合成一个弹窗；不自动花点，没有技能点就写明等有了再学。以前就能学的不补，只在「有几招还没换上」里顺带一句
//   只在镇上和局外的页面弹。打副本时不弹；结算页不弹，等孩子点了「回镇上」「再来一趟」才弹，弹完接着做刚才点的事
//   以前的存档不一招一招补问，只提醒一次「有几招还没换上」。没觉醒的大招不提；主动招到级就会 1 级，不花技能点，换上马上能用
import { SKILLS, PASSIVE, PAS_KEYS, pasV, SLOTS } from './data.js'; import { cl, CREAM, GOLD, SOFT } from './ui.js';
const { min, max, sin, PI } = Math; const QUIET = new Set(['result', 'awk', 'test', 'cls']); const sheetOf = (A) => (A.cic != null ? A.sheet : A.btn != null ? 'btn' : 'ic_skill');
export const waiting = (m) => (m?.sk?.got?.length ? 'got' : m?.sk?.ask?.length ? 'ask' : pasOf(m).length ? 'pas' : m?.sk?.hi ? '' : newOf(m).length ? 'hint' : ''); // 现在该弹哪一种
export const pasOf = (m) => (m?.sk?.more || []).filter((p) => !m.sk.pas[p]); // 能学了、还没告诉孩子的被动
export const newOf = (m) => Object.keys(m?.sk?.fresh || {}).filter((s) => !m.sk.slots.includes(s)).sort((a, b) => SKILLS[a].at - SKILLS[b].at);

export function makeSkillTip(K, ui, pages) {
  const { c, img, ok } = K; const { tx, fit, para, panel, btn, hit } = ui; let mode = ''; let s = ''; let t = 0; let T = 0; let wait = 0; let load = 0; let after = null; let from = null; let at = -1; let fresh = []; let ps = [];
  const close = () => { mode = ''; wait = 0; const f = after; after = null; f?.(); };
  const show = (k) => { if (!mode) ui.drop(); /* 手指正按着底下的按钮：这一下不算 */ mode = k; t = 0; const m = K.meta(); if (k === 'got' || k === 'ask') s = m.sk[k][0]; if (k === 'pas') ps = pasOf(m); if (k === 'hint') fresh = newOf(m); if (k !== 'pick') K.snd?.(k === 'done' ? 'gear' : 'ready'); };
  // 这一招说完、问完了：还有下一招就接着来，没有了就收起来
  const next = () => { const m = K.meta(); if (m.sk.got.length) show('got'); else if (m.sk.ask.length) show('ask'); else if (pasOf(m).length) show('pas'); else close(); };
  const heard = () => { K.act({ k: 'skpas', ps }); close(); };
  const learnIt = () => { K.act({ k: 'skpas', ps }); after = null; close(); pages.open('skill', { k: ps[0], to: 1 }); };
  const know = () => { K.act({ k: 'skok', s }); next(); };
  const put = (i) => { const l = [...K.meta().sk.slots]; from = l[i]; at = i; l[i] = s; if (K.act({ k: 'slots', slots: l })?.ok) show('done'); else next(); };
  const yes = () => { const i = K.meta().sk.slots.indexOf(null); if (i >= 0) put(i); else show('pick'); };
  const no = () => { K.act({ k: 'skno', s }); next(); };
  const icon = (k, x, y, r) => face(SKILLS[k], x, y, r); const face = (A, x, y, r) => { c.fillStyle = 'rgba(10,14,38,.8)'; c.beginPath(); c.arc(x, y, r * 0.96, 0, 7); c.fill(); ui.skill(A, x, y, r); };
  const rays = (x, y, r) => { const g = c.createRadialGradient(x, y, r * 0.5, x, y, r * 1.7); g.addColorStop(0, 'rgba(255,215,106,.55)'); g.addColorStop(1, 'rgba(255,215,106,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * (1.62 + 0.06 * sin(T * 3)), 0, 7); c.fill(); };
  // 上场的七招排一排；tap 有的话，点哪个就换掉哪个
  const row = (x, y, w, r, tap) => { const sw = w / SLOTS; const l = K.meta().sk.slots; for (let i = 0; i < SLOTS; i++) { const X = x + sw * (i + 0.5); const mine = mode === 'done' && i === at; const u = mine ? cl((t - 0.12) / 0.3) : 1; const k = mine && u <= 0 ? from : l[i]; const down = tap && l[i] ? hit(X - sw / 2 + 2, y - r - 8, sw - 4, r * 2 + 38, () => { K.snd?.('tap'); tap(i); }, `st${i}`) : false; if (tap) { ui.rr(X - sw / 2 + 3, y - r - 8, sw - 6, r * 2 + 38, 11); c.fillStyle = down ? 'rgba(255,215,106,.34)' : 'rgba(74,92,150,.42)'; c.fill(); c.strokeStyle = `rgba(255,215,106,${0.55 + 0.25 * sin(T * 5)})`; c.lineWidth = 1.8; c.stroke(); } if (mine && u > 0) rays(X, y, r); if (k) { icon(k, X, y, r * (mine && u > 0 ? 1.5 - 0.5 * u * u * (3 - 2 * u) : down ? 0.93 : 1)); fit(SKILLS[k].n, X, y + r + 15, sw - 8, 13, mine ? GOLD : CREAM, 'center', 800); } else { c.fillStyle = 'rgba(10,14,38,.8)'; c.beginPath(); c.arc(X, y, r * 0.9, 0, 7); c.fill(); c.strokeStyle = 'rgba(230,189,98,.5)'; c.lineWidth = 1.6; c.stroke(); tx('空', X, y, 13, SOFT, 'center', 800); } } };
  // 「学会新招了」的上半张：图标、名字、一句话；后面还有几招
  const card = (x, y, w, h, say) => { const m = K.meta(); const A = SKILLS[s]; const n = m.sk.got.length + m.sk.ask.length; tx(say, x + w / 2, y + 32, 22, GOLD, 'center', 900); if (n > 1) tx(`后面还有 ${n - 1} 招`, x + w - 26, y + 33, 13, SOFT, 'right', 800); const X = x + 96; const Y = y + 112; rays(X, Y, 44); icon(s, X, Y, 44 * (1 + 0.25 * (1 - cl(t / 0.25)))); const tx0 = x + 170; const tw = w - 170 - 30; fit(A.n, tx0, y + 88, tw, 25, CREAM, 'left', 900); para(A.say, tx0, y + 122, tw, 17, CREAM); };
  const V = {
    got: (x, y, w, h) => { card(x, y, w, h, '学会新招，已经放好了！'); btn(x + (w - 180) / 2, y + h - 66, 180, 48, '知道了', know, { main: true }); },
    ask: (x, y, w, h) => { card(x, y, w, h, '学会新招了！'); const bw = (w - 60) / 2; btn(x + 24, y + h - 66, bw, 48, '先不换', no); btn(x + 36 + bw, y + h - 66, bw, 48, '换上', yes, { main: true }); },
    pick: (x, y, w, h) => { icon(s, x + 50, y + 42, 23); fit(`换上「${SKILLS[s].n}」`, x + 84, y + 31, w - 110, 19, GOLD, 'left', 900); fit('点一招，把它换下来', x + 84, y + 55, w - 110, 15, CREAM, 'left', 800); row(x + 18, y + 116, w - 36, min(28, (w - 36) / 14 - 7), put); btn(x + (w - 180) / 2, y + h - 66, 180, 48, '不换了', no); },
    done: (x, y, w, h) => { tx('换好了！', x + w / 2, y + 36, 24, GOLD, 'center', 900); row(x + 18, y + 104, w - 36, min(28, (w - 36) / 14 - 7), null); fit(from ? `「${SKILLS[from].n}」先歇着，想用再去技能页` : `「${SKILLS[s].n}」能用了`, x + w / 2, y + 170, w - 56, 14, SOFT, 'center', 800); btn(x + (w - 180) / 2, y + h - 66, 180, 48, '好', next, { main: true }); },
    // 一个：和新招一样画大的；几个：一行一个，四个以上排两列，最多摆六个
    pas: (x, y, w, h) => { const m = K.meta(); const n = ps.length; const one = PASSIVE[ps[0]]; const say = (P) => P.say(pasV(PAS_KEYS.find((k) => PASSIVE[k] === P), 1)); fit(n === 1 ? `「${one.n}」能学了！` : `${n} 个被动能学了！`, x + w / 2, y + 32, w - 60, 22, GOLD, 'center', 900);
      if (n === 1) { const X = x + 96; const Y = y + 106; rays(X, Y, 42); face(one, X, Y, 42 * (1 + 0.25 * (1 - cl(t / 0.25)))); fit(one.n, x + 170, y + 82, w - 200, 25, CREAM, 'left', 900); para(say(one), x + 170, y + 114, w - 200, 17, CREAM); }
      else { const two = n > 3; const l = ps.slice(0, 6); const rows = two ? Math.ceil(l.length / 2) : n; const rh = min(46, 111 / rows); const cw = two ? (w - 56) / 2 : w - 120; const y0 = y + 105 - (rows * rh) / 2; l.forEach((p, i) => { const P = PASSIVE[p]; const X = two ? x + 24 + (i % 2) * (cw + 8) : x + 60; const Y = y0 + rh * ((two ? i >> 1 : i) + 0.5); face(P, X + 18, Y, 17); if (two) { fit(P.n, X + 42, Y - 9, cw - 44, 15, CREAM, 'left', 900); fit(say(P), X + 42, Y + 9, cw - 44, 13, SOFT, 'left', 700); } else { fit(P.n, X + 46, Y, 74, 18, CREAM, 'left', 900); fit(say(P), X + 126, Y, cw - 128, 15, CREAM, 'left', 700); } }); }
      fit(`${n > 6 ? `还有 ${n - 6} 个在技能页。` : ''}${m.sp > 0 ? `花技能点来学，现在有 ${m.sp} 点` : '技能点用完了，等有技能点再学'}`, x + w / 2, y + h - 80, w - 56, 14, SOFT, 'center', 800);
      if (m.sp > 0) { const bw = (w - 60) / 2; btn(x + 24, y + h - 66, bw, 48, '知道了', heard); btn(x + 36 + bw, y + h - 66, bw, 48, '去技能页', learnIt, { main: true }); } else btn(x + (w - 180) / 2, y + h - 66, 180, 48, '知道了', heard, { main: true }); },
    hint: (x, y, w, h) => { tx(`有 ${fresh.length} 招学会了，还没换上`, x + w / 2, y + 36, 21, GOLD, 'center', 900); const l = fresh.slice(0, SLOTS); const sw = min(82, (w - 40) / l.length); l.forEach((k, i) => { const X = x + w / 2 + (i - (l.length - 1) / 2) * sw; icon(k, X, y + 98, 28); fit(SKILLS[k].n, X, y + 142, sw - 6, 13, CREAM, 'center', 800); }); const m = K.meta(); const q = PAS_KEYS.filter((p) => PASSIVE[p].at <= m.lv && !m.sk.pas[p]).length; fit(q ? `换上厉害的，更容易打赢。还有 ${q} 个被动${m.sp > 0 ? '也能学' : '，等有技能点再学'}` : '换上厉害的，更容易打赢', x + w / 2, y + 170, w - 56, 14, SOFT, 'center', 800); const bw = (w - 60) / 2; const said = () => K.act({ k: 'skhi' }); btn(x + 24, y + h - 66, bw, 48, '知道了', () => { said(); close(); }); btn(x + 36 + bw, y + h - 66, bw, 48, '去看看', () => { said(); after = null; close(); pages.open('skill', { k: l[0], to: 1 }); }, { main: true }); },
  };
  // 图标和板子的图先下好再弹，不会先出来一个空框
  const ready = (dt) => { const m = K.meta(); const l = [...m.sk.got, ...m.sk.ask, ...newOf(m), ...m.sk.slots.filter(Boolean)].map((k) => sheetOf(SKILLS[k])).concat(pasOf(m).map((p) => sheetOf(PASSIVE[p]))); let all = true; for (const n of new Set([...l, 'ui_panel_0', 'ui_btn_0', 'ui_btn_1', 'ui_btn_2', 'ui_btn_3'])) if (!ok(img(n))) all = false; load += dt; return all || load > 4; };
  return {
    reset() { mode = ''; after = null; wait = load = 0; }, get on() { return !!mode; }, get mode() { return mode; }, get skill() { return s; },
    // 要离开结算页去打下一趟：有没问过的就先问，问完再走。没有要问的回 false
    before(f) { if (mode) return true; if (!waiting(K.meta())) return false; after = f; show(waiting(K.meta())); return true; },
    draw(dt, hush = false) { T += dt; if (!mode) { const w = hush || QUIET.has(pages.page) || ui.toasting() ? '' : waiting(K.meta()); if (!w) { wait = load = 0; return; } if (!ready(dt) || (wait += dt) < 0.45) return; show(w); }
      t += dt; ui.begin(0); c.fillStyle = 'rgba(8,10,28,.58)'; c.fillRect(0, 0, ui.W, ui.H); const w = min(580, ui.W - max(ui.L, ui.R) * 2 - 8); const h = 256; const x = (ui.W - w) / 2; const y = (ui.H - h) / 2; const u = mode === 'got' || mode === 'ask' || mode === 'pas' || mode === 'hint' ? cl(t / 0.16) : 1; const z = 0.9 + 0.1 * sin((u * PI) / 2); c.save(); c.translate(ui.W / 2, ui.H / 2); c.scale(z, z); c.translate(-ui.W / 2, -ui.H / 2); panel(x, y, w, h); V[mode](x, y, w, h); c.restore(); ui.end(); },
    down: (id, x, y) => ui.down(id, x, y), move: (id, x, y) => ui.move(id, x, y), up: (id) => ui.up(id),
    key(k) { if (k === 'escape') { if (mode === 'done') next(); else if (mode === 'got') know(); else if (mode === 'pas') heard(); else if (mode === 'hint') { K.act({ k: 'skhi' }); close(); } else no(); } else if (k === 'enter' || k === 'j') { if (mode === 'got') know(); else if (mode === 'ask') yes(); else if (mode === 'pas') { if (K.meta().sp > 0) learnIt(); else heard(); } else if (mode === 'done') next(); } },
  };
}
