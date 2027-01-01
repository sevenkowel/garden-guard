#!/usr/bin/env bash
# 装一道推送前的拦截（12-26）：main 只能走 PR 合并，不能直接推。换新电脑、重新下载代码后跑一次
# （GitHub 免费版锁不住私有仓库的 main，所以拦在这台电脑上）
# 12-27 起推送前还会顺手跑一遍 ./scripts/check.sh（约 6 秒），没过就不推。以前装过的要重新跑一次这个脚本才有
# 27-1-1（TAI-107，主人点头以后才重新装）：只推到 selftest/** 的，不在本机跑整套 check.sh，改由 GitHub 上跑，见 docs/功能/自测搬到GitHub.md
set -euo pipefail
HOOKS="$(cd "$(git rev-parse --git-common-dir)" && pwd)/hooks"
cat > "$HOOKS/pre-push" <<'HOOK'
#!/usr/bin/env bash
# 由 scripts/install-hooks.sh 装的，别手改：改那个脚本再重新跑一次
push=0; heavy=0; tests=()
while read -r _ sha ref _; do
  if [[ "$ref" == refs/heads/main ]]; then echo "✗ 不能直接推到 main：开个分支，提 PR，检查过了再合并（见 docs/发布流程.md）"; exit 1; fi
  [[ "$sha" =~ ^0+$ ]] && continue
  push=1; if [[ "$ref" == refs/heads/selftest/?* ]]; then tests+=("$sha"); else heavy=1; fi
done
# 只是删远端分支、或者没有东西要推：不用查
(( push )) || exit 0
top="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
# 只推到 selftest/**：check.sh 交给 GitHub 跑（那边的「快检查」每次都跑，和单子无关）。本机只留两样：
#   一、那边真的会跑：这个提交里要有完整的自测流程，没有就照旧在本机全跑
#   二、有没有密钥、孩子的数据：推上去就公开了，收不回来，这一项必须在推之前查（约 2 秒）
if (( ! heavy )); then
  for c in "${tests[@]}"; do
    y="$(git show "$c:.github/workflows/selftest.yml" 2>/dev/null || true)"; m="$(git show "$c:scripts/selftest.mjs" 2>/dev/null || true)"
    [[ "$y" == *"branches: ['selftest/**']"* && "$y" == *"- run: node scripts/selftest.mjs quick"* && "$m" == *"cmd: './scripts/check.sh'"* ]] && git cat-file -e "$c:scripts/check.sh" 2>/dev/null || heavy=1
  done
  if (( ! heavy )); then
    [[ -f "$top/scripts/test-safe.mjs" ]] || { echo "✗ 没有 scripts/test-safe.mjs，查不了密钥，没有推"; exit 1; }
    if ! out="$(node "$top/scripts/test-safe.mjs" 2>&1)"; then echo "$out"; echo "✗ 有不能公开的东西，没有推"; exit 1; fi
    echo "只推到 selftest/：密钥和数据查过了，快检查在 GitHub 上跑"; exit 0
  fi
  echo "这个提交里没有完整的自测流程，照旧在本机跑快检查"
fi
[[ -x "$top/scripts/check.sh" ]] || exit 0
echo "推送前先跑一遍 ./scripts/check.sh（约 6 秒）……"
if ! out="$("$top/scripts/check.sh" </dev/null 2>&1)"; then
  echo "$out" | grep -v '^✓'
  echo "✗ 自测没过，这次没有推上去。先修好（./scripts/check.sh 可以单独跑），再推一次"
  exit 1
fi
echo "$out" | grep -E '^(–|——)' || true
exit 0
HOOK
chmod +x "$HOOKS/pre-push"
echo "✓ 已装好：直接推 main 会被拦下来；推别的分支前会先跑 ./scripts/check.sh，没过就不推；只推到 selftest/ 的查完密钥就推，快检查在 GitHub 上跑"
