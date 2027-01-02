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

# 给管理后台报一声：多大、存档读不读得开（2027-01-02）。报不上去不算拉失败
tell() {
  local kb ok=null s SUDO="sudo" r; [[ "$TARGET" == root@* ]] && SUDO=""
  kb="$(du -sk "$DEST/latest" | awk '{print $1}')"
  # 系统自带的 perl 就能读 JSON（自动任务里不一定找得到 node）；别的家庭的也一起看，有一份读不开就算没读开
  if perl -MJSON::PP -e1 2>/dev/null; then
    ok=true
    for s in "$DEST/latest/state.json" "$DEST"/latest/families/*/state.json; do
      [[ -e "$s" || "$s" == "$DEST/latest/state.json" ]] || continue
      perl -MJSON::PP -e 'local $/; open(my $f, "<", $ARGV[0]) or exit 1; my $o = decode_json(<$f>); exit(ref($o->{events}) eq "ARRAY" ? 0 : 1)' "$s" 2>/dev/null || ok=false
    done
    [[ $ok == true ]] || echo "⚠️ 拉回来的存档读不开，去看一眼 $DEST/latest"
  fi
  r="$(printf '{"kb":%s,"ok":%s}' "$kb" "$ok" | ssh -o BatchMode=yes -o ConnectTimeout=20 "$TARGET" "$SUDO curl -s -m 20 --unix-socket /run/garden-guard/admin.sock -H 'Content-Type: application/json' --data-binary @- http://game/backup/told")" || return 1
  [[ "$r" == *'"ok":true'* ]]
}
if tell; then echo "✓ 告诉后台了"; else echo "· 没能告诉后台（服务器还是老版本，或者后台没装），备份本身没问题"; fi
