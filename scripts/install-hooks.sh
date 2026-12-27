#!/usr/bin/env bash
# 装一道推送前的拦截（12-26）：main 只能走 PR 合并，不能直接推。换新电脑、重新下载代码后跑一次
# （GitHub 免费版锁不住私有仓库的 main，所以拦在这台电脑上）
set -euo pipefail
HOOKS="$(cd "$(git rev-parse --git-common-dir)" && pwd)/hooks"
cat > "$HOOKS/pre-push" <<'HOOK'
#!/usr/bin/env bash
while read -r _ _ ref _; do
  if [[ "$ref" == refs/heads/main ]]; then echo "✗ 不能直接推到 main：开个分支，提 PR，检查过了再合并（见 docs/发布流程.md）"; exit 1; fi
done
exit 0
HOOK
chmod +x "$HOOKS/pre-push"
echo "✓ 已装好：直接推 main 会被拦下来"
