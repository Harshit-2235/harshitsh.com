#!/bin/bash
# photo.sh <src> : grid thumb (900px) and open view (2400px), named project__file
p=$(basename "$(dirname "$1")"|tr ' ' '_'); b=$(basename "$1"); o="${p}__$(echo "${b%.*}"|tr ' ' '_').jpg"
[ -f "site/p/$o" ] || { sips -s format jpeg -s formatOptions 82 -Z 2400 "$1" --out "site/ph/$o" >/dev/null 2>&1 && sips -s formatOptions 75 -Z 900 "site/ph/$o" --out "site/p/$o" >/dev/null 2>&1; }
