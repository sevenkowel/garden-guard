// 早上、白天、傍晚、夜里（不到 1 秒）：启动画面和密钥页用的 public/door.js，跟进来以后用的 js/tod.js、js/door.js 是两份，24 个钟点算出来要一样，画要都在
import fs from 'node:fs'; import vm from 'node:vm';
const store = new Map(); let query = ''; let shown = false;
Object.assign(globalThis, { window: globalThis, location: { get search() { return query; }, href: 'http://x/' }, sessionStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) }, addEventListener() {}, innerWidth: 390, innerHeight: 844,
  document: { querySelector: () => (shown ? {} : null), querySelectorAll: () => [], addEventListener() {}, documentElement: { style: { setProperty() {}, getPropertyValue: () => '' } } } });
const { timeOfDay, doorTod, hello, wakeTod } = await import('../public/js/tod.js'); const { TODS, doorScene } = await import('../public/js/door.js');
let bad = 0; const ok = (c, t) => { if (!c) { bad++; console.log(`✗ ${t}`); } };
const root = new URL('../public/', import.meta.url); const code = fs.readFileSync(new URL('door.js', root), 'utf8'); const css = fs.readFileSync(new URL('door.css', root), 'utf8');
const RealDate = Date; let hour = 0; let now = 1e12; class D extends RealDate { getHours() { return hour; } static now() { return now; } } globalThis.Date = D;
const boot = () => { const cls = []; const sc = { innerHTML: '' }; vm.runInNewContext(code, { Date: D, sessionStorage, URLSearchParams, location, document: { querySelector: () => ({ classList: { add: (c) => cls.push(c) }, querySelector: () => sc }) } }); return [cls[0], sc.innerHTML]; };
const pics = (h) => [...h.matchAll(/\/sprites\/login\/[\w.]+/g)].map((x) => x[0]).sort().join();
const want = (h) => (h >= 5 && h < 8 ? 'morning' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'dusk' : 'night');
for (hour = 0; hour < 24; hour++) {
  store.clear(); const [c, html] = boot(); ok(c === `dr-${want(hour)}`, `${hour} 点启动画面是 ${c}`); ok(timeOfDay() === want(hour), `${hour} 点进来以后是 ${timeOfDay()}`);
  ok(TODS[doorTod()][0] === c && pics(html) === pics(doorScene()), `${hour} 点两处的画不一样：${pics(html)} / ${pics(doorScene())}`); store.clear(); wakeTod(9e9); ok(doorTod() === want(hour), `${hour} 点直接进来是 ${doorTod()}`); ok(/好！$/.test(hello(want(hour), hour)), `${hour} 点没有问候`);
}
for (const [k, [cls, tall, wide, boy]] of Object.entries(TODS)) { for (const f of [tall, wide, boy]) ok(fs.existsSync(new URL(`sprites/login/${f}.webp`, root)), `少一张 ${f}`); ok(k === 'morning' || (css.match(new RegExp(`\\.${cls} \\{[^}]*--gd:`, 'g')) || []).length === 2, `door.css 里 ${cls} 没写底色（竖的、横的各一处）`); }
// 开着跨了时间不换；离开 20 分钟以上再看；放下很久再拿起来也重看
hour = 18; store.clear(); wakeTod(9e9); ok(doorTod() === 'dusk', '18 点是傍晚'); hour = 19; now += 5 * 60e3; ok(doorTod() === 'dusk' && boot()[0] === 'dr-dusk', '5 分钟内跨到 19 点，还是傍晚'); shown = true; now += 60 * 60e3; ok(doorTod() === 'dusk', '一直开着门口：不换'); shown = false; now += 21 * 60e3; ok(boot()[0] === 'dr-night' && doorTod() === 'night', '过了 20 分钟再来：换成夜里');
hour = 6; shown = true; ok(!wakeTod(60e3) && doorTod() === 'night', '放下 1 分钟：不换'); ok(wakeTod(21 * 60e3) && doorTod() === 'morning', '放下 21 分钟：重新看'); query = '?tod=day'; store.clear(); ok(boot()[0] === 'dr-day' && doorTod() === 'day', '地址后面加 ?tod= 能指定');
console.log(bad ? `${bad} 项没通过` : '四个时间两处算得一样，画和底色都在'); process.exit(bad ? 1 : 0);
