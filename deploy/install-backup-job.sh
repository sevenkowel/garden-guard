#!/usr/bin/env bash
# 在你的 Mac 上运行一次：装上「每天 20:30 和开机登录时，把云服务器的备份拉回这台电脑」的自动任务
# 用法：./deploy/install-backup-job.sh          先要有 deploy/.host（里面一行：ubuntu@服务器IP，见 deploy/host.sh）
#       ./deploy/install-backup-job.sh --remove  不要这个自动任务了
# 项目文件夹换了地方，再运行一次就行。拉回来的东西在 cloud-backups/（不进仓库）
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAME=com.gardenguard.pullbackup
DEST="$HOME/Library/LaunchAgents/$NAME.plist"
if [[ "${1:-}" == --remove ]]; then
  launchctl unload "$DEST" 2>/dev/null || true; rm -f "$DEST"; echo "✓ 自动拉备份已经关掉"; exit 0
fi
source "$ROOT/deploy/host.sh"; gg_host >/dev/null
# 路径要填进 XML 和 sed 里，带这几个符号的会填坏
if [[ "$ROOT" == *[\&\<\>\|]* ]]; then echo "✗ 项目文件夹的路径里有 & < > | 这些符号，请换个文件夹名：$ROOT"; exit 1; fi
mkdir -p "$HOME/Library/LaunchAgents" "$ROOT/cloud-backups"
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
sed "s|__ROOT__|$ROOT|g" "$ROOT/deploy/$NAME.plist.template" > "$TMP"
plutil -lint "$TMP" >/dev/null || { echo "✗ 生成的任务文件不对"; exit 1; }
launchctl unload "$DEST" 2>/dev/null || true
cp "$TMP" "$DEST"
launchctl load "$DEST"
echo "✓ 装好了：每天 20:30 和开机登录时自动拉一次备份，记录在 $ROOT/cloud-backups/pull.log"
