#!/usr/bin/env bash
# 在你的 Mac 上运行：把云服务器上的备份拉回本地（建议每周一次）
# 用法：./deploy/pull-backup.sh              服务器地址读 deploy/.host（里面一行：ubuntu@服务器IP，见 deploy/host.sh）
#       ./deploy/pull-backup.sh ubuntu@服务器IP   也可以直接写在后面
# 自动运行：./deploy/install-backup-job.sh（装一次就行），每天 20:30 和开机登录时各拉一次
set -euo pipefail
source "$(dirname "$0")/host.sh"
TARGET="${1:-}"
if [[ -z "$TARGET" ]]; then TARGET="$(gg_host)"; fi
RSYNC_PATH="sudo rsync"
[[ "$TARGET" == root@* ]] && RSYNC_PATH="rsync"
DEST="$(cd "$(dirname "$0")/.." && pwd)/cloud-backups"
mkdir -p "$DEST"
echo "$(date '+%F %T') 开始拉取备份"
rsync -az --exclude /ai-keys.json --rsync-path="$RSYNC_PATH" "$TARGET:/var/lib/garden-guard/" "$DEST/latest/"
rsync -az --rsync-path="$RSYNC_PATH" "$TARGET:/var/backups/garden-guard/" "$DEST/archives/" 2>/dev/null || true
echo "✅ 备份已保存到：$DEST"
