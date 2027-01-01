# Dump each floor's layers in metres. Origin = building's top-left on the sheet; x right (north), y down (east).
import pymupdf,json,sys,glob
import os; SRC=os.environ.get("PLANS","plans/")  # folder with the architect PDFs (not in this repository)
def run(name,out):
    p=pymupdf.open(SRC+name)[0]; M=p.rotation_matrix
    T=lambda q:(lambda r:(r.x,r.y))(pymupdf.Point(q)*M)
    L={}; 
    for d in p.get_drawings():
        lay=d.get('layer'); 
        if lay in('BORDER','PDF_Text','Text','Dim Rooms','Dim Land','Dim Outter Building','0',''): continue
        its=[]
        for i in d['items']:
            if i[0]=='l': its.append(['l',T(i[1]),T(i[2])])
            elif i[0]=='c': its.append(['c']+[T(q) for q in i[1:5]])
            elif i[0]=='qu': q=i[1]; its.append(['q']+[T(a) for a in(q.ul,q.ur,q.lr,q.ll)])
            elif i[0]=='re': r=i[1]; its.append(['q']+[T(a) for a in(r.tl,r.tr,r.br,r.bl)])
        L.setdefault(lay,[]).append(dict(c=d.get('color'),f=d.get('fill'),i=its))
    xs=[q[0] for d in L['Slab Boundry line']+L['WALL'] for i in d['i'] for q in i[1:]]
    ys=[q[1] for d in L['WALL'] for i in d['i'] for q in i[1:]]
    return L
S=21.09
A=run('خريطة معماري - الدور الاول - 119.pdf',0);B=run('خريطة معماري - دور الملحق - 119.pdf',0)
def col0(L): # column extents anchor both floors
    q=[a for d in L['COL'] for i in d['i'] for a in i[1:]]
    return min(a[0] for a in q),min(a[1] for a in q),max(a[0] for a in q),max(a[1] for a in q)
for n,L in(('typ',A),('roof',B)):
    x0,y0,x1,y1=col0(L); print(n,'col extents pt',x0,y0,x1,y1,'m',(x1-x0)/S,(y1-y0)/S)
    for v in L.values():
        for d in v:
            for i in d['i']: i[1:]=[[round((q[0]-x0)/S,4),round((q[1]-y0)/S,4)] for q in i[1:]]
    json.dump(L,open(f'build/{n}.json','w'))
