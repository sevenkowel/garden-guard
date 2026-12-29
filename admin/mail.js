// 后台发提醒邮件（2026-12-29）：用管理员自己的邮箱发，走加密的 465 端口（云服务器一般封了 25，不能自己直接投）。零依赖
// 设置存在 <ADMIN_DATA>/mail.json，只有后台程序读得到；授权码不往外给，页面只看得到后 4 位
const fs = require('fs');
const net = require('net');
const path = require('path');
const tls = require('tls');

const HOSTS = { 'qq.com': 'smtp.qq.com', 'foxmail.com': 'smtp.qq.com', '163.com': 'smtp.163.com', '126.com': 'smtp.126.com' };
const ADDR = /^[\w.+-]{1,64}@[\w-]+(\.[\w-]+)+$/;
const b64 = (s) => Buffer.from(String(s)).toString('base64');
// plain 只给自测用（假的邮件服务器没有证书）
const PLAIN = process.env.SMTP_TEST_PORT ? Number(process.env.SMTP_TEST_PORT) : 0;

// 一句一句地对话：回的号码不对就停
function deliver({ host, user, pass, to }, subject, text) {
  return new Promise((ok, no) => {
    const s = PLAIN ? net.connect(PLAIN, '127.0.0.1') : tls.connect({ host, port: 465, servername: host });
    const word = (t) => `=?UTF-8?B?${b64(t)}?=`;
    const mail = [`From: ${word('小园丁后台')} <${user}>`, `To: <${to}>`, `Subject: ${word(subject)}`, `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@${user.split('@')[1]}>`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64(text).replace(/.{76}/g, '$&\r\n'), '.'].join('\r\n');
    const steps = [[220, 'EHLO garden'], [250, 'AUTH LOGIN'], [334, b64(user)], [334, b64(pass), '邮箱或授权码不对'], [235, `MAIL FROM:<${user}>`, '邮箱或授权码不对'], [250, `RCPT TO:<${to}>`], [250, 'DATA', '收件邮箱不对'], [354, mail], [250, 'QUIT', '邮件被退回']];
    let i = 0; let buf = ''; let done = false; const end = (e) => { if (done) return; done = true; s.destroy(); if (e) no(e); else ok(); };
    s.setTimeout(20_000, () => end(new Error('邮件服务器一直没回话'))); s.on('error', (e) => end(new Error(`连不上邮件服务器（${e.code || e.message}）`))); s.on('close', () => end(new Error('邮件服务器断开了'))); s.setEncoding('utf8');
    s.on('data', (d) => {
      buf += d; let k; while (!done && (k = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, k).trim(); buf = buf.slice(k + 1); if (!/^\d{3}( |$)/.test(line)) continue; // 「250-」是还没说完
        const [want, say, why] = steps[i]; if (Number(line.slice(0, 3)) !== want) { end(new Error(`${why || '邮件服务器不收'}（${line.slice(0, 80)}）`)); return; }
        i++; s.write(`${say}\r\n`); if (i === steps.length) end();
      }
    });
  });
}

module.exports = function makeMail(dir) {
  const FILE = path.join(dir, 'mail.json'); let C = null; try { C = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { /* 还没设 */ }
  return {
    ready: () => !!C, info: () => (C ? { to: C.to, user: C.user, tail: C.pass.slice(-4) } : null),
    async set({ to, user, pass }) {
      to = String(to || '').trim(); user = String(user || '').trim() || to; pass = String(pass || '').replace(/\s/g, '');
      if (!ADDR.test(to) || !ADDR.test(user)) return '邮箱地址不对'; const host = HOSTS[user.split('@')[1].toLowerCase()]; if (!host) return '发件邮箱现在支持 QQ、Foxmail、163、126';
      if (!pass && C && C.user === user) pass = C.pass; if (!/^[\x21-\x7e]{6,64}$/.test(pass)) return '授权码不对：是邮箱里生成的那一串字母，不是登录密码';
      const next = { to, user, pass, host };
      try { await deliver(next, '小园丁后台：邮件设好了', '以后有要留意的事，会发到这里。\n\n什么时候会发：\n· 游戏服务器停了、又好了\n· 备份没写、硬盘快满、证书快到期\n· 出现新的程序错误\n· 有人连着输错后台密码\n· 每周一早上的使用小结'); } catch (e) { return e.message; }
      fs.writeFileSync(`${FILE}.tmp`, JSON.stringify(next), { mode: 0o600 }); fs.renameSync(`${FILE}.tmp`, FILE); C = next; return '';
    },
    off() { fs.rmSync(FILE, { force: true }); C = null; },
    // 没设好、没发出去都返回 false，不往外抛：发不了邮件不能把后台带倒
    async send(subject, text) { if (!C) return false; try { await deliver(C, subject, text); return true; } catch (e) { console.warn('⚠️ 邮件没发出去：', e.message); return false; } },
  };
};
