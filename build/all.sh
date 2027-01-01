# all.sh <spp> : rebuild light for every floor, then bundle

npx esbuild src/bake.js --bundle --format=esm --outfile=build/bake.out.js --log-level=warning
timeout ${3:-110} node build/rt.js http://127.0.0.1:5119/build/bake.html build/dobake.js ${2:-top,gnd,ext,roof,typ} $1 | grep -E "traced|saved|ERR|DONE"; bash build/kill.sh; node build/bundle.js
