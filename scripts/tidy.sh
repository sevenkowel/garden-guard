#!/usr/bin/env bash
# 收拾分支和文件夹（12-27）：列出已经合并进 main 的本地分支，和它们占着的 worktree 文件夹
#   ./scripts/tidy.sh            只列，什么都不删
#   ./scripts/tidy.sh --delete   一个一个问，回答 y 才删（文件夹里有没提交的改动不删；只删这台电脑上的，GitHub 上的不动）
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
DEL=0; [[ "${1:-}" == --delete ]] && DEL=1
[[ -z "${1:-}" || $DEL == 1 ]] || { echo "用法：./scripts/tidy.sh [--delete]"; exit 1; }
git rev-parse --verify -q origin/main >/dev/null || { echo "✗ 这里没有 origin/main，先 git fetch"; exit 1; }
echo "按这台电脑上次拿到的 origin/main 算（$(git log -1 --format='%cd %h' --date=format:'%m-%d %H:%M' origin/main)）。想要最新的先跑 git fetch"
CUR="$(git branch --show-current)"; n=0; gone=0
# 每个分支占着哪个文件夹
wt_of() { git worktree list --porcelain | awk -v b="refs/heads/$1" '/^worktree /{w=substr($0,10)} /^branch /{if($2==b)print w}'; }
while read -r b; do
  [[ -z "$b" || "$b" == main ]] && continue
  n=$((n + 1)); w="$(wt_of "$b")"; note=""
  [[ "$(git rev-parse "$b")" == "$(git rev-parse origin/main)" ]] && note="（和 main 一模一样：可能是刚开的、还没开始改，删之前想一下）"
  [[ "$b" == "$CUR" ]] && note="（你现在就在这个分支上，不会删）"
  echo "· ${b}　最后改动 $(git log -1 --format='%cd' --date=format:'%Y-%m-%d' "$b")${w:+　文件夹 $w}$note"
  (( DEL )) || continue; [[ "$b" == "$CUR" ]] && continue
  [[ -t 0 ]] || { echo "✗ 没有人能回答确认，不删"; exit 1; }
  if [[ -n "$w" ]]; then
    if [[ -n "$(git -C "$w" status --porcelain 2>/dev/null)" ]]; then echo "  文件夹里有没提交的改动，不删"; continue; fi
    read -r -p "  删掉文件夹 $w 和分支 $b 吗？y / N：" A </dev/tty; [[ "$A" == y || "$A" == Y ]] || { echo "  留着"; continue; }
    git worktree remove "$w" || { echo "  文件夹没删掉，分支也留着"; continue; }
  else
    read -r -p "  删掉分支 $b 吗？y / N：" A </dev/tty; [[ "$A" == y || "$A" == Y ]] || { echo "  留着"; continue; }
  fi
  git branch -d "$b" && gone=$((gone + 1))
done < <(git for-each-ref --format='%(refname:short)' --merged origin/main refs/heads)
if (( n == 0 )); then echo "✓ 没有已经合并、可以收拾的分支"; elif (( DEL )); then echo "—— 删了 $gone 个"; else echo "—— 一共 $n 个已经合并进 main 的分支。要删的话：./scripts/tidy.sh --delete（一个一个问）"; fi
echo "还没合并的分支有 $(git for-each-ref --format='%(refname:short)' --no-merged origin/main refs/heads | wc -l | tr -d ' ') 个，文件夹一共 $(git worktree list | wc -l | tr -d ' ') 个（这些都不动）"
