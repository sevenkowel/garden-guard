#!/usr/bin/env bash
# 装一道推送前的拦截（12-26）：main 只能走 PR 合并，不能直接推。换新电脑、重新下载代码后跑一次
# （GitHub 免费版锁不住私有仓库的 main，所以拦在这台电脑上）
# 27-1-1（TAI-107）：推送前不在本机跑整套 check.sh 了，GitHub 上的「快检查」跑的是同一份，没过合并不了。本机只查推上去就收不回来的、和只有这台电脑查得了的：
#   密钥（连中间每个提交一起查，和本机存的密钥逐字比）；动了样式时，小程序样式能不能编译（要微信开发者工具里的编译器，不会开窗口）
#   推到 selftest/** 的规矩多几条，见 docs/功能/自测搬到GitHub.md
# 所有工作区共用一份钩子。改了下面的钩子、或者它用的三个脚本，把 VER 加一：旧工作区里的老脚本就不会把新钩子换回去
set -euo pipefail
VER=2
HOOKS="$(cd "$(git rev-parse --git-common-dir)" && pwd)/hooks"; P="$HOOKS/pre-push"; HERE="$(cd "$(dirname "$0")" && pwd)"
HAVE="$(sed -n 's/^# 钩子版本 \([0-9][0-9]*\)$/\1/p' "$P" 2>/dev/null | head -1 || true)"
if [[ "${HAVE:-0}" -gt "$VER" ]]; then
  echo "✗ 没有装：现在的钩子是第 $HAVE 版，这个脚本里的是第 $VER 版，装了就倒退了。先把这个工作区接上最新的 main 再跑；真的要换回旧的，先自己删掉 $P"; exit 1
fi
mkdir -p "$HOOKS"
for f in test-safe.mjs selftest.mjs test-wxss.sh; do cp "$HERE/$f" "$HOOKS/gg-$f.new" && mv -f "$HOOKS/gg-$f.new" "$HOOKS/gg-$f"; done # 钩子用这几份查：正在推的工作区里的可能还是旧的
cat > "$P.new" <<HOOK
#!/usr/bin/env bash
# 由 scripts/install-hooks.sh 装的，别手改：改那个脚本再重新跑一次
# 钩子版本 $VER
HOOK
cat >> "$P.new" <<'HOOK'
far="${1:-origin}"; tests=(); rest=(); heavy=0
while read -r _ sha ref _; do
  if [[ "$ref" == refs/heads/main ]]; then echo "✗ 不能直接推到 main：开个分支，提 PR，检查过了再合并（见 docs/发布流程.md）"; exit 1; fi
  [[ "$sha" =~ ^0+$ ]] && continue
  if [[ "$ref" == refs/heads/selftest/?* ]]; then tests+=("$sha"); else rest+=("$sha"); fi
done
# 只是删远端分支、或者没有东西要推：不用查
(( ${#tests[@]} + ${#rest[@]} )) || exit 0
top="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
H="$(cd "$(git rev-parse --git-common-dir)" && pwd)/hooks"
has() { local y; y="$(git show "$1:$2" 2>/dev/null || true)"; [[ "$y" == *"$3"* ]]; }

# 一、推到 selftest/** 的：推上去就公开了，查的都是要推的那个提交，不是工作区
#   那边真的会跑快检查：提交里有完整的自测流程，没有就在本机全跑；只有一个提交，底下就是 main：不然没查过的中间提交也跟着公开
#   没有密钥、服务器地址、孩子的名字、不能推的文件夹；有新图要先看过（selftest-push.sh 后面写「看过图」）
for c in ${tests[@]+"${tests[@]}"}; do
  { has "$c" .github/workflows/selftest.yml "branches: ['selftest/**']" && has "$c" .github/workflows/selftest.yml '- run: node scripts/selftest.mjs quick' && has "$c" scripts/selftest.mjs "cmd: './scripts/check.sh'" && git cat-file -e "$c:scripts/check.sh" 2>/dev/null; } || { echo "这个提交里没有完整的自测流程，在本机跑快检查"; heavy=1; }
  [[ "$(git rev-list --count "$c" --not origin/main)" == 1 ]] || { echo "✗ 推到 selftest/ 的只能是 main 上面的一个提交，不然中间的提交也会公开：用 scripts/selftest-push.sh 推"; exit 1; }
  node "$H/gg-test-safe.mjs" "$c" && node "$H/gg-selftest.mjs" look "$c" ${GG_SEEN:-} || { echo "✗ 没有推"; exit 1; }
done

# 二、别的分支和版本号：整套快检查开了合并请求以后在 GitHub 上跑，没过合并不了（merge.sh 只认那边的结果）
for c in ${rest[@]+"${rest[@]}"}; do
  node "$H/gg-test-safe.mjs" "$c" --new "$far" || { echo "✗ 没有推"; exit 1; }
  # 样式：GitHub 上没有微信的编译器，那边是「跳过」，有一条它不认的写法小程序就整个白屏
  if ! git diff --quiet "origin/main...$c" -- 'public/*.css' miniprogram/web/web.wxss scripts/build-mini-css.mjs scripts/sync-web.mjs scripts/sync-core.sh 2>/dev/null; then
    "$H/gg-test-wxss.sh" "$c" || { echo "✗ 小程序样式编译不了，没有推"; exit 1; }
  fi
  has "$c" .github/workflows/check.yml '- run: ./scripts/check.sh' || { echo "这个提交里没有 GitHub 上的快检查，在本机跑"; heavy=1; }
done

if (( heavy )) && [[ -x "$top/scripts/check.sh" ]]; then
  echo "推送前先跑一遍 ./scripts/check.sh……"
  if ! out="$("$top/scripts/check.sh" </dev/null 2>&1)"; then
    echo "$out" | grep -v '^✓'
    echo "✗ 自测没过，这次没有推上去。先修好（./scripts/check.sh 可以单独跑），再推一次"
    exit 1
  fi
  echo "$out" | grep -E '^(–|——)' || true
else echo "本机只查了密钥和样式，快检查在 GitHub 上跑：推上去以后记得看结果"; fi
exit 0
HOOK
# 只读：27-1-1 以前的老脚本不会看版本，它直接往这个文件里写，写不进去就会停下来
chmod 555 "$P.new"; mv -f "$P.new" "$P"
echo "✓ 已装好第 $VER 版：直接推 main 会被拦下来；推别的分支只查密钥（连中间的提交）和动过的样式，几秒钟，快检查在 GitHub 上跑"
