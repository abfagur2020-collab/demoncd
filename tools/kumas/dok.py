"""Kalibi dik, mankene (ya da askiya) dok, .glb yaz.  python dok.py <ad> <cikti> [--aski] [--h 0.012]"""
import sys,json,struct,time,numpy as np,cv2
from govde import *; from kalip import K
arg=sys.argv; ad,cikti=arg[1],arg[2]; ASKI='--aski' in arg; h=float(arg[arg.index('--h')+1]) if '--h' in arg else .0115
ZC=None  # insan bedeni icin baslangic yerlesimi (tools/insan/giydir.py verir)

def ornekle(pl,h):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pl,axis=0),axis=1))]; n=max(1,round(s[-1]/h)); t=np.linspace(0,s[-1],n+1)
    return np.c_[np.interp(t,s,pl[:,0]),np.interp(t,s,pl[:,1])]
def panel(kenar):
    P=[];tag=[]
    for e,pl in kenar:
        q=ornekle(np.asarray(pl,float),h); P.append(q[:-1] if len(P)<len(kenar) else q); tag+= [e]*len(P[-1])
    son=np.asarray(kenar[-1][1][-1],float)
    sag=np.concatenate(P); 
    if np.linalg.norm(sag[-1]-son)>1e-6: sag=np.r_[sag,[son]]; tag.append(kenar[-1][0])
    t2=[]; off=0
    dik=np.zeros(len(sag),bool); off=0
    for e,pl in kenar:
        n=len(ornekle(np.asarray(pl,float),h))-1
        if e=='d': dik[off:off+n+1]=True
        off+=n
    ic=sag[(sag[:,0]>1e-6)]; dic=dik[(sag[:,0]>1e-6)]
    B=np.r_[sag,(ic*[-1,1])[::-1]]; D=np.r_[dik,dic[::-1]]
    poly=B.astype(np.float32).reshape(-1,1,2)
    x=np.arange(-.6,.6,h); y=np.arange(0,1.7,h*.866); X,Y=np.meshgrid(x,y); X=X+(np.arange(len(y))%2)[:,None]*h/2; X=X-x[len(x)//2]
    G=np.c_[X.ravel(),Y.ravel()]; G=G[[cv2.pointPolygonTest(poly,(float(a),float(b)),True)>.62*h for a,b in G]]
    V=np.r_[B,G]; S=cv2.Subdiv2D((-1000,-1000,4000,4000)); C=1000.
    for a,b in V: S.insert((float(a*C),float(b*C)))
    kd={}
    for i,(a,b) in enumerate(V): kd[(round(a*C*2),round(b*C*2))]=i
    F=[]
    for t in S.getTriangleList():
        ids=[]
        for k in range(3):
            a,b=round(t[2*k]*2),round(t[2*k+1]*2); r=None
            for da in (0,1,-1):
                for db in (0,1,-1):
                    r=kd.get((a+da,b+db)) if r is None else r
            ids.append(r)
        if None in ids or len(set(ids))<3: continue
        c=V[ids].mean(0)
        if cv2.pointPolygonTest(poly,(float(c[0]),float(c[1])),True)<-.0005: continue
        A,B_,C_=V[ids]; ar=(B_[0]-A[0])*(C_[1]-A[1])-(B_[1]-A[1])*(C_[0]-A[0])
        if abs(ar)<1e-7: continue
        F.append(ids if ar>0 else ids[::-1])
    return V,np.r_[D,np.zeros(len(G),bool)],np.array(F)

def dik(k):
    Vf,Df,Ff=panel(k['on']); Vb,Db,Fb=panel(k['arka'])
    key={ (round(a*1e4),round(b*1e4)):i for i,(a,b) in enumerate(Vf) if Df[i]}
    m=np.zeros(len(Vb),int); n=len(Vf); yeni=[]
    for i,(a,b) in enumerate(Vb):
        j=key.get((round(a*1e4),round(b*1e4))) if Db[i] else None
        if j is None: m[i]=n+len(yeni); yeni.append(i)
        else: m[i]=j
    R=np.r_[Vf,Vb[yeni]]; F=np.r_[Ff,m[Fb][:,::-1]]; yon=np.r_[np.where(Df,0,1),-np.ones(len(yeni))]
    return R,F,yon,(Vf,Ff)

def renkle(E,n):
    c=np.full(len(E),-1); kul=[set() for _ in range(n)]
    for i in range(len(E)):
        s=set().union(*(kul[v] for v in E[i])); k=0
        while k in s: k+=1
        c[i]=k
        for v in E[i]: kul[v].add(k)
    return [np.where(c==k)[0] for k in range(c.max()+1)]

def _kol_sar(P,R,yon):
    """Manken kol eksenine (govde.py) sarili boru baslangici."""
    P=P.copy(); sg=np.where(R[:,0]<0,-1,1); X=np.abs(R[:,0]); yz=np.where(yon==0,0,yon)
    A,Bd,C=np.array([.150,1.392,-.006]),np.array([.292,1.145,-.008]),np.array([.388,.925,.022])
    d1,d2=np.linalg.norm(Bd-A),np.linalg.norm(C-Bd)
    e=(C-A)[:2]/np.linalg.norm((C-A)[:2]); n=np.array([-e[1],e[0]])
    q=np.c_[X,P[:,1]]-A[:2]; u,v=q@e,q@n; m=(u>.09)&(X>.20)
    if m.sum()<30: return P
    k=np.arange(u[m].min(),u[m].max()+.02,.02)
    lo_=np.array([v[m][np.abs(u[m]-c)<.02].min() if (np.abs(u[m]-c)<.02).any() else np.nan for c in k])
    hi_=np.array([v[m][np.abs(u[m]-c)<.02].max() if (np.abs(u[m]-c)<.02).any() else np.nan for c in k])
    ok=~np.isnan(lo_)
    lo,hi=np.zeros(len(u)),np.ones(len(u))
    lo[m],hi[m]=np.interp(u[m],k[ok],lo_[ok]),np.interp(u[m],k[ok],hi_[ok])
    a=(hi-lo)/np.pi; th=np.pi*(hi-v)/(hi-lo+1e-9)
    ek=np.stack([np.interp(u,[0,d1,d1+d2],[A[i],Bd[i],C[i]]) for i in range(3)],1)
    ek+=np.clip(u-(d1+d2),0,None)[:,None]*(C-Bd)/d2
    Q=ek+np.c_[n[None]*(np.cos(th)*a)[:,None],np.where(yz==0,0,yz*np.sin(th)*a)]
    Q[:,0]*=sg
    t=(np.clip((u-.10)/.09,0,1)*np.clip((X-.20)/.04,0,1))[:,None]
    t=t*t*(3-2*t)
    return P*(1-t)+Q*t

def simule(k):
    R,F,yon,on=dik(k); n=len(R); alt=k.get('alt')
    f=aski if ASKI else govde
    e=np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1); E,inv,cnt=np.unique(e,axis=0,return_inverse=True,return_counts=True)
    opp=np.r_[F[:,2],F[:,0],F[:,1]]; o=np.argsort(inv.ravel(),kind='stable'); si=inv.ravel()[o]; so=opp[o]
    ii=np.where((si[1:]==si[:-1]))[0]; Bn=np.c_[so[ii],so[ii+1]]; Bn=Bn[Bn[:,0]!=Bn[:,1]]
    def boy(X): 
        q=R[X[:,1]]-R[X[:,0]]; r=np.linalg.norm(q,axis=1); return r,q
    r0,q0=boy(E); r0=k['esneme']((R[E[:,0]]+R[E[:,1]])/2,r0,q0)
    # dikis ustunden gecen capraz icin duz boy: iki kenar uzakligi toplami
    rb,_=boy(Bn); cr=yon[Bn[:,0]]*yon[Bn[:,1]]<0; rb=np.where(cr,h*1.6,rb)
    kf=cv2.distanceTransform
    bd=np.full(n,9.); S=R[yon==0]
    for c in np.array_split(np.arange(n),20): bd[c]=np.sqrt(((R[c][:,None]-S[None])**2).sum(-1)).min(1)
    zz=.02 if ASKI else (.175 if alt else np.interp(np.abs(R[:,0]),[.17,.30],[.175,.075]))
    P=np.c_[R,yon*zz*np.clip(bd/.04,0,1)]
    if not alt and not ASKI: P[:,1]+=.022
    if ZC is not None: P=ZC(P,R,yon,alt)
    elif not ASKI and ad=='uzunkol': P=_kol_sar(P,R,yon)

    if ASKI and alt: P[:,1]+=0
    Q=P.copy(); C=[(E[i],r0[i],1.) for i in renkle(E,n)]; CB=[(Bn[i],rb[i],.05 if ASKI else .035) for i in renkle(Bn,n)]
    dt=.004; N=1200; ust=R[:,1]>1.045; t0=time.time(); sag=np.sign(R[:,0]); bacak=(R[:,1]<.75)
    pin=ust if (ASKI and alt) else None; pin0=np.c_[R[:,0]*.86,R[:,1],yon*.006] if pin is not None else None
    
    if ASKI and not alt:
        pin=(yon==0)&(R[:,1]>1.40)&(np.abs(R[:,0])<.215); pin0=np.c_[R[:,0]*.94,R[:,1]-.02,R[:,0]*0]
    rng=np.random.default_rng(3); P+=rng.normal(0,.0006,P.shape)
    for s in range(N):
        v=(P-Q)*(.985 if s<N*.7 else .96); v*=np.minimum(1,.012/(np.linalg.norm(v,axis=1,keepdims=True)+1e-9)); Q=P.copy(); P=P+v; g=9.8*(.38 if alt else .7)*dt*dt*min(1,s/250); P[:,1]-=g
        for tur in range(4):
            for X,r,kk in (C+CB if tur==0 else C):
                a,b=X[:,0],X[:,1]; d=P[b]-P[a]; l=np.sqrt((d*d).sum(1))+1e-9; w=(.5*kk*np.where((l<r)&(kk==1.),.55,1)*(l-r)/l)[:,None]*d; P[a]+=w; P[b]-=w
        if alt and not ASKI:
            P[ust,1]+= (R[ust,1]-P[ust,1])*.25
            P[bacak,0]=np.where(P[bacak,0]*sag[bacak]<.003,.003*sag[bacak],P[bacak,0])
        if pin is not None: P[pin]=pin0[pin]
        if ASKI: P[:,2]=np.where(yon!=0,yon*np.maximum(yon*P[:,2],.002),P[:,2])
        d=f(P); t=np.full(n,.0055)+((0 if alt else .008*np.clip((1.10-P[:,1])/.05,0,1))) if not ASKI else np.full(n,.003); t=t+(.005*(P[:,1]>.98) if ZC is not None and alt else .003*(P[:,1]>1.0) if ZC is not None else 0); c=np.where(d<t)[0]
        if len(c):
            nn=grad(f,P[c]); P[c]+=nn*(t[c]-d[c])[:,None]; dv=P[c]-Q[c]; tn=dv-(dv*nn).sum(1,keepdims=True)*nn; P[c]-=tn*.45
        P[:,1]=np.maximum(P[:,1],.004)
    if ASKI: pass
    for _ in range(2):  # hafif puruz giderme
        A=np.zeros_like(P); w=np.zeros(n); np.add.at(A,E[:,0],P[E[:,1]]); np.add.at(A,E[:,1],P[E[:,0]]); np.add.at(w,E[:,0],1); np.add.at(w,E[:,1],1); L=A/w[:,None]-P
        ken=np.zeros(n,bool); ken[E[cnt==1].ravel()]=True; P[~ken]+=.28*L[~ken]
    st=np.linalg.norm(P[E[:,1]]-P[E[:,0]],axis=1)/r0
    print(f'{ad} n={n} f={len(F)} {time.time()-t0:.1f}s gerilme p95={np.percentile(st,95):.2f} max={st.max():.2f} y=[{P[:,1].min():.2f},{P[:,1].max():.2f}] hiz={np.abs(P-Q).max():.4f}',flush=True)
    return P,F,R,E,on
def normaller(P,F):
    m=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); N=np.zeros_like(P)
    for i in range(3): np.add.at(N,F[:,i],m)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def ao(P,F,E,N):
    w=np.zeros(len(P)); np.add.at(w,E[:,0],1); np.add.at(w,E[:,1],1); X=P.copy(); t=np.zeros(len(P))
    for i in range(1,41):
        A=np.zeros_like(X); np.add.at(A,E[:,0],X[E[:,1]]); np.add.at(A,E[:,1],X[E[:,0]]); X=.5*X+.5*A/w[:,None]
        if i in (4,12,40): t+=np.clip(((X-P)*N).sum(1)/(.0016*i**.5),-.6,1)
    return np.clip(1-.30*np.maximum(t,0)+.06*np.minimum(t,0)*-1,.28,1)
def glb(yol,parca):
    buf=b'';bv=[];ac=[];me=[];no=[]
    def ek(a,ct,ty,tgt,norm=False,mm=False):
        nonlocal buf; b=a.tobytes(); bv.append(dict(buffer=0,byteOffset=len(buf),byteLength=len(b),target=tgt)); buf+=b+b'\0'*(-len(b)%4)
        x=dict(bufferView=len(bv)-1,componentType=ct,count=len(a) if ty!='SCALAR' else a.size,type=ty)
        if norm:x['normalized']=True
        if mm:x['min']=a.min(0).tolist();x['max']=a.max(0).tolist()
        ac.append(x);return len(ac)-1
    for ad_,P,F,N,uv,col in parca:
        at=dict(POSITION=ek(P.astype('<f4'),5126,'VEC3',34962,mm=True),NORMAL=ek(N.astype('<f4'),5126,'VEC3',34962))
        if uv is not None: at['TEXCOORD_0']=ek(uv.astype('<f4'),5126,'VEC2',34962)
        if col is not None: at['COLOR_0']=ek((np.clip(col,0,1)*255).round().astype('u1'),5121,'VEC4',34962,True)
        big=len(P)>65535; ix=ek(F.ravel().astype('<u4' if big else '<u2'),5125 if big else 5123,'SCALAR',34963)
        me.append(dict(name=ad_,primitives=[dict(attributes=at,indices=ix)]));no.append(dict(name=ad_,mesh=len(me)-1))
    j=json.dumps(dict(asset=dict(version='2.0',generator='ncd-kumas'),scene=0,scenes=[dict(nodes=list(range(len(no))))],nodes=no,meshes=me,accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(buf))])).encode(); j+=b' '*(-len(j)%4)
    open(yol,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(buf))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
def goruntu(yol,parca,W=560,H=1000,y0=0,y1=1.85):
    out=[]
    for ang in (0,.9,np.pi):
        im=np.full((H,W,3),40,np.uint8); T=[];Z=[];Cc=[]
        for ad_,P,F,N,uv,col,rgb in parca:
            c,s=np.cos(ang),np.sin(ang); R=np.array([[c,0,-s],[0,1,0],[s,0,c]]); p=P@R.T; nn=N@R.T; sc=H/(y1-y0); xy=np.c_[W/2+p[:,0]*sc,H-(p[:,1]-y0)*sc]
            L=np.array([.45,.55,.7]);L/=np.linalg.norm(L); fn=nn[F].mean(1); b=fn@L; b=np.where(fn[:,2]<0,.25*np.abs(b),b); sh=.18+.82*np.clip(b,0,1); 
            if col is not None: sh*=col[F].mean(1)
            T.append(xy[F]);Z.append(p[F].mean(1)[:,2]);Cc.append(sh[:,None]*np.array(rgb)[None])
        T=np.concatenate(T);Z=np.concatenate(Z);Cc=np.concatenate(Cc)
        for i in np.argsort(Z): cv2.fillConvexPoly(im,(T[i]*16).astype(np.int32),tuple(float(x) for x in Cc[i]),cv2.LINE_AA,4)
        out.append(im)
    cv2.imwrite(yol,np.hstack(out))
def serit(on,P,yol2,gen,kal,kapali=False):
    """Kalip uzerindeki cizgiyi kumas yuzeyinde takip eden ince serit."""
    Vf,Ff=on; N=normaller(P,F_)[:len(Vf)]; pos=[];nor=[]
    A,B,C=Vf[Ff[:,0]],Vf[Ff[:,1]],Vf[Ff[:,2]]; d=(B[:,0]-A[:,0])*(C[:,1]-A[:,1])-(C[:,0]-A[:,0])*(B[:,1]-A[:,1])
    for x,y in yol2:
        u=((x-A[:,0])*(C[:,1]-A[:,1])-(C[:,0]-A[:,0])*(y-A[:,1]))/d; v=((B[:,0]-A[:,0])*(y-A[:,1])-(x-A[:,0])*(B[:,1]-A[:,1]))/d; i=np.argmax(np.minimum(np.minimum(u,v),1-u-v)); b=np.array([1-u[i]-v[i],u[i],v[i]]); pos.append(b@P[Ff[i]]); nn=b@N[Ff[i]]; nor.append(nn/np.linalg.norm(nn))
    pos=np.array(pos);nor=np.array(nor); 
    for _ in range(3): pos[1:-1]=.25*pos[:-2]+.5*pos[1:-1]+.25*pos[2:]; nor[1:-1]=.25*nor[:-2]+.5*nor[1:-1]+.25*nor[2:]
    t=np.gradient(pos,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); s=np.cross(t,nor); M=8; V=[];NN=[]
    for a in np.linspace(0,2*np.pi,M,endpoint=False): V.append(pos+nor*(kal*1.1+kal*np.sin(a))+s*gen*np.cos(a)); q=nor*np.sin(a)/kal+s*np.cos(a)/gen; NN.append(q/np.linalg.norm(q,axis=1,keepdims=True))
    V=np.concatenate(V);NN=np.concatenate(NN);m=len(pos);F=[]
    for a in range(M):
        b=(a+1)%M
        for i in range(m-1): F+=[[a*m+i,b*m+i,a*m+i+1],[b*m+i,b*m+i+1,a*m+i+1]]
    F=np.array(F); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); 
    if (fn*NN[F[:,0]]).sum()<0: F=F[:,::-1]
    return V,F,NN
if __name__=='__main__':
    if ad=='manken':
        V,F=yuzey(lambda p:govde(p)+.004,(-.5,-.02,-.2),(.5,1.85,.22),.0125); N=grad(govde,V); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
        if (fn*N[F[:,0]]).sum()<0: F=F[:,::-1]
        print('manken',len(V),len(F)); glb(cikti,[('manken',V,F,N,None,None)]); goruntu(arg[3],[('m',V,F,N,None,None,(190,185,180))]); sys.exit()
    P,F_,R,E,on=simule(K[ad]); N=normaller(P,F_); a=ao(P,F_,E,N); serbest=np.clip((aski if ASKI else govde)(P)/.07,0,1)
    if K[ad].get('alt'): serbest*=np.clip((1.0-P[:,1])/.25,0,1)
    col=np.c_[a,serbest,np.zeros(len(P)),np.ones(len(P))]; pr=[(ad,P,F_,N,np.c_[R[:,0],R[:,1]],col)]; go=[(ad,P,F_,N,None,a,(70,45,130))]
    ek=[]
    if ad=='fermuarli': ek.append(('fermuar',[(0,y) for y in np.linspace(1.550,1.235,40)],.0060,.0022))
    if ad in('palazzo','yuruyus') and not ASKI:
        for i,s in enumerate((-1,1)): ek.append((f'kordon{i}',[(s*(.010+.016*t+.006*np.sin(5*t)),1.046-.21*t) for t in np.linspace(0,1,30)],.0030,.0026))
    for nm,yl,g,kl in ek:
        V,FF,NN=serit(on,P,yl,g,kl); pr.append((nm,V,FF,NN,None,None)); go.append((nm,V,FF,NN,None,None,(200,200,200)))
    glb(cikti,pr); 
    if not ASKI: V,F=yuzey(govde,(-.5,-.02,-.2),(.5,1.85,.22),.02); go.append(('m',V,F if (np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])*grad(govde,V)[F[:,0]]).sum()>0 else F[:,::-1],grad(govde,V),None,None,(150,148,145)))
    goruntu(arg[3],go)
