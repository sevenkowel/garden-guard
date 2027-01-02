// 大王自测「会」那一段共用：让大王真的打不死，再记下它停在哪个状态最久（2027-01-02，TAI-120）
//   以前只是每一格开头把血托回三成半。格斗家 60 级在破绽里大招暴击，一下三百五十多万，一格里就打穿了：大王正常倒下，假人不知道已经赢了，还接着按，看着像「停住 34 秒」
//   现在一格里照样能掉到很低（该生气就生气，和以前一样），只是不会到 0
export const sturdy = (b, max = 1e7) => { let v = max; b.max = max; Object.defineProperty(b, 'hp', { configurable: true, enumerable: true, get: () => v, set: (x) => { v = Math.max(x, b.max * 0.01); } }); };
// 每一格叫一次 tick()；long 是同一个状态最多连着几格；say() 写成一句话：停在哪、几秒、那时候主角在干什么
//   只数大王自己在走的格（on）：放大招时它是定住的、打中那一下全场停一停，都不算，另外写出来有多少。以前全算，假人在一回里连放四五次大招就凑过了 30 秒，报成「停住」，重跑又过了（2027-01-02，雪山大毛怪）
//   「主角 站着」说的只是最后那一格，不是一直站着：按了几下招看前面的「放了几个招」
export const watch = (g, b) => { let was = null; let n = 0; let off = 0; let i = 0; let T0 = g.T; let at = ''; const W = { long: 0, on: 1,
  tick: () => { const h = g.h; i++; const ice = h.act === 'ult' && h.t < (g.ult?.thaw || g.ult?.boom || 0); W.on = g.T !== T0 && g.dt > 0 && !ice ? 1 : 0; T0 = g.T; if (b.st !== was) { n = 0; off = 0; } else if (W.on) n++; else off++; was = b.st; if (n > W.long) { W.long = n; at = `大王 ${[b.st, b.act !== b.st && b.act, b.jp].filter(Boolean).join(' ')}，最后那一格主角 ${h.act || '站着'}${h.hp <= 0 ? '（倒下了）' : ''}，相距 ${Math.round(Math.abs(b.x - h.x))}，地上 ${g.zones.length} 样${g.st === 'fight' ? '' : `，这一局已经是 ${g.st}`}，另有 ${(off / 60).toFixed(1)} 秒被大招、打中停顿定住，到第 ${(i / 60).toFixed(0)} 秒`; } },
  say: () => `停得最久 ${(W.long / 60).toFixed(1)} 秒（${at}）` }; return W; };
