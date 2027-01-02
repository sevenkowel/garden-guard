// 神话武器（TAI-125，还没进游戏）会不会让王者变容易：王者「王的大厅」里，同一串种子，拿史诗、拿神话各打几十局，只算数
//   node scripts/sim-dun-myth.mjs [职业 sword|fist|gun] [几局] [假人弱多少，越大越弱]
// 神话两种给法：攻击照史诗（1.32 倍、2 个孔）、攻击照王冠（1.45 倍、3 个孔，一身打多疼约多 3.4%）；功能是设计稿里的两个
const [, , cls = 'sword', N = '40', E = '2.4'] = process.argv;
process.env.CLS = cls; process.argv.length = 2; process.argv[1] = 'x';
const { play, statAt } = await import('./sim-dun.mjs');
const { ITEMS } = await import('../public/js/dun/items.js');
const MY = {
  sword: { katana: ['晨光太刀', [['a4wave', 120], ['comboAspd', 9]]], great: ['晨门巨剑', [['execute', 8], ['stunHit', 6]]], mace: ['灯塔大锤', [['landWave', 160], ['bolt', 5]]], ext: ['启明光剑', [['hitCd', 4], ['skillEcho', 11]]] },
  fist: { katana: ['朝阳拳套', [['burn', 8], ['comboAspd', 10]]], great: ['破雾臂铠', [['shieldBrk', 180], ['stunHit', 7]]], mace: ['风车旋棍', [['hitCd', 4], ['airDmg', 15]]], ext: ['金羽手爪', [['dodgeThrust', 100], ['perfCrit', 5]]] },
  gun: { katana: ['晨星左轮', [['bolt', 5], ['roomCritD', 6]]], great: ['望海步枪', [['firstHit', 70], ['execute', 8]]], mace: ['日出手炮', [['burn', 9], ['landWave', 120]]], ext: ['双雁连弩', [['airDmg', 18], ['freezeP', 3]]] },
};
const BASE = [['bolt', 6]]; // 别的装备带的一点功能，几边一样
const all = {};
for (const k of ['katana', 'great', 'mace', 'ext']) {
  const epic = ITEMS[`z_${k}`].proc.map(([a, v]) => [a, v * 1.5]);
  for (const [n, up, pr] of [['史诗', 1, epic], ['神话照史诗', 1, MY[cls][k][1]], ['神话照王冠', 1.034, MY[cls][k][1]]]) {
    let win = 0; let t = 0; let hp = 0;
    for (let i = 0; i < +N; i++) {
      const s = statAt(60); s.wtype = k; s.atk = Math.round(s.atk * up); s.procs = [...BASE, ...pr];
      const g = play({ seed: i * 97 + 5, dun: 'z3', diff: 2, stat: s, easy: +E, cls }).g;
      win += g.win ? 1 : 0; t += g.s.time; hp += g.s.taken / g.h.max;
    }
    const a = all[n] ||= { win: 0, t: 0, hp: 0 }; a.win += win; a.t += t; a.hp += hp;
    console.log(`${cls} 弱${E} ${MY[cls][k][0]} ${n}：赢 ${win}/${N}，平均 ${(t / N).toFixed(0)} 秒，掉血 ${(hp / N * 100).toFixed(0)}%`);
  }
}
for (const [n, a] of Object.entries(all)) console.log(`${cls} 弱${E} 四种合计 ${n}：赢 ${(a.win / N / 4 * 100).toFixed(0)}%，平均 ${(a.t / N / 4).toFixed(0)} 秒，掉血 ${(a.hp / N / 4 * 100).toFixed(0)}%`);
process.exit(0);
