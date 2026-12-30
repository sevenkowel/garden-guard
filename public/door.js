// 启动画面、密钥页的画：早上、白天、傍晚、夜里，只放现在这个时间的那张。首页直接引这个文件，密钥页由 server.js 抄进页面里（那时还拿不到别的文件）
// 时间怎么分、多久重新看一次和 js/tod.js 一样，画的名字和 js/door.js 的 TODS 一样，要一起改
(()=>{const K=['morning','day','dusk','night'],n=Date.now(),h=new Date().getHours(),q=new URLSearchParams(location.search).get('tod');let t='',a=0;try{[t,a]=(sessionStorage.getItem('gg-tod')||'').split(',')}catch(_){}
if(K.includes(q))t=q;else if(!K.includes(t)||!(Math.abs(n-a)<12e5))t=h>=5&&h<8?K[0]:h>=8&&h<17?K[1]:h>=17&&h<19?K[2]:K[3];try{sessionStorage.setItem('gg-tod',t+','+n)}catch(_){}
const d=document.querySelector('.dr'),p=t===K[0]?'':'_'+t,D='/sprites/login/';d.classList.add('dr-'+t);
d.querySelector('.dr-sc').innerHTML='<picture><source media="(orientation: landscape) and (min-width: 560px)" srcset="'+D+'door'+p+(t===K[2]?'2':'')+'_wide.webp"><img class="dr-bg" src="'+D+'door'+p+'_tall.webp" alt=""></picture><div class="dr-who"><img class="dr-hero" src="'+D+'boy'+(t===K[1]?'':p)+'.webp" alt=""></div>'})();
