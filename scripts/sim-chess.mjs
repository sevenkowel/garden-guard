// 棋局难度模拟：node scripts/sim-chess.mjs [怪硬多少，不写用游戏里的] [几毫秒点一次大招]。旧 = 只看不动手；要调改 chesscore.js 的 HAND
const mem={};globalThis.location={search:'?nosync',href:'http://x/',hostname:'x'};globalThis.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v},removeItem:k=>{delete mem[k]}};globalThis.window=globalThis;globalThis.document={addEventListener(){},querySelector:()=>null,createElement:()=>({style:{},append(){},setAttribute(){},getContext:()=>null}),documentElement:{style:{}},body:{dataset:{}}};globalThis.addEventListener=()=>{};globalThis.Image=class{};
import * as C from '../public/js/learn/chesscore.js';
const { PLANT_ART } = await import('../public/js/art.js'); const { PLANTS } = await import('../public/js/data.js'); const { elementsOf, deckInfo } = await import('../public/js/traits.js');
const pool = Object.keys(PLANTS).slice(0, 30); const body = (k) => (C.CROLE[PLANT_ART[k]?.body] ? PLANT_ART[k].body : 'pea');
const spec = (k) => ({ key: k, tier: C.TIER_OF[PLANTS[k]?.rarity] || 1, body: body(k), els: elementsOf(k).filter((e) => e !== 'none'), ep: 1, lvPct: 0.1 });
const bonds = (keys, emb = {}) => { const st = C.bondState(deckInfo(keys), emb); return { lv: C.bondLevels(st), fam: new Set(), state: st }; };
const slow = +process.argv[3] || 600; const K = +process.argv[2] || 0; for (const mode of ['旧', '不点', '会点']) { let w = 0; let ms = 0; let n = 0; const by = Array(9).fill(0); const N = 150;
  for (let i = 0; i < N; i++) { const g = new C.Game({ pool, featured: [], specOf: spec, bondsOf: bonds }); while (!g.over) { C.aiTurn(g); const r0 = g.round; const f = g.opponent(); const b = g.fight(f);
    if (mode !== '旧') { b.handPlay(K || undefined); }
    while (!b.over) { b.step(100); b.events.length = 0; if (mode === '会点' && b.t % slow === 0) { const u = b.units.find((v) => !v.zombie && !v.dead && v.mana >= 100); if (u) b.tapUlt(u.id); if (b.t === 3000) { const z = b.units.find((v) => v.side && !v.dead); if (z) b.help('bolt', z.x, z.y); } if (b.t === 6000) b.help('water'); } }
    const r = b.result(); if (r.win) { w++; by[r0 - 1]++; } ms += b.t; n++; g.endRound(r); } }
  console.log(mode, '平均胜场', (w / N).toFixed(1), '一场', (ms / n / 1000).toFixed(1), '秒', by.map((x) => Math.round((x / N) * 100)).join(' ')); }
