// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 榜单页的整屏领奖台（12-26 用户嫌原来的家庭榜「所有东西都堆在一起」，重做）：家庭榜、小游戏榜、知识擂台共用
//   一屏只比一样：上面挑比什么，中间台子（得了 0 的不上台，站在草地上等），底下一条「离前一名还差多少 + 去做」，最下面是别的入口（各开一页）。不滚动、不放表格
import { plantSvg, gameIcon } from './art.js';

// 三级台子（中、左、右）在 rank/podium.webp 里的位置，都是百分比：x 人站的中线，y 台面，l / w 正面从哪到哪，t 正面从多高开始。图由 scripts/ship-rank.py 出，换图要重量
const SPOT = [{ x: 50, y: 3, l: 34, w: 32, t: 13 }, { x: 19.3, y: 22.8, l: 4, w: 30, t: 33.5 }, { x: 80.6, y: 38.2, l: 66, w: 30, t: 48.3 }];
const cut = (s) => String(s || '').replace(/[<>&"]/g, '');

export const stageBg = (n = 'bg') => `<img class="pz-bg pz-tall" data-fill="cover" src="/sprites/rank/${n}.webp" alt="" draggable="false"><img class="pz-bg pz-wide" data-fill="cover" src="/sprites/rank/${n}_wide.webp" alt="" draggable="false">`;
// 底下的入口：[按钮属性, 图, 名字, 一句话, 要不要亮]
export const doorHtml = ([attrs, src, name, sub, hot]) => `<button class="pz-d ${hot ? 'hot' : ''}" ${attrs}><img src="/sprites/${src}.webp" data-fill="contain" alt="" draggable="false"><b>${name}</b><small>${sub}</small></button>`;

// tabs：[[key, 图标 html, 名字]]，点了发 data-<attr>="key"；rows：排好的 [{ id, name, avatar, n, show, sub, tie, pet }]，n 是 0 就不上台；note 是站在草地上时名字底下写的话；crown: false 站第一也不戴王冠；pet 是脚边摆的宝贝（花园行动里带回来的第一件大红）
// 没有 tabs 时上面放一块牌子 sign：[大字, 小字]；boxes：入口那一排换成只看不点的格子；bg：换一张背景
export function podiumHtml({ tabs = [], sign, boxes = '', bg, tab, attr, rows, me, tip, say, go = '', doors = [] }) {
  const up = rows.filter((r) => r.n > 0).slice(0, 3); const wait = rows.filter((r) => !up.includes(r));
  const man = (r, i) => { const p = SPOT[i]; return `<div class="pz-p ${i ? '' : 'one'}" style="left:${p.x}%;bottom:${(100 - p.y).toFixed(1)}%;animation-delay:${(2 - i) * 90}ms">${i || r.tie || r.crown === false ? '' : `<i class="pz-crown">${gameIcon('rcat_family', '👑', 34)}</i>`}<span class="pz-av">${plantSvg(r.avatar || 'pea', i ? 118 : 142)}</span>${r.pet ? `<img class="pz-pet" src="${r.pet}" data-fill="contain" alt="" draggable="false">` : ''}</div>
    <div class="pz-f" style="left:${p.l}%;width:${p.w}%;top:${p.t}%"><b class="pz-n ${r.id === me ? 'me' : ''}">${cut(r.name)}</b><span class="pz-v">${r.show}${r.tie ? '<small>并列</small>' : ''}</span></div>`; };
  return `<div class="pz">${stageBg(bg)}
    ${sign ? `<div class="tz-say"><b>${sign[0]}</b><small>${sign[1]}</small></div>` : `<div class="pz-tabs">${tabs.map(([k, ic, t]) => `<button class="pz-t ${tab === k ? 'on' : ''}" data-${attr}="${k}">${ic}<b>${t}</b></button>`).join('')}</div>`}
    <div class="pz-st"><div class="pz-po"><img class="pz-pi" src="/sprites/rank/podium.webp" width="1100" height="489" alt="" draggable="false">${up.map(man).join('')}</div>
      <div class="pz-w">${wait.map((r) => `<span class="pz-k">${plantSvg(r.avatar || 'pea', 58)}<b class="pz-n ${r.id === me ? 'me' : ''}">${cut(r.name)}</b>${r.n || r.note ? `<small>${r.note || r.show}</small>` : ''}</span>`).join('')}</div></div>
    <div class="pz-dock"><div class="pz-tip"><span><b>${tip}</b><small>${say}</small></span>${go}</div>${doors.length ? `<div class="pz-ds ${doors.length === 2 ? 'two' : ''}">${doors.map(doorHtml).join('')}</div>` : ''}${boxes ? `<div class="pz-ds">${boxes}</div>` : ''}</div></div>`;
}
