# sheet.sh <json shots> [open] : screenshots + contact sheet (2 per row)
bash build/s.sh "$1" "$2" 100 | grep -vE "^\S+ \{" ; PYTHONUTF8=1 python - "$1" <<'P'
import json,sys
from PIL import Image
n=[s[0] for s in json.loads(sys.argv[1])];W=Image.new('RGB',(1600,450*((len(n)+1)//2)))
for i,k in enumerate(n): W.paste(Image.open(f'build/shots/{k}.jpg').resize((800,450)),((i%2)*800,(i//2)*450))
W.save('build/shots/sheet.jpg',quality=88)
P
