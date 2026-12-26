import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[1]); from insan import *
I=Insan(sys.argv[2]); W=I.dunya(); M=I.matris(W)
P=[I.pozla(p,M) for p in I.par]; A=np.concatenate(P); print('dinlenme',A.min(0),A.max(0))
def goster(poz,H=700,W_=420,ang=0):
    im=np.full((H,W_,3),60,np.uint8); T=[];Z=[];S=[]
    c,s=np.cos(ang),np.sin(ang); R=np.array([[c,0,-s],[0,1,0],[s,0,c]])
    for p,V in zip(I.par[:2],poz[:2]):
        V=V@R.T; F=p['F']; n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        xy=np.c_[W_/2+V[:,0]*H/1.9,H-20-V[:,1]*H/1.9]; T.append(xy[F]);Z.append(V[F].mean(1)[:,2]);S.append(60+190*np.clip(n@np.array([.4,.4,.8]),0,1))
    T=np.concatenate(T);Z=np.concatenate(Z);S=np.concatenate(S)
    for i in np.argsort(Z): cv2.fillConvexPoly(im,T[i].astype(int),(float(S[i]),)*3)
    return im
o=[goster(P),goster(P,ang=1.57)]
for k,t in [('idle',0),('idle_breathe',0),('idle_breathe',1.3),('walk',0),('walk',.3),('stroll',.35)]:
    M=I.matris(I.dunya(*I.klip(k,t))); Q=[I.pozla(p,M) for p in I.par]; o.append(goster(Q))
cv2.imwrite(sys.argv[3],np.hstack(o))
for k in ('idle','idle_breathe','walk','stroll'):
    for t in (0,.5,1.2):
        r,tt=I.klip(k,t); w=I.dunya(r,tt); print(k,t,'pelvis',w[I.ix['Bip01 Pelvis']][:3,3].round(3),'el',w[I.ix['Bip01 L Hand']][:3,3].round(3),'ayak',w[I.ix['Bip01 L Foot']][:3,3].round(3))
W=I.dunya()
for n in ['Pelvis','Spine','Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','L Thigh','L Calf','L Foot']: print(n,W[I.ix['Bip01 '+n]][:3,3].round(3))
