// 离线缓存：PC 关机时平板也能打开游戏
// 规则：页面文件只从「当前版本」的缓存里取，绝不混用新旧文件；
// 发新版本时把 CACHE 的版本号加一，新版本会整体下载好后再一次性切换。
// /api 请求不缓存。
// 12-27 换版：新版装好以后先等着，页面闲下来（孩子没在玩、没开弹框）才叫它接管，接管后页面马上刷新（见 install 那一段和 app.js 最后）。

const CACHE = 'garden-guard-v164';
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
// 必需的（12-27）：打开首页一定要用到的 38 个——页面、样式、图标、app.js 一路 import 进来的 30 个脚本。
// 安装新版时这里有一个没存上，就不换版，接着用旧的（旧缓存不删）。app.js 多 import 了谁要加在这里，node scripts/test-offline.mjs 会查
const MUST = [
  './', 'index.html', 'styles.css', 'door.css', 'door.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'js/app.js', 'js/data.js', 'js/redraw.js', 'js/boss-pose.js', 'js/emoji.js', 'js/store.js', 'js/make-log.mjs', 'js/made.js', 'js/playtime.js', 'js/usage.js', 'js/art.js', 'js/sound.js', 'js/adventure.js', 'js/famfilter.js', 'js/battle.js', 'js/maps.js', 'js/chessrank.js', 'js/kit.js', 'js/loading.js', 'js/door.js', 'js/tod.js', 'js/patch.js', 'js/traits.js', 'js/changelog.js', 'js/study.js', 'js/dungeon.js', 'js/monsters.js', 'js/dgcore.js', 'js/platform.js', 'js/wake.js', 'js/fx.js', 'js/bank.js', 'js/sunshop.js', 'js/today.js', 'js/merge.mjs', 'js/gear.js', 'js/scene.js', 'js/feel.js', 'js/dgtile.js', 'js/foes.js',
];
// 页面代码：安装时先存一份，离线时用（上面必需的也都在里面）
const CORE = [
  './', 'index.html', 'styles.css', 'door.css', 'door.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'js/app.js', 'js/data.js', 'js/redraw.js', 'js/boss-pose.js', 'js/store.js', 'js/make-log.mjs', 'js/made.js', 'js/playtime.js', 'js/usage.js', 'js/merge.mjs', 'js/art.js', 'js/sound.js', 'js/learn/parent.js', 'js/learn/pc-kit.js', 'js/learn/pc-make.js', 'js/learn/pc-today.js', 'js/learn/pc-act.js', 'js/learn/pc-week.js', 'js/learn/pc-lib.js', 'js/learn/pc-rules.js', 'js/learn/pc-set.js', 'js/learn/praise.js', 'js/learn/arena.js', 'js/learn/adv-run.js', 'js/learn/exercise.js', 'js/learn/pose.js', 'js/learn/cam.js', 'js/learn/camplay.js', 'js/learn/camsay.js', 'js/learn/camcoach.js', 'js/adventure.js', 'js/battle.js', 'js/maps.js', 'js/traits.js', 'js/learn/math4.js', 'js/study.js', 'js/gear.js', 'js/dgcore.js', 'js/dungeon.js', 'js/dgtile.js', 'js/learn/dgequip.js', 'js/kit.js', 'js/chessrank.js', 'js/bank.js', 'js/sunshop.js', 'js/today.js', 'js/cls/bank-page.js', 'js/learn/chesscore.js', 'js/learn/chess.js', 'js/changelog.js', 'js/cls/coop.js', 'js/wake.js', 'js/scene.js', 'js/fx.js', 'js/platform.js', 'js/monsters.js', 'js/learn/lab.js', 'js/learn/lab-brew.js', 'js/emoji.js', 'js/learn/index.js', 'js/learn/util.js', 'js/learn/math1.js', 'js/learn/math2.js', 'js/learn/math3.js', 'js/learn/math5.js', 'js/learn/english.js', 'js/learn/chinese.js', 'js/learn/chinese-data.js', 'js/learn/chinese2.js', 'js/learn/phonics.js', 'js/learn/mathx.js', 'js/learn/qx.js', 'js/learn/sprint.js',
  // 12-13 补上漏掉的（以前第一次离线打开时这几个加载不到）
  'js/feel.js', 'js/foes.js', 'js/learn/foetip.js', 'js/patch.js', 'js/loading.js', 'js/door.js', 'js/tod.js', 'js/podium.js', 'js/learn/dgforge.js', 'js/learn/dgrun.js', 'js/learn/dgrun-ui.js', 'js/learn/mob-rig.js', 'js/learn/od-man.js', 'js/learn/od-map.js', 'js/learn/dgbless.js', 'js/learn/cv-kit.js', 'js/learn/chess-view.js', 'js/learn/tools.js', 'js/learn/zh-voice-list.js', 'js/learn/zhsay.js', 'js/learn/zhvoice.js', 'js/learn/low-hint.js',
  // 12-22 又补 13 个（对战直接引用的 4 个漏了，没联网时进不了对战）；以后 node scripts/test-offline.mjs 会查漏
  'js/famfilter.js', 'js/learn/cannon.js', 'js/learn/expedition.js', 'js/learn/wk.js', 'js/learn/units.js', 'js/learn/guides.js', 'js/learn/workshop.js', 'js/learn/foetext.js', 'js/learn/howto.js', 'js/learn/voice-old.js', 'js/learn/hpbar.js', 'js/learn/lines.js', 'js/learn/skin-lines.js', 'js/learn/skin-samples.js', 'js/learn/lvroad.js',
  // 12-25 小游戏屋
  'js/lessons.js', 'js/class-progress.js', 'js/cls/courses.js', 'js/cls/workshop.js', 'js/cls/models.js', 'js/cls/study-pages.js', 'js/cls/wardrobe.js', 'js/cls/shell.js', 'js/cls/ask.js', 'js/cls/ans.js', 'js/cls/make.js', 'js/cls/make-lesson.js', 'js/cls/make-skin.js', 'js/cls/make-level.js', 'js/cls/mk-level.js', 'js/cls/mk-rule.js', 'js/cls/mk-duel.js', 'js/cls/mk-view.js', 'js/cls/gains.js', 'js/cls/papers.js', 'js/cls/news-old.js', 'js/cls/field.js', 'js/cls/angle.js', 'js/cls/window.js', 'js/cls/river.js', 'js/cls/melon.js', 'js/cls/plan.js', 'js/cls/pics.js', 'js/cls/boards.js', 'js/cls/draw.js', 'js/cls/g1.js', 'js/cls/g2.js', 'js/cls/g3.js', 'js/cls/g5.js', 'js/cls/curio.js', 'js/cls/ten.js', 'js/cls/pay.js', 'js/cls/ruler.js', 'js/cls/times.js', 'js/cls/walk.js', 'js/cls/cake.js', 'js/cls/hundred.js', 'js/cls/cut.js', 'js/learn/eng-near.js', 'js/learn/zh-near.js', 'js/learn/diag.js',
  'js/evo/gate.js', 'js/evo/view.js', 'js/evo/fire-fx.js', 'js/evo/boss-mask.js', 'js/evo/core.js', 'js/evo/data.js', 'js/evo/bless.js', 'js/evo/meta.js', 'js/evo/ui.js', 'js/evo/hud.js', 'js/evo/hud-face.js', 'js/evo/pages.js', 'js/evo/gate-art.js', 'js/evo/rig.js', 'js/evo/rig-parts.js', 'js/evo/pose.js', 'js/evo/pose-art.js', 'js/evo/line-fx.js', // 12-26 万象进化
  'js/dun/kat-art.js', 'js/dun/kat-view.js', 'js/dun/myth-art.js', 'js/dun/gate.js', 'js/dun/rush.js', 'js/dun/rush-view.js', 'js/dun/rush-page.js', 'js/blood.js', 'js/round-rect.js', 'js/dun-how.js', 'js/dun/first.js', 'js/dun/petal.js', 'js/dun/buff-view.js', 'js/dun/foe-pose.js', 'js/dun/foe-art.js', 'js/dun/fist-pose.js', 'js/dun/pose-art.js', 'js/dun/skill-tip.js', 'js/dun/plain.js', 'js/dun/title.js', 'js/dun/title-fx.js', 'js/dun/title-art.js', 'js/dun/wear.js', 'js/dun/breath.js', 'js/dun/head-pos.js', 'js/dun/hud.js', 'js/dun/skic.js', 'js/dun/view.js', 'js/dun/book.js', 'js/dun/result.js', 'js/dun/stage.js', 'js/dun/win.js', 'js/dun/win-data.js', 'js/dun/jump.js', 'js/dun/aura-rule.js', 'js/dun/aura.js', 'js/dun/aura-art.js', 'js/dun/aura-king.js', 'js/dun/king-art.js', 'js/dun/awaken.js', 'js/dun/shadow.js', 'js/dun/aw-page.js', 'js/dun/core.js', 'js/dun/deep.js', 'js/dun/rig.js', 'js/dun/bee.js', 'js/dun/acts.js', 'js/dun/parts.js','js/dun/gear-art.js', 'js/dun/snd.js', 'js/dun/acts2.js', 'js/dun/boss.js', 'js/dun/boss-mush.js', 'js/dun/boss-mush-art.js', 'js/dun/boss-mush-pose.js', 'js/dun/boss-kits.js', 'js/dun/boss-view.js', 'js/dun/boss-pose.js', 'js/dun/boss-mush-view.js', 'js/dun/boss-prop.js', 'js/dun/boss-jar.js', 'js/dun/boss-jar-art.js', 'js/dun/boss-jar-pose.js', 'js/dun/boss-jar-view.js', 'js/dun/boss-tree.js', 'js/dun/boss-tree-art.js', 'js/dun/boss-tree-pose.js', 'js/dun/boss-tree-view.js', 'js/dun/boss-pier.js', 'js/dun/boss-crab.js', 'js/dun/boss-crab-art.js', 'js/dun/boss-crab-pose.js', 'js/dun/boss-crab-view.js', 'js/dun/boss-fish.js', 'js/dun/boss-fish-art.js', 'js/dun/boss-fish-pose.js', 'js/dun/boss-fish-view.js', 'js/dun/boss-sea.js', 'js/dun/boss-sea-art.js', 'js/dun/boss-sea-pose.js', 'js/dun/boss-sea-view.js', 'js/dun/boss-mist.js', 'js/dun/boss-gate.js', 'js/dun/boss-gate-pose.js', 'js/dun/boss-gate-art.js', 'js/dun/boss-gate-view.js', 'js/dun/boss-bell.js', 'js/dun/boss-bell-pose.js', 'js/dun/boss-bell-art.js', 'js/dun/boss-bell-view.js', 'js/dun/boss-fog.js', 'js/dun/boss-fog-pose.js', 'js/dun/boss-fog-art.js', 'js/dun/boss-fog-view.js', 'js/dun/boss-sky.js', 'js/dun/boss-wing.js', 'js/dun/boss-wing-pose.js', 'js/dun/boss-wing-art.js', 'js/dun/boss-wing-view.js', 'js/dun/boss-clock.js', 'js/dun/boss-clock-pose.js', 'js/dun/boss-clock-art.js', 'js/dun/boss-clock-view.js', 'js/dun/boss-king.js', 'js/dun/boss-king-pose.js', 'js/dun/boss-king-art.js', 'js/dun/boss-king-view.js', 'js/dun/boss-yeti.js', 'js/dun/boss-yeti-art.js', 'js/dun/boss-yeti-pose.js', 'js/dun/boss-yeti-view.js', 'js/dun/boss-lava.js', 'js/dun/boss-lava-art.js', 'js/dun/boss-lava-pose.js', 'js/dun/boss-lava-view.js', 'js/dun/boss-twin.js', 'js/dun/boss-twin-art.js', 'js/dun/boss-twin-pose.js', 'js/dun/boss-twin-view.js', 'js/dun/cls.js', 'js/dun/fist3.js', 'js/dun/tiger.js', 'js/dun/tiger-view.js', 'js/dun/roll.js', 'js/dun/flash.js', 'js/dun/flash-view.js', 'js/dun/fist3-view.js', 'js/dun/fist3-art.js', 'js/dun/data.js', 'js/dun/items.js', 'js/dun/pet.js', 'js/dun/pet-parts.js', 'js/dun/pet-rig.js', 'js/dun/pet-brain.js', 'js/dun/pet-adopt.js', 'js/dun/pet-page.js', 'js/dun/meta.js', 'js/dun/old-foes.js', 'js/dun/pages.js', 'js/dun/shops.js', 'js/dun/forge-show.js', 'js/dun/forge-heat.js', 'js/dun/town.js', 'js/dun/gun2.js', 'js/dun/gun2-view.js', 'js/dun/gun3.js', 'js/dun/gun3-view.js', 'js/dun/nu.js', 'js/dun/s0.js', 'js/dun/s0-view.js', 'js/dun/s0-art.js', 'js/dun/s4.js', 'js/dun/s4-view.js', 'js/dun/s4-art.js', 'js/dun/pas.js', 'js/dun/pas-rule.js', 'js/dun/pas-swords.js', 'js/dun/pas-view.js', 'js/dun/pas-big.js', 'js/dun/pas-art.js', 'js/dun/way.js', 'js/dun/way-view.js', 'js/dun/rev-pose.js', 'js/dun/rev-view.js', 'js/dun/gun-bits.js', 'js/dun/big-pose.js', 'js/dun/big-view.js', 'js/dun/big-art.js', 'js/dun/wk.js', 'js/dun/wk-view.js', 'js/dun/wk-art.js', 'js/dun/worn-art.js', 'js/dun/stand-art.js', 'js/dun/still.js', 'js/dun/still-art.js', 'js/dun/lit-view.js', 'js/dun/lit-art.js', 'js/dun/great-view.js', 'js/dun/great-art.js', 'js/dun/nums.js', 'js/dun/ach-page.js', 'js/dun/nu-view.js', 'js/dun/talk.js', 'js/dun/talk-voice.js', 'js/dun/shout.js', 'js/dun/shout-voice.js', 'js/dun/ui.js', 'js/dun/plus.js', 'js/dun/glow.js', 'js/dun/glow-map.js', 'js/dun/forge-grand.js', 'js/dun/pet-feed.js', 'js/dun/pet-parts2.js', // 12-27 新地下城（试玩）
  'js/tale/gate.js', 'js/tale/view.js', 'js/tale/land.js', 'js/tale/core.js', 'js/tale/fight.js', 'js/tale/maps.js', 'js/tale/base.js', 'js/tale/story.js', 'js/tale/story1.js', 'js/tale/story2.js', 'js/tale/meet.js', 'js/tale/icons.js', 'js/tale/fx.js', // 12-26 木剑传说
  'js/learn/dig-gate.js', 'js/dig/web.js', 'js/dig/main.js', 'js/dig/play.js', 'js/dig/map.js', 'js/dig/view.js', 'js/dig/touch.js', 'js/dig/marks.js', 'js/dig/marks2.js', 'js/dig/critters2.js', 'js/dig/quest.js', 'js/dig/guide.js', 'js/dig/pals.js', 'js/dig/foes.js', 'js/dig/critters.js', 'js/dig/models.js', 'js/dig/gl.js', 'js/dig/art.js', 'js/dig/sound.js', // 12-26 青青世界
  'js/play/art.js', 'js/play/boss-act.js', 'js/play/tune.js', 'js/play/rank.js', 'js/play/board.js', 'js/play/brick2.js', 'js/play/go-ai.js', 'js/play/go.js', 'js/play/jungle-ai.js', 'js/play/jungle.js', 'js/play/link.js', 'js/play/match.js', 'js/play/mush.js', 'js/play/pac.js', 'js/play/plane-fit.js', 'js/play/gear.js', 'js/play/hangar.js', 'js/play/bosses.js', 'js/play/tank-fit.js', 'js/play/tank-boss.js', 'js/play/run-fit.js', 'js/play/snow-boss.js', 'js/play/mush-boss.js', 'js/play/plane-lv.js', 'js/play/plane.js', 'js/play/road.js', 'js/play/run.js', 'js/play/run-boss.js', 'js/play/side.js', 'js/play/slice.js', 'js/play/snake.js', 'js/play/sudoku-gen.js', 'js/play/sudoku.js', 'js/play/bomb.js', 'js/play/box-lv.js', 'js/play/box.js', 'js/play/bubble.js', 'js/play/five-ai.js', 'js/play/five.js', 'js/play/gold.js', 'js/play/house.js', 'js/play/kit.js', 'js/play/rules.js', 'js/play/snow.js', 'js/play/tank.js', 'js/play/xq-ai.js', 'js/play/xq.js',
  // 小游戏第二辑（12-26）
  'js/play/tower.js', 'js/play/man.js', 'js/play/man-parts.js', 'js/play/pup.js', 'js/play/pup-parts.js', 'js/play/gd.js', 'js/play/gd-map.js', 'js/play/tower-core.js', 'js/play/tower-lv.js',
  'js/play/track.js', 'js/play/moto.js', 'js/play/moto-lv.js', 'js/play/moto-fit.js', 'js/play/moto-boss.js', 'js/play/race.js', 'js/play/race-fit.js', 'js/play/race-lv.js', 'js/play/hill.js', 'js/play/hill-lv.js', 'js/play/hill-fit.js', 'js/play/duo.js', 'js/play/duo-map.js', 'js/play/dig.js', 'js/play/dig-lv.js', 'js/play/bridge.js', 'js/play/bridge-core.js', 'js/play/bridge-lv.js', 'js/play/bridge-plan.js', 'js/play/bridge-book.js', 'js/play/pipe.js', 'js/play/pipe-lv.js', 'js/play/jump.js', 'js/play/high.js',
  'js/learn/map-geo.js', 'js/learn/mobdex.js', 'js/learn/mv-text.js', 'js/learn/skilltree.js', 'js/learn/xmas.js',
  // 12-22 对战拆成几个文件；卡片详情、注册流程、几个弹框从 app.js 挪出来
  'js/learn/arena-mush.js', 'js/learn/arena-flower.js', 'js/learn/arena-moves.js', 'js/learn/arena-game.js', 'js/learn/arena-ultg.js', 'js/learn/arena-kids.js', 'js/learn/arena-foedraw.js', 'js/learn/foe-pose.js', 'js/learn/foe-art.js', 'js/learn/arena-ult.js', 'js/learn/arena-skin.js', 'js/learn/arena-ultk.js', 'js/learn/arena-ultk2.js', 'js/learn/ult-info.js', 'js/learn/arena-cannon.js', 'js/learn/arena-pressure.js', 'js/learn/arena-pick.js', 'js/learn/arena-end.js', 'js/learn/card.js', 'js/learn/paper.js', 'js/learn/raid.js', 'js/learn/raid-game.js', 'js/learn/raid-ui.js', 'js/learn/raid-words.js', 'js/learn/raid-base.js', 'js/learn/raid-hub.js', 'js/learn/raid-map.js', 'js/learn/raid-spots.js', 'js/learn/raid-q.js', 'js/learn/raid-ask.js', 'js/learn/raid-calc.js', 'js/learn/raid-build.js', 'js/learn/raid-camp.js', 'js/learn/raid-eco.js', 'js/learn/raid-pages.js', 'js/learn/raid-walk.js', 'js/learn/raid-art.js', 'js/learn/onboard.js', 'js/cls/pages.js',
];
// 12-27 对齐到 js/sound.js 的 FILES（以前 41 个里 27 个早就不用了，在用的 sa/ 16 个反而不在）；改了 sound.js 的 FILES 这里跟着改，test-offline.mjs 会查。
// 动作识别模型（vendor/mediapipe，15MB）不再每台设备都预先下：第一次打开运动打卡时下，下过就留在 ASSETS 里（下面 fetch 里 vendor/ 是「有就用缓存，没有就取了存」）
const HEAVY = [
  'fonts/kuaile2.woff2',
  ...['tap.mp3', 'wrong.mp3', 'confirm.mp3', 'drop.mp3', 'hit1.mp3', 'hit2.mp3', 'levelup.mp3', 'fusion.mp3', 'boss16.mp3', 'boss17.mp3', 'boss18.mp3', 'zhurt1.mp3', 'zhurt2.mp3',
    'sa/shoot.mp3', 'sa/pop.mp3', 'sa/sun.mp3', 'sa/coin.mp3', 'sa/plant.mp3', 'sa/win.mp3', 'sa/lose.mp3', 'sa/groan.mp3', 'sa/bossroar.mp3', 'sa/chomp.mp3', 'sa/zdie.mp3',
    'sa/fire.mp3', 'sa/ice.mp3', 'sa/thunder.mp3', 'sa/heal.mp3', 'sa/boom.mp3', 'bgm.mp3'].map((f) => `audio/${f}`),
];
const isHeavy = (path) => /^\/(vendor|audio|fonts)\//.test(path);
const NET_TIMEOUT = 4000;

// 为什么这样改：以前是「缓存优先 + 安装时把 24MB 全下完才切换」，微信内置浏览器里常常下不完，
// 结果一直显示旧版本。后来页面代码改成「网络优先」；12-12 夜脚本、样式又改回同一版本内缓存优先（见 fetch 里的说明），
// 这次不用装完 24MB：缺的文件第一次用到时再下；
// 大文件单独缓存、慢慢补齐，不再挡着新版本上线。

// 一个一个存（12-27）：以前用 cache.addAll，259 个里有一个超时就一个都存不上。现在同时取 6 个，取到一个存一个，返回没存上的。
// 已经在缓存里的不再取（上次装到一半、下次接着装）
async function fill(cache, list) {
  const bad = []; let i = 0;
  const worker = async () => {
    while (i < list.length) {
      const u = list[i++];
      try {
        if (await cache.match(u)) continue;
        const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 30000); // 一个文件半分钟还没下完就算没存上，别把后面的都堵住
        try {
          const res = await fetch(new Request(u, { cache: 'no-cache' }), { signal: ctrl.signal });
          if (!res.ok || res.status !== 200) throw new Error(String(res.status));
          await cache.put(u, res);
        } finally { clearTimeout(timer); }
      } catch { bad.push(u); }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return bad;
}

// 换版（12-27）：以前新版一装好就接管、删旧缓存，可页面在孩子玩的时候会推迟刷新——这段时间页面是旧代码，新点开的模块却是新的，对不上。
// 现在装好以后先问一声开着的页面：有页面回「hold」（它会等孩子闲下来再发「skip」），就等着，旧版和旧缓存照常用；
// 3 秒没有页面回（没有开着的页面、页面是不认识这句话的老版本、页面坏了）就和以前一样直接接管，不会卡在旧版。
// 第一次安装（还没有旧版在管页面）也是直接接管。
let onHold = null;
self.addEventListener('message', (e) => {
  const t = e.data && e.data.type;
  if (t === 'skip') self.skipWaiting();
  else if (t === 'hold' && onHold) onHold();
});
async function pageWillAsk() {
  if (!self.registration.active) return false;
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (!pages.length) return false;
  const answer = new Promise((ok) => { onHold = () => ok(true); setTimeout(() => ok(false), 3000); });
  pages.forEach((p) => p.postMessage({ type: 'sw-waiting' }));
  return answer;
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const bad = await fill(cache, CORE);
    // 必需的没存全：这次安装算失败，浏览器接着用旧版（旧缓存还在），下次检查更新时再装
    const lost = bad.filter((u) => MUST.includes(u));
    if (lost.length) throw new Error(`必需的文件没存上：${lost.join(' ')}`);
    // 其余的没存上不拦：接管以后在后台补（activate），补不上的第一次用到时再下
    if (!(await pageWillAsk())) await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![CACHE, ASSETS, IMG_CACHE, SPRITES].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
  // 后台慢慢补齐：安装时没存上的页面代码，再是大文件（字体、音效）。失败了不影响使用，用到时再下
  (async () => {
    try { await fill(await caches.open(CACHE), CORE); } catch { /* 用到时再下 */ }
    const c = await caches.open(ASSETS);
    for (const u of HEAVY) {
      try { if (!(await c.match(u))) await c.add(u); } catch { /* 下次再补 */ }
    }
  })();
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
  // 代码一变 sw.js 就变，浏览器装上新的 Service Worker、换一个新缓存，等页面闲下来接管、删掉旧的，页面自动刷新一次（app.js 的 controllerchange）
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
