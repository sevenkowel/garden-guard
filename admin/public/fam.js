// 「家庭」页里管家庭的部分（2026-12-29，方案第 4 步）：开一家、给密钥、定期限、续、停用、删。改东西都发 /api/family
export default function famBox({ esc, api, ago, show, NET }) {
const MONTHS = [['0', '永久'], ['1', '1 个月'], ['3', '3 个月'], ['6', '6 个月'], ['12', '12 个月']];
const day = (t) => { const d = new Date(t); return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`; };
const pick = (label, now = '0', head = '') => `<label><span>${label}</span><select name="months">${MONTHS.map(([v, t]) => `<option value="${v}" ${v === now ? 'selected' : ''}>${v === '0' ? t : head + t}</option>`).join('')}</select></label>`;
const F = (op, id, inner, btn, cls = 'go') => `<form class="famf" data-op="${op}" data-id="${esc(id)}">${inner}<button class="${cls}">${btn}</button><p class="err" role="alert"></p></form>`;
const CODE = '<label><span>验证码 App 上的 6 位数字</span><input type="text" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required></label>';
const NAME = (v = '') => `<label><span>名字（自己看的）</span><input type="text" name="name" maxlength="12" autocomplete="off" value="${esc(v)}" required></label>`;
const box = (t, inner) => `<details><summary>${t}</summary>${inner}</details>`;
let fresh = null; // 刚生成的密钥，只在这一页显示一次

const stateOf = (f) => (f.id === 'home' ? '✓ 密钥永久有效' : f.off ? `<span class="warn">! 停用了，${ago(f.off)}</span>` : f.shut ? `<span class="warn">! 密钥 ${day(f.until)}到期了，现在不能同步</span>` : !f.until ? '✓ 密钥永久有效' : f.left <= 7 ? `<span class="warn">! 密钥还有 ${f.left} 天到期（${day(f.until)}）</span>` : `✓ 密钥能用到 ${day(f.until)}`);
function card(f) {
  const mine = f.id === 'home'; const wait = f.off ? Math.max(0, 30 - Math.floor((Date.now() - f.off) / 864e5)) : 0;
  return `<div class="card famc"><div class="head"><h2>${esc(f.name)}</h2><small>${f.kids.length} 个孩子，${f.records} 条记录，最近一次用：${ago(f.lastAt)}</small></div><p>${stateOf(f)}</p>
  ${fresh?.name === f.name ? `<div class="newkey"><p><b>新密钥，只显示这一次，现在就抄下来发给他们：</b></p><p class="key">${esc(fresh.key)}</p><button data-famcopy="1">复制</button></div>` : ''}
  ${mine ? '' : `<p class="dim">AI 功能（拍题、试卷识别）：${f.ai ? `每月最多 ${f.ai} 元，这个月用了 ${f.spent.toFixed(2)} 元` : '没开'}</p>`}
  <div class="famd">${mine ? '' : f.off ? `${F('on', f.id, '', '恢复使用')}${wait ? `<p class="dim">再过 ${wait} 天才能删掉。</p>` : box('彻底删掉', F('del', f.id, `<p class="dim">这一家的记录、图片都会删掉，服务器上只留一份压缩的存档。</p>${CODE}`, '删掉这一家', 'danger'))}` : `${box(f.until ? '续期、改成永久' : '改成按月', F('until', f.id, pick('怎么改', '1', '再加 '), '保存'))}${box('换一把密钥', F('key', f.id, `<p class="dim">忘了密钥就换一把。旧的马上不能用，他们的设备都要重新填，记录不会丢。</p>${CODE}`, '换一把'))}${box('AI 功能', F('ai', f.id, `<label><span>每个月最多花几元（0 就是不开，花的是你的钱）</span><input type="text" name="yuan" inputmode="decimal" autocomplete="off" value="${f.ai}" required></label>`, '保存'))}${box('停用', F('off', f.id, `<p class="dim">停用以后他们不能同步，记录都留着，随时能恢复。满 30 天才能删。</p>${CODE}`, '停用', 'danger'))}`}${box('改名字', F('name', f.id, NAME(f.name), '保存'))}</div></div>`;
}
const add = () => `<div class="card famc">${box('开一个新家庭', F('add', '', `<p class="dim">每家一把密钥，互相看不到对方的任何东西。</p>${NAME()}${pick('密钥能用多久')}`, '开好，给我密钥'))}</div>`;

document.addEventListener('submit', async (e) => {
  const f = e.target; if (!f.matches('.famf')) return; e.preventDefault(); e.stopImmediatePropagation(); const b = f.querySelector('button'); const p = f.querySelector('.err'); if (b.disabled) return; b.disabled = true; p.textContent = '';
  try {
    const o = { op: f.dataset.op, id: f.dataset.id }; for (const k of ['name', 'months', 'yuan', 'code']) if (f.elements[k]) o[k] = f.elements[k].value.trim();
    const r = await api('family', o); if (!r.ok) { p.textContent = r.status === 0 ? NET : r.error || '没存成，再试一次'; if (f.elements.code) f.elements.code.value = ''; return; }
    fresh = r.key ? { key: r.key, name: r.name } : null; await show(); document.querySelector('.newkey')?.scrollIntoView({ block: 'center' });
  } finally { b.disabled = false; }
});
document.addEventListener('click', async (e) => { const b = e.target.closest('[data-famcopy]'); if (!b || !fresh) return; try { await navigator.clipboard.writeText(fresh.key); b.textContent = '复制好了'; } catch { b.textContent = '复制不了，长按上面的字'; } });
return { card, add, leave() { fresh = null; } };
}
