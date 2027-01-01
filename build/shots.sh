# shots.sh <json shots> : pictures into build/shots and a contact sheet, without touching a running bake
RTP=${RTP:-9385} timeout 100 node build/rt.js http://127.0.0.1:5119/dist/al-safa-119.html build/shot.js "$1" $2 | grep -vE "^\S+ \{"
sed -n '/^import json/,/^W.save/p' build/sheet.sh | PYTHONUTF8=1 python - "$1"
