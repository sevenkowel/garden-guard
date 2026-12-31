// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, location, navigator, localStorage, confirm, fetch, performance } from '../dom/globals.js';
// 音效：真实录音素材（CC0，见 audio/CREDITS.md）+ 每次播放随机变调，听起来不机械
// 素材还没加载好时，退回到简单的合成音
// 12-12：全部换成 mp3（苹果手机的小程序解不了 .ogg，打中、受伤这些声音以前在手机上全是哑的）；
// 合成音也先算成一小段声音再放（小程序里振荡器 / 音量渐变不一定能用，放一段声音和背景音乐走同一条路，最稳）

const BASE = location.origin + '/audio/';
const FILES = {
  tap: ['tap.mp3'], wrong: ['wrong.mp3'], confirm: ['confirm.mp3'], drop: ['drop.mp3'],
  hit: ['hit1.mp3', 'hit2.mp3'], levelup: ['levelup.mp3'], fusion: ['fusion.mp3'],
  bossVoice: ['boss16.mp3', 'boss17.mp3', 'boss18.mp3'],
  zhurt: ['zhurt1.mp3', 'zhurt2.mp3'],
  // 12-13：这几个换成方舟 Seed-Audio 1.5 生成的卡通音效（audio/sa/，用户逐个试听挑的；以前的 CC0 素材还在 audio/ 里）
  shoot: ['sa/shoot.mp3'], pop: ['sa/pop.mp3'], sun: ['sa/sun.mp3'], coin: ['sa/coin.mp3'], plant: ['sa/plant.mp3'],
  win: ['sa/win.mp3'], lose: ['sa/lose.mp3'], groan: ['sa/groan.mp3'], bossRoar: ['sa/bossroar.mp3'],
  chomp: ['sa/chomp.mp3'], zdie: ['sa/zdie.mp3'],
  // 技能：火、冰、电、治疗、爆炸（以前全是同一个合成的「叮叮叮」）
  fire: ['sa/fire.mp3'], ice: ['sa/ice.mp3'], thunder: ['sa/thunder.mp3'], heal: ['sa/heal.mp3'], boom: ['sa/boom.mp3'],
};
// 先下对战里最常响的（小程序一次只能发几个请求）
const FIRST = ['pop', 'hit', 'tap', 'zhurt', 'zdie', 'shoot', 'chomp', 'sun', 'plant', 'coin', 'win', 'boom'];

// ---------- 声音设置：背景音乐 / 音效各自开关 + 音量（4 档）----------
const LS_MUTE = 'garden-guard-mute'; // 旧版：一个「声音」总开关
const LS_SND = 'garden-guard-sound'; // { music, sfx, mv, sv, talk }（talk：植物说话，12-13）
export const VOL_STEPS = 4;
const VOL = [0.35, 0.65, 1, 1.35]; // 第 3 档 = 以前的音量
const MUSIC_BASE = 0.18;
const step = (v) => (Number.isInteger(v) && v >= 1 && v <= VOL_STEPS ? v : 3);
// 12-16 震动：屏幕晃动（Boss 跺脚、爆炸……）和手机振动一起管；开关 + 3 档（默认第 2 档，比以前轻一点）
export const SHK_STEPS = 3;
const SHK = [0.35, 0.65, 1];
const sk3 = (v) => (Number.isInteger(v) && v >= 1 && v <= SHK_STEPS ? v : 2);
export function auraOn() { return prefs().aura; } // 12-31 雾海传说的套装光环：显示 / 不显示
export function calmFx() { return !!prefs().calm; } // 12-22 少一点闪光：大招不再全屏闪
export function titleOn() { return prefs().ttl; } // 12-31 雾海传说头顶的称号：显示 / 不显示
export function shakeK() { const p = prefs(); return p.shake ? SHK[p.sk - 1] : 0; }

let prefsCache = null;
function prefs() {
  if (prefsCache) return prefsCache;
  let c = null;
  try { c = JSON.parse(localStorage.getItem(LS_SND) || 'null'); } catch { c = null; }
  if (!c || typeof c !== 'object') {
    let m = false;
    try { m = localStorage.getItem(LS_MUTE) === '1'; } catch { /* ignore */ }
    c = { music: !m, sfx: !m };
  }
  prefsCache = { music: c.music !== false, sfx: c.sfx !== false, mv: step(c.mv), sv: step(c.sv), talk: c.talk !== false, shake: c.shake !== false, sk: sk3(c.sk), calm: c.calm === true, ttl: c.ttl !== false, aura: c.aura !== false, pet: c.pet !== false };
  return prefsCache;
}
export function soundPrefs() { return { ...prefs() }; }
export function setSoundPrefs(patch) {
  const p = { ...prefs(), ...patch };
  prefsCache = { music: !!p.music, sfx: !!p.sfx, mv: step(p.mv), sv: step(p.sv), talk: p.talk !== false, shake: p.shake !== false, sk: sk3(p.sk), calm: p.calm === true, ttl: p.ttl !== false, aura: p.aura !== false, pet: p.pet !== false };
  try {
    localStorage.setItem(LS_SND, JSON.stringify(prefsCache));
    localStorage.setItem(LS_MUTE, !prefsCache.music && !prefsCache.sfx ? '1' : '0');
  } catch { /* ignore */ }
  applyMute();
}
// 「全部静音」= 音乐和音效都关了（档案页等旧入口还在用）
export function isMuted() { const p = prefs(); return !p.music && !p.sfx; }
export function setMuted(m) { setSoundPrefs({ music: !m, sfx: !m }); }

let ctx = null;
let master = null;
let musicGain = null;
let sfxGain = null;
const buffers = new Map();

function applyMute() {
  const p = prefs();
  try {
    if (musicGain) musicGain.gain.value = p.music ? MUSIC_BASE * VOL[p.mv - 1] : 0;
    if (sfxGain) sfxGain.gain.value = p.sfx ? VOL[p.sv - 1] : 0;
  } catch { /* ignore */ }
}

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.connect(master);
      sfxGain = ctx.createGain();
      sfxGain.connect(master);
      applyMute();
    } catch { ctx = null; return null; }
  }
  // 没开始 / 被打断（来电话、切后台回来）：接着放
  if (ctx.state && ctx.state !== 'running' && ctx.state !== 'closed') {
    try { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); } catch { /* ignore */ }
  }
  return ctx;
}

// 12-19 小程序里第一次建音频要 130 毫秒（wx.createWebAudioContext），以前卡在孩子第一次点按钮那一下（出战页点第一张卡明显顿一下）：
//   启动后闲下来先建好。网页版不提前建（没点过页面的音频会被浏览器挂起）
if (typeof wx !== 'undefined' && wx.createWebAudioContext) setTimeout(() => { if (!ctx) ac(); }, 2500);

// decodeAudioData：网页是 Promise，小程序的老版本只认回调，两种都接
function decode(buf) {
  return new Promise((ok, no) => {
    try {
      const r = ctx.decodeAudioData(buf, ok, no);
      if (r && typeof r.then === 'function') r.then(ok, no);
    } catch (e) { no(e); }
  });
}

// 下载排队：同时最多 3 个（小程序的网络请求有并发上限，一下子发 40 多个会有的直接失败）；
// 失败的过一会儿再要时重试，最多 3 次
const loads = new Map(); // 文件名 -> Promise
const fails = new Map(); // 文件名 -> { n, t }
const queue = [];
let active = 0;
function want(n, urgent = false) {
  if (buffers.has(n)) return Promise.resolve(buffers.get(n));
  if (loads.has(n)) return loads.get(n);
  const f = fails.get(n);
  if (f && (f.n >= 3 || Date.now() - f.t < 15000)) return Promise.resolve(null);
  const p = new Promise((done) => { queue[urgent ? 'unshift' : 'push']([n, done]); });
  loads.set(n, p);
  pumpQueue();
  return p;
}
function pumpQueue() {
  while (active < 3 && queue.length) {
    const [n, done] = queue.shift();
    active++;
    loadOne(n).then((b) => {
      active--; loads.delete(n);
      if (b) buffers.set(n, b);
      else { const f = fails.get(n); fails.set(n, { n: (f?.n || 0) + 1, t: Date.now() }); }
      done(b);
      pumpQueue();
    });
  }
}
async function loadOne(n) {
  try {
    if (!ac()) return null;
    const res = await fetch(BASE + n);
    if (res.ok === false) return null;
    return (await decode(await res.arrayBuffer())) || null;
  } catch { return null; }
}

// 第一次点击后再加载（浏览器要求有用户操作才能放声音）
let preloaded = null;
export function preload() {
  if (preloaded || !ac()) return preloaded;
  const kinds = [...FIRST, ...Object.keys(FILES).filter((k) => !FIRST.includes(k))];
  const names = [...new Set(kinds.flatMap((k) => FILES[k]))];
  preloaded = Promise.all(names.map(want));
  return preloaded;
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// 放一段已经解码好的声音（录音和合成音都走这里）
function startBuf(a, buf, rate, vol, delay) {
  const src = a.createBufferSource();
  src.buffer = buf;
  if (rate !== 1) { try { src.playbackRate.value = rate; } catch { /* 不能变调就原样放 */ } }
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(g);
  g.connect(sfxGain);
  src.onended = () => { try { src.disconnect(); g.disconnect(); } catch { /* ignore */ } };
  if (delay > 0) src.start(a.currentTime + delay);
  else src.start();
}

// rate：播放速度（变调），vol：音量，jitter：随机变调幅度
// 音效关着：当作放过了（返回 true，后面的合成音也不响）
function play(kind, opts) {
  if (!prefs().sfx) return true;
  try { return playRaw(kind, opts); } catch { return false; }
}
// 小游戏自己的声音（12-26，文件名写在游戏里，进了那个游戏才下）：preClip 先下，clip 随便放一个；还没下好返回 false，调用的地方放个现成的顶一下
export const preClip = (l) => { l.forEach((n) => want(n)); };
export function clip(l, { shake = 0, ...o } = {}) { if (shake) buzz(shake); if (!prefs().sfx) return true; try { return playRaw(l, o); } catch { return false; } }
function playRaw(kind, { rate = 1, vol = 0.8, jitter = 0.08, delay = 0 } = {}) {
  const a = ac();
  if (!a) return false;
  const list = Array.isArray(kind) ? kind : FILES[kind];
  let buf = buffers.get(pick(list));
  if (!buf) {
    // 随机到的那个还没下好：换一个下好了的；都没有就去下（这次先用合成音）
    buf = list.map((n) => buffers.get(n)).find(Boolean);
    if (!buf) { list.forEach(want); return false; }
  }
  startBuf(a, buf, rate * (1 + (Math.random() * 2 - 1) * jitter), vol, delay);
  return true;
}

// 合成音：先把波形算成一小段声音（按参数缓存），再当录音放
const toneBufs = new Map();
function toneBuf(a, freq, dur, type, slide) {
  const key = `${freq}|${dur}|${type}|${slide}`;
  let b = toneBufs.get(key);
  if (b) return b;
  const sr = a.sampleRate || 44100;
  const len = Math.max(1, Math.floor(sr * (dur + 0.02)));
  const data = new Float32Array(len);
  const f1 = Math.max(40, freq + slide);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const k = Math.min(1, t / dur);
    ph += (slide ? freq * (f1 / freq) ** k : freq) / sr;
    const x = ph % 1;
    const s = type === 'square' ? (x < 0.5 ? 1 : -1) : type === 'sawtooth' ? 2 * x - 1 : type === 'triangle' ? 1 - 4 * Math.abs(x - 0.5) : Math.sin(2 * Math.PI * x);
    // 和以前一样：从满音量指数衰减到 0.001；开头 4 毫秒淡入免得「咔」一声
    data[i] = s * 0.001 ** k * Math.min(1, t / 0.004);
  }
  b = a.createBuffer(1, len, sr);
  b.getChannelData(0).set(data);
  if (b.copyToChannel) b.copyToChannel(data, 0);
  if (toneBufs.size > 80) toneBufs.clear();
  toneBufs.set(key, b);
  return b;
}

function tone(freq, dur, opts) {
  if (!prefs().sfx) return;
  try { toneRaw(freq, dur, opts); } catch { /* 没有声音也不影响游戏 */ }
}
function toneRaw(freq, dur = 0.12, { type = 'sine', vol = 0.12, at = 0, slide = 0 } = {}) {
  const a = ac();
  if (!a) return;
  try { startBuf(a, toneBuf(a, freq, dur, type, slide), 1, vol, at); return; } catch { /* 退回振荡器 */ }
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(sfxGain);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// 怪物说话太频繁会吵，限制间隔
let lastGroan = 0;

// 手机震动反馈（安卓支持；iPhone 浏览器不支持，会自动忽略）。12-16：跟着设置里的「震动」走（关了不震，档位越低震得越短）
export function buzz(pattern) {
  // 用户还没点过屏幕时浏览器不让震动（会在控制台报错），先跳过
  const k = shakeK();
  if (!k || navigator.userActivation?.hasBeenActive === false) return;
  pattern = Array.isArray(pattern) ? pattern.map((v, i) => (i % 2 ? v : Math.max(10, Math.round(v * k)))) : Math.max(10, Math.round(pattern * k));
  try { navigator.vibrate?.(pattern); } catch { /* ignore */ }
}

export const sfx = {
  tap: () => play('tap', { vol: 0.5 }) || tone(660, 0.05, { type: 'triangle', vol: 0.08 }),
  wrong: () => (buzz([60, 40, 60]), 0) || play('wrong', { vol: 0.6, jitter: 0 }) || tone(220, 0.2, { type: 'square', vol: 0.08 }),
  confirm: () => play('confirm', { vol: 0.6 }),
  sun: () => (buzz(25), 0) || play('sun', { vol: 0.6, jitter: 0.04 }) || [784, 988, 1319].forEach((f, i) => tone(f, 0.14, { type: 'triangle', at: i * 0.07 })),
  coin: () => play('coin', { vol: 0.8 }) || tone(988, 0.15, { type: 'square', vol: 0.07 }),
  plant: () => play('plant', { vol: 0.5 }) || play('drop'),
  win: () => (buzz([30, 40, 60]), 0) || play('win', { vol: 0.6, jitter: 0 }) || [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, { type: 'triangle', at: i * 0.1 })),
  levelup: () => (buzz([30, 40, 30, 40, 80]), 0) || play('levelup', { vol: 0.6, jitter: 0 }) || sfx.win(),
  fusion: () => { play('fusion', { vol: 0.6, jitter: 0 }); play('win', { vol: 0.4, delay: 0.35, jitter: 0 }); },
  lose: () => play('lose', { vol: 0.5, jitter: 0 }),
  shoot: () => play('shoot', { vol: 0.45, jitter: 0.1 }) || tone(420, 0.08, { type: 'square', vol: 0.06, slide: -200 }),
  // 花园行动的枪声（12-22）：同一段声音调快慢，再垫一下低音，五把枪听得出区别
  gun: (k) => {
    const [rate, vol, f, d] = { rifle: [0.92, 0.42, 150, 0.06], smg: [1.35, 0.32, 0, 0], shotgun: [0.55, 0.62, 85, 0.16], sniper: [0.45, 0.7, 65, 0.26], lmg: [0.75, 0.42, 115, 0.07] }[k] || [1, 0.4, 0, 0];
    play('shoot', { vol, rate, jitter: 0.08 }) || tone(420 * rate, 0.08, { type: 'square', vol: 0.06, slide: -200 }); if (f) tone(f, d, { type: 'sawtooth', vol: 0.09, slide: -f * 0.5 });
  },
  // 打中（豌豆 / 星星 / 实验室的小「啵」）。12-12 以前这里有两个 pop，后面那个把新的盖掉了，对战里放的其实是 drop.ogg
  pop: () => play('pop', { vol: 0.3, jitter: 0.12 }) || play('drop', { vol: 0.45, rate: 1.3, jitter: 0.15 }) || tone(190, 0.06, { type: 'triangle', vol: 0.06, slide: -80 }),
  hit: () => { play('hit', { vol: 0.5, rate: 1.1, jitter: 0.15 }) || tone(150, 0.1, { type: 'sawtooth', vol: 0.08, slide: -60 }); if (Math.random() < 0.35) play('zhurt', { vol: 0.35, rate: 0.75 }); },
  // 炸弹类爆炸：低沉的一下（对战 arena.js 里用 sfx.boom?.()，以前没定义所以不响）
  boom: () => { buzz(30); play('boom', { vol: 0.6, jitter: 0.06 }) || play('hit', { vol: 0.7, rate: 0.7, jitter: 0.1 }) || tone(120, 0.2, { type: 'sawtooth', vol: 0.09, slide: -70 }); },
  // 冰冻：清脆的两下
  freeze: () => play('ice', { vol: 0.55, jitter: 0.04 }) || (tone(1568, 0.12, { type: 'triangle', vol: 0.06 }), tone(2093, 0.16, { type: 'sine', vol: 0.05, at: 0.06 })),
  fire: () => play('fire', { vol: 0.55, jitter: 0.04 }) || sfx.boom(),
  thunder: () => (buzz(25), 0) || play('thunder', { vol: 0.55, jitter: 0.04 }) || sfx.crit(),
  zombieDown: () => play('zdie', { vol: 0.5, jitter: 0.08 }) || tone(300, 0.25, { type: 'sawtooth', vol: 0.08, slide: -220 }),
  chomp: () => play('chomp', { vol: 0.5, jitter: 0.1 }),
  rep: () => tone(880, 0.06, { type: 'triangle', vol: 0.08 }),
  // 怪物低吼：放慢一点更低沉
  groan: (force = false) => {
    const now = performance.now();
    if (!force && now - lastGroan < 2500) return;
    lastGroan = now;
    play('groan', { vol: 0.45, jitter: 0.15 });
  },
  // 12-12 Boss 技能：跺脚（低沉的一下 + 爆裂）、暴怒吼叫
  slam: () => { buzz(60); play('hit', { vol: 0.8, rate: 0.55, jitter: 0.05 }); tone(70, 0.35, { type: 'sine', vol: 0.35, slide: -40 }); },
  roar: () => { buzz([60, 40, 120]); play('bossRoar', { vol: 0.6, jitter: 0.05 }) || tone(110, 0.5, { type: 'sawtooth', vol: 0.1, slide: -50 }); },
  // Boss：配音放得更慢更低，再叠一层怪兽吼
  boss: () => {
    buzz([80, 60, 160]);
    play('bossVoice', { vol: 0.75, rate: 0.62, jitter: 0.05 });
    play('bossRoar', { vol: 0.5, jitter: 0.05, delay: 0.15 });
    lastGroan = performance.now();
  },
  // 2.0 战斗：挥击、暴击、技能、治疗、范围攻击（合成音为主，素材没加载好也有声音）
  swing: () => tone(520, 0.08, { type: 'triangle', vol: 0.05, slide: -320 }),
  crit: () => { buzz(25); play('hit', { vol: 0.75, rate: 0.8, jitter: 0.1 }) || tone(140, 0.12, { type: 'sawtooth', vol: 0.1, slide: -60 }); tone(1320, 0.07, { type: 'square', vol: 0.04, at: 0.02 }); },
  // el：技能的元素（fire / ice / electric·thunder / heal），有就放对应的声音，没有放通用的
  skill: (el) => {
    const k = { fire: 'fire', ice: 'freeze', frost: 'freeze', electric: 'thunder', thunder: 'thunder', heal: 'heal' }[el];
    if (k) return sfx[k]();
    buzz([20, 30, 40]); play('fusion', { vol: 0.4, rate: 1.25, jitter: 0 }); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.06, at: i * 0.045 }));
  },
  heal: () => play('heal', { vol: 0.55, jitter: 0.03 }) || [659, 880, 1175].forEach((f, i) => tone(f, 0.16, { type: 'sine', vol: 0.08, at: i * 0.07 })),
  // 强化敲锤子：金属「叮」一声（高低两个方波叠一点噪声感）
  clang: () => { buzz(15); tone(1480, 0.18, { type: 'square', vol: 0.05 }); tone(2210, 0.12, { type: 'triangle', vol: 0.05 }); play('hit', { vol: 0.35, rate: 1.6, jitter: 0.1 }); },
  alarm: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 880 : 660, 0.25, { type: 'square', vol: 0.1, at: i * 0.3 }); },
};

// ---------- 背景音乐 ----------

let music = null;
let musicLoading = false;
let musicWanted = false;
export function startMusic() {
  const a = ac();
  if (!a || music) return;
  const buf = buffers.get('bgm.mp3');
  if (!buf) {
    musicWanted = true;
    if (musicLoading) return;
    musicLoading = true;
    want('bgm.mp3', true).then((d) => { musicLoading = false; if (d && musicWanted) startMusic(); });
    return;
  }
  loopBuf(a, buf);
}
function haltMusic() {
  musicWanted = false;
  try { music?.stop(); } catch { /* ignore */ }
  music = null;
  clearInterval(seq); seq = 0;
}
// 先把音乐压低一会儿，让大招、重击的声音出来（k 剩几成，ms 多久）
let duckT = 0;
export function duck(k, ms) { if (!musicGain) return; const base = () => (prefs().music ? MUSIC_BASE * VOL[prefs().mv - 1] : 0); musicGain.gain.value = base() * k; clearTimeout(duckT); duckT = setTimeout(() => { if (musicGain) musicGain.gain.value = base(); }, ms); }
export function stopMusic() { bgmWant = null; haltMusic(); }
function loopBuf(a, buf) {
  music = a.createBufferSource();
  music.buffer = buf;
  music.loop = true;
  music.connect(musicGain);
  music.start();
}

// ---------- 各地图的背景音乐（12-13，方舟 Seed-Audio 1.5 生成，scripts/gen-bgm.mjs；audio/bgm/<名字>.mp3）----------
// 文件还没下好时先放下面合成的小循环（没有对应的就放 bgm.mp3），下好了再换过去
const BGM_FILES = ['meadow', 'night', 'volcano', 'beach', 'snow', 'spooky', 'boss', 'chess', 'dungeon'];
const BGM_OF = {
  // 每日对战的地图（maps.js）；夜晚模式用 night
  map: { meadow: 'meadow', farm: 'meadow', orchard: 'meadow', river: 'volcano', beach: 'beach', snow: 'snow', mushroom: 'night', night: 'night' },
  // 冒险的世界（data.js 的 WORLDS）
  world: { day: 'meadow', night: 'night', pool: 'beach', tomb: 'spooky', kaiju: 'volcano' },
  // 地下城主题（dgcore.js 的 THEMES）
  dungeon: { cellar: 'dungeon', mushroom: 'night', ice: 'snow', lava: 'volcano', castle: 'spooky' },
};
// 某个场景用哪首：bgmFor('map', 'river') → 'volcano'
export const bgmFor = (kind, key) => BGM_OF[kind]?.[key] || (kind === 'dungeon' ? 'dungeon' : 'meadow');
let bgmWant = null;
// 小游戏自己的曲子（12-26，play/tune.js 挑哪首）：文件前后各多 0.25 秒，剪成正好一圈再循环，接缝听不出来；rate 快慢（音高一起变）
const tunes = new Map();
export function playTune(file, len, rate = 1) {
  const a = ac(); const key = `${file}@${rate}`; if (!a || (bgmWant === key && music)) return;
  haltMusic(); bgmWant = key;
  const go = (b) => { if (bgmWant !== key) return; haltMusic(); bgmWant = key; loopBuf(a, b); try { music.playbackRate.value = rate; } catch { /* 不能变速就原样放 */ } };
  if (tunes.has(file)) { go(tunes.get(file)); return; }
  want(file, true).then((b) => {
    if (!b) return; buffers.delete(file);
    try { const sr = b.sampleRate; const n = Math.round(len * sr); const x = b.getChannelData(0).subarray(Math.round(sr / 4), Math.round(sr / 4) + n); const c = a.createBuffer(1, x.length, sr); c.getChannelData(0).set(x); if (c.copyToChannel) c.copyToChannel(x, 0); b = c; } catch { /* 剪不了就整个循环 */ }
    if (tunes.size > 3) tunes.delete(tunes.keys().next().value); tunes.set(file, b); go(b);
  });
}
// 12-27 地图音乐解码以后一首约 16MB，以前放过的都留着，逛遍各张地图要占 140 多 MB：只留正在放的和上一首（来回切不用重新下、重新解码），
// 别的放掉，再用到时重新取（文件在离线缓存里，很快）。和上面 tunes「最多 4 首」是一个意思；音效不动
let bgmKept = [];
function keepBgm(file) {
  bgmKept = [file, ...bgmKept.filter((f) => f !== file)].slice(0, 2);
  for (const k of [...buffers.keys()]) if (k.startsWith('bgm/') && !bgmKept.includes(k)) buffers.delete(k);
}
export function startBgm(name) {
  const a = ac();
  if (!a) return;
  if (bgmWant === name && (music || seq)) return; // 已经在放这首
  haltMusic(); bgmWant = name;
  const file = BGM_FILES.includes(name) ? `bgm/${name}.mp3` : null;
  if (file) keepBgm(file);
  if (file && buffers.has(file)) { loopBuf(a, buffers.get(file)); return; }
  if (SONGS[name]) startSynth(a, SONGS[name]);
  else startMusic();
  if (file) want(file, true).then((b) => {
    if (!bgmKept.includes(file)) buffers.delete(file); // 下好的时候已经又换过两首了：不留
    if (b && bgmWant === name) { haltMusic(); bgmWant = name; loopBuf(a, b); }
  });
}


// ---------- 战斗音乐（2.0：合成的小循环，不用下载文件）----------
// 4 小节一循环，每小节 16 格：贝斯（和弦根音，跳八度）+ 旋律（每 2 格一个音，0 是休止）+ 底鼓 / 军鼓 / 踩镲（噪声）
// dungeon 地下城（A 小调，探险）、boss 地下城 Boss（更快、更低）、chess 棋局（C 大调，蹦蹦跳跳）
const SONGS = {
  dungeon: { bpm: 112, lead: 'triangle', bass: [45, 41, 48, 43], kick: [0, 8], snare: [4, 12],
    mel: [[69, 0, 72, 0, 76, 74, 72, 0], [72, 0, 69, 0, 65, 0, 67, 69], [67, 0, 72, 0, 76, 0, 79, 77], [76, 74, 71, 0, 67, 0, 0, 0]] },
  boss: { bpm: 136, lead: 'square', bass: [40, 36, 38, 35], kick: [0, 6, 8, 14], snare: [4, 12],
    mel: [[64, 0, 67, 64, 71, 0, 69, 67], [64, 0, 60, 0, 64, 67, 64, 0], [62, 0, 66, 69, 74, 0, 72, 71], [71, 0, 69, 0, 66, 0, 63, 0]] },
  chess: { bpm: 124, lead: 'square', bass: [48, 45, 41, 43], kick: [0, 8, 10], snare: [4, 12],
    mel: [[72, 76, 79, 76, 72, 0, 74, 0], [76, 0, 72, 0, 69, 0, 72, 74], [77, 0, 76, 0, 74, 0, 72, 0], [74, 76, 74, 71, 67, 0, 0, 0]] },
};
let seq = 0;
let noiseBuf = null;
const mf = (m) => 440 * 2 ** ((m - 69) / 12);
function note(a, out, freq, t, dur, type, vol) {
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function hitNoise(a, out, t, dur, vol, hi) {
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 0.3), a.sampleRate);
    const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  }
  const src = a.createBufferSource(); src.buffer = noiseBuf;
  const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = src;
  try { const f = a.createBiquadFilter(); f.type = hi ? 'highpass' : 'bandpass'; f.frequency.value = hi ? 7000 : 1800; src.connect(f); node = f; } catch { /* 没有滤波器就用原噪声 */ }
  node.connect(g); g.connect(out); src.start(t); src.stop(t + dur + 0.02);
}
function playStep(a, song, step, t, sd) {
  const bar = step >> 4; const s = step & 15; const out = musicGain;
  if ([0, 3, 6, 8, 11, 14].includes(s)) note(a, out, mf(song.bass[bar] + (s === 8 || s === 11 ? 12 : 0)), t, sd * 1.7, 'triangle', 0.5);
  if (s % 2 === 0) { const m = song.mel[bar][s / 2]; if (m) note(a, out, mf(m), t, sd * 1.9, song.lead, song.lead === 'square' ? 0.13 : 0.28); }
  if (song.kick.includes(s)) { const o = a.createOscillator(); const g = a.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.16); }
  if (song.snare.includes(s)) hitNoise(a, out, t, 0.1, 0.45, false);
  else if (s % 2 === 0) hitNoise(a, out, t, 0.03, 0.14, true);
}
function startSynth(a, song) {
  const sd = 60 / song.bpm / 4;
  let step = 0; let next = a.currentTime + 0.12;
  const pump = () => {
    try {
      if (next < a.currentTime) next = a.currentTime + 0.05; // 切到后台回来：别一下补放一大串
      while (next < a.currentTime + 0.3) { playStep(a, song, step, next, sd); step = (step + 1) % 64; next += sd; }
    } catch { clearInterval(seq); seq = 0; }
  };
  pump();
  seq = setInterval(pump, 90);
}
