// 大王自测「会」那一段共用：让大王真的打不死，再记下它停在哪个状态最久（2027-01-02，TAI-120）
//   以前只是每一格开头把血托回三成半。格斗家 60 级在破绽里大招暴击，一下三百五十多万，一格里就打穿了：大王正常倒下，假人不知道已经赢了，还接着按，看着像「停住 34 秒」
//   现在一格里照样能掉到很低（该生气就生气，和以前一样），只是不会到 0
export const sturdy = (b, max = 1e7) => { let v = max; b.max = max; Object.defineProperty(b, 'hp', { configurable: true, enumerable: true, get: () => v, set: (x) => { v = Math.max(x, b.max * 0.01); } }); };
// 每一格叫一次 tick()；long 是同一个状态最多连着几格；say() 写成一句话：停在哪、几秒、那时候主角在干什么
export const watch = (g, b) => { let was = null; let n = 0; let i = 0; let at = ''; const W = { long: 0,
  tick: () => { const h = g.h; i++; n = b.st === was ? n + 1 : 0; was = b.st; if (n > W.long) { W.long = n; at = `大王 ${[b.st, b.act !== b.st && b.act, b.jp].filter(Boolean).join(' ')}，主角 ${h.act || '站着'}${h.hp <= 0 ? '（倒下了）' : ''}，相距 ${Math.round(Math.abs(b.x - h.x))}，地上 ${g.zones.length} 样${g.st === 'fight' ? '' : `，这一局已经是 ${g.st}`}，到第 ${(i / 60).toFixed(0)} 秒`; } },
  say: () => `停得最久 ${(W.long / 60).toFixed(1)} 秒（${at}）` }; return W; };
