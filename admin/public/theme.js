// 页面画出来以前先定好深浅色和语言，不然会先闪一下。写在 <head> 里，别的都在 app.js
try { const v = localStorage.getItem('gg-adm-theme'); if (v === 'dark' || v === 'light') document.documentElement.dataset.theme = v; if (localStorage.getItem('gg-adm-lang') === 'en') document.documentElement.lang = 'en'; } catch { /* 记不住就用默认的 */ }
