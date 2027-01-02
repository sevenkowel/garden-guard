#!/usr/bin/env bash
# 电脑上的全套检查（12-28）：仓库改成私人的以后，GitHub 每月的免费时间有限，那边只跑快检查；界面检查、加载检查、假人试玩改在这里跑，一样不少
#   ./scripts/check-all.sh          全跑一遍，过了就在 GitHub 上给这次提交记一笔「电脑全套检查」（合并、发布要看它）
#   LANES=2 ./scripts/check-all.sh  同时只跑两路（别人也在用这台电脑时，慢几分钟）
#   ./scripts/check-all.sh --mark   已经跑过了，只是当时还没推上去：推完补记
#   ./scripts/check-all.sh --ok 提交号   只看这次提交过没过（merge.sh、release.sh 用）
# 只认提交好的代码：有没提交的改动不跑，中间代码被换了不算数。没过的先单独重跑：node scripts/test-play.mjs 组名
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
NAME=电脑全套检查; DIR="$(cd "$(git rev-parse --git-common-dir)" && pwd)/gg-check"; mkdir -p "$DIR"
passed() { [[ "$(gh api "repos/{owner}/{repo}/commits/$1/status" --jq "[.statuses[] | select(.context == \"$NAME\")][0].state" 2>/dev/null)" == success ]]; }
if [[ "${1:-}" == --ok ]]; then
  S="$(git rev-parse -q --verify "${2:-HEAD}^{commit}")" || { echo "✗ 本机没有这次提交，先 git fetch"; exit 1; }
  passed "$S" && exit 0
  # 合并进 main 会多出一个新的提交号；内容和合并前那次一模一样，就认那次的结果，不用再跑
  P="$(git rev-parse -q --verify "$S^2")" && [[ "$(git rev-parse "$S^{tree}")" == "$(git rev-parse "$P^{tree}")" ]] && passed "$P" && exit 0
  exit 1
fi
SHA="$(git rev-parse HEAD)"
mark() {
  gh api "repos/{owner}/{repo}/statuses/$SHA" -f state=success -f context="$NAME" -f description="$(cat "$DIR/$SHA")" >/dev/null 2>&1 && { echo "✓ 已经在 GitHub 上记好：${SHA:0:8} $NAME 通过"; return 0; }
  echo "! 检查过了，但没记上（多半是还没推上去）。推完运行：./scripts/check-all.sh --mark"; return 1
}
if [[ "${1:-}" == --mark ]]; then [[ -f "$DIR/$SHA" ]] || { echo "✗ ${SHA:0:8} 还没在这台电脑上全跑通过"; exit 1; }; mark; exit; fi
[[ -z "${1:-}" ]] || { sed -n 2,7p "$0"; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo "✗ 有没提交的改动，先提交再跑（不然不知道查的是哪一版）"; exit 1; }
[[ -d scripts/mini-test/node_modules/esbuild ]] || { echo "✗ 先装一次工具：npm ci --prefix scripts/mini-test"; exit 1; }
# 试玩的组名写在下面：GitHub 上加了新组、这里忘了写，就会悄悄少查一组
[[ "$(sed -n 's/^ *group: \[\(.*\)\].*/\1/p' .github/workflows/check.yml | tr -d ' ' | tr ',' '\n' | sort | xargs)" == "adv advb alone battle boss city pages phone1 phone2 play sky" ]] || { echo "✗ check.yml 里试玩的组变了，scripts/check-all.sh 也要跟着改"; exit 1; }
T="$(mktemp -d)"; T0=$SECONDS; bad=0; pids=(); names=()
go() { local n="$1"; shift; ( s=$SECONDS; "$@" >"$T/$n" 2>&1; rc=$?; echo $((SECONDS - s)) >"$T/$n.t"; exit $rc ) & pids+=($!); names+=("$n"); }
finish() {
  local i n; for i in "${!pids[@]}"; do n="${names[$i]}"
    if wait "${pids[$i]}"; then echo "✓ ${n}（$(cat "$T/$n.t") 秒）"; grep '^! 第二次才过' "$T/$n"; else bad=1; echo "✗ ${n} 没过（全文 ${T}/${n}）"; grep -E '^[[:space:]]*✗' "$T/$n" | head -20 | cut -c1-400; fi
  done; pids=(); names=()
}
ui() { node scripts/check-ui.mjs --shots && node scripts/check-ui.mjs --load && node scripts/check-login.mjs && node scripts/test-admin-ui.mjs && node scripts/test-sw.mjs; }
# 快检查有每项 60 秒的限时，先单独跑；没过就不往下跑了
go 快检查 ./scripts/check.sh; finish
if (( ! bad )); then
  # 互不相干的分三路同时跑；alone 那组量走位和手感，旁边不能抢电脑，放最后
  go 界面和加载 ui; go 试玩一 node scripts/test-play.mjs play boss battle sky; (( ${LANES:-3} < 3 )) && finish; go 试玩二 node scripts/test-play.mjs adv advb pages city phone1 phone2; finish
  go 试玩三 node scripts/test-play.mjs alone; finish
fi
[[ "$(git rev-parse HEAD)" == "$SHA" && -z "$(git status --porcelain)" ]] || { echo "✗ 跑的时候代码被换了，这次不算"; exit 1; }
if (( bad )); then echo "—— 没全过，不能合并。一共 $((SECONDS - T0)) 秒"; exit 1; fi
rm -r "$T"; echo "电脑上全跑过，$((SECONDS - T0)) 秒" >"$DIR/$SHA"; echo "—— 全部通过，一共 $((SECONDS - T0)) 秒"; mark
