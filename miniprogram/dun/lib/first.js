// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 第一次进雾海传说（TAI-110）：先选人（shops.js 的 P.cls，带 first）→ 四步图，一步一张大图 → 镇上指着船长，走到了就收掉
//   记号只有一个 how_dun（store.js 的 markGuide，和别的「怎么玩」同一种，只记在这台设备上）：四步看完才记。走到哪一步另外存在本机（gate.js 的 first），中途退出下次从没看完的那步接着；都不进存档
//   打过的老存档不弹。设置里重看是网页弹框（learn/howto.js 的 dun），字和图是同一份（js/dun-how.js）
import { DUN_HOW, DUN_SAY, dunPic } from '../../web/dun-how.js'; import { VOICED } from './talk-voice.js'; import { playVoice, preloadVoice, stopVoice } from '../../web/platform.js'; import { soundPrefs, duck } from '../../web/sound.js'; import { cl, GOLD } from './ui.js'; import { makePlain, DARK } from './plain.js';
const { min, max, sin, abs, PI, round } = Math; const INK = '#5c3514'; const PAPER = '#fff6de';
// 三个职业各自怎么打，两小行
export const WAY = { sword: ['冲进怪堆', '一剑扫倒一片'], fist: ['贴身连打', '抓起来就摔'], gun: ['站得远远的', '一直开枪'] };
export function makeFirst({ K, ui, pages, c, ok, npc }) {
  const F = K.first; const st = K.st; const pl = makePlain(K, ui); let s = F?.at() || null; let t = 0; let T = 0; let a = 0; let box = null; let told = -1; let hi = false; // s：{ s: 'pick' | 'how' | 'go', n }，空的就是不用管
  const pic = (n) => st.img(dunPic(K.cls?.() || 'sword', n + 1)); const pics = () => [0, 1, 2, 3].map((n) => dunPic(K.cls?.() || 'sword', n + 1));
  // 读出来：翻页、走开就停掉上一句；关了声音不出声
  const mp3 = (k) => `/sprites/voice/dun/${k}.mp3`; let due = null; const hush = () => { due = null; stopVoice(); }; const say = (k) => { hush(); if (!VOICED.includes(k) || soundPrefs().sfx === false) return; playVoice(mp3(k)); duck(0.4, 3200); }; const later = (k, s9 = 0.35) => { hush(); due = [k, s9]; };
  const set = (v) => { s = v; t = 0; F.set(v); }; const pick = () => { preloadVoice(VOICED.filter((k) => DUN_SAY[k]).map(mp3)); pages.open('cls', { first: 1 }); later(`how_${K.cls?.() || 'sword'}`, 0.9); };
  const next = () => { K.snd?.('tap'); ui.drop(); if (s.n < 3) set({ s: 'how', n: s.n + 1 }); else { hush(); F.done(); set({ s: 'go' }); } };
  const back = () => { K.snd?.('tap'); ui.drop(); if (s.n > 0) set({ s: 'how', n: s.n - 1 }); else { told = -1; set({ s: 'pick' }); pick(); } };
  return {
    get how() { return s?.s === 'how'; }, get go() { return s?.s === 'go'; }, get s() { return s; }, next, back, hush,
    // 选人页：点谁就读谁的那句；each 每帧叫一次，到点了才读
    hear(k) { say(`how_${k}`); }, each(dt) { if (due && (due[1] -= dt) <= 0) say(due[0]); },
    // 进镇子的时候叫：还没选人就先到选人页
    enter() { s = F?.at() || null; t = 0; told = -1; if (s?.s === 'pick') { pick(); return true; } return false; },
    picked() { hush(); set({ s: 'how', n: 0 }); pages.close(); st.fresh?.('dun', { title: '怎么玩', sub: '看四张图就会', after: 500, need: pics() }); },
    look: () => box, // 自测：图到没到，图、字、按钮隔多远，最小的字在屏幕上多大
    // 走到船长跟前、打开了地图：指引收掉
    // 指着船长的时候，离 TA 一步多就算走到了（平常要 74）：站到 TA 身边箭头还在，孩子会以为没走对。走开了再回到平常
    reach: (d) => { if (s?.s === 'go') return d < 130 ? 0 : d; if (!hi) return d; if (d > 130) hi = false; return d < 130 ? min(d, 73) : d; },
    end() { if (s?.s === 'go') { s = null; F.set(null); } },
    met() { if (s?.s !== 'go') return ''; hi = true; this.end(); say('captain_go'); return DUN_SAY.captain_go; },
    draw(dt) {
      if (s?.s !== 'how') return; t += dt; T += dt; if (told !== s.n && ok(pic(s.n)) && t > 0.15) { told = s.n; later(`how_${s.n + 1}`, 0.15); } this.each(dt); ui.flat = true; ui.begin(dt, 0); const W = ui.W; const H = ui.H; const [name, words] = DUN_HOW.steps[s.n]; ui.hit(0, 0, W, H, () => {}, 'hbg'); c.fillStyle = 'rgba(13,15,23,.72)'; c.fillRect(0, 0, W, H);
      const { ax } = pl.col(); const x = max(10, ui.L); const y = 10; const w = ax - 12 - x; const hh = H - 20; const p = 14; const tw = max(138, w * 0.25); const tall = w < hh * 1.35; /* 平板的卡片方，图放上面、字放下面，图才大；手机是左图右字 */ const pw = tall ? min(w - p * 2, (hh - p - 150) * 1.5) : min(w - tw - p * 3, (hh - p * 2) * 1.5); const ph = pw / 1.5; const px = tall ? x + (w - pw) / 2 : x + p; const py = tall ? y + p + (hh - p - 150 - ph) / 2 : y + (hh - ph) / 2;
      c.fillStyle = 'rgba(0,0,0,.35)'; ui.rr(x, y + 4, w, hh, 18); c.fill(); ui.rr(x, y, w, hh, 18); c.fillStyle = PAPER; c.fill(); c.strokeStyle = '#6e4a1a'; c.lineWidth = 3; c.stroke(); ui.hit(x, y, w, hh, next, `hcard${s.n}`); /* 点卡片哪儿都算下一步；每一步名字不同，连点两下不会跳过一步 */
      // 图
      const i = pic(s.n); c.save(); ui.rr(px, py, pw, ph, 12); c.clip(); c.fillStyle = '#e8d9b4'; c.fillRect(px, py, pw, ph); if (ok(i)) { const u = cl(t / 0.18); c.globalAlpha = s.n || t > 0.18 ? 0.35 + 0.65 * u : 1; c.drawImage(i, px, py, pw, ph); } c.restore(); ui.rr(px, py, pw, ph, 12); c.strokeStyle = 'rgba(92,53,20,.55)'; c.lineWidth = 2; c.stroke();
      // 字：圆号、一个词、一句短话、走到第几步
      const l = tall ? [words.replace('|', '')] : words.replace('，', '').split('|'); const cw = tall ? w - p * 2 : w - p * 3 - pw; const mx = tall ? x + w / 2 : x + p * 2 + pw + cw / 2; const cy = y + hh / 2; const nw = ui.wide(name, 42, 900); const by = py + ph; /* 圆号、词、第一行字、点点各放哪儿 */ const [nx, ny, wx, wy, ly, oy] = tall ? [mx - nw / 2 - 8, by + 38, mx + 23, by + 39, by + 88, by + 126] : [mx, cy - 104, mx, cy - 48, cy + 8, cy + 112];
      c.fillStyle = '#6b3a1c'; c.beginPath(); c.arc(nx, ny, 23, 0, 7); c.fill(); ui.tx(`${s.n + 1}`, nx, ny + 1, 26, '#ffffff', 'center', 900); ui.fit(name, wx, wy, cw, 42, INK, 'center', 900); l.forEach((q, j) => ui.fit(q, mx, ly + j * 38, cw, 28, '#74553a', 'center', 900));
      for (let j = 0; j < 4; j++) { c.fillStyle = j === s.n ? '#dcab4c' : j < s.n ? '#a8824a' : 'rgba(116,85,58,.28)'; c.beginPath(); c.arc(mx + (j - 1.5) * 22, oy, j === s.n ? 7 : 5, 0, 7); c.fill(); }
      const near = max(...[name, ...l].map((q, j) => ui.wide(q, j ? 28 : 42, 900))); box = { ok: ok(i), gap: round(min(cw - min(near, cw) + p, ax - (x + w))), small: round(28 * ui.px / min(2, globalThis.devicePixelRatio || 1) * 10) / 10 };
      pl.ops([[s.n < 3 ? '下一步' : '去镇上', next, { main: 1 }], [s.n ? '上一步' : '重新选人', back]]); ui.end(); ui.flat = false;
    },
    // 镇上的指引：船长头上一个大箭头，地上一串箭头从脚边指过去；船长还在画面外，就在那一边的屏幕边上指
    guide(dt, { sx, sy, h, top }) {
      if (s?.s !== 'go') return; T += dt; const X = sx(npc.at); const L = ui.L + 30; const R = ui.W - ui.R - 30; const seen = X > 12 && X < ui.W - 12; /* 人露出来一半也算看得见，箭头站在头上，别盖住脸和名字 */ const far = npc.at - h.x; a = min(1, a + dt * 3); const d = far > 0 ? 1 : -1; c.save(); c.globalAlpha = a; c.lineJoin = 'round'; c.lineCap = 'round';
      const y0 = min(sy(h.y) + 4, 278); /* 底下那排按钮上面，别钻到按钮底下 */ const n = 7; for (let i = 0; i < n; i++) { const q = 62 + i * 34; if (q > abs(far) - 50) break; const px = sx(h.x) + d * q; if (px < 8 || px > ui.W - 8) break; const k = 0.28 + 0.72 * max(0, sin((T * 1.5 - i / n) * PI * 2)); c.globalAlpha = a * k; c.beginPath(); c.moveTo(px - d * 6, y0 - 9); c.lineTo(px + d * 7, y0); c.lineTo(px - d * 6, y0 + 9); c.strokeStyle = 'rgba(60,34,10,.8)'; c.lineWidth = 9; c.stroke(); c.strokeStyle = GOLD; c.lineWidth = 5; c.stroke(); }
      c.globalAlpha = a; const on = seen; const b = abs(sin(T * 3.4)) * 9; const ay = top - 30 - b; c.translate(on ? cl(X, L, R) : X <= L ? L - 4 + b : R + 4 - b, on ? ay : 168); c.rotate(on ? 0 : X <= L ? PI / 2 : -PI / 2); c.beginPath(); c.moveTo(-11, -44); c.lineTo(11, -44); c.lineTo(11, -18); c.lineTo(27, -18); c.lineTo(0, 12); c.lineTo(-27, -18); c.lineTo(-11, -18); c.closePath(); c.strokeStyle = '#5a2c08'; c.lineWidth = 7; c.stroke(); c.fillStyle = '#ffcf3f'; c.fill(); c.strokeStyle = '#fff3c4'; c.lineWidth = 2; c.stroke(); c.restore();
      const word = '去找船长'; const w = ui.wide(word, 17, 900) + 26; const ax = on ? cl(X, L, R) : X <= L ? L : R + 4; const wx = ax - 42 - w > ui.L ? ax - 36 - w / 2 : ax + 36 + w / 2; /* 字在箭头左边，左边放不下就放右边 */ const wy = on ? top - 46 : 168; c.globalAlpha = a; pl.tag(word, wx, wy, { h: 28, z: 17, w, fill: `rgba(${DARK},.9)`, col: GOLD, line: 'rgba(255,255,255,.3)' }); c.globalAlpha = 1;
    },
    down(id, x, y) { ui.down(id, x, y); }, move(id, x, y) { ui.move(id, x, y); }, up(id) { ui.up(id); }, key(k) { if (k === 'escape') back(); else if (k === 'j' || k === 'enter' || k === ' ' || k === 'arrowright') next(); else if (k === 'arrowleft') back(); },
  };
}
