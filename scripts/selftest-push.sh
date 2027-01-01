#!/usr/bin/env bash
# 把还没合并的代码推到 GitHub 上跑自测（27-1-1，TAI-107），在自己的工作区里跑：
#   scripts/selftest-push.sh 名字 单子文件 [看过图]     → 推到 selftest/名字，打印运行网址
# 推的是「以最新 main 为底的一个新提交」，内容和现在的 HEAD 一模一样，只多出单子和自测流程那几个文件：中间的提交历史不公开，自己的分支一点不动
# 推送前的钩子照常跑，没过就推不上去；图要先自己看过（不能有别的游戏的画面），再加「看过图」。说明见 docs/功能/自测搬到GitHub.md
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)" # 流程文件从这个脚本所在的那一份拿：还没合并进 main 的时候，别的工作区也能直接用
NAME="${1:-}"; LIST="${2:-}"; SEEN="${3:-}"
[[ "$NAME" =~ ^[a-z0-9][a-z0-9._-]*$ && -f "$LIST" ]] || { sed -n 2,5p "$0"; exit 1; }
LIST="$(cd "$(dirname "$LIST")" && pwd)/$(basename "$LIST")"
cd "$(git rev-parse --show-toplevel)"
[[ -z "$(git status --porcelain)" ]] || { echo "✗ 有没提交的改动：先提交，不然 GitHub 上跑的不是你现在看到的这一份"; exit 1; }
git fetch -q origin main
SHA="$(git rev-parse HEAD)"; MAIN="$(git rev-parse origin/main)"
I="$(git rev-parse --absolute-git-dir)/selftest-index"; trap 'rm -f "$I"' EXIT # 用单独的暂存区拼，不碰工作区和自己的暂存区
export GIT_INDEX_FILE="$I"; rm -f "$I"; git read-tree "$SHA"
put() { git update-index --add --cacheinfo "$3,$(git hash-object -w "$1"),$2"; }
put "$LIST" .github/selftest-list.txt 100644
put "$HERE/.github/workflows/selftest.yml" .github/workflows/selftest.yml 100644
put "$HERE/scripts/selftest.mjs" scripts/selftest.mjs 100644
put "$HERE/scripts/selftest-sec.json" scripts/selftest-sec.json 100644 # 每条以前用了几秒，分台要用
NEW="$(git commit-tree "$(git write-tree)" -p "$MAIN" -m "自测用：${NAME}，内容同 ${SHA:0:8}，不合并")"
unset GIT_INDEX_FILE
echo "自测提交 ${NEW:0:8} = ${SHA:0:8} 加上："; git -c core.quotepath=off diff --name-status "$SHA" "$NEW"
node "$HERE/scripts/test-safe.mjs" "$NEW"; node "$HERE/scripts/selftest.mjs" look "$NEW" $SEEN # 钩子里还会再查一遍同样的
[[ -n "${DRY:-}" ]] && { echo "DRY：没有推"; exit 0; }
# 新钩子只查要推的那个提交（几秒），不用排队；还是旧钩子的话会在本机跑整套快检查，要走排队脚本
RUN=""; grep -q gg-selftest "$(git rev-parse --git-path hooks)/pre-push" 2>/dev/null || { RUN="$HOME/.orca/bots/linear/skills/queue-run/run.sh"; [[ -x "$RUN" ]] || RUN=""; }
GG_SEEN="$SEEN" $RUN git push origin "+$NEW:refs/heads/selftest/$NAME"
for _ in 1 2 3 4 5 6; do sleep 5; U="$(gh run list --workflow selftest.yml --branch "selftest/$NAME" --commit "$NEW" -L 1 --json url --jq '.[0].url // empty' 2>/dev/null || true)"; [[ -n "$U" ]] && break; done
echo "✓ 推上去了。网址：${U:-还没出来，过一会儿看 gh run list --branch selftest/$NAME}"
