// 离线缓存：PC 关机时平板也能打开游戏
// 规则：页面文件只从「当前版本」的缓存里取，绝不混用新旧文件；
// 发新版本时把 CACHE 的版本号加一，新版本会整体下载好后再一次性切换。
// /api 请求不缓存。

const CACHE = 'garden-guard-v159';
// 大文件（动作识别模型、音效、字体）单独放，平时不随版本号重新下载；这些文件改了才把这里的版本号加一
const ASSETS = 'garden-guard-assets-v1';
const IMG_CACHE = 'garden-guard-img'; // 皮肤图片：按内容起名，永远不变，跨版本保留
// 对战素材、植物新图（/sprites/）：文件名不变、图会重画。12-15 起不用再加版本号：
// 服务器的素材版本号（/sprites/_v.json）变了，就拿每张图的指纹清单（/sprites/_m.json）和上次存的比，只删掉变了的图（spritesSync）
const SPRITES = 'garden-guard-sprites-v19';
const isSprite = (path) => path.startsWith('/sprites/') && !path.startsWith('/sprites/_');
const MAN = '/sprites/_m.json';
let spCheckAt = 0;
async function spritesSync() {
  const c = await caches.open(SPRITES);
  const old = await c.match(MAN);
  const om = old ? await old.json() : null;
  const { v } = await (await fetch('/sprites/_v.json', { cache: 'no-store' })).json();
  if (om && om.v === v) return;
  const res = await fetch(MAN, { cache: 'no-store' });
  if (!res.ok) return;
  const m = await res.clone().json();
  if (om) { // 第一次（以前没存过清单）：缓存是这次加版本号后才存的，都当成新的
    for (const req of await c.keys()) {
      const rel = new URL(req.url).pathname.slice(9);
      if (!rel.startsWith('_') && m.f[rel] !== om.f[rel]) await c.delete(req);
    }
  }
  await c.put(MAN, res);
}
// 页面代码：安装时先存一份，离线时用
const CORE = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'js/app.js', 'js/data.js', 'js/store.js', 'js/merge.mjs', 'js/art.js', 'js/sound.js', 'js/learn/parent.js', 'js/learn/arena.js', 'js/learn/adv-run.js', 'js/learn/exercise.js', 'js/learn/pose.js', 'js/learn/cam.js', 'js/learn/camplay.js', 'js/learn/camsay.js', 'js/learn/camcoach.js', 'js/adventure.js', 'js/battle.js', 'js/maps.js', 'js/traits.js', 'js/learn/math4.js', 'js/study.js', 'js/gear.js', 'js/dgcore.js', 'js/dungeon.js', 'js/dgtile.js', 'js/learn/dgequip.js', 'js/kit.js', 'js/chessrank.js', 'js/bank.js', 'js/cls/bank-page.js', 'js/learn/chesscore.js', 'js/learn/chess.js', 'js/changelog.js', 'js/cls/coop.js', 'js/wake.js', 'js/scene.js', 'js/fx.js', 'js/platform.js', 'js/monsters.js', 'js/learn/lab.js', 'js/learn/lab-brew.js', 'js/emoji.js', 'js/learn/index.js', 'js/learn/util.js', 'js/learn/math1.js', 'js/learn/math2.js', 'js/learn/math3.js', 'js/learn/math5.js', 'js/learn/english.js', 'js/learn/chinese.js', 'js/learn/chinese-data.js', 'js/learn/chinese2.js', 'js/learn/phonics.js', 'js/learn/mathx.js', 'js/learn/qx.js', 'js/learn/sprint.js',
  // 12-13 补上漏掉的（以前第一次离线打开时这几个加载不到）
  'js/feel.js', 'js/foes.js', 'js/learn/foetip.js', 'js/patch.js', 'js/loading.js', 'js/podium.js', 'js/learn/dgforge.js', 'js/learn/dgrun.js', 'js/learn/dgrun-ui.js', 'js/learn/mob-rig.js', 'js/learn/dgbless.js', 'js/learn/cv-kit.js', 'js/learn/chess-view.js', 'js/learn/tools.js', 'js/learn/zh-voice-list.js', 'js/learn/zhsay.js', 'js/learn/zhvoice.js',
  // 12-22 又补 13 个（对战直接引用的 4 个漏了，没联网时进不了对战）；以后 node scripts/test-offline.mjs 会查漏
  'js/famfilter.js', 'js/learn/cannon.js', 'js/learn/expedition.js', 'js/learn/wk.js', 'js/learn/units.js', 'js/learn/workshop.js', 'js/learn/foetext.js', 'js/learn/howto.js', 'js/learn/hpbar.js', 'js/learn/lines.js', 'js/learn/skin-lines.js', 'js/learn/skin-samples.js', 'js/learn/lvroad.js',
  // 12-25 小游戏屋
  'js/lessons.js', 'js/class-progress.js', 'js/cls/courses.js', 'js/cls/workshop.js', 'js/cls/models.js', 'js/cls/study-pages.js', 'js/cls/wardrobe.js', 'js/cls/shell.js', 'js/cls/news-old.js', 'js/cls/field.js', 'js/cls/angle.js', 'js/cls/window.js', 'js/cls/river.js', 'js/cls/melon.js', 'js/learn/eng-near.js', 'js/learn/zh-near.js', 'js/learn/diag.js',
  'js/evo/gate.js', 'js/evo/view.js', 'js/evo/core.js', // 12-26 小芽大进化
  'js/tale/gate.js', 'js/tale/view.js', 'js/tale/core.js', 'js/tale/fight.js', 'js/tale/maps.js', 'js/tale/base.js', 'js/tale/story.js', 'js/tale/story1.js', 'js/tale/story2.js', 'js/tale/meet.js', 'js/tale/icons.js', 'js/tale/fx.js', // 12-26 木剑传说
  'js/learn/dig-gate.js', 'js/dig/web.js', 'js/dig/main.js', 'js/dig/play.js', 'js/dig/map.js', 'js/dig/view.js', 'js/dig/touch.js', 'js/dig/marks.js', 'js/dig/marks2.js', 'js/dig/critters2.js', 'js/dig/quest.js', 'js/dig/guide.js', 'js/dig/pals.js', 'js/dig/foes.js', 'js/dig/critters.js', 'js/dig/models.js', 'js/dig/gl.js', 'js/dig/art.js', 'js/dig/sound.js', // 12-26 青青世界
  'js/play/art.js', 'js/play/tune.js', 'js/play/rank.js', 'js/play/board.js', 'js/play/brick2.js', 'js/play/go-ai.js', 'js/play/go.js', 'js/play/jungle-ai.js', 'js/play/jungle.js', 'js/play/link.js', 'js/play/match.js', 'js/play/mush.js', 'js/play/pac.js', 'js/play/plane-fit.js', 'js/play/gear.js', 'js/play/hangar.js', 'js/play/bosses.js', 'js/play/tank-fit.js', 'js/play/tank-boss.js', 'js/play/run-fit.js', 'js/play/snow-boss.js', 'js/play/mush-boss.js', 'js/play/plane-lv.js', 'js/play/plane.js', 'js/play/road.js', 'js/play/run.js', 'js/play/run-boss.js', 'js/play/side.js', 'js/play/slice.js', 'js/play/snake.js', 'js/play/sudoku-gen.js', 'js/play/sudoku.js', 'js/play/bomb.js', 'js/play/box-lv.js', 'js/play/box.js', 'js/play/bubble.js', 'js/play/five-ai.js', 'js/play/five.js', 'js/play/gold.js', 'js/play/house.js', 'js/play/kit.js', 'js/play/rules.js', 'js/play/snow.js', 'js/play/tank.js', 'js/play/xq-ai.js', 'js/play/xq.js',
  // 小游戏第二辑（12-26）
  'js/play/tower.js', 'js/play/man.js', 'js/play/man-parts.js', 'js/play/pup.js', 'js/play/pup-parts.js', 'js/play/tower-core.js', 'js/play/tower-lv.js',
  'js/play/track.js', 'js/play/moto.js', 'js/play/moto-lv.js', 'js/play/moto-fit.js', 'js/play/moto-boss.js', 'js/play/race.js', 'js/play/race-fit.js', 'js/play/race-lv.js', 'js/play/hill.js', 'js/play/hill-lv.js', 'js/play/hill-fit.js', 'js/play/duo.js', 'js/play/duo-map.js', 'js/play/dig.js', 'js/play/dig-lv.js', 'js/play/bridge.js', 'js/play/bridge-core.js', 'js/play/bridge-lv.js', 'js/play/bridge-plan.js', 'js/play/bridge-book.js', 'js/play/pipe.js', 'js/play/pipe-lv.js', 'js/play/jump.js', 'js/play/high.js',
  'js/learn/map-geo.js', 'js/learn/mobdex.js', 'js/learn/mv-text.js', 'js/learn/skilltree.js', 'js/learn/xmas.js',
  // 12-22 对战拆成几个文件；卡片详情、注册流程、几个弹框从 app.js 挪出来
  'js/learn/arena-mush.js', 'js/learn/arena-flower.js', 'js/learn/arena-moves.js', 'js/learn/arena-game.js', 'js/learn/arena-ultg.js', 'js/learn/arena-kids.js', 'js/learn/arena-foedraw.js', 'js/learn/arena-ult.js', 'js/learn/arena-skin.js', 'js/learn/arena-ultk.js', 'js/learn/arena-ultk2.js', 'js/learn/ult-info.js', 'js/learn/arena-cannon.js', 'js/learn/arena-pressure.js', 'js/learn/arena-pick.js', 'js/learn/arena-end.js', 'js/learn/card.js', 'js/learn/paper.js', 'js/learn/raid.js', 'js/learn/raid-game.js', 'js/learn/raid-ui.js', 'js/learn/raid-base.js', 'js/learn/raid-hub.js', 'js/learn/raid-map.js', 'js/learn/raid-spots.js', 'js/learn/raid-q.js', 'js/learn/raid-ask.js', 'js/learn/raid-calc.js', 'js/learn/raid-eco.js', 'js/learn/raid-pages.js', 'js/learn/raid-walk.js', 'js/learn/raid-art.js', 'js/learn/onboard.js', 'js/cls/pages.js',
];
const HEAVY = [
  'vendor/mediapipe/vision_bundle.mjs',
  'vendor/mediapipe/wasm/vision_wasm_internal.js',
  'vendor/mediapipe/wasm/vision_wasm_internal.wasm',
  'vendor/mediapipe/pose_landmarker_lite.task',
  'fonts/kuaile2.woff2',
  ...['tap.mp3', 'wrong.mp3', 'confirm.mp3', 'drop.mp3', 'shoot1.mp3', 'shoot2.mp3', 'hit1.mp3', 'hit2.mp3', 'sun.mp3', 'coin.mp3', 'plant.mp3',
    'win.mp3', 'levelup.mp3', 'fusion.mp3', 'lose.mp3', 'groan1.mp3', 'groan2.mp3', 'groan4.mp3', 'groan8.mp3', 'groan9.mp3', 'groan12.mp3',
    'groan15.mp3', 'groan19.mp3', 'groan20.mp3', 'groan21.mp3', 'call1.mp3', 'call2.mp3', 'call3.mp3', 'boss16.mp3', 'boss17.mp3', 'boss18.mp3',
    'bossroar1.mp3', 'bossroar2.mp3', 'chomp1.mp3', 'chomp2.mp3', 'zhurt1.mp3', 'zhurt2.mp3', 'zdie.mp3', 'pop1.mp3', 'pop2.mp3', 'bgm.mp3'].map((f) => `audio/${f}`),
];
const isHeavy = (path) => /^\/(vendor|audio|fonts)\//.test(path);
const NET_TIMEOUT = 4000;

// 为什么这样改：以前是「缓存优先 + 安装时把 24MB 全下完才切换」，微信内置浏览器里常常下不完，
// 结果一直显示旧版本。后来页面代码改成「网络优先」；12-12 夜脚本、样式又改回同一版本内缓存优先（见 fetch 里的说明），
// 这次不用装完 24MB：缺的文件第一次用到时再下；
// 大文件单独缓存、慢慢补齐，不再挡着新版本上线。

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'no-cache' }))))
      .catch(() => {}) // 存不全也照样升级：联网时本来就走网络
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![CACHE, ASSETS, IMG_CACHE, SPRITES].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
  // 大文件在后台慢慢补齐（离线也能运动打卡），失败了下次再补，不影响使用
  caches.open(ASSETS).then(async (c) => {
    for (const u of HEAVY) {
      try { if (!(await c.match(u))) await c.add(u); } catch { /* 下次再补 */ }
    }
  });
});

async function fromNetwork(req, cache) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), NET_TIMEOUT);
  try {
    const res = await fetch(req, { signal: ctrl.signal, cache: 'no-cache' });
    if (res.ok) cache.put(req, res.clone());
    return res;
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || /^\/(api|wiki)\//.test(url.pathname)) return; // /wiki/ 是单独的说明书网页，不归游戏的离线缓存管
  if (url.pathname.startsWith('/img/') || isHeavy(url.pathname) || isSprite(url.pathname)) {
    const name = isSprite(url.pathname) ? SPRITES : isHeavy(url.pathname) ? ASSETS : IMG_CACHE;
    if (name === SPRITES && Date.now() - spCheckAt > 10 * 60 * 1000) { spCheckAt = Date.now(); e.waitUntil(spritesSync().catch(() => {})); }
    e.respondWith((async () => {
      const c = await caches.open(name);
      const hit = await c.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      // 素材（文件名不变、图会重画）要先问一下服务器：浏览器自己的 HTTP 缓存里可能还是旧图（服务器给的是 1 天 + 7 天），
      // 直接 fetch 会把旧图又存进新版本的缓存里（12-13 换植物新图时发现）；没变的话服务器只回 304，不费流量
      const res = await (isSprite(url.pathname) ? fetch(url.href, { cache: 'no-cache' }) : fetch(e.request));
      if (res.ok && res.status === 200) c.put(e.request, res.clone());
      return res;
    })());
    return;
  }
  // 打开页面（index.html）：网络优先，网络不通或 4 秒没响应再用缓存。
  // 脚本、样式（2026-12-12 夜，性能）：同一个版本里缓存优先——以前每次打开都要逐个问服务器约 60 个文件（没变也要等 304），
  // 慢网络上启动要好几秒。不会一直停在旧版：服务器发 sw.js 时把页面代码的指纹拼进 CACHE（server.js 的 codeVersion），
  // 代码一变 sw.js 就变，浏览器装上新的 Service Worker、换一个新缓存、删掉旧的，页面自动刷新一次（app.js 的 controllerchange）
  const code = e.request.mode !== 'navigate' && /\.(m?js|css)$/.test(url.pathname);
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (code) { const hit = await cache.match(e.request); if (hit) return hit; }
    try {
      return await fromNetwork(e.request, cache);
    } catch {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      if (cached) return cached;
      if (e.request.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
      return Response.error();
    }
  })());
});
