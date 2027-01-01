import json,sys
from PIL import Image,ImageDraw
n=sys.argv[1]; x0,y0,x1,y1=map(float,sys.argv[2:6]); k=float(sys.argv[6]); out=sys.argv[7]; lays=sys.argv[8].split(',') if len(sys.argv)>8 else None
C={'WALL':'black','COL':'red','DOOR':'magenta','Window':'#00a0c0','FUR-001':'#e08000','Kitchen fixtures':'#c04040','B Fixtures':'#8080ff','wall hanging wc':'green','Stairs':'purple','Slab Boundry line':'#999','Land Boarder':'#ccc'}
L=json.load(open(f'build/{n}.json')); im=Image.new('RGB',(int((x1-x0)*k),int((y1-y0)*k)),'white');d=ImageDraw.Draw(im)
for g in range(int(x0),int(x1)+1): d.line([((g-x0)*k,0),((g-x0)*k,im.height)],fill='#eef'); d.text(((g-x0)*k+1,1),str(g),fill='blue')
for g in range(int(y0),int(y1)+1): d.line([(0,(g-y0)*k),(im.width,(g-y0)*k)],fill='#eef'); d.text((1,(g-y0)*k+1),str(g),fill='blue')
t=lambda q:((q[0]-x0)*k,(q[1]-y0)*k)
for lay,v in L.items():
    if lays and lay not in lays or lay not in C: continue
    for s in v:
        for i in s['i']:
            p=i[1:]
            if i[0]=='c': p=[[sum(w*a[j] for w,a in zip(((1-u)**3,3*u*(1-u)**2,3*u*u*(1-u),u**3),p)) for j in(0,1)] for u in(0,.25,.5,.75,1)]
            if i[0]=='q': p=p+[p[0]]
            d.line([t(q) for q in p],fill=C[lay],width=1)
im.save(out)
