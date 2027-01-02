// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, screen } from '../dom/globals.js';
// 数据层：所有记录都是「只追加」的事件，状态从事件推算出来
// 这样平板和 PC 两边的数据可以直接按事件 id 合并，不会互相覆盖
// 所有规则检查（余额、上限、重复记录）都在这里做，界面上漏检也不会出错

import {
  TASKS, EXERCISES, ZOMBIES, REWARDS, BADGES, PLANTS, CATEGORIES,
  DEFAULT_SETTINGS, ZOMBIE_DAYS, TALK, STARTER_GIFT, PLAN_BONUS, levelInfo, levelPack, LV_CHESTS, LV_RETRO, LV_FRAMES, ACH_FRAMES,
  BOSSES, XMAS, GRAD_WINDOW, GRAD_DAYS, HABIT_SUN, WISH_MAX, FUSIONS, SEED_TYPES,
  BOSS_HEAL_END, SURPRISE_MULT, FOCUS_MULT, SPORTS, sportSun, SKINS, SKIN_V3, SKIN_V3_READY, SKIN_THEMES, SKIN_SERIES, SKIN_RARITY_PERK, SKIN_SKILLS, BOSS_VARIANTS, LEVELS, WORLDS, ADV_MODES, UPGRADE_COST, SHARD_COST, MAX_PLANT_LEVEL, RAID_HOUR, RAID_REWARD, TITLES, FRAMES,
  GIFT_DAILY, KID_FIELDS, MAP_FIELDS, PLAYS, BATTLE, TEAM_GOAL, LAB, BODY_SEED, KNOWN_FUSIONS, HIDDEN_PLANTS, HIDDEN, GAME_PLANTS, GP_SHARD,
  MAX_STAR, STAR_COST, TALENT_LVS, TALENT_RESET, AWAKEN, EXPEDITION, EXP_CAP, TROPHY, EXP_SPOTS, EXP_RARITY, GRASS_DAY, LESSON, KEYS, SUBJ_SEED, subjOfUnit, MATH_UNITS_BY_GRADE, ARENA, arenaBox, MBOSS,
} from './data.js';
import { makeBank, moneyLeft, TERMS, POT_MIN } from './bank.js';
import { SHOPS, goodOf, isShop, readShop, seeGood } from './sunshop.js';
import { mergeState, sameState, emptyState, mergeProfile } from './merge.js';
import * as P from './platform.js';
import { makes as makesOf, MK_MAX as MK_TOP } from './make-log.js';
import { mapKeyFor, mapOf, DUAL, BATTLE_MAPS } from './maps.js';
import { rollItem, ENHANCE, SALVAGE, BAG_MAX, TOKEN, tokenOk, leadOf, LEAD_MAX, itemScore, SETS } from './gear.js';
import { heroLevel } from './dgcore.js';
import { canWear, SKIN_OWNER, plantSkins, isMade, setMadeOf } from './art.js';
import { CH, gameSun, WEEK_TIERS, rankGain, rankOf } from './chessrank.js';
import { habitName } from './foes.js';
import { MOBS, MOB_BOSSES, chessThemeIdx, towerThemeIdx } from './monsters.js';
import { THEMES } from './dgcore.js';

// 地址带 ?nosync 时是测试模式：不同步到 PC，并且用单独的一份本机存储，绝不碰真实数据
const NO_SYNC = P.isTest;
const NS = NO_SYNC ? 'garden-guard-test' : 'garden-guard';
const LS_KEY = `${NS}-state-v1`;
const LS_DEVICE = 'garden-guard-device';
const LS_SYNC = `${NS}-last-sync`;
const LS_FAM = `${NS}-family-id`; // 这台设备上的记录是哪一家的（服务器给的编号）
const LS_OFF = `${NS}-off`; // 服务器的总开关收起了哪几个游戏；没网时用最后一次收到的
const LS_SEEN = `${NS}-seen`;
const LS_PIN = `${NS}-pin`;
const LS_FAMILY_KEY = 'garden-guard-family-key';
const LS_KID = `${NS}-kid`; // 这台设备上次是谁在玩
const LS_BIND = `${NS}-bind`; // 这台设备固定给谁用（空 = 共用）

// 多个孩子：每条记录带 kid 字段；以前的老记录没有这个字段，算第一个孩子的
export const FIRST_KID = 'k1';
const kidOf = (e) => e.kid || FIRST_KID;

export function dayOf(ts = Date.now()) {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  return dayOf(new Date(y, m - 1, d + n).getTime());
}

// 这一周的周一
export function weekStart(day) {
  const [y, m, d] = day.split('-').map(Number);
  return addDays(day, -((new Date(y, m - 1, d).getDay() + 6) % 7));
}

// 一串日期（已排序、不重复）里最长连续几天
function bestRun(days) {
  let best = 0; let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i && daysBetween(days[i - 1], days[i]) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}
export function daysBetween(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 864e5);
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function hashKidPin(pin) {
  return hashPin('kid:' + pin);
}

export function hashPin(pin) {
  // 只为防孩子随手看到，不是安全加密
  let h = 2166136261;
  for (const c of 'garden:' + pin) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h.toString(16);
}

function safeGet(key) {
  return P.storageGet(key);
}
function safeSet(key, val) {
  return P.storageSet(key, val);
}
function readJson(key, fallback) {
  try { return JSON.parse(safeGet(key)) ?? fallback; } catch { return fallback; }
}

export const deviceId = (() => {
  let id = safeGet(LS_DEVICE);
  if (!id) {
    const kind = P.deviceKind();
    id = `${kind}-${Math.random().toString(36).slice(2, 6)}`;
    safeSet(LS_DEVICE, id);
  }
  return id;
})();

// ---------- 读写本机存储 ----------

export const storage = { error: false };
let state = load();
const listeners = new Set();

function load() {
  const raw = safeGet(LS_KEY);
  if (!raw) return emptyState();
  try {
    const s = JSON.parse(raw);
    if (Array.isArray(s.events)) return s;
    throw new Error('格式不对');
  } catch {
    // 数据坏了：先原样存一份，再从空开始（PC 上还有一份，同步后会补回来）
    safeSet(`${LS_KEY}-corrupt-${Date.now()}`, raw);
    return emptyState();
  }
}

let persistTimer = 0; let persistFirst = 0; // 合并写，见下面 persistSoon
function persist() {
  // 写失败（比如存储满了）时界面会显示红色警告
  clearTimeout(persistTimer); persistTimer = 0; persistFirst = 0;
  storage.error = !safeSet(LS_KEY, JSON.stringify(state));
}
// 合并写（2026-12-12 夜，性能）：以前每记一条都整份 JSON.stringify + 写存储；现在界面照样马上刷新，写存储攒 0.4 秒（最多攒 2 秒）一起写。
// 切到后台、关页面之前一定先写完（下面的 visibilitychange / pagehide；小程序 onHide 时迷你 DOM 也会发 visibilitychange）
function persistSoon() {
  const now = Date.now();
  if (!persistFirst) persistFirst = now;
  clearTimeout(persistTimer);
  persistTimer = setTimeout(persist, now - persistFirst > 1600 ? 0 : 400);
}
export function flushSave() { if (persistTimer) persist(); }
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); });
if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('pagehide', flushSave); window.addEventListener('beforeunload', flushSave); }

// kid：只有这个孩子算出来的东西会变（addEvent 记了一条只跟自己有关的记录），别的孩子算好的那份留着不用重算（12-27）
// 不传：全部重算（改设置、改档案、同步合并、导入、撤销 / 确认、兄弟之间互相看得到的记录……拿不准的都走这条）
function notify(kid) {
  if (kid) derivedCache.delete(kid); else derivedCache = new Map();
  for (const fn of listeners) fn();
}

function save(kid) {
  persistSoon();
  notify(kid);
  scheduleSync();
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// 同一台设备上同时开了两个窗口（比如桌面图标 + 浏览器标签）时，互相合并而不是互相覆盖
P.onStorageChange(LS_KEY, (raw) => {
  try {
    const other = JSON.parse(raw);
    const next = mergeState(state, other);
    if (!sameState(next, state)) { state = next; notify(); }
    if (!sameState(next, other)) persist();
  } catch { /* 忽略 */ }
});

export function getRaw() {
  return state;
}

// 设置分两层：全家默认 + 某个孩子单独的（字段名后面加 @孩子id，比如 dailyCap@k2）
// 单独设置为 null 表示「跟全家一样」
export function settings(kid = currentKid()) {
  const s = state.settings || {};
  const out = { ...DEFAULT_SETTINGS, ...s };
  for (const f of MAP_FIELDS) out[f] = { ...(s[f] || {}) };
  for (const f of KID_FIELDS) {
    const v = s[`${f}@${kid}`];
    if (v == null) continue;
    out[f] = MAP_FIELDS.includes(f) ? { ...out[f], ...v } : v;
  }
  // 雾海传说 3.2.0 起单独一行；没单独设过的，跟着家长原来给「地下城」定的走
  if (out.playOff.dun == null && out.playOff.dungeon) out.playOff.dun = true;
  return out;
}

// 这个孩子哪些设置是单独调过的
export function kidOverrides(kid) {
  const s = state.settings || {};
  return KID_FIELDS.filter((f) => s[`${f}@${kid}`] != null && (typeof s[`${f}@${kid}`] !== 'object' || Object.keys(s[`${f}@${kid}`]).length));
}

// scope = 'all'（全家统一，会清掉每个孩子在这一项上的单独设置）或孩子 id
export function setScopedSettings(scope, patch) {
  if (scope === 'all' || kids().length < 2) {
    const out = { ...patch };
    for (const k of kids()) for (const f of Object.keys(patch)) if (KID_FIELDS.includes(f) && (state.settings || {})[`${f}@${k.id}`] != null) out[`${f}@${k.id}`] = null;
    setSettings(out);
  } else {
    setSettings(Object.fromEntries(Object.entries(patch).map(([f, v]) => [KID_FIELDS.includes(f) ? `${f}@${scope}` : f, v])));
  }
}

// 改「地下城」以前，先把雾海传说现在是开是关定下来（各归各的，不会改一个动两个）
function pinDun() {
  const s = state.settings || {}; const all = s.playOff || {}; if (all.dun != null) return; const patch = { playOff: { ...all, dun: !!all.dungeon } };
  for (const k of kids()) { const o = s[`playOff@${k.id}`]; if (o && o.dun == null && o.dungeon != null) patch[`playOff@${k.id}`] = { ...o, dun: !!o.dungeon }; }
  setSettings(patch);
}
// 某一项开关 / 阳光：全家统一时还要清掉每个孩子在这一项上的单独值
export function setScopedEntry(scope, field, key, value) {
  if (field === 'playOff' && key === 'dungeon') pinDun();
  const s = state.settings || {};
  if (scope === 'all' || kids().length < 2) {
    const patch = { [field]: { ...(s[field] || {}), [key]: value } };
    for (const k of kids()) {
      const o = s[`${field}@${k.id}`];
      if (o && key in o) { const c = { ...o }; delete c[key]; patch[`${field}@${k.id}`] = c; }
    }
    setSettings(patch);
  } else {
    setSettings({ [`${field}@${scope}`]: { ...(s[`${field}@${scope}`] || {}), [key]: value } });
  }
}

// 改「全家」会盖掉哪几个孩子单独调过的（家长中心改之前先问一句）；表里的一格写 key
export function overriddenBy(field, key = null) {
  const s = state.settings || {};
  const old = field === 'playOff' && key === 'dun' && s.playOff?.dun == null ? 'dungeon' : key; // 雾海没单独设过：看「地下城」那一格
  return kids().filter((k) => { const v = s[`${field}@${k.id}`]; return v != null && (key == null || (typeof v === 'object' && (key in v || old in v))); }).map((k) => k.id);
}
// 这个孩子单独调过的全部不要了，跟全家一样
export function clearOverrides(kid) { setSettings(Object.fromEntries(kidOverrides(kid).map((f) => [`${f}@${kid}`, null]))); }
export const setPlayOff = (mode, off, scope = 'all') => setScopedEntry(scope, 'playOff', mode, !!off);
export const setMiniOn = (g, on, scope = 'all') => setScopedEntry(scope, 'miniSet', g, !!on);

// ---------- 孩子档案 ----------

function kidMap() {
  const map = { ...(state.kids || {}) };
  // 老数据只有一个 profile：当作第一个孩子
  if (state.profile) map[FIRST_KID] = mergeProfile(state.profile, map[FIRST_KID]);
  return map;
}

// 全部孩子（按加入先后）
export function kids() {
  return Object.entries(kidMap())
    .filter(([, p]) => p && !p.deleted && p.nickname)
    .map(([id, p]) => ({ id, ...p }))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0) || (a.id < b.id ? -1 : 1));
}

let curKid = safeGet(LS_KID) || '';
export function currentKid() {
  const list = kids();
  if (list.some((k) => k.id === curKid)) return curKid;
  return list[0]?.id || FIRST_KID;
}
export function setCurrentKid(id, { remember = true } = {}) {
  if (id === curKid) return;
  curKid = id;
  if (remember) safeSet(LS_KID, id);
  notify();
}
export function boundKid() {
  const b = safeGet(LS_BIND) || '';
  return kids().some((k) => k.id === b) ? b : '';
}
export function setBoundKid(id) {
  safeSet(LS_BIND, id || '');
  notify();
}
// 家里只有一个孩子时，不显示兄弟合作的徽章
// 旧皮肤系列的勋章已经集不到了：拿到过的才列出来（all = 算勋章时用，全部都要）
export function badgeList(all = false) {
  const multi = kids().length > 1; const got = all ? null : derive().badges;
  return BADGES.filter((b) => (!b.multi || multi) && (all || !b.old || got.includes(b.key)));
}
export function kidName(id) {
  return kidMap()[id]?.nickname || '孩子';
}

export function profile(kid = currentKid()) {
  return kidMap()[kid] || null;
}
// 性别：'boy' / 'girl' / ''（还没选）。孩子在档案里选一次，之后只有家长中心能改
export function genderOf(kid = currentKid()) {
  const g = kidMap()[kid]?.gender;
  return g === 'boy' || g === 'girl' ? g : '';
}
export function chooseGender(g) {
  if (g !== 'boy' && g !== 'girl') fail('选男孩还是女孩');
  if (genderOf()) fail('性别已经选好了，要改请爸爸妈妈在家长中心改');
  setProfile({ gender: g });
}

// weak：首次创建时用最低优先级，PC 上已有的档案和密码会胜出（防止清数据后被孩子改密码）
export function setProfile(patch, { weak = false, kid = currentKid() } = {}) {
  const ts = weak ? 1 : Date.now();
  const cur = kidMap()[kid] || { createdAt: Date.now() };
  state.kids = { ...(state.kids || {}), [kid]: { ...cur, ...patch, updatedAt: ts } };
  save();
}

// 家长添加孩子：返回新孩子的 id
export function addKid(p) {
  if (!p?.nickname) fail('给孩子起个昵称');
  const id = `k_${uid()}`;
  const now = Date.now();
  state.kids = { ...(state.kids || {}), [id]: { ...p, createdAt: now, updatedAt: now } };
  save();
  giveStarterGift(id);
  return id;
}

export function setKidPin(kid, pin) {
  setProfile({ pinHash: pin ? hashKidPin(pin) : null }, { kid });
}
export function checkKidPin(kid, pin) {
  const h = profile(kid)?.pinHash;
  return !h || h === hashKidPin(pin);
}

export function setSettings(patch, { weak = false } = {}) {
  const ts = weak ? 1 : Date.now();
  const cur = state.settings || {};
  const _at = { ...(cur._at || {}) };
  for (const k of Object.keys(patch)) _at[k] = ts;
  state.settings = { ...cur, ...patch, _at, updatedAt: Math.max(cur.updatedAt || 0, ts) };
  save();
}

// ---------- 家长密码（连续输错会锁定） ----------

export function checkPin(pin) {
  return !!settings().pinHash && settings().pinHash === hashPin(pin);
}

// who = '' 是家长密码；传孩子 id 就是这个孩子自己的密码，各自单独计数
const pinKey = (who) => (who ? `${LS_PIN}-${who}` : LS_PIN);
export function pinLockLeft(who = '') {
  const p = readJson(pinKey(who), { fails: 0, until: 0 });
  return Math.max(0, (p.until || 0) - Date.now());
}

export function pinFailed(who = '') {
  const p = readJson(pinKey(who), { fails: 0, until: 0 });
  p.fails = (p.fails || 0) + 1;
  if (p.fails % 3 === 0) p.until = Date.now() + 30_000 * 2 ** (p.fails / 3 - 1);
  safeSet(pinKey(who), JSON.stringify(p));
  return pinLockLeft(who);
}

export function pinPassed(who = '') {
  safeSet(pinKey(who), JSON.stringify({ fails: 0, until: 0 }));
}

// ---------- 庆祝记录（每台设备各自记，避免同一个庆祝弹两次） ----------

// 每个孩子各记各的；第一个孩子沿用老的存储名
const seenKey = (kid) => (kid === FIRST_KID ? LS_SEEN : `${LS_SEEN}-${kid}`);
// 第一次进任务页、商店页的带路讲解：这台设备上这个孩子看过没有
const guideKey = (kid) => `garden-guard-guide-${kid}`;
export function guideSeen(key, kid = currentKid()) { return (readJson(guideKey(kid), []) || []).includes(key); }
export function markGuide(key, kid = currentKid()) { const l = readJson(guideKey(kid), []) || []; if (!l.includes(key)) safeSet(guideKey(kid), JSON.stringify([...l, key])); }
export function getSeen(kid = currentKid()) {
  return readJson(seenKey(kid), null);
}
export function setSeen(seen, kid = currentKid()) {
  safeSet(seenKey(kid), JSON.stringify(seen));
}

export function taskSun(task, kid = currentKid()) {
  const custom = settings(kid).taskSun?.[task.key];
  return Number.isFinite(custom) ? custom : task.sun;
}

// ---------- 任务库 ----------

// 全部任务 = 内置任务库 + 家长自定义的任务
export function taskList() {
  return [...TASKS, ...(settings().customTasks || []).map((t) => ({ ...t, custom: true }))];
}
export function findTask(key) {
  return taskList().find((t) => t.key === key);
}
export function isTaskEnabled(t, kid = currentKid()) {
  const en = settings(kid).enabledTasks || {};
  return t.key in en ? !!en[t.key] : !t.off;
}
// 孩子能看到的任务（家长启用的）
export function activeTasks(kid = currentKid()) {
  return taskList().filter((t) => isTaskEnabled(t, kid));
}
// 任务体检：这个孩子最近 days 天（建档不满就从建档那天算）每个任务做了几次（被拒、撤销的不算）
export function taskUsage(kid = currentKid(), days = 30) {
  const created = profile(kid)?.createdAt;
  const since = Math.min(days, created ? daysBetween(dayOf(created), dayOf()) + 1 : days);
  const from = addDays(dayOf(), -(since - 1));
  const dead = new Set(usable(state.events).filter((e) => e.type === 'reject' || e.type === 'undo').map((e) => e.ref));
  const count = {};
  for (const e of usable(state.events)) if (e.type === 'task' && kidOf(e) === kid && e.day >= from && !dead.has(e.id)) count[e.key] = (count[e.key] || 0) + 1;
  return { days: since, count };
}
// 最近 days 天被家长说「这次不算」几次（防乱点：太多的话提交前多问一句）
export function recentRejects(kid = currentKid(), days = 30) {
  const from = addDays(dayOf(), -(days - 1));
  // 点错了的（slip）、家长撤销了的都不算
  return [...derive(kid).verdict.values()].filter((e) => e.type === 'reject' && !e.slip && kidOf(e) === kid && e.day >= from).length;
}
export const REJECT_WARN = 5;
export function setTaskEnabled(key, on, scope = 'all') {
  setScopedEntry(scope, 'enabledTasks', key, !!on);
}
// 一次开、关一批（任务体检）：只存一次、只重画一次
export function setTasksEnabled(keys, on, scope = 'all') {
  const f = scope === 'all' || kids().length < 2 ? 'enabledTasks' : `enabledTasks@${scope}`; setSettings({ [f]: { ...((state.settings || {})[f] || {}), ...Object.fromEntries(keys.map((k) => [k, !!on])) } });
}
export function setTaskSun(key, sun, scope = 'all') {
  setScopedEntry(scope, 'taskSun', key, Math.max(0, Math.round(Number(sun) || 0)));
}
export function addCustomTask({ label, icon, cat, sun, freq, max }) {
  if (!label) fail('请填任务名称');
  if (!CATEGORIES[cat]) fail('请选一个类别');
  const t = {
    key: `c_${uid()}`, label: String(label).slice(0, 30), icon: icon || '⭐', cat,
    sun: Math.max(0, Math.min(500, Math.round(Number(sun) || 0))), freq: ['day', 'week', 'once'].includes(freq) ? freq : 'day',
    max: Math.max(1, Math.min(5, Math.round(Number(max) || 1))),
  };
  setSettings({ customTasks: [...(settings().customTasks || []), t] });
  return t;
}
export function removeCustomTask(key) {
  setSettings({ customTasks: (settings().customTasks || []).filter((t) => t.key !== key) });
}

// 每日惊喜：用日期算出来，同一天每台设备结果都一样
export function surpriseKeyFor(day, kid = currentKid()) {
  const pool = activeTasks(kid).filter((t) => (t.freq || 'day') === 'day' && t.cat !== 'star' && t.key !== 'hw_all').map((t) => t.key).sort();
  if (!pool.length) return null;
  let h = 7;
  for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}

// 同一毫秒里连着记几条（一局打完记成绩 + 阳光；12-27 起连写不再每条都重画，更容易撞上）：后一条的时间加 1 毫秒。
// 不然几条记录时间一样，同步合并后按「时间、编号」排，先后会乱；小游戏的「破了自己的纪录」也是比时间先后。
// 只在紧挨着的时候加（差不到 2 秒）：手机时间被往回调了就照手机的来，不会一直停在以前的时间上
let lastTs = 0;
function nextTs() {
  const now = Date.now();
  lastTs = now > lastTs || lastTs - now > 2000 ? now : lastTs + 1;
  return lastTs;
}
export function addEvent(e) {
  const ts = nextTs();
  const ev = { id: uid(), ts, day: dayOf(ts), device: deviceId, kid: currentKid(), ...e };
  state.events.push(ev);
  save(OWN_ONLY.has(ev.type) ? kidOf(ev) : undefined);
  return ev;
}
// 只有记录的主人自己的 derive 会读的记录（玩游戏时写得最多的那些）。
// 没列在这里的照旧全部重算：兄弟的 derive 也会读的（任务 / 运动 / 冒险 / 捣蛋虫、课堂算进全家 Boss 和合力宝箱，合买、送种子、心愿、撤销、确认、兑现……）
// 要往这里加：先看 derive 里所有读 allLive / all 的地方用不用这种记录；scripts/test-baddata.mjs 最后一段会查
const OWN_ONLY = new Set(['ask', 'mk', 'rdup', 'play', 'gquiz', 'quiz', 'mfix', 'mguide', 'bonus', 'card', 'battle', 'raid', 'chess',
  'dg_start', 'dg_run', 'dg_equip', 'dg_enhance', 'dg_salvage', 'dg_token', 'dg_team', 'dg_look', 'dg_tree',
  'upgrade', 'star', 'talent', 'awaken', 'skin', 'cskin', 'activate', 'expedition', 'exp_claim', 'piggy', 'bank',
  'fusion', 'lab_try', 'lab_shiny', 'lab_hint', 'lab_mystery', 'wild_use', 'seed_swap', 'lv_reward', 'growth']);

function fail(msg) {
  throw new Error(msg);
}

// ---------- 动作 ----------

export function completeTask(key, { approved }) {
  const t = findTask(key);
  if (!t) fail('没有这个任务');
  const d = derive();
  if (d.periodCount(t) >= t.max) fail({ day: '今天这项已经记满了', week: '这周这项已经记满了', once: '这项挑战已经完成啦' }[t.freq || 'day']);
  const rw = taskReward(t, d);
  const early = key === 'hw_all' ? hwEarly() : null;
  const ev = addEvent({ type: 'task', key, label: t.label, cat: t.cat, sun: rw.sun + (early?.now ? early.sun : 0), pending: !approved, ...(rw.surprise ? { surprise: true } : {}), ...(rw.focus ? { focus: true } : {}), ...(early?.now ? { early: true } : {}) });
  // 分科作业：家长启用了的那几科今天都打完了，自动记上「今天作业全部写完」（门槛、连胜、阳光都认它）
  // 以前孩子分科打卡、忘了点「全部写完」，门槛和连胜一直没触发
  const hw = HW_SUBJECTS.includes(key) ? autoHwAll(approved) : null;
  return hw ? { ...ev, autoHw: hw } : ev;
}

// 这次做这个任务能拿多少阳光：今日惊喜 / 本周主攻翻倍（不叠加）
export function taskReward(t, d = derive()) {
  const surprise = d.surpriseKey === t.key;
  const focus = focusTask(d.kid) === t.key;
  return { sun: taskSun(t) * (surprise ? SURPRISE_MULT : focus ? FOCUS_MULT : 1), surprise, focus };
}

// 每周主攻习惯：settings.focus = { 孩子: { key, week } }，只在选的那一周有效
export function focusTask(kid = currentKid()) {
  const f = (state.settings?.focus || {})[kid];
  return f && f.week === weekStart(dayOf()) && findTask(f.key) && isTaskEnabled(findTask(f.key), kid) ? f.key : null;
}
export function setFocusTask(kid, key) {
  const all = { ...(state.settings?.focus || {}) };
  if (key) all[kid] = { key, week: weekStart(dayOf()) }; else delete all[kid];
  setSettings({ focus: all });
}

// 早写完奖励：家长设了几点前（hwEarlyHour），在那之前记上「今天作业全部写完」多给 hwEarlySun 阳光
export function hwEarly(kid = currentKid()) {
  const s = settings(kid);
  if (!(s.hwEarlyHour > 0) || !(s.hwEarlySun > 0)) return null;
  return { hour: s.hwEarlyHour, sun: s.hwEarlySun, now: new Date().getHours() < s.hwEarlyHour };
}

export const HW_SUBJECTS = ['hw_chinese', 'hw_math', 'hw_english'];
function autoHwAll(approved) {
  const all = findTask('hw_all');
  if (!all || !isTaskEnabled(all)) return null;
  const subs = activeTasks().filter((x) => HW_SUBJECTS.includes(x.key));
  const d = derive();
  if (!subs.length || !subs.every((x) => d.periodCount(x) > 0) || d.periodCount(all) > 0) return null;
  const early = hwEarly();
  return addEvent({ type: 'task', key: 'hw_all', label: all.label, cat: all.cat, sun: taskSun(all) + (early?.now ? early.sun : 0), pending: !approved, auto: true, ...(early?.now ? { early: true } : {}) });
}

// 确认 / 撤销这类「指向另一条记录」的操作，归到那条记录的孩子名下
const refKid = (ev) => (ev ? { kid: kidOf(ev) } : {});

export function approve(ref) {
  const ev = usable(state.events).find((e) => e.id === ref);
  return addEvent({ type: 'approve', ref, label: ev?.label, sun: ev?.sun || 0, ...refKid(ev) });
}

// slip：孩子是点错了，不是没做到（不记进「被说不算」的次数）
export function reject(ref, { slip = false } = {}) {
  const ev = usable(state.events).find((e) => e.id === ref);
  return addEvent({ type: 'reject', ref, label: ev?.label, ...(slip ? { slip: true } : {}), ...refKid(ev) });
}

// 孩子撤回自己「先记下」的（2.30）：只能撤爸妈还没确认的。记成一条撤销，不算「这次不算」，也不影响诚实
export function takeBack(ref) {
  const d = derive(); const p = d.pending.find((e) => e.id === ref);
  if (!p) fail('这件已经确认过了，撤不回来');
  // 撤的是分科作业：靠它自动记上的「作业全部写完」一起撤
  if (HW_SUBJECTS.includes(p.key)) { const all = d.pending.find((e) => e.key === 'hw_all' && e.auto && e.day === p.day); if (all) undo(all.id); }
  return undo(ref);
}

export function finishExercise(mode, reps, sun, { pending = false } = {}) {
  const ex = EXERCISES[mode];
  return addEvent({ type: 'exercise', key: mode, label: ex.label, cat: 'sport', reps, sun, pending });
}

export function recordReps(mode, reps) {
  // 关卡没打完也记录做过的次数（用于累计徽章），但不发阳光；只用于摄像头计数
  if (reps > 0) return addEvent({ type: 'reps', key: mode, label: EXERCISES[mode].label, reps, sun: 0 });
}

function sameZombieToday(key) {
  const d = derive();
  return d.zombies.find((z) => z.key === key && z.day === d.day);
}

export function addZombie(key, note) {
  const z = ZOMBIES.find((x) => x.key === key);
  if (!z) fail('没有这种捣蛋虫');
  if (!note) fail('请写一句原因');
  if (sameZombieToday(key)) fail(`今天已经记过「${z.label}」了，同一件事不重复记`);
  const d = derive();
  const room = Math.max(0, settings().penaltyCap - d.todayPenalty);
  const sun = Math.max(0, Math.min(z.sun, room, d.balance));
  return addEvent({ type: 'zombie', key, label: z.label, zombie: z.zombie, sun, note });
}

// 孩子自己坦白：不扣阳光
export function confess(key, note) {
  const z = ZOMBIES.find((x) => x.key === key);
  if (!z) fail('没有这种捣蛋虫');
  if (sameZombieToday(key)) fail('这件事今天已经记过了');
  return addEvent({ type: 'zombie', key, label: z.label, zombie: z.zombie, sun: 0, note: String(note || '').slice(0, 60), confessed: true });
}

// 只是想说说（2.30）：难过、被欺负、有话想讲都行，不生成捣蛋虫、不扣阳光；可以不写字，爸妈看到就知道 TA 想聊聊
export function sayTalk(note) {
  return addEvent({ type: 'whisper', key: TALK.key, label: TALK.label, sun: 0, note: String(note || '').trim().slice(0, 60) });
}

// 家长回复孩子的悄悄话（坦白）：以最后一次回复为准，孩子在「悄悄话」里看得到
export function replyConfess(ref, note) {
  const z = derive(kidOf(usable(state.events).find((e) => e.id === ref) || {})).zombies.find((x) => x.id === ref && x.confessed);
  if (!z) fail('找不到这条悄悄话');
  note = String(note || '').trim().slice(0, 60);
  if (!note) fail('写一句话再回复');
  return addEvent({ type: 'confess_reply', ref, label: `回复悄悄话：${z.label}`, note, sun: 0, ...refKid(z) });
}

export function redeem(ref) {
  const z = derive().activeZombies.find((x) => x.id === ref);
  if (!z) fail('这只捣蛋虫已经不在草坪上了');
  return addEvent({ type: 'redeem', ref, label: `赶走：${z.zombie}`, sun: Math.floor(z.sun / 2), ...refKid(z) });
}

export function exchangeMinutes(minutes) {
  const d = derive();
  const sun = minutes * settings().rate;
  if (minutes <= 0) fail('分钟数不对');
  if (minutes > d.minutesLeft) fail(`今天最多还能换 ${d.minutesLeft} 分钟`);
  if (sun > d.balance) fail('阳光不够');
  return addEvent({ type: 'spend', kind: 'game', key: 'game', label: `兑换 ${minutes} 分钟游戏`, minutes, sun });
}

// ---------- 在游戏里用阳光买东西：规则、货单在 sunshop.js ----------
// 页面先问 shopSee（能不能买、差几点、给孩子看的话），点了调 shopBuy；别的游戏别自己 addEvent
export function shopSee(item, kid = currentKid()) {
  const d = derive(kid);
  return seeGood(item, { s: settings(kid), book: d.shop, balance: d.balance });
}
// 买到手、现在算数的那些记录（撤销了的、两台都买重了的不在里面），按先后排。那个游戏从这里推自己的东西：shopGot('dn:pet') 就是所有喂过的点心、接回来的宠物
export function shopGot(key, kid = currentKid()) {
  const d = derive(kid);
  return d.events.filter((e) => e.key === key && d.shop.paid.has(e.id));
}
let shopTap = null; // 刚买的那一下：手指抖了点两下只算一下
// own：那个游戏自己要记的字段（如 { key: 'dn:pet', op: 'feed', x: 'fox', k: 'berry' }）；sun：页面上写着的价，和现在的不一样就不买
// 买成了返回那条记录；同一下点了两次，第二下返回 null（什么都不用做）；买不了就报错，错误里的话直接给孩子看
export function shopBuy(item, own = {}, { label = '', sun = null } = {}) {
  const kid = currentKid(); const at = Date.now();
  if (shopTap && shopTap.kid === kid && shopTap.item === item && Math.abs(at - shopTap.at) < 500) return null;
  const see = shopSee(item, kid);
  if (!see.ok) fail(see.say);
  if (sun != null && sun !== see.sun) fail(`价钱刚刚改成了 ${see.sun} 阳光，再看一眼`);
  const g = goodOf(item); const more = { ...own };
  for (const k of ['id', 'ts', 'day', 'device', 'kid', 'round']) delete more[k];
  const ev = addEvent({ ...more, type: 'spend', kind: 'shop', shop: g.shop, item, ...(g.once ? { round: derive(kid).shop.next(item) } : {}), sun: see.sun, label: label || `${SHOPS[g.shop]}：${g.n}` });
  shopTap = { kid, item, at };
  return ev;
}

// ---------- 商店：内置奖励 + 家长自定义，家长可以开关和改价 ----------

export function rewardList() {
  return [...REWARDS, ...(settings().customRewards || []).map((r) => ({ ...r, custom: true }))];
}
export function rewardPrice(r) {
  // 家长按人民币定价的实物商品：按现在的汇率换算成阳光（汇率改了自动跟着变）
  if (r.yuan > 0) return Math.max(1, Math.round(r.yuan * (settings().moneyRate || 100)));
  const p = settings().rewardSun?.[r.key];
  return Number.isFinite(p) ? p : r.sun;
}
export function isRewardEnabled(r) {
  const en = settings().enabledRewards || {};
  return r.key in en ? !!en[r.key] : !r.off;
}
export function activeRewards() {
  return rewardList().filter(isRewardEnabled);
}
export function setRewardEnabled(key, on) {
  setSettings({ enabledRewards: { ...(settings().enabledRewards || {}), [key]: !!on } });
}
export function setRewardPrice(key, sun) {
  setSettings({ rewardSun: { ...(settings().rewardSun || {}), [key]: Math.max(1, Math.round(Number(sun) || 1)) } });
}
export function addCustomReward({ label, icon, cat, sun, family, yuan }) {
  if (!label) fail('请填奖励名称');
  yuan = Math.round((Number(yuan) || 0) * 10) / 10;
  const r = { key: `r_${uid()}`, label: String(label).slice(0, 30), icon: icon || '🎁', cat: cat || 'toy', sun: Math.max(1, Math.round(Number(sun) || 100)), ...(family ? { family: true } : {}), ...(yuan > 0 ? { yuan } : {}) };
  setSettings({ customRewards: [...(settings().customRewards || []), r] });
  return r;
}
export function removeCustomReward(key) {
  setSettings({ customRewards: (settings().customRewards || []).filter((r) => r.key !== key) });
}

export function buyReward(key) {
  const r = rewardList().find((x) => x.key === key);
  if (!r) fail('没有这个奖励');
  const price = rewardPrice(r);
  if (price > derive().balance) fail('阳光不够');
  return addEvent({ type: 'spend', kind: 'reward', key, label: r.label, sun: price });
}

// ---------- 数学小课堂 ----------
// 档案里的年级（1～5，六年级按五年级的内容）；没填返回 0
export function gradeNum(kid = currentKid()) {
  const i = '一二三四五六'.indexOf((profile(kid)?.grade || '').trim().slice(0, 1));
  return i >= 0 && (profile(kid)?.grade || '').trim() ? Math.min(5, i + 1) : 0;
}
// 这个孩子开没开：家长手动开关优先，没设就按年级（四年级以上）
export function mathOn(kid = currentKid()) {
  const v = settings(kid).mathClass;
  if (v === true || v === false) return v;
  return /[一二三四五六]/.test(profile(kid)?.grade || ''); // 2026-12-02：一到五年级的数学、英语、语文都有了
}
// 记一组练习：答对至少 3 题、今天有奖励的还没用完，就给阳光并算一次学习任务；做错的进错题本
// 2026-12-03 有奖励的一组还给：灵感（实验室揭原料用）、这一科的种子（坩埚的原料）；一个单元第一次拿到 3 星给万能碎片（不占每天的奖励次数）
// 2026-12-08：排序、连线、教具题也进错题本：别的字段（tokens、pairs、教具参数……）不大就原样存下；pick 是孩子当时选 / 填的（家长周报里看）
const WRONG_SKIP = new Set(['q', 'why', 'id', 'day', 'unit', 'src', 'bonus', 'fixes', 'fixedToday', 'more', 'hints']);
const clipWrong = (unit) => (w) => {
  const extra = {};
  for (const [k, v] of Object.entries(w)) if (!WRONG_SKIP.has(k) && v !== undefined && JSON.stringify(v).length < 400) extra[k] = v;
  if (Array.isArray(extra.opts)) extra.opts = extra.opts.slice(0, 4);
  return { ...extra, q: String(w.q).slice(0, 600), why: String(w.why || '').slice(0, 200), unit: w.unit || unit };
};
// 做错的题：本来就在错题本里的（带编号，或者题目一模一样的）不再记一遍，记一次「又错了」（隔天对两次的进度清零）
function sortWrong(wrong, d = derive()) {
  const byQ = new Map(d.math.mistakes.map((m) => [m.q, m.id]));
  const fresh = [];
  for (const w of wrong) {
    const ref = w.id || byQ.get(String(w.q).slice(0, 600));
    if (ref) addEvent({ type: 'mfix', ref, miss: true, v: 2, label: '错题又错了', sun: 0 });
    else fresh.push(w);
  }
  return fresh;
}
// extra：口算冲刺用（{ sprint: true, n: 60 秒里算对几题 }），不算哪个单元的成绩
// 2026-12-08 防刷：今天这个单元已经领过一次奖，再练奖励减半（repeat）；正在学的单元（hot，study.js 判断）阳光多一半
export function recordLesson({ unit, name, subj = '数学', correct, total, wrong = [], extra = null, hot = false }) {
  const d = derive();
  correct = Math.max(0, Math.min(total, Math.round(correct)));
  const rewarded = correct >= LESSON.pass && d.math.leftToday > 0;
  // 小节课（12-26，extra.cls 是哪一节）：照样算一组；同一节今天再学减半
  const cls = extra?.cls;
  const repeat = rewarded && (cls ? d.lessons.some((l) => l.day === d.day && l.cls === cls && !l.practice) : !extra && d.lessons.some((l) => l.day === d.day && l.unit === unit && !l.practice && !l.review && !l.cls));
  const boost = rewarded && hot && !repeat && (!extra || cls);
  const adj = (v) => (repeat ? Math.ceil(v / 2) : boost ? Math.round(v * LESSON.hotMul) : v);
  const sun = rewarded ? adj(LESSON.base + correct * LESSON.perRight) : 0;
  const insp = rewarded ? (repeat ? Math.floor((LESSON.insp[Math.min(5, correct)] || 0) / 2) : LESSON.insp[Math.min(5, correct)] || 0) : 0;
  const seedN = rewarded ? (repeat ? 1 : correct >= total ? LESSON.seedPerfect : LESSON.seedPass) : 0;
  const first3 = !extra && total >= 5 && correct >= total && (d.math.units[unit]?.best || 0) < 3;
  return addEvent({ type: 'lesson', unit, name, label: `课堂·${subj}：${name}`, key: 'math_lesson', cat: 'study', correct, total, sun,
    ...(insp ? { insp } : {}), ...(seedN ? { seeds: { [SUBJ_SEED[subjOfUnit(unit)]]: seedN } } : {}), ...(first3 ? { wild: LESSON.starWild } : {}),
    ...(repeat ? { repeat: true } : {}), ...(boost ? { hot: true } : {}),
    ...(extra || {}), ...(rewarded ? {} : { practice: true }), wrong: sortWrong(wrong, d).slice(0, 5).map(clipWrong(unit)) });
}
// 好奇屋（12-26）：课外的科学和常识，不分年级。每天第一个问题给灵感，不占每天有奖的 3 组
export function recordCurio({ id, name, correct, total }) {
  const d = derive(); const insp = d.lessons.some((l) => l.day === d.day && l.curio && l.insp) ? 0 : 2;
  return addEvent({ type: 'lesson', side: true, curio: id, unit: 'curio', name, label: `课堂·好奇屋：${name}`, cat: 'study', correct, total, sun: 0, practice: true, ...(insp ? { insp } : {}) });
}
// 每日复习：从学过、该复习的单元和错题本里出 5 题；每天第一次过关给阳光 + 灵感（算一次学习任务），之后是多练
// ru：这次每个单元答了几题对几题 { 单元: [对, 总] }，用来排下次什么时候再复习
export function recordReview({ correct, total, wrong = [], ru = {}, recall = {} }) {
  const d = derive();
  correct = Math.max(0, Math.min(total, Math.round(correct)));
  const rewarded = correct >= LESSON.pass && !d.math.reviewToday;
  const sun = rewarded ? LESSON.base + correct * LESSON.perRight : 0;
  const insp = rewarded ? LESSON.insp[Math.min(5, correct)] || 0 : 0;
  return addEvent({ type: 'lesson', review: true, unit: 'review', name: '每日复习', label: '课堂：每日复习', key: 'math_review', cat: 'study', correct, total, sun, ru, ...(Object.keys(recall).length ? { recall } : {}),
    ...(insp ? { insp } : {}), ...(rewarded ? {} : { practice: true }), wrong: sortWrong(wrong, d).slice(0, 5).map(clipWrong('review')) });
}
// 花园行动（12-22，课堂里的搜打撤）：每天第一局答对 2 题以上（LESSON.raid）给阳光、灵感、这一科的种子（三科合起来每天一次），算一次学习任务；不占每天有奖的 3 组
// keep：带出来的东西（编号），gone：丢掉的（下一局能找回来）；why：ok 撤离 / dead 倒下 / time 超时 / quit 离开
// paper / pr：试卷专练（卷子的编号，{ 第几道错题: [对, 总] }）；专练的对错记在卷子上，做错的也进错题本（2.32）
export function recordRaid({ subj = 'eng', paper = null, pr = {}, correct, total, wrong = [], ru = {}, why, keep = [], gone = [], value = 0, kills = 0, sec = 0, words = [], more = {} }) {
  const d = derive();
  const rewarded = correct >= LESSON.raid && !d.math.raidToday;
  const n = Math.min(5, correct); if (paper) { ru = Object.fromEntries(Object.entries(ru).filter(([k]) => k !== 'paper')); wrong = wrong.map(({ k, ...w }) => w); }
  return addEvent({ type: 'lesson', raid: true, ...(paper ? { paper, pr } : {}), unit: 'raid', name: '花园行动', label: `课堂·${{ math: '数学', eng: '英语', chn: '语文' }[subj]}：${paper ? '试卷专练' : '花园行动'}`, subj, key: 'math_lesson', cat: 'study', correct, total, ru,
    why, keep: keep.slice(0, 40), gone: gone.slice(0, 10), value: Math.round(value), kills, sec, ...more, miss: words.filter((x) => !x.ok && !x.subj).map((x) => x.en).slice(0, 6), sun: rewarded ? LESSON.base + n * LESSON.perRight : 0,
    ...(rewarded ? { insp: LESSON.insp[n] || 0, seeds: { [SUBJ_SEED[subj]]: why === 'ok' ? LESSON.seedPerfect : LESSON.seedPass } } : { practice: true }),
    wrong: sortWrong([...new Map(wrong.map((w) => [w.q, w])).values()], d).slice(0, 5).map(clipWrong('raid')) });
}
// 课堂里练试卷错题（2.32，cls/papers.js）：算今天有奖的一组；对错记在卷子上，做错的进错题本
export function recordPaper({ paper, subj = 'math', pr, correct, total, wrong = [] }) {
  const ru = {}; const items = derive().papers.find((p) => p.id === paper)?.items || []; for (const [k, [r, t]] of Object.entries(pr)) { const u = items[k]?.unit; if (u) { const x = (ru[u] ||= [0, 0]); x[0] += r; x[1] += t; } }
  return recordLesson({ unit: 'paper', name: '试卷错题', subj: { eng: '英语', chn: '语文' }[subj] || '数学', correct, total, wrong: wrong.map(({ k, ...w }) => w), extra: { paper, pr, ru, subj } });
}
// ---------- 试卷错题（12-22）：家长传的卷子（learn/paper.js），错题在花园行动「试卷」里练 ----------
export async function paperApi(name, { method = 'POST', body, type } = {}) {
  const res = await P.request(`/api/paper/${name}`, { method, headers: { ...(type ? { 'Content-Type': type } : {}), ...(getFamilyKey() ? { 'X-Family-Key': getFamilyKey() } : {}) }, ...(body ? { body } : {}), timeout: 60000 });
  if (!res.ok || !res.body.ok) { const e = new Error(res.body.error || (res.status === 404 ? '服务器还没更新，识别不了' : '网络不通，再试一次')); e.status = res.status; throw e; }
  return res.body;
}
// 拍题讲解（cls/ask.js）：name 是 state / photo / teach / job
export async function askApi(name, { kid = currentKid(), grade = 4, id = '', method = 'POST', body, type } = {}) {
  const res = await P.request(`/api/ask/${name}?kid=${encodeURIComponent(kid)}&grade=${grade}${id ? `&id=${id}` : ''}`, { method, headers: { ...(type ? { 'Content-Type': type } : {}), ...(getFamilyKey() ? { 'X-Family-Key': getFamilyKey() } : {}) }, ...(body ? { body } : {}), timeout: 30000 });
  if (!res.ok || !res.body.ok) { const e = new Error(res.body.error || (res.status === 404 ? '拍题还没准备好，过两天再来' : '网络不通，再试一次')); e.status = res.status; throw e; } return res.body;
}
// 创作密钥（家长中心 → 孩子的作品）：name 是 state / new / plants / off
export async function mkKeyApi(name, body = {}) {
  if (NO_SYNC) throw new Error('测试模式不连服务器，开不了'); const res = await P.request(`/api/mkkey/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(getFamilyKey() ? { 'X-Family-Key': getFamilyKey() } : {}) }, body: JSON.stringify(body), timeout: 15000 });
  if (!res.ok || !res.body?.ok) throw new Error(res.body?.error || (res.status === 404 ? '服务器还没更新，过两天再来' : '网络不通，再试一次')); return res.body;
}
export const MK_MAX = MK_TOP;
let mkMemo = { ev: null, n: -1, v: null };
export const makes = () => { const ev = state.events; if (mkMemo.ev !== ev || mkMemo.n !== ev.length) mkMemo = { ev, n: ev.length, v: makesOf(ev) }; return mkMemo.v; }; // 我的创作：作品现在什么样（make-log.mjs）；画皮肤时一帧要问好多次，记录没变就用上次算的
// 自己做的皮肤：自己的用最新一版，家里人的用爸妈同意过的那一版；没有就 null（穿着的植物照原样画）
export function madeSkin(id, kid = currentKid()) { const x = makes().get(id); const w = x?.k === 'skin' ? makes().see(id, kid) : null; return w && PLANTS[w.plant] ? { key: id, name: w.name, made: w, plant: w.plant, by: x.kid, v: x.v } : null; }
export const madeSkins = (plant, kid = currentKid()) => makes().list.filter((x) => x.k === 'skin').map((x) => madeSkin(x.id, kid)).filter((x) => x && (!plant || x.plant === plant));
setMadeOf((id) => madeSkin(id));
// 问完一道：不给阳光（不然会为了阳光乱拍）；卡住过的，把一道同类题放进错题本
export function recordAsk({ raw, a, point, unit = '', n, stuck = [], mine = null, won = null, wrong = [] }) {
  if (wrong.length) recordGameQuiz({ src: 'ask', wrong });
  return addEvent({ type: 'ask', raw: String(raw).slice(0, 200), a: String(a).slice(0, 24), point: String(point || '').slice(0, 16), unit, n, stuck: stuck.slice(0, 6).map((x) => String(x).slice(0, 60)), mine, won, label: `拍题讲解：${String(point || '一道题').slice(0, 16)}`, sun: 0 });
}
export function addPaper({ subj = 'math', title, full, score, items }, kid = currentKid()) {
  const cut = (v, n) => String(v ?? '').slice(0, n); const q = (x) => ({ type: x.type, q: cut(x.q, 90), a: x.a, ...(x.opts ? { opts: x.opts.slice(0, 4) } : {}), why: cut(x.why, 80) });
  const list = items.filter((x) => x.ask || x.similar?.length || x.unit).slice(0, 25).map((x) => ({ no: cut(x.no, 16), raw: cut(x.raw, 120), kidA: cut(x.kid, 40), right: cut(x.right, 40), lost: x.lost, unit: x.unit || '', point: cut(x.point, 16), ...(x.ask ? { ask: q(x.ask) } : {}), sim: (x.similar || []).slice(0, 6).map(q) }));
  if (!list.length) fail('一道能练的错题都没有');
  return addEvent({ type: 'paper', kid, subj, title: cut(title || '数学卷子', 24), full, score, items: list, label: `试卷错题：${cut(title, 24)}（${list.length} 道）`, sun: 0 });
}
export function dropPaper(ref, kid = currentKid()) { return addEvent({ type: 'paper_off', kid, ref, label: '删掉一张试卷', sun: 0 }); }
// 每道错题补上了没有：两个不同的日子都答对（那次一道没错）就补上，补上了不再退；中间答错重新算
export function papersOf(events) {
  const off = new Set(events.filter((e) => e.type === 'paper_off').map((e) => e.ref)); const list = events.filter((e) => e.type === 'paper' && !off.has(e.id)); if (!list.length) return [];
  const runs = events.filter((e) => e.paper && e.pr).sort((a, b) => a.ts - b.ts);
  return list.map((p) => {
    const items = (Array.isArray(p.items) ? p.items : []).map((x, k) => ({ ...x, k, days: new Set(), n: 0, r: 0, back: false }));
    for (const l of runs) if (l.paper === p.id) for (const [k, rt] of Object.entries(l.pr)) { const x = items[k]; if (!x || !Array.isArray(rt)) continue; const [r, t] = rt; x.n += t; x.r += r; if (x.back) continue; if (r < t) x.days.clear(); else if (r) x.days.add(l.day); x.back = x.days.size >= 2; }
    const lost = items.reduce((a, x) => a + x.lost, 0); const got = items.reduce((a, x) => a + (x.back ? x.lost : 0), 0);
    return { ...p, items, lost, got, now: p.score == null ? null : Math.min(p.full || 100, p.score + got), done: items.every((x) => x.back) };
  }).reverse();
}
// ---------- 学习做进玩法（2026-12-08 第 4 步）----------
// 下面两种记成 lesson（side: true），种子、万能碎片走课堂的账（实验室、卡牌都认）；不算哪个单元、不占每天有奖的次数、不给阳光
// 兄弟知识擂台：每周一次，各做自己年级的 ARENA.n 题；比正确率，一样比最长连对。参加给种子；上周第一名领一个碎片宝箱
export function arenaWeek(day = dayOf()) { return weekStart(day); }
export function recordArena({ correct, total, streak }) {
  const d = derive(); const week = arenaWeek(d.day);
  if (d.lessons.some((l) => l.arena && l.week === week)) fail('这周已经比过了');
  const bx = arenaBox(correct);
  return addEvent({ type: 'lesson', side: true, arena: true, week, unit: 'arena', name: '知识擂台', label: `课堂：兄弟知识擂台（${bx.name}）`, cat: 'study', correct, total, streak, sun: 0, practice: true,
    box: bx.box, seeds: { [SUBJ_SEED.math]: bx.seeds }, wild: bx.wild });
}
// 一周的擂台成绩：每个孩子一条 { kid, name, correct, total, rate, streak }，排好名次（正确率 → 连对 → 先比完的）
export function arenaBoard(week = arenaWeek()) {
  return rankKids().map((k) => { const l = derive(k.id).lessons.find((x) => x.arena && x.week === week); return l ? { kid: k.id, name: k.nickname, correct: l.correct, total: l.total, rate: l.total ? l.correct / l.total : 0, streak: l.streak || 0, ts: l.ts } : null; })
    .filter(Boolean).sort((a, b) => b.rate - a.rate || b.streak - a.streak || a.ts - b.ts);
}
// 错题大王：每周六、日出现；血 = 这周进错题本的题数（MBOSS.minHp～maxHp，不够 minHp 道就不出来）；每答对一道错题打掉 1 格
export function mbossState(kid = currentKid()) {
  const d = derive(kid); const week = weekStart(d.day);
  const dow = (new Date(`${d.day}T12:00:00`).getDay() + 6) % 7; // 0 = 周一
  const weekWrong = d.studyWrongWeek ?? 0;
  const hp = Math.min(MBOSS.maxHp, weekWrong);
  const hits = d.mbossHits.filter((e) => e.week === week).reduce((a, e) => a + (e.hits || 0), 0);
  const beaten = d.lessons.some((l) => l.mbossWin === week);
  return { week, open: dow >= 5 && hp >= MBOSS.minHp, hp, hits: Math.min(hp, hits), beaten, left: Math.max(0, hp - hits) };
}
export function hitMBoss(hits) {
  const st = mbossState(); if (!st.open || st.beaten || hits <= 0) return null;
  addEvent({ type: 'mboss', week: st.week, hits, label: `错题大王：打掉 ${hits} 格`, sun: 0 });
  if (st.hits + hits >= st.hp) {
    return addEvent({ type: 'lesson', side: true, mbossWin: st.week, unit: 'mboss', name: '打倒错题大王', label: '课堂：打倒错题大王', cat: 'study', correct: 0, total: 0, sun: 0, practice: true,
      wild: MBOSS.wild, seeds: { [SUBJ_SEED.math]: MBOSS.seeds } });
  }
  return null;
}

// 跟数数博士学完一个难点讲解（每个单元记一次）
export function recordGuide(unit, name) {
  if (derive().math.guides.has(unit)) return null;
  return addEvent({ type: 'mguide', unit, label: `数学小课堂：学会难点「${name}」`, sun: 0 });
}
// 错题改对了一次（2026-12-08 起要在两个不同的日子各对一次才划掉，v: 2；以前的记录对一次就算划掉）
export function fixMistake(ref) { return addEvent({ type: 'mfix', ref, v: 2, label: '错题改对了一次', sun: 0 }); }
// 游戏里（对战、冒险、地下城、棋局的护盾 / 答题）答的题：对了算这个单元复习过一次，错了进错题本；不给奖励
// ru：{ 单元: [对, 总] }；rightIds：答对的错题编号；wrong：做错的题（错题本里本来就有的记一次「又错了」）
export function recordGameQuiz({ src = 'game', ru = {}, rightIds = [], wrong = [], check = null }) {
  const d = derive();
  for (const id of rightIds) fixMistake(id);
  const fresh = sortWrong(wrong, d);
  if (!Object.keys(ru).length && !fresh.length) return null;
  return addEvent({ type: 'gquiz', src, ru, ...(check ? { check } : {}), label: check ? '课堂独立挑战' : '游戏里答题', sun: 0, wrong: fresh.slice(0, 5).map(clipWrong('game')) });
}
// 对战前答 3 题（答对 3 题，今天的对战开局多选 1 次）
export function recordQuiz(correct) { return addEvent({ type: 'quiz', correct: Math.round(correct), label: `对战答题：答对 ${Math.round(correct)} 题`, sun: 0 }); }

// ---------- 地下城（2.0 G 组）----------
// 第一次进：送一套白色的新手装备（武器、帽子、衣服、鞋）
export function dgStart() {
  const d = derive();
  if (d.dg.started) return null;
  const items = ['weapon', 'hat', 'cloth', 'shoe'].map((slot) => rollItem({ lv: 1, rar: 0, slot }));
  return addEvent({ type: 'dg_start', items, label: '地下城：领到新手装备', sun: 0 });
}
// 出战跟班：最多 3 张，带队力不超过 7；派遣出去的卡不能带
export function dgSetTeam(keys) {
  const d = derive();
  keys = [...new Set(keys)].slice(0, 3);
  for (const k of keys) if (!(d.unlockedPlants.has(k) && (d.activated.has(k) || k === 'pea'))) fail(`还没有${PLANTS[k]?.name || '这张卡'}`);
  if (leadOf(keys) > LEAD_MAX) fail(`带队力超了（最多 ${LEAD_MAX}）`);
  return addEvent({ type: 'dg_team', keys, label: '地下城：换跟班', sun: 0 });
}
// 技能树（12-13）：每次学一级、重置、换带上的法术，都把整棵树记一条（最后一条算数）。规则和数据在 learn/skilltree.js（分包），这里只查点数够不够
export function dgSetTree(lv, slots = []) {
  const d = derive();
  const clean = {}; let n = 0;
  for (const [k, v] of Object.entries(lv || {})) { const x = Math.max(0, Math.min(3, Math.round(Number(v) || 0))); if (x && /^[a-zA-Z]{2,16}$/.test(k)) { clean[k] = x; n += x; } }
  if (n > Math.floor(d.dg.hero.lv / 2)) fail('技能点不够');
  return addEvent({ type: 'dg_tree', lv: clean, slots: (slots || []).filter((k) => clean[k]).slice(0, 2), label: '地下城：调整技能树', sun: 0 });
}
// 主角形象：男孩 / 女孩
export function dgSetLook(look) {
  return addEvent({ type: 'dg_look', look: look === 'girl' ? 'girl' : 'boy', label: '地下城：换主角形象', sun: 0 });
}
export function dgEquip(slot, id) {
  const d = derive();
  const it = id ? d.dg.items.get(id) : null;
  if (id && (!it || it.slot !== slot)) fail('这件装备穿不到这里');
  return addEvent({ type: 'dg_equip', slot, item: id || null, label: '地下城：换装备', sun: 0 });
}
// 强化：+1 ～ +10，花强化石 + 阳光；+7 以上可能失败（不掉级，东西照扣）
export function dgEnhance(id) {
  const d = derive();
  const it = d.dg.items.get(id);
  if (!it) fail('没有这件装备');
  const lv = d.dg.plus[id] || 0;
  if (lv >= ENHANCE.max) fail('已经强化满了');
  const c = ENHANCE.cost(lv);
  if (d.dg.stones < c.stones) fail(`强化石不够（要 ${c.stones}，有 ${d.dg.stones}）。多余的装备分解能拿强化石`);
  if (d.balance < c.sun) fail(`阳光不够（要 ${c.sun}）`);
  const ok = Math.random() < ENHANCE.rate[lv];
  return addEvent({ type: 'dg_enhance', item: id, ok, to: lv + 1, stones: c.stones, sun: c.sun, label: `强化：+${lv + 1}${ok ? '' : '（失败）'}` });
}
export function dgSalvage(ids) {
  const d = derive();
  const equipped = new Set(Object.values(d.dg.equip).filter(Boolean).map((x) => x.id));
  const list = ids.filter((id) => d.dg.items.has(id) && !equipped.has(id));
  if (!list.length) fail('没有能分解的（穿着的不能分解）');
  const stones = list.reduce((a, id) => a + SALVAGE[d.dg.items.get(id).rar] + (d.dg.plus[id] || 0), 0);
  return addEvent({ type: 'dg_salvage', items: list, stones, label: `分解 ${list.length} 件装备`, sun: 0 });
}
// 打造卡牌信物：传说、限定卡 3 星以上
export function dgCraftToken(key) {
  const d = derive();
  if (!tokenOk(key)) fail('只有传说、限定卡能打造信物');
  if ((d.stars[key] || 0) < TOKEN.star) fail(`先把${PLANTS[key].name}升到 ${TOKEN.star} 星`);
  if ([...d.dg.items.values()].some((it) => it.token === key)) fail('已经有这张卡的信物了');
  if (d.dg.stones < TOKEN.stones) fail(`强化石不够（要 ${TOKEN.stones}）`);
  if (d.balance < TOKEN.sun) fail(`阳光不够（要 ${TOKEN.sun}）`);
  const item = rollItem({ lv: Math.max(3, Math.round(d.dg.hero.lv / 2)), rar: 3, token: key });
  return addEvent({ type: 'dg_token', item, stones: TOKEN.stones, sun: TOKEN.sun, label: `打造信物：${PLANTS[key].name}` });
}
// 一趟地下城 / 一次爬塔打完（或中途退出）：花 1 把学习钥匙；背包满了，新东西里最差的自动分解成强化石
export function dgFinishRun({ mode, theme = '', cleared = false, reached = 0, items = [], stones = 0, xp = 0, sun = 0, spent = 0, label = '', mk = {}, kills = 0, bless = 0, nohit = 0 }) {
  const d = derive();
  if (d.keysLeft <= 0) fail('今天的学习钥匙用完了，做学习任务能拿钥匙');
  const room = BAG_MAX - d.dg.items.size;
  let keep = items; const salvaged = [];
  if (items.length > room) {
    const sorted = items.slice().sort((a, b) => itemScore(b) - itemScore(a));
    keep = sorted.slice(0, Math.max(0, room));
    for (const it of sorted.slice(Math.max(0, room))) stones += SALVAGE[it.rar];
  }
  return addEvent({ type: 'dg_run', mode, theme, cleared, reached, mk: cleanMk(mk), items: keep, stones, xp: Math.round(xp), sun: gameSunOf(sun), spent: Math.round(spent), salvaged, kills, bless, ...(nohit ? { nohit: 1 } : {}),
    label: label || (mode === 'tower' ? `爬塔：到第 ${reached} 层` : `地下城：${cleared ? '通关' : `到第 ${reached} 层`}`) });
}

// ---------- 花园棋局（自走棋）：一局花 1 把学习钥匙；打完（或中途离开）记一次 ----------
// 阳光：赢 1 回合 2 个；这周最好成绩第一次到 3 / 5 / 7 / 9 胜再给周奖励；段位分只加不减
export function chessFinish({ wins = 0, rounds = 0, hp = 0, star3 = 0, boards = [], quit = false, mk = {} }) {
  const d = derive();
  if (d.keysLeft <= 0) fail('今天的学习钥匙用完了，做学习任务能拿钥匙');
  wins = Math.max(0, Math.min(CH.rounds, Math.round(wins)));
  const weekSun = WEEK_TIERS.filter(([w]) => wins >= w && d.chess.weekBest < w).reduce((a, [, n]) => a + n, 0);
  return addEvent({ type: 'chess', wins, rounds, hp, star3, quit, mk: cleanMk(mk), boards: boards.map((b) => b || null), rank: rankGain(wins), weekSun: gameSunOf(weekSun),
    sun: gameSunOf(gameSun(wins)) + gameSunOf(weekSun), label: `花园棋局：赢了 ${wins} 回合` });
}

// ---------- 零花钱：阳光换人民币，每周有额度，没换的留到下周；换完先攒着（keep，爸妈替孩子收着）或者现在就要（变成券） ----------
export function moneyStatus(d = derive(), kid = currentKid()) {
  const s = settings(kid);
  const uses = d.events.filter((e) => e.type === 'spend' && e.kind === 'money').map((e) => [e.day, e.yuan || 0]);
  return { on: s.moneyWeekCap > 0, rate: s.moneyRate || 100, cap: s.moneyWeekCap, ...moneyLeft(s.moneyWeekCap, uses, dayOf()), purse: d.purse, goal: profile(kid)?.moneyGoal || null };
}
export function redeemMoney(yuan, keep = false) {
  const d = derive();
  const m = moneyStatus(d);
  if (!m.on) fail('爸爸妈妈还没开零花钱');
  yuan = Math.round(Number(yuan) || 0);
  if (yuan < 1) fail('至少换 1 元');
  if (yuan > m.left) fail(`这周最多还能换 ${m.left} 元`);
  const sun = yuan * m.rate;
  if (sun > d.balance) fail(`阳光不够（${yuan} 元要 ${sun} 阳光）`);
  return addEvent({ type: 'spend', kind: 'money', key: 'money', yuan, label: `零花钱 ${yuan} 元`, sun, ...(keep ? { keep: true } : {}) });
}
// 用掉攒着的零花钱：变成一张券，等爸爸妈妈给钱
export function usePurse(yuan, what, goal = false) {
  const have = derive().purse;
  yuan = Math.round(Number(yuan) || 0);
  if (yuan < 1) fail('至少用 1 元');
  if (yuan > have) fail(`攒着的只有 ${have} 元`);
  const label = String(what || '').trim().slice(0, 12);
  if (goal) setProfile({ moneyGoal: null });
  return addEvent({ type: 'purse', yuan, label: label ? `${label} ${yuan} 元` : `零花钱 ${yuan} 元`, sun: 0, ...(goal ? { goal: true } : {}) });
}
export function setMoneyGoal(g) {
  const label = String(g?.label || '').trim().slice(0, 8); const yuan = Math.max(1, Math.min(9999, Math.round(Number(g?.yuan) || 0)));
  if (g && !label) fail('先写想买什么');
  setProfile({ moneyGoal: g ? { label, yuan } : null });
}
// ---------- 阳光银行：小猪随时存取，花盆种几天；规则在 bank.js ----------
const bankOpen = () => { if (settings().bankOn === false) fail('爸爸妈妈把银行关了，存着的还能拿出来'); };
export function piggyDeposit(n) {
  const d = derive(); bankOpen();
  n = Math.round(Number(n) || 0);
  if (n < 1) fail('至少存 1 阳光');
  if (n > d.balance) fail('阳光不够');
  return addEvent({ type: 'piggy', amount: n, label: '存进小猪', sun: 0 });
}
export function piggyWithdraw(n) {
  const d = derive();
  n = Math.round(Number(n) || 0);
  if (n < 1) fail('至少取 1 阳光');
  if (n > d.piggy.balance) fail(`小猪里只有 ${d.piggy.balance}`);
  return addEvent({ type: 'piggy', amount: -n, label: '从小猪拿出来', sun: 0 });
}
export function bankTerms(kid = currentKid()) { const s = settings(kid); return TERMS.map(([t, k]) => ({ t, r: s[k] })).filter((x) => x.r > 0); }
export function bankPick() { const n = derive().piggy.ready; if (!n) fail('明天再来看看'); addEvent({ type: 'bank', op: 'pick', label: '小猪长出来的', sun: 0 }); return n; }
export function bankPlant(slot, n, t, again = false) {
  const d = derive(); const b = d.piggy; const s = settings(); const term = bankTerms().find((x) => x.t === t); bankOpen();
  n = Math.round(Number(n) || 0);
  if (!term) fail('先选种多久');
  if (n < POT_MIN) fail(`至少种 ${POT_MIN} 阳光`);
  if (n > d.balance) fail('阳光不够');
  if (n > s.bankMax - b.locked) fail(`三个花盆一共最多种 ${s.bankMax}`);
  if (b.slots[slot] !== null) fail('这个花盆里有花了');
  return addEvent({ type: 'bank', op: 'plant', slot, n, t, r: term.r, label: `种下 ${n}`, sun: 0, ...(again ? { again: true } : {}) });
}
export function bankTake(id) {
  const p = derive().piggy.slots.find((x) => x?.id === id);
  if (!p) fail('这盆已经收过了');
  if (!p.ripe) fail(`还要等 ${p.left} 天`);
  addEvent({ type: 'bank', op: 'take', ref: id, label: '收获', sun: 0 }); return p;
}
export function bankDig(id) {
  const p = derive().piggy.slots.find((x) => x?.id === id);
  if (!p) fail('这盆已经收过了');
  addEvent({ type: 'bank', op: 'dig', ref: id, label: '提前挖出来', sun: 0 }); return p;
}

// ---------- 兑换券：兑换后等爸爸妈妈兑现 ----------

export function deliverCoupon(ref) {
  const ev = usable(state.events).find((e) => e.id === ref);
  if (!ev) fail('没有这张兑换券');
  return addEvent({ type: 'deliver', ref, label: `兑现：${ev.label || ''}`, ...refKid(ev) });
}

// ---------- 攒钱目标：一次一个 ----------

export function setGoal(key) {
  setProfile({ goal: key || null, goalAt: key ? Date.now() : null });
}
export function goal(kid = currentKid()) {
  const key = profile(kid)?.goal;
  const r = key && activeRewards().find((x) => x.key === key);
  if (!r) return null;
  const price = rewardPrice(r);
  const bal = derive(kid).balance;
  return { reward: r, key, price, have: Math.max(0, Math.min(bal, price)), left: Math.max(0, price - bal), ratio: Math.max(0, Math.min(1, bal / price)) };
}

// ---------- 兄弟合买：全家奖励各出一份阳光，凑够了一起兑换 ----------

export const canPool = (r) => !!r?.family && kids().length > 1;
export function pledge(key, amount) {
  const r = rewardList().find((x) => x.key === key);
  if (!canPool(r)) fail('这个奖励不能合买');
  const d = derive();
  const pool = d.pools[key];
  const need = rewardPrice(r) - (pool?.total || 0);
  const n = Math.min(Math.round(Number(amount) || 0), need);
  if (!(n > 0)) fail(need > 0 ? '请选要出多少阳光' : '已经凑够了，可以一起兑换啦');
  if (n > d.balance) fail('阳光不够');
  return addEvent({ type: 'pledge', key, label: `合买出一份：${r.label}`, sun: n });
}
export function withdrawPledge(id) {
  const d = derive();
  const p = Object.values(d.pools).flatMap((x) => x.pledges).find((x) => x.id === id);
  if (!p || p.kid !== currentKid()) fail('只能取回自己还没用掉的阳光');
  return undo(id);
}
export function familyBuy(key) {
  const r = rewardList().find((x) => x.key === key);
  if (!canPool(r)) fail('这个奖励不能合买');
  const pool = derive().pools[key];
  const price = rewardPrice(r);
  if (!pool || pool.total < price) fail('阳光还没凑够');
  // 家长后来调低了价格、凑多了：多出来的退给最后出钱的那个
  const last = pool.pledges[pool.pledges.length - 1];
  const extra = pool.total - price;
  return addEvent({ type: 'family_buy', key, label: r.label, sun: price, parts: pool.byKid, ...(extra > 0 ? { refund: { kid: last.kid, sun: extra } } : {}) });
}

// ---------- 运动打卡（按数量算阳光，每种每天有上限） ----------

export function logSport(kind, amount, { approved }) {
  const sp = SPORTS.find((x) => x.key === kind);
  if (!sp) fail('没有这种运动');
  const n = Math.round(Number(amount) * 100) / 100;
  if (!(n > 0)) fail('请填一个数量');
  const d = derive();
  const room = Math.max(0, sp.cap - (d.todaySportSun[kind] || 0));
  const sun = Math.min(room, sportSun(sp, n));
  return addEvent({ type: 'sport', key: kind, amount: n, unit: sp.unit, label: `${sp.name} ${n} ${sp.unit}`, cat: 'sport', sun, pending: !approved });
}

// ---------- 皮肤管理：系统皮肤（家长可以改、可以重置）+ 家长自己新建的皮肤 ----------
// 系统皮肤的修改存在 settings.skinEdits[key]；新建的存在 settings.customSkins；新建的系列存在 settings.customSeries
// img 是上传到服务器的图片名：有图片的皮肤，植物整个换成这张图

export const SKIN_RARITIES = ['普通', '稀有', '史诗', '传说'];
const SKIN_FIELDS = ['name', 'price', 'rarity', 'series', 'desc', 'img', 'off'];

function cleanSkin(patch) {
  const out = {};
  if ('name' in patch) { const n = String(patch.name || '').trim().slice(0, 16); if (!n) fail('请填皮肤名字'); out.name = n; }
  if ('price' in patch) { const p = Math.round(Number(patch.price)); if (!(p >= 1 && p <= 99999)) fail('价格要在 1～99999 之间'); out.price = p; }
  if ('rarity' in patch) { if (!SKIN_RARITIES.includes(patch.rarity)) fail('稀有度不对'); out.rarity = patch.rarity; }
  if ('series' in patch) { if (!skinSeriesList().some((x) => x.key === patch.series)) fail('请选一个系列'); out.series = patch.series; }
  if ('desc' in patch) out.desc = String(patch.desc || '').trim().slice(0, 30);
  if ('img' in patch) out.img = patch.img ? String(patch.img) : null;
  if ('off' in patch) out.off = !!patch.off;
  return out;
}

export function skinSeriesList() {
  return [...SKIN_SERIES, ...((state.settings || {}).customSeries || [])];
}

// 全部皮肤（包括下架的）；edited = 系统皮肤被改过；custom = 家长新建的；old = 12-26 下架的旧皮肤，买过的还能穿，也能一件换一件新的
export function allSkins() {
  const st = state.settings || {};
  const edits = st.skinEdits || {};
  const builtin = SKINS.map((sk) => {
    const e = edits[sk.key];
    return e ? { ...sk, ...e, series: e.series || sk.series || 'basic', builtin: true, edited: true, orig: sk, old: !sk.theme } : { ...sk, series: sk.series || 'basic', builtin: true, old: !sk.theme };
  });
  return [...builtin, ...(st.customSkins || []).map((sk) => ({ ...sk, type: 'image', custom: true }))];
}
// 商店里能买的
export function skinList() {
  return allSkins().filter((sk) => !sk.off && !sk.old && !(SKIN_V3.has(sk.key) && !SKIN_V3_READY.has(sk.key)));
}
// 还没换掉的旧皮肤（一件换一件新的，不看差价）
export function oldSkins(d = derive()) {
  return allSkins().filter((sk) => sk.old && d.skinsOwned.has(sk.key));
}
// 新皮肤有几件、一共几件（旧的不算）
export const wardrobe = plantSkins;
let loadingWardrobe;
export function loadWardrobe() {
  return loadingWardrobe ||= require.async('../cls/lib/wardrobe.js').then((m) => {
    m.install();
    derivedCache.clear();
  }).catch((e) => { loadingWardrobe = null; throw e; });
}

// 只看当前孩子未撤销的完整结算。同一局种了几株同种植物也只算一次。
export function skinGames(plant, d = derive()) {
  return d.events.filter((e) => (e.type === 'battle' || e.type === 'adventure') && e.played?.includes(plant)).length;
}
export function skinCount(d = derive()) {
  const l = [...skinList(), ...wardrobe.values()]; return [l.filter((sk) => d.skinsOwned.has(sk.key)).length, l.length];
}
export function findSkin(key) {
  if (isMade(key)) return madeSkin(key);
  return wardrobe.get(key) || allSkins().find((x) => x.key === key);
}

export function editSkin(key, patch) {
  const st = state.settings || {};
  const clean = cleanSkin(patch);
  const custom = st.customSkins || [];
  if (custom.some((x) => x.key === key)) {
    setSettings({ customSkins: custom.map((x) => (x.key === key ? { ...x, ...clean } : x)) });
    return;
  }
  const base = SKINS.find((x) => x.key === key);
  if (!base) fail('没有这个皮肤');
  // 只存和系统默认不一样的字段；全都一样就等于没改
  const next = { ...(st.skinEdits?.[key] || {}), ...clean };
  for (const f of SKIN_FIELDS) if (f in next && (next[f] ?? null) === (f === 'series' ? base.series || 'basic' : base[f] ?? null)) delete next[f];
  const edits = { ...(st.skinEdits || {}) };
  if (Object.keys(next).length) edits[key] = next; else delete edits[key];
  setSettings({ skinEdits: edits });
}
export function resetSkin(key) {
  const edits = { ...((state.settings || {}).skinEdits || {}) };
  delete edits[key];
  setSettings({ skinEdits: edits });
}
export function resetAllSkins() {
  setSettings({ skinEdits: {} });
}
export function addCustomSkin(p) {
  const clean = cleanSkin({ name: p.name, price: p.price, rarity: p.rarity, series: p.series, desc: p.desc || '', img: p.img });
  if (!clean.img) fail('请先选一张图片');
  const sk = { key: `cs_${uid()}`, ...clean };
  setSettings({ customSkins: [...((state.settings || {}).customSkins || []), sk] });
  return sk;
}
// 彻底删除新建的皮肤（已经买过的孩子，植物会变回原样）；只想暂时不卖就用「下架」
export function removeCustomSkin(key) {
  setSettings({ customSkins: ((state.settings || {}).customSkins || []).filter((x) => x.key !== key) });
}
// 有几个孩子买过这个皮肤
export function skinOwners(key) {
  return kids().filter((k) => derive(k.id).skinsOwned.has(key)).length;
}

// 上传图片到服务器，返回图片名
export async function uploadImage(blob) {
  const res = await P.request('/api/image', {
    method: 'POST',
    headers: { 'Content-Type': blob.type || 'application/octet-stream', ...(getFamilyKey() ? { 'X-Family-Key': getFamilyKey() } : {}) },
    body: blob,
    timeout: 30000,
  });
  const body = res.body;
  if (!res.ok || !body.id) fail(body.error || '上传失败，请检查网络');
  return body.id;
}

// ---------- 植物皮肤 / 卡牌激活 ----------

function canGetSkin(key) { // 买和换都要过的几关
  const d = derive();
  const sk = findSkin(key);
  if (!sk || sk.off || sk.old) fail('没有这个皮肤');
  if (d.skinsOwned.has(key)) fail('已经有这个皮肤了');
  const owner = !sk.custom && SKIN_OWNER[key];
  if (owner && !d.unlockedPlants.has(owner)) fail(`先解锁${PLANTS[owner]?.name || '它的主人'}才能买`);
  if (sk.gift && skinGames(owner, d) < 30) fail('累计出战 30 局才能领取');
  return sk;
}
export function buySkin(key) {
  const sk = canGetSkin(key);
  if (sk.price > derive().balance) fail('阳光不够');
  return addEvent({ type: 'skin', key, label: `皮肤：${sk.name}`, sun: sk.price });
}
// 旧的换新的：不花阳光，交出去的那件就没有了
export function swapSkin(key, from) {
  const sk = canGetSkin(key); const o = findSkin(from);
  if (sk.gift) fail('这件可以直接领取');
  if (!o?.old || !derive().skinsOwned.has(from)) fail('这件已经换过了');
  return addEvent({ type: 'skin', key, from, label: `换皮肤：${o.name} → ${sk.name}`, sun: 0 });
}
// 口算炮台皮肤（12-14 起花阳光解锁，不再按打中次数白送；价格在 battle.js 的 CANNON_SKINS）
export function buyCskin(key, sun, name) {
  const d = derive();
  if (d.cskins.has(key)) fail('已经有这个炮台了');
  if (sun > d.balance) fail('阳光不够');
  return addEvent({ type: 'cskin', key, label: `炮台皮肤：${name}`, sun });
}
// 第 18 轮：每件皮肤只给能穿的植物穿，同一件同一时间只穿在一株上（给这株穿上，别的植物自动脱下）
export function equipSkin(plant, skin) {
  const cur = { ...(profile()?.skins || {}) };
  if (skin) {
    if (wardrobe.has(skin) && (!derive().skinsOwned.has(skin) || skinOwnerLocked(skin))) fail('先解锁植物和皮肤');
    if (isMade(skin) ? madeSkin(skin)?.plant !== plant : !canWear(findSkin(skin), plant)) fail(`${PLANTS[plant]?.name || '这株植物'}穿不了这件`);
    for (const k of Object.keys(cur)) if (cur[k] === skin) delete cur[k];
    cur[plant] = skin;
  } else delete cur[plant];
  const look = { ...(profile()?.awLook || {}) }; delete look[plant]; // 刚穿上的先给看皮肤
  setProfile({ skins: cur, awLook: look });
}
// 专属皮肤的主人还没解锁时返回主人的 key（不能买），别的情况返回 null
export function skinOwnerLocked(key, d = derive()) {
  const sk = findSkin(key);
  const owner = sk && !sk.custom && SKIN_OWNER[key];
  return owner && !d.unlockedPlants.has(owner) ? owner : null;
}
// 穿着这件皮肤的植物（没有就 null）
export function skinWearer(skin, kid = currentKid()) {
  const cur = profile(kid)?.skins || {};
  return Object.keys(cur).find((k) => cur[k] === skin && wornSkin(k, kid) === skin) || null;
}
// 老数据按新规矩整理：穿不了的、同一件穿了好几株的脱下来（同一件留出战卡组里排最前的那株）。
// 返回脱下来的 [{ plant, skin }]，给孩子弹一次说明
export function fixSkins(kid = currentKid()) {
  const p = profile(kid);
  const cur = { ...(p?.skins || {}) };
  const owned = derive(kid).skinsOwned;
  const order = [...(p.battleDeck || []), p.mainPlant, p.avatar].filter(Boolean);
  const rank = (k) => { const i = order.indexOf(k); return i < 0 ? 99 : i; };
  const moved = [];
  const kept = new Set();
  for (const k of Object.keys(cur).sort((a, b) => rank(a) - rank(b))) {
    const sk = cur[k];
    if (!owned.has(sk) || !findSkin(sk)) continue;
    if (!canWear(findSkin(sk), k) || kept.has(sk)) { moved.push({ plant: k, skin: sk }); delete cur[k]; } else kept.add(sk);
  }
  if (moved.length) setProfile({ skins: cur }, { kid });
  return moved;
}
// 这株植物穿的皮肤带来的战斗效果：暴击几率、夜袭加成、系列技能
export function skinPerk(plant, kid = currentKid()) {
  const key = wornSkin(plant, kid);
  return perkOfSkin(key && findSkin(key));
}
// 某个皮肤穿上后的战斗效果（不管现在穿没穿）：皮肤页预览、确认穿戴时用
export function perkOfSkin(sk) {
  if (!sk) return { skin: null, crit: 0, raid: 0, skill: null };
  if (sk.made) return { skin: sk, crit: 0, raid: 0, skill: null, skillDef: null }; // 自己做的：只换样子
  if (sk.theme) return { skin: sk, crit: 0, raid: 0, skill: null, skillDef: null, theme: sk.theme, themeDef: sk.themeDef || SKIN_THEMES[sk.theme] || null }; // 12-26 新皮肤：不加数字，只有主题的本事
  const r = SKIN_RARITY_PERK[sk.rarity] || SKIN_RARITY_PERK.普通;
  const skill = SKIN_SKILLS[sk.series] ? sk.series : null;
  return { skin: sk, crit: r.crit, raid: r.raid, skill, skillDef: skill ? SKIN_SKILLS[skill] : null };
}
// 这株穿着的皮肤（加成看这个）
export function wornSkin(plant, kid = currentKid()) {
  const k = profile(kid)?.skins?.[plant]; if (isMade(k)) return madeSkin(k, kid)?.plant === plant ? k : null;
  return k && derive(kid).skinsOwned.has(k) && findSkin(k) ? k : null; // 已经没有的皮肤（12-27 下架的 68 件、家长删掉的）：记录还在，读到就当没穿
}
// 这株现在露出来的皮肤（画图看这个）：觉醒了又穿着皮肤的，孩子自己选露哪一个，没选过就露皮肤；加成两样都算
export function skinOf(plant, kid = currentKid()) {
  const k = wornSkin(plant, kid);
  return k && profile(kid)?.awLook?.[plant] === 'awake' && derive(kid).awakened.has(plant) ? null : k;
}
export function setAwLook(plant, look) { setProfile({ awLook: { ...(profile()?.awLook || {}), [plant]: look } }); }
export function activateCard(key) {
  const d = derive();
  if (!d.unlockedPlants.has(key)) fail('还没解锁这张卡');
  if (d.activated.has(key)) return null;
  return addEvent({ type: 'activate', key, label: `激活卡牌：${PLANTS[key]?.name || key}`, sun: 0 });
}

export function undo(ref) {
  const ev = usable(state.events).find((e) => e.id === ref);
  return addEvent({ type: 'undo', ref, label: `撤销：${ev?.label || ''}`, ...refKid(ev) });
}

// 恢复 = 撤销「撤销」
export function restore(ref) {
  const u = derive().undoOf.get(ref);
  if (!u) fail('这条记录没有被撤销');
  const ev0 = usable(state.events).find((e) => e.id === ref); // 撤销以后又买了一次的：恢复了也只算一份，别让家长白点
  if (isShop(ev0) && ev0.round > 0 && derive(kidOf(ev0)).shop.has.has(ev0.item)) fail('后来又买过一次了，不用恢复');
  return addEvent({ type: 'undo', ref: u.id, label: `恢复：${usable(state.events).find((e) => e.id === ref)?.label || ''}`, ...refKid(u) });
}

export function markRestDay() {
  if (derive().restToday) fail('今天已经标记过了');
  return addEvent({ type: 'restday', label: '今天没作业 / 休息日', sun: 0 });
}

export function sendCard(note, sun) {
  if (!note) fail('写一句夸他的话');
  return addEvent({ type: 'card', label: '夸夸卡', note, sun: Math.max(0, Number(sun) || 0) });
}

// 成长记录：家长写下孩子成长的瞬间（第一次自己骑车上学、主动安慰了弟弟……）
export function addGrowth(note, icon = '🌟') {
  const n = String(note || '').trim().slice(0, 60);
  if (!n) fail('写一句成长的事');
  return addEvent({ type: 'growth', label: `成长：${n}`, note: n, icon: String(icon).slice(0, 4), sun: 0 });
}

// 一周回顾：ws 是这周的周一
export function weekStats(d, ws) {
  const end = addDays(ws, 6);
  const inW = (x) => x.day >= ws && x.day <= end;
  const earn = d.earnings.filter(inW);
  const byCat = {};
  const byKey = {};
  for (const e of earn) { byCat[e.cat] = (byCat[e.cat] || 0) + 1; byKey[e.key] = (byKey[e.key] || 0) + 1; }
  const top = Object.entries(byKey).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => ({ label: findTask(k)?.label || earn.find((e) => e.key === k)?.label || k, n }));
  const zs = d.zombies.filter(inW);
  return {
    ws, end,
    tasks: earn.length,
    process: earn.filter((e) => findTask(e.key)?.process).length,
    hwDays: new Set(earn.filter((e) => e.key === 'hw_all').map((e) => e.day)).size,
    sport: earn.filter((e) => e.cat === 'sport').length,
    family: earn.filter((e) => e.cat === 'family').length,
    sun: d.ledger.filter((e) => inW(e) && e.delta > 0).reduce((a, e) => a + e.delta, 0),
    gameMin: d.ledger.filter((e) => inW(e) && e.kind === 'game').reduce((a, e) => a + (e.minutes || 0), 0),
    // 在 app 里玩游戏的分钟数，appBy 是每种玩法几分钟
    appMin: Math.round((d.plays || []).filter(inW).reduce((a, e) => a + (e.sec || 0), 0) / 60),
    appBy: (d.plays || []).filter(inW).reduce((o, e) => { o[e.mode] = (o[e.mode] || 0) + (e.sec || 0) / 60; return o; }, {}),
    // 阳光去哪了（每周回顾的「取舍」那一栏）：游戏里（升级、升星、皮肤……）/ 换游戏时间 / 现实奖励（商店、心愿、合买）
    flow: (() => {
      const out = d.ledger.filter((e) => inW(e) && e.delta < 0);
      const sum = (f) => out.filter(f).reduce((a, e) => a - e.delta, 0);
      const inGame = sum((e) => ['upgrade', 'star', 'skin', 'cskin', 'awaken', 'talent', 'fusion'].includes(e.type));
      const gameTime = sum((e) => e.kind === 'game');
      const real = sum((e) => !['zombie', 'piggy', 'bank'].includes(e.type) && !['upgrade', 'star', 'skin', 'cskin', 'awaken', 'talent', 'fusion'].includes(e.type) && e.kind !== 'game');
      return { inGame, gameTime, real };
    })(),
    zombies: zs.filter((z) => !z.confessed).length,
    confessed: zs.filter((z) => z.confessed && !z.talk).length,
    redeemed: d.zombies.filter((z) => z.redeemedBy && inW(z.redeemedBy)).length,
    skills: earn.filter((e) => e.cat === 'skill').map((e) => e.label),
    cards: d.cards.filter(inW).length,
    boss: d.bosses.find((b) => b.week === ws && b.defeated) || null,
    growth: d.growth.filter(inW),
    byCat, top,
  };
}

export function setPlan(keys) {
  return addEvent({ type: 'plan', label: '今日计划', keys, sun: 0 });
}

// ---------- 任务毕业 / 好习惯 ----------

export function graduate(key) {
  const t = findTask(key);
  if (!t?.grad) fail('这项不能毕业');
  if (derive().graduated.has(key)) fail('已经毕业了');
  return addEvent({ type: 'graduate', key, label: `毕业：${t.label}`, sun: 0 });
}

// 好习惯：孩子自己一键打卡，不用家长密码
export function completeHabit(key) {
  const t = findTask(key);
  const d = derive();
  if (!d.graduated.has(key)) fail('这项还没毕业');
  if (d.todayCount(key) >= t.max) fail('今天已经打过卡了');
  return addEvent({ type: 'task', key, label: t.label, cat: t.cat, sun: HABIT_SUN, pending: false, habit: true });
}

// ---------- 心愿 ----------

export function makeWish(note) {
  if (!note) fail('写下你的心愿');
  if (derive().openWishes.length >= WISH_MAX) fail(`最多同时有 ${WISH_MAX} 个心愿`);
  return addEvent({ type: 'wish', label: '心愿', note, sun: 0 });
}

function findWish(ref, status) {
  const w = derive().wishes.find((x) => x.id === ref);
  if (!w || (status && w.status !== status)) fail('这个心愿已经处理过了');
  return w;
}

export function priceWish(ref, price) {
  const w = findWish(ref, 'pending');
  const p = Math.round(Number(price));
  if (!(p > 0)) fail('请填一个价格');
  return addEvent({ type: 'wish_price', ref, label: `心愿定价：${w.note}`, price: p, sun: 0 });
}

export function declineWish(ref, note) {
  const w = findWish(ref, 'pending');
  if (!note) fail('写一句原因，让他知道为什么');
  return addEvent({ type: 'wish_decline', ref, label: `心愿暂时不行：${w.note}`, note, sun: 0 });
}

export function buyWish(ref) {
  const w = findWish(ref, 'priced');
  if (w.price > derive().balance) fail('阳光不够');
  return addEvent({ type: 'spend', kind: 'wish', ref, key: 'wish', label: `心愿：${w.note}`, sun: w.price });
}

// ---------- 每周 Boss ----------

export function chooseBoss(tier) {
  const b = BOSSES.find((x) => x.key === tier);
  if (!b) fail('没有这个 Boss');
  if (derive().boss) fail('这周已经选好 Boss 了');
  const v = bossVariant(tier, weekStart(dayOf()));
  return addEvent({ type: 'boss', key: tier, look: v.look, label: `本周 Boss：${v.name}`, week: weekStart(dayOf()), sun: 0 });
}

// 每周轮换造型和名字：按「第几周」取
export function bossVariant(tier, week) {
  const list = BOSS_VARIANTS[tier] || [];
  const [y, m, d] = week.split('-').map(Number);
  const n = Math.floor(new Date(y, m - 1, d).getTime() / (7 * 864e5));
  return list[((n % list.length) + list.length) % list.length] || { name: BOSSES.find((b) => b.key === tier)?.name, look: null };
}

// ---------- 冒险地图 ----------

// reps：{ jack, squat, arms } 这一关做了多少次
// mode：普通 normal / 困难 hard / 噩梦 nm；plant：这次出战的植物（困难、噩梦首通给它碎片）
export function finishAdventure(levelId, stars, reps, mode = 'normal', plant = '', completed = true) {
  const lv = LEVELS.find((x) => x.id === levelId);
  if (!lv) fail('没有这一关');
  const d = derive();
  if (!d.advUnlocked(levelId, mode)) fail('这一关还没解锁');
  const hard = mode !== 'normal' && ADV_MODES[mode];
  const first = !(hard ? d.advMode[mode][levelId] : d.adv[levelId]);
  return addEvent({ type: 'adventure', key: levelId, ...(completed && plant ? { played: [plant] } : {}), ...(hard ? { mode, plant } : {}), label: `冒险 ${levelId}${hard ? `（${hard.name}）` : ''}：${lv.name}`, stars: stars || 0, reps, first, sun: 0 });
}

// ---------- 植物升级（花阳光） ----------

export function upgradePlant(key) {
  const d = derive();
  if (!d.unlockedPlants.has(key)) fail('还没有这株植物');
  const lv = d.plantLevels[key] || 1;
  if (lv >= MAX_PLANT_LEVEL) fail('已经满级了');
  const cost = UPGRADE_COST[lv];
  const shards = SHARD_COST[lv] || 0;
  if (cost > d.balance) fail(`阳光不够（需要 ${cost}）`);
  if (shards > (d.shards[key] || 0)) fail(`${PLANTS[key].name}的碎片不够（需要 ${shards} 片，现在 ${d.shards[key] || 0} 片）。碎片在每日对战里拿`);
  return addEvent({ type: 'upgrade', key, level: lv + 1, label: `升级：${PLANTS[key].name} → Lv.${lv + 1}`, sun: cost, ...(shards ? { shards } : {}) });
}

// ---------- 2.0 卡牌成长 ----------
const owned = (d, key) => d.unlockedPlants.has(key) && (d.activated.has(key) || key === 'pea');
// 升星：花这张卡的碎片 + 阳光
export function starUp(key) {
  const d = derive();
  if (!owned(d, key)) fail('先在「我的伙伴」里翻开这张卡');
  const st = d.stars[key] || 0;
  if (st >= MAX_STAR) fail('已经满星了');
  const c = STAR_COST[st];
  if (c.sun > d.balance) fail(`阳光不够（需要 ${c.sun}）`);
  if (c.shards > (d.shards[key] || 0)) fail(`${PLANTS[key].name}的碎片不够（需要 ${c.shards} 片，现在 ${d.shards[key] || 0} 片）`);
  return addEvent({ type: 'star', key, star: st + 1, label: `升星：${PLANTS[key].name} → ${st + 1} 星`, sun: c.sun, shards: c.shards });
}
// 天赋：这一级的两个能力选一个（pick 0 / 1）；第一次选免费，改选花阳光
export function talentOf(key, lv, d = derive()) { return d.talents[`${key}:${lv}`] ?? null; }
export function setTalent(key, lv, pick) {
  const d = derive();
  if (!TALENT_LVS.includes(lv)) fail('这一级没有天赋');
  if ((d.plantLevels[key] || 1) < lv) fail(`升到 ${lv} 级才能选`);
  pick = pick ? 1 : 0;
  const cur = talentOf(key, lv, d);
  if (cur === pick) return null;
  const sun = cur == null ? 0 : TALENT_RESET;
  if (sun > d.balance) fail(`改选要 ${sun} 阳光`);
  return addEvent({ type: 'talent', key, lv, pick, label: `天赋：${PLANTS[key].name} ${lv} 级${cur == null ? '' : '改选'}`, sun });
}
// 觉醒：传说、限定卡 15 级、3 星，学习任务做满 30 次，花种子（每种 8 颗）+ 阳光
export function awakenCheck(key, d = derive()) {
  const p = PLANTS[key];
  if (!p || !AWAKEN.rarity.includes(p.rarity)) return { can: false, no: true };
  const lv = d.plantLevels[key] || 1; const st = d.stars[key] || 0; const study = d.stats.studyTotal;
  const seedsOk = SEED_TYPES.every((k) => (d.seeds[k] || 0) >= AWAKEN.seeds);
  const seedMin = Math.min(...SEED_TYPES.map((k) => d.seeds[k] || 0));
  // key / now / need：升级页画成 5 个图标格子用
  const items = [
    { key: 'lv', now: lv, need: AWAKEN.lv, ok: lv >= AWAKEN.lv, text: `练到 ${AWAKEN.lv} 级（现在 ${lv}）` },
    { key: 'star', now: st, need: AWAKEN.star, ok: st >= AWAKEN.star, text: `升到 ${AWAKEN.star} 星（现在 ${st}）` },
    { key: 'study', now: study, need: AWAKEN.study, ok: study >= AWAKEN.study, text: `累计做 ${AWAKEN.study} 次学习任务（现在 ${study}）` },
    { key: 'seeds', now: seedMin, need: AWAKEN.seeds, ok: seedsOk, text: `每种种子 ${AWAKEN.seeds} 颗` },
    { key: 'sun', now: d.balance, need: AWAKEN.sun, ok: d.balance >= AWAKEN.sun, text: `${AWAKEN.sun} 阳光` },
  ];
  return { can: !d.awakened.has(key) && owned(d, key) && items.every((x) => x.ok), done: d.awakened.has(key), items };
}
export function awakenCard(key) {
  const d = derive();
  const c = awakenCheck(key, d);
  if (c.done) fail('已经觉醒了');
  if (!c.can) fail(c.items.find((x) => !x.ok)?.text ? `还差：${c.items.find((x) => !x.ok).text}` : '还不能觉醒');
  return addEvent({ type: 'awaken', key, label: `觉醒：${PLANTS[key].name}`, sun: AWAKEN.sun, seeds: AWAKEN.seeds });
}
// 木剑传说走完一章给阳光，一章只有一次；返回给了几点。记成 bonus 才进余额（TAI-118：以前记成 rdup，一直没到账，那些不补）
// 有没有给过看全部记录，撤销过的也算给过；「游戏阳光」是 0 时还记 rdup：走完了、没有阳光，以后调回来也不补
export function taleChapter(k, label, n, kid = currentKid()) {
  const key = `tale:sun:${k}`; if (state.events.some((e) => e?.key === key && kidOf(e) === kid)) return 0;
  const sun = gameSunOf(n, kid); addEvent(sun ? { type: 'bonus', kind: 'tale', key, kid, label, sun } : { type: 'rdup', key, kid, label, sun: 0 }); return sun;
}
// 「课堂过关一组」只有这一份规则：几个大游戏的门票（raid-base.js、today.js）、派遣都用它。复习、口算冲刺、花园行动、擂台和好奇屋（side）不算
export const lessonPass = (l) => !l.raid && !l.review && !l.side && !l.sprint && (l.correct || 0) >= LESSON.pass;
// 派遣先学一组（TAI-118）：今天在课堂过关一组才派得出去。家长关了课堂、没填年级（也就没有课堂）、这个年级没有单元的，不拦，不然就卡死了
// 只拦「派出去」这一下：已经在路上的、旧版派出去的照常领，算存档的地方不看它
export const expGate = (d = derive()) => d.testAll || !mathOn(d.kid) || !MATH_UNITS_BY_GRADE[gradeNum(d.kid) || 4] || d.lessons.some((l) => l.day === d.day && lessonPass(l));
// 今天派遣还能拿几点阳光（TAI-143）；规矩还没开始的日子不封顶
export const expSunLeft = (d = derive()) => (d.day < EXP_CAP.from ? Infinity : Math.max(0, EXP_CAP.sun - d.expSunToday));
// 派遣：普通～传说卡去打工（限定卡不行）；end 是回来的时间（现实时间）
export function startExpedition(spot, keys) {
  const d = derive();
  const sp = EXP_SPOTS[spot];
  if (!sp || (sp.work && !d.works.has(sp.work) && !d.testAll)) fail('没有这个地方');
  keys = [...new Set(keys)].filter(Boolean);
  if (!keys.length) fail('至少派 1 张卡');
  if (keys.length > EXPEDITION.maxCards) fail(`一次最多派 ${EXPEDITION.maxCards} 张`);
  for (const k of keys) {
    if (!owned(d, k)) fail(`还没有${PLANTS[k]?.name || '这张卡'}`);
    if (!EXP_RARITY[PLANTS[k].rarity]) fail('限定卡不能去打工');
    if (d.awayCards.has(k)) fail(`${PLANTS[k].name}已经在外面了`);
  }
  if (!expGate(d)) fail('今天先在课堂过关一组，再派伙伴出门');
  if (d.expToday >= EXPEDITION.perDay) fail(`今天已经派了 ${EXPEDITION.perDay} 次，明天再来`);
  if (d.expeditions.length >= EXPEDITION.concurrent) fail(`同时最多 ${EXPEDITION.concurrent} 队在外面`);
  return addEvent({ type: 'expedition', spot, keys, end: Date.now() + sp.hours * 3600e3, label: `派遣：${keys.map((k) => PLANTS[k].name).join('、')}去${sp.name}` });
}
// 回来了：按地方和派了谁算奖励（领的时候算好记下来，几台设备一样）
export function claimExpedition(ref) {
  const d = derive();
  const e = d.expeditions.find((x) => x.id === ref);
  if (!e) fail('没有这一队');
  if (Date.now() < e.end) fail('还没回来');
  // 每张卡：地方的基础份 × 品质倍率；碰上大丰收这张卡那份再 ×2（harvest 记下是谁，开箱时发金光）
  const r = { sun: 0, seeds: {}, shards: {}, harvest: [] };
  const seed = (n) => { for (let i = 0; i < n; i++) { const k = SEED_TYPES[Math.floor(Math.random() * SEED_TYPES.length)]; r.seeds[k] = (r.seeds[k] || 0) + 1; } };
  const base = EXP_SPOTS[e.spot].base || {};
  for (const k of e.keys) {
    const q = EXP_RARITY[PLANTS[k]?.rarity] || EXP_RARITY.普通;
    const big = Math.random() < q.harvest;
    if (big) r.harvest.push(k);
    const n = (x) => Math.round((x || 0) * q.mul) * (big ? 2 : 1);
    r.sun += n(base.sun);
    seed(n(base.seeds));
    if (base.shards) r.shards[k] = (r.shards[k] || 0) + n(base.shards);
  }
  // 遗迹：小概率捡到一张史诗以上卡的碎片
  if (e.spot === 'ruins' && Math.random() < 0.3) {
    const pool = Object.keys(PLANTS).filter((k) => owned(d, k) && ['史诗', '传说', '限定'].includes(PLANTS[k].rarity));
    if (pool.length) { const k = pool[Math.floor(Math.random() * pool.length)]; r.shards[k] = (r.shards[k] || 0) + 5; r.lucky = k; }
  }
  r.sun = gameSunOf(r.sun, d.kid); // 归家长的「游戏阳光」管；领的时候算好记下来，以前领过的不重算
  // 一天封顶（TAI-143）：记下来的就是真给的，旧版看到的也是这个数；over 是拿满了没给的。有 over 这一格 = 新版领的（见 compute 的 expDay）
  const give = Math.min(r.sun, expSunLeft(d)); r.over = r.sun - give; r.sun = give;
  return addEvent({ type: 'exp_claim', ref, spot: e.spot, label: `派遣回来：${EXP_SPOTS[e.spot].name}`, ...r });
}

// ---------- 家庭榜（2.32 / 2.33）：作业、连续天数只和上周的自己比，赶上了就有王冠，几个孩子可以都有；课堂比学了几天；对战、升级比谁最多，并列就都不戴 ----------
export function familyBoard() {
  const today = dayOf();
  const ws = weekStart(today);
  const rows = rankKids().map((k) => {
    const d = derive(k.id);
    // 本周作业完成率：本周到今天为止该写作业的天数（休息日不算；今天还没写完也先不算）里写完了几天
    let need = 0; let done = 0;
    for (let day = ws; day <= today; day = addDays(day, 1)) {
      if (d.restDays.has(day)) continue;
      const hw = !!d.dayStats.get(day)?.hw;
      if (day === today && !hw) continue;
      need++; if (hw) done++;
    }
    const weekBattles = d.battles.filter((b) => b.day >= ws);
    // 上周到这时候写完了几天（今天还没写就比到昨天）；上周最长连了几天
    const lw = addDays(ws, -7); const upto = addDays(d.dayStats.get(today)?.hw ? today : addDays(today, -1), -7); let hwLast = 0; let streakLast = 0;
    for (let day = lw; day < ws; day = addDays(day, 1)) { if (day <= upto && d.dayStats.get(day)?.hw) hwLast++; streakLast = Math.max(streakLast, d.streakBy.get(day) || 0); }
    return {
      kid: k.id, name: k.nickname, avatar: k.avatar,
      todayDone: d.todayEarnings.length,
      hwRate: need ? done / need : null, hwDone: done, hwNeed: need,
      hwLast, streak: d.streak, streakLast,
      classDays: new Set(d.lessons.filter((l) => l.day >= ws && !l.raid && l.correct > 0).map((l) => l.day)).size,
      bestWave: weekBattles.length ? Math.max(...weekBattles.map((b) => b.wave || 0)) : 0,
      ups: d.events.filter((e) => e.type === 'upgrade' && e.day >= ws).length,
    };
  });
  const top = (f) => { const v = rows.map((r) => r[f] || 0); const best = Math.max(...v); return best > 0 && v.filter((x) => x === best).length === 1 ? rows[v.indexOf(best)].kid : null; };
  const one = { study: top('classDays'), wave: top('bestWave'), ups: top('ups') };
  return rows.map((r) => ({ ...r, crowns: [...(r.hwDone && r.hwDone >= r.hwLast ? ['hw'] : []), ...(r.streak && r.streak >= r.streakLast ? ['streak'] : []), ...Object.keys(one).filter((x) => one[x] === r.kid)] }));
}

// ---------- 兄弟合力目标 ----------

// 每周全家要一起完成几个任务：家长中心设过就用设的，没设按孩子数（每人 TEAM_GOAL.perKid 个）
export function teamTarget(n = kids().length) {
  const v = Math.round(Number(settings().teamGoal) || 0);
  return v > 0 ? v : TEAM_GOAL.perKid * Math.max(1, n);
}

// 打开全家宝箱（每个孩子自己开，每人都拿阳光）。tier 不传 = 这一周能开的全部打开
export function openTeamChest(week, tier = null) {
  const d = derive();
  const g = d.team && [d.team.now, d.team.last].find((x) => x && x.week === week);
  if (!g) fail('这个宝箱已经过期了');
  const list = tier == null ? g.ready : g.tiers.filter((t) => t.i === Number(tier));
  if (!list.length) fail('没有能开的宝箱');
  for (const t of list) {
    if (t.opened) fail('这个宝箱已经开过了');
    if (!t.reached) fail(`还差 ${t.need - g.total} 件才能开`);
  }
  const when = week === d.team.now.week ? '这周' : '上周';
  for (const t of list) addEvent({ type: 'team_chest', week, tier: t.i, label: `🤝 全家宝箱：${when}一起完成 ${t.need} 件`, sun: t.sun });
  return list.reduce((a, t) => a + t.sun, 0);
}

// ---------- 每日对战（旧的夜袭并进来了） ----------

// 今天能打几局、还剩几局、为什么打不了
export function battleStatus(d = derive()) {
  const gift = dayOf(profile(d.kid)?.createdAt || 0) === d.day ? 1 : 0; // 建档当天送一局（2.33）：头一天爸妈还没来得及确认，也能先玩上
  const unlocked = gift + (d.todayEarnings.length > 0 ? 1 : 0) + (d.gateOpen ? 1 : 0);
  const used = d.battlesToday.filter((b) => !b.coop).length; // 兄弟合作局单独算，不占这 2 局
  // 体验模式、开发环境（测试模式、开发者工具、手机开发版）：对战不限局数
  const left = d.testAll || P.isDev ? 99 : Math.max(0, unlocked - used);
  let why = '';
  if (!left) {
    const w = d.pending.filter((p) => p.day === d.day); // 先记下、等确认的：照实说，别再说「没做」
    if (w.length && (!d.todayEarnings.length || (!d.gateOpen && w.some((p) => p.key === 'hw_all')))) why = `已记下 ${w.length} 件，等爸妈确认就能打`;
    else if (!d.todayEarnings.length) why = '今天先完成 1 个任务，就能打对战';
    else if (!d.gateOpen) why = '作业全部写完，再开 1 局';
    else why = '今天的对战打完了，明天再来';
  }
  const night = new Date().getHours() >= RAID_HOUR;
  const cats = new Set(d.todayEarnings.map((e) => e.cat)).size;
  const assist = battleAssist(d);
  return {
    unlocked, used, left, gift, why, night, map: mapKeyFor(),
    bonusPicks: Math.min(BATTLE.bonusPicksMax, cats) + (d.quizToday ? 1 : 0), cats, quizDone: !!d.quizToday,
    assist, tier: battleTier(d), hard: assist * (1 + BATTLE.tierHp * battleTier(d)),
    // 草根日（每周一）：自己打只能带普通、稀有卡，阳光 ×2
    grass: new Date().getDay() === GRASS_DAY,
  };
}

// 按实力调难度：最近自己打的 8 局赢得少，怪物血量自动降一些（赢回来就慢慢恢复）；
// 刚开始玩、能用的卡还少（< 5 张）也降一点。合作局不受影响（用房间里定好的难度）
// 挑战等级（2026-12-11 孩子反馈「没挑战」）：看最近 15 局自己打的（12-17：以前 10 局），3 星守住 +1、守住 +0.5、没守住 -1.5，0～tierMax 级。
// 每一级怪物血量 +tierHp、精英多一点。打得越轻松怪越强，输了会降回来（以前的局没记星数，守住按 +0.5 算）
export function battleTier(d = derive()) {
  let t = 0;
  for (const b of d.battles.filter((x) => !x.coop).slice(-15)) t += b.won ? (b.stars === 3 ? 1 : 0.5) : -1.5;
  return Math.max(0, Math.min(BATTLE.tierMax, Math.floor(t)));
}
export function battleAssist(d = derive()) {
  const recent = d.battles.filter((b) => !b.coop).slice(-8);
  const pool = Object.keys(PLANTS).filter((k) => d.unlockedPlants.has(k) && (d.activated.has(k) || k === 'pea')).length;
  if (recent.length >= 3) {
    const rate = recent.filter((b) => b.won).length / recent.length;
    if (rate < 0.34) return 0.75;
    if (rate < 0.5) return 0.85;
    return 1;
  }
  return pool < 5 ? 0.85 : 1;
}

// map：这局的地图（双路图守住的阳光 ×DUAL.reward）
export function battleReward(wave, won, night, map = '') {
  const base = Math.max(0, Math.min(BATTLE.waves, wave)) * BATTLE.sunPerWave + (won ? BATTLE.winSun : 0);
  return Math.round(base * (night ? BATTLE.nightMult : 1) * (mapOf(map).dual ? DUAL.reward : 1));
}

// 兄弟合作局：每天单独 1 局，两个人都写完作业（或休息日）才能开
export function coopStatus(d = derive(), mate = '') {
  // 小程序开发版（测试模式）：合作房间在正式服务器上、和家里的设备是同一个，测试数据别去碰
  // （网页版 ?nosync 一般连本机测试服务器，照样能测合作）
  if (NO_SYNC && P.isMini) return { left: 0, used: 0, why: '测试数据不能一起打', code: 'test' };
  const used = d.battlesToday.filter((b) => b.coop).length;
  const md = mate ? derive(mate) : null;
  // code：打不了的原因（homework 自己作业没写完 / mate 对方作业没写完 / used 今天打过了）
  const code = !d.gateOpen && !d.testAll ? 'homework'
    : md && !md.gateOpen && !md.testAll ? 'mate'
      : !d.testAll && used >= BATTLE.coopPerDay ? 'used' : '';
  const why = { homework: '先把作业写完，才能一起打', mate: `等${kidName(mate)}写完作业，才能一起打`, used: '今天已经一起打过了，明天再来' }[code] || '';
  return { left: code ? 0 : d.testAll ? 9 : BATTLE.coopPerDay - used, used, why, code };
}

// 兄弟合作对战的房间（服务器 /api/coop）：返回服务器的回复，出错抛异常（带 status）
export async function coopRequest(action, data = {}) {
  if (NO_SYNC && P.isMini) { const err = new Error('测试数据不能一起打'); err.status = 0; throw err; }
  const key = getFamilyKey();
  const res = await P.request('/api/coop', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Family-Key': key } : {}) },
    body: JSON.stringify({ action, kid: currentKid(), ...data }),
    timeout: 5000,
  });
  if (!res.ok) { const err = new Error(res.body?.error || `HTTP ${res.status}`); err.status = res.status; throw err; }
  return res.body;
}

// wave：守住了几波（0～10）；won：10 波全守住；cards：这局种下的植物（碎片平分给它们）
// coop：兄弟合作局（mate 是一起打的孩子；solo = 对方中途掉线或退出，后面是自己守的，没有合作奖励）
// 12-13 图鉴：一局里每种怪打倒了几只（只留认识的怪、数目封顶，防乱写）
const cleanMk = (mk) => Object.fromEntries(Object.entries(mk || {}).filter(([k, n]) => MOBS[k] && n > 0).slice(0, 40).map(([k, n]) => [k, Math.min(999, Math.round(n))]));
export function finishBattle({ wave, won, night, quit = false, cards = [], coop = false, mate = '', solo = false, map = '', bonds = [], kills = {}, looks = [], stars = 0, mvp = '', mk = {}, calc = 0 }) {
  const d = derive();
  const st = coop ? coopStatus(d) : battleStatus(d);
  if (!st.left) fail(st.why || '今天不能再打了');
  wave = Math.max(0, Math.min(BATTLE.waves, Math.round(Number(wave) || 0)));
  won = !!won && wave >= BATTLE.waves;
  night = !!night && st.night;
  const firstWin = won && !d.battlesToday.some((b) => b.won && !!b.coop === !!coop);
  map = BATTLE_MAPS[map] ? map : '';
  const label = `${coop ? `🤝 和${kidName(mate) || '兄弟'}一起守园` : night ? '🌙 夜袭局' : '⚔️ 每日对战'}${map ? `·${mapOf(map).name}` : ''}：${won ? '守住全部 10 波' : `守住 ${wave} 波`}`;
  // 碎片：轮流分给这局种下的植物（同一种只算一次，必须是已经拥有的）
  const keys = [...new Set(cards)].filter((k) => d.unlockedPlants.has(k));
  const total = wave * BATTLE.shardPerWave + (won ? BATTLE.winShards : 0);
  const shards = {};
  if (keys.length) for (let i = 0; i < total; i++) shards[keys[i % keys.length]] = (shards[keys[i % keys.length]] || 0) + 1;
  const coopSun = coop && won && !solo ? BATTLE.coopWinSun : 0;
  // 这局凑成的羁绊（勋章用）；每张卡打倒了几只（卡牌战绩）
  bonds = [...new Set((Array.isArray(bonds) ? bonds : []).map(String))].slice(0, 12);
  const kl = {};
  for (const [k, n] of Object.entries(kills || {})) if (PLANTS[k] && n > 0) kl[k] = Math.min(500, Math.round(n));
  // 草根日：上场的都是普通、稀有卡，阳光 ×2
  const grass = !coop && st.grass && cards.length > 0 && cards.every((k) => ['普通', '稀有'].includes(PLANTS[k]?.rarity));
  // 这局遇到的主题怪（公共怪物库的 key，Boss 是 boss:主题）：收藏页图鉴用
  looks = [...new Set((Array.isArray(looks) ? looks : []).map(String))].filter((k) => MOBS[k] || MOB_BOSSES[k.replace(/^boss:/, '')]).slice(0, 16);
  // 星数（挑战等级用）、本局 MVP（卡片上记当过几次 MVP）
  stars = won ? Math.max(1, Math.min(3, Math.round(Number(stars) || 1))) : 0;
  mvp = PLANTS[mvp] && keys.includes(mvp) ? mvp : '';
  return addEvent({ type: 'battle', ...(!quit ? { played: keys } : {}), mk: cleanMk(mk), label: grass ? `${label}（草根日 ×2）` : label, wave, won, night, seeds: firstWin ? BATTLE.winSeeds : 0, shards, sun: gameSunOf((battleReward(wave, won, night, map) + coopSun) * (grass ? 2 : 1)), ...(map ? { map } : {}), ...(stars ? { stars } : {}), ...(calc > 0 ? { calc: Math.min(99, Math.round(calc)) } : {}), ...(mvp ? { mvp } : {}), ...(bonds.length ? { bonds } : {}), ...(Object.keys(kl).length ? { kills: kl } : {}), ...(grass ? { grass: true } : {}), ...(looks.length ? { looks } : {}),
    ...(coop ? { coop: true, mate: String(mate || '').slice(0, 40), solo: !!solo } : {}) });
}

// ---------- 植物融合 ----------

export function fuse(result) {
  const f = FUSIONS.find((x) => x.result === result);
  if (!f) fail('没有这个配方');
  const d = derive();
  if (d.unlockedPlants.has(result)) fail('已经有这株植物了');
  const missing = f.need.filter((k) => !d.unlockedPlants.has(k));
  if (missing.length) fail(`还没有：${missing.map((k) => PLANTS[k]?.name || k).join('、')}`);
  for (const [k, n] of Object.entries(f.cost)) if ((d.seeds[k] || 0) < n) fail(`${PLANTS[k].name}种子不够（需要 ${n} 颗）`);
  return addEvent({ type: 'fusion', key: result, label: `融合：${PLANTS[result].name}`, cost: f.cost, sun: 0 });
}

// 测试模式（手机开发版 / ?nosync）：从家里拷一份数据，换掉这份测试数据（2026-12-07）
// 只读：发一份空数据给服务器，拿回全家的记录；空数据合并后服务器那边不变，也不写盘
export async function testCopyFromHome() {
  if (!NO_SYNC) fail('只有测试模式能用');
  const key = getFamilyKey();
  const res = await P.request('/api/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Family-Key': key } : {}) },
    body: JSON.stringify({ ...emptyState(), see: 0 }), // 测试模式：不记登录
    timeout: 10000,
  });
  if ([401, 403, 429].includes(res.status)) { const err = new Error(res.body?.error || '家庭密钥不对，拷不了'); err.status = res.status; throw err; }
  if (!res.ok || !Array.isArray(res.body?.events)) fail('没拷到，看看网络再试一次');
  state = mergeState(emptyState(), res.body);
  persist(); notify();
  return state.events.length;
}
// 小程序开发版第一次打开时拷数据：结果写进同步状态，没密钥 / 密钥不对时「输家庭密钥」那一页照常出来
function testSeed() {
  return testCopyFromHome().then(
    () => setSync({ online: true, needKey: false, error: null }),
    (err) => setSync(!err.status ? { online: false, needKey: false, net: true, error: netWords(String(err.message || '')) } : err.status === 403 ? { online: false, needKey: false, shut: err.message, error: err.message } : { online: false, needKey: true, error: err.message }),
  );
}
const needSeed = () => NO_SYNC && P.isMini && !hasData(state);

// 测试模式（?nosync）专用：一键全解锁 + 大量阳光 / 种子 / 碎片，方便把所有流程走一遍
export function testUnlockAll() {
  if (!NO_SYNC) fail('只有测试模式能用');
  return addEvent({ type: 'testpack', label: '🧪 体验包：全部解锁', sun: 99999 });
}

export function giveStarterGift(kid = currentKid()) {
  if (usable(state.events).some((e) => e.type === 'bonus' && e.kind === 'gift' && kidOf(e) === kid)) return null;
  return addEvent({ type: 'bonus', kind: 'gift', label: '🎁 新手礼包', sun: STARTER_GIFT, kid });
}

// ---------- 兄弟互赠种子 ----------

export function giftSeeds(to, seed, n, note = '') {
  const from = currentKid();
  if (to === from) fail('不能送给自己');
  if (!kids().some((k) => k.id === to)) fail('没有这个孩子');
  if (!SEED_TYPES.includes(seed)) fail('没有这种种子');
  n = Math.round(Number(n));
  if (!(n >= 1)) fail('至少送 1 颗');
  const d = derive();
  if ((d.seeds[seed] || 0) < n) fail('种子不够');
  if (d.giftedToday + n > GIFT_DAILY) fail(`每天最多送 ${GIFT_DAILY} 颗，今天还能送 ${Math.max(0, GIFT_DAILY - d.giftedToday)} 颗`);
  const wish = d.seedWishes[to]?.seed === seed;
  // 每天只有第一份礼物有回礼（2026-12-11）：今天已经送过的，记 back: false
  const back = d.giftedToday === 0;
  return addEvent({ type: 'gift', to, seed, n, ...(wish ? { wish: true } : {}), ...(back ? {} : { back: false }), note: String(note).slice(0, 30), label: `送给${kidName(to)}：${n} 颗${PLANTS[seed]?.name || ''}种子${wish ? '（正是他想要的）' : ''}`, sun: 0 });
}

// ---------- 在 app 里玩了多久（2026-12-02，12-28 重做）：谁在计时、什么时候记，都在 playtime.js；这里只管记录和算还剩几分钟 ----------
export const PLAY_MODES = { ...Object.fromEntries(PLAYS.map((p) => [p.key, p.name])), other: '其它游戏' };
// sub：小游戏屋里是哪一个游戏（时间线上写得出名字）
export function logPlay(mode, sec, { sub = '', name = '', kid = currentKid() } = {}) {
  if (!PLAY_MODES[mode] || !(sec >= 20)) return null;
  return addEvent({ type: 'play', kid, mode, ...(sub ? { sub: String(sub).slice(0, 20) } : {}), ...(name ? { name: String(name).slice(0, 12) } : {}), sec: Math.min(3600, Math.round(sec)), label: `玩了${PLAY_MODES[mode]}${name ? `「${name}」` : ''} ${Math.max(1, Math.round(sec / 60))} 分钟`, sun: 0 });
}
// 今天的上限（分钟）：周末、休息日、家庭游戏夜按宽的那个；家长今天多给的加在上面。null = 不限
export function playCap(d = derive()) {
  const s = settings(d.kid); if (!s.appCapOn || d.testAll) return null;
  const wd = new Date(`${d.day}T12:00:00`).getDay();
  const rest = d.restToday || wd === 0 || wd === 6 || (s.familyNight >= 0 && wd === Number(s.familyNight));
  return Math.max(0, Number(rest ? s.appCapRest : s.appCap) || 0) + d.events.filter((e) => e.type === 'playmore' && e.day === d.day).reduce((a, e) => a + (Number(e.min) || 0), 0);
}
export const playedSec = (d = derive(), day = d.day) => d.plays.filter((e) => e.day === day).reduce((a, e) => a + (Number(e.sec) || 0), 0);
// 今天还剩几分钟；正在玩的这一段（playtime.js 随时报过来）也算进去。null = 不限
let livePlay = { kid: '', sec: 0 };
export const setLivePlay = (kid, sec) => { livePlay = { kid, sec }; };
export function playLeft(d = derive()) {
  const cap = playCap(d); if (cap == null) return null;
  return Math.max(0, Math.ceil((cap * 60 - playedSec(d) - (livePlay.kid === d.kid ? livePlay.sec : 0)) / 60));
}
export const playOver = (d = derive()) => playLeft(d) === 0;
export function givePlayMore(min, kid = currentKid()) {
  return addEvent({ type: 'playmore', kid, min, label: `今天多玩 ${min} 分钟`, sun: 0 });
}
// 服务器的总开关（switches.js，后台「监控」页）：默认开，跟着同步来。测试模式不连服务器，一直开
let offList = []; try { const l = JSON.parse(safeGet(LS_OFF) || '[]'); if (Array.isArray(l)) offList = l; } catch { /* 存坏了当全开 */ }
export const gameOn = (mode) => NO_SYNC || !offList.includes(mode);
function takeOff(l) { if (!Array.isArray(l)) return; const s = JSON.stringify(l); if (s === JSON.stringify(offList)) return; offList = l; safeSet(LS_OFF, s); notify(); } // 老服务器不带这一项：不动
// 这个玩法家长开着没有
export const isPlayOn = (mode, kid = currentKid()) => !settings(kid).playOff[mode];
// 游戏里发的阳光：家长能调百分之几（记录里存的就是调过的数，所以结算页上写的和到账的一样）
export const gameSunOf = (n, kid = currentKid()) => { const p = Number(settings(kid).gameSun); return Math.round((Number(n) || 0) * (Number.isFinite(p) ? Math.max(0, p) : 100) / 100); };
// 排行榜里有谁：家长让哪个孩子不参加，别人的榜上没有 TA；TA 自己看的时候只有自己（就是没有榜）
export function rankKids(me = currentKid()) {
  const on = (k) => !settings(k.id).rankOff; const all = kids(); const mine = all.find((k) => k.id === me);
  return mine && !on(mine) ? [mine] : all.filter(on);
}

// ---------- 实验室：坩埚真融合、线索、种子换种子、心愿、回礼（2026-12-01） ----------
const pairKey = (a, b) => [a, b].sort().join('|');
export const recipeOf = (a, b) => FUSIONS.find((f) => pairKey(f.need[0], f.need[1]) === pairKey(a, b)) || null;
export const hiddenOf = (a, b) => HIDDEN_PLANTS.find((h) => h.need.length === 2 && pairKey(h.need[0], h.need[1]) === pairKey(a, b)) || null;
// 第二批隐藏植物（2026-12-11）：三株一起放进坩埚
const comboKey = (ks) => [...ks].sort().join('|');
export const hidden3Of = (a, b, c) => HIDDEN_PLANTS.find((h) => h.need.length === 3 && comboKey(h.need) === comboKey([a, b, c])) || null;
// 坩埚试一次要花的种子：每株原料按稀有度花几颗它那一类的种子（所有组合同一个算法，看价钱猜不出是不是配方）
export function labTryCost(a, b, c = null) {
  const cost = {};
  for (const k of c ? [a, b, c] : [a, b]) {
    const seed = BODY_SEED[PLANT_BODY(k)] || 'pea';
    cost[seed] = (cost[seed] || 0) + (LAB.tryCost[PLANTS[k]?.rarity] || 2);
  }
  return cost;
}
// 试一个组合：
// - 配方书里的配方：记下「发现了」，种子不花（融合去配方书里点）
// - 隐藏植物：花掉种子，植物直接长出来（已经有了就不花）
// - 都不是：花掉种子，一半变成万能碎片；第一次试这个组合、今天灵感没满就 +1 灵感
export function labTry(a, b, c = null) {
  const d = derive();
  for (const k of c ? [a, b, c] : [a, b]) if (!d.unlockedPlants.has(k)) fail(`还没有${PLANTS[k]?.name || k}`);
  if (c) return labTry3(d, a, b, c);
  const f = recipeOf(a, b);
  if (f) {
    // 本周神秘配方：这周第一次试出来，额外给灵感和万能碎片
    const m = d.lab.mystery;
    const mys = m && !m.done && m.r === f.result ? { mystery: m.wk, mInsp: LAB.mystery.insp, mWild: LAB.mystery.wild } : {};
    return addEvent({ type: 'lab_try', a, b, found: f.result, ...mys, label: `实验室：发现配方「${PLANTS[f.result].name}」${mys.mystery ? '（本周神秘配方）' : ''}`, sun: 0 });
  }
  const h = hiddenOf(a, b);
  if (h && d.unlockedPlants.has(h.key)) return addEvent({ type: 'lab_try', a, b, found: h.key, hidden: true, label: `实验室：又撞上了隐藏植物「${h.name}」`, sun: 0 });
  const cost = labTryCost(a, b);
  for (const [k, n] of Object.entries(cost)) if ((d.seeds[k] || 0) < n) fail(`${PLANTS[k].name}种子不够（这次要 ${n} 颗，现在 ${d.seeds[k] || 0} 颗）`);
  if (h) return addEvent({ type: 'lab_try', a, b, found: h.key, hidden: true, grow: true, cost, label: `实验室：探索出隐藏植物「${h.name}」`, sun: 0 });
  const spent = Object.values(cost).reduce((x, y) => x + y, 0);
  const wild = Math.max(1, Math.floor(spent * LAB.wildRate));
  const fresh = !d.lab.tried.has(pairKey(a, b));
  const insp = fresh && d.lab.inspToday < LAB.inspDaily ? LAB.insp : 0;
  return addEvent({ type: 'lab_try', a, b, cost, wild, insp, label: `实验室：${PLANTS[a].name} + ${PLANTS[b].name} 没成功，得到 ${wild} 个万能碎片`, sun: 0 });
}
// 三格坩埚：只有第二批隐藏植物要三株；不中就和两株一样，种子一半变万能碎片
function labTry3(d, a, b, c) {
  const h = hidden3Of(a, b, c);
  if (h && d.unlockedPlants.has(h.key)) return addEvent({ type: 'lab_try', a, b, c, found: h.key, hidden: true, label: `实验室：又撞上了隐藏植物「${h.name}」`, sun: 0 });
  const cost = labTryCost(a, b, c);
  for (const [k, n] of Object.entries(cost)) if ((d.seeds[k] || 0) < n) fail(`${PLANTS[k].name}种子不够（这次要 ${n} 颗，现在 ${d.seeds[k] || 0} 颗）`);
  if (h) return addEvent({ type: 'lab_try', a, b, c, found: h.key, hidden: true, grow: true, cost, label: `实验室：探索出隐藏植物「${h.name}」`, sun: 0 });
  const spent = Object.values(cost).reduce((x, y) => x + y, 0);
  const wild = Math.max(1, Math.floor(spent * LAB.wildRate));
  const insp = !d.lab.tried.has(comboKey([a, b, c])) && d.lab.inspToday < LAB.inspDaily ? LAB.insp : 0;
  return addEvent({ type: 'lab_try', a, b, c, cost, wild, insp, label: `实验室：${PLANTS[a].name} + ${PLANTS[b].name} + ${PLANTS[c].name} 没成功，得到 ${wild} 个万能碎片`, sun: 0 });
}
// 闪光变异（2026-12-11）：已经有的融合植物 / 隐藏植物再融合一次，照常花种子；
// 是不是闪光在这里就定好写进事件（derive 只管加）；同一株融合满 LAB.shiny.need 次就是
export const shinyCost = (key) => { const f = FUSIONS.find((x) => x.result === key); if (f) return f.cost; const h = HIDDEN_PLANTS.find((x) => x.key === key); return h ? labTryCost(...(h.duo || h.need)) : null; };
export function fuseShiny(key) {
  const d = derive();
  const cost = shinyCost(key);
  if (!cost) fail('这株植物不能闪光');
  if (!d.unlockedPlants.has(key)) fail('先融合出这株植物');
  if (d.lab.shiny.has(key)) fail('已经是闪光版了');
  for (const [k, n] of Object.entries(cost)) if ((d.seeds[k] || 0) < n) fail(`${PLANTS[k].name}种子不够（这次要 ${n} 颗，现在 ${d.seeds[k] || 0} 颗）`);
  const shiny = (d.lab.shinyMiss[key] || 0) + 1 >= LAB.shiny.need; // 2.33：不靠运气，融合满 need 次一定变（以前试过的次数照样算）
  const wild = shiny ? 0 : Math.max(1, Math.floor(Object.values(cost).reduce((x, y) => x + y, 0) * LAB.wildRate));
  return addEvent({ type: 'lab_shiny', r: key, cost, shiny, wild, label: shiny ? `实验室：融合出闪光${PLANTS[key].name}！` : `实验室：再融合${PLANTS[key].name}，离闪光又近一步，得到 ${wild} 个万能碎片`, sun: 0 });
}
// 万能碎片补到一株植物上（升级、升星缺碎片时用）
export function useWildShards(key, n) {
  const d = derive();
  if (!d.unlockedPlants.has(key)) fail('还没有这株植物');
  n = Math.round(Number(n));
  if (!(n >= 1)) fail('至少补 1 片');
  if (n > d.lab.wild) fail(`万能碎片不够（现在 ${d.lab.wild} 个）`);
  return addEvent({ type: 'wild_use', key, n, label: `万能碎片补给${PLANTS[key].name}：${n} 片`, sun: 0 });
}
// 等级奖励：孩子到「等级之路」一级一级手动领（2026-12-06 改：不再升级时自动发）
// 第一次领、而且已经 ≥ LV_RETRO.min 级：以前的等级合成一个补发礼包（当前等级小礼包 ×5 + 金宝箱），不一级一级全补
// 奖励在领的时候就算好写进事件（种子是随机一种），derive 只管加；同一级只给一次（两台设备同时领，后到的那条整条不算）
// 下一份能领的是什么：{ from, to, retro, wild, insp, stones, seedN, chests, frames }；没有可领的返回 null
export function levelClaimNext() {
  const d = derive();
  const L = d.level.level;
  const from = Math.max(2, d.lvClaimed + 1);
  if (L < from) return null;
  const retro = !d.events.some((e) => e.type === 'lv_reward') && L >= LV_RETRO.min;
  const r = { from: retro ? 2 : from, to: retro ? L : from, retro, wild: 0, insp: 0, stones: 0, seedN: 0, seedPacks: [], chests: [], frames: [] };
  const addChest = (c) => { const C = LV_CHESTS[c]; r.chests.push(c); r.wild += C.wild; r.stones += C.stones; r.insp += C.insp; if (C.seedsEach) r.seedN += C.seedsEach * SEED_TYPES.length; };
  const addPack = (p, times = 1) => { r.wild += p.wild * times; r.insp += p.insp * times; r.stones += p.stones * times; r.seedN += p.seedN * times; for (let i = 0; i < times; i++) r.seedPacks.push(p.seedN); };
  if (retro) {
    addPack(levelPack(L), LV_RETRO.packs);
    addChest(LV_RETRO.chest);
    r.frames = LV_FRAMES.filter((f) => f.lv <= L).map((f) => f.key);
  } else {
    const p = levelPack(from);
    addPack(p);
    if (p.chest) addChest(p.chest);
    if (p.frame) r.frames.push(p.frame);
  }
  return r;
}
// 还有几份没领（补发礼包算 1 份）
export function levelClaimCount() {
  const n = levelClaimNext();
  if (!n) return 0;
  return n.retro ? 1 : derive().level.level - n.from + 1;
}
// 领下一份，返回这次的事件
export function claimLevelRewards() {
  const n = levelClaimNext();
  if (!n) return null;
  const seeds = {};
  const addSeed = (k, c) => { if (c > 0) seeds[k] = (seeds[k] || 0) + c; };
  for (const c of n.seedPacks) addSeed(SEED_TYPES[Math.floor(Math.random() * SEED_TYPES.length)], c);
  for (const ch of n.chests) { const C = LV_CHESTS[ch]; if (C.seedsEach) for (const k of SEED_TYPES) addSeed(k, C.seedsEach); }
  return addEvent({ type: 'lv_reward', from: n.from, to: n.to, ...(n.retro ? { retro: true } : {}),
    wild: n.wild, insp: n.insp, stones: n.stones, seeds, chests: n.chests, frames: n.frames,
    label: n.retro ? `等级之路补发礼包（Lv.${n.to}）` : `等级奖励：Lv.${n.to}`, sun: 0 });
}

// 本周神秘配方（2026-12-11）：每周第一次打开实验室时挑一个这个孩子还没发现的配方，记成事件（整周不变）
// 先挑两株原料都有的；都没有就随便挑一个没发现的；全都发现了就没有
export function pickMystery() {
  const d = derive();
  if (d.lab.mystery) return null;
  const unknown = FUSIONS.filter((f) => !d.lab.known.has(f.result) && !d.unlockedPlants.has(f.result));
  const ready = unknown.filter((f) => f.need.every((k) => d.unlockedPlants.has(k)));
  const pool = ready.length ? ready : unknown;
  if (!pool.length) return null;
  const f = pool[Math.floor(Math.random() * pool.length)];
  return addEvent({ type: 'lab_mystery', wk: weekStart(dayOf()), r: f.result, label: '本周神秘配方', sun: 0 });
}
// 花灵感揭开配方书里一个原料（i = 0 / 1）
export function labHint(result, i) {
  const d = derive();
  const f = FUSIONS.find((x) => x.result === result) || HIDDEN_PLANTS.find((x) => x.key === result);
  if (!f) fail('没有这个配方');
  if (d.lab.known.has(result) || d.unlockedPlants.has(result)) fail('这个配方已经知道了');
  if ((d.lab.hints[result] || []).includes(i)) fail('这个原料已经揭开了');
  const cost = HIDDEN.has(result) ? LAB.hiddenHint : LAB.hintCost;
  if (d.lab.insp < cost) fail(`灵感不够（要 ${cost} 点）`);
  return addEvent({ type: 'lab_hint', r: result, i, ...(HIDDEN.has(result) ? { c: LAB.hiddenHint } : {}), label: `实验室：用灵感揭开「${PLANTS[result].name}」的一个原料`, sun: 0 });
}
// 种子换种子：swapRate 颗换 1 颗
export function seedSwap(from, to, n = 1) {
  const d = derive();
  if (!SEED_TYPES.includes(from) || !SEED_TYPES.includes(to) || from === to) fail('选两种不同的种子');
  n = Math.max(1, Math.round(Number(n) || 1));
  if (d.lab.swapsToday + n > LAB.swapDaily) fail(`每天最多换 ${LAB.swapDaily} 次，今天还能换 ${Math.max(0, LAB.swapDaily - d.lab.swapsToday)} 次`);
  if ((d.seeds[from] || 0) < n * LAB.swapRate) fail(`${PLANTS[from].name}种子不够（要 ${n * LAB.swapRate} 颗）`);
  return addEvent({ type: 'seed_swap', from, to, n, label: `种子换种子：${n * LAB.swapRate} 颗${PLANTS[from].name} → ${n} 颗${PLANTS[to].name}`, sun: 0 });
}
// 心愿：我想要哪种种子（兄弟送礼时看得到）；seed 为空就是取消
export function setSeedWish(seed, note = '') {
  if (seed && !SEED_TYPES.includes(seed)) fail('没有这种种子');
  return addEvent({ type: 'seed_wish', seed: seed || '', note: String(note).slice(0, 30), label: seed ? `心愿：想要${PLANTS[seed].name}种子` : '取消种子心愿', sun: 0 });
}
// 收到礼物说谢谢：送的人拿回 LAB.thanks 颗同种种子（送的正好是心愿，翻倍）
export function thankGift(id) {
  const d = derive();
  const g = d.giftsIn.find((x) => x.id === id);
  if (!g) fail('找不到这份礼物');
  if (d.lab.thanked.has(id)) return null;
  return addEvent({ type: 'gift_thanks', gift: id, to: kidOf(g), seed: g.seed, n: g.back === false ? 0 : LAB.thanks * (g.wish ? 2 : 1), label: `谢谢${kidName(kidOf(g))}的种子`, sun: 0 });
}
// 植物的身体（art.js 的 PLANT_ART 在画面那边，这里只要身体名）：画面启动时传进来
let bodyLookup = () => 'pea';
export const setBodyLookup = (fn) => { bodyLookup = fn; };
const PLANT_BODY = (k) => bodyLookup(k) || 'pea';

// ---------- 推算 ----------

let derivedCache = new Map();

// 所有孩子今天待确认的记录（家长中心用）
export function allPending() {
  return kids().flatMap((k) => derive(k.id).pending.map((e) => ({ ...e, kidName: k.nickname })));
}

// 生日前后 3 天（生日框）。birthday 是 YYYY-MM-DD，今年、去年、明年的生日都看一下（跨年）
function nearBirthday(birthday, today) {
  if (!birthday || birthday.length < 10) return false;
  const y = Number(today.slice(0, 4));
  return [y - 1, y, y + 1].some((yy) => Math.abs(daysBetween(`${yy}${birthday.slice(4)}`, today)) <= 3);
}
// ---------- 坏记录不能让整个应用打不开（2026-12-27）----------
// 出过的事：一条 rdup 记录的 key 写成了 mg:end（少了游戏名），derive 一算就报错，顶栏、首页都靠它，整页空白；同步上去以后全家每台设备都这样
// 三层：1. 算之前先把记录过一遍，样子不对的这次不看、字段类型不对的改成能算的（只是这次计算用的一份，不改存着的数据）
//       2. 还是算不下去：找出是哪一条，这次打开期间都跳过它，别的照常算（阳光不会清零）
//       3. 找不出是哪一条：各个小块（实验室、地下城、小游戏勋章……）各自算，算不出来的那一块先当空的
const badSeen = new Set();
function badOnce(what, err) { // 同一种错只说一次，别刷屏
  if (badSeen.has(what)) return; badSeen.add(what);
  console.error(`[小园丁] ${what}`, err || '');
}
const DAY_RE = /^\d{4}-\d\d-\d\d$/;
// 这些记录一定要有阳光数（算余额时直接加减），没有就当 0，不然余额会变成 NaN
const SUN_NEED = new Set(['task', 'exercise', 'sport', 'bonus', 'team_chest', 'zombie', 'redeem', 'spend', 'pledge', 'upgrade', 'star', 'awaken', 'skin', 'cskin', 'testpack']);
// 每种记录里要拿来算的字段：n 是数、a 是一串、m 是「名字 → 数」。写了但类型不对的才改；没写的不动（老记录本来就没有这些字段）
const SHAPE = {
  sport: { n: ['amount'] }, exercise: { n: ['reps'] }, reps: { n: ['reps'] },
  lesson: { n: ['correct', 'total', 'insp', 'wild', 'n'], a: ['keep', 'wrong'], m: ['seeds'] }, gquiz: { a: ['wrong'] },
  spend: { n: ['yuan', 'minutes', 'round'] }, purse: { n: ['yuan'] }, wish_price: { n: ['price'] },
  adventure: { n: ['stars'], m: ['reps'] }, upgrade: { n: ['level', 'shards'] }, star: { n: ['star', 'shards'] }, awaken: { n: ['seeds'] },
  dg_start: { a: ['items'] }, dg_run: { n: ['spent', 'xp', 'stones', 'reached', 'kills', 'bless'], a: ['items', 'salvaged'], m: ['mk'] },
  dg_enhance: { n: ['stones', 'to'] }, dg_salvage: { n: ['stones'], a: ['items'] }, dg_token: { n: ['stones'] }, dg_team: { a: ['keys'] },
  chess: { n: ['rank', 'wins', 'star3', 'rounds'], m: ['mk'] },
  battle: { n: ['seeds', 'wave', 'calc'], a: ['looks'], m: ['shards', 'kills', 'mk'] },
  exp_claim: { m: ['shards', 'seeds'] }, expedition: { a: ['keys'] }, plan: { a: ['keys'] },
  lv_reward: { n: ['from', 'to', 'wild', 'insp', 'stones'], m: ['seeds'] },
  fusion: { m: ['cost'] }, gift: { n: ['n'] }, gift_thanks: { n: ['n'] },
  lab_try: { n: ['insp', 'mInsp', 'mWild', 'wild'], m: ['cost'] }, lab_shiny: { n: ['wild'], m: ['cost'] }, wild_use: { n: ['n'] }, lab_hint: { n: ['c'] }, seed_swap: { n: ['n'] },
  family_buy: { m: ['parts'] }, paper: { a: ['items'] },
}; // rdup 不在这里：它是好几个玩法共用的记录，各自带的字段不一样，谁用谁自己防（下面小游戏那两段）
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const numOk = (v) => typeof v === 'number' && Number.isFinite(v);
const toNum = (v) => { let x = 0; try { x = Number(v); } catch { /* 转不了就是 0 */ } return Number.isFinite(x) ? x : 0; }; // '3' 当 3（和原来做加减乘除时一样），别的当 0
const mapOk = (v) => { if (!isObj(v)) return false; for (const k in v) if (!numOk(v[k])) return false; return true; };
const itemsOk = (e) => e.type !== 'dg_start' && e.type !== 'dg_run' && e.type !== 'paper' ? true : e.items.every(isObj);
// 一条记录有没有要改的地方（绝大多数没有，所以先只看、不复制）
function eventOdd(e) {
  if (typeof e.day !== 'string' || !DAY_RE.test(e.day)) return true;
  if (e.key != null && typeof e.key !== 'string') return true;
  if (e.sun === undefined ? SUN_NEED.has(e.type) || (e.type === 'lesson' && !e.practice) : !numOk(e.sun)) return true;
  const sh = SHAPE[e.type];
  if (!sh) return false;
  if (sh.n) for (const f of sh.n) if (e[f] != null && !numOk(e[f])) return true;
  if (sh.a) for (const f of sh.a) if (e[f] != null && !Array.isArray(e[f])) return true;
  if (sh.m) for (const f of sh.m) if (e[f] != null && !mapOk(e[f])) return true;
  if (sh.a && e.items && !itemsOk(e)) return true;
  if (e.type === 'battle' && e.looks && !e.looks.every((k) => typeof k === 'string')) return true;
  if (e.type === 'dg_token' && e.item != null && !isObj(e.item)) return true;
  if (e.type === 'family_buy' && e.refund != null && !(isObj(e.refund) && numOk(e.refund.sun))) return true;
  return false;
}
// 改成能算的一份（复制一份改，存着的那条不动）
function eventFixed(e) {
  const x = { ...e };
  if (typeof x.day !== 'string' || !DAY_RE.test(x.day)) x.day = dayOf(x.ts);
  if (x.key != null && typeof x.key !== 'string') x.key = String(x.key);
  if (!numOk(x.sun) && (x.sun !== undefined || SUN_NEED.has(x.type) || (x.type === 'lesson' && !x.practice))) x.sun = toNum(x.sun);
  const sh = SHAPE[x.type] || {};
  for (const f of sh.n || []) if (x[f] != null && !numOk(x[f])) x[f] = toNum(x[f]);
  for (const f of sh.a || []) if (x[f] != null && !Array.isArray(x[f])) x[f] = [];
  for (const f of sh.m || []) if (x[f] != null && !mapOk(x[f])) x[f] = isObj(x[f]) ? Object.fromEntries(Object.entries(x[f]).filter(([, v]) => numOk(v))) : {};
  if (sh.a && x.items && !itemsOk(x)) x.items = x.items.filter(isObj);
  if (x.type === 'battle' && x.looks) x.looks = x.looks.filter((k) => typeof k === 'string');
  if (x.type === 'dg_token' && !isObj(x.item)) delete x.item;
  if (x.type === 'family_buy' && !(isObj(x.refund) && numOk(x.refund.sun))) delete x.refund;
  return x;
}
// 现在有多少坏记录（自测 scripts/test-baddata.mjs 看这个）：dropped 没算的、fixed 改了字段再算的、skipped 第 2 层跳过的、soft 第 3 层用过几次
export const badData = { dropped: 0, fixed: 0, skipped: 0, soft: 0 };
const skipIds = new Set(); // 第 2 层找出来的坏记录：这次打开期间都不看（不删，同步、导出里还在）
let seenMemo = null; // 记录只增不改：同一份、条数没变，就不用再过一遍
// 这次计算看哪些记录：都没问题就原样返回（不复制）
function usable(list) {
  let out = null; // 第一次碰到要跳过 / 要改的才开始另起一份
  let dropped = 0; let fixed = 0; let from = 0;
  if (seenMemo && seenMemo.list === list && seenMemo.skip === skipIds.size && seenMemo.n <= list.length) {
    if (seenMemo.n === list.length) return seenMemo.out;
    // 只是后面多记了几条：前面看过的不用再看
    from = seenMemo.n; dropped = seenMemo.dropped; fixed = seenMemo.fixed; if (seenMemo.out !== list) out = seenMemo.out;
  }
  for (let i = from; i < list.length; i++) {
    const e = list[i]; let keep = e;
    if (!e || typeof e !== 'object' || typeof e.id !== 'string' || !e.id || typeof e.type !== 'string' || !numOk(e.ts)) { keep = undefined; badOnce('有记录的样子不对（不是一条记录，或者没有编号、时间、类型），这次没算它'); }
    else if (skipIds.has(e.id)) keep = undefined;
    else {
      let odd = true; try { odd = eventOdd(e); } catch { /* 连看都看不了：按要改的处理 */ }
      if (odd) { try { keep = eventFixed(e); badOnce(`有「${e.type}」记录的字段不对，按能算的算了`); } catch (err) { keep = undefined; badOnce(`有「${e.type}」记录读不了，这次没算它`, err); } }
    }
    if ((keep === undefined || keep !== e) && !out) out = list.slice(0, i);
    if (out && keep) out.push(keep);
    if (!keep) dropped++; else if (keep !== e) fixed++;
  }
  out ||= list; badData.dropped = dropped; badData.fixed = fixed; badData.skipped = skipIds.size;
  seenMemo = { list, n: list.length, skip: skipIds.size, out, dropped, fixed };
  return out;
}
export function derive(kid = currentKid()) {
  const today = dayOf();
  const hit = derivedCache.get(kid);
  if (hit && hit.day === today) return hit;
  let out;
  try { out = compute(kid, today, usable(state.events), false); } catch (err) { out = rescue(kid, today, err); }
  derivedCache.set(kid, out);
  return out;
}
// 第 2、3 层：算不下去时才走到这里（平时不会来）
function rescue(kid, today, err) {
  for (let round = 0; round < 12; round++) {
    const all = usable(state.events);
    const breaks = (n) => { try { compute(kid, today, all.slice(0, n), false); return false; } catch { return true; } };
    if (breaks(0)) break; // 一条记录都不看也报错：不是哪条记录的事
    // 记录按时间排着：对半找「算到第几条开始报错」，那一条就是坏的
    let lo = 0; let hi = all.length;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (breaks(mid)) hi = mid; else lo = mid; }
    const e = all[hi - 1];
    skipIds.add(e.id);
    badOnce(`有一条「${e.type}」记录算不进去，这次打开先跳过它`, err);
    try { return compute(kid, today, usable(state.events), false); } catch (again) { err = again; }
  }
  badOnce('有的内容算不出来，先当空的', err); badData.soft++;
  return compute(kid, today, usable(state.events), true);
}
// soft：第 3 层，单条记录、单个小块出错就跳过 / 当空的；平时是 false，出错直接往外抛，交给 rescue 找是哪一条
function compute(kid, today, all, soft) {
  const part = (name, fn, empty) => { if (!soft) return fn(); try { return fn(); } catch (err) { badOnce(`「${name}」算不出来，先当空的`, err); return empty(); } };
  const s = settings(kid);
  const byId = new Map(all.map((e) => [e.id, e]));

  // 撤销：undo 指向普通记录 = 撤销；undo 指向 undo = 恢复
  const undos = all.filter((e) => e.type === 'undo');
  const cancelledUndos = new Set(undos.filter((u) => byId.get(u.ref)?.type === 'undo').map((u) => u.ref));
  const undoOf = new Map();
  for (const u of undos) {
    if (cancelledUndos.has(u.id) || byId.get(u.ref)?.type === 'undo') continue;
    undoOf.set(u.ref, u);
  }
  const allLive = all.filter((e) => e.type !== 'undo' && !undoOf.has(e.id));
  const events = allLive.filter((e) => kidOf(e) === kid);

  // 确认 / 这次不算：以最后一次为准
  const verdict = new Map();
  for (const e of allLive) if (e.type === 'approve' || e.type === 'reject') verdict.set(e.ref, e);
  const counted = (e) => !verdict.has(e.id) ? !e.pending : verdict.get(e.id).type === 'approve';
  const rejected = (e) => verdict.get(e.id)?.type === 'reject';

  // 赶走捣蛋虫：只认针对现存捣蛋虫的第一次
  const zombieIds = new Set(events.filter((e) => e.type === 'zombie').map((e) => e.id));
  const redeemed = new Map();
  for (const e of events) if (e.type === 'redeem' && zombieIds.has(e.ref) && !redeemed.has(e.ref)) redeemed.set(e.ref, e);

  let balance = 0;
  let totalEarned = 0;
  const ledger = [];
  const earnings = [];
  const pending = [];
  const rejections = [];
  const counts = {};
  let jackTotal = 0;
  let squatTotal = 0;
  let exchanges = 0;
  let todayMinutes = 0;
  let todayPenalty = 0;
  const zombies = [];
  const replies = new Map(); // 悄悄话的回复：捣蛋虫 id → 最新一条回复
  const cards = [];
  const restDays = new Set();
  const plans = new Map();
  const wishes = new Map();
  const bossEvents = new Map();
  const teamOpened = new Set(); // 兄弟合力宝箱：这个孩子开过的（「周:第几个」）
  const graduated = new Map();
  const adv = {}; // 每关最好的星数（普通难度）
  const advMode = { hard: {}, nm: {} }; // 困难 / 噩梦难度：每关最好的星数（不算进总星数和徽章）
  const advEvents = [];
  const plantLevels = {};
  const shards = {}; // 每张卡的碎片：对战拿到的 - 升级花掉的
  // 2.0 卡牌成长：星级、天赋（「植物:等级」→ 选了第几个）、觉醒、派遣、每张卡打倒的怪物
  const stars = {};
  const talents = {};
  const awakened = new Set();
  const awakenEvents = [];
  const expeditions = [];
  const expClaims = new Map();
  const cardKills = {};
  const cardMvp = {}; // 每张卡当过几次每日对战的 MVP（2026-12-11）
  const bank = makeBank(s); let purse = 0; const purseOut = new Map(); // 阳光银行；攒着的零花钱，用掉的那几笔（编号 → 几元）
  const lessons = []; // 数学小课堂每一组练习
  const mfixed = new Set(); // 错题本里改对了的（错题的编号）
  const fixLog = {}; // 错题编号 → { days: 改对过的日子, done }（2026-12-08：两个不同的日子都改对才算划掉；又错了清零）
  const gquizzes = []; // 游戏里答的题（对战、冒险、地下城、棋局）
  const studyLog = []; // 课堂练习 + 游戏答题，按时间排（排复习间隔用）
  const arenas = []; // 兄弟知识擂台（每周一次）
  const mbossHits = []; // 错题大王（每周一只）
  const mguides = new Set(); // 跟数数博士学完难点讲解的单元
  const quizzes = []; // 对战前答题
  const dgEvents = []; // 地下城、爬塔的所有记录（按时间）
  const chessEvents = []; // 花园棋局（自走棋）每一局
  const raids = [];
  const works = new Set(); let trophy = null; // 花园工坊做好的作品（规则在 learn/wk.js）；第一件带出来的大红（摆在领奖台上）
  const battles = [];
  const sportTotals = {};
  const sportPB = {};
  const todaySportSun = {};
  const skinsOwned = new Set(); const skinsEver = new Set(); const cskins = new Set(); // cskins：花阳光解锁的口算炮台皮肤（12-14）
  const activated = new Set();
  let armsTotal = 0; const moves2 = { knee: 0, side: 0, cross: 0, rise: 0 }; // 12-24 冒险困难 / 噩梦的新动作
  const addReps = (e) => { if (e.key === 'squat') squatTotal += e.reps || 0; else jackTotal += e.reps || 0; };
  // 木剑传说走完一章（TAI-118，bonus / tale）：一章只给一次。两台设备都没网、都走完了会有两条，只认编号小的那条
  // 不比时间：设备的钟快了，服务器会把时间改回来，两台对「谁更早」的看法就不一样，余额会差。撤销了任何一条，这一章就没有，别的设备带来的那条不会顶上
  const taleSun = new Map();
  for (const e of all) if (e.type === 'bonus' && e.kind === 'tale' && kidOf(e) === kid) { const f = taleSun.get(e.key); taleSun.set(e.key, undoOf.has(e.id) || f === null ? null : f && f.id < e.id ? f : e); }
  const shop = readShop(all.filter((e) => isShop(e) && kidOf(e) === kid), (e) => undoOf.has(e.id), today); // 在游戏里用阳光买的：同一样买重了的只扣一次
  // 派遣领回来的（TAI-143）：同一队两台都领了只算一条；从 EXP_CAP.from 起，一天一共只算到 60。几台设备、先来后到不一样，加起来都是同一个数
  // 算哪一条：以前的照旧认排在前面的；新的认编号小的（不比时间，道理和上面的 taleSun 一样）
  const expPick = new Map(); // 哪一队 → { first 排在最前面的, low 编号最小的, old 有没有规矩开始以前领的 }
  for (const e of events) {
    if (e.type !== 'exp_claim') continue;
    const p = expPick.get(e.ref) || { first: e, low: e, old: false };
    if (e.id < p.low.id) p.low = e;
    if (e.day < EXP_CAP.from) p.old = true;
    expPick.set(e.ref, p);
  }
  const expOne = (p) => (p.old ? p.first : p.low);
  // 开始那一天发布以前（还是旧版的时候）领到手的：不收回，只占掉当天的份。没有 over 这一格的就是旧版领的
  const expFree = (e) => e.day < EXP_CAP.from || (e.day === EXP_CAP.from && e.over == null);
  const expDay = new Map(); // 哪一天 → 已经占掉几点
  for (const e of [...expPick.values()].map(expOne)) if (e.day === EXP_CAP.from && expFree(e)) expDay.set(e.day, (expDay.get(e.day) || 0) + (e.sun || 0));
  const expSun = (e) => {
    if (expFree(e)) return e.sun || 0;
    const was = expDay.get(e.day) || 0; const n = Math.min(e.sun || 0, Math.max(0, EXP_CAP.sun - was));
    expDay.set(e.day, was + n); return n;
  };
  let expSunToday = 0;
  const earn = (e, amount) => { balance += amount; totalEarned += amount; ledger.push({ ...e, delta: amount }); };

  for (const e of events) { try {
    if (e.type === 'sport' && !rejected(e) && e.day === today) todaySportSun[e.key] = (todaySportSun[e.key] || 0) + (e.sun || 0);
    if (e.type === 'lesson') { lessons.push(e); studyLog.push(e); if (e.raid && !e.free && !trophy) trophy = (e.keep || []).find((k) => TROPHY[k]) || null; }
    if (e.type === 'rdup' && String(e.key || '').startsWith('work:')) works.add(e.key.slice(5));
    if (e.type === 'gquiz') { gquizzes.push(e); studyLog.push(e); }
    if (e.type === 'arena') arenas.push(e);
    if (e.type === 'mboss') mbossHits.push(e);
    if (e.type === 'mfix') {
      const f = (fixLog[e.ref] ||= { days: new Set(), done: false });
      if (e.miss) { if (!f.done) f.days.clear(); } else if (!e.v) f.done = true; else { f.days.add(e.day); if (f.days.size >= 2) f.done = true; }
      if (f.done) mfixed.add(e.ref);
    }
    if (e.type === 'mguide') mguides.add(e.unit);
    if (e.type === 'quiz') quizzes.push(e);
    if (e.type && e.type.startsWith('dg_')) dgEvents.push(e);
    if (e.type === 'chess') chessEvents.push(e);
    if (e.type === 'task' || e.type === 'exercise' || e.type === 'sport' || (e.type === 'lesson' && !e.practice)) {
      if (rejected(e)) { rejections.push({ ...e, rejectedAt: verdict.get(e.id) }); continue; }
      if (!counted(e)) { pending.push(e); continue; }
      earnings.push(e);
      counts[e.key] = (counts[e.key] || 0) + 1;
      if (e.type === 'exercise') addReps(e);
      if (e.type === 'sport') {
        sportTotals[e.key] = Math.round(((sportTotals[e.key] || 0) + (e.amount || 0)) * 100) / 100;
        sportPB[e.key] = Math.max(sportPB[e.key] || 0, e.amount || 0);
      }
      earn(e, e.sun);
    } else if (e.type === 'reps') {
      addReps(e);
    } else if (e.type === 'bonus') {
      if (e.kind === 'tale' && taleSun.get(e.key) !== e) continue;
      earn(e, e.sun);
    } else if (e.type === 'team_chest') {
      // 同一个宝箱只算第一次（两台设备同时点开也只拿一份）
      const k = `${e.week}:${e.tier}`;
      if (!teamOpened.has(k)) { teamOpened.add(k); earn(e, e.sun); }
    } else if (e.type === 'card') {
      cards.push(e);
      if (e.sun) earn(e, e.sun);
    } else if (e.type === 'zombie') {
      balance -= e.sun;
      if (e.day === today && !e.confessed) todayPenalty += e.sun;
      if (e.sun) ledger.push({ ...e, delta: -e.sun });
      const age = daysBetween(e.day, today);
      zombies.push({ ...e, zombie: habitName(e.zombie), redeemedBy: redeemed.get(e.id) || null, expired: age >= ZOMBIE_DAYS, daysLeft: ZOMBIE_DAYS - age });
    } else if (e.type === 'whisper') {
      // 「只是想说说」和坦白放在同一份列表里，家长中心的「悄悄话」照着 confessed 找就能看到、能回复；
      // expired：它不是捣蛋虫，不上草坪、不影响任何规则。数捣蛋虫、数坦白的地方用 talk 挡掉
      zombies.push({ ...e, zombie: TALK.label, sun: 0, confessed: true, talk: true, redeemedBy: null, expired: true, daysLeft: 0 });
    } else if (e.type === 'redeem') {
      if (redeemed.get(e.ref) !== e) continue;
      balance += e.sun;
      ledger.push({ ...e, label: habitName(e.label), delta: e.sun });
    } else if (e.type === 'spend') {
      if (isShop(e) && !shop.paid.has(e.id)) continue;
      balance -= e.sun; if (e.keep) purse += e.yuan || 0;
      if (e.kind === 'game') {
        exchanges++;
        if (e.day === today) todayMinutes += e.minutes || 0;
      }
      if (e.kind === 'wish' && wishes.has(e.ref)) Object.assign(wishes.get(e.ref), { status: 'bought', boughtAt: e.ts });
      ledger.push({ ...e, delta: -e.sun });
    } else if (e.type === 'pledge') {
      balance -= e.sun;
      ledger.push({ ...e, delta: -e.sun });
    } else if (e.type === 'restday') {
      restDays.add(e.day);
    } else if (e.type === 'plan') {
      plans.set(e.day, e);
    } else if (e.type === 'wish') {
      wishes.set(e.id, { id: e.id, note: e.note, day: e.day, ts: e.ts, status: 'pending' });
    } else if (e.type === 'wish_price') {
      const w = wishes.get(e.ref);
      if (w?.status === 'pending') Object.assign(w, { status: 'priced', price: e.price, decidedAt: e.ts });
    } else if (e.type === 'confess_reply') {
      const r = replies.get(e.ref);
      if (!r || e.ts >= r.ts) replies.set(e.ref, e);
    } else if (e.type === 'wish_decline') {
      const w = wishes.get(e.ref);
      if (w?.status === 'pending') Object.assign(w, { status: 'declined', reason: e.note, decidedAt: e.ts });
    } else if (e.type === 'adventure') {
      advEvents.push(e);
      const book = e.mode && advMode[e.mode] ? advMode[e.mode] : adv;
      book[e.key] = Math.max(book[e.key] || 0, e.stars || 0);
      jackTotal += e.reps?.jack || 0;
      squatTotal += e.reps?.squat || 0;
      armsTotal += e.reps?.arms || 0; for (const k in moves2) moves2[k] += e.reps?.[k] || 0;
    } else if (e.type === 'upgrade') {
      balance -= e.sun;
      plantLevels[e.key] = Math.max(plantLevels[e.key] || 1, e.level || 1);
      if (e.shards) shards[e.key] = (shards[e.key] || 0) - e.shards;
      ledger.push({ ...e, delta: -e.sun });
    } else if (e.type === 'star') {
      if ((stars[e.key] || 0) < e.star) {
        stars[e.key] = e.star;
        balance -= e.sun;
        shards[e.key] = (shards[e.key] || 0) - (e.shards || 0);
        ledger.push({ ...e, delta: -e.sun });
      }
    } else if (e.type === 'talent') {
      talents[`${e.key}:${e.lv}`] = e.pick;
      if (e.sun) { balance -= e.sun; ledger.push({ ...e, delta: -e.sun }); }
    } else if (e.type === 'awaken') {
      if (!awakened.has(e.key)) { awakened.add(e.key); awakenEvents.push(e); balance -= e.sun; ledger.push({ ...e, delta: -e.sun }); }
    } else if (e.type === 'dg_run') {
      if (e.sun) earn(e, e.sun);
      if (e.spent) { balance -= e.spent; ledger.push({ ...e, delta: -e.spent, label: `${e.label}：商人` }); }
    } else if (e.type === 'dg_enhance' || e.type === 'dg_token') {
      if (e.sun) { balance -= e.sun; ledger.push({ ...e, delta: -e.sun }); }
    } else if (e.type === 'chess') {
      if (e.sun) earn(e, e.sun);
    } else if (e.type === 'piggy' || e.type === 'bank') {
      const x = bank.feed(e);
      if (x) { balance += x[0]; ledger.push({ ...e, delta: x[0], label: x[1], grew: x[2] || 0 }); }
    } else if (e.type === 'purse') {
      const y = Math.min(purse, e.yuan || 0); if (y > 0) { purse -= y; purseOut.set(e.id, y); }
    } else if (e.type === 'expedition') {
      expeditions.push(e);
    } else if (e.type === 'exp_claim') {
      if (expOne(expPick.get(e.ref)) === e) {
        expClaims.set(e.ref, e);
        const n = expSun(e); if (n) earn(e, n); if (e.day === today) expSunToday += n;
        for (const [k, n] of Object.entries(e.shards || {})) shards[k] = (shards[k] || 0) + n;
      }
    } else if (e.type === 'skin' || e.type === 'cskin') {
      const own = e.type === 'skin' ? skinsOwned : cskins;
      if (!own.has(e.key) && (!e.from || own.has(e.from))) { // from：拿旧皮肤换的。两台设备同时拿同一件换，只算先到的
        if (e.from) own.delete(e.from);
        if (e.type === 'skin') skinsEver.add(e.key); // 换掉的也算拿到过，旧系列的勋章不会没了
        own.add(e.key);
        balance -= e.sun;
        ledger.push({ ...e, delta: -e.sun });
      }
    } else if (e.type === 'activate') {
      activated.add(e.key);
    } else if (e.type === 'raid') {
      raids.push(e);
      if (e.sun) earn(e, e.sun);
    } else if (e.type === 'battle') {
      battles.push(e);
      if (e.sun) earn(e, e.sun);
      for (const [k, n] of Object.entries(e.shards || {})) shards[k] = (shards[k] || 0) + n;
      for (const [k, n] of Object.entries(e.kills || {})) cardKills[k] = (cardKills[k] || 0) + n;
      if (e.mvp) cardMvp[e.mvp] = (cardMvp[e.mvp] || 0) + 1;
    } else if (e.type === 'graduate') {
      if (!graduated.has(e.key)) graduated.set(e.key, e);
    } else if (e.type === 'testpack' && NO_SYNC) {
      earn(e, e.sun);
    }
  } catch (err) { if (!soft) throw err; badOnce(`有「${e.type}」记录算不进去，这次没算它`, err); } }
  // 体验包（只在 ?nosync 测试模式生效，真实数据里出现也不认）：全部卡片激活、碎片管够
  const testAll = NO_SYNC && events.some((e) => e.type === 'testpack');
  if (testAll) for (const k of Object.keys(PLANTS)) { activated.add(k); shards[k] = (shards[k] || 0) + 999; }

  // 合买：按时间顺序累计每个全家奖励的阳光池，一起兑换后清零；凑多了退回的部分算回给那个孩子
  const pools = {};
  const deliverOf = new Map();
  const coupons = [];
  for (const e of allLive) {
    if (e.type === 'deliver' && !deliverOf.has(e.ref)) deliverOf.set(e.ref, e);
    if (e.type === 'pledge') {
      const p = (pools[e.key] ||= { total: 0, byKid: {}, pledges: [] });
      p.total += e.sun; p.byKid[kidOf(e)] = (p.byKid[kidOf(e)] || 0) + e.sun;
      p.pledges.push({ id: e.id, kid: kidOf(e), sun: e.sun, ts: e.ts });
    } else if (e.type === 'family_buy') {
      delete pools[e.key];
      if (e.refund?.kid === kid) { balance += e.refund.sun; ledger.push({ ...e, delta: e.refund.sun, label: `合买多出的阳光退回：${e.label}` }); }
      if (e.parts?.[kid]) coupons.push({ id: e.id, key: e.key, label: e.label, ts: e.ts, day: e.day, sun: e.parts[kid], family: true, parts: e.parts });
    } else if (e.type === 'spend' && (e.kind === 'reward' || e.kind === 'wish' || (e.kind === 'money' && !e.keep)) && kidOf(e) === kid) {
      coupons.push({ id: e.id, key: e.key, label: e.label, ts: e.ts, day: e.day, sun: e.sun, wish: e.kind === 'wish', ...(e.kind === 'money' ? { money: e.yuan } : {}) });
    } else if (e.type === 'purse' && purseOut.has(e.id)) coupons.push({ id: e.id, key: 'money', label: e.label, ts: e.ts, day: e.day, sun: 0, money: purseOut.get(e.id) });
  }
  for (const c of coupons) c.delivered = deliverOf.get(c.id) || null;
  coupons.sort((a, b) => b.ts - a.ts);

  // 今日计划：计划里的任务当天都完成了，奖励一次
  const doneByDay = new Map();
  for (const e of earnings) {
    if (!doneByDay.has(e.day)) doneByDay.set(e.day, new Map());
    const m = doneByDay.get(e.day);
    m.set(e.key, Math.max(m.get(e.key) || 0, e.ts));
  }
  let plansDone = 0; const planDays = new Set();
  for (const [day, p] of plans) {
    const done = doneByDay.get(day);
    if (!p.keys?.length || !done || !p.keys.every((k) => done.has(k))) continue;
    plansDone++; planDays.add(day);
    const ts = Math.max(...p.keys.map((k) => done.get(k)));
    earn({ id: `plan-${day}`, type: 'bonus', kind: 'plan', day, ts, label: '🎯 今日计划达成' }, PLAN_BONUS);
  }
  ledger.sort((a, b) => a.ts - b.ts);

  // 作业连胜：休息日跳过；每连满 7 天得 1 颗冰冻豆（最多 2 颗），漏一天自动用掉
  const hwDays = new Set(earnings.filter((e) => e.key === 'hw_all').map((e) => e.day));
  let streak = 0;
  let bestStreak = 0; const streakBy = new Map(); // 每一天连到第几天（家庭榜和上周的自己比）
  let beans = 0;
  const frozenDays = [];
  if (hwDays.size) {
    for (let d = [...hwDays].sort()[0]; d <= today; d = addDays(d, 1)) {
      if (hwDays.has(d)) {
        streak++;
        if (streak % 7 === 0) beans = Math.min(2, beans + 1);
      } else if (restDays.has(d) || d === today) {
        // 休息日、或者今天还没结束：不算中断
      } else if (beans > 0) {
        beans--;
        frozenDays.push(d);
      } else {
        streak = 0;
      }
      bestStreak = Math.max(bestStreak, streak); streakBy.set(d, streak);
    }
  }

  // 每周 Boss（全家合作）：兄弟俩打同一只，从选 Boss 那天算到周日；打倒后每人都拿奖励
  // 周按选 Boss 那天算（不信任记录里的 week 字段），每周只认第一次选择（谁选都算）
  for (const e of allLive) {
    if (e.type !== 'boss') continue;
    const wk = weekStart(e.day);
    if (!bossEvents.has(wk)) bossEvents.set(wk, { ...e, week: wk });
  }
  const SPORT_KEYS = new Set(['jack', 'squat', 'outdoor', 'adventure']);
  // 每个孩子能给 Boss 造成伤害的记录：作业日、运动（冒险关卡做了 10 次以上动作也算）、捣蛋虫（治疗 Boss）
  const kidList = kids().length ? kids().map((k) => k.id) : [kid];
  if (!kidList.includes(kid)) kidList.push(kid);
  const facts = new Map(kidList.map((id) => {
    const evs = allLive.filter((e) => kidOf(e) === id);
    const earned = evs.filter((e) => (e.type === 'task' || e.type === 'exercise' || e.type === 'sport') && !rejected(e) && counted(e));
    const hw = earned.filter((e) => e.key === 'hw_all');
    const sport = [...earned.filter((e) => SPORT_KEYS.has(e.key) || e.type === 'sport'),
      ...evs.filter((a) => a.type === 'adventure' && Object.values(a.reps || {}).reduce((x, y) => x + (y || 0), 0) >= 10)];
    const zs = evs.filter((e) => e.type === 'zombie' && !e.confessed);
    const cls = evs.filter((e) => e.type === 'lesson' && !e.practice && !e.raid && !e.side && !rejected(e)); // 课堂过关一组（有奖的那几组和今日复习）也算进全家宝箱
    return [id, { hw, sport, zs, earned, cls }];
  }));
  const bosses = [...bossEvents.values()].map((e) => {
    const base = BOSSES.find((b) => b.key === e.key);
    if (!base) return null;
    const v = bossVariant(e.key, weekStart(e.day));
    const def = { ...base, name: v.name, look: e.look || v.look };
    const end = addDays(e.week, 6);
    const inRange = (x) => x.day >= e.day && x.day <= end;
    const n = kidList.length;
    // 作业每人各自要写满（不能靠哥哥代劳）；运动可以互相帮忙凑
    const per = kidList.map((id) => {
      const f = facts.get(id);
      const hwDaysK = new Set(f.hw.filter((x) => inRange(x) && x.day <= today).map((x) => x.day));
      const sp = f.sport.filter(inRange);
      return { kid: id, hw: hwDaysK.size, sport: sp.length, ts: [...f.hw.filter(inRange), ...sp].map((x) => x.ts) };
    });
    const heal = def.heal && e.week < BOSS_HEAL_END ? kidList.reduce((a, id) => a + facts.get(id).zs.filter(inRange).length, 0) : 0;
    const hwReq = def.hw * n;
    const sportReq = def.sport * n + heal;
    const hwDone = per.reduce((a, p) => a + Math.min(p.hw, def.hw), 0);
    const sportDone = per.reduce((a, p) => a + p.sport, 0);
    const total = hwReq + sportReq;
    const done = hwDone + Math.min(sportDone, sportReq);
    const defeated = done >= total;
    const me = per.find((p) => p.kid === kid);
    return {
      ...e, def, hw: me.hw, hwPer: def.hw, hwReq, hwDone, sport: sportDone, sportReq, heal, total, done, defeated, endDay: end,
      coop: n > 1, per, defeatedTs: defeated ? Math.max(e.ts, ...per.flatMap((p) => p.ts)) : null,
    };
  }).filter(Boolean);
  for (const b of bosses) {
    if (b.defeated) earn({ id: `boss-${b.week}`, type: 'bonus', kind: 'boss', day: dayOf(b.defeatedTs), ts: b.defeatedTs, label: `👑 打倒 Boss：${b.def.name}` }, b.def.sun);
  }
  ledger.sort((a, b) => a.ts - b.ts);
  const boss = bosses.find((b) => b.week === weekStart(today)) || null;
  const bossesDefeated = bosses.filter((b) => b.defeated).length;

  // 兄弟合力目标（两个孩子以上）：一周里全家一起完成了几件事（任务、课堂过关都算），攒到 1/3、2/3、全部各开一个宝箱
  // 宝箱每个孩子自己点开（team_chest 事件），每人都拿阳光；上周没开的这周还能开
  const teamWeek = (week) => {
    const end = addDays(week, 6);
    const per = kidList.map((id) => ({ kid: id, n: [...facts.get(id).earned, ...facts.get(id).cls].filter((x) => x.day >= week && x.day <= end).length }));
    const total = per.reduce((a, p) => a + p.n, 0);
    const target = teamTarget(kidList.length);
    const tiers = TEAM_GOAL.tiers.map(([f, sun], i) => {
      const need = Math.max(1, Math.round(target * f));
      return { i, need, sun, reached: total >= need, opened: teamOpened.has(`${week}:${i}`) };
    });
    return { week, end, per, total, target, tiers, ready: tiers.filter((t) => t.reached && !t.opened) };
  };
  const teamWk = weekStart(today);
  const teamLastWk = addDays(teamWk, -7);
  const team = kidList.length > 1 && teamWk >= TEAM_GOAL.start
    ? { now: teamWeek(teamWk), last: teamLastWk >= TEAM_GOAL.start ? teamWeek(teamLastWk) : null }
    : null;

  // 任务毕业：最近 28 天完成满 20 天
  const windowStart = addDays(today, -(GRAD_WINDOW - 1));
  const gradStatus = activeTasks().filter((t) => t.grad && !graduated.has(t.key)).map((t) => ({
    task: t,
    days: new Set(earnings.filter((e) => e.key === t.key && e.day >= windowStart).map((e) => e.day)).size,
  }));
  const gradEligible = gradStatus.filter((g) => g.days >= GRAD_DAYS);
  const habitStreak = (key) => {
    const days = new Set(earnings.filter((e) => e.key === key).map((e) => e.day));
    let n = 0;
    for (let c = days.has(today) ? today : addDays(today, -1); days.has(c); c = addDays(c, -1)) n++;
    return n;
  };

  // 花园月历：每天赚了多少、种了什么、有没有写完作业
  const dayStats = new Map();
  const ds = (day) => {
    if (!dayStats.has(day)) dayStats.set(day, { sun: 0, cats: {}, hw: false, zombies: 0, items: [] });
    return dayStats.get(day);
  };
  for (const e of ledger) if (e.delta > 0) ds(e.day).sun += e.delta;
  for (const e of earnings) {
    const st = ds(e.day);
    st.cats[e.cat] = (st.cats[e.cat] || 0) + 1;
    st.items.push(e);
    if (e.key === 'hw_all') st.hw = true;
  }
  for (const z of zombies) if (!z.confessed) ds(z.day).zombies++;

  // 一周内户外次数的最大值
  const outdoorDays = earnings.filter((e) => e.key === 'outdoor').map((e) => e.day).sort();
  let bestOutdoorWeek = 0;
  for (const d of outdoorDays) {
    const end = addDays(d, 6);
    bestOutdoorWeek = Math.max(bestOutdoorWeek, outdoorDays.filter((x) => x >= d && x <= end).length);
  }

  // 没有捣蛋虫的天数：只算家长记的，自己坦白的不算
  const startDay = dayOf(profile(kid)?.createdAt || Date.now());
  const zDays = [...new Set(zombies.filter((z) => !z.confessed).map((z) => z.day))].sort();
  const lastZ = zDays.length ? zDays[zDays.length - 1] : null;
  const cleanDays = Math.max(0, daysBetween(lastZ ? addDays(lastZ, 1) : startDay, today) + 1);
  let bestClean = cleanDays;
  {
    let prev = startDay;
    for (const zd of zDays) {
      bestClean = Math.max(bestClean, daysBetween(prev, zd));
      prev = addDays(zd, 1);
    }
  }

  const choreTotal = earnings.filter((e) => e.cat === 'chore').length;

  // 等级奖励（lv_reward）：按时间顺序，已经领过的等级再来一条就整条不算
  const lvGain = { max: 1, wild: 0, insp: 0, stones: 0, seeds: {}, list: [] };
  for (const e of events.filter((x) => x.type === 'lv_reward').sort((a, b) => a.ts - b.ts)) {
    if (!(e.to >= e.from) || e.from <= lvGain.max) continue;
    lvGain.max = e.to; lvGain.list.push(e);
    lvGain.wild += e.wild || 0; lvGain.insp += e.insp || 0; lvGain.stones += e.stones || 0;
    for (const [k, n] of Object.entries(e.seeds || {})) lvGain.seeds[k] = (lvGain.seeds[k] || 0) + n;
  }
  // 种子：每个完成的任务 / 运动 = 1 颗对应类别的种子；打倒 Boss 每种各送 3 颗；融合会消耗
  const seeds = Object.fromEntries(SEED_TYPES.map((k) => [k, 0]));
  for (const [k, n] of Object.entries(lvGain.seeds)) if (k in seeds) seeds[k] += n;
  for (const e of earnings) { const k = CATEGORIES[e.cat]?.seed; if (k in seeds) seeds[k]++; }
  for (const b of bosses) if (b.defeated) for (const k of SEED_TYPES) seeds[k] += 3;
  // 课堂：有奖励的一组过关，给这一科的种子
  for (const l of lessons) for (const [k, n] of Object.entries(l.seeds || {})) if (k in seeds) seeds[k] += n;
  // 冒险关卡第一次通关送种子；夜袭胜利每种送 2 颗
  const advFirst = new Set();
  // 困难 / 噩梦：首通种子翻倍（×2 / ×3），再给这次出战的植物一些碎片
  for (const a of advEvents) {
    const md = (a.mode && ADV_MODES[a.mode]) || ADV_MODES.normal;
    const fk = `${md.key}:${a.key}`;
    if (advFirst.has(fk) || !(a.stars > 0)) continue;
    advFirst.add(fk);
    const lvDef = LEVELS.find((x) => x.id === a.key);
    if (lvDef) seeds[lvDef.seed] = (seeds[lvDef.seed] || 0) + lvDef.seedN * md.seedMult;
    if (md.shards && a.plant) shards[a.plant] = (shards[a.plant] || 0) + md.shards;
  }
  for (const r of raids) if (r.won) for (const k of SEED_TYPES) seeds[k] += RAID_REWARD.seeds;
  for (const b of battles) if (b.seeds) for (const k of SEED_TYPES) seeds[k] += b.seeds;
  const fusionEvents = events.filter((e) => e.type === 'fusion');
  const fused = new Set();
  for (const e of fusionEvents) {
    if (fused.has(e.key)) continue;
    fused.add(e.key);
    for (const [k, n] of Object.entries(e.cost || {})) seeds[k] = (seeds[k] || 0) - n;
  }
  // 互赠种子：送出去的扣掉，收到的加上
  const giftsOut = events.filter((e) => e.type === 'gift');
  const giftsIn = allLive.filter((e) => e.type === 'gift' && e.to === kid && kidOf(e) !== kid);
  for (const g of giftsOut) if (g.seed in seeds) seeds[g.seed] -= g.n || 0;
  for (const g of giftsIn) if (g.seed in seeds) seeds[g.seed] += g.n || 0;
  const giftedToday = giftsOut.filter((g) => g.day === today).reduce((a, g) => a + (g.n || 0), 0);
  // 实验室：试过的组合、发现的配方、线索、灵感；种子换种子；心愿；回礼；创造的品种
  const lab = part('实验室', () => {
    const tried = new Set(); const found = new Set(); const hints = {}; const thanked = new Set(); const grown = new Set(); const shiny = new Set(); const shinyMiss = {};
    let insp = 0; let inspToday = 0; let swapsToday = 0; let wild = 0; let fails = 0;
    const wk = weekStart(today); const mysDone = new Set(); let mys = null;
    for (const e of events) {
      if (e.type === 'lab_mystery') { if (e.wk === wk && !mys) mys = { wk, r: e.r, day: e.day }; continue; }
      if (e.type === 'lab_try') {
        tried.add(e.c ? comboKey([e.a, e.b, e.c]) : pairKey(e.a, e.b));
        if (e.found) found.add(e.found);
        if (e.insp) { insp += e.insp; if (e.day === today) inspToday += e.insp; }
        if (e.mystery) { insp += e.mInsp || 0; wild += e.mWild || 0; mysDone.add(e.mystery); }
        // 隐藏植物长出来、失败：花掉种子（同一株隐藏植物只算第一次）
        if (e.grow && grown.has(e.found)) continue;
        if (e.grow) grown.add(e.found);
        for (const [k, n] of Object.entries(e.cost || {})) if (k in seeds) seeds[k] -= n;
        if (e.wild) { wild += e.wild; fails += 1; }
      } else if (e.type === 'lab_shiny') {
        if (shiny.has(e.r)) continue; // 两台设备同时出了闪光：后一条不算
        for (const [k, n] of Object.entries(e.cost || {})) if (k in seeds) seeds[k] -= n;
        if (e.shiny) { shiny.add(e.r); shinyMiss[e.r] = 0; } else { wild += e.wild || 0; shinyMiss[e.r] = (shinyMiss[e.r] || 0) + 1; }
      } else if (e.type === 'wild_use') { wild -= e.n || 0; shards[e.key] = (shards[e.key] || 0) + (e.n || 0); }
      else if (e.type === 'lab_hint') { (hints[e.r] ||= []).push(e.i); insp -= e.c || LAB.hintCost; }
      else if (e.type === 'seed_swap' && e.from in seeds && e.to in seeds) {
        const n = e.n || 0; seeds[e.from] -= n * LAB.swapRate; seeds[e.to] += n; if (e.day === today) swapsToday += n;
      } else if (e.type === 'gift_thanks') thanked.add(e.gift);
    }
    // 课堂给的灵感、万能碎片（不占实验室每天的灵感上限）
    let inspClass = 0;
    for (const l of lessons) { insp += l.insp || 0; wild += l.wild || 0; if (l.day === today) inspClass += l.insp || 0; }
    insp += lvGain.insp; wild += lvGain.wild; // 等级奖励（不占每天的灵感上限）
    // 别人谢我：我拿回种子
    const thanksIn = allLive.filter((e) => e.type === 'gift_thanks' && e.to === kid && kidOf(e) !== kid);
    for (const e of thanksIn) if (e.seed in seeds) seeds[e.seed] += e.n || 0;
    // 知道的配方：一开始就知道的 + 自己试出来的 + 融合过的
    const known = new Set([...KNOWN_FUSIONS, ...found, ...fused]);
    const mystery = mys && FUSIONS.some((f) => f.result === mys.r) ? { ...mys, done: mysDone.has(wk) } : null;
    return { tried, found, known, hints, thanked, thanksIn, insp: Math.max(0, insp), inspToday, inspClass, swapsToday, grown, wild: Math.max(0, wild), fails, mystery, shiny, shinyMiss };
  }, () => ({ tried: new Set(), found: new Set(), known: new Set([...KNOWN_FUSIONS, ...fused]), hints: {}, thanked: new Set(), thanksIn: [], insp: 0, inspToday: 0, inspClass: 0, swapsToday: 0, grown: new Set(), wild: 0, fails: 0, mystery: null, shiny: new Set(), shinyMiss: {} }));
  // 心愿：每个孩子最近一次设的
  const seedWishes = {};
  for (const e of allLive) if (e.type === 'seed_wish') seedWishes[kidOf(e)] = e.seed ? { seed: e.seed, note: e.note || '', ts: e.ts } : null;
  // 地下城：主角经验、背包、穿戴、强化、强化石、出战跟班、钥匙、通关和爬塔记录
  // 花园棋局：段位分、最好成绩、这周最好、合成过几次 3 星、今天下了几局（用学习钥匙）
  // ghost：每一回合最近一次留下的阵容（兄弟拿去当对手）
  const chess = part('花园棋局', () => {
    const ws = weekStart(today);
    let rankPts = 0; let best = 0; let weekBest = 0; let star3 = 0;
    for (const e of chessEvents) {
      rankPts += e.rank || 0; best = Math.max(best, e.wins || 0); star3 += e.star3 || 0;
      if (e.day >= ws) weekBest = Math.max(weekBest, e.wins || 0);
    }
    const ghost = [];
    for (let r = 0; r < CH.rounds; r++) ghost[r] = [...chessEvents].reverse().find((e) => e.boards?.[r]?.u?.length)?.boards[r] || null;
    return { games: chessEvents.length, recent: chessEvents.slice(-5).reverse(), best, weekBest, rankPts, rank: rankOf(rankPts), star3,
      today: chessEvents.filter((e) => e.day === today).length, ghost };
  }, () => ({ games: 0, recent: [], best: 0, weekBest: 0, rankPts: 0, rank: rankOf(0), star3: 0, today: 0, ghost: Array(CH.rounds).fill(null) }));
  const dg = part('地下城', () => {
    const items = new Map(); const plus = {}; const forge = {}; const equip = {}; let stones = 0; let xp = 0; let team = [];
    const clears = {}; const exGot = new Set(); let towerBest = 0; let towerWeek = 0; let started = false; let look = 'boy'; let tree = { lv: {}, slots: [] };
    const ws = weekStart(today);
    const runsToday = dgEvents.filter((e) => e.type === 'dg_run' && e.day === today).length;
    for (const e of dgEvents) {
      if (e.type === 'dg_start') { started = true; for (const it of e.items || []) items.set(it.id, it); for (const it of e.items || []) equip[it.slot] ||= it; }
      else if (e.type === 'dg_run') {
        xp += e.xp || 0; stones += e.stones || 0;
        for (const it of e.items || []) { items.set(it.id, it); if (it.ex) exGot.add(it.ex); }
        for (const id of e.salvaged || []) items.delete(id); // 背包满了自动分解的
        if (e.mode === 'dungeon' && e.cleared) clears[e.theme] = (clears[e.theme] || 0) + 1;
        if (e.mode === 'tower') { towerBest = Math.max(towerBest, e.reached || 0); if (e.day >= ws) towerWeek = Math.max(towerWeek, e.reached || 0); }
      } else if (e.type === 'dg_equip') { const it = e.item ? items.get(e.item) : null; if (it || !e.item) equip[e.slot] = it || null; }
      else if (e.type === 'dg_enhance') {
        stones -= e.stones || 0;
        const it = items.get(e.item);
        if (e.ok && it) {
          plus[it.id] = Math.max(plus[it.id] || 0, e.to || 0);
          // 主属性跟装备走，部位能力记住历史最高强化，换装、分解都不丢。
          forge[it.slot] = Math.max(forge[it.slot] || 0, e.to || 0);
        }
      }
      else if (e.type === 'dg_salvage') { stones += e.stones || 0; for (const id of e.items || []) { items.delete(id); for (const k of Object.keys(equip)) if (equip[k]?.id === id) equip[k] = null; } }
      else if (e.type === 'dg_token') { stones -= e.stones || 0; if (e.item) items.set(e.item.id, e.item); }
      else if (e.type === 'dg_team') team = e.keys || [];
      else if (e.type === 'dg_look') look = e.look === 'girl' ? 'girl' : 'boy';
      else if (e.type === 'dg_tree') tree = { lv: e.lv || {}, slots: e.slots || [] };
    }
    for (const k of Object.keys(equip)) if (equip[k] && !items.has(equip[k].id)) equip[k] = null;
    const hero = heroLevel(xp);
    // 同时穿着的套装件数
    const setOn = {};
    for (const it of Object.values(equip)) if (it?.set) setOn[it.set] = (setOn[it.set] || 0) + 1;
    // 档案里选了性别，主角形象就跟着性别走（以前的「换形象」只在没选性别时还算数）
    const gd = genderOf(kid); if (gd) look = gd;
    stones += lvGain.stones; // 等级奖励
    return { started, items, equip, plus, forge, stones: Math.max(0, stones), xp, hero, team, look, clears, exGot, towerBest, towerWeek, runsToday, tree,
      maxPlus: Math.max(0, ...Object.values(plus)), fullSet: Object.entries(setOn).some(([k, n]) => SETS[k] && n >= SETS[k].slots.length) };
  }, () => ({ started: false, items: new Map(), equip: {}, plus: {}, forge: {}, stones: 0, xp: 0, hero: heroLevel(0), team: [], look: genderOf(kid) || 'boy', clears: {}, exGot: new Set(), towerBest: 0, towerWeek: 0, runsToday: 0, tree: { lv: {}, slots: [] }, maxPlus: 0, fullSet: false }));
  // 公共怪物库的图鉴（收藏页）：地下城、爬塔、棋局、每日对战里遇到过的小怪 / Boss，打倒过的 Boss
  const monsterDex = part('怪物图鉴', () => {
    const seen = new Set(); const bossSeen = new Set(); const bossDown = new Set(); const kills = {};
    // 12-13：老记录没写碰到了哪些怪，按主题算见过（只算每个主题原来的 2 种）；新记录带 mk（每种打倒几只），按这个算
    const themeMobs = (i) => (THEMES[i]?.base || THEMES[i]?.mobs || []).forEach(([, img]) => seen.add(img.split('/').pop().replace(/^mob_/, '').replace(/\.webp$/, '')));
    for (const e of [...dgEvents, ...chessEvents, ...battles]) for (const [k, n] of Object.entries(e.mk || {})) { seen.add(k); kills[k] = (kills[k] || 0) + n; }
    for (const e of dgEvents) {
      if (e.type !== 'dg_run') continue;
      if (e.mode === 'dungeon') {
        const i = THEMES.findIndex((t) => t.key === e.theme); if (i >= 0) themeMobs(i);
        if (e.cleared) { bossSeen.add(e.theme); bossDown.add(e.theme); }
      } else if (e.mode === 'tower' && e.reached > 0) {
        for (let i = 0; i <= towerThemeIdx(e.reached); i++) themeMobs(i);
        for (let f = 10; f <= Math.min(e.reached, 100000); f += 10) { const k = THEMES[towerThemeIdx(f)].key; bossSeen.add(k); bossDown.add(k); }
      }
    }
    for (const e of chessEvents) {
      const r = e.rounds || 0;
      for (let k = 1; k <= Math.min(r, CH.rounds); k += 2) themeMobs(chessThemeIdx(k));
      if (r >= CH.rounds) bossSeen.add(THEMES[THEMES.length - 1].key);
    }
    for (const e of battles) for (const k of e.looks || []) {
      if (k.startsWith('boss:')) { const b = k.slice(5); bossSeen.add(b); if ((e.wave || 0) >= 5) bossDown.add(b); } else seen.add(k);
    }
    return { seen, bossSeen, bossDown, kills };
  }, () => ({ seen: new Set(), bossSeen: new Set(), bossDown: new Set(), kills: {} }));
  const piggy = bank.end(today);
  // 觉醒花种子；派遣带回种子
  for (const e of awakenEvents) for (const k of SEED_TYPES) seeds[k] -= e.seeds || 0;
  for (const c of expClaims.values()) for (const [k, n] of Object.entries(c.seeds || {})) if (k in seeds) seeds[k] += n;
  if (testAll) for (const k of SEED_TYPES) seeds[k] += 99;
  for (const k of SEED_TYPES) seeds[k] = Math.max(0, seeds[k]);
  const lv = levelInfo(totalEarned);
  const confessions = zombies.filter((z) => z.confessed && !z.talk).length;

  const stats = {
    tasksDone: earnings.length, exchanges, plansDone, streak, bestStreak, jackTotal, squatTotal,
    bestOutdoorWeek, counts, choreTotal, bestClean, confessions, redeems: redeemed.size,
    level: lv.level, dexRatio: 0, calcHits: battles.reduce((a, b) => a + (b.calc || 0), 0), // 口算炮打中几次（解锁炮台皮肤，12-13）
    familyTotal: earnings.filter((e) => e.cat === 'family').length,
    studyTotal: earnings.filter((e) => e.cat === 'study').length,
    starsTotal: Object.values(stars).reduce((a, b) => a + b, 0), maxStar: Math.max(0, ...Object.values(stars)),
    awakenedN: awakened.size, expeditionsDone: expClaims.size, maxKills: Math.max(0, ...Object.values(cardKills)),
    moneyYuan: events.filter((e) => e.type === 'spend' && e.kind === 'money').reduce((a, e) => a + (e.yuan || 0), 0),
    piggyBal: piggy.total, piggyInterest: piggy.interest, bankTakes: piggy.takes, bankAgain: piggy.again, purseBuys: events.filter((e) => e.type === 'purse' && e.goal && purseOut.has(e.id)).length,
    dgThemes: Object.keys(dg.clears).length, towerBest: dg.towerBest, dgFullSet: dg.fullSet ? 1 : 0, dgMaxPlus: dg.maxPlus,
    // 12-24 新勋章：地下城一局打倒几只 / 几个祝福 / 没挨打赢 Boss；行动撤出几次、带出过大红（ITEMS 里 q 是 5 的三件）、绝密撤出
    ...part('地下城和花园行动的勋章', () => { const runs = dgEvents.filter((e) => e.type === 'dg_run' && e.mode === 'dungeon'); const out = lessons.filter((l) => l.raid && l.why === 'ok' && !l.free); const most = (l, f) => Math.max(0, ...l.map(f));
      return { dgKills: most(runs, (e) => e.kills || Object.values(e.mk || {}).reduce((a, n) => a + n, 0)), dgBless: most(runs, (e) => e.bless || 0), dgNohit: dgEvents.some((e) => e.nohit) ? 1 : 0, dgBosses: THEMES.filter((t) => monsterDex.bossDown.has(t.key)).length,
        rdOut: out.length, rdRed: out.some((l) => (l.keep || []).some((k) => /^(star|egg|cup)$/.test(k))) ? 1 : 0, rdTop: out.some((l) => l.lv === 2) ? 1 : 0 }; }, () => ({ dgKills: 0, dgBless: 0, dgNohit: 0, dgBosses: 0, rdOut: 0, rdRed: 0, rdTop: 0 })),
    // 小游戏屋的勋章：解锁几个（mg:open 由 play/rules.js 的 markOpen 记）、过了几关、最远到第几关、玩过几样、赢过几种棋、赢过最厉害的没有、两个人下了几盘
    ...part('小游戏屋的勋章', () => { const mg = events.filter((e) => e.type === 'rdup' && String(e.key || '').startsWith('mg:')).map((e) => { const p = String(e.key).split(':'); return [p[0], p[1], p[2] || '', e]; }).filter((x) => x[2]) /* 少了游戏名的（mg:end）不算 */; const end = mg.filter((x) => x[1] === 'end').map(([, , g, e]) => ({ g, lv: toNum(e.lv), win: e.win, two: e.two, b: e.b, star: e.star, chess: /^(xq|go|five|jungle)$/.test(g) })); const win = end.filter((x) => x.win && !(x.two && x.chess)); const lv = win.filter((x) => !x.chess); const kinds = (l) => new Set(l.map((x) => x.g)).size;
      return { mgOpen: new Set(mg.filter((x) => x[1] === 'open').map((x) => x[2])).size, mgLv: new Set(lv.map((x) => `${x.g}${x.lv}`)).size, mgTop: Math.max(0, ...lv.map((x) => x.lv)), mgKind: kinds(lv), mgChess: kinds(win.filter((x) => x.chess)), mgKing: win.some((x) => x.chess && x.lv >= 5) ? 1 : 0, mgTwo: end.filter((x) => x.two && x.chess).length, mgMoto: win.some((x) => x.g === 'moto' && x.lv % 5 === 0) ? 1 : 0, mgRace: new Set(win.filter((x) => x.g === 'race' && x.lv % 5 === 0).map((x) => x.lv)).size, mgDuo: new Set(win.filter((x) => x.g === 'duo' && x.two).map((x) => x.lv)).size, mgBrg: new Set(win.filter((x) => x.b).map((x) => x.lv)).size, mgBrg3: new Set(win.filter((x) => x.b && x.star === 3).map((x) => x.lv)).size }; }, () => ({ mgOpen: 0, mgLv: 0, mgTop: 0, mgKind: 0, mgChess: 0, mgKing: 0, mgTwo: 0, mgMoto: 0, mgRace: 0, mgDuo: 0, mgBrg: 0, mgBrg3: 0 })),
    chessGames: chess.games, chessBest: chess.best, chessStar3: chess.star3, chessRank: chess.rank.i,
    // 数学小课堂：答对 3 题以上的单元算学完；一共答对多少题
    mathUnits: new Set(lessons.filter((l) => l.correct >= 3 && !l.review && !l.sprint && !l.side && !l.raid && !l.cls && !l.paper).map((l) => l.unit)).size, mathRight: lessons.reduce((a, l) => a + (l.cls || l.curio ? 0 : l.correct || 0), 0),
    // 学过几个难点、改对几道错题、几组全对、最长连续几天练数学
    mathGuides: mguides.size, mathFix: mfixed.size,
    // 本年级数学通关（2026-12-08 起按档案年级，不再写死四年级）：这一年级答对 3 题以上的数学单元有几个、一共几个
    ...part('本年级数学', () => { const g = gradeNum(kid); const ids = new Set(lessons.filter((l) => l.correct >= 3 && !l.review && !l.sprint && !l.cls && new RegExp(`^${g || 4}[ab]\\d+$`).test(l.unit)).map((l) => l.unit)); return { mathGradeUnits: ids.size, mathGradeGoal: MATH_UNITS_BY_GRADE[g || 4] }; }, () => ({ mathGradeUnits: 0, mathGradeGoal: MATH_UNITS_BY_GRADE[gradeNum(kid) || 4] })), mathPerfect: lessons.filter((l) => !l.cls && !l.curio && l.total >= 5 && l.correct >= l.total).length,
    mathStreak: part('连续几天练数学', () => { const days = [...new Set(lessons.map((l) => l.day))].sort(); let best = 0; let run = 0; let prev = null; for (const dd of days) { run = prev && (Date.parse(dd) - Date.parse(prev)) === 86400000 ? run + 1 : 1; best = Math.max(best, run); prev = dd; } return best; }, () => 0),
    skillsLearned: earnings.filter((e) => e.cat === 'skill').length,
    kindTotal: earnings.filter((e) => e.cat === 'character').length,
    hobbyTotal: earnings.filter((e) => e.cat === 'hobby').length,
    selfControl: earnings.filter((e) => e.cat === 'screen').length,
    surprises: earnings.filter((e) => e.surprise).length,
    sportTotals,
    ballMinutes: ['badminton', 'basketball', 'football', 'pingpong', 'tennis'].reduce((a, k) => a + (sportTotals[k] || 0), 0),
    sportKinds: Object.values(sportTotals).filter((v) => v > 0).length,
    activated: activated.size, skinsOwned: skinsOwned.size, cskins: cskins.size,
    // 怪物图鉴：打过的关卡里出现过几种冒险怪物、打倒了几个冒险 Boss
    zAdvSeen: new Set(LEVELS.filter((l) => l.id in adv).flatMap((l) => l.waves.map(([t]) => t))).size,
    zBossDown: LEVELS.filter((l) => l.boss && adv[l.id] > 0).length,
    // 每个皮肤主题、每个旧系列集齐了几件
    collected: skinsEver,
    seriesProgress: part('皮肤集了几件', () => {
      const all = allSkins().filter((sk) => !sk.off); const n = (l) => [l.filter((sk) => skinsEver.has(sk.key)).length, l.length];
      return Object.fromEntries([...SKIN_SERIES.map((se) => [se.key, n(all.filter((sk) => sk.old && sk.series === se.key))]), ...Object.keys(SKIN_THEMES).map((t) => [`th_${t}`, n(all.filter((sk) => sk.theme === t))])]);
    }, () => Object.fromEntries([...SKIN_SERIES.map((se) => [se.key, [0, 0]]), ...Object.keys(SKIN_THEMES).map((t) => [`th_${t}`, [0, 0]])])),
    bossesDefeated, bigBossDefeated: bosses.some((b) => b.defeated && b.key === 'big'), graduations: graduated.size,
    armsTotal, advCleared: Object.values(adv).filter((x) => x > 0).length, advStars: Object.values(adv).reduce((a, b) => a + b, 0),
    worldCleared: Object.fromEntries(WORLDS.map((w) => [w.key, LEVELS.filter((l) => l.world === w.key).every((l) => adv[l.id] > 0)])),
    maxPlantLevel: Math.max(1, ...Object.values(plantLevels)),
    // 「夜袭胜利」的勋章：旧夜袭的胜利 + 每日对战通关都算
    raidsWon: raids.filter((r) => r.won).length + battles.filter((b) => b.won).length,
    battlesWon: battles.filter((b) => b.won).length, bestWave: Math.max(0, ...battles.map((b) => b.wave || 0)),
    // 每日对战勋章（data.js 的 bt_*）
    battlesPlayed: battles.length,
    nightWins: battles.filter((b) => b.won && b.night).length,
    dualWins: battles.filter((b) => b.won && BATTLE_MAPS[b.map]?.dual).length,
    mapsWon: new Set(battles.filter((b) => b.won && BATTLE_MAPS[b.map]).map((b) => b.map)).size,
    mushroomWins: battles.filter((b) => b.won && b.map === 'mushroom').length,
    bestWinDays: bestRun([...new Set(battles.filter((b) => b.won).map((b) => b.day))].sort()),
    bondsSeen: new Set(battles.flatMap((b) => b.bonds || [])).size,
    coopWins: battles.filter((b) => b.coop && b.won && !b.solo).length,
    giftsSent: giftsOut.length, giftSeedsSent: giftsOut.reduce((a, g) => a + (g.n || 0), 0), giftsReceived: giftsIn.length, coopBosses: bosses.filter((b) => b.defeated && b.coop).length,
    totalEarned, fusions: fused.size, legendFused: [...fused].some((k) => PLANTS[k]?.rarity === '传说'), cardsReceived: cards.length,
  };
  const unlockedPlants = new Set(['pea']); // 弹弓小豆是初始植物，人人都有
  for (const e of earnings) unlockedPlants.add(CATEGORIES[e.cat]?.plant || 'nut');
  for (const b of bosses) if (b.defeated) unlockedPlants.add(b.def.plant);
  // 圣诞袜：活动这几天里作业全写完或今日计划达成的日子
  const xmas = [...new Set([...hwDays, ...planDays])].filter((x) => x >= XMAS.from && x <= XMAS.to).sort();
  if (xmas.length >= XMAS.need) unlockedPlants.add(XMAS.plant);
  for (const k of fused) unlockedPlants.add(k);
  for (const k of lab.grown) unlockedPlants.add(k);
  for (const b of BADGES) if (b.plant && b.key !== 'dex100' && b.check(stats)) unlockedPlants.add(b.plant);
  // 小游戏：每个游戏玩了几局、过到第几关 → 送游戏限定植物（两个人下、没过关的局也算局数）
  const mg = { go: {}, lv: {}, all: 0, got: new Set() }; // got：真的玩出来的那几株（试玩账号全解锁时，进度条照样按这个算）
  for (const e of events) { if (e.type !== 'rdup' || !/^mg:(go|end):./.test(String(e.key || ''))) continue; const [, act, g] = e.key.split(':'); if (!g) continue; if (act === 'go') { mg.go[g] = (mg.go[g] || 0) + 1; mg.all++; } else if (e.win && (!e.two || g === 'duo')) mg.lv[g] = Math.max(mg.lv[g] || 0, toNum(e.lv)); }
  for (const g of GAME_PLANTS) if ((g.lv && (mg.lv[g.game] || 0) >= g.lv) || (g.n && (g.game === 'all' ? mg.all : mg.go[g.game] || 0) >= g.n)) { mg.got.add(g.key); unlockedPlants.add(g.key); }
  if (unlockedPlants.has('gp_all') || testAll) awakened.add('gp_all'); // 1000 局的那株拿到就是觉醒的
  for (const g of GAME_PLANTS) if (!g.second && unlockedPlants.has(g.key)) { const n = Math.max(0, Math.floor((mg.lv[g.game] || 0) / GP_SHARD.every) - Math.floor(g.lv / GP_SHARD.every)) * GP_SHARD.n; if (n) shards[g.key] = (shards[g.key] || 0) + n; }
  const dexPool = Object.keys(PLANTS).filter((k) => k !== 'crown' && k !== XMAS.plant && !HIDDEN.has(k) && !PLANTS[k].gp); // 隐藏植物、游戏限定、过了日子就拿不到的圣诞限定不算进图鉴百分比（不然以前拿到的图鉴勋章会掉）
  stats.dexRatio = dexPool.filter((k) => unlockedPlants.has(k)).length / dexPool.length;
  const badges = badgeList(true).filter((b) => b.check(stats)).map((b) => b.key);
  if (badges.includes('dex100')) unlockedPlants.add('crown');
  if (testAll) for (const k of Object.keys(PLANTS)) unlockedPlants.add(k);

  const isToday = (e) => e.day === today;
  const todayCount = (key) => events.filter((e) =>
    (e.type === 'task' || e.type === 'exercise') && e.key === key && isToday(e) && !rejected(e)).length;
  // 按任务频率算「这个周期」做了几次：每天 / 本周 / 一次性（全部）
  const thisWeek = weekStart(today);
  const periodCount = (t) => {
    const freq = t.freq || 'day';
    if (freq === 'day') return todayCount(t.key);
    return events.filter((e) => e.type === 'task' && e.key === t.key && !rejected(e) && (freq === 'once' || e.day >= thisWeek)).length;
  };

  // 作业门槛：今天作业全部写完（或标了休息日），游戏上限才全部打开
  const restToday = restDays.has(today);
  const gateOpen = hwDays.has(today) || restToday;
  // 草坪上没赶走的捣蛋虫（自己坦白的不算）：每只让今天的游戏上限少几分钟（2.33：后果只有扣阳光和这一样，不再锁商店、不让对战变难、Boss 不回血）
  for (const z of zombies) z.reply = replies.get(z.id) || null;
  const badZombies = zombies.filter((z) => !z.redeemedBy && !z.expired && !z.confessed);
  // 每天最多减 zombieCutMax 分钟：来了几只都一样，避免一次犯错就把一天全部扣光
  const zombieCut = Math.min(gateOpen ? s.dailyCap : Math.min(s.preGateCap, s.dailyCap), badZombies.length * Math.max(0, Number(s.zombieCapCut) || 0), Math.max(0, Number(s.zombieCutMax ?? 20)));
  const capToday = Math.max(0, (gateOpen ? s.dailyCap : Math.min(s.preGateCap, s.dailyCap)) - zombieCut);

  // 最近 7 天：鼓励 vs 捣蛋虫
  const ratioStart = addDays(today, -6);
  const weekPositive = earnings.filter((e) => e.day >= ratioStart).length + cards.filter((c) => c.day >= ratioStart).length;
  const weekZombies = zombies.filter((z) => z.day >= ratioStart && !z.confessed).length;

  const todayPlan = plans.get(today) || null;

  const out = {
    day: today,
    balance, totalEarned, ledger, shop, pending, rejections, counts, jackTotal, squatTotal,
    streak, bestStreak, streakBy, beans, frozenDays, xmas, cleanDays, todayMinutes, todayPenalty,
    gateOpen, restToday, capToday, minutesLeft: Math.max(0, capToday - todayMinutes), zombieCut, badZombies,
    todayEarnings: earnings.filter(isToday),
    todayEarned: ledger.filter((e) => e.day === today && e.delta > 0).reduce((a, e) => a + e.delta, 0),
    activeZombies: zombies.filter((z) => !z.redeemedBy && !z.expired),
    zombies, cards, badges, unlockedPlants, level: lv, todayCount, events, undoOf, verdict,
    todayPlan, periodCount, surpriseKey: surpriseKeyFor(today, kid), kid, giftsIn, giftsOut, giftedToday, lab, seedWishes,
    todayPlanDone: !!todayPlan?.keys?.length && !!doneByDay.get(today) && todayPlan.keys.every((k) => doneByDay.get(today).has(k)),
    plansDone, stats, weekPositive, weekZombies,
    wishes: [...wishes.values()], openWishes: [...wishes.values()].filter((w) => w.status === 'pending' || w.status === 'priced'),
    boss, bosses, bossesDefeated, dayStats, restDays, team,
    graduated, gradStatus, gradEligible, habitStreak, earnings,
    growth: events.filter((e) => e.type === 'growth'),
    seeds, fused,
    sportTotals, sportPB, todaySportSun, skinsOwned, cskins, activated,
    pools, coupons, couponsWaiting: coupons.filter((c) => !c.delivered),
    adv, armsTotal, moves2, plantLevels, raids, works, trophy,
    advStars: Object.values(adv).reduce((a, b) => a + b, 0),
    testAll,
    worldUnlocked: (wk) => testAll || (Object.values(adv).reduce((a, b) => a + b, 0)) >= (WORLDS.find((w) => w.key === wk)?.needStars || 0),
    advMode,
    // 12-24 用户定：五张地图的普通全部打完才开困难，困难全部打完才开噩梦（以前是一张地图一张地图算，噩梦还要全三星）；打过的进度都留着
    advModeOpen: (wk, mode = 'normal') => {
      if (mode === 'normal' || testAll) return true;
      return mode === 'hard' ? LEVELS.every((l) => adv[l.id] > 0) : mode === 'nm' ? LEVELS.every((l) => adv[l.id] > 0 && advMode.hard[l.id] > 0) : false;
    },
    advUnlocked: (id, mode = 'normal') => {
      const i = LEVELS.findIndex((l) => l.id === id);
      if (i < 0) return false;
      if (testAll) return true;
      const lvDef = LEVELS[i];
      const starsNow = Object.values(adv).reduce((a, b) => a + b, 0);
      if (starsNow < (WORLDS.find((w) => w.key === lvDef.world)?.needStars || 0)) return false;
      const book = mode === 'normal' ? adv : advMode[mode];
      if (!book) return false;
      if (mode === 'hard' ? !LEVELS.every((l) => adv[l.id] > 0) : mode === 'nm' && !LEVELS.every((l) => adv[l.id] > 0 && advMode.hard[l.id] > 0)) return false;
      return lvDef.n === 1 || book[LEVELS[i - 1].id] > 0;
    },
    raidToday: raids.find((r) => r.day === today) || null,
    battles, battlesToday: battles.filter((b) => b.day === today), shards, mg,
    stars, talents, awakened, cardKills, cardMvp, piggy, purse, dg,
    // 数学小课堂：每个单元最好几颗星、练了几组、答了几题对几题；错题本（还没改对的，新的在前）；今天有奖励的还剩几组
    lessons, gquizzes, arenas, mbossHits,
    studyWrongWeek: part('这周错了几题', () => { const ws = weekStart(today); return [...lessons, ...gquizzes].filter((l) => l.day >= ws).reduce((a, l) => a + (l.wrong || []).length, 0); }, () => 0),
    math: part('课堂进度', () => {
      // units：每个单元 best 最好几星、sets 练了几组、right / total 答对率、last 上次练（或复习）是哪天、due 该复习了
      // 2026-12-08 复习看对错：一个单元每天答的题合起来算正确率，≥ 80% 间隔往后推一档，< 60% 退回 1 天，中间不动
      // recent：最近两次练这个单元的正确率（按水平出题用：level 1 多出难题，-1 多出基础题）
      const units = {}; const daily = {};
      const touch = (id, day, r, t) => {
        const u = (units[id] ||= { sets: 0, right: 0, total: 0, best: 0, last: '', times: 0, step: -1, recent: [] });
        u.right += r; u.total += t; if (day > u.last) u.last = day;
        const x = ((daily[id] ||= {})[day] ||= [0, 0]); x[0] += r; x[1] += t;
        return u;
      };
      for (const l of studyLog) {
        if (l.type === 'gquiz' || l.review || l.raid || l.paper) {
          for (const [id, rt] of Object.entries(l.ru || {})) {
            const u = touch(id, l.day, rt[0] || 0, rt[1] || 0);
            if (u.lesson && l.check?.id === u.lesson) u.check = l.check.result;
            if (u.lesson && l.recall?.[u.lesson]) u.recall = l.recall[u.lesson];
          }
          continue;
        }
        if (l.sprint || l.side) continue; // 口算冲刺、擂台、错题大王不算哪个单元的
        // 小节课的折算分只管奖励。不会因为看过讲解而提高正确率、延后复习或拿星。
        if (l.cls) {
          const u = touch(l.unit, l.day, 0, 0);
          u.lesson = l.cls; u.lessonDay = l.day; u.independent = l.independent; u.check = null; u.recall = null;
          continue;
        }
        const u = touch(l.unit, l.day, l.correct || 0, l.total || 0);
        u.sets++; u.recent = [...u.recent.slice(-1), l.total ? l.correct / l.total : 0];
        u.best = Math.max(u.best, l.correct >= 5 ? 3 : l.correct >= 4 ? 2 : l.correct >= 3 ? 1 : 0);
      }
      for (const [id, u] of Object.entries(units)) {
        for (const dd of Object.keys(daily[id]).sort()) {
          const [r, t] = daily[id][dd]; if (!t) continue;
          u.times++;
          const acc = r / t;
          u.step = acc >= 0.8 ? Math.min(LESSON.gaps.length - 1, u.step + 1) : acc < 0.6 ? 0 : Math.max(0, u.step);
        }
        u.level = u.recent.length && u.recent.every((a) => a >= 0.9) ? 1 : u.recent.length && u.recent[u.recent.length - 1] < 0.6 ? -1 : 0;
      }
      const due = [];
      for (const [id, u] of Object.entries(units)) {
        const gap = LESSON.gaps[Math.max(0, u.step)];
        u.over = u.last ? daysBetween(u.last, today) - gap : -1;
        // 中间玩过游戏或做了普通练习，仍保留上一节课的隔天换题。
        u.recallDue = !!u.lessonDay && !u.recall && daysBetween(u.lessonDay, today) >= 1;
        if (u.recallDue) u.over = Math.max(u.over, daysBetween(u.lessonDay, today) - 1); // 过了该复习的日子几天（≥ 0 就是该复习了）
        u.due = u.over >= 0;
        if (u.due) due.push(id);
      }
      due.sort((a, b) => units[b].over - units[a].over);
      // 错题本：课堂和游戏里做错的；fixes 已经在几个日子改对过（到 2 就划掉），fixedToday 今天改对过（今天先不再出）
      const mistakes = studyLog.flatMap((l) => (l.wrong || []).map((w, i) => ({ ...w, id: `${l.id}:${i}`, day: l.day, ...(l.type === 'gquiz' ? { src: l.src } : {}) })))
        .filter((w) => !mfixed.has(w.id)).reverse()
        .map((w) => { const f = fixLog[w.id]; return f && f.days.size ? { ...w, fixes: f.days.size, fixedToday: f.days.has(today) } : w; });
      const rewardedToday = lessons.filter((l) => l.day === today && !l.practice && !l.review && !l.side && !l.raid).length;
      const raidToday = lessons.some((l) => l.day === today && l.raid && !l.practice);
      const reviewToday = lessons.some((l) => l.day === today && l.review && !l.practice);
      const sprintBest = lessons.reduce((a, l) => (l.sprint ? Math.max(a, l.n || 0) : a), 0);
      return { units, due, mistakes, rewardedToday, reviewToday, raidToday, sprintBest, leftToday: Math.max(0, LESSON.perDay - rewardedToday), guides: mguides };
    }, () => ({ units: {}, due: [], mistakes: [], rewardedToday: 0, reviewToday: false, raidToday: false, sprintBest: 0, leftToday: LESSON.perDay, guides: mguides })),
    quizToday: quizzes.some((q) => q.day === today && q.correct >= 3),
    keysLeft: Math.max(0, (testAll ? 99 : 0) + earnings.filter((e) => e.day === today && e.cat === 'study').length * KEYS.perStudy + (earnings.some((e) => e.day === today && e.key === 'hw_all') ? KEYS.hwBonus : 0) - dg.runsToday - chess.today),
    chess,
    monsterDex,
    // 学习钥匙：今天的学习任务（含数学小课堂）每个 1 把，作业全部写完再多 2 把
    papers: part('试卷', () => papersOf(events), () => []),
    asks: events.filter((e) => e.type === 'ask'),
    plays: events.filter((e) => e.type === 'play'),
    // 最近 14 天做得最多的任务（任务页「常做的」）
    freqTasks: part('常做的任务', () => { const from = addDays(today, -14); const c = {}; for (const e of earnings) if (e.day >= from && e.key) c[e.key] = (c[e.key] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k]) => k); }, () => []),
    keysToday: earnings.filter((e) => e.day === today && e.cat === 'study').length * KEYS.perStudy + (earnings.some((e) => e.day === today && e.key === 'hw_all') ? KEYS.hwBonus : 0),
    // 派遣：还没领的（在路上 / 已经回来）；今天派了几次；哪些卡还在外面
    expeditions: expeditions.filter((e) => !expClaims.has(e.id)).map((e) => ({ ...e, back: Date.now() >= e.end })),
    expToday: expeditions.filter((e) => e.day === today).length, expSunToday, // 今天派遣已经拿了几点阳光
    awayCards: new Set(expeditions.filter((e) => !expClaims.has(e.id)).flatMap((e) => e.keys || [])),
    titles: TITLES.filter((t) => t.test(stats)).map((t) => t.key),
    frames: [...FRAMES.filter((f) => badges.length >= f.need).map((f) => f.key), ...LV_FRAMES.filter((f) => lv.level >= f.lv).map((f) => f.key),
      ...ACH_FRAMES.filter((f) => f.test(stats)).map((f) => f.key), ...(nearBirthday(profile(kid)?.birthday, today) ? ['birthday'] : [])],
    lvClaimed: lvGain.max, lvRewards: lvGain.list,
    familyNight: s.familyNight >= 0 && new Date().getDay() === Number(s.familyNight),
  };
  return out;
}

// ---------- 同步（PC 数据中心） ----------

let syncTimer = null;
let resync = false;
let syncStatus = { online: false, lastSync: Number(safeGet(LS_SYNC)) || 0, syncing: false, error: null, skew: 0, needKey: false, firstSync: null, shut: null, until: 0 };

// ---- 第一次连上数据中心 ----
// 这台设备从没同步成功过、本机却已经有数据（比如服务器连不上时在手机上建的测试档案）：
// 直接合并会把本机记录永久加进家里的数据，档案、家长密码也可能被本机较新的那份顶掉。
// 所以这时只拉不推：先拿到服务器上的数据，家里已经有数据就停下来，让家长选（useServerData / mergeLocalData）。
let firstSyncRemote = null; let newFam = '';
let allowMergeLocal = false;
// 换成了另一家的密钥：本机的记录是原来那家的，绝不合过去。只拿那一家的来，让家长选「换成这一家」或者把密钥换回去
let otherFam = false;

function hasData(s) {
  return !!s && (!!s.profile || (s.events || []).length > 0 || Object.keys(s.kids || {}).length > 0);
}
function kidNames(s) {
  const map = { ...(s.kids || {}) };
  if (s.profile) map[FIRST_KID] = mergeProfile(s.profile, map[FIRST_KID]);
  return Object.values(map).filter((p) => p && !p.deleted && p.nickname).map((p) => p.nickname);
}
// 这台设备上有没同步过的数据（界面上用来决定要不要主动请家长输密钥）
export function hasUnsyncedLocal() {
  return !NO_SYNC && !(Number(safeGet(LS_SYNC)) > 0) && hasData(state);
}

// 用服务器上的数据，本机原来的数据不要了（另存一份在本机，选错了还能找回）
export function useServerData() {
  if (!firstSyncRemote) return false;
  const old = state;
  safeSet(`${NS}-before-first-sync`, JSON.stringify({ at: Date.now(), device: deviceId, state: old }));
  state = mergeState(emptyState(), firstSyncRemote);
  firstSyncRemote = null;
  // 本机记的「上次谁在玩 / 固定给谁用 / 看过哪些庆祝」都是旧数据的，清掉（庆祝记录为空时会按现有数据重新起算，不会补弹）
  const ids = new Set([FIRST_KID, ...Object.keys(old.kids || {}), ...Object.keys(state.kids || {})]);
  for (const id of ids) safeSet(seenKey(id), '');
  safeSet(LS_KID, '');
  safeSet(LS_BIND, '');
  curKid = '';
  const now = Date.now();
  safeSet(LS_SYNC, String(now));
  if (otherFam) { otherFam = false; safeSet(LS_CURSOR, ''); safeSet(LS_FAM, newFam); confirmedIds.clear(); }
  persist();
  setSync({ online: true, needKey: false, error: null, firstSync: null, lastSync: now });
  notify();
  return true;
}

// 两份都要：本机记录合并进家里的数据
export function mergeLocalData() {
  allowMergeLocal = true;
  firstSyncRemote = null;
  setSync({ firstSync: null, error: null });
  return syncNow({ force: true });
}

// 家庭密钥：云服务器上要用，存在这台设备上；家里电脑没设密钥时不需要
export function getFamilyKey() {
  return safeGet(LS_FAMILY_KEY) || '';
}
export function setFamilyKey(k) {
  safeSet(LS_FAMILY_KEY, String(k || '').trim());
}
// 忘了家长密码（12-28）：输对家庭密钥就能重设。这台设备已经连上过、存着的密钥是对的，就和它比；不然去问服务器
// 返回 ok 对 | no 不对 | none 这个家没设密钥，没法验 | lock 错太多次 | net 没连上
export async function verifyFamilyKey(k) {
  k = String(k || '').trim(); if (!k) return 'no';
  const mine = getFamilyKey();
  if (mine && syncStatus.lastSync && !syncStatus.needKey) return k === mine ? 'ok' : 'no';
  if (NO_SYNC) return 'net';
  try {
    const res = await P.request('/api/paper/state', { method: 'GET', headers: { 'X-Family-Key': k }, timeout: 8000 });
    if (res.status === 429) return 'lock'; if (res.status !== 200) return 'no';
    return res.body.locked ? 'ok' : 'none';
  } catch { return 'net'; }
}
const syncListeners = new Set();

export function onSync(fn) { syncListeners.add(fn); }
export function getSyncStatus() { return { ...syncStatus, disabled: NO_SYNC }; }
function setSync(patch) {
  syncStatus = { ...syncStatus, ...('error' in patch ? { net: false } : {}), ...patch }; // net：这一次是没连上（不是密钥的事）
  for (const fn of syncListeners) fn(syncStatus);
}

// 没连上、密钥不对时给人看的一句话（12-30：以前断网会露出浏览器的英文；小程序里密钥填错只写「需要家庭密钥」）。先看是不是没网：上一次「要密钥」的记号还留着
export function syncWords() {
  const s = syncStatus; if (s.net) return s.error; if (s.shut) return s.shut;
  if (s.needKey) return /错太多次/.test(s.error || '') ? '错太多次了，请 15 分钟后再试' : getFamilyKey() ? '密钥不对，请再检查一下' : '需要家庭密钥';
  return s.error || '连不上，请检查网络';
}
const netWords = (m) => (/[一-鿿]/.test(m) ? m : /^HTTP/.test(m) ? '服务器出了点问题，过一会儿再试' : '连不上，请检查网络');

function scheduleSync() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, 1500);
}

// 服务器拒绝过的密钥（空字符串 = 没输密钥）：同一个密钥不再自动重试。
// 服务器把每次失败都算进这个网络的错误次数，错满 10 次整个网络锁 15 分钟，家里平板也会跟着同步不了；
// 换了密钥、或者家长点「连接 / 立即同步」（force）才再试
let rejectedKey = null;
let inflight = null;

export function syncNow({ force = false } = {}) {
  // 测试模式不同步；小程序开发版刚输完家庭密钥（force）时拷一份家里的数据
  if (NO_SYNC) return force === true && needSeed() ? testSeed() : Promise.resolve();
  if (inflight) {
    // 家长刚输完密钥时后台正好在同步：等它结束再用新密钥同步一次，结果才对得上
    if (force === true) return inflight.then(() => syncNow({ force: true }));
    resync = true;
    return inflight;
  }
  const key = getFamilyKey();
  if (force !== true && rejectedKey !== null && rejectedKey === key) return Promise.resolve();
  inflight = runSync(key).finally(() => {
    inflight = null;
    if (resync) { resync = false; scheduleSync(); }
  });
  return inflight;
}

// ---- 增量同步（2026-12-12 夜，性能）----
// 以前每次同步（改了东西 1.5 秒后、每分钟一次）都把整份数据传上去、整份拿回来。现在：
// · 服务器给每条记录编一个递增的号（sq），回给我们「编到第几号了」（cursor）和这一批号的批次（epoch，服务器从备份恢复时会换）
// · 上传只带服务器还没有的记录：没有 sq、这次打开以来也没传成功过的；下载只拿 cursor 之后的
// · 本机记的 cursor 要在数据写进存储以后才更新；对不上（批次换了、合并后条数和服务器不一样）就清掉 cursor，下一轮整份传一次、整份拿一次
// · 老服务器不认这些字段：照旧整份回来，照旧合并（上传的只是一部分也没关系，合并是取并集）
// 登录记录（服务器的 seen.js）：服务器说要记（回 see: 1）才带上这台设备的编号、系统、版本；没说之前只带 see: 0，编号都不生成
const LS_SEE = `${NS}-see`; let appVer = ''; export const setAppVer = (v) => { appVer = v; };
export const whoAmI = () => (safeGet(LS_SEE) === '1' ? { see: 1, dv: P.deviceId(), os: P.osName(), v: appVer } : { see: 0 });
const LS_CURSOR = `${NS}-sync-cursor`;
const confirmedIds = new Set(); // 这次打开以来已经传成功的记录（老服务器不回编号，靠它避免反复上传）
function readCursor() { try { const c = JSON.parse(safeGet(LS_CURSOR) || 'null'); return c && c.epoch && Number.isFinite(c.cursor) ? c : null; } catch { return null; } }

async function runSync(key) {
  setSync({ syncing: true });
  try {
    const pullOnly = otherFam || (hasUnsyncedLocal() && !allowMergeLocal);
    // 本机一条记录都没有时也当没有 cursor：整份拿
    const cur = pullOnly || !state.events.length ? null : readCursor();
    const sent = pullOnly ? [] : cur ? state.events.filter((e) => e && !e.sq && !confirmedIds.has(e.id)) : state.events;
    const payload = pullOnly ? emptyState() : { version: 1, profile: state.profile, kids: state.kids, settings: state.settings, events: sent };
    Object.assign(payload, { incr: 1, since: cur ? cur.cursor : 0, epoch: cur ? cur.epoch : '', fam: pullOnly ? '' : safeGet(LS_FAM) || '', ...whoAmI() });
    const res = await P.request('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Family-Key': key } : {}) },
      body: JSON.stringify(payload),
      timeout: 8000,
    });
    if (res.status === 401 || res.status === 429) {
      const body = res.body;
      rejectedKey = key;
      firstSyncRemote = null;
      setSync({ online: false, needKey: true, firstSync: null, error: body.error || '需要家庭密钥' });
      return;
    }
    // 密钥到期、家庭停用了：照样能玩，记录留在这台设备上；每分钟会自己再问一次，续上了就补传
    if (res.status === 403) { rejectedKey = null; firstSyncRemote = null; setSync({ online: false, needKey: false, firstSync: null, shut: res.body?.error || '家庭密钥到期了', error: res.body?.error || '家庭密钥到期了' }); return; }
    if (res.status === 409 && res.body?.code === 'other' && !otherFam) { otherFam = true; await runSync(key); return; }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    rejectedKey = null;
    const remote = res.body;
    if (!Array.isArray(remote.events)) throw new Error('服务器返回的数据不对');
    takeOff(remote.off); { const see = remote.see === 1 ? '1' : ''; if (see !== (safeGet(LS_SEE) || '')) { safeSet(LS_SEE, see); if (see) resync = true; } }
    const famId = String(remote.fam?.id || '');
    if (otherFam && famId === safeGet(LS_FAM)) { otherFam = false; await runSync(key); return; } // 密钥换回来了
    if (pullOnly && (otherFam || hasData(remote))) {
      // 家里已经有数据：先不合并，等家长选
      firstSyncRemote = remote; newFam = famId;
      setSync({
        online: false, needKey: false, shut: null, error: otherFam ? '这台设备上是另一家的记录' : '这台设备上有没同步过的数据，请选择用哪一份',
        firstSync: {
          other: otherFam,
          local: { events: state.events.length, kids: kidNames(state) },
          remote: { events: remote.events.length, kids: kidNames(remote) },
        },
      });
      return;
    }
    // 服务器还是空的（第一台设备）：照常合并，下一轮把本机数据推上去
    if (pullOnly) resync = true;
    const serverTime = Number(res.header('X-Server-Time')) || 0;
    // 合并而不是替换：同步过程中新记的事件不会丢
    const incr = remote.incr === 1 && Number.isFinite(remote.cursor) && !!remote.epoch;
    const next = mergeState(state, remote);
    // 服务器编了号的记录：本机这份也记上号，以后不再上传
    let gained = 0;
    if (incr) {
      const sqOf = new Map(Array.isArray(remote.sqs) ? remote.sqs : []);
      for (const e of remote.events) if (e.sq) sqOf.set(e.id, e.sq);
      for (const e of next.events) { const q = sqOf.get(e.id); if (q && e.sq !== q) { e.sq = q; gained++; } }
    }
    for (const e of sent) if (e) confirmedIds.add(e.id);
    const changed = !sameState(next, state);
    if (changed) state = next;
    if (changed || gained) persist();
    if (changed) notify();
    if (incr) {
      const pending = state.events.filter((e) => e && !e.sq && !confirmedIds.has(e.id)).length; // 同步途中新记的
      const off = (cur && remote.epoch !== cur.epoch) || state.events.length - pending !== remote.total;
      // 对不上：清掉 cursor 再来一轮整份的（上一轮已经是整份的就不再来，免得一直循环）
      if (off && cur) { safeSet(LS_CURSOR, ''); resync = true; } else safeSet(LS_CURSOR, JSON.stringify({ epoch: remote.epoch, cursor: remote.cursor }));
      if (pending) resync = true;
    } else if (next.events.length > remote.events.length) resync = true;
    const now = Date.now();
    safeSet(LS_SYNC, String(now));
    if (famId) safeSet(LS_FAM, famId);
    setSync({ online: true, needKey: false, lastSync: now, error: null, firstSync: null, shut: null, until: Number(remote.fam?.until) || 0, skew: serverTime ? serverTime - now : 0 });
  } catch (err) {
    setSync({ online: false, net: true, error: netWords(String(err.message || '')) });
  } finally {
    setSync({ syncing: false });
  }
}

// 第一次打开时先等一下 PC，PC 上已有档案就直接用
export function initialSync(timeout = 3000) {
  // 小程序开发版（测试模式）第一次打开：从家里拷一份数据当起点
  if (NO_SYNC) return needSeed() ? Promise.race([testSeed(), new Promise((r) => setTimeout(r, 8000))]) : Promise.resolve();
  return Promise.race([syncNow(), new Promise((r) => setTimeout(r, timeout))]);
}

export function startAutoSync() {
  syncNow();
  setInterval(syncNow, 60_000);
  // 回到前台（小程序从青青世界那一页返回、切回微信）、网络恢复：等 1.2 秒再同步（12-27）。
  // 以前一回来马上同步 + 合并 + 重算 + 重画，正好和返回的动画、游戏结算抢，手机上会卡一下。连着来几次只同步最后一次
  let resumeTimer = 0;
  P.onResume(() => { clearTimeout(resumeTimer); resumeTimer = setTimeout(syncNow, 1200); });
}

// ---------- 导入导出 ----------

export function exportJson() {
  return JSON.stringify(state, null, 2);
}

export function exportCsv() {
  const head = ['日期', '时间', '孩子', '类型', '项目', '阳光', '备注', '设备'];
  const typeName = { task: '任务', exercise: '运动', reps: '运动(未通关)', zombie: '捣蛋虫', whisper: '悄悄话', redeem: '赶走捣蛋虫', spend: '兑换', approve: '确认', reject: '这次不算', undo: '撤销', bonus: '奖励', card: '夸夸卡', restday: '休息日', plan: '今日计划', wish: '心愿', wish_price: '心愿定价', wish_decline: '心愿暂不行', boss: '每周 Boss', graduate: '任务毕业', fusion: '植物融合', adventure: '冒险', upgrade: '植物升级', raid: '夜袭', battle: '每日对战', star: '升星', talent: '天赋', awaken: '觉醒', expedition: '派遣', exp_claim: '派遣回来', sport: '运动打卡', skin: '买皮肤', activate: '激活卡牌', gift: '送种子', growth: '成长记录', confess_reply: '回复悄悄话', team_chest: '全家宝箱' };
  const cell = (v) => { const s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows = state.events.filter((e) => e && typeof e === 'object').map((e) => {
    const t = new Date(e.ts);
    return [e.day, t.toTimeString().slice(0, 5), kidName(kidOf(e)), typeName[e.type] || e.type, e.type === 'redeem' ? habitName(e.label) : e.label || '', e.sun || 0, e.note || (e.pending ? '待家长确认' : ''), e.device].map(cell).join(',');
  });
  return '﻿' + [head.join(','), ...rows].join('\r\n');
}

export function importJson(text) {
  const incoming = JSON.parse(text);
  if (!Array.isArray(incoming.events)) throw new Error('不是有效的备份文件');
  state = mergeState(state, incoming);
  save();
}

export async function requestPersistence() {
  return P.persistStorage();
}
