import sys; sys.path.insert(0,sys.argv[1]); from beden import *; import time
I=Insan(sys.argv[2]); t=time.time(); B=kur(I,sys.argv[2]+'/beden.pkl'); V,b,f,zc=B.V,B.b,B.f,B.zc; print('sn',time.time()-t)
for y in (.55,.75,.85,.9,.95,1.,1.05,1.1,1.2,1.3,1.4,1.45,1.48,1.52,1.55):
    x=np.linspace(0,.3,300); d=f(np.c_[x,x*0+y,x*0+zc(np.array([[0,y,0.]]))]); gx=x[d<0].max() if (d<0).any() else 0; z=np.linspace(-.3,.25,300); dz=f(np.c_[z*0+(.09 if y<.8 else 0),z*0+y,z]); iz=z[dz<0]; print(y,'yari en',round(gx,3),'z',(iz.min().round(3),iz.max().round(3)) if len(iz) else '-')
print('bolge',np.bincount(b),'vert derinlik',np.percentile(f(V[b<2]),[1,50,99]).round(4))
for k in range(4): print(k,V[b==k].min(0).round(2),V[b==k].max(0).round(2))
from govde import yuzey,grad; import dok,cv2
P,F=yuzey(f,(-.6,-.02,-.3),(.6,1.6,.25),.014); N=grad(f,P); dok.goruntu(sys.argv[3],[('m',P,F,N,None,None,(190,190,190))])
im=np.full((900,900,3),30,np.uint8); T=I.par[0]['F']; c=np.array([(180,200,240),(240,240,240),(90,60,40),(60,200,60)])
for i in np.argsort(V[T].mean(1)[:,2]): cv2.fillConvexPoly(im,np.c_[450+V[T[i],0]*500,880-V[T[i],1]*500].astype(int),tuple(int(q) for q in c[b[T[i]].max()]))
cv2.imwrite(sys.argv[3][:-4]+'b.png',im)
