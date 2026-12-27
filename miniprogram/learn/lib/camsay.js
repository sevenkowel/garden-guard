// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 运动时的语音提醒（2026-12-23）：孩子站在 2 米外看不清字，改成说出来。录好的声音在 /sprites/voice/cam/，网页版、小程序一样放
// 改了词要重录：node scripts/gen-voice-cam.mjs，再把 public/sprites/voice/cam/ 传上服务器
import { playVoiceSeq, preloadVoice } from '../../web/platform.js';
import { soundPrefs } from '../../web/sound.js';
import { isOldVoice } from './voice-old.js';

export const CAM_LINES = {
  back: '往后退，让全身都进画面', feet: '再退后一点，脚也要看得见', reach: '再远一点，手也要进画面', seen: '看到你了，站好别动',
  n3: '三', n2: '二', n1: '一', go: '开始！',
  lost: '看不见你啦，退后一点', hands: '两只手都要在画面里', cut: '画面断了，等一等', slow: '手机有点慢，动作做慢一点', resume: '好，接着来！',
  jack: '换开合跳！', squat: '换深蹲！', arms: '换举手！', knee: '换高抬腿！', side: '换侧弓步！', cross: '换手碰膝！', rise: '换蹲起举手！', rest20: '真棒！休息二十秒，喝口水',
  left5: '还剩五个！', last: '最后一只啦！', nice: '好棒！', rest: '真棒！休息十秒', again: '继续！',
  win: '太棒了，过关啦！', win3: '完美！三颗星！', lose: '怪物冲进房子了，再来一次！', done: '太棒了！怪物全被打跑了！',
};
// 语音教练（12-24，camcoach.js 决定什么时候说哪句）：每种动作一套，报数 c1～c30（快动作）、f1～f30（慢动作）
const CN = (n) => { const d = '零一二三四五六七八九'; return n < 10 ? d[n] : `${n < 20 ? '' : d[Math.floor(n / 10)]}十${n % 10 ? d[n % 10] : ''}`; };
export const COACH_LINES = {
  i_squat: '准备深蹲，双脚并拢站好', squat_go: '往下蹲！', squat_more: '继续往下蹲，再低一点', squat_feet: '双腿并拢，往下蹲', squat_good: '很好，起来！', squat_up: '起来！',
  i_rise: '准备蹲起举手，先蹲下，再站起来举高手', rise_good: '很好，起来，手举高！', rise_up: '站起来，两手举过头！',
  i_side: '准备侧弓步，左右各留一大步', side_go: '往旁边迈一大步，蹲下去！', side_more: '步子大一点，再蹲低一点', side_good: '很好，收回来！', side_up: '收回来！',
  i_jack: '准备开合跳', jack_go: '跳开，手举高！', jack_more: '手举高，脚也要打开', jack_up: '收回来！',
  i_arms: '准备举手，双脚并拢站好', arms_go: '两只手举高！', arms_more: '再举高一点，举过头', arms_up: '手放下来！',
  i_knee: '准备高抬腿，左右轮着来', knee_go: '抬起膝盖！', knee_more: '膝盖再抬高一点', knee_up: '换另一条腿！',
  i_cross: '准备手碰膝，抬起膝盖，对面的手去碰它', cross_go: '抬膝盖，对面的手碰一下！', cross_more: '用对面的手，碰到膝盖',
  over: '做完啦，真棒！',
};
for (let n = 1; n <= 30; n++) { COACH_LINES[`c${n}`] = `${CN(n)}！`; COACH_LINES[`f${n}`] = `完成${n === 2 ? '两' : CN(n)}次！`; }
const wordOf = (k) => CAM_LINES[k] || COACH_LINES[k];
// 一句大约要说多久（毫秒）
export const sayMs = (k) => 350 + (wordOf(k) || '').length * 190;
const camUrl = (k) => `/sprites/voice/cam/${k}.mp3`;
const SPARE = { done: 'over' }; // 这句还没重录时，先用意思差不多的顶着
const url = (k) => camUrl(isOldVoice(camUrl(k)) && SPARE[k] ? SPARE[k] : k);
const said = {}; let busy = 0;
// 说一句。gap：同一句隔多久才能再说；now：马上说（倒数、过关），打断正在说的；平时上一句没说完就先不说，返回 false
export function camSay(k, { gap = 4000, now = false } = {}) {
  const t = Date.now(); if (!wordOf(k) || !soundPrefs().sfx) return false;
  if (!now && (t < busy || t - (said[k] || 0) < gap)) return false;
  said[k] = t; busy = t + sayMs(k);
  if (!isOldVoice(url(k))) try { playVoiceSeq([url(k)], true); } catch (e) { /* 放不出来还有字和颜色 */ }
  return true;
}
// 别人（怪的台词）要说几毫秒话，这段时间教练先不插嘴；camBusy：教练正在说
export const camHold = (ms) => { busy = Math.max(busy, Date.now() + ms); };
export const camBusy = () => Date.now() < busy;
// 开始运动前先下好，倒数才跟得上拍子
// more：还要哪些教练的词（camcoach.js 的 coachKeys）
export function camWarm(more = []) { for (const k in said) delete said[k]; busy = 0; try { preloadVoice([...Object.keys(CAM_LINES), ...more].map(url).filter((u) => !isOldVoice(u))); } catch (e) { /* 用到时再下 */ } }
