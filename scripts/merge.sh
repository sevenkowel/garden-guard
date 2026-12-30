#!/usr/bin/env bash
# 合并一个 PR（12-27）：GitHub 上的自动检查全绿才合并，有红的、还在跑的就不合。用户说「合并」以后才跑
#   ./scripts/merge.sh 18          先看检查，再问一句「真的合并吗」
#   ./scripts/merge.sh 18 --yes    用户已经亲口说过「合并」，不再问（AI 工具用这个）
# 不要直接用 gh pr merge：检查是红的它也照样合（GitHub 免费版锁不住私有仓库的 main）
# 12-28：仓库是私人的时候，GitHub 只跑快检查，还要在电脑上跑过 ./scripts/check-all.sh 才合（只改文档的不用）
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
N=""; YES=0
for a in "$@"; do case "$a" in --yes) YES=1 ;; ''|*[!0-9]*) echo "✗ 看不懂「${a}」。用法：./scripts/merge.sh PR号 [--yes]"; exit 1 ;; *) N="$a" ;; esac; done
[[ -n "$N" ]] || { echo "用法：./scripts/merge.sh PR号 [--yes]"; exit 1; }
command -v gh >/dev/null || { echo "✗ 没装 gh（GitHub 的命令行工具）"; exit 1; }
INFO="$(gh pr view "$N" --json state,title,isDraft,mergeable -q '.state + "\t" + (.isDraft | tostring) + "\t" + .mergeable + "\t" + .title')" || { echo "✗ 找不到 PR #$N"; exit 1; }
IFS=$'\t' read -r STATE DRAFT MERGEABLE TITLE <<<"$INFO"
[[ "$STATE" == OPEN ]] || { echo "✗ PR #$N 不是打开的（${STATE}）"; exit 1; }
[[ "$DRAFT" == false ]] || { echo "✗ PR #$N 还是草稿"; exit 1; }
[[ "$MERGEABLE" != CONFLICTING ]] || { echo "✗ PR #$N 和 main 有冲突，先把 main 合进分支解决掉"; exit 1; }
# bucket：pass 过了、skipping 跳过（只改文档时试玩和界面检查会跳过）、fail / cancel 红的、pending 还在跑
ROWS="$(gh pr checks "$N" --json name,bucket -q '.[] | .bucket + "\t" + .name' 2>&1)" || { [[ "$ROWS" == *"no checks"* ]] && ROWS="" || { echo "✗ 查不到检查结果：$ROWS"; exit 1; }; }
[[ -n "$ROWS" ]] || { echo "✗ PR #$N 上一项检查都没有（刚推上去就等一分钟；一直没有就是自动检查没跑起来），不合并"; exit 1; }
RED="$(grep -E $'^(fail|cancel)\t' <<<"$ROWS" | cut -f2)"; WAIT="$(grep -E $'^pending\t' <<<"$ROWS" | cut -f2)"; ODD="$(grep -vE $'^(pass|skipping|fail|cancel|pending)\t' <<<"$ROWS")"
PASS="$(grep -cE $'^pass\t' <<<"$ROWS")"; SKIP="$(grep -cE $'^skipping\t' <<<"$ROWS")"
if [[ -n "$RED$WAIT$ODD" ]]; then
  echo "✗ PR #${N}「${TITLE}」的检查还没全绿，不合并"
  [[ -n "$RED" ]] && { echo "  红的："; sed 's/^/    ✗ /' <<<"$RED"; }
  [[ -n "$WAIT" ]] && { echo "  还在跑："; sed 's/^/    … /' <<<"$WAIT"; }
  [[ -n "$ODD" ]] && { echo "  看不懂的状态："; sed 's/^/    ? /' <<<"$ODD"; }
  echo "  细节：gh pr checks $N"; exit 1
fi
(( PASS > 0 )) || { echo "✗ PR #$N 的检查全是跳过的，没有一项真的跑过，不合并"; exit 1; }
# 电脑上记的「电脑全套检查」也会列在这里：GitHub 那边没启动（比如付款没成功）时只剩它一个绿的，不能算过（12-29）
grep -qxF $'pass\t快检查' <<<"$ROWS" || { echo "✗ PR #$N 在 GitHub 上没跑过「快检查」（多半是自动检查没启动，看看付款设置），不合并"; exit 1; }
echo "✓ PR #${N}「${TITLE}」：$PASS 项检查通过$( (( SKIP )) && echo "，$SKIP 项跳过")"
if [[ "$(gh repo view --json isPrivate -q .isPrivate)" != false ]]; then
  FILES="$(gh api "repos/{owner}/{repo}/pulls/$N/files" --paginate --jq '.[] | .filename, (.previous_filename // empty)')" || { echo "✗ 查不到这个 PR 改了什么"; exit 1; }
  if [[ -z "$FILES" ]] || grep -qvE '^(docs/|小程序资料/)|\.md$' <<<"$FILES"; then
    git fetch -q origin "pull/$N/head"; HEAD_SHA="$(gh pr view "$N" --json headRefOid -q .headRefOid)"
    ./scripts/check-all.sh --ok "$HEAD_SHA" || { echo "✗ 这个 PR 最新的代码还没在电脑上全跑过：切到它的分支跑 ./scripts/check-all.sh，过了再合并"; exit 1; }
    echo "✓ 电脑上的全套检查也过了"
  else echo "✓ 只改了文档，不用跑全套检查"; fi
fi
if (( ! YES )); then
  [[ -t 0 ]] || { echo "✗ 没有人能回答确认。用户亲口说了「合并」，就加 --yes 再跑"; exit 1; }
  read -r -p "真的把它合并进 main 吗？输入 y 再回车：" A; [[ "$A" == y || "$A" == Y ]] || { echo "没合并"; exit 1; }
fi
gh pr merge "$N" --merge && echo "✓ 已合并进 main。要发布的话等 main 上的自动检查跑完，再跑 ./deploy/release.sh 版本号"
