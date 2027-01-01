#!/bin/bash
# 草图录像 → 交稿用的一段：先原速打两套，再四分之一速度打一套。scripts/kat/slow.sh 名字 慢放从第几帧 到第几帧（60 帧一秒）
cd "$(dirname "$0")/../../art-inbox/2027-01-01-kat"; mkdir -p 三种; C='crop=1240:620:40:150,scale=1240:-2'
ffmpeg -v error -y -i "rec/3_$1.mp4" -filter_complex "[0:v]$C,split[a][b];[a]trim=start_frame=$2:end_frame=$3,setpts=PTS-STARTPTS[x];[b]trim=start_frame=$2:end_frame=$3,setpts=4*(PTS-STARTPTS)[y];[x][y]concat=n=2:v=1[v]" -map '[v]' -an -r 60 -c:v libx264 -threads 2 -crf 20 -preset veryfast -pix_fmt yuv420p "三种/慢放_$1.mp4"
