// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, alert } from '../../dom/globals.js';
// 第一次打开的注册流程（12-22 从 app.js 挪进分包，给小程序主包腾地方；点开才加载）
import { PLANTS, STARTER_GIFT } from '../../web/data.js';
import * as S from '../../web/store.js';
import { plantSvg, uiIcon, gameIcon } from '../../web/art.js';
import { sfx } from '../../web/sound.js';
import { doorScene, doorHtml, doorLoad, doorCls, doorTune } from '../../web/door.js';
import {
  $, esc, toast, askPin, celebrateQueue, baselineSeen, ruleValues, ruleList, pactHtml, render,
} from '../../web/app.js';

// 门口那几页（正在连接 → 输密钥）：门、人、名字不动，只换下面那一块，不闪
function atDoor(panel, cls) {
  const root = $('#view').firstElementChild;
  if (root?.classList.contains('dr-home')) { const p = root.querySelector('.dr-panel'); p.className = `dr-panel ${cls}`; p.innerHTML = panel; } else $('#view').innerHTML = `<div class="${doorCls()} dr-home">${doorHtml(panel, cls)}</div>`;
  doorTune();
}
const connecting = () => atDoor(doorLoad('正在连接家里的数据…', 30, '正在准备'), 'dr-run');

function familyKeyScreen() {
  return new Promise((resolve) => {
    atDoor(`<div class="dr-card"><div class="dr-h">${uiIcon('lock', 26)}请输入家庭密钥</div>
      <div class="dr-p">这台设备输入一次，以后就不用再输了。</div>
      <input class="dr-in" id="fk" type="password" autocomplete="off" spellcheck="false" placeholder="家庭密钥" aria-label="家庭密钥">
      <div class="dr-er" role="alert"></div>
      <button class="dr-btn" id="fk-go">进入</button></div>`, 'dr-key');
    const box = $('.dr-key'); const btn = $('#fk-go'); let busy = false;
    const say = (t) => { $('.dr-er').textContent = t; box.classList.toggle('dr-bad', !!t); };
    const go = async () => {
      const k = $('#fk').value.trim(); if (!k || busy) return;
      busy = true; say(''); btn.disabled = true; btn.textContent = '正在进入…';
      S.setFamilyKey(k); await S.syncNow({ force: true });
      busy = false; btn.disabled = false; btn.textContent = '进入';
      if (S.getSyncStatus().online) resolve(); else { sfx.wrong?.(); say(S.syncWords()); }
    };
    btn.onclick = go; $('#fk').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    if (S.getSyncStatus().shut) say(S.syncWords());
  });
}

// 12-25 改版：四屏，一屏只做一件事，都不用滚动（方案和示意图 docs/design/2026-12-25-建档流程新版示意.jpg）
//   起名字选伙伴 → 男孩女孩、年级、生日 → 家长密码 → 一起读约定（翻 3 页，最后一页按手印）
// 整个流程站在花园门口（js/door.js，12-30 和登录同一个地方）；顶上一排 3 个步骤章（种子 / 锁 / 卷轴），左上角是「上一步」
const OB_STEPS = ['seed', 'lock', 'scroll'];

const obShell = (inner, step = 0, back = false) => `
  <div class="${doorCls()} onboard ob2">${doorScene(false)}
    <div class="ob-in">${step ? `<div class="ob-steps">${back ? `<button type="button" class="ob-prev" id="back" aria-label="上一步">${uiIcon('back', 34)}</button>` : ''}${OB_STEPS.map((k, i) => `${i ? `<i class="ob-line ${i < step ? 'done' : ''}"></i>` : ''}<span class="ob-st ${i + 1 < step ? 'done' : i + 1 === step ? 'on' : 'todo'}"><img src="/sprites/ui/ob_step_${k}.webp" alt="" draggable="false">${i + 1 < step ? '<i class="ob-ck">✓</i>' : ''}</span>`).join('')}</div>` : ''}${inner}</div>
  </div>`;

const OB_STARTERS = ['pea', 'nut', 'sunflower', 'broom', 'star'];

const OB_GRADES = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级']; // 课只做到五年级：初中的去掉了（选了课堂会一直关着），六年级说清先按五年级的来（2.30）
const PACT_PAGES = ['赚阳光', '赶捣蛋虫', '说实话和商量'];

// 第 1 屏：起名字、选伙伴
const obNameHtml = (p) => `<div class="ob-card ob-page ob-p1">
    <div class="ob-h">给自己起个名字</div>
    <input id="f-nick" class="ob-nick" maxlength="12" value="${esc(p.nickname || '')}" placeholder="比如：豆豆队长" aria-label="名字" autocomplete="off">
    <div class="ob-sub">起个外号就行，不用写真名</div>
    <div class="ob-mid"><div class="ob-show"><img class="ob-stage" src="/sprites/ui/ob_stage.webp" alt="" draggable="false"><span class="ob-pet">${plantSvg(p.avatar, 190)}</span><b class="ob-pet-name">${PLANTS[p.avatar].name}</b></div></div>
    <div class="ob-pots">${OB_STARTERS.map((k) => `<button type="button" data-av="${k}" class="ob-pot ${p.avatar === k ? 'sel' : ''}" aria-label="${PLANTS[k].name}"><img class="ob-pot-img" src="/sprites/ui/ob_pot.webp" alt="" draggable="false"><span class="ob-pot-pl">${plantSvg(k, 54)}</span></button>`).join('')}</div>
    <button class="btn big block ob-next" id="next">下一步</button>
  </div>`;

// 第 2 屏：男孩女孩、年级必须选（课堂按年级出题），生日可以不填
const obWhoHtml = (p) => `<div class="ob-card ob-page ob-p2">
    <div class="ob-h">介绍一下自己</div>
    <div class="ob-lb">我是</div>
    <div class="ob-gender">${[['boy', '男孩'], ['girl', '女孩']].map(([g, l]) => `<button type="button" data-g="${g}" class="ob-g ${p.gender === g ? 'on' : ''}"><img src="/sprites/ui/ob_${g}.webp" alt="" draggable="false"><span>${l}</span></button>`).join('')}</div>
    <div class="ob-lb ob-r">我上<small>课堂会按年级出题</small></div>
    <div class="ob-grades">${OB_GRADES.map((g) => `<button type="button" data-grade="${g}" class="ob-gr ${p.grade === g ? 'on' : ''}">${g}</button>`).join('')}</div>
    <div class="ob-gr6" ${p.grade === '六年级' ? '' : 'hidden'}>六年级的课还在做，先按五年级的来</div>
    <div class="ob-lb ob-b">生日<small>可以不填</small></div>
    <label class="ob-bday ${p.birthday ? 'has' : ''}">${uiIcon('calendar', 26)}<span class="ob-bday-t">${p.birthday || '选一下日期'}</span><i class="ob-bday-go">›</i><input id="f-bday" class="ob-date" type="date" value="${esc(p.birthday || '')}" max="${new Date().toISOString().slice(0, 10)}" aria-label="生日"></label>
    <div class="ob-mid"></div>
    <button class="btn big block ob-next" id="next">下一步</button>
  </div>`;

// 第 3 屏：键盘直接放在页面上，输两遍
const obPinHtml = () => `<div class="ob-card ob-page ob-p3">
    <div class="ob-mid"><img class="ob-parent" src="/sprites/ui/ob_parent_v2.webp" alt="" draggable="false"></div>
    <div class="ob-h" id="pin-h">请爸爸妈妈设 4 位密码</div>
    <div class="ob-sub" id="pin-s">小园丁先转过身去。确认任务、换游戏时间都要用</div>
    <div class="pin-dots"><i></i><i></i><i></i><i></i></div>
    <div class="pinpad ob-pin">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-n="${n}">${n}</button>`).join('')}
      <button type="button" class="ob-again" data-act="again">重来</button><button type="button" data-n="0">0</button><button type="button" class="ob-del" data-act="del" aria-label="删除">⌫</button></div>
  </div>`;

// 第 4 屏：约定一条不少，分 3 页读；读到最后一页才出现手印
const obPactHtml = (list, pg, kidOk) => `<div class="ob-card ob-page ob-p4">
    <div class="ob-h">我们的约定</div>
    <div class="ob-sub">和爸爸妈妈一起读（${pg} / ${PACT_PAGES.length} ${PACT_PAGES[pg - 1]}）</div>
    <div class="ob-mid"><div class="ob-rules">${list.filter((r) => r.pg === pg).map((r) => `<div class="ob-rule"><img src="/sprites/${r.pic}.webp" alt="" draggable="false"><span>${r.text}</span></div>`).join('')}</div></div>
    <div class="ob-dots">${PACT_PAGES.map((_, i) => `<i class="${i + 1 === pg ? 'on' : ''}"></i>`).join('')}</div>
    ${pg < PACT_PAGES.length ? '<button class="btn big block ob-next" id="next">读完了，下一页</button>' : `<div class="ob-agree">
      <button class="btn sun block ${kidOk ? 'ob-done' : ''}" id="kid-ok" ${kidOk ? 'disabled' : ''}>${kidOk ? '✓ 孩子按好了' : '孩子按手印'}</button>
      <button class="btn block" id="parent-ok" ${kidOk ? '' : 'disabled'}>家长按手印</button>
    </div>`}
  </div>`;

let onboardingStarted = false;

// trial：测试模式「设置 → 再走一遍建档」，走完什么都不存，回到原来的档案
export async function onboarding({ trial = false } = {}) {
  if (!trial && $('#view').querySelector('.dr-home,.ob2')) return; // 正在连接、输密钥、起名字：数据一变就会再叫一次，别把填到一半的框冲掉
  $('#topbar').hidden = true;
  $('#tabbar').hidden = true;
  if (!trial && !onboardingStarted) {
    onboardingStarted = true;
    // 先问一下 PC：如果 PC 上已经有档案（比如平板清过数据），直接用回原来的，不让重新设密码
    connecting();
    await S.initialSync(9000); // 网慢多等一会儿（请求自己 8 秒就放弃）：以前 3 秒没回来就去起名字，家里明明有档案也会重新建一个
    // 云服务器开了家庭密钥：新设备先输密钥，拿到家里已有的档案
    if (S.getSyncStatus().needKey || S.getSyncStatus().shut) await familyKeyScreen();
    if (S.profile() && S.settings().pinHash) { render(); return; }
  }
  const draft = { nickname: '', avatar: 'pea', gender: '', grade: '', birthday: '' };
  let page = 'name';
  let pactPg = 1;
  let pinHash = null;
  let kidAgreed = false;
  const show = (html, step, back) => {
    window.scrollTo?.(0, 0);
    $('#view').innerHTML = obShell(html, step, !!back);
    doorTune();
    if (back) $('#back').onclick = () => { sfx.tap(); back(); };
  };
  // 一排里选一个：点哪个亮哪个
  const pickOne = (box, sel, attr, cls, fn) => $(box).addEventListener('click', (e) => {
    const b = e.target.closest(sel);
    if (!b) return;
    document.querySelectorAll(`${box} ${sel}`).forEach((x) => x.classList.toggle(cls, x === b));
    sfx.tap();
    fn(b.dataset[attr]);
  });
  const go = (p) => { page = p; draw(); };

  function drawName() {
    show(obNameHtml(draft), 1);
    // 选中的伙伴站上石台
    pickOne('.ob-pots', '.ob-pot', 'av', 'sel', (k) => {
      draft.avatar = k;
      $('.ob-pet').innerHTML = plantSvg(k, 190);
      $('.ob-pet-name').textContent = PLANTS[k].name;
    });
    $('#next').onclick = () => {
      draft.nickname = $('#f-nick').value.trim();
      if (!draft.nickname) { toast('给自己起个名字吧'); return; }
      go('who');
    };
  }

  function drawWho() {
    show(obWhoHtml(draft), 1, () => go('name'));
    pickOne('.ob-gender', '.ob-g', 'g', 'on', (g) => { draft.gender = g; });
    pickOne('.ob-grades', '.ob-gr', 'grade', 'on', (g) => { draft.grade = g; $('.ob-gr6').hidden = g !== '六年级'; });
    $('#f-bday').addEventListener('change', () => {
      draft.birthday = $('#f-bday').value;
      $('.ob-bday').classList.toggle('has', !!draft.birthday);
      $('.ob-bday-t').textContent = draft.birthday || '选一下日期';
    });
    $('#next').onclick = () => {
      if (!draft.gender) { toast('选一下男孩还是女孩'); return; }
      if (!draft.grade) { toast('选一下你上几年级'); return; }
      go('pin');
    };
  }

  function drawPin() {
    show(obPinHtml(), 2, () => go('who'));
    let first = ''; let pin = ''; let wait = false;
    const box = $('.ob-pin'); const dots = $('.pin-dots');
    const paint = () => dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < pin.length));
    const say = (h, s) => { $('#pin-h').textContent = h; $('#pin-s').textContent = s; box.classList.toggle('two', !!first); };
    const restart = (s) => { first = ''; pin = ''; say('请爸爸妈妈设 4 位密码', s); paint(); };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || wait) return;
      sfx.tap();
      if (b.dataset.act === 'again') { restart('重新设一个'); return; }
      if (b.dataset.act === 'del') pin = pin.slice(0, -1);
      else if (pin.length < 4) pin += b.dataset.n;
      paint();
      if (pin.length < 4) return;
      // 四个点都亮一下再往下走
      wait = true;
      setTimeout(() => {
        wait = false;
        if (page !== 'pin') return;
        if (!first) { first = pin; pin = ''; say('再输一遍', '和刚才一样的 4 位密码'); paint(); return; }
        if (first !== pin) { sfx.wrong?.(); dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake'); restart('两次不一样，重新设一个'); return; }
        pinHash = S.hashPin(pin);
        pactPg = 1;
        go('pact');
      }, 220);
    });
  }

  function drawPact() {
    show(obPactHtml(ruleList(ruleValues(S.currentKid())), pactPg, kidAgreed), 3, () => { if (pactPg > 1) { pactPg--; draw(); } else go('pin'); });
    if (pactPg < PACT_PAGES.length) { $('#next').onclick = () => { sfx.tap(); pactPg++; draw(); }; return; }
    $('#kid-ok').onclick = () => { kidAgreed = true; sfx.tap(); draw(); };
    $('#parent-ok').onclick = parentOk;
  }

  async function parentOk() {
    // 家长同意要输一次刚设的家长密码，免得孩子自己连点两下
    const pin = await askPin({ title: '家长输入密码确认', sub: '就是刚才设的 4 位密码', mode: 'set', className: 'dr-modal dr-pin' });
    if (!pin) return;
    if (S.hashPin(pin) !== pinHash) { toast('密码不对，再试一次'); sfx.wrong?.(); return; }
    // 两边都按了：换成一张小卷轴，火漆盖下去，停一下再进花园
    show(`<div class="ob-mid"><div class="ob-sealed">${pactHtml('<h3>约定好了！</h3>', `<div class="ob-vow">${esc(draft.nickname)}和爸爸妈妈<br>说到做到</div>`, true)}</div></div>`, 3);
    sfx.tap();
    await new Promise((r) => setTimeout(r, 1200));
    if (trial) { toast('走完了，什么都没改动'); render(); return; }
    // 首次创建用最低优先级：PC 上已有的档案和密码会胜出
    S.setSettings({ pinHash }, { weak: true });
    S.setProfile({ ...draft, agreedRules: { values: ruleValues(S.currentKid()), at: Date.now() } }, { weak: true });
    S.giveStarterGift();
    S.markGuide('tour20'); // 新孩子不弹 7 步导览（那是给老用户看改版的）：欢迎礼包之后，到了哪一页再看哪一页的小引导
    S.requestPersistence();
    sfx.win();
    const d = S.derive();
    S.setSeen(baselineSeen(d));
    celebrateQueue.push({ icon: gameIcon('pop_gift', '🎁', 120), title: `欢迎你，${esc(draft.nickname)}！`, body: `送你一个新手礼包：${STARTER_GIFT} 阳光！<br>做完第一个任务，今天就能换游戏时间啦。`, sound: 'sun' });
    render();
  }

  function draw() { ({ name: drawName, who: drawWho, pin: drawPin, pact: drawPact })[page](); }
  draw();
}
