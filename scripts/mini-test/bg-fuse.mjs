// 实验室：node scripts/mini-test/bg-fuse.mjs（约 45 秒）。真的放植物、开锅，把每种结果走一遍，看弹框写的和记下来的对不对得上；
// 再把四种成功的揭晓（普通、秘境、双生、闪光）各播一遍，看先后顺序、图齐不齐、能不能关
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  m.load('dom/globals.js').window.location.search = '?nosync';
  const S = m.load('web/store.js'); const { PLANTS, FUSIONS, HIDDEN_PLANTS } = m.load('web/data.js'); const L = m.load('learn/lib/lab.js');
  const wait = async (f, ms = 9000) => { for (let t = 0; t < ms; t += 50) { if (f()) return true; await sleep(50); } return false; };
  const tap = async (q, w = 200) => { await m.tap(q); await sleep(w); };
  const pops = async () => { for (let i = 0; i < 8; i++) { const b = [...m.$$('.modal-bg')].pop(); if (!b) return; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(420); } };
  const txt = (q) => m.$(q)?.textContent.replace(/\s+/g, ' ').trim() || ''; const sel = () => m.$$('.lbr-slot.on').length;
  const add = (o) => S.addEvent({ label: '自测', sun: 0, ...o }); const own = (k) => S.derive().unlockedPlants.has(k);
  const have = (k) => { if (!own(k)) add({ type: 'lab_try', a: k, b: k, found: k, hidden: true, grow: true, cost: {} }); };
  const clear = async () => { for (let i = 0; i < 3 && sel(); i++) await tap('.lbr-slot.on', 120); };
  const put = async (...ks) => { await clear(); await tap('[data-tfam="all"]', 120); for (const k of ks) await tap(`[data-tpk="${k}"]`, 150); };
  // 开锅，等到弹框露出来；fast：一路点锅
  const shown = () => !!m.$('.lr-modal .lr-btns') && !m.$('.lr.wait') && !m.$('.brw');
  const go = async (fast) => { await tap('[data-labgo]', 60); for (let i = 0; fast && i < 40 && m.$('.brw') && !m.$('.lr-modal'); i++) { await m.tap('.brw'); await sleep(120); } return wait(shown); };
  const lr = (i) => tap(`[data-lr="${i}"]`, 480);
  await sleep(600); await pops();
  const nav = m.doc.createElement('button'); nav.dataset.go = 'plants:lab'; m.$('#view').append(nav); await m.tap(nav); ok(await wait(() => m.$('.lbr-tray')), '进坩埚房'); await pops();
  const seeds = () => ({ ...S.derive().seeds }); const same = (x, y) => JSON.stringify(x) === JSON.stringify(y); let d = S.derive();
  for (const k of ['cherry', 'fire_pea', 'nut', 'sunflower']) have(k); add({ type: 'lv_reward', from: 2, to: 3, seeds: { pea: 300, nut: 300, sunflower: 300, broom: 300, star: 300 } }); await sleep(500); await pops(); d = S.derive();
  // 挑一对不会成的、一张没发现的配方、一株没探索的秘境
  const mine = Object.keys(PLANTS).filter(own); let miss = null;
  for (const a of mine) for (const c of mine) if (!miss && a < c && !S.recipeOf(a, c) && !S.hiddenOf(a, c) && !d.lab.tried.has([a, c].sort().join('|'))) miss = [a, c];
  const f = FUSIONS.find((x) => !own(x.result) && !d.lab.known.has(x.result)); const h = HIDDEN_PLANTS.find((x) => !x.duo && x.need.length === 2 && !own(x.key));
  // ---------- 空的、只有一株 ----------
  await clear(); ok(/先放两株/.test(txt('[data-labgo]')) && !m.$('.lbr-heat'), '空着：写「先放两株植物」'); await tap('[data-labgo]'); ok(!m.$('.brw') && !m.$('.lr-modal'), '空着点了不开锅');
  await put(miss[0]); ok(sel() === 1 && /再放一株/.test(txt('[data-labgo]')), '点一张卡：跳上底座'); await tap(`[data-tpk="${miss[0]}"]`); ok(sel() === 0, '再点一下：拿回来');
  // ---------- 没成功 ----------
  await put(...miss); ok(!!m.$('.lbr-heat'), `温度：${txt('.lbr-heat')}`); let s0 = seeds(); const w0 = d.lab.wild; const cost = S.labTryCost(...miss); const t0 = Date.now();
  ok(await go(), `没成功也弹框：${txt('.lr h3')}（没人点，${((Date.now() - t0) / 1000).toFixed(1)} 秒）`); let s1 = seeds(); d = S.derive();
  ok(Object.entries(cost).every(([k, n]) => s0[k] - s1[k] === n && txt('.lr-two').includes(`−${n}`)), `写的花费和真花的一样：${txt('.lr-two')}`); ok(d.lab.wild > w0 && txt('.lr-two').includes(`+${d.lab.wild - w0}`), '写的万能碎片和真拿到的一样');
  await lr(1); ok(!m.$('.lr-modal') && sel() < 2, `「换一株再试」：台上留 ${sel()} 株放对的`);
  await put(...miss); ok(/试过/.test(txt('.lbr-heat')), '同一组再放上去：提醒试过了'); await put(miss[0]); ok(/试过了/.test(txt(`[data-tpk="${miss[1]}"]`)), '植物盘里标出「试过了」');
  // ---------- 发现配方 → 马上融合 ----------
  for (const k of [...f.need, ...h.need]) have(k); await sleep(500); await pops(); await put(...f.need); ok(/很烫/.test(txt('.lbr-heat')), '正好是配方：只说很烫，不剧透'); s0 = seeds();
  ok(await go(true) && /发现新配方/.test(txt('.lr h3')), `一路点锅：${txt('.lr h3')}`); ok(same(s0, seeds()) && !own(f.result), '还没点融合，种子没动'); await lr(1);
  ok(await wait(() => m.$('.k-win') && !m.$('.lr.wait')) && own(f.result), `马上融合：${txt('.lr-name')}`); s1 = seeds(); ok(Object.entries(f.cost).every(([k, n]) => s0[k] - s1[k] === n && txt('.lr-two').includes(`−${n}`)), `花费对得上：${txt('.lr-two')}`);
  await sleep(80); await lr(0); await pops(); ok(sel() === 0, '「再融合一株」：底座清空');
  await put(...f.need); ok(/已经有它/.test(txt('.lbr-heat')), '再放同一对：已经有它了'); s0 = seeds(); await tap('[data-labgo]', 300); ok(!!m.$('.lr.k-own') && same(s0, seeds()), '不开锅、不花种子，直接说有了'); await lr(0); ok(sel() === 1, '「换一株」：留下第一株');
  // ---------- 秘境 ----------
  await put(...h.need); ok(/很烫/.test(txt('.lbr-heat')), '秘境的一对：也是很烫'); ok(await go(true) && own(h.key) && !!m.$('.fx2.k-secret'), `秘境：${txt('.lr-name')}`); await sleep(80); await lr(0); await pops();
  // ---------- 种子不够 ----------
  add({ type: 'lab_try', a: 'pea', b: 'pea', cost: seeds(), wild: 0, insp: 0 }); d = S.derive();
  const mm = Object.keys(PLANTS).find((k) => own(k) && k !== miss[0] && !S.recipeOf(miss[0], k) && !S.hiddenOf(miss[0], k) && !d.lab.tried.has([miss[0], k].sort().join('|')));
  await put(miss[0], mm); ok(/种子不够/.test(txt('[data-labgo]')), '没种子：按钮写「种子不够」'); await tap('[data-labgo]', 300); ok(/还差/.test(txt('.lr-two')) && !m.$('.brw'), `弹框写清还差几颗：${txt('.lr-two')}`);
  await lr(1); await sleep(300); ok(!m.$('.lbr') && !!m.$('.sub-top'), `「去攒种子」：到了「${txt('.sub-top b')}」`);
  // ---------- 四种揭晓 ----------
  for (const [n, o, need] of [['普通', { ks: ['fire_pea', 'ice_pea'], key: 'steam_pea' }, []], ['秘境', { ks: ['frost_nut', 'love_flower'], key: 'bunny_grass', kind: 'secret' }, ['.fx2-egg1', '.fx2-egg2']],
    ['双生', { ks: ['fire_pea', 'frost_nut'], key: 'duo_lychee', kind: 'duo' }, ['.fx2-boom.l', '.fx2-boom.r', '.fx2-half.l', '.fx2-half.r']], ['闪光', { ks: ['star_dragon', 'crystal_shroom', 'frost_nut'], key: 'ice_dragon', kind: 'shiny' }, ['.fx2-aura', '.fx2-stars', '.fx2-stamp']]]) {
    L.playReveal({ ...o, skip: true }); await sleep(20); const box = m.$('.fx2'); const seen = []; ok(!!box && need.every((s) => m.$(s)), `${n}：自己的图都在`);
    for (let i = 0; i < 110 && m.$('.lr.wait'); i++) { for (const c of ['popped', 'crack', 'rise', 'lit']) if (box.classList.contains(c) && !seen.includes(c)) seen.push(c); await sleep(40); }
    ok(seen.join() === (n === '秘境' ? 'popped,crack,rise,lit' : 'popped,rise,lit'), `${n}：顺序 ${seen.join(' → ')}`); await sleep(80); await lr(0); ok(!m.$('.fx2'), `${n}：点了能关掉`);
  }
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
