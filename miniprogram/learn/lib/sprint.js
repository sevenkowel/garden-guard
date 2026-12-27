// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 口算冲刺（2026-12-03）：60 秒，按年级出口算题，能算几道算几道。数字键盘，位数够了自动判，不用点「交」
// 算一组有奖励的练习（占每天 3 组里的 1 组）：每答对 3 题算课堂的 1 题，15 题就是满分
import * as S from '../../web/store.js';
import { modal } from '../../web/app.js';
import { uiIcon } from '../../web/art.js';
import { sfx } from '../../web/sound.js';
import { sprintQ } from './mathx.js';

const SEC = 60; const PER = 3;
export function openSprint(grade, onDone) {
  let left = SEC; let right = 0; let wrong = 0; let input = ''; let q = sprintQ(grade); let flash = ''; let over = false; let started = false;
  let timer = 0;
  const stop = () => { if (timer) clearInterval(timer); timer = 0; };
  const m = modal('', { dismissible: false, close: true, className: 'ms-quiz sp-modal', onClose: () => { stop(); if (!over) onDone?.(null); } });
  const best = S.derive().math.sprintBest || 0;
  const draw = () => {
    if (!started) {
      m.el.innerHTML = `<div class="sp-intro"><img class="sp-hero" src="/sprites/ui/sprint_hero.webp" alt="" draggable="false"><b>口算冲刺</b><p>${SEC} 秒，能算几道算几道</p>${best ? `<small>我的纪录 ${best} 题</small>` : ''}
        <button class="btn big block sun" data-spgo="1">开始！</button></div>`;
      return;
    }
    m.el.innerHTML = `<div class="ms-qhead"><b>口算冲刺</b><span class="sp-n">${uiIcon('star', 16)} ${right}</span></div>
      <div class="ms-prog sp-time"><i style="width:${Math.round((left / SEC) * 100)}%"></i></div>
      <div class="sp-q ${flash}">${q.q} = <b>${input || '?'}</b></div>
      <div class="ms-keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map((k) => (k === '.' && grade <= 2 ? '<i></i>' : `<button data-k="${k}">${k}</button>`)).join('')}</div>
      <div class="sp-left">还有 ${left} 秒</div>`;
  };
  const finish = () => {
    over = true; stop();
    const correct = Math.min(5, Math.floor(right / PER));
    const ev = S.recordLesson({ unit: 'sprint', name: '口算冲刺', subj: '数学', correct, total: 5, extra: { sprint: true, n: right } });
    m.close();
    onDone?.({ right, wrong, best: Math.max(best, right), record: right > best, ev });
  };
  const next = () => { q = sprintQ(grade); input = ''; };
  draw();
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || over) return;
    if (b.dataset.spgo) {
      started = true; sfx.tap(); draw();
      timer = setInterval(() => { left--; if (left <= 0) finish(); else draw(); }, 1000);
      return;
    }
    if (!b.dataset.k || !started) return;
    const k = b.dataset.k;
    flash = '';
    if (k === '⌫') input = input.slice(0, -1);
    else if (input.length < 8 && !(k === '.' && (input.includes('.') || !input))) input += k;
    // 位数够了就判：对了下一题；错了闪一下、清掉重输
    if (input.length >= q.a.length) {
      if (input === q.a) { right++; flash = 'ok'; sfx.coin?.(); next(); } else { wrong++; flash = 'no'; sfx.wrong?.(); input = ''; }
    } else sfx.tap();
    draw();
  });
}
