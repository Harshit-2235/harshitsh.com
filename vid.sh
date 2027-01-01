#!/bin/bash
# vid.sh <src> : browsing loop (720p, 5s), full film (1080p, up to 10 Mbps), poster
p=$(basename "$(dirname "$1")"|tr ' ' '_'); b=$(basename "$1"); n="${p}__$(echo "${b%.*}"|tr -c 'A-Za-z0-9\n' '_')"
[ -f "site/v/$n.jpg" ] && exit 0
d=$(mdls -raw -name kMDItemDurationSeconds "$1"); case "$d" in ''|*null*) d=$(afinfo "$1" 2>/dev/null | awk '/estimated duration/{print $3}');; esac; d=${d:-10}
r=$(./info "$1" | sed 's/.*) //' | awk '{r=$2*1000000; if(r>10000000||r<=0)r=10000000; printf "%d",r}')
at=$(echo "$d" | awk '{printf "%.2f", ($1>8)?$1*0.35:0}')
./squeeze "$1" "site/v/$n.loop.mp4" 720 2500000 $at 5 0 && ./squeeze "$1" "site/v/$n.mp4" 1080 $r 0 0 1 && ./frames "site/v/$n.loop.mp4" "site/v/$n.jpg" 0.05 && echo "ok $n ${d}s" || echo "FAIL $n"
