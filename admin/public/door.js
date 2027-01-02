// 登录、绑定管理员。没登录时只有这几页，没有任何数据
import { t, esc, api, code6, why } from './core.js';
import { langSeg, enter } from './app.js';
const $ = document.getElementById('app'); let token = ''; const CMD = '<span class="key">./deploy/admin.sh bind</span>';
const box = (body) => { $.innerHTML = `<div class="door"><div class="box">${langSeg()}<img class="logo" src="/icon-192.png" alt="">${body}</div></div>`; };
const go = (s) => `<button class="main go">${s}</button><p class="err" role="alert"></p>`; const USER = '<input type="text" name="username" value="admin" autocomplete="username" hidden>';
export function login(ready) {
  document.title = t('name'); if (!ready) { box(`<h1>${t('in.no')}</h1><p>${t('in.no2')}</p><p>${CMD}</p>`); return; }
  box(`<form id="login" data-f="login"><h1>${t('name')}</h1><p class="dim">${t('in.sub')}</p>${USER}<label><span>${t('in.pw')}</span><input type="password" name="password" autocomplete="current-password" required autofocus></label>${code6().replace('maxlength="7"', 'maxlength="20"')}<label class="tick"><input type="checkbox" name="long"><span>${t('in.long')}</span></label>${go(t('in.go'))}<small>${t('in.back')}</small></form>`);
}
export async function bind(tk) {
  history.replaceState(null, '', '/'); token = tk; const r = await api('bind/start', { token }); // 链接里的一次性号码不留在地址栏
  if (!r.ok) { box(`<h1>${r.status === 0 ? t('err.net') : r.status === 429 ? t('bd.many') : t('bd.old')}</h1><p>${r.status === 429 ? t('bd.wait') : `${t('bd.again')} ${CMD}`}</p>`); return; }
  box(`<form id="bind" data-f="bind"><h1>${t('bd.h')}</h1><p class="step">${t('bd.1')}</p><p class="dim">${t('bd.1s')}</p><div class="qr">${r.qr}</div><details><summary>${t('bd.1m')}</summary><p class="key">${esc(r.secret)}</p></details><p class="step">${t('bd.2')}</p>${code6()}<p class="step">${t('bd.3')}</p>${USER}<label><span>${t('bd.pw')}</span><input type="password" name="password" autocomplete="new-password" minlength="12" required></label><label><span>${t('bd.pw2')}</span><input type="password" name="again" autocomplete="new-password" minlength="12" required></label>${go(t('bd.go'))}</form>`);
}
export const FORMS = {
  async login(f, err) { const e = f.elements; const r = await api('login', { password: e.password.value, code: e.code.value, long: e.long.checked }); if (r.ok) { enter(); return; } err(r.status === 0 ? t('err.net') : r.status === 429 ? t('in.lock') : r.status === 401 ? t('in.bad') : t('in.fail')); e.code.focus(); },
  async bind(f, err) {
    const e = f.elements; if (e.password.value !== e.again.value) { err(t('bd.diff')); return; } const r = await api('bind/finish', { token, password: e.password.value, code: e.code.value }); if (!r.ok) { err(r.status === 429 ? t('in.lock') : why(r, t('bd.late'))); return; } token = '';
    box(`<h1>${t('bd.ok')}</h1><p>${t('bd.codes')}</p><ul class="codes">${r.codes.map((c) => `<li>${c}</li>`).join('')}</ul><p><button data-act="copy" data-text="${r.codes.join('\n')}">${t('copy.all')}</button></p><button class="main go" data-act="enter">${t('bd.in')}</button>`);
  },
};
