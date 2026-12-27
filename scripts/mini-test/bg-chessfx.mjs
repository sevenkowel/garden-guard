// 棋局技能大小：node scripts/mini-test/bg-chessfx.mjs（约 15 秒）。每种大招、浇水、落雷各放一遍，量最大占几格，截图拼在 out/bg-chessfx.jpg
import { boot, sleep, testState } from './bg-lib.mjs'; import { writeFileSync, unlinkSync } from 'node:fs'; import { createCanvas, loadImage } from '@napi-rs/canvas'; import { fileURLToPath } from 'node:url';
const OUT = fileURLToPath(new URL('./out/', import.meta.url)); let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const NAME = { shot: '连发', bounce: '弹跳', splash: '落地爆炸', area: '震一圈', tank: '护盾', heal: '回血', stun: '踩晕', water: '浇水', bolt: '落雷' };
const WIDE = ['splash', 'area', 'stun', 'bolt']; // 真的打一圈（九格），最多三格；别的最多一格半
const m = await boot({ storage: testState() }); const shots = [];
try {
  const w = m.load('dom/globals.js').window; w.location.search = '?nosync'; m.load('learn/lib/chess.js').openChess(() => {});
  for (let i = 0; i < 60 && !w.__chess; i++) await sleep(80);
  const Q = w.__chess; const g = Q.game; g.augChoices = null; g.round = 4; g.lv = 8;
  g.units = g.pool.slice(0, 3).map((k, i) => ({ uid: 900 + i, key: k, star: 2, tier: 1, x: i + 1, y: i === 1 ? 4 : 6 }));
  Q.next(); Q.draw(); await sleep(200); await m.tap('[data-cx="fight"]'); for (let i = 0; i < 80 && !(Q.board && Q.board.t >= 300); i++) await sleep(80);
  const b = Q.board; const c = m.$('.chs-war canvas'); for (const u of b.units) { u.hp *= 50; u.maxHp *= 50; } const U = b.units.find((u) => !u.side);
  for (const k of Object.keys(NAME)) {
    for (const u of b.units) { u.mana = 0; u.last = b.t + 60000; } await sleep(900); Q.war.fxBig(true);
    const f = b.nearestFoe(U); if (k === 'water' || k === 'bolt') { b.helped = {}; b.help(k, f.x, f.y); } else { const old = U.kind; U.kind = k; b.skill(U, f); U.kind = old; }
    await sleep(k === 'splash' || k === 'water' ? 430 : 230); const p = `${OUT}bg-cfx-${k}.jpg`; m.shot(c, p); shots.push([k, p]); await sleep(300);
    const big = Q.war.fxBig(); const top = WIDE.includes(k) ? 3.2 : 1.8; ok(big > 0.3 && big <= top, `${NAME[k]}：最大 ${big.toFixed(1)} 格（不超过 ${top}）`);
  }
  const im = await Promise.all(shots.map(([, p]) => loadImage(p))); const W = 300; const H = Math.round((im[0].height * W) / im[0].width); const o = createCanvas(W * 5, (H + 24) * 2); const x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.fillStyle = '#000'; x.font = '18px sans-serif';
  im.forEach((p, i) => { const X = (i % 5) * W; const Y = Math.floor(i / 5) * (H + 24); x.fillText(`${shots[i][0]}`, X + 6, Y + 18); x.drawImage(p, X, Y + 24, W - 4, H); }); writeFileSync(`${OUT}bg-chessfx.jpg`, o.toBuffer('image/jpeg')); shots.forEach(([, p]) => unlinkSync(p));
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
