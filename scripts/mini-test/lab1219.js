// 12-19：实验室书签一样高、书页不再套花木框；卡册分类两行排满、状态筛选没得选就不出；配方家族一行排满
const { open } = require('./lib');
(async () => {
  const t = await open('lab1219');
  const { run, get, shot, wait, closeModals, mp } = t;
  await run(`const b = btn('进入花园'); b && b.click()`); await wait(2500); await closeModals();
  await run(`const b = document.createElement('button'); b.dataset.go = 'plants'; document.querySelector('#view').append(b); b.click()`); await wait(1500); await closeModals();
  console.log('卡册', await get(`{ fam: document.querySelectorAll('.pl-fam button').length, filt: document.querySelectorAll('.pl-filter button').length }`));
  await shot('1-cards');
  await run(`$('[data-cfmore]').click()`); await wait(800); await shot('1b-more');
  await run(`$('[data-cfm="mushroom"]').click()`); await wait(800);
  console.log('选蘑菇', await get(`{ more: $('[data-cfmore]').textContent.trim(), cards: document.querySelectorAll('.card-grid > *').length, modal: !!$('.modal-bg') }`));
  await shot('1c-mush');
  await run(`$('[data-pmode="lab"]').click()`); await wait(3000); await closeModals();
  await run(`$('.lab-book').scrollIntoView && $('.lab-book').scrollIntoView()`); await wait(400);
  console.log('书签高', await get(`[...document.querySelectorAll('.lab-btabs button')].map((b) => Math.round(b.getBoundingClientRect().height))`));
  await shot('2-book');
  await run(`$('[data-labsec="hidden"]').click()`); await wait(800); await run(`$('.lab-book').scrollIntoView && $('.lab-book').scrollIntoView()`); await wait(400);
  console.log('书签高（秘境）', await get(`[...document.querySelectorAll('.lab-btabs button')].map((b) => Math.round(b.getBoundingClientRect().height))`));
  await shot('3-secret');
  await mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
