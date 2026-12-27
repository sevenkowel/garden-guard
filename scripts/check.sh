#!/usr/bin/env bash
# 一键自测（12-22）：提交、发布前跑一遍，几项同时跑，约 10 秒。./scripts/check.sh
# 发布前加 --ui，多查一遍界面（字、对比、按钮、木框，约 20 秒）：./scripts/check.sh --ui
cd "$(dirname "$0")/.." || exit 1
T="$(mktemp -d)"; names=(); pids=()
run() { local n="$1"; shift; names+=("$n"); ( "$@" >"$T/$n" 2>&1 ) & pids+=($!); }
run 密钥和数据 node scripts/test-safe.mjs
run 离线清单 node scripts/test-offline.mjs
run 名字和导入 node scripts/test-names.mjs
run 出题 node scripts/test-learn.mjs
run 互动课 node scripts/test-courses.mjs
run 花园行动出题 node scripts/test-raid.mjs
run 花园行动局外 node scripts/test-raid-base.mjs
run 花园工坊 node scripts/test-workshop.mjs
run 阳光银行 node scripts/test-bank.mjs
run 试卷错题 node scripts/test-paper.mjs
run 动作计数 node scripts/test-pose.mjs
run 动作试验页 node scripts/test-motion-page.mjs
run 成就勋章 node scripts/test-medal.mjs
run 用心闯塔 node scripts/test-tower.mjs
run 造桥 node scripts/test-bridge.mjs
run 冒险新关卡 node scripts/test-adv2.mjs
run 木剑传说 node scripts/test-tale.mjs
run 小芽大进化 node scripts/test-evo.mjs
run 增量同步 node scripts/test-sync.mjs
run 本机存储 node scripts/test-bigstore.mjs
run 小程序一致 ./scripts/sync-core.sh --check
run 试玩分组 env LIST=1 node scripts/test-play.mjs
run 小程序引用 node scripts/test-mini-paths.mjs
run 小程序样式 ./scripts/test-wxss.sh
run 小程序大小 node scripts/pack-mini.mjs --check
[[ "${1:-}" == --ui ]] && run 界面检查 node scripts/check-ui.mjs
bad=0
for i in "${!pids[@]}"; do
  if wait "${pids[$i]}"; then echo "✓ ${names[$i]}：$(tail -1 "$T/${names[$i]}")"; else bad=1; echo "✗ ${names[$i]} 没通过："; tail -15 "$T/${names[$i]}"; fi
done
rm -rf "$T"; exit $bad
