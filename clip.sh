#!/bin/bash
# clip.sh <src> : the first 20s as a light clip (720p), plus matching sound in site/a
p=$(basename "$(dirname "$1")"|tr ' ' '_'); b=$(basename "$1"); n="${p}__$(echo "${b%.*}"|tr -c 'A-Za-z0-9\n' '_')"
[ -f "site/v/$n.jpg" ] || exit 0
d=$(mdls -raw -name kMDItemDurationSeconds "$1"); case "$d" in ''|*null*) d=$(afinfo "$1" 2>/dev/null | awk '/estimated duration/{print $3}');; esac; d=${d:-10}
at=0 # clips start where the video starts, so Selected work always plays from the beginning
./squeeze "$1" "site/v/$n.new.mp4" 720 2500000 $at 20 1 || { echo "FAIL $n"; exit 0; }
mv "site/v/$n.new.mp4" "site/v/$n.loop.mp4"
if afinfo "site/v/$n.loop.mp4" >/dev/null 2>&1; then afconvert -f m4af -d aac -b 128000 "site/v/$n.loop.mp4" "site/a/$n.m4a" && echo "ok $n $(afinfo "site/a/$n.m4a"|awk '/estimated duration/{print $3}')s of $d" || echo "FAILAUDIO $n"; else echo "silent $n ($d s)"; fi
