// 看每日对战、冒险里的大王动起来什么样（2026-12-31，老 Boss 重画）：真的打一场，一格一格录下来，再把每换一张姿势的那一刻排成一张
//   node scripts/mini-test/boss-look.mjs bat meadow | farm | mushroom | snow | orchard | night      （每日对战，各约 20 秒）
//   node scripts/mini-test/boss-look.mjs adv day-10 | fog-10 …                                      （冒险，真的打到大王，约 1 分钟）
//   → out/boss/<bat|adv>_<名字>.mp4、_poses.jpg（换姿势的那几格）、_full.jpg（整屏几张：看血条、名字、头像框挡没挡）；屏幕上打出每张姿势出现几格、伸出画面多少
//   SIZE=360x640 换屏幕；ZOOM=2 拼图放大
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createCanvas } from '@napi-rs/canvas'; import { boot, sleep, testState } from './bg-lib.mjs'; import { film } from '../film.mjs';
const OUT = fileURLToPath(new URL('./out/boss/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true }); const [kind = 'bat', name = 'meadow'] = process.argv.slice(2); const [W, H] = (process.env.SIZE || '390x844').split('x').map(Number); const tag = `${kind}_${name}${process.env.SIZE ? `_${process.env.SIZE}` : ''}`;
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; setTimeout(() => { console.log('✗ 超过 4 分钟，停了'); process.exit(1); }, 240000).unref();
// 记下这一帧大王画在哪儿、画的是哪张
const P = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')); let main = null; let hit = null; const real = new Map(); const base = P.drawImage;
const file = (im) => { let s = im?.src; if (typeof s !== 'string') return ''; if (!real.has(s)) { let r = s; try { r = fs.realpathSync(s); } catch { /* 网址 */ } real.set(s, path.basename(r).split('?')[0]); } return real.get(s); };
P.drawImage = function (im, ...a) { if (main && this.canvas === main) { const f = file(im); if (/^boss_/.test(f)) { const t = this.getTransform(); const d = a.length >= 8 ? a.slice(4) : a.length >= 4 ? a : [a[0], a[1], im.width, im.height]; const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => { const x = d[0] + d[2] * u; const y = d[1] + d[3] * v; return [t.a * x + t.c * y + t.e, t.b * x + t.d * y + t.f]; }); const b = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))]; if (hit && hit.f === f) hit.b = [Math.min(hit.b[0], b[0]), Math.min(hit.b[1], b[1]), Math.max(hit.b[2], b[2]), Math.max(hit.b[3], b[3])]; else hit = { f, b }; } } return base.call(this, im, ...a); };
const st0 = testState(); const m = await boot({ storage: st0, width: W, height: H }); m.$$('.modal-bg').forEach((x) => x.remove()); const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window;
const cv = () => m.$$('canvas.game').at(-1)?._off; let v = null; const poses = []; const count = {}; let last = ''; let n = 0; const full = []; let out = 0; let run = 0;
async function grab() {
  const c = cv(); if (!c) return; const w = c.width - (c.width % 2); const h = c.height - (c.height % 2); v ||= film({ out: `${OUT}${tag}.mp4`, fps: 30, args: ['-vf', `crop=${w}:${h}:0:0`, '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'] });
  const o = createCanvas(c.width, c.height); const g = o.getContext('2d'); g.fillStyle = '#2c4a30'; g.fillRect(0, 0, o.width, o.height); base.call(g, c, 0, 0); await v.add(o.toBuffer('image/jpeg', 90)); n++;
  const q = hit; if (!q) return; const p = q.f.replace(/^boss_[a-z]+_?/, '').replace('.webp', '') || '旧图'; count[p] = (count[p] || 0) + 1; const mx = (q.b[0] + q.b[2]) / 2; const my = q.b[3] - (q.b[3] - q.b[1]) * 0.15; const iw = q.b[2] - q.b[0]; out = Math.max(out, -(q.b[0] + iw * 0.12), q.b[2] - iw * 0.12 - c.width);
  if (p !== last) { run = 0; last = p; } run++; if (run === 1 || run === 6) poses.push({ p, o, mx, my, n }); if (n % 45 === 20) full.push(o);
}
const sheet = () => {
  const Z = 210 * (+process.env.ZOOM || 1); const S = Math.round((cv()?.width || W * 2) * 0.62); const list = poses.slice(0, 84); const cols = 12; const s = createCanvas(cols * (Z + 4), Math.ceil(list.length / cols) * (Z + 26)); const g = s.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, s.width, s.height);
  list.forEach((q, i) => { const x = (i % cols) * (Z + 4); const y = Math.floor(i / cols) * (Z + 26); g.save(); g.beginPath(); g.rect(x, y, Z, Z); g.clip(); base.call(g, q.o, q.mx - S / 2, q.my - S * 0.8, S, S, x, y, Z, Z); g.restore(); g.fillStyle = '#222'; g.font = '16px "PingFang SC"'; g.fillText(`${(q.n / 30).toFixed(1)}s ${q.p}`, x + 4, y + Z + 18); });
  fs.writeFileSync(`${OUT}${tag}_poses.jpg`, s.toBuffer('image/jpeg', 88)); const F = full.slice(0, 10); if (!F.length) return; const fw = 300; const fh = Math.round(fw * F[0].height / F[0].width); const f = createCanvas(F.length * (fw + 4), fh); const k = f.getContext('2d'); F.forEach((o, i) => base.call(k, o, i * (fw + 4), 0, fw, fh)); fs.writeFileSync(`${OUT}${tag}_full.jpg`, f.toBuffer('image/jpeg', 88));
};
try {
  if (kind === 'bat') {
    const S = m.load('web/store.js'); const { runBattle } = m.load('learn/lib/arena.js'); const night = name === 'night'; const map = night ? 'meadow' : name;
    runBattle({ deck: ['corn', 'dragon_fire', 'archmage'], st: { ...S.battleStatus(S.derive()), night, bonusPicks: 0, map }, onEnd() {} }); for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50); const b = win.__battle; const T = win.__battleTest; await sleep(500);
    const go = () => { const st = b.state; if (st.placing) { b.slot(0); return false; } if (st.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); return false; } if (st.paused) { (m.$('[data-a="introok"]') || m.$('.modal-bg .m-x') || m.$('.nq [data-quit]') || m.$('#bt-overlay [data-a="foeok"]'))?.click(); return false; } return true; };
    for (let i = 0; i < 200 && !(go() && b.state.clock > 300); i++) { b.run(33); await sleep(10); }
    // 一路都有人打：只摆前面几棵，残血的大王会走出射程，录不到倒下
    const by = T.slots().map((q, i) => [q.y, i]).sort((x, y) => x[0] - y[0]); by.forEach(([, k], j) => { if (j % 2 === 0) T.put(k, j % 4 ? 'archmage' : 'corn'); }); T.wipe(); b.run(1500); await sleep(300); T.spawn('BOSS'); T.tough(1000); await sleep(400); main = cv();
    let cut = 0; let rage = 0; let gone = 0; let h0 = 0; const boss = () => T.foes().find((q) => q.sz && q.max > 0 && q.max === Math.max(...T.foes().map((x) => x.max)));
    if (!boss()) throw new Error('大王没放出来');
    for (let i = 0; i < 30 * 45 && gone < 60; i++) {
      for (let k = 0; k < 20 && !go(); k++) await sleep(5); hit = null; b.run(33); b.draw(); await grab(); if (i % 10 === 0) await sleep(1); if (i % 60 === 0) T.heal(); const f = boss();
      if (i === 240 && f) h0 = f.hp; if (i === 390 && f) { const dps = Math.max(1, (h0 - f.hp) / 5); T.tough((dps * 7) / f.max); cut = i; } if (cut && !rage && /rage/.test(last)) { rage = i; T.tough(1.8); } if (rage && i === rage + 75) T.tough(0.02); if (/down/.test(last) || (cut && !hit)) gone++;
    }
    ok(!m.errors.length, `没有报错 ${[...new Set(m.errors)].slice(0, 2).join(' | ')}`);
  } else {
    const D = m.load('web/data.js'); const l0 = D.LEVELS.find((l) => l.id === name); m.load('learn/lib/adv-run.js').runLevel(l0, { manual: true, mode: 'normal' }); let tap = 0; let seen = 0; let done = 0; const t0 = Date.now();
    while (Date.now() - t0 < 200000 && done < 45) {
      const t1 = Date.now(); main = cv(); const over = m.$('#adv-overlay'); const all = win.__advTest?.zombies || []; const bz = all.find((z) => z.boss); if (bz) { seen++; if (hit) await grab(); if (bz.dead || /down/.test(last)) done++; } else if (seen) done++; if ((over && !over.hidden) || m.$('.modal-bg')) { if (seen) done += 3; else throw new Error(`大王还没出来就停了：${(m.$('.modal-bg') || over).textContent.slice(0, 80)}`); } hit = null;
      const z = all.filter((q) => !q.dead).sort((a, b) => a.x - b.x).find((q) => q.hp - q.incoming > 0); if (z && Date.now() - tap > (z.boss ? 900 : 220)) { tap = Date.now(); const ph = z.boss ? z.phases[Math.min(z.phases.length - 1, Math.floor((1 - z.hp / z.maxHp) * z.phases.length))] : z.mv; const any = D.LEVELS.find((l) => l.id === name).moves[0]; /* 有的大王做哪个动作都打得到 */ await m.tap(`[data-move="${(z.shield > 0 ? z.shieldMove : ph) || any}"]`); }
      await sleep(Math.max(2, 33 - (Date.now() - t1)));
    }
    ok(seen > 0, `见到大王 ${seen} 格`); ok(!m.errors.length, `没有报错 ${[...new Set(m.errors)].slice(0, 2).join(' | ')}`);
  }
  sheet(); if (v) await v.end(); console.log(`  ${tag}：${n} 格；${Object.entries(count).map(([k, c]) => `${k} ${c}`).join('，')}；最多伸出画面 ${Math.round(Math.max(0, out) / 2)} 像素`); ok(!count['旧图'], '没有画到旧图');
} catch (e) { ok(false, `中断：${e.stack.split('\n').slice(0, 4).join(' ')}`); }
m.end(); process.exit(bad ? 1 : 0);
