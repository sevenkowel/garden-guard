// 新地下城：脚打不打滑（12-27，1 秒）：node scripts/mini-test/dun-gait.mjs。每个人按几种速度走，量踩住地的那只脚在地上挪了多少（腿长的百分之几）、一秒几步
globalThis.document = { createElement: () => ({ getContext: () => ({}) }) }; const { makeRig } = await import('../../public/js/dun/rig.js'); let bad = 0;
for (const [id, h, vs, calm] of [['sword', 118, [112, 225, 279]], ['sword', 118, [104, 172], 1], /* 最后一个 1：镇上走路 */ ['grunt', 97, [60, 120]], ['stump', 124, [50, 90]], ['shaman', 120, [50, 90]], ['boss', 246, [70, 130]]]) for (const v of vs) {
  const r = makeRig(id, h); let x = 0; const dt = 1 / 120; let old = null; let slip = 0; let n = 0; let low = 9e9; let hi = -9e9; let ph0 = 0;
  for (let i = 0; i < 600; i++) { x += v * dt; const J = r.step(dt, { x, y: 0, z: 0, face: 1, act: '', t: 0, mv: v * dt, calm }); if (i === 240) ph0 = r.ph; if (i < 240) continue; low = Math.min(low, J.hip[1]); hi = Math.max(hi, J.hip[1]); const q = ((r.ph % 1) + 1) % 1; const fx = x + J.footA[0]; const plant = q > 0.06 && q < 0.2; if (plant && old != null) { slip += Math.abs(fx - old); n += v * dt; } old = plant ? fx : null; }
  const p = slip / n; const st = ((r.ph - ph0) / 3) * 2; const ok = p < 0.22; if (!ok) bad++; console.log(ok ? '✓' : '✗', calm ? '镇上' : '', id, `速度 ${v}：踩住的脚滑了 ${(p * 100).toFixed(0)}%，一秒 ${st.toFixed(1)} 步，身子一起一伏 ${(hi - low).toFixed(1)}`);
} process.exit(bad ? 1 : 0);
