timeout ${3:-55} node build/rt.js http://127.0.0.1:5119/dist/al-safa-119.html build/shot.js "$1" $2; bash build/kill.sh
