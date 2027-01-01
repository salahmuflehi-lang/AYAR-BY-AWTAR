# final quality light: each floor in its own run so one failure cannot lose the others
for j in "typ 400 240" "roof 400 240" "gnd,top 600 120" "ext 128 240" "typF 300 240" "roofF 300 240"; do set -- $j; echo "== $1"; bash build/all.sh $2 $1 $3 | grep -E "saved|ERR|DONE|dist"; done; echo FINISHED
