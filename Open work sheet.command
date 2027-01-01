#!/bin/bash
# Double-click to open the work sheet. Close this window when you are done.
cd "$(dirname "$0")"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if curl -s -o /dev/null http://localhost:4180/; then open http://localhost:4180; exit; fi
(sleep 1; open http://localhost:4180) &
node manage.js
