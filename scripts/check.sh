#!/usr/bin/env bash
# 一键自测（12-22）：提交、发布前跑一遍，几项同时跑，约 10 秒。./scripts/check.sh
# 发布前加 --ui，多查一遍界面（字、对比、按钮、木框，约 3 分钟）：./scripts/check.sh --ui
# 同时跑几项看机器有几个核（12-30）：以前四十几项一起上，GitHub 只有 4 个核，每一项都慢好几倍、超过 60 秒被停掉。JOBS=几 可以改
# 轮到了才开始算时间，每一项最多跑 60 秒（LIMIT=秒数 可以改），超了就停掉算没过；一项的最后一行以「跳过」开头，显示成「–」不算通过也不算错（12-27）
cd "$(dirname "$0")/.." || exit 1
T="$(mktemp -d)"; names=(); pids=(); LIMIT="${LIMIT:-60}"
cores="$(getconf _NPROCESSORS_ONLN 2>/dev/null || echo 4)"; JOBS="${JOBS:-$((cores + 2))}" # 多 2 项：有几项大半时间在等，不占核
mkfifo "$T/.q" && exec 9<>"$T/.q" && for ((i = 0; i < JOBS; i++)); do printf . >&9; done # 一个点是一个位子，拿到才开跑，跑完放回去
# run 名字 命令…：放到后台跑，输出存到 $T/名字，用了几秒存 .t，超时了留一个 .late
run() {
  local n="$1" lim="${LIM:-$LIMIT}"; shift; names+=("$n"); read -r -n1 -u9 _
  (
    s=$SECONDS; "$@" >"$T/${n}" 2>&1 9>&- & c=$!
    # macOS 没有 timeout 命令：另起一个小闹钟，到点把这一项和它带出来的进程停掉
    ( trap 'kill $z 2>/dev/null; exit 0' TERM; sleep "$lim" & z=$!; wait $z; : >"$T/${n}.late"; echo "$lim" >"$T/${n}.late"; pkill -P $c 2>/dev/null; kill $c 2>/dev/null; sleep 1; kill -9 $c 2>/dev/null ) >/dev/null 2>&1 9>&- & w=$!
    wait $c; rc=$?; kill $w 2>/dev/null; echo $((SECONDS - s)) >"$T/${n}.t"; [[ -e "$T/${n}.late" ]] && rc=124; printf . >&9; exit $rc
  ) 2>/dev/null & pids+=($!)
}
has() { [[ -f "$1" ]]; } # 别的分支加的自测：文件在才跑，合并进来就自动生效
# 慢的排前面，免得最后只剩它一项在跑。一项在 GitHub 上超过 30 秒就拆开，像下面这两个：一段一项，加新的段要加进名单
# 代码写法（12-27）：没定义的名字、重复的键这类真错，规则在 eslint.config.mjs；没装 eslint 就写「跳过」
run 代码写法 bash -c 'E=scripts/mini-test/node_modules/.bin/eslint; [[ -x $E ]] || { echo "跳过：没装 eslint（npm ci --prefix scripts/mini-test）"; exit 0; }; $E . && echo "没有写错的地方"'
for p in 规矩 升级1 升级2 新招 半路剑客 半路格斗家 半路枪手; do run "新地下城·$p" node scripts/test-dun.mjs $p; done
run 雾海格斗家三招 node scripts/test-dun-fist.mjs
for p in 说明 剑客 格斗家 枪手 规矩 乱打 退点; do run "雾海被动·$p" node scripts/test-dun-pas.mjs $p; done
run 雾海剑客满势 node scripts/test-dun-full.mjs
for p in sword fist gun; do run "雾海装备图鉴·$p" node scripts/test-dun-book.mjs $p; done
for p in w1 w2 w3; do run "鲸背码头大王·$p" node scripts/test-dun-pier.mjs $p; done
for p in 小怪 收集 间数; do run "雾海藏宝馆·$p" node scripts/test-dun-foes.mjs $p; done
run 出题 node scripts/test-learn.mjs
has scripts/test-baddata.mjs && run 坏记录 node scripts/test-baddata.mjs
run 创作对战强弱 node scripts/sim-duel.mjs
run 密钥和数据 node scripts/test-safe.mjs
run 密钥检查自测 node scripts/test-safe-links.mjs
run 推送拦截 ./scripts/test-hooks.sh
run 离线清单 node scripts/test-offline.mjs
run 原创名字 node scripts/test-own.mjs
run 名字和导入 node scripts/test-names.mjs
run 手机没有的功能 node scripts/test-phone-api.mjs
run 圆角框 node scripts/test-round-rect.mjs
run 互动课 node scripts/test-courses.mjs
run 花园行动出题 node scripts/test-raid.mjs
run 花园行动局外 node scripts/test-raid-base.mjs
run 花园工坊 node scripts/test-workshop.mjs
run 阳光银行 node scripts/test-bank.mjs
run 家长中心 node scripts/test-parent.mjs
run 试卷错题 node scripts/test-paper.mjs
run 动作计数 node scripts/test-pose.mjs
run 动作试验页 node scripts/test-motion-page.mjs
run 成就勋章 node scripts/test-medal.mjs
run 用心闯塔 node scripts/test-tower.mjs
run 造桥 node scripts/test-bridge.mjs
run 冒险新关卡 node scripts/test-adv2.mjs
run 木剑传说 node scripts/test-tale.mjs
run 阳光规矩 node scripts/test-sun.mjs
run 用阳光买 node scripts/test-sunshop.mjs
run 万象进化 node scripts/test-evo.mjs
run 雾海伤害数字 node scripts/test-dun-nums.mjs
run 雾海血条 node scripts/test-dun-blood.mjs
run 雾海小怪动作 node scripts/test-dun-mob.mjs
for p in z1 z2 z3; do run "雾海大雾之城·$p" node scripts/test-dun-city.mjs $p; done
run 雾海破绽不收短 node scripts/test-dun-weak.mjs
for p in 旧三档 大王 三选一 记录 关着; do run "雾海大王连战·$p" node scripts/test-dun-rush.mjs $p; done
run 雾海十二种武器 node scripts/test-dun-weapon.mjs
run 雾海神话和新掉落 node scripts/test-dun-myth.mjs
run 雾海头顶称号 node scripts/test-dun-title.mjs
run 雾海宠物 node scripts/test-dun-pet.mjs
run 雾海宠物长大 node scripts/test-dun-petgrow.mjs
run 雾海枪手五处 node scripts/test-dun-gun5.mjs
run 雾海枪手打半空 node scripts/test-dun-gunair.mjs
run 雾海枪手打罐子 node scripts/test-dun-jars.mjs
run 雾海强化 node scripts/test-dun-plus.mjs
run 雾海试玩面板 node scripts/test-dun-try.mjs
run 雾海套装光环 node scripts/test-dun-aura.mjs
run 自测收尾 node scripts/test-tidy.mjs
run 少写硬盘 node scripts/test-disk.mjs
run 自测开进程 node scripts/test-pool.mjs
run 增量同步 node scripts/test-sync.mjs
run 本机存储 node scripts/test-bigstore.mjs
run 今天能做什么 node scripts/test-today.mjs
has scripts/test-server.mjs && run 服务器登录 node scripts/test-server.mjs
run 管理后台 node scripts/test-admin.mjs
run 监控历史 node scripts/test-hist.mjs
run 后台文字 node scripts/test-admin-words.mjs
run 登录记录 node scripts/test-login.mjs
run AI口子 node scripts/test-ai.mjs
run 账单和出图用量 node scripts/test-bill.mjs
run 拍题讲解 node scripts/test-ask.mjs
run 我的创作 node scripts/test-make.mjs
run 创作命令行 node scripts/test-makecli.mjs
run 多家庭 node scripts/test-family.mjs
run 总开关 node scripts/test-switch.mjs
has scripts/test-spcache.mjs && run 图片缓存 node scripts/test-spcache.mjs
has scripts/pack-web.mjs && run 网页大小 node scripts/pack-web.mjs --check
run 四个时间 node scripts/test-tod.mjs
run 样式规矩 node scripts/test-style.mjs
run 小程序一致 ./scripts/sync-core.sh --check
run 试玩分组 env LIST=1 node scripts/test-play.mjs
run 开发版换图名单 python3 scripts/ship-sprites.py --check
run 小程序引用 node scripts/test-mini-paths.mjs
run 小程序样式 ./scripts/test-wxss.sh
run 小程序大小 node scripts/pack-mini.mjs --check
[[ "${1:-}" == --ui ]] && LIM=900 run 界面检查 node scripts/check-ui.mjs
[[ "${1:-}" == --ui ]] && LIM=600 run 加载页收掉时图齐不齐 node scripts/check-ui.mjs --load
bad=0; skip=0; t0=$SECONDS
for i in "${!pids[@]}"; do
  n="${names[$i]}"; wait "${pids[$i]}"; rc=$?; f="$T/${n}"; sec="$(cat "$f.t" 2>/dev/null || echo 0)"; took=""; (( sec > 3 )) && took="（$sec 秒）"
  last="$(grep -v '^[[:space:]]*$' "$f" | tail -1 | cut -c1-300)"; last="${last#✓ }"
  if [[ -e "$f.late" ]]; then bad=1; echo "✗ ${n} 没通过：超过 $(cat "$f.late") 秒还没跑完，停掉了（真要这么久就用 LIMIT=秒数 ./scripts/check.sh）"; grep -E '^[[:space:]]*✗' "$f" | cut -c1-600; tail -15 "$f" | grep -vE '^[[:space:]]*✗' | cut -c1-600
  elif (( rc != 0 )); then bad=1; echo "✗ ${n} 没通过${took}："; grep -E '^[[:space:]]*✗' "$f" | cut -c1-600; tail -15 "$f" | grep -vE '^[[:space:]]*✗' | cut -c1-600
  elif [[ "$last" =~ ^[-–]?[[:space:]]*跳过 ]]; then skip=$((skip + 1)); echo "– ${n}：跳过${last#*跳过}"
  else echo "✓ ${n}：${last:-通过}${took}"; fi
done
rm -rf "$T"
if (( bad )); then echo "—— 有没通过的，先修好再提交"; elif (( skip )); then echo "—— 全部通过（$skip 项跳过没查，见上面的「–」），一共 $SECONDS 秒"; else echo "—— 全部通过，一共 $SECONDS 秒"; fi
exit $bad
