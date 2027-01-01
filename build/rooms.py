# lines -> wall solids, doors, windows, rooms
import json,sys,math
import shapely
from shapely.geometry import *
from shapely.ops import polygonize,unary_union
from PIL import Image,ImageDraw
def bez(p,n=10): return [[sum(w*a[j] for w,a in zip(((1-u)**3,3*u*(1-u)**2,3*u*u*(1-u),u**3),p)) for j in(0,1)] for u in[i/n for i in range(n+1)]]
R=lambda q:(round(q[0],2),round(q[1],2))
def go(n):
    L=json.load(open(f'build/{n}.json')); ls=[]
    def add(i):
        p=i[1:]
        if i[0]=='c': p=bez(p)
        if i[0]=='q': p=p+[p[0]]
        for a,b in zip(p,p[1:]):
            a,b=R(a),R(b)
            # extend straight lines 1cm each way so corners always close
            l=math.dist(a,b)
            if l<.015: continue
            e=.012 if i[0]!='c' else 0; dx,dy=(b[0]-a[0])/l*e,(b[1]-a[1])/l*e
            ls.append(LineString([(a[0]-dx,a[1]-dy),(b[0]+dx,b[1]+dy)]))
    for lay in('WALL','COL','Window','Slab Boundry line'):
        for d in L.get(lay,[]):
            if d['c'] and d['c']==[1.0,0.0,0.0] and lay=='WALL' : pass
            for i in d['i']:
                xs=[q[0] for q in i[1:]];ys=[q[1] for q in i[1:]]
                if min(xs)<-.05 or min(ys)<-.05 or max(xs)>27.6 or max(ys)>26.6: continue
                add(i)
    # doors: circle centre from end normals
    doors=[];seen=[]
    for d in L['DOOR']:
        for i in d['i']:
            if i[0]!='c' : continue
            a,b,c,e=i[1:]
            if math.dist(a,e)<.45: continue
            t0=(b[0]-a[0],b[1]-a[1]);t1=(e[0]-c[0],e[1]-c[1])
            # centre C: (C-a).t0=0,(C-e).t1=0
            D=t0[0]*t1[1]-t0[1]*t1[0]
            if abs(D)<1e-4: continue
            k0=a[0]*t0[0]+a[1]*t0[1];k1=e[0]*t1[0]+e[1]*t1[1]
            C=((k0*t1[1]-k1*t0[1])/D,(t0[0]*k1-t1[0]*k0)/D); r=math.dist(C,a)
            if not .5<r<1.5: continue
            if any(math.dist(s,C)<.3 for s in seen): continue
            seen.append(C); doors.append(dict(h=C,a=a,b=e,r=r))
    faces=list(polygonize(shapely.union_all(ls,grid_size=.005)))
    thin=[f for f in faces if f.buffer(-.15).is_empty]
    W=unary_union([f.buffer(.004,join_style=2) for f in thin])
    def solid(p): return W.buffer(.02).contains(Point(p))
    out=[]
    for d in doors:
        best=None
        for c,o in((d['a'],d['b']),(d['b'],d['a'])):
            h=d['h'];u=((c[0]-h[0])/d['r'],(c[1]-h[1])/d['r']);v=((o[0]-h[0])/d['r'],(o[1]-h[1])/d['r'])
            sc=0
            for s in(.03,.1,.15):
              for off in(-.1,0,.1):
                sc+=solid((h[0]-u[0]*(.06+s)+v[0]*off,h[1]-u[1]*(.06+s)+v[1]*off))+solid((c[0]+u[0]*(.06+s)+v[0]*off,c[1]+u[1]*(.06+s)+v[1]*off))
                sc-=solid((h[0]+u[0]*d['r']/2+v[0]*off,h[1]+u[1]*d['r']/2+v[1]*off))
            if best is None or sc>best[0]: best=(sc,h,u,v,d['r'],c)
        out.append(dict(score=best[0],h=best[1],u=best[2],v=best[3],r=best[4]))
    return L,W,faces,out

def windows(L):
    segs=[]
    for d in L['Window']:
        for i in d['i']:
            p=i[1:]; xs=[q[0] for q in p];ys=[q[1] for q in p]
            if min(xs)<-.3 or max(xs)>27.8 or min(ys)<-.3 or max(ys)>26.8: continue
            segs.append(box(min(xs)-.03,min(ys)-.03,max(xs)+.03,max(ys)+.03))
    u=unary_union(segs); out=[]
    for g in(u.geoms if hasattr(u,'geoms') else [u]):
        b=g.bounds; out.append([round(b[0]+.03,3),round(b[1]+.03,3),round(b[2]-.03,3),round(b[3]-.03,3)])
    return out
if __name__=='__main__':
  res={}
  for n in('typ','roof'):
    L,W,faces,doors=go(n)
    win=[w for w in windows(L) if max(w[2]-w[0],w[3]-w[1])>.3]
    for w in win: W=W.difference(box(w[0]-.001,w[1]-.05,w[2]+.001,w[3]+.05) if w[2]-w[0]>w[3]-w[1] else box(w[0]-.05,w[1]-.001,w[2]+.05,w[3]+.001))
    D=[]
    for d in doors:
        u,v=d['u'],d['v']
        if d['r']<.45: continue
        # square up axis-aligned ones
        if max(abs(u[0]),abs(u[1]))>.95:
            u=(round(u[0]),round(u[1])); s=1 if (v[0]*-u[1]+v[1]*u[0])>0 else -1; v=(-u[1]*s,u[0]*s)
        h,r=d['h'],d['r']; best=None
        for o in(-.22,-.2,-.18,-.15,-.1,-.05,0,.05):
            sc=0
            for a in(.02,.07,.1,.18):
              for b in(.02,.06,.1,.14,.18):
                for e in(-a-.06,r+.06+a):
                    sc+=W.contains(Point(h[0]+u[0]*e+v[0]*(o+b),h[1]+u[1]*e+v[1]*(o+b)))
            if best is None or sc>best[0]: best=(sc,o)
        D.append(dict(h=[round(a,3) for a in h],u=[round(a,3) for a in u],v=[round(a,3) for a in v],r=round(r,3),o=best[1],q=best[0]))
    def dp(d,e=.055,t=.0):
        h,u,v,r,o=d['h'],d['u'],d['v'],d['r'],d['o']
        f=lambda a,b:(h[0]+u[0]*a+v[0]*b,h[1]+u[1]*a+v[1]*b)
        return Polygon([f(-e,o-t),f(r+e,o-t),f(r+e,o+.2+t),f(-e,o+.2+t)])
    dr_=unary_union([dp(d,.07,.03) for d in D]); wr=unary_union([box(*w).buffer(.03,join_style=2) for w in win])
    foot=box(-.02,-.02,27.53,26.53)
    sp=foot.difference(unary_union([W.buffer(.006,join_style=2),dr_,wr]))
    rooms=[g for g in sp.geoms if g.area>.5 and not g.buffer(-.3).is_empty]
    print(n,'wall',round(W.area,1),'win',len(win),'doors',len(D),[d['q'] for d in D],'rooms',len(rooms))
    k=55;im=Image.new('RGB',(int(28.5*k),int(27.5*k)),'white');dr=ImageDraw.Draw(im);t=lambda q:((q[0]+.5)*k,(q[1]+.5)*k)
    for i,g in enumerate(rooms):
        import colorsys
        dr.polygon([t(q) for q in g.exterior.coords],fill=tuple(int(255*c) for c in colorsys.hsv_to_rgb(i*.381%1,.25,1)))
    for g in W.geoms: 
        dr.polygon([t(q) for q in g.exterior.coords],fill='#777')
    for i,w in enumerate(win): dr.rectangle([t(w[:2]),t(w[2:])],fill='#00a0ff'); dr.text(t(w[:2]),'w%d'%i,fill='black')
    for i,d in enumerate(D):
        dr.polygon([t(q) for q in dp(d).exterior.coords],fill='#f90'); h,v,r=d['h'],d['v'],d['r']
        dr.line([t(h),t((h[0]+v[0]*r,h[1]+v[1]*r))],fill='blue',width=2); dr.text(t((h[0]+v[0]*r*.5,h[1]+v[1]*r*.5)),'d%d'%i,fill='blue')
    for i,g in enumerate(rooms): p=g.representative_point(); dr.text(t((p.x,p.y)),'R%d %.1f'%(i,g.area),fill='red')
    im.save(f'build/{n}_w.png')
    res[n]=dict(walls=[[list(map(list,g.exterior.coords))]+[list(map(list,h.coords)) for h in g.interiors] for g in W.geoms],win=win,doors=D,rooms=[[list(map(list,g.exterior.coords))]+[list(map(list,h.coords)) for h in g.interiors] for g in rooms])
  json.dump(res,open('build/plan.json','w'))
