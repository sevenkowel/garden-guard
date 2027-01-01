// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 口算炮台换皮肤（2026-12-13，出图 docs/design/2026-12-13-口算炮皮肤出图提示词.md）
// 每日对战页「口算炮台」点进来：花阳光解锁（12-14 起，以前按打中次数白送），解锁算成就；只换样子和一点小效果，伤害一样
import * as S from '../../web/store.js';
import { modal, spendBox, toast } from '../../web/app.js';
import { sunSvg } from '../../web/art.js';
import { confetti } from '../../web/fx.js';
import { sfx } from '../../web/sound.js';
import { CANNON_SKINS, cannonSkin } from '../../web/battle.js';
import { patchHtml } from '../../web/kit.js';

export const CSKIN_DESC = {
  classic: '炮弹飞过去，落地炸开', water: '大水弹砸下去，把怪物冲退一点', fire: '火球炸开，怪物还会烧一会儿',
  frost: '冰雾炸开，怪物变慢', laser: '激光一下就打到，不用等炮弹飞', bomber: '一大群小飞机飞过，炸弹轰轰轰',
};
const part = (k, p) => `/sprites/battle/${k === 'classic' ? `skill_cannon_${p}` : `cskin_${k}_${p}`}.webp`;
const art = (k) => (k === 'bomber' ? `<img class="cs-plane" src="/sprites/battle/cskin_bomber_plane.webp" alt="" draggable="false">`
  : `<img class="cs-barrel" src="${part(k, 'barrel')}" alt="" draggable="false"><img class="cs-base" src="${part(k, 'base')}" alt="" draggable="false">`);

export function openCannonSkins(after) {
  const draw = () => {
    const d = S.derive(); const cur = cannonSkin()[0];
    return `<div class="md cs-pop"><div class="md-name"><b>口算炮台</b></div>
      <div class="cs-sub">花阳光解锁更酷的炮台，解锁还能拿成就</div>
      <div class="cs-grid">${CANNON_SKINS.map(([k, name, sun]) => {
        const ok = d.testAll || !sun || d.cskins.has(k);
        return `<button class="cs-tile ${k === cur ? 'on' : ''} ${ok ? '' : 'locked'}" data-cskin="${k}"><span class="cs-art">${art(k)}</span><b>${name}</b>
          ${ok ? `<small>${CSKIN_DESC[k]}</small>` : `<small class="cs-price">${sunSvg(16)}${sun} 解锁</small>`}${k === cur ? `<i class="cs-on"><img data-fill="" src="/sprites/dungeon/mark_sel_v2.webp" alt="用着" draggable="false"></i>` : ''}</button>`;
      }).join('')}</div>
      <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" data-a="x">好了</button></div></div>`;
  };
  const md = modal(draw(), { className: 'md-modal' });
  const pick = (k) => { S.setProfile({ cannon: k }); patchHtml(md.el, draw()); after?.(); };
  md.el.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'x') { md.close(); after?.(); return; }
    const k = b.dataset.cskin; if (!k) return;
    const [, name, sun] = CANNON_SKINS.find((x) => x[0] === k);
    const d = S.derive();
    if (d.testAll || !sun || d.cskins.has(k)) { sfx.tap(); pick(k); return; }
    const ok = await spendBox({ name, art: `<span class="cs-art cs-buy">${art(k)}</span>`, price: sun, note: CSKIN_DESC[k] });
    if (!ok) return;
    try { S.buyCskin(k, sun, name); } catch (err) { toast(err.message); return; }
    sfx.coin?.(); confetti(40); toast(`解锁了「${name}」！`, 'badge');
    pick(k);
  });
}
