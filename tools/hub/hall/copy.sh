#!/bin/bash
# A private copy of the hub to work in, so one person's half-done file never breaks another's pictures: bash tools/hub/hall/copy.sh NAME DIR -> prints it.
R="$(cd "$(dirname "$0")/../../.." && pwd)"; D="$2/$1"; mkdir -p "$D/tools/hub"; cp -r "$R/js" "$R/css" "$R/data" "$R/hub.html" "$D/" 2>/dev/null; cp -r "$R/tools/hub/hall" "$D/tools/hub/"; echo "$D"
