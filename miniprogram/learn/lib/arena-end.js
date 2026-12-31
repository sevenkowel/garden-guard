// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, cancelAnimationFrame } from '../../dom/globals.js';
// 对战：结束和结算（12-22 从 arena.js 拆出来）
// BF 是整局共用的东西：会变的（时间 clock、怪 zombies、尺寸 unit……）写 BF.xxx，不变的开头一次取好
import { clearTints } from '../../web/feel.js';
import { PLANTS, BATTLE } from '../../web/data.js';
import * as S from '../../web/store.js';
import { seedSvg, starImg, uiIcon } from '../../web/art.js';
import { sfx, stopMusic } from '../../web/sound.js';
import { esc } from '../../web/app.js';
import { qCard, woodFrame, ribbonTitle, artBtn } from '../../web/kit.js';
import { confetti } from '../../web/fx.js';
import { DUAL } from '../../web/maps.js';
import { plantLine, talk } from './lines.js';
import { plantArt, dropSprite } from '../../web/battle.js';

export function initEnd(BF) {
  const {
    deck, co, d0, night, TIER, mapKey, seenLooks, seenBoss, mobKills, NP, HEARTS, AUTO, link, slots, bondList, killsBy, leaked, kids, root, overlay,
    snap, bgName, resize, onMeasured, glowCache, haloCache, endPlacing, dmgList, chestLine,
  } = BF;

  // ---- 结束 ----
  function endBattle(won, { quit = false } = {}) {
    if (BF.finished) return;
    if (AUTO) window.__autoResult = { won, wave: BF.wave, hearts: BF.hearts, deck: [...deck], bonds: bondList.map((b) => b.key), kids: kids.length, plants: slots.filter((x) => x.plant).map((x) => x.plant.key) };
    BF.finished = true;
    BF.paused = true;
    if (BF.placing) endPlacing();
    cancelAnimationFrame(BF.raf);
    stopMusic();
    if (won) { BF.cleared = BATTLE.waves; sfx.win(); } else if (!quit) sfx.lose();
    let ev = null;
    let err = '';
    // MVP 是伤害最高的那张；星级按剩几颗心
    const mvpK = dmgList()[0];
    const stars = won ? 1 + (BF.hearts >= HEARTS / 2 ? 1 : 0) + (BF.hearts >= HEARTS ? 1 : 0) : null;
    try { ev = S.finishBattle({ quit, calc: BF.calcHitN, stars: stars || 0, mvp: mvpK?.[0] || '', wave: BF.cleared, won, night, map: mapKey, mk: mobKills, looks: [...seenLooks, ...[...seenBoss].map((k) => `boss:${k}`)], cards: slots.filter((s) => s.plant).map((s) => s.plant.key), bonds: bondList.map((b) => b.key), kills: killsBy, ...(co ? { coop: true, mate: co.mate, solo: BF.coopSolo } : {}) }); } catch (e) { err = e.message; }
    if (link) { link.op({ t: 'done', won, cleared: BF.cleared }); link.flush().finally(() => link.stop()); }
    const mult = [won && BF.hearts === 1 && HEARTS > 1 ? '惊险守住！只剩 1 颗心' : '', BF.perfectN ? `完美守住 ${BF.perfectN} 波` : '', co && won && !BF.coopSolo ? `含合作宝箱 +${BATTLE.coopWinSun}` : '', night ? '夜袭 ×1.5' : '', NP > 1 ? `双路 ×${DUAL.reward}` : '', ev?.grass ? '草根日 ×2' : ''].filter(Boolean).join('、');
    const d1 = S.derive();
    const again = !co && !quit && (S.battleStatus(d1).left || 0) > 0;
    overlay.hidden = false; overlay.classList.remove('drawer'); snap.hidden = true;
    root.classList.add('ended'); // 结算时底栏（等级、倍速、口算炮、阳光冲击）收起来，不然看着像两层底栏
    if (!ev) { overlay.innerHTML = `<div class="panel bt-result"><div class="big-title">守住了 ${BF.cleared} 波</div><div class="muted">${esc(err || '这局没有记录')}</div><button class="btn block" data-a="ok" style="margin-top:12px">好的</button></div>`; return; }
    resultEv = { ev, won, quit, stars, mvpK, mult, again, d1 };
    if (mvpK && PLANTS[mvpK[0]]) showMvpStep(); else showResultStep();
  }
  // ---- 结算（2026-12-11 第 2 版）：分两步，一步只做一件事 ----
  // 第 1 步「本局 MVP」：卡牌居中，身后金色光圈，卡砸下来、盖上奖章，伤害数字往上跳 → 点「继续」
  // 第 2 步「战果」：守住几波 + 星星 + 一个宝箱 → 点开宝箱，东西落进格子 → 「再来一局 / 回去」
  let resultEv = null;
  // 带 panel 类：小程序靠「对战弹层里有 .panel」判断要不要先不画画布（miniprogram/dom/render.js 的 canvasCovered），样式在 .br-card 里清掉
  const brCard = (inner, cls = '') => `<div class="panel br-card ${cls}">${woodFrame()}<div class="br-in">${inner}</div></div>`;
  function showMvpStep() {
    const { mvpK, d1 } = resultEv;
    const mk = mvpK[0];
    const n = d1.cardMvp?.[mk] || 1;
    const said = talk(plantLine(mk, 'win'), true); // MVP 说胜利台词（传说以上；别的说出场那句）
    overlay.innerHTML = brCard(`${ribbonTitle('本局 MVP')}
      <div class="br-show"><img class="br-glow" src="/sprites/ui/ui_mvp_glow_v2.webp" alt="" draggable="false"><div class="br-card-art">${qCard(mk, 150, 'br-mvp-ck')}</div><img class="br-rosette" src="/sprites/ui/week_rosette_v2.webp" alt="" draggable="false"></div>
      <div class="br-num"><span class="br-dmg">0</span><small>伤害</small></div>
      <small class="br-times">${n > 1 ? `第 ${n} 次当 MVP` : '第一次当 MVP'}</small>
      ${said ? `<span class="talk-bub inline">${esc(said)}</span>` : ''}
      ${artBtn('green', '继续', 'data-a="next"')}`, 'mvp');
    countUp(overlay.querySelector('.br-dmg'), Math.round(mvpK[1]), 800, 900);
    setTimeout(() => { if (overlay.querySelector('.br-card.mvp')) { sfx.levelup(); confetti(36); } }, 650);
  }
  function showResultStep() {
    const { ev, won, quit, stars } = resultEv;
    const ribbon = won ? (co && !BF.coopSolo ? '一起守住啦！' : '守住啦！') : quit ? '先撤退' : '没守住';
    const title = won ? '全部 10 波' : `守住 ${BF.cleared} / ${BATTLE.waves} 波`;
    const starsHtml = stars == null ? '' : `<div class="rs-stars">${[0, 1, 2].map((i) => `<i class="${i < stars ? 'on' : ''}" style="--d:${(0.15 + i * 0.22).toFixed(2)}s">${starImg(40, i >= stars)}</i>`).join('')}</div>`;
    const rec = BF.cleared > (d0.stats.bestWave || 0);
    const bits = [won ? `剩 ${BF.hearts} 颗心` : '', !co && TIER ? `挑战 ${TIER} 级` : '', rec ? '<em>新纪录</em>' : ''].filter(Boolean);
    const hasLoot = ev.sun || ev.seeds || Object.keys(ev.shards || {}).length;
    const box = stars === 3 ? 'gold' : stars === 2 ? 'silver' : 'wood';
    overlay.innerHTML = brCard(`${ribbonTitle(ribbon)}
      <div class="br-title">${title}</div>
      ${starsHtml}
      ${bits.length ? `<div class="br-sub">${bits.join('<i>·</i>')}</div>` : ''}
      ${chestLine()}
      ${won ? '' : tipHtml()}
      ${hasLoot ? `<div class="br-chest"><div class="exr-stage"><img class="exr-rays" src="/sprites/cards/aw_burst_light_v2.webp" alt="" draggable="false"><img class="exr-chest shake" src="/sprites/icons/chest_${box}_closed.webp" alt="" draggable="false"></div></div>` : ''}
      <div class="br-foot">${hasLoot ? artBtn('yellow', '打开宝箱', 'data-a="open"') : endBtns()}</div>`, won ? 'won' : 'lost');
  }
  const endBtns = () => (resultEv.again
    ? `<div class="br-btns">${artBtn('green', '再来一局', 'data-a="again"')}${artBtn('cream', '回去', 'data-a="ok"')}</div>`
    : artBtn('green', '好的', 'data-a="ok"'));
  // 点「打开宝箱」：宝箱弹开、身后转光，东西一格格落进木格子，再出按钮
  function openResultChest() {
    const el = overlay.querySelector('.br-chest');
    if (!el || !resultEv) return;
    const { ev, mult, stars } = resultEv;
    const box = stars === 3 ? 'gold' : stars === 2 ? 'silver' : 'wood';
    let t = 0.3;
    const slot = (art, n, name, cls = '') => `<span class="exr-slot ${cls}" style="--d:${(t += 0.12).toFixed(2)}s"><img class="exr-slot-bg" src="/sprites/ui/bag_slot_v2.webp" alt="" draggable="false"><span class="exr-slot-art">${art}</span><b class="exr-n">+${n}</b><small>${esc(name)}</small></span>`;
    const shardIc = '<img class="exr-shard" src="/sprites/icons/res_shard.webp" alt="" draggable="false">';
    // 种子五种一样多：并成一格（五颗种子叠在一起），格子少一点
    const seeds = ev.seeds ? slot(`<span class="br-seeds">${['pea', 'nut', 'sunflower', 'broom', 'star'].map((k) => seedSvg(k, 22)).join('')}</span>`, ev.seeds, '每种种子') : '';
    const slots = [
      ev.sun ? slot('<img src="/sprites/icons/res_sun.webp" alt="" draggable="false">', ev.sun, mult ? '阳光（有加成）' : '阳光', mult ? 'big' : '') : '',
      seeds,
      ...Object.entries(ev.shards || {}).filter(([k]) => PLANTS[k]).map(([k, n]) => slot(`${plantArt(k, 40)}${shardIc}`, n, `${PLANTS[k].name}碎片`)),
    ].join('');
    el.classList.add('opened');
    el.innerHTML = `<div class="exr-stage"><img class="exr-rays spin" src="/sprites/cards/aw_burst_light_v2.webp" alt="" draggable="false"><img class="exr-chest pop" src="/sprites/icons/chest_${box}_open${box === 'wood' ? '' : '_v2'}.webp" alt="" draggable="false"></div>
      <div class="exr-grid">${slots}</div>`;
    overlay.querySelector('.br-foot').innerHTML = endBtns();
    sfx.win();
    if (stars === 3) confetti(50);
  }
  // 数字从 0 跳到 to（小程序里每改一次要重画一次：最多跳 18 下）
  function countUp(el, to, ms, delay = 0) {
    if (!el) return;
    const n = 18;
    for (let i = 1; i <= n; i++) setTimeout(() => { if (el.isConnected) el.textContent = String(Math.round((to * i) / n)); }, delay + (ms * i) / n);
  }
  // 输了给一句建议：最多 12 个字 + 一个直接过去的按钮（2.30）。go：deck 换卡组，其余是要升级的那张卡
  function battleTip() {
    const canAir = slots.some((x) => x.plant?.role.air);
    const low = deck.filter((k) => PLANTS[k]).sort((a, b) => (d0.plantLevels[a] || 1) - (d0.plantLevels[b] || 1))[0];
    const card = low && (d0.plantLevels[low] || 1) < 20 ? { go: low, btn: '去升级' } : { go: 'deck', btn: '换卡组' };
    if (leaked.fly >= Math.max(2, leaked.walk) && !canAir) return { t: '带一株能打天上的', go: 'deck', btn: '换卡组' };
    if (leaked.boss && !leaked.walk && !leaked.fly) return { t: 'Boss 太硬，先升升级', ...card };
    if (slots.filter((x) => x.plant).length < 4) return { t: '多选几株新植物', go: 'deck', btn: '换卡组' };
    if (low && (d0.plantLevels[low] || 1) < 6) return { t: `${PLANTS[low].name.length <= 4 ? PLANTS[low].name : '有张卡'}才 ${d0.plantLevels[low] || 1} 级`, go: low, btn: '去升级' };
    return { t: '凑一组羁绊再来', go: 'deck', btn: '换卡组' };
  }
  const tipHtml = () => { const x = battleTip(); return `<div class="br-tip"><b>${x.t}</b><button class="btn small sun" data-a="tip" data-go="${x.go}">${x.btn}</button></div>`; };
  function cleanup() {
    BF.finished = true;
    if (link) link.stop();
    cancelAnimationFrame(BF.raf);
    // 12-13：放掉这一局的大块缓存（挨打染色的画布、底图、光团），测试钩子也别抓着整局数据
    clearTints(); dropSprite(bgName); dropSprite(BF.sideName); glowCache.clear(); haloCache.clear();
    if (window.__battle) delete window.__battle;
    stopMusic();
    window.removeEventListener('resize', resize); window.removeEventListener('resize', onMeasured);
    document.body.style.overflow = '';
    delete document.body.dataset.exercising;
    root.remove();
  }

  return {
    endBattle, showResultStep, openResultChest, cleanup,
  };
}
