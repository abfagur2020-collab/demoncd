"""İnsanın kumaş için duruşu ve o duruştaki bedenin uzaklık alanı."""
import sys,os,numpy as np
from insan import *
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','kumas'))
from govde import _cap,_smin
def Rz(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def duruş(I):
    """Kollar gövdeden 60 derece aşağıda, önkol düz: kalıpların kol açısı."""
    r=I.r0.copy(); 
    for yan,sg in (('L',1),('R',-1)):
        for ad,uc,hedef in (('UpperArm','Forearm',(.50*sg,-.866,.0)),('Forearm','Hand',(.46*sg,-.885,.07))):
            W=I.dunya(r); a,b=I.ix[f'Bip01 {yan} {ad}'],I.ix[f'Bip01 {yan} {uc}']
            u=W[b][:3,3]-W[a][:3,3]; u/=np.linalg.norm(u); v=np.array(hedef); v/=np.linalg.norm(v)
            k=np.cross(u,v); s=np.linalg.norm(k); c=u@v; K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]); D=np.eye(3)+K+K@K*((1-c)/(s*s+1e-12))
            ana=W[I.ana[a]][:3,:3]; ana=ana/np.linalg.norm(ana,axis=0); Wa=W[a][:3,:3]/np.linalg.norm(W[a][:3,:3],axis=0); r[a]=kuat(ana.T@D@Wa)
    return r
def bolge(U):
    """0 deri, 1 atlet, 2 pantolon, 3 ayakkabı (doku haritasındaki yerinden)."""
    x,y=U[:,0],U[:,1]; o=np.zeros(len(U),int)
    o[(y>.505)&((x<.335)|(x>.665))]=2
    o[((x>.33)&(x<.67)&(y<.215))|((x>.335)&(x<.665)&(y>.555)&(y<.82))|((x>.40)&(x<.60)&(y>=.2)&(y<.33))]=1
    o[(y<.30)&(((x>.12)&(x<.335))|((x>.665)&(x<.88)))]=3
    return o
def ornek(V,N,F,h=.004):
    P=[];Q=[]
    for t in F:
        A,B,C=V[t]; n=max(1,int(max(np.linalg.norm(B-A),np.linalg.norm(C-A),np.linalg.norm(C-B))/h)); i,j=np.meshgrid(np.arange(n+1),np.arange(n+1)); m=i+j<=n; u,v=i[m]/n,j[m]/n
        P.append(A+u[:,None]*(B-A)+v[:,None]*(C-A)); Q.append(np.outer(1-u-v,N[t[0]])+np.outer(u,N[t[1]])+np.outer(v,N[t[2]]))
    return np.concatenate(P),np.concatenate(Q)
def sarim(P,T):
    """Genelleştirilmiş sarım sayısı: acik kenarli aglarda da ic/dis ayirir."""
    from concurrent.futures import ThreadPoolExecutor
    T=T.astype(np.float32); P=P.astype(np.float32); A,B,D=T[:,0],T[:,1],T[:,2]
    nokta=lambda x,y:np.einsum('ijk,ijk->ij',x,y)
    def parca(c):
        q=P[c][:,None]; a,b,d=A[None]-q,B[None]-q,D[None]-q; la,lb,ld=(np.sqrt(nokta(x,x)) for x in (a,b,d))
        x=np.stack([b[...,1]*d[...,2]-b[...,2]*d[...,1],b[...,2]*d[...,0]-b[...,0]*d[...,2],b[...,0]*d[...,1]-b[...,1]*d[...,0]],-1)
        return np.arctan2(nokta(a,x),la*lb*ld+nokta(a,b)*ld+nokta(b,d)*la+nokta(d,a)*lb).sum(1)/(2*np.pi)
    with ThreadPoolExecutor(8) as ex: return np.concatenate(list(ex.map(parca,np.array_split(np.arange(len(P)),max(1,len(P)//150)))))
class Alan:
    def __init__(s,S,SN,lo,hi,ucgen,h=.008):
        s.lo=np.array(lo);s.h=h; n=np.ceil((np.array(hi)-s.lo)/h).astype(int)+1; s.n=n
        G=np.full(n,-1,np.int32); ix=np.clip(np.round((S-s.lo)/h).astype(int),0,n-1); G[tuple(ix.T)]=np.arange(len(S))
        X=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1)*h+s.lo; X=X.astype(np.float32); S4=S.astype(np.float32)
        D=np.where(G>=0,((X-S4[G])**2).sum(-1),1e9).astype(np.float32)
        for ad in (16,8,4,2,1,1):
            for ek in range(3):
                for yon in (-ad,ad):
                    H=np.roll(G,yon,ek); d=np.where(H>=0,((X-S4[H])**2).sum(-1),1e9); m=d<D; G=np.where(m,H,G); D=np.where(m,d,D)
        N=SN/(np.linalg.norm(SN,axis=1,keepdims=True)+1e-9); isa=((X-S4[G])*N[G]).sum(-1)<0; Y=X[::2,::2,::2]; w=np.zeros(Y.shape[:3],np.float32); yk=(D[::2,::2,::2]<.012**2*60)&(np.abs(Y[...,0])<.5); w[yk]=sarim(Y[yk],ucgen)
        for ek in range(3): w=np.repeat(w,2,ek)
        w=w[:n[0],:n[1],:n[2]]; w=.5*w+.5*np.roll(w,1,(0,1,2)); u=np.sqrt(D); s.D=u*np.where(np.where(u<.010,isa,w>.5),-1,1)
        for _ in range(2):
            for ek in range(3): s.D=.25*np.roll(s.D,1,ek)+.5*s.D+.25*np.roll(s.D,-1,ek)
    def __call__(s,p):
        q=np.clip((p-s.lo)/s.h,0,s.n-1.001); i=q.astype(int); f=q-i; o=0
        for a in (0,1):
            for b in (0,1):
                for c in (0,1): o=o+s.D[i[:,0]+a,i[:,1]+b,i[:,2]+c]*(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2])
        return o
def kur(I,sakla):
    import pickle
    if os.path.exists(sakla): return Beden(I,pickle.load(open(sakla,'rb')))
    v=hesapla(I); pickle.dump(v,open(sakla,'wb')); return Beden(I,v)
def hesapla(I):
    r=duruş(I); M=I.matris(I.dunya(r)); p=I.par[0]; V=I.pozla(p,M); n=np.zeros_like(V); F=p['F']
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); key=np.unique(np.round(V,4),axis=0,return_inverse=True)[1].ravel(); 
    kn=np.zeros((key.max()+1,3)); [np.add.at(kn,key[F[:,i]],fn) for i in range(3)]; n=kn[key]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    b=bolge(p['U']); b[(b==2)&(np.abs(V[:,0])>.24)]=0; b[(b==3)&(V[:,1]>.3)]=0; FB=b[F].max(1); C=V[F].mean(1)
    sec=(FB<2)&(C[:,1]>.99)|((FB==0)&(np.abs(C[:,0])>.2))
    S,SN=ornek(V-n*np.where(b==2,.012,0)[:,None],n,F[sec]); h=I.par[1]; Vh=I.pozla(h,M); m=(Vh[h['F']].mean(1)[:,1]<1.56); nh=np.zeros_like(Vh); fh=np.cross(Vh[h['F'][:,1]]-Vh[h['F'][:,0]],Vh[h['F'][:,2]]-Vh[h['F'][:,0]]); [np.add.at(nh,h['F'][:,i],fh) for i in range(3)]; nh/=np.linalg.norm(nh,axis=1,keepdims=True)+1e-12
    S2,SN2=ornek(Vh,nh,h['F'][m]); ust=Alan(np.r_[S,S2],np.r_[SN,SN2],(-.62,.80,-.30),(.62,1.62,.26),np.r_[V[F],Vh[h['F']]])
    return dict(r=r,V=V,n=n,b=b,D=ust.D,lo=ust.lo,h=ust.h)
_K=np.array([[.80,.150,.080,-.014],[.84,.166,.092,-.020],[.88,.171,.099,-.022],[.92,.166,.098,-.021],[.96,.154,.093,-.016],[1.0,.143,.090,-.012],[1.04,.134,.089,-.010],[1.08,.126,.087,-.009]])
KALCA=np.array([np.linspace(.80,1.08,57)]+[np.convolve(np.pad(np.interp(np.linspace(.80,1.08,57),_K[:,0],_K[:,i]),6,'edge'),np.hanning(15)[1:-1]/np.hanning(15).sum(),'valid') for i in (1,2,3)]).T
class Beden:
    def __init__(s,I,v):
        s.r,s.V,s.n,s.b=v['r'],v['V'],v['n'],v['b']; W=I.dunya(s.r); s.kol=np.array([W[I.ix['Bip01 L '+a]][:3,3] for a in ('UpperArm','Forearm','Hand')]); s.M=I.matris(W); s.ust=Alan.__new__(Alan); s.ust.D,s.ust.lo,s.ust.h=v['D'],v['lo'],v['h']; s.ust.n=np.array(v['D'].shape)
        y=np.linspace(.90,1.50,56); zc=[]
        for yy in y:
            z=np.linspace(-.29,.24,140); ic=z[s.f(np.c_[z*0,z*0+yy,z])<0]; zc.append((ic.min()+ic.max())/2 if len(ic) else np.nan)
        zc=np.array(zc); m=~np.isnan(zc); s.y,s.z=y,np.interp(y,y[m],zc[m])
    def zc(s,p):
        """Kumaşın başlangıç derinliği: gövde, kol ve bacak eksenlerine göre."""
        x,y=np.abs(p[:,0]),p[:,1]; g=np.where(y>.90,np.interp(y,s.y,s.z),np.interp(y,[.03,.10,.50,.90],[-.045,-.05,-.021,-.012]))
        kol=np.interp(y,[.86,.95,1.16,1.38],[.02,-.005,-.055,-.061]); t=np.clip((x-np.interp(y,[1.2,1.4],[.21,.17]))/.05,0,1)*(y>.86); return g*(1-t)+kol*t
    def yerlestir(s,P,R,yon,alt):
        """Gövde düz, kol ve paçalar eksenlerine sarılı boru olarak başlar: kumaş hiç dolaşmaz."""
        P=P.copy(); P[:,2]+=s.zc(P); sg=np.where(R[:,0]<0,-1,1); X=np.abs(R[:,0]); y=R[:,1]; yz=np.where(yon==0,0,yon)
        def aralik(u,v,h=.02):  # her u diliminde v'nin alt ve üst sınırı
            k=np.arange(u.min(),u.max()+h,h); lo=np.array([v[np.abs(u-c)<h].min() if (np.abs(u-c)<h).any() else np.nan for c in k]); hi=np.array([v[np.abs(u-c)<h].max() if (np.abs(u-c)<h).any() else np.nan for c in k]); m=~np.isnan(lo); return np.interp(u,k[m],lo[m]),np.interp(u,k[m],hi[m])
        if alt:
            lo,hi=aralik(y,X); a=(hi-lo)/np.pi; th=np.pi*(X-lo)/(hi-lo); cx=np.maximum(np.interp(y,[.06,.50,.89],[.118,.101,.086]),a+.004); cz=np.interp(y,[.06,.10,.50,.89],[-.05,-.058,-.021,-.012])
            Q=np.c_[sg*(cx-np.cos(th)*a),P[:,1],cz+np.where(yz==0,0,yz*np.sin(th)*a)]; t=np.clip((.80-y)/.14,0,1)[:,None]
        else:
            A,Bd,C=s.kol; d1=np.linalg.norm(Bd-A); e=(C-A)[:2]/np.linalg.norm((C-A)[:2]); n=np.array([-e[1],e[0]]); q=np.c_[X,P[:,1]]-A[:2]; u,v=q@e,q@n; m=(u>.09)&(X>.19)
            if m.sum()<30: return P
            lo,hi=np.zeros(len(u)),np.ones(len(u)); lo[m],hi[m]=aralik(u[m],v[m]); a=(hi-lo)/np.pi; th=np.pi*(hi-v)/(hi-lo); k=np.r_[A,1],np.r_[Bd,1]
            ek=np.stack([np.interp(u,[0,d1,d1+np.linalg.norm(C-Bd)],[A[i],Bd[i],C[i]]) for i in range(3)],1); fz=u-(d1+np.linalg.norm(C-Bd)); ek+=np.clip(fz,0,None)[:,None]*(C-Bd)/np.linalg.norm(C-Bd)
            Q=ek+np.c_[(n[None]*(np.cos(th)*a)[:,None]),np.where(yz==0,0,yz*np.sin(th)*a)]; Q[:,0]*=sg; t=(np.clip((u-.10)/.09,0,1)*m)[:,None]
        t=t*t*(3-2*t); return P*(1-t)+Q*t
    def f(s,q):
        q=np.c_[-np.abs(q[:,0]),q[:,1:]]; d=s.ust(q); al=np.maximum(0,.80-q[:,1]); d=np.where(al>0,np.sqrt(np.maximum(d,0)**2+al**2),d)
        y=q[:,1]; yc=np.clip(y,.80,1.06); a_,b_,z_=(np.interp(yc,KALCA[:,0],KALCA[:,i]) for i in (1,2,3)); u,v=q[:,0]/a_,(q[:,2]-z_)/b_; l=np.sqrt(u*u+v*v)+1e-9; e=(l-1)*l/(np.sqrt((u/a_)**2+(v/b_)**2)+1e-9)
        d=d+.3*np.clip((.99-y)/.03,0,1)*(np.abs(q[:,0])<.2); dy=np.abs(y-yc); e=np.where(l<.3,-.05,e); e=np.where(dy>0,np.sqrt(np.maximum(e,0)**2+dy**2),e); d=_smin(d,e,.02)
        a=np.c_[np.abs(q[:,0]),q[:,1:]]; k=_cap(a,(.086,.89,-.004),(.101,.50,-.020),.083,.052); k=_smin(k,_cap(a,(.101,.50,-.022),(.116,.10,-.058),.050,.034),.02); k=_smin(k,_cap(a,(.118,.06,-.05),(.125,.03,.07),.034,.03),.03)
        return _smin(d,k,.045)
