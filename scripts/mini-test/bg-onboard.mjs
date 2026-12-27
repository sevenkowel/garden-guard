// 第一次建档：node scripts/mini-test/bg-onboard.mjs（约 10 秒）。从起名字一直走到首页：漏填拦得住、退回去填过的还在、两遍密码不一样要重来、约定 10 条一条不少
import { boot, sleep } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: {} });
const until = async (s) => { for (let i = 0; i < 100 && !m.$(s); i++) await sleep(50); return !!m.$(s); };
const pin = async (t, box = '.ob-pin') => { for (const n of t) await m.tap(`${box} [data-n="${n}"]`); await sleep(420); };
try {
  ok(await until('#f-nick'), '打开就是起名字');
  await m.tap('#next'); ok(!!m.$('#f-nick'), '没起名字，不往下走');
  m.$('#f-nick').value = '自测豆'; await m.tap('.ob-pots [data-av="nut"]'); ok(m.$('.ob-pet-name').textContent === '坚果卫士', '点花盆，伙伴换到石台上'); await m.tap('#next');
  ok(!!m.$('.ob-grades'), '第 2 屏：男孩女孩、年级、生日');
  await m.tap('[data-g="girl"]'); await m.tap('#next'); ok(!!m.$('.ob-grades'), '没选年级，不往下走');
  ok(!m.$$('[data-grade]').some((x) => /初/.test(x.textContent)), '没有初中（课堂还没有）'); await m.tap('[data-grade="六年级"]'); ok(/先按五年级/.test(m.$('.ob-gr6')?.textContent || ''), '选六年级：说清楚先按五年级的来'); await m.tap('[data-grade="三年级"]'); await m.tap('#back'); ok(m.$('#f-nick').value === '自测豆' && m.$('[data-av="nut"]').classList.contains('sel'), '退回去，名字和伙伴还在');
  await m.tap('#next'); ok(m.$('[data-g="girl"]').classList.contains('on') && m.$('[data-grade="三年级"]').classList.contains('on'), '再回来，性别和年级还在');
  m.$('#f-bday').value = '2017-05-06'; m.$('#f-bday').dispatchEvent(new (m.load('dom/bom.js').window.Event)('change', { bubbles: true })); ok(m.$('.ob-bday-t').textContent === '2017-05-06', '选了生日，看得到日期');
  await m.tap('#next'); ok(!!m.$('.ob-pin'), '第 3 屏：键盘直接在页面上');
  await pin('1357'); ok(m.$('#pin-h').textContent === '再输一遍', '输完一遍，原地再输一遍');
  await pin('2468'); ok(!!m.$('.ob-pin') && /不一样/.test(m.$('#pin-s').textContent), '两遍不一样，重新设');
  await pin('1357'); await pin('1357'); ok(!!m.$('.ob-rules'), '第 4 屏：约定');
  let n = m.$$('.ob-rule').length; ok(!m.$('#kid-ok'), '没读完，看不到手印');
  await m.tap('#next'); n += m.$$('.ob-rule').length; await m.tap('#next'); n += m.$$('.ob-rule').length;
  const A = m.load('web/app.js'); const S = m.load('web/store.js'); ok(n === A.ruleList(A.ruleValues(S.currentKid())).length, `约定 ${n} 条都读到了`);
  ok(m.$('#parent-ok').disabled, '孩子先按，家长才能按'); await m.tap('#kid-ok'); await m.tap('#parent-ok'); await sleep(200);
  await pin('1357', '#modal-root .pinpad'); ok(!!m.$('.ob-sealed'), '盖上火漆'); await sleep(1700);
  const p = S.profile(); ok(p && p.nickname === '自测豆' && p.avatar === 'nut' && p.gender === 'girl' && p.grade === '三年级' && p.birthday === '2017-05-06' && !!p.agreedRules, '档案都存下来了');
  ok(S.checkPin('1357'), '家长密码能用'); ok(!m.$('.ob2'), '进了花园');
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
