// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 地下城 / 爬塔动作版（12-23 重做，换掉回合制）：一根手指走位，自动打最近的怪，看见红圈就躲，打完一间房三选一
// 这里只有规则，不碰页面、不碰存储，node 里能直接跑（scripts/sim-dgrun.mjs 调难度）。画面在 dgrun-ui.js
//   世界坐标：地下城宽 456，爬塔宽 400，高由画面给（手机约 860）；能走的范围是 field
//   流程 phase：'fight' 打 → 'bless' 三选一 → 'doors' 走进一扇门 → 下一间……；'quiz' 'shop' 'camp' 是不打架的房间；'end' 结束
//   题目只在「知识石碑」房间里出，孩子自己走进去才有；打怪时永远不弹题
import { mobOf, dressMob, pickMobs, themeOf, THEMES, towerL, dungeonL, fightXp, roleOfBody } from '../../web/dgcore.js';
import { withTree, NODES } from './skilltree.js';
import { mobKeyOf, eliteCount, rollAffixes } from '../../web/foes.js';
import { rollBless } from './dgbless.js';
import { forgeBonus, finisher } from './dgforge.js';
import { pulse } from './mob-rig.js';

export const fieldWidth = (mode) => mode === 'dungeon' ? 456 : 400;
const ATK = 3.3; const HPK = 0.62; // 难度总开关：怪打多疼、小怪多厚（改完跑 scripts/sim-dgrun.mjs）
const { hypot, atan2, cos, sin, PI, min, max, round } = Math;
const SPIN = 2000; export const SPIN_R = 96; // 旋风斩：转多久、刀光多大（画面照这个画）
const clamp = (v, a, b) => max(a, min(b, v));
export const FLOOR_ROOMS = [4, 4, 5]; // 每层几间房，最后一间是守关的
export const TOWER_RULES = {
  fast: { name: '快脚层', sub: '怪跑得快' }, dark: { name: '熄灯层', sub: '只看得见身边' }, rocks: { name: '落石层', sub: '头顶会掉石头' },
  many: { name: '怪群层', sub: '怪多，但是脆' }, big: { name: '大个子层', sub: '怪少，但是壮' },
};
// 武器手感：iv 间隔、k 伤害、v 速度、r 射程；wave = 近战挥出去的一道，宽、能穿
const WP = {
  '': { iv: 600, k: 0.8, v: 420, r: 250, wave: 1 }, sword: { iv: 520, k: 0.75, v: 430, r: 210, wave: 1 }, knight: { iv: 620, k: 0.95, v: 400, r: 200, wave: 1 },
  hammer: { iv: 850, k: 1.45, v: 360, r: 190, wave: 1, push: 26 }, vine_whip: { iv: 640, k: 0.85, v: 460, r: 240, wave: 1, pierce: 2 },
  frost_hoe: { iv: 640, k: 0.85, v: 400, r: 230, wave: 1, el: 'ice' }, thunder_rake: { iv: 640, k: 0.8, v: 440, r: 230, wave: 1, el: 'thunder' },
  bow: { iv: 560, k: 0.8, v: 560, r: 340, img: 'arrow' }, slingshot: { iv: 520, k: 0.65, v: 460, r: 290, bounce: 1, img: 'pea' }, can: { iv: 600, k: 0.7, v: 400, r: 260, splash: 34, img: 'water' },
  staff: { iv: 620, k: 0.8, v: 360, r: 300, home: 1, img: 'magic' }, sun_staff: { iv: 620, k: 0.85, v: 380, r: 310, home: 1, img: 'light' }, comet_can: { iv: 640, k: 0.85, v: 400, r: 300, splash: 40, img: 'star' },
  set_flame: { iv: 560, k: 0.8, v: 420, r: 260, img: 'fire', el: 'fire' }, set_frost: { iv: 580, k: 0.8, v: 420, r: 260, img: 'ice', el: 'ice' }, set_nut: { iv: 760, k: 1.25, v: 380, r: 220, wave: 1, push: 20 }, set_scarecrow: { iv: 560, k: 0.8, v: 430, r: 270, img: 'pea', pierce: 1 },
};
// 怪的打法（按 foes.js 里它原来的技能分）
const AI = {
  dash: 'dash', slide: 'dash', roll: 'dash', dive: 'dive', burrow: 'burrow', leap: 'leap', freeze: 'shoot', snowball: 'lob', hex: 'fan', throw: 'lob', caller: 'call', firebreath: 'breath', ward: 'shoot',
  spore: 'bomb', blast: 'bomb', wisp: 'bomb', guard: 'tank', shell: 'tank', hide: 'tank', stone: 'tank', crust: 'leap', peel: 'walk', thorns: 'ring', spikes: 'ring', blink: 'blink', sidestep: 'fan', slime: 'trail', puddle: 'trail', root: 'lob', cocoon: 'walk',
};
const SPEED = { dash: 52, dive: 72, burrow: 46, leap: 44, shoot: 42, lob: 38, fan: 44, call: 34, breath: 50, bomb: 74, tank: 40, ring: 40, blink: 50, trail: 56, walk: 58 };
const BUL = { freeze: 'ice', snowball: 'ice', hex: 'poison', firebreath: 'fire', blast: 'fire', puddle: 'fire' };
// Boss 招式：每个主题一套，半血以后更快、多一招
const BOSS = {
  cellar: { a: ['fan', 'charge', 'rain'], b: 'call', el: 'poison' }, mushroom: { a: ['spiral', 'rain', 'call'], b: 'ring', el: 'poison' }, ice: { a: ['ring', 'slam', 'charge'], b: 'rain', el: 'ice' },
  lava: { a: ['slam', 'rain', 'fan'], b: 'spiral', el: 'fire' }, castle: { a: ['charge', 'fan', 'call', 'spiral'], b: 'rain', el: 'dark' },
};

export class DgRun {
  // drops：{ gear(L, bias, set), boss(L) } 给装备用（dungeon.js 传进来）；quiz：要几道题时由画面去拿
  constructor({ mode = 'dungeon', theme = 'cellar', floor = 1, hero, followers = [], hv = '', h = 860, top = 0, drops = {}, ease = 1, best = 0 }) {
    this.mode = mode; this.theme = themeOf(theme); this.floor = floor; this.rm = 0; this.hh = h; this.drops = drops; this.ease = ease; this.best = best; this.t = 0; this.ev = [];
    this.width = fieldWidth(mode); this.dg = mode === 'dungeon';
    this.field = { x0: 34, x1: this.width - 34 }; this.resize(h, top);
    const H = withTree(hero, hero.tree); this.H = H; this.pk = H.perk || {}; this.tr = H.tr; this.weapon = this.dg ? H.weapon ?? hv : hv;
    this.w = WP[this.weapon] || WP['']; this.finish = finisher(this.weapon);
    this.forge = forgeBonus(this.dg ? H.forge : {}); this.tr.magic += this.forge.ring; this.B = {};
    this.p = { x: this.width / 2, y: this.field.y1 - 60, face: 1, mx: 0, my: 0, hp: H.hp, max: H.hp, shield: 0, inv: 0, atkT: 300, dash: 0, dashT: 0, dx: 0, dy: 0, slow: 0, ult: 0, potion: 2, revive: 1, moving: false, spin: 0, wall: 0, storm: 0, cds: [0, 0] };
    this.slots = this.tr.slots || [];
    this.fol = followers.slice(0, 3).map((f, i) => ({ ...f, role: roleOfBody(f.body), i, x: this.p.x + (i - 1) * 46, y: this.p.y + 50, t: 600 + i * 300 }));
    this.got = { items: [], stones: 0, xp: 0, sun: 0, spent: 0, mk: {}, kills: 0, reached: mode === 'tower' ? floor - 1 : floor }; this.blessN = 0; this.camped = false; this.over = null; this.noHit = true;
    this.clearLists(); this.enter({ k: 'fight' });
  }
  resize(h, top) {
    const zoom = this.width / 400;
    this.field.y0 = max(h * (this.dg ? 0.29 : 0.33), top + 130) * zoom;
    this.field.y1 = (h - 112) * zoom;
  }
  emit(k, o = {}) { this.ev.push({ ...o, ev: k }); } // ev 是事件名，内容里可以有自己的 k
  clearLists() { this.foes = []; this.shots = []; this.buls = []; this.tele = []; this.pools = []; this.orbs = []; this.doors = []; this.waves = []; this.spawns = []; this.later = []; }
  get L() { return this.mode === 'tower' ? towerL(this.floor) : dungeonL(this.theme.key, this.floor); }
  get atk() { return this.H.atk * (1 + 0.2 * (this.B.power || 0)); }
  get rooms() { return this.mode === 'tower' ? 1 : FLOOR_ROOMS[this.floor - 1]; }
  get progress() { return this.mode === 'tower' ? this.blessN : FLOOR_ROOMS.slice(0, this.floor - 1).reduce((a, b) => a + b, 0) + this.rm; }

  // ---------- 进房间 ----------
  enter(door) {
    this.clearLists(); this.room = door; const p = this.p; p.x = this.width / 2; p.y = this.field.y1 - 46; p.inv = 900; p.dashT = 0; p.spin = 0; p.slow = 0; this.fol.forEach((f, i) => { f.x = p.x + (i - 1) * 44; f.y = p.y + 40; });
    this.combo = 0; this.counter = false; this.anchor = null; this.roomHurt = false; this.hz = 3500; this.rule = null;
    if (this.mode === 'tower') { this.theme = THEMES[min(THEMES.length - 1, Math.floor((this.floor - 1) / 20))]; const f = this.floor; this.room = { k: f % 10 === 0 ? 'boss' : 'fight' }; if (f % 10 && f > 2 && f % 3 === 0) this.rule = Object.keys(TOWER_RULES)[Math.floor(Math.random() * 5)]; }
    const k = this.room.k; this.emit('room', { k, rule: this.rule });
    const sh = this.forge.cloth + (this.pk.shield || 0) + (this.H.fx?.shieldP || 0) + 0.12 * (this.B.shield || 0); if (sh) p.shield = max(p.shield, p.max * sh);
    if (this.tr.regen) this.heal(p.max * this.tr.regen);
    if (k === 'camp') { this.phase = 'camp'; this.wait = 900; return; }
    if (k === 'shop' || k === 'quiz') { this.phase = k; return; }
    this.phase = 'fight'; this.makeWaves(k); this.nextWave();
  }
  // 进房时估算持续输出，不追涨局内祝福。旧关给高配队留出走位和看招的时间。
  roomPower() {
    const h = this.H;
    const basic = h.atk * this.w.k * 1000 / this.w.iv * (1 + (h.spd || 0)) * (1 + (h.crit || 0) * (0.5 + (h.critDmg || 0))) * (1 + (this.pk.double || 0));
    const team = this.fol.reduce((v, f) => v + f.role.dmg * (f.power + h.atk * 0.018) * 1000 / f.role.every, 0);
    return basic + team * (1 + (h.aura || 0)) + h.atk * (['thunder', 'all'].includes(h.skill) ? 1 : 0.3);
  }
  makeWaves(k) {
    const T = this.theme; const L = this.L; const tier = this.mode === 'tower' ? Math.floor(((this.floor - 1) % 20) / 5) : [0, 2, 3][this.floor - 1]; const g = this.progress; // 越往里怪越多，血也多一点（孩子的祝福也在变强）
    const hpK = HPK * (1 + 0.16 * g); const atkK = ATK * this.ease * (1 + 0.05 * g);
    const power = this.dg ? this.roomPower() : 0;
    const mk = (m, kind = 'mob') => {
      const e = mobOf(L, m, kind); if (kind !== 'boss') dressMob(e); e.key = mobKeyOf(e.img); let hk = hpK; if (kind === 'elite') hk *= 1.5; if (kind === 'boss') hk = (this.mode === 'tower' ? 1.35 : 2.8) * (1 + 0.1 * g);
      e.hp = e.maxHp = max(1, round(e.maxHp * hk)); e.atk *= atkK * (kind === 'mob' ? 1 : 0.68);
      if (this.dg) {
        const boss = kind === 'boss';
        const seconds = boss ? 44 : kind === 'elite' ? 4 : 0.85;
        const base = e.hp * (boss ? 1.15 : 1.12);
        e.hp = e.maxHp = round(min(e.hp * (boss ? 20 : 10), max(base, power * seconds)));
        // 装备碾压前几关时红圈也值得躲，仍由防御、护盾和低年级减伤结算。
        if (T.key === 'castle' && !boss) e.atk *= 0.85;
        e.atk = max(e.atk, this.H.hp * this.ease * (boss ? 0.17 : 0.095));
      }
      if (kind === 'elite') e.aff = [...new Set([...(e.aff || []), ...rollAffixes(1, Math.random, ['split'])])];
      if (this.mode === 'tower' && kind === 'mob') { const c = min(1, eliteCount(round(1 + this.floor * 0.2), Math.random, 0.5)); if (c) { e.elite = true; e.aff = [...new Set([...(e.aff || []), ...rollAffixes(c, Math.random, ['split'])])]; e.hp = e.maxHp = round(e.hp * 1.5); } }
      if (this.rule === 'many') e.hp = e.maxHp = round(e.hp * 0.55); if (this.rule === 'big') { e.hp = e.maxHp = round(e.hp * 1.9); e.aff = [...new Set([...(e.aff || []), 'big'])]; }
      return e;
    };
    if (k === 'boss') { this.waves = [[mk(T.boss, 'boss')]]; return; }
    if (this.dg) {
      const elite = k === 'elite';
      const count = elite ? 8 + this.floor : 8 + min(6, Math.floor(g * 0.6));
      const group = (n, lead) => pickMobs(T, n, tier).map((m, i) => mk(m, lead && !i ? 'elite' : 'mob'));
      const first = Math.ceil(count / 2);
      this.waves = [group(first, elite), group(count - first, false)];
      return;
    }
    let n = 5 + min(5, Math.floor(g * 0.45)); if (this.rule === 'many') n = round(n * 1.7); if (this.rule === 'big') n = max(3, round(n * 0.55));
    const a = Math.ceil(n / 2); this.waves = [pickMobs(T, a, tier).map((m) => mk(m)), pickMobs(T, n - a, tier).map((m) => mk(m))];
  }
  nextWave() {
    const w = this.waves.shift(); if (!w) return; const f = this.field;
    w.forEach((e, i) => {
      const boss = e.kind === 'boss'; let x = this.width / 2; let y = f.y0 + 70; let best = -Infinity;
      // 第二批从两翼包进来。短屏上也优先远离主角、避开重叠。
      for (let n = 0; n < 16 && !boss; n++) {
        const flank = this.dg && !this.waves.length && i < 2;
        const xx = flank ? (i ? f.x1 - 16 : f.x0 + 16) : f.x0 + 20 + Math.random() * (f.x1 - f.x0 - 40);
        const yy = f.y0 + 12 + (f.y1 - f.y0) * (flank ? 0.25 + Math.random() * 0.46 : Math.random() * 0.55);
        const dist = hypot(xx - this.p.x, yy - this.p.y);
        const space = this.spawns.reduce((v, q) => min(v, hypot(xx - q.x, yy - q.y)), 78);
        const score = this.dg ? min(0, dist - 170) * 3 + space : n;
        if (score > best) { best = score; x = xx; y = yy; }
        if (!this.dg ? dist > 170 : best >= 72) break;
      }
      this.spawns.push({ e, x, y, t: boss ? 900 : 650 + i * (this.dg ? 90 : 130) });
    });
    if (w.some((e) => e.kind === 'boss')) this.emit('bossIn', { name: w[0].name });
  }
  sizeOf(e) { return e.kind === 'boss' ? 158 : (e.kind === 'elite' ? 100 : e.elite ? 82 : 70) * (e.aff?.includes('big') ? 1.2 : 1) * (e.mini ? 0.65 : 1); }
  place(e, x, y) {
    const size = this.sizeOf(e);
    const ai = e.kind === 'boss' ? 'boss' : AI[e.skill] || (e.trait === 'healAura' ? 'heal' : e.trait === 'drum' ? 'drum' : 'walk');
    Object.assign(e, { x, y, size, r: size * 0.3, ai, st: 'walk', t: 700 + Math.random() * 1500, face: -1, vx: 0, vy: 0, flash: 0, slow: 0, stun: 0, burn: 0, burnD: 0, hop: Math.random() * 6, sp: (SPEED[ai] || 50) * (e.aff?.includes('fast') ? 1.35 : 1) * (this.rule === 'fast' ? 1.35 : 1) * (e.kind === 'elite' ? 1.1 : 1), ab: e.aff?.includes('shield') ? 3 : 0, n: 0, kx: 0, ky: 0 });
    this.foes.push(e); e.squash = e.mini ? 0 : 200; this.emit('spawn', { x, y, size, mini: !!e.mini, boss: e.kind === 'boss' }); return e;
  }

  // ---------- 主角的动作 ----------
  move(x, y) { const n = hypot(x, y); if (n > 1) { x /= n; y /= n; } this.p.mx = x; this.p.my = y; }
  dash() {
    const p = this.p; if (p.dash > 0 || p.dashT > 0 || this.paused) return false; let x = p.mx; let y = p.my; if (hypot(x, y) < 0.15) { const e = this.near(p.x, p.y, 999); if (e) { const a = atan2(p.y - e.y, p.x - e.x); x = cos(a); y = sin(a); } else { x = p.face; y = 0; } }
    const n = hypot(x, y) || 1; p.dx = x / n; p.dy = y / n; this.counter = false; p.dashT = 210; p.inv = max(p.inv, 330); p.dash = this.dashMax; p.hitSet = new Set(); this.emit('dash', { x: p.x, y: p.y }); return true;
  }
  get dashMax() { return 2200 * (1 - this.forge.shoe) * (1 - 0.3 * (this.B.dashCd || 0)); }
  get ultMax() { return 14000 * (1 - 0.25 * (this.B.ult || 0)) * (1 - (this.pk.cdr || 0)); }
  slotMax(i) { return (NODES[this.slots[i]]?.cd || 15) * 1000 * (1 - (this.pk.cdr || 0)); }
  potion() { const p = this.p; if (p.potion <= 0 || p.hp >= p.max || this.paused) return false; p.potion--; this.heal(p.max * (0.35 + this.tr.heal)); this.emit('potion'); return true; }
  // 武器大招
  ult() {
    const p = this.p; if (p.ult > 0 || this.phase !== 'fight' || !this.foes.length) return false; const sk = this.H.skill || 'smash'; const a = this.atk * (1 + this.tr.magic); const e = this.near(p.x, p.y, 999); if (!e) return false; p.ult = this.ultMax; p.inv = max(p.inv, 500); const all = [...this.foes];
    this.emit('ult', { sk, x: e.x, y: e.y });
    this.after(60, () => { // 比最长的一帧（50 毫秒）还长：慢手机上也是先亮横幅
      if (sk === 'all') for (let i = 0; i < 9; i++) this.after(i * 110, () => { const o = this.foes[i % max(1, this.foes.length)]; const x = o ? o.x : 60 + Math.random() * 280; const y = o ? o.y : this.field.y0 + Math.random() * 300; this.emit('fall', { n: 'comet', x, y }); this.after(230, () => this.blast(x, y, 58, a * 1.5, 'comet')); }); // 先看见它掉下来，落地才炸
      else if (sk === 'sun') { this.blast(e.x, e.y, 90, a * 4, 'sun'); this.heal(p.max * 0.15); }
      else if (sk === 'vine') for (const o of all) { this.stun(o, 2200); this.hurt(o, a * 2, { k: 'ult' }); this.emit('fx', { n: 'vine', x: o.x, y: o.y, s: o.size }); }
      else if (sk === 'frost') for (const o of all) { this.stun(o, 2600, 'ice'); this.hurt(o, a * 2.2, { k: 'ult' }); this.emit('fx', { n: 'ice', x: o.x, y: o.y, s: o.size }); }
      else if (sk === 'thunder') for (let i = 0; i < 8; i++) this.after(i * 90, () => { const o = this.foes[Math.floor(Math.random() * this.foes.length)]; if (o) { this.emit('bolt', { x: o.x, y: o.y }); this.hurt(o, a * 1.6, { k: 'ult' }); } });
      else { const { x, y } = e; this.emit('fall', { n: 'smash', x, y }); this.after(200, () => this.blast(x, y, 105, a * (4 + this.tr.smash), 'smash')); }
    }); // 先亮横幅（画面停一下），再打出来
    return true;
  }
  // 技能树带上的法术
  cast(i) {
    const p = this.p; const sk = this.slots[i]; if (!sk || p.cds[i] > 0 || this.phase !== 'fight') return false; const lv = this.tr.lv[sk] - 1; const a = this.atk * (1 + this.tr.magic); const e = this.near(p.x, p.y, 999);
    if (sk === 'breaker' ? !e : !this.foes.length && ['whirl', 'seedBomb', 'sunBeam'].includes(sk)) return false; // 怪还没落地：不白费冷却
    p.cds[i] = this.slotMax(i); this.emit('cast', { sk, x: e?.x, y: e?.y, px: p.x, py: p.y });
    // 满级法术有额外用法，守护挡弹、力量接连招、自然控场。
    const master = this.dg && this.tr.lv[sk] === NODES[sk].max;
    if (master && (sk === 'seedShield' || sk === 'sunBeam')) {
      for (const b of this.buls.slice(0, 18)) this.emit('cut', { x: b.x, y: b.y });
      this.buls = [];
    }
    if (master && sk === 'earthWall') p.dash = 0;
    if (sk === 'seedShield') p.shield += p.max * [0.25, 0.32, 0.4][lv]; else if (sk === 'earthWall') p.wall = 7000; else if (sk === 'whirl') { p.spin = SPIN; p.spinT = 60; }
    else if (sk === 'breaker') this.after(150, () => { if (e.dead) return; e.ab = 0; this.hurt(e, a * [6, 8][lv], { k: 'ult', pure: true }); if (master && !e.dead) { e.exposed = this.t + 4000; this.emit('break', { x: e.x, y: e.y }); } }); // 铲子扎下去那一下才掉血
    else if (sk === 'seedBomb') { const x = p.x; const y = p.y; this.after(260, () => { for (const o of this.foes) { o.burn = 3000; o.burnD = a * 0.35; if (master && hypot(o.x - x, o.y - y) < 190 + o.r) this.stun(o, 1200); } this.blast(x, y, 190, a * [1.6, 1.9, 2.2][lv], 'seed'); }); } // 种子先掉下来，再炸
    else if (sk === 'sunBeam') { for (const o of [...this.foes]) { this.hurt(o, a * [2.2, 2.8][lv], { k: 'ult' }); this.emit('fx', { n: 'sun', x: o.x, y: o.y }); } this.heal(p.max * [0.15, 0.2][lv]); }
    return true;
  }
  after(t, fn) { this.later.push({ t, fn }); }
  near(x, y, r, skip = null) { let b = null; let bd = r; for (const e of this.foes) { if (e.dead || e.st === 'under' || skip?.has(e)) continue; const d = hypot(e.x - x, e.y - y) - e.r; if (d < bd) { bd = d; b = e; } } return b; }
  heal(n) { const p = this.p; const v = min(p.max - p.hp, n); if (v >= 1) { p.hp += v; this.emit('heal', { n: round(v) }); } }

  // ---------- 伤害 ----------
  hurt(e, raw, { k = 'hit', crit = false, pure = false, fin = '' } = {}) {
    if (e.dead || e.st === 'under') return 0; const boss = e.kind === 'boss';
    if (e.ab > 0 && !pure) { e.ab--; e.flash = 90; this.emit('ward', { x: e.x, y: e.y - e.size * 0.4 }); return 0; }
    if (e.exposed > this.t) raw *= 1.25;
    if (this.pk.boss && e.kind !== 'mob') raw *= 1 + this.pk.boss; if (this.pk.execute && e.hp < e.maxHp * 0.3) raw *= 1 + this.pk.execute;
    let d = pure ? raw : raw * (100 / (100 + e.def * 2)); if (e.guard > 0 && !pure) d *= 0.3; if (!pure && e.aff?.includes('armor')) d *= 0.8; d = max(1, round(d)); e.hp -= d; e.flash = 110; if (k === 'hit') e.squash = 130;
    this.emit('dmg', { x: e.x, y: e.y - e.size * 0.55, n: d, crit, k, e, fin });
    if (e.hp <= 0) this.kill(e); else if (boss && !e.rage && e.hp < e.maxHp * 0.5) { this.tele = this.tele.filter((q) => q.by !== e); e.rage = true; e.st = 'walk'; e.t = 900; this.buls = []; this.emit('rage', { x: e.x, y: e.y }); }
    else if (e.ai === 'blink' && Math.random() < 0.25 && e.st === 'walk') { this.emit('fx', { n: 'poof', x: e.x, y: e.y }); const f = this.field; e.x = f.x0 + Math.random() * (f.x1 - f.x0); e.y = f.y0 + Math.random() * (f.y1 - f.y0) * 0.6; e.t = 300; this.emit('fx', { n: 'poof', x: e.x, y: e.y }); }
    return d;
  }
  stun(e, ms, el) { if (e.kind === 'boss') ms *= 0.35; e.stun = max(e.stun, ms); if (el === 'ice') e.ice = e.stun; if (e.st !== 'under' && e.kind !== 'boss') { e.st = 'walk'; e.t = max(e.t, 500); this.tele = this.tele.filter((q) => q.by !== e); } }
  kill(e) {
    if (e.dead) return; e.dead = true; e.hp = 0; const p = this.p; this.got.kills++; if (e.key && !e.mini) this.got.mk[e.key] = (this.got.mk[e.key] || 0) + 1; this.tele = this.tele.filter((q) => q.by !== e || q.keep);
    this.emit('die', { x: e.x, y: e.y, e, boss: e.kind === 'boss' }); const lk = (this.pk.killheal || 0) * 0.35 + 0.02 * (this.B.leech || 0); if (lk) this.heal(p.max * lk);
    if (this.B.boom && !e.mini) this.after(120, () => this.blast(e.x, e.y, 56 + 10 * this.B.boom, this.atk * (0.7 + 0.4 * this.B.boom), 'boom'));
    if (e.ai === 'bomb') this.warn({ k: 'circle', x: e.x, y: e.y, r: 54, T: 700, dmg: e.atk * 1.2, el: BUL[e.skill] || 'poison', keep: true });
    if (e.aff?.includes('split') && !e.mini) for (const s of [-1, 1]) { const c = this.place({ ...e, dead: false, mini: true, aff: [], hp: round(e.maxHp * 0.3), maxHp: round(e.maxHp * 0.3), elite: false }, e.x + s * 22, e.y); c.kx = s * 120; }
    if (!e.mini) { const n = e.kind === 'boss' ? 14 : e.kind === 'elite' ? 6 : 1 + (Math.random() < 0.4); for (let i = 0; i < n; i++) this.orb(e.x, e.y, 'xp'); if (Math.random() < (e.kind === 'mob' ? 0.09 : 0.9)) this.orb(e.x, e.y, 'heart'); }
  }
  orb(x, y, k, o = {}) { const a = Math.random() * 6.28; const s = 50 + Math.random() * 90; this.orbs.push({ x, y, vx: cos(a) * s, vy: sin(a) * s - 40, k, t: 0, ...o }); }
  // 炸一圈（主角这边的）
  blast(x, y, r, dmg, n = 'boom') { this.emit('blast', { x, y, r, n }); for (const e of [...this.foes]) if (hypot(e.x - x, e.y - y) < r + e.r) this.hurt(e, dmg, { k: 'area' }); }
  // 真正穿过攻击才奖励反击，一次闪避只算一次。
  dodgeThrough() {
    const p = this.p;
    if (!this.dg || this.counter || this.phase !== 'fight' || p.dashT <= 0) return;
    this.counter = true; this.combo = 2; p.atkT = 0;
    p.ult = max(0, p.ult - 2000 - this.forge.hat);
    this.emit('counter', { x: p.x, y: p.y });
  }
  hurtHero(raw, from = null, el = null) {
    const p = this.p; if (from) this.dodgeThrough(); if (p.inv > 0 || this.over || this.phase !== 'fight') return false; if (Math.random() < this.H.dodge) { p.inv = 350; this.emit('miss'); return false; }
    let d = raw * (60 / (60 + this.H.def)); if (p.wall > 0) d *= this.tr.lv.earthWall > 1 ? 0.4 : 0.5; d = max(1, round(d)); this.roomHurt = true; this.noHit = false; p.inv = 750;
    if (from && this.pk.thorns) this.hurt(from, d * this.pk.thorns * 2, { k: 'area' }); if (this.tr.counter) this.blast(p.x, p.y, 80, this.atk * this.tr.counter, 'counter');
    if (p.shield > 0) { const a = min(p.shield, d); p.shield -= a; d = round(d - a); this.emit('block', { n: round(a) }); } if (d > 0) { p.hp -= d; this.emit('hurt', { n: d }); }
    if (el === 'ice') p.slow = 1300;
    if (p.hp <= 0) { p.hp = 0; if (p.revive > 0) { p.revive--; p.hp = round(p.max * 0.5); p.inv = 2500; this.buls = []; this.tele = []; for (const e of this.foes) { const a = atan2(e.y - p.y, e.x - p.x); e.kx = cos(a) * 420; e.ky = sin(a) * 420; } this.emit('revive'); } else { this.over = 'lose'; this.phase = 'end'; this.emit('end', { win: false }); } }
    return true;
  }
  // 红圈 / 红线 / 扇形预警，到时间打下来
  warn(o) { this.tele.push({ t: 0, r: 40, T: 800, ...o }); }
  bullet(x, y, a, v, dmg, el = 'dark', r = 9) { this.buls.push({ x, y, vx: cos(a) * v, vy: sin(a) * v, dmg, el, r, t: 0 }); }

  // ---------- 一帧 ----------
  get paused() { return this.phase === 'bless' || this.phase === 'quiz' || this.phase === 'shop' || this.phase === 'end'; }
  step1(ms) {
    if (this.over || this.paused) return; const s = ms / 1000; this.t += ms; const p = this.p; const f = this.field; if (this.H.fx?.regen && this.phase === 'fight') p.hp = min(p.max, p.hp + (p.max * this.H.fx.regen * s) / 3);
    for (const k of ['inv', 'dash', 'slow', 'ult', 'wall']) if (p[k] > 0) p[k] -= ms; for (let i = 0; i < 2; i++) if (p.cds[i] > 0) p.cds[i] -= ms;
    for (const q of [...this.later]) { q.t -= ms; if (q.t <= 0) { this.later.splice(this.later.indexOf(q), 1); q.fn(); } }
    // 走
    const mv = hypot(p.mx, p.my); p.moving = mv > 0.12; let sp = 168 * (p.spin > 0 ? 1.2 : p.slow > 0 ? 0.55 : 1);
    if (p.dashT > 0) { p.dashT -= ms; p.x += p.dx * 560 * s; p.y += p.dy * 560 * s; if (this.B.dashHit) for (const e of [...this.foes]) if (!p.hitSet.has(e) && hypot(e.x - p.x, e.y - p.y) < e.r + 26) { p.hitSet.add(e); this.hurt(e, this.atk * (0.8 + 0.7 * this.B.dashHit), { k: 'area' }); } }
    else if (p.moving) { p.x += p.mx * sp * s; p.y += p.my * sp * s; if (Math.abs(p.mx) > 0.2 && !p.aim) p.face = p.mx > 0 ? 1 : -1; }
    p.x = clamp(p.x, f.x0, f.x1); p.y = clamp(p.y, f.y0, f.y1);
    this.stepFol(ms, s); this.stepOrbs(ms, s);
    if (this.phase === 'camp') { this.wait -= ms; if (this.wait <= 0) { this.heal(p.max * 0.4); p.potion = min(3, p.potion + 1); this.emit('camp'); this.openDoors(); } return; }
    if (this.phase === 'doors') { for (const d of this.doors) if (hypot(d.x - p.x, d.y - p.y) < 40) { this.go(d); return; } return; }
    this.fire(ms); this.stepShots(ms, s);
    for (const q of [...this.spawns]) { q.t -= ms; if (q.t <= 0) { this.spawns.splice(this.spawns.indexOf(q), 1); this.place(q.e, q.x, q.y); } }
    for (const e of [...this.foes]) this.stepFoe(e, ms, s); this.foes = this.foes.filter((e) => !e.dead);
    this.stepTele(ms); this.stepBul(ms, s); this.stepExtra(ms, s);
    if (!this.foes.length && !this.spawns.length && !this.later.length && !this.tele.some((q) => q.keep) && this.phase === 'fight') { if (this.waves.length) this.nextWave(); else this.clear(); } else if (this.waves.length && this.foes.length + this.spawns.length <= (this.dg ? 3 : 1)) this.nextWave();
  }
  fire(ms) {
    const p = this.p; if (p.spin > 0) return; const w = this.w; p.atkT -= ms * (p.moving ? this.forge.pants || 0.6 : 1) * (1 + 0.18 * (this.B.rate || 0)) * (1 + (this.H.spd || 0)); let e = this.near(p.x, p.y, w.r); const o = this.tg; const far = (q) => hypot(q.x - p.x, q.y - p.y) - q.r; if (e && o && o !== e && !o.dead && o.st !== 'under' && far(o) < min(w.r, far(e) + 28)) e = o; this.tg = e; // 盯住一只打，别在左右两只之间来回转头
    p.aim = !!e; if (e && Math.abs(e.x - p.x) > 12) p.face = e.x > p.x ? 1 : -1; if (p.atkT > 0 || !e || p.dashT > 0) return;
    p.atkT = w.iv; const a = atan2(e.y - 8 - p.y, e.x - p.x); const n = 1 + 2 * (this.B.multi || 0); const twice = this.pk.double && Math.random() < this.pk.double;
    const fin = this.dg && ++this.combo === 3 ? this.finish : '';
    if (fin) { this.combo = 0; for (const f of this.fol) f.t -= this.forge.neck; }
    const one = (o = 0) => {
      for (let i = 0; i < n; i++) {
        const mid = i === (n - 1) / 2;
        this.shot(a + (i - (n - 1) / 2) * 0.2 + o, mid ? 1 : 0.6, mid && !o ? fin : '');
      }
      if (this.B.back) this.shot(a + PI + o, 0.8);
    };
    this.emit('swing', { a, fin });
    const delay = fin && w.wave ? 155 : 80;
    this.after(delay, () => one()); if (twice) this.after(delay + 110, () => one(0.05));
  }
  shot(a, k, fin = '') {
    const w = this.w; const p = this.p; const crit = Math.random() < this.H.crit + 0.12 * (this.B.crit || 0);
    if (fin === '三连箭') for (const side of [-1, 1]) this.shot(a + side * 0.18, 0.55);
    if (fin) k *= 1.5 + this.forge.weapon;
    this.shots.push({ fin, x: p.x + cos(a) * 18, y: p.y - 22 + sin(a) * 12, a, v: w.v, left: w.r + 60, dmg: this.atk * w.k * k * (crit ? 1.5 + this.H.critDmg : 1), crit, wave: w.wave, r: fin === '横扫' ? 42 : w.wave ? 26 : 12, home: w.home, splash: fin === '爆裂弹' ? 84 : w.splash, pierce: (fin === '横扫' ? 4 : 0) + (w.pierce || 0) + (w.wave ? 1 : 0) + (this.B.pierce || 0), bounce: (w.bounce || 0) + (this.B.bounce || 0), img: w.img, el: this.H.tokenEl || w.el || (this.H.fx?.burn ? 'fire' : this.H.fx?.frost ? 'ice' : null), push: (w.push || 8) * (fin ? 1.5 : 1), hit: new Set(), mine: true });
  }
  stepShots(ms, s) {
    for (const b of this.shots) {
      if (b.home) { const e = this.near(b.x, b.y, 150, b.hit); if (e) { let d = atan2(e.y - 14 - b.y, e.x - b.x) - b.a; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; b.a += clamp(d, -5 * s, 5 * s); } }
      const m = b.v * s; b.x += cos(b.a) * m; b.y += sin(b.a) * m; b.left -= m; if (b.x < 6 || b.x > this.width - 6 || b.y < this.field.y0 - 70 || b.y > this.field.y1 + 40) b.left = 0;
      for (const e of this.foes) {
        if (b.left <= 0) break; if (e.dead || e.st === 'under' || b.hit.has(e) || hypot(e.x - b.x, e.y - e.size * 0.22 - b.y) > e.r + b.r) continue; b.hit.add(e); const d = this.hurt(e, b.dmg, { crit: b.crit, fin: b.fin });
        if (d) this.onHit(e, b, d);
        if (b.fin === '震地' && b.hit.size === 1) this.blast(e.x, e.y, 76, b.dmg * 0.45, 'counter');
        if (b.splash) this.blast(b.x, b.y, b.splash, b.dmg * 0.4, 'splash'); this.emit('impact', { fin: b.fin, a: b.a, x: e.x - cos(b.a) * e.size * 0.16, y: e.y - e.size * 0.34 - sin(b.a) * e.size * 0.12, crit: b.crit, el: b.el }); // 火花炸在怪身上（刀光很宽，按刀光的位置会炸在主角脸上）
        if (b.bounce > 0) { const o = this.near(b.x, b.y, 190, b.hit); if (o) { b.bounce--; b.a = atan2(o.y - 14 - b.y, o.x - b.x); b.left = 210; b.dmg *= 0.75; break; } } if (b.pierce > 0) { b.pierce--; b.dmg *= 0.85; } else b.left = 0;
      }
    }
    this.shots = this.shots.filter((b) => b.left > 0);
  }
  onHit(e, b, d) {
    const B = this.B; const p = this.p; const hv = e.kind === 'boss' ? 0 : 1 / (e.kind === 'elite' ? 3 : 1); e.kx += cos(b.a) * b.push * 9 * hv; e.ky += sin(b.a) * b.push * 9 * hv; if (this.pk.lifesteal) this.heal(d * this.pk.lifesteal * 0.5); if (this.tr.root && Math.random() < this.tr.root) this.stun(e, 900);
    const fire = (B.fire || 0) + (b.el === 'fire' ? 1 : 0); const ice = (B.ice || 0) + (b.el === 'ice' ? 1 : 0); const th = (B.thunder || 0) + (b.el === 'thunder' ? 1 : 0);
    if (fire) { e.burn = 2000 + 1000 * fire; e.burnD = max(e.burnD || 0, this.atk * 0.14 * fire); } if (b.el === 'poison') { e.burn = 3000; e.burnD = max(e.burnD || 0, this.atk * 0.14); e.psn = true; }
    if (ice && !e.aff?.includes('coldproof')) { e.slow = 1600; e.slowK = ice > 1 ? 0.5 : 0.65; if (ice > 1 && Math.random() < 0.1) this.stun(e, 1000, 'ice'); }
    if (th && Math.random() < 0.55) { let from = e; const seen = new Set([e]); for (let i = 0; i < th; i++) { const o = this.near(from.x, from.y, 130, seen); if (!o) break; seen.add(o); this.emit('zap', { x: from.x, y: from.y - 18, x2: o.x, y2: o.y - 18 }); this.hurt(o, b.dmg * 0.45, { k: 'zap' }); from = o; } }
    if (B.melt && e.burn > 0 && e.slow > 0 && !(e.meltT > this.t)) { e.meltT = this.t + 1500; this.blast(e.x, e.y, 66, this.atk * 1.3, 'melt'); }
  }
  // 身边的东西：护身星、旋风斩、雷暴、房间里的机关
  stepExtra(ms, s) {
    const p = this.p; const B = this.B;
    // 同一个位置站太久，Boss 瞄准脚下，圈落地前横移或闪避。走开后重新计时。
    if (this.dg && this.room.k === 'boss') {
      const boss = this.foes.find((e) => e.kind === 'boss' && !e.dead);
      if (!this.anchor || hypot(p.x - this.anchor.x, p.y - this.anchor.y) > 48) this.anchor = { x: p.x, y: p.y, t: 0, marks: 0 };
      if (boss && (this.anchor.t += ms) >= 3200) {
        this.anchor.t = 0;
        // 第二次开始落石加重，追加的伤害穿甲，但仍可用护盾、屏障、闪避挡住。
        const marks = min(3, this.anchor.marks++);
        const extra = marks * 0.18 * this.H.hp * this.ease * (1 + this.H.def / 60);
        const dmg = max(boss.atk, 0.36 * this.H.hp * this.ease) + extra;
        this.warn({ k: 'circle', x: p.x, y: p.y, r: 66, T: 1100, el: 'rock', fall: true, by: boss, aimed: true, dmg });
        this.emit('aim', { marks });
      }
    }
    if (B.orbit) { const n = B.orbit + 1; for (let i = 0; i < n; i++) { const a = this.t / 420 + (i * 2 * PI) / n; const x = p.x + cos(a) * 58; const y = p.y - 16 + sin(a) * 44; for (const e of [...this.foes]) if (!(e.orbT > this.t) && hypot(e.x - x, e.y - 14 - y) < e.r + 13) { e.orbT = this.t + 450; this.hurt(e, this.atk * 0.55, { k: 'area' }); } } }
    if (p.spin > 0) this.stepSpin(ms);
    if (B.storm) { p.storm += ms; if (p.storm > 4000) { p.storm = 0; for (let i = 0; i < 3; i++) this.after(i * 130, () => { const o = this.foes[Math.floor(Math.random() * this.foes.length)]; if (o) { this.emit('bolt', { x: o.x, y: o.y }); this.hurt(o, this.atk * 1.1, { k: 'zap' }); } }); } }
    // 机关：第 2 层起、落石层，隔几秒在脚下附近掉东西
    if ((this.mode === 'dungeon' && this.floor >= 2 && this.room.k !== 'boss') || this.rule === 'rocks') { this.hz -= ms; if (this.hz <= 0) { this.hz = this.rule === 'rocks' ? 1500 : 4200; this.warn({ k: 'circle', x: clamp(p.x + (Math.random() - 0.5) * 120, 40, this.width - 40), y: clamp(p.y + (Math.random() - 0.5) * 120, this.field.y0, this.field.y1), r: 46, T: 1050, dmg: mobOf(this.L, ['', '']).atk * ATK * this.ease, el: { ice: 'ice', lava: 'fire', mushroom: 'poison' }[this.theme.key] || 'rock', fall: true }); } }
    for (const q of this.pools) { q.t -= ms; if (hypot(q.x - p.x, (q.y - p.y) * 1.5) < q.r) { if (q.el === 'fire' || q.el === 'poison') this.hurtHero(q.dmg, null, q.el); else p.slow = 300; } } this.pools = this.pools.filter((q) => q.t > 0);
  }
  // 旋风斩：转起来打不着；把旁边的怪往身边吸，一圈一圈地砍，飞过来的子弹砍掉；最后一下重的，全甩出去
  stepSpin(ms) {
    const p = this.p; const k = ([0.45, 0.55, 0.65][this.tr.lv.whirl - 1] || 0.45) * (1 + this.tr.magic); p.spin -= ms; p.spinT -= ms; p.inv = max(p.inv, 80); const hv = (e) => (e.kind === 'boss' ? 0 : e.kind === 'elite' ? 0.4 : 1);
    this.buls = this.buls.filter((b) => { if (hypot(b.x - p.x, (b.y - p.y + 16) * 1.3) > SPIN_R) return true; this.emit('cut', { x: b.x, y: b.y }); return false; });
    const near = () => this.foes.filter((e) => e.st !== 'under' && hypot(e.x - p.x, (e.y - p.y) * 1.2) < SPIN_R + e.r);
    if (p.spin <= 0) { p.spin = 0; p.atkT = 260; if (this.dg && this.tr.lv.whirl === 3) this.combo = 2; const out = near(); this.emit('spinEnd', { x: p.x, y: p.y }); for (const e of out) { const a = atan2(e.y - p.y, e.x - p.x); e.kx = cos(a) * 480 * hv(e); e.ky = sin(a) * 480 * hv(e); e.squash = 130; this.hurt(e, this.atk * k * 2.4, { k: 'ult' }); } return; }
    if (p.spinT > 0) return; p.spinT = 200; const hit = near(); for (const e of hit) { e.squash = 130; this.emit('spinHit', { x: e.x, y: e.y - e.size * 0.35 }); this.hurt(e, this.atk * k, { k: 'area' }); }
    for (const e of this.foes) { const dx = p.x - e.x; const dy = p.y - e.y; const d = hypot(dx, dy); if (e.st === 'under' || d > 170 || d < 52) continue; const v = min(150, (d - 50) * 4) * hv(e); e.kx += (dx / d) * v; e.ky += (dy / d) * v; }
  }
  stepTele(ms) {
    const p = this.p;
    for (const q of [...this.tele]) {
      q.t += ms; if (q.t < q.T || !this.tele.includes(q)) continue; this.tele.splice(this.tele.indexOf(q), 1); let hit = false;
      if (q.k === 'circle') hit = hypot(q.x - p.x, (q.y - p.y) * 1.25) < q.r + 8;
      else if (q.k === 'cone') { let d = atan2(p.y - q.y, p.x - q.x) - q.a; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; hit = Math.abs(d) < q.w && hypot(q.x - p.x, q.y - p.y) < q.r; }
      if (q.k !== 'line') this.emit('land', { x: q.x, y: q.y, r: q.r, el: q.el, kind: q.k, a: q.a, fall: q.fall }); if (hit) { this.dodgeThrough(); this.hurtHero(q.dmg, q.by, q.el); } if (q.pool) this.pools.push({ x: q.x, y: q.y, r: q.r * 0.85, t: 3200, el: q.el, dmg: q.dmg * 0.4 }); q.fn?.();
    }
  }
  stepBul(ms, s) { const p = this.p; const f = this.field; for (const b of this.buls) { b.t += ms; b.x += b.vx * s; b.y += b.vy * s; if (b.x < 4 || b.x > this.width - 4 || b.y < f.y0 - 60 || b.y > f.y1 + 60) b.dead = true; else if (hypot(b.x - p.x, b.y - (p.y - 16)) < b.r + 11 && (this.dg || p.dashT <= 0)) { this.dodgeThrough(); if (this.hurtHero(b.dmg, null, b.el) || p.inv > 0) b.dead = true; } } this.buls = this.buls.filter((b) => !b.dead); }
  stepOrbs(ms, s) {
    const p = this.p; for (const o of this.orbs) { o.t += ms; if (o.t < 450) { o.x = clamp(o.x + o.vx * s, 20, this.width - 20); o.y += o.vy * s; o.vx *= 0.95; o.vy = o.vy * 0.95 + 120 * s; continue; } if (o.k === 'gear' && o.t < 1300) continue; const d = hypot(o.x - p.x, o.y - p.y); if (o.k !== 'heart' || d < 80 || this.phase !== 'fight') { const v = min(d, (260 + o.t * 0.35) * s); o.x += ((p.x - o.x) / (d || 1)) * v; o.y += ((p.y - o.y) / (d || 1)) * v; } if (d < 20) { o.dead = true; if (o.k === 'heart') this.heal(p.max * 0.08); this.emit('pick', { o }); } } this.orbs = this.orbs.filter((o) => !o.dead);
  }
  // ---------- 跟班：跟着走，各打各的 ----------
  stepFol(ms, s) {
    const p = this.p; const n = this.fol.length;
    this.fol.forEach((f, i) => {
      const ang = PI / 2 + (i - (n - 1) / 2) * 1.15; const tx = p.x + cos(ang) * 50; const ty = p.y + sin(ang) * 34; const d = hypot(tx - f.x, ty - f.y); f.moving = d > 9; if (f.moving) { const v = min(d, (90 + d * 3) * s); f.x += ((tx - f.x) / d) * v; f.y += ((ty - f.y) / d) * v; } if (this.phase !== 'fight') return; f.t -= ms; if (f.t > 0 || !this.foes.length) return;
      const R = f.role; f.t = R.every * 1.15; const el = f.els?.[0] !== 'none' ? f.els?.[0] : null; const dmg = (R.dmg * f.power + this.H.atk * 0.018 * R.dmg) * (1 + (this.H.aura || 0)) * (1 + 0.35 * (this.B.team || 0)) * (f.token ? 1.3 : 1); const e = this.near(f.x, f.y, 300); this.emit('fol', { i });
      if (R.kind === 'shield') { p.shield = min(p.max * 0.35, p.shield + p.max * 0.05 * min(2, f.power)); this.emit('fx', { n: 'shield', x: p.x, y: p.y }); return; } if (R.kind === 'heal') { this.heal(p.max * 0.022 * min(2, f.power)); return; } if (!e) { f.t = 300; return; }
      if (R.kind === 'area') { this.blast(e.x, e.y, 62, dmg, 'fol'); return; } if (R.kind === 'splash') { const x = e.x; const y = e.y; this.emit('lob', { x: f.x, y: f.y, x2: x, y2: y, T: 420, key: f.key }); this.after(420, () => this.blast(x, y, 54, dmg, 'fol')); return; }
      const a = atan2(e.y - 14 - f.y, e.x - f.x); this.shots.push({ x: f.x, y: f.y - 14, a, v: 380, left: 320, dmg, r: 10, pierce: 0, bounce: R.kind === 'bounce' ? 1 : 0, img: R.kind === 'bounce' ? 'star' : 'pea', el, push: 4, hit: new Set(), fol: true }); if (R.kind === 'stun') this.stun(e, 700);
    });
  }

  // ---------- 怪 ----------
  stepFoe(e, ms, s) {
    if (e.dead) return; const p = this.p; const f = this.field; if (e.flash > 0) e.flash -= ms; if (e.squash > 0) e.squash -= ms; if (e.guard > 0) e.guard -= ms; if (e.ice > 0) e.ice -= ms;
    if (e.burn > 0) { e.burn -= ms; e.burnT = (e.burnT || 0) - ms; if (e.burnT <= 0) { e.burnT = 500; this.hurt(e, e.burnD * 0.5 * 2, { k: 'dot' }); if (e.dead) return; } } else e.burnD = 0;
    if (e.aff?.includes('regen')) e.hp = min(e.maxHp, e.hp + e.maxHp * 0.012 * s); if (e.slow > 0) e.slow -= ms;
    e.x += e.kx * s; e.y += e.ky * s; const drag = 0.86 ** (ms / 16.67); e.kx *= drag; e.ky *= drag; const inF = () => { e.x = clamp(e.x, f.x0, f.x1); e.y = clamp(e.y, f.y0, f.y1); }; if ((e.kx || e.ky) && e.st !== 'air' && e.st !== 'under') inF(); // 被打飞也不出屏幕
    if (e.stun > 0) { e.stun -= ms; e.vx = e.vy = 0; inF(); return; }
    const k = (e.slow > 0 ? e.slowK || 0.65 : 1) * (e.aff?.includes('rage') && e.hp < e.maxHp / 2 ? 1.35 : 1) * (this.foes.some((o) => o.ai === 'drum' && o !== e && hypot(o.x - e.x, o.y - e.y) < 150) ? 1.3 : 1); const dx = p.x - e.x; const dy = p.y - e.y; const d = hypot(dx, dy) || 1; if (e.st === 'walk' && Math.abs(dx) > 10) e.face = dx > 0 ? 1 : -1; // 正上方、正下方时别来回翻身
    // Boss 瞄准落石时暂停贴身伤害，留出走位窗口，避免刚被碰一下就免疫整次落石。
    const aiming = e.kind === 'boss' && e.st !== 'rush' && this.tele.some((q) => q.aimed && q.by === e);
    if (!aiming && e.st !== 'under' && e.st !== 'air' && d < e.r + 13 && this.hurtHero(e.atk * (e.st === 'rush' ? 1.25 : 1), e)) this.emit('bite', { e });
    e.t -= ms * k; if (e.ai === 'boss') { this.stepBoss(e, ms, s, dx, dy, d, k); inF(); return; }
    if (e.st === 'rush') { const v = e.rv * s; e.x += cos(e.ra) * v; e.y += sin(e.ra) * v; if (e.t <= 0 || e.x < f.x0 || e.x > f.x1 || e.y < f.y0 || e.y > f.y1) { e.st = 'rest'; e.t = 750; } inF(); return; }
    if (e.st === 'air') { e.air += ms; const q = min(1, e.air / e.airT); e.x = e.sx + (e.tx - e.sx) * q; e.y = e.sy + (e.ty - e.sy) * q; if (q >= 1) { e.st = 'rest'; e.t = 800; } return; }
    if (e.st === 'under') { if (e.t <= 0) { e.st = 'rest'; e.t = 900; } return; }
    if (e.st === 'wind') { if (e.t <= 0) this.act(e, d); return; } if (e.st === 'rest') { if (e.t <= 0) { e.st = 'walk'; e.t = 900 + Math.random() * 1400; } return; }
    // 走位：近身的往前冲，远程的保持距离，互相推开
    const keep = { shoot: 190, lob: 210, fan: 170, call: 230, heal: 220, drum: 190, ring: 90, breath: 80, blink: 180 }[e.ai] || 0; let dir = keep ? (d > keep + 25 ? 1 : d < keep - 35 ? -0.8 : 0) : 1; let ax = (dx / d) * dir; let ay = (dy / d) * dir; if (keep && !dir) { // 站好位置：站一会儿，再走几步换个地方（12-26 前是一直左右平移，看着像在飘）
      e.wk = (e.wk || 0) - ms; if (e.wk <= -900) { e.wk = 650 + Math.random() * 450; e.wd = e.x < f.x0 + 60 ? (dy > 0 ? -1 : 1) : e.x > f.x1 - 60 ? (dy > 0 ? 1 : -1) : Math.random() < 0.5 ? 1 : -1; } if (e.wk > 0) { ax = (-dy / d) * 0.85 * e.wd; ay = (dx / d) * 0.85 * e.wd; } }
    if (e.ai === 'dive') { ax += sin(this.t / 520 + e.hop) * 0.6; ay += cos(this.t / 610 + e.hop) * 0.45; } for (const o of this.foes) if (o !== e) { const ox = e.x - o.x; const oy = e.y - o.y; const od = hypot(ox, oy) || 1; const m = e.r + o.r; if (od < m) { ax += (ox / od) * 0.9; ay += (oy / od) * 0.9; } }
    const go = hypot(ax, ay) > 0.12; const ez = 1 - Math.exp(-ms / 110); e.vx += (ax - e.vx) * ez; e.vy += (ay - e.vy) * ez; const pu = pulse(e, s, go); e.x += e.vx * pu * e.sp * k * s; e.y += e.vy * pu * e.sp * k * s; inF(); // 起步、停下都有个过程；蹦着走的只在腾空时往前
    if (e.t <= 0) this.ready(e, dx, dy, d);
  }
  // 要出招了：先亮预警
  ready(e, dx, dy, d) {
    const p = this.p; const a = atan2(dy, dx); const el = BUL[e.skill] || (this.theme.key === 'ice' ? 'ice' : this.theme.key === 'lava' ? 'fire' : 'dark'); const wind = (t) => { e.st = 'wind'; e.t = t; e.wT = t; e.ra = a; }; const again = (t) => { e.t = t; }; this.emit('wind', { e });
    switch (e.ai) {
      case 'dash': case 'dive': { if (d > 260) return again(500); const T = e.ai === 'dive' ? 520 : 720; wind(T); this.warn({ k: 'line', x: e.x, y: e.y, a, len: 230, w: e.r * 1.5, T, by: e }); return; }
      case 'leap': { e.st = 'air'; e.air = 0; e.airT = 850; e.sx = e.x; e.sy = e.y; e.tx = p.x; e.ty = p.y; this.warn({ k: 'circle', x: p.x, y: p.y, r: 52, T: 850, dmg: e.atk * 1.2, el: 'rock', by: e }); return; }
      case 'burrow': { e.st = 'under'; e.t = 1500; this.emit('fx', { n: 'dig', x: e.x, y: e.y }); this.after(650, () => { if (e.dead) return; e.x = p.x; e.y = p.y; this.warn({ k: 'circle', x: p.x, y: p.y, r: 44, T: 800, dmg: e.atk * 1.2, el: 'rock', by: e }); }); return; }
      case 'shoot': case 'fan': case 'blink': case 'ring': wind(520); return;
      case 'lob': { wind(300); this.emit('lobFoe', { x: e.x, y: e.y - 30, x2: p.x, y2: p.y, T: 950, el }); this.warn({ k: 'circle', x: p.x, y: p.y, r: 44, T: 950, dmg: e.atk * 1.15, el: e.skill === 'root' ? 'rock' : el, pool: e.skill === 'root' }); return; }
      case 'breath': { if (d > 135) return again(250); wind(700); this.warn({ k: 'cone', x: e.x, y: e.y, a, r: 135, w: 0.45, T: 700, dmg: e.atk * 1.2, el: 'fire', by: e }); return; }
      case 'bomb': { if (d > 80) return again(120); wind(750); this.warn({ k: 'circle', x: e.x, y: e.y, r: 62, T: 750, dmg: e.atk * 1.3, el, by: e }); return; }
      case 'tank': e.guard = 1800; this.emit('fx', { n: 'guard', x: e.x, y: e.y }); return again(4200);
      case 'trail': this.pools.push({ x: e.x, y: e.y, r: 34, t: 3600, el: e.skill === 'puddle' ? 'fire' : 'slime', dmg: e.atk * 0.5 }); return again(1100);
      case 'call': if (this.foes.length < 9 && e.n < 3) { e.n++; wind(700); } else again(3000); return;
      case 'heal': for (const o of this.foes) if (o !== e && o.hp < o.maxHp && hypot(o.x - e.x, o.y - e.y) < 190) { o.hp = min(o.maxHp, o.hp + o.maxHp * (o.kind === 'boss' ? 0.01 : 0.15)); this.emit('fx', { n: 'heal', x: o.x, y: o.y }); } return again(2600);
      default: return again(2000);
    }
  }
  act(e, d) {
    const p = this.p; const a = atan2(p.y - 14 - e.y, p.x - e.x); const el = BUL[e.skill] || (this.theme.key === 'ice' ? 'ice' : this.theme.key === 'lava' ? 'fire' : 'dark'); e.st = 'rest'; e.t = 600; e.vx = e.vy = 0; const y = e.y - e.size * 0.2; this.emit('act', { e, el, a });
    if (e.ai === 'dash' || e.ai === 'dive') { e.st = 'rush'; e.rv = 420; e.t = 540; this.emit('rush', { x: e.x, y: e.y }); } else if (e.ai === 'shoot') this.bullet(e.x, y, a, 165, e.atk, el, 10); else if (e.ai === 'fan' || e.ai === 'blink') for (const o of [-0.32, 0, 0.32]) this.bullet(e.x, y, a + o, 150, e.atk * 0.85, el, 8); else if (e.ai === 'ring') for (let i = 0; i < 8; i++) this.bullet(e.x, y, (i * PI) / 4 + 0.2, 125, e.atk * 0.8, el, 8);
    else if (e.ai === 'call') { for (const o of [-1, 1]) { const m = this.theme.mobs[(e.n + (o > 0 ? 1 : 0)) % this.theme.mobs.length]; const c = mobOf(this.L, m); c.key = mobKeyOf(c.img); c.hp = c.maxHp = round(c.hp * 0.25); c.atk *= ATK * 0.7 * this.ease; c.mini = true; this.place(c, clamp(e.x + o * 40, 40, this.width - 40), e.y + 14); } } else if (e.ai === 'bomb') { e.pop = e.mini = true; e.ai = 'walk'; this.kill(e); }
  }
  stepBoss(e, ms, s, dx, dy, d, k) {
    const p = this.p; const f = this.field; const S = BOSS[this.theme.key]; const list = e.rage ? [...S.a, S.b] : S.a; const q = e.rage ? 0.78 : 1; const el = S.el; const a = atan2(dy, dx); const done = (t = 1300) => { e.st = 'walk'; e.t = t * q; };
    if (e.st === 'walk') { const w = d > 70 ? 1 : 0; const ez = 1 - Math.exp(-ms / 160); e.vx += ((dx / d) * w - e.vx) * ez; e.vy += ((dy / d) * w - e.vy) * ez; e.x += e.vx * 46 * k * s; e.y += e.vy * 46 * k * s; if (e.t > 0) return; const m = list[e.n++ % list.length]; e.mv = m; e.c = 0; this.emit('wind', { e, boss: true });
      if (m === 'charge') { e.st = 'wind'; e.t = 800 * q; e.ra = a; this.warn({ k: 'line', x: e.x, y: e.y, a, len: 420, w: 62, T: 800 * q, by: e }); } else if (m === 'slam') { e.st = 'air'; e.air = 0; e.airT = 950 * q; e.sx = e.x; e.sy = e.y; e.tx = p.x; e.ty = p.y; this.warn({ k: 'circle', x: p.x, y: p.y, r: 84, T: 950 * q, dmg: e.atk * 1.3, el, by: e }); } else { e.st = 'cast'; e.t = 600; } return; }
    if (e.st === 'wind') { if (e.t <= 0) { e.st = 'rush'; e.t = 800; } return; }
    if (e.st === 'rush') { e.x += cos(e.ra) * 480 * s; e.y += sin(e.ra) * 480 * s; if (e.t <= 0 || e.x <= f.x0 || e.x >= f.x1 || e.y <= f.y0 || e.y >= f.y1) { this.emit('land', { x: e.x, y: e.y, r: 60, el: 'rock', kind: 'circle' }); if (++e.c < (e.rage ? 3 : 1)) { const b = atan2(p.y - e.y, p.x - e.x); e.st = 'wind'; e.t = 520; e.ra = b; this.warn({ k: 'line', x: e.x, y: e.y, a: b, len: 420, w: 62, T: 520, by: e }); } else done(1700); } return; }
    if (e.st === 'air') { e.air += ms; const z = min(1, e.air / e.airT); e.x = e.sx + (e.tx - e.sx) * z; e.y = e.sy + (e.ty - e.sy) * z; if (z >= 1) { for (let i = 0; i < (e.rage ? 14 : 10); i++) this.bullet(e.x, e.y, (i * 2 * PI) / (e.rage ? 14 : 10), 135, e.atk * 0.7, el, 9); if (++e.c < (e.rage ? 2 : 1)) { e.air = 0; e.sx = e.x; e.sy = e.y; e.tx = p.x; e.ty = p.y; this.warn({ k: 'circle', x: p.x, y: p.y, r: 84, T: e.airT, dmg: e.atk * 1.3, el, by: e }); } else done(1500); } return; }
    if (e.t > 0) return; const y = e.y - 40; this.emit('act', { e, el, a, boss: true }); // cast：一下一下放
    if (e.mv === 'fan') { const n = e.rage ? 9 : 7; for (let i = 0; i < n; i++) this.bullet(e.x, y, a + (i - (n - 1) / 2) * 0.22, 160, e.atk * 0.8, el, 9); if (++e.c < 3) e.t = 620 * q; else done(); }
    else if (e.mv === 'ring') { const n = e.rage ? 18 : 14; for (let i = 0; i < n; i++) this.bullet(e.x, y, (i * 2 * PI) / n + e.c * 0.2, 130, e.atk * 0.75, el, 9); if (++e.c < 3) e.t = 750 * q; else done(); }
    else if (e.mv === 'spiral') { for (let i = 0; i < 3; i++) this.bullet(e.x, y, e.c * 0.32 + (i * 2 * PI) / 3, 125, e.atk * 0.7, el, 8); if (++e.c < (e.rage ? 26 : 18)) e.t = 130; else done(1600); }
    else if (e.mv === 'rain') { const n = e.rage ? 7 : 5; for (let i = 0; i < n; i++) this.warn({ k: 'circle', x: i ? f.x0 + Math.random() * (f.x1 - f.x0) : p.x, y: i ? f.y0 + 40 + Math.random() * (f.y1 - f.y0 - 40) : p.y, r: 50, T: 1000, dmg: e.atk, el, pool: el !== 'ice' && el !== 'dark' && i < 4, fall: true }); if (++e.c < 2) e.t = 1100 * q; else done(1500); }
    else if (e.mv === 'call') { if (this.foes.length < 6) for (const m of pickMobs(this.theme, e.rage ? 3 : 2, 3)) { const c = dressMob(mobOf(this.L, m)); c.key = mobKeyOf(c.img); c.hp = c.maxHp = round(c.hp * 0.45); c.atk *= ATK * 0.8 * this.ease; this.place(c, clamp(e.x + (Math.random() - 0.5) * 220, 40, this.width - 40), clamp(e.y + 30 + Math.random() * 60, f.y0, f.y1)); } done(1500); }
    else done();
  }

  // ---------- 打完一间房 ----------
  clear() {
    this.p.spin = 0; // 打完了还在转的旋风斩停下
    const k = this.room.k; const L = this.L; const g = this.got; const D = this.drops; this.buls = []; this.tele = []; this.pools = []; this.shots = []; const p = this.p; const at = { x: this.width / 2, y: (this.field.y0 + this.field.y1) / 2 - 40 }; const gear = (it) => { if (!it) return; g.items.push(it); this.orb(at.x, at.y, 'gear', { it }); }; const stone = (n) => { g.stones += n; for (let i = 0; i < min(8, n); i++) this.orb(at.x, at.y, 'stone'); };
    this.emit('clear', { k, perfect: !this.roomHurt }); if (k === 'boss' && !this.roomHurt) g.nohit = 1;
    if (this.mode === 'tower') { const f = this.floor; g.reached = f; g.xp += fightXp(k, L); if (f % 5 === 0) stone(1); if (k === 'boss' && f > this.best) { gear(D.gear?.(L, 0, false, f >= 50 ? 4 : 3)); stone(5); g.sun += 10; } this.heal(p.max * 0.12); this.phase = 'loot'; this.blessNext = k === 'boss' || f % 2 === 1; }
    else {
      g.reached = this.floor; g.xp += round(fightXp(k, L) * (k === 'fight' ? 0.8 : 1)); if (k === 'fight') { stone(1 + (this.room.r === 'stone' ? 3 : 0)); if (this.room.r === 'gear' || Math.random() < 0.12) gear(D.gear?.(L, this.room.r === 'gear' ? 0.6 : 0)); } if (k === 'elite') { stone(3); gear(D.gear?.(L, 1.5)); }
      if (k === 'boss') { stone(8); g.sun += 20; for (const it of D.boss?.(L) || []) gear(it); this.phase = 'win'; this.wait = 2600; this.cleared = true; this.emit('win'); return; } this.phase = 'loot'; this.blessNext = true;
    }
    this.good = k === 'elite' ? 2 : this.room.r === 'bless' ? 1.5 : this.progress * 0.08; this.twice = this.room.r === 'bless' ? 1 : 0; this.wait = k === 'boss' ? 1900 : g.items.length && this.orbs.some((o) => o.k === 'gear') ? 1700 : 850;
  }
  // 画面每帧调：把战斗之外的等待往前推
  step(ms) {
    if (this.phase === 'loot' || this.phase === 'win') { this.wait -= ms; this.t += ms; const p = this.p; const mv = hypot(p.mx, p.my); p.moving = mv > 0.12; if (p.moving) { p.x = clamp(p.x + p.mx * 0.168 * ms, this.field.x0, this.field.x1); p.y = clamp(p.y + p.my * 0.168 * ms, this.field.y0, this.field.y1); } this.stepOrbs(ms, ms / 1000); this.stepFol(ms, ms / 1000); if (this.wait <= 0) { if (this.phase === 'win') { this.over = 'win'; this.phase = 'end'; this.emit('end', { win: true }); } else if (this.blessNext) this.askBless(); else this.openDoors(); } return; }
    let left = ms; while (left > 0) { this.step1(min(25, left)); left -= 25; }
  }
  askBless() { this.choices = rollBless(this.B, { good: this.good || 0, team: this.fol.some((f) => f.role.dmg) }); if (!this.choices.length) { this.openDoors(); return; } this.phase = 'bless'; this.emit('bless'); }
  pick(k) { if (this.phase !== 'bless' || !this.choices.includes(k)) return; this.gain(k); if (this.twice > 0) { this.twice--; this.askBless(); } else this.openDoors(); }
  gain(k) { this.B[k] = (this.B[k] || 0) + 1; this.got.bless = ++this.blessN; const p = this.p; if (k === 'hp') { const n = round(this.H.hp * 0.2); p.max += n; this.heal(n + p.max * 0.1); } if (k === 'life') p.revive++; this.emit('gain', { key: k }); }
  leaveRoom() { this.openDoors(); } // 石碑、商人走完
  openDoors() {
    this.phase = 'doors'; const y = this.field.y0 + 6; const at = (n, i) => (n === 1 ? this.width / 2 : this.width / 2 + (i ? 88 : -88)); let ds;
    if (this.mode === 'tower') ds = [{ k: 'up' }, { k: 'exit' }];
    else if (this.rm >= this.rooms - 1) ds = [{ k: 'down' }]; else if (this.rm === this.rooms - 2) ds = [{ k: this.floor === 3 ? 'boss' : 'elite' }];
    else { const calm = ['camp', 'shop', 'quiz'].filter((k) => k !== this.room.k && !(k === 'camp' && this.p.hp > this.p.max * 0.85)); const war = [{ k: 'fight', r: 'gear' }, { k: 'fight', r: 'stone' }, { k: 'fight', r: 'bless' }, { k: 'elite' }].sort(() => Math.random() - 0.5); ds = [war[0], Math.random() < 0.6 && this.calmF !== this.floor && calm.length ? { k: calm[Math.floor(Math.random() * calm.length)] } : war[1]]; if (Math.random() < 0.5) ds.reverse(); }
    this.doors = ds.map((d, i) => ({ ...d, x: at(ds.length, i), y })); this.emit('doors');
  }
  go(d) {
    if (d.k === 'exit') { this.over = 'stop'; this.phase = 'end'; this.emit('end', { win: true }); return; } if (d.k === 'up') { this.floor++; this.enter({ k: 'fight' }); return; }
    if (d.k === 'down') { this.floor++; this.rm = 0; this.emit('floor'); this.enter({ k: 'fight' }); return; } this.rm++; if (['camp', 'shop', 'quiz'].includes(d.k)) this.calmF = this.floor; this.enter({ k: d.k, r: d.r });
  }
}
