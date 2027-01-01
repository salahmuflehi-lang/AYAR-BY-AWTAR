# Traces the building's own signs from the site photo into flat outlines (metres) -> src/signs.json
import json,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
from shapely.geometry import *
from shapely.ops import unary_union
def rings(mask,scale,ox,oy,eps,mn):
    k=4; m=cv2.resize(mask,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC); m=cv2.GaussianBlur(m,(0,0),2.2)
    _,m=cv2.threshold(m,127,255,cv2.THRESH_BINARY)
    cs,h=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); out=[]
    f=lambda c:[[round((p[0][0]/k-ox)*scale,4),round((oy-p[0][1]/k)*scale,4)] for p in cv2.approxPolyDP(c,eps*k,True)]
    for i,c in enumerate(cs):
        if h[0][i][3]>=0 or cv2.contourArea(c)<mn*k*k: continue
        L=[f(c)]; j=h[0][i][2]
        while j>=0:
            if cv2.contourArea(cs[j])>8*k*k: L.append(f(cs[j]))
            j=h[0][j][0]
        if len(L[0])>2: out.append(L)
    return out
im=cv2.imdecode(np.fromfile('refs/ret11.webp',np.uint8),cv2.IMREAD_COLOR)[540:960,119:720]
g=cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),(0,0),1.3); mask=((g<128)*255).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(mask); 
for i in range(1,n):
    if st[i,4]<300: mask[lab==i]=0
ys,xs=np.where(mask); print('ayar px',xs.min(),xs.max(),ys.min(),ys.max())
W=1.95/(xs.max()-xs.min()); S={'ayar':rings(mask,W,(xs.min()+xs.max())/2,ys.max(),.45,60)}
def text(t,font,h,track=0):
    f=ImageFont.truetype('C:/Windows/Fonts/'+font,240); x=40; I=Image.new('L',(260*len(t)+200,420)); d=ImageDraw.Draw(I)
    for c in t: d.text((x,60),c,255,font=f); x+=d.textlength(c,font=f)+track
    a=np.array(I); ys,xs=np.where(a>127); return rings(a,h/(ys.max()-ys.min()),xs.min(),ys.max(),.5,40)
def st_(segs,w): return unary_union([LineString(s).buffer(w/2,cap_style=2,join_style=2,mitre_limit=8) for s in segs])
def poly(G): 
    return [[[ [round(a,4),round(b,4)] for a,b in p.exterior.coords[:-1]]]+[[[round(a,4),round(b,4)] for a,b in r.coords[:-1]] for r in p.interiors] for p in (G.geoms if hasattr(G,'geoms') else [G])]
u=.0068; clip=lambda G,h:G.intersection(box(-1,0,9,h)); H=95*u; w=15*u
def Lam(x): return clip(st_([[(x-.05*.0,-.2*H*.0),(x+.20,H)],[(x+.20,H),(x+.44,0)]],w),H)
bars=[(0,17,260),(24,11,207),(41,13,295),(60,11,233),(78,17,260)]
S['bars']=[poly(box(x*u,w_/2*u,(x+w_)*u,(h-w_/2)*u).buffer(0).union(Point((x+w_/2)*u,w_/2*u).buffer(w_/2*u,8)).union(Point((x+w_/2)*u,(h-w_/2)*u).buffer(w_/2*u,8)))[0] for x,w_,h in bars]
X=135*u; Y=103*u; L=[]
P=lambda *q:Polygon(q)
t=w*1.08  # horizontal width of a slanted stroke
A=lambda x:unary_union([P((x-.04,0),(x+.19,H),(x+.19+t,H),(x-.04+t,0)),P((x+.19,H),(x+.19+t*1.05,H),(x+.48+t*.3,0),(x+.48-t*.75,0))])
Wd=unary_union([P((0,H),(t,H),(.25+t*.5,0),(.25-t*.5,0)),P((.25-t*.5,0),(.25+t*.5,0),(.40+t*.3,H),(.40-t*.6,H)),P((.24,H),(.24+t,H),(.50+t*.5,0),(.50-t*.5,0)),P((.50-t*.5,0),(.50+t*.5,0),(.74,H),(.74-t,H))])
Td=unary_union([box(0,H-w,.58,H),box(.29-w/2,0,.29+w/2,H)])
import math
bowl=[(.26+.155*math.sin(i*math.pi/12),H*.70+.155*math.cos(i*math.pi/12)) for i in range(13)]
Rd=clip(unary_union([LineString([(w/2,0),(w/2,H*.70+.155),*bowl,(.16,H*.70-.155)]).buffer(w/2,cap_style=2,join_style=2),P((.19,H*.5),(.19+t,H*.5),(.50,0),(.50-t*1.15,0))]),H)
from shapely.affinity import translate
x=X
for G,a in((A(0),.47),(Wd,.70),(Td,.55),(A(0),.56),(Rd,.5)): L+=poly(translate(G,x,Y)); x+=a
S['awtar']=L
S['intl']=[[[[round(a+X,4),round(b+60*u,4)] for a,b in r] for r in q] for q in text('INTERNATIONAL','bahnschrift.ttf',19*u,58)]
m=max(p[0] for q in S['intl'] for p in q[0]); print('intl ends',m,'awtar ends',x)
k=(x-.02-X)/(m-X); S['intl']=[[[[round(X+(a-X)*k,4),b] for a,b in r] for r in q] for q in S['intl']]
S['num']=text('AWTAR 7046','bahnschrift.ttf',.085,10)
json.dump(S,open('src/signs.json','w'),separators=(',',':')); print({k:(len(v),sum(len(r) for q in v for r in q)) for k,v in S.items()})
I=Image.new('RGB',(1500,760),'#ddd0bc'); d=ImageDraw.Draw(I)
for key,ox,oy,c,s in(('ayar',350,560,'#4a3b2c',330),('bars',760,600,'#a9853f',190),('awtar',760,600,'#151515',190),('intl',760,600,'#151515',190),('num',60,720,'#151515',700)):
    for q in S[key]:
        for i,r in enumerate(q): d.polygon([(ox+a*s,oy-b*s) for a,b in r],fill=c if i==0 else '#ddd0bc')
I.save('build/shots/signs2.png')
