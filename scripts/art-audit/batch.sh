#!/bin/bash
# 素材盘点的录制任务，一个一个排公共队列（这一组同时只排 1 个）。每行：名字<Tab>命令。做过的跳过
cd "$(dirname "$0")/../.." || exit 1; O=scripts/mini-test/out/audit; mkdir -p $O/log; while pgrep -f "bg-play.mjs tank" >/dev/null; do sleep 3; done
while IFS=$'\t' read -r n c; do [ -z "$n" ] && continue; [ -e "$O/log/$n.ok" ] && continue
  AUDIT="$n" QUEUE_MINUTES=20 ~/.orca/bots/linear/skills/queue-run/run.sh bash -c "$c" </dev/null >"$O/log/$n.txt" 2>&1; rc=$?; echo "$(date +%H:%M) $n 退出 $rc" >>$O/log/all.txt; [ $rc -le 1 ] && : >"$O/log/$n.ok"; done <"$1"
