"""Kalıbı insana dök, iskelete bağla, benzetim ağını çıkar -> public/models/insan/<ad>.kiy
python -I giydir.py <bu klasör> <ham klasörü> <ad> <çıktı.kiy> <önizleme.png> [h]"""
import sys; sys.path.insert(0,sys.argv[1]); from beden import *; import dok,json,struct,cv2
from kalip import K
ham,ad,cikti,onizleme=sys.argv[2:6]; dok.h=float(sys.argv[6]) if len(sys.argv)>6 else .0125
I=Insan(ham); B=kur(I,ham+'/beden.pkl'); k=K[ad]; dok.govde=B.f; dok.ZC=B.yerlestir; dok.ad=ad; ALT=bool(k.get('alt'))
P,F,R,E,on=dok.simule(k); dok.F_=F; N=dok.normaller(P,F); AO=dok.ao(P,F,E,N); n=len(P); sdf=B.f(P)
# --- iskelet ağırlıkları: en yakın beden noktası, kumaş üzerinde yumuşatma
J,W=I.par[0]['J'],I.par[0]['W']; nk=len(I.eklem); bw=np.zeros((len(J),nk)); [np.add.at(bw,(np.arange(len(J)),J[:,i]),W[:,i]) for i in range(4)]
adE=[I.ad[e] for e in I.eklem]; el=np.array([('Hand' in a or 'Finger' in a) for a in adE]); ayak=np.array([('Foot' in a or 'Toe' in a) for a in adE]); kol=np.array([('Arm' in a or 'arm' in a) for a in adE]); bacak=np.array([('Thigh' in a or 'Calf' in a) for a in adE])
def tasi(kaynak,hedef):
    for i in np.where(kaynak)[0]:
        yan=' L ' if ' L ' in adE[i] else ' R '; h=[j for j,a in enumerate(adE) if hedef in a and yan in a][0]; bw[:,h]+=bw[:,i]; bw[:,i]=0
tasi(el,'Forearm'); tasi(ayak,'Calf'); kol_nokta=bw[:,kol].sum(1)>.5
if ALT: uy=(B.b>=2)&(B.V[:,1]>.12)|((B.b==1)&(B.V[:,1]<1.08)); bw[:,kol]=0
else: uy=(B.b<2)|((B.b==2)&(B.V[:,1]>.97)); bw[:,bacak]*=.35
bw/=bw.sum(1,keepdims=True)+1e-9
def yakin(A,Bn,kk=1):
    o=[]; 
    for c in np.array_split(np.arange(len(A)),max(1,len(A)//400)): o.append(np.argpartition(((A[c][:,None]-Bn[None])**2).sum(-1),kk-1,1)[:,:kk])
    return np.concatenate(o)
BV,Bw,BN=B.V[uy],bw[uy],B.n[uy]; y=yakin(P,BV,4); d=np.linalg.norm(P[:,None]-BV[y],axis=-1)+(BN[y]*N[:,None]).sum(-1).clip(-1,0)*-.05+.004; a=1/d**2; a/=a.sum(1,keepdims=True); w=(Bw[y]*a[...,None]).sum(1)
der=np.zeros(n); np.add.at(der,E.ravel(),1)
for _ in range(14):
    s=np.zeros_like(w); np.add.at(s,E[:,0],w[E[:,1]]); np.add.at(s,E[:,1],w[E[:,0]]); w=.4*w+.6*s/der[:,None]
def dort(w):
    j=np.argsort(-w,1)[:,:4]; q=np.take_along_axis(w,j,1); return j,q/q.sum(1,keepdims=True)
j4,w4=dort(w)
def ters(P,N,j,w):
    Mt=I.deri(B.M,j,w); Mi=np.linalg.inv(Mt); return np.einsum('ikl,il->ik',Mi[:,:3,:3],P)+Mi[:,:3,3],(lambda q:q/np.linalg.norm(q,axis=1,keepdims=True))(np.einsum('ilk,il->ik',Mt[:,:3,:3],N))
# --- benzetim ağı: aynı kalıp, seyrek
hh=dok.h; dok.h=.036 if ALT else .031; Rk,Fk,yk,onk=dok.dik(k); dok.h=hh; nf=len(on[0])
# ince düğümün kalıptaki yüzü: ön panel ilk nf düğüm
yuzF=np.zeros(len(F),bool); yuzF[:len(on[1])]=True
def bar(T2,q):
    A,Bb,C=T2[:,0],T2[:,1],T2[:,2]; d=(Bb[:,0]-A[:,0])*(C[:,1]-A[:,1])-(C[:,0]-A[:,0])*(Bb[:,1]-A[:,1]); u=((q[:,None,0]-A[:,0])*(C[:,1]-A[:,1])-(C[:,0]-A[:,0])*(q[:,None,1]-A[:,1]))/d; v=((Bb[:,0]-A[:,0])*(q[:,None,1]-A[:,1])-(q[:,None,0]-A[:,0])*(Bb[:,1]-A[:,1]))/d
    i=np.argmax(np.minimum(np.minimum(u,v),1-u-v),1); z=np.arange(len(q)); b=np.c_[1-u[z,i]-v[z,i],u[z,i],v[z,i]].clip(0,1); return i,b/b.sum(1,keepdims=True)
def esle(q,yuz_q,Rh,Fh,yuzh):
    i3=np.zeros((len(q),3),int); b3=np.zeros((len(q),3))
    for y_ in (True,False):
        m=yuz_q==y_; G=np.where(yuzh==y_)[0]
        for c in np.array_split(np.where(m)[0],max(1,m.sum()//300)):
            if len(c): i,b=bar(Rh[Fh[G]],q[c]); i3[c]=Fh[G][i]; b3[c]=b
    return i3,b3
yuzk=np.zeros(len(Fk),bool); yuzk[:len(onk[1])]=True
gi,gb=esle(R,np.arange(n)<nf,Rk,Fk,yuzk)              # ince -> seyrek
ki,kb=esle(Rk,np.arange(len(Rk))<len(onk[0]),R,F,yuzF) # seyrek düğümün ince yüzeydeki yeri
Pk=(P[ki]*kb[...,None]).sum(1); Nk=(N[ki]*kb[...,None]).sum(1); Nk/=np.linalg.norm(Nk,axis=1,keepdims=True); jk,wk=dort((w[ki]*kb[...,None]).sum(1))
e=np.sort(np.r_[Fk[:,[0,1]],Fk[:,[1,2]],Fk[:,[2,0]]],1); Ek,inv=np.unique(e,axis=0,return_inverse=True); opp=np.r_[Fk[:,2],Fk[:,0],Fk[:,1]]; o=np.argsort(inv.ravel(),kind='stable'); si=inv.ravel()[o]; ii=np.where(si[1:]==si[:-1])[0]; Bk=np.c_[opp[o][ii],opp[o][ii+1]]; Bk=Bk[Bk[:,0]!=Bk[:,1]]
sk=B.f(Pk)
# serbestlik: bedenden uzak ve uçlara yakın kumaş gezer; bel, omuz ve yaka tutulur
yk2=Rk[:,1]
if ALT: serb=np.clip((sk-.006)*1.5,0,.13)*np.clip((1.02-yk2)/.30,0,1)+.035*np.clip((.62-yk2)/.55,0,1)
else:
    ko=np.clip((np.abs(Rk[:,0])-.27)/.16,0,1); serb=np.clip((sk-.006)*1.6,0,.10)*np.clip((1.40-yk2)/.30,0,1)+.020*ko
    if ad in('body','uzunkol'): serb=np.clip((sk-.008)*.8,0,.012)
geri=np.clip(sk-.006,0,.10)
# --- örtü: bu kıyafet giyilince gizlenecek beden noktaları
def daralt(m,F,V,sinir=None):
    key=np.unique(np.round(V,4),axis=0,return_inverse=True)[1].ravel()
    mk=np.ones(int(key.max())+1,bool); np.logical_and.at(mk,key,m)
    o=mk.copy(); kf=key[F]; bad=~mk[kf].all(1)
    if sinir is not None:
        sk=np.zeros(int(key.max())+1,bool); np.logical_or.at(sk,key,sinir)
        bad&=sk[kf].any(1)
    o[kf[bad].ravel()]=False
    return o[key]
def yerel_etek(Q,bx):
    if len(Q)==0: return np.full(len(bx),9.)
    xs=np.arange(Q[:,0].min(),Q[:,0].max()+.02,.02)
    lo=np.array([Q[np.abs(Q[:,0]-c)<.03,1].min() if (np.abs(Q[:,0]-c)<.03).any() else np.nan for c in xs])
    ok=~np.isnan(lo)
    return np.interp(bx,xs[ok],lo[ok]) if ok.any() else np.full(len(bx),9.)
kenar=np.zeros(n,bool); c_=np.unique(np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1),axis=0,return_counts=True); kenar[c_[0][c_[1]==1].ravel()]=True
yb=yakin(B.V,P,1)[:,0]; uz=np.linalg.norm(P[yb]-B.V,axis=1); ku=np.sqrt(((B.V[:,None]-P[kenar][None])**2).sum(-1)).min(1)
if ALT:
    kemer=P[kenar&(P[:,1]>.8)]
    ky=kemer[((B.V[:,[0,2]][:,None]-kemer[:,[0,2]][None])**2).sum(-1).argmin(1),1]
    govde=(B.b==1)|((B.b==0)&(~kol_nokta)&(np.abs(B.V[:,0])<.22)&(B.V[:,1]>.6))
    ortu=(B.b==2)|(govde&(B.V[:,1]<ky-.012))
    ortu=daralt(ortu,I.par[0]['F'],B.V,B.V[:,1]>=ky-.012)
else:
    dv=P[yb]-B.V; dn=(dv*B.n).sum(1)
    etek_on=yerel_etek(P[(np.abs(P[:,0])<.2)&(np.arange(n)<nf)],B.V[:,0])
    etek_ar=yerel_etek(P[(np.abs(P[:,0])<.2)&(np.arange(n)>=nf)],B.V[:,0])
    etek=np.where(B.n[:,2]>.15,etek_on,np.where(B.n[:,2]<-.15,etek_ar,np.maximum(etek_on,etek_ar)))
    ku1=.008 if ad=='body' else .03
    ortu=((B.b==1)&(uz<.12)&(dn>0)&(ku>ku1)&(B.V[:,1]>=etek+.02))|((B.b==0)&(uz<.07)&(ku>.03)&(dn>-.012)&(np.linalg.norm(dv-dn[:,None]*B.n,axis=1)<.024)&(B.V[:,1]<1.50))
    if ad=='body':
        ortu|=(B.b==1)&(B.V[:,1]>1.33)&(((uz<.12)&(dn>0))|(ku<.02))
    ortu=daralt(ortu,I.par[0]['F'],B.V)
# --- fermuar, kordon: yüzeyi izleyen şerit; hareketi en yakın düğümden alır
ek=[]
if ad=='fermuarli': ek.append(('fermuar',[(0,y) for y in np.linspace(1.545,1.0,60)],.0050,.0020))
if ad in('palazzo','balon'):
    for i,s in enumerate((-1,1)): ek.append((f'kordon{i}',[(s*(.010+.016*t+.006*np.sin(5*t)),1.046-.17*t) for t in np.linspace(0,1,30)],.0026,.0022))
serbest=np.clip(sdf/.07,0,1); parca=[(ad,P,F,N,R,np.c_[AO,serbest],j4,w4,gi,gb)]; go=[(ad,P,F,N,None,AO,(70,45,130))]
for nm,yl,g,kl in ek:
    V,FF,NN=dok.serit(on,P,yl,g,kl); y1=yakin(V,P,1)[:,0]; parca.append((nm,V,FF,NN,V[:,:2],np.c_[np.ones(len(V)),serbest[y1]],j4[y1],w4[y1],gi[y1],gb[y1])); go.append((nm,V,FF,NN,None,None,(210,210,210)))
bas={'parca':[],'dizi':{}}; buf=b''
def yaz(a,tip):
    global buf; a=np.ascontiguousarray(a.astype(tip)); r=[len(buf),int(a.size),tip]; buf+=a.tobytes(); buf+=b'\0'*(-len(buf)%4); return r
for nm,V,FF,NN,UV,Bi,jj,ww,g_,b_ in parca:
    pb,nb=ters(V,NN,jj,ww); bas['parca'].append(dict(ad=nm,konum=yaz(pb,'<f4'),normal=yaz(nb,'<f4'),uv=yaz(UV,'<f4'),bilgi=yaz(Bi,'<f4'),eklem=yaz(jj,'u1'),agirlik=yaz(ww,'<f4'),gomI=yaz(g_,'<u2'),gomB=yaz(b_,'<f4'),indis=yaz(FF.ravel(),'<u2')))
pb,nb=ters(Pk,Nk,jk,wk)
bas['sim']=dict(n=len(Pk),konum=yaz(pb,'<f4'),normal=yaz(nb,'<f4'),eklem=yaz(jk,'u1'),agirlik=yaz(wk,'<f4'),ucgen=yaz(Fk.ravel(),'<u2'),kenar=yaz(Ek.ravel(),'<u2'),boy=yaz(np.linalg.norm(Pk[Ek[:,0]]-Pk[Ek[:,1]],axis=1),'<f4'),bukum=yaz(Bk.ravel(),'<u2'),bukumBoy=yaz(np.linalg.norm(Pk[Bk[:,0]]-Pk[Bk[:,1]],axis=1),'<f4'),serbest=yaz(serb,'<f4'),geri=yaz(geri,'<f4'))
bas['tur']='alt' if ALT else 'ust'; bas['kutu']=[P.min(0).round(4).tolist(),P.max(0).round(4).tolist()]; bas.pop('dizi')
js=json.dumps(bas).encode(); js+=b' '*(-(len(js)+4)%4); open(cikti,'wb').write(struct.pack('<I',len(js))+js+buf)
hp=I.par[1]; Vh=I.pozla(hp,B.M); Fh=hp['F']
if ALT:
    ortuK=np.zeros(len(Vh),bool)
else:
    fh=np.cross(Vh[Fh[:,1]]-Vh[Fh[:,0]],Vh[Fh[:,2]]-Vh[Fh[:,0]]); Nh=np.zeros_like(Vh)
    for i in range(3): np.add.at(Nh,Fh[:,i],fh)
    Nh/=np.linalg.norm(Nh,axis=1,keepdims=True)+1e-12
    yh=yakin(Vh,P,1)[:,0]; dvh=P[yh]-Vh; uzh=np.linalg.norm(dvh,axis=1)
    yaka=P[kenar&(np.abs(R[:,0])<.115)&(R[:,1]>1.35)]
    if len(yaka):
        yy=yaka[((Vh[:,[0,2]][:,None]-yaka[:,[0,2]][None])**2).sum(-1).argmin(1),1]
        kuh=np.sqrt(((Vh[:,None]-P[kenar][None])**2).sum(-1)).min(1)
        ortuK=(Vh[:,1]<yy-.012)&(uzh<.05)&(kuh>.015)&((dvh*N[yh]).sum(1)>0)&((dvh*Nh).sum(1)>0)&((N[yh]*Nh).sum(1)>.2)
        ortuK=daralt(ortuK,Fh,Vh)
    else:
        ortuK=np.zeros(len(Vh),bool)
np.savez(ham+f'/ortu-{ad}.npz',g=ortu,k=ortuK); print(ad,'ince',n,'seyrek',len(Pk),'kenar',len(Ek),'serbest max',serb.max().round(3),'ortu',ortu.sum(),'ortuK',ortuK.sum(),len(buf)//1024,'KB')
Fb=I.par[0]['F']; Fb=Fb[~ortu[Fb].all(1)]; go.append(('m',B.V,Fb,B.n,None,None,(150,170,200))); dok.goruntu(onizleme,go)
