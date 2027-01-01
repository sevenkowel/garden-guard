#!/usr/bin/env bash
# 装一道推送前的拦截（12-26）：main 只能走 PR 合并，不能直接推。换新电脑、重新下载代码后跑一次
# （GitHub 免费版锁不住私有仓库的 main，所以拦在这台电脑上）
# 12-27 起推送前还会顺手跑一遍 ./scripts/check.sh（约 6 秒），没过就不推。以前装过的要重新跑一次这个脚本才有
set -euo pipefail
HOOKS="$(cd "$(git rev-parse --git-common-dir)" && pwd)/hooks"
cat > "$HOOKS/pre-push" <<'HOOK'
#!/usr/bin/env bash
# 由 scripts/install-hooks.sh 装的，别手改：改那个脚本再重新跑一次
push=0
while read -r _ sha ref _; do
  if [[ "$ref" == refs/heads/main ]]; then echo "✗ 不能直接推到 main：开个分支，提 PR，检查过了再合并（见 docs/发布流程.md）"; exit 1; fi
  [[ "$sha" =~ ^0+$ ]] || push=1
done
# 只是删远端分支、或者没有东西要推：不用查
(( push )) || exit 0
top="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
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
echo "✓ 已装好：直接推 main 会被拦下来；推别的分支前会先跑 ./scripts/check.sh，没过就不推"
