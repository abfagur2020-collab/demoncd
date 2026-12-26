"""Manken: imzali uzaklik alani (SDF) ve yuzey agi."""
import numpy as np

_T = np.array([  # y, yari genislik, yari derinlik, z merkezi
 [.74,.085,.070,-.004],[.80,.140,.100,-.006],[.86,.168,.112,-.010],[.91,.172,.114,-.012],[.98,.156,.103,-.006],[1.05,.128,.089,0],
 [1.12,.117,.084,.002],[1.19,.127,.094,.008],[1.27,.143,.110,.014],[1.33,.150,.103,.009],[1.39,.150,.082,.0],
 [1.430,.126,.064,-.006],[1.462,.080,.056,-.006],[1.50,.053,.050,-.002],[1.55,.046,.047,.004],[1.61,.044,.047,.010]])
def _puruzsuz(T,m=240):
    y=np.linspace(T[0,0],T[-1,0],m); o=[y]
    for i in (1,2,3):
        v=np.interp(y,T[:,0],T[:,i]); k=np.exp(-.5*(np.arange(-16,17)/6.5)**2); k/=k.sum(); o.append(np.convolve(np.pad(v,16,'edge'),k,'valid'))
    return np.stack(o,1)
T=_puruzsuz(_T)

def _cap(p,a,b,ra,rb):
    a=np.array(a);b=np.array(b);ab=b-a
    t=np.clip(((p-a)@ab)/(ab@ab),0,1)
    return np.linalg.norm(p-a-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t)
def _smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def _ell(p,c,r):
    q=(p-np.array(c))/np.array(r); l=np.linalg.norm(q,axis=1); return (l-1)*min(r)

def govde(p):
    y=p[:,1]; yc=np.clip(y,T[0,0],T[-1,0])
    a,b,z=(np.interp(yc,T[:,0],T[:,i]) for i in (1,2,3))
    x_,z_=p[:,0]/a,(p[:,2]-z)/b
    l=np.sqrt(x_**2+z_**2)+1e-9
    g=np.sqrt((x_/a)**2+(z_/b)**2)/l+1e-9
    d=(l-1)/np.maximum(g,1e-3)
    d=np.where(l<.3,-.3*np.minimum(a,b)-.02,d)
    dy=np.abs(y-yc); d=np.where(dy>0,np.sqrt(np.maximum(d,0)**2+dy**2)+np.minimum(d,0)*0,d)
    q=np.c_[np.abs(p[:,0]),p[:,1:]]
    d=_smin(d,_ell(q,(.072,1.275,.082),(.064,.062,.050)),.06)
    d=_smin(d,_ell(q,(.075,.90,-.075),(.085,.085,.062)),.05)
    d=_smin(d,_ell(p,(0,1.700,.016),(.066,.098,.080)),.03); d=_smin(d,_ell(p,(0,1.655,.034),(.046,.066,.056)),.03)
    k=_cap(q,(.150,1.392,-.006),(.292,1.145,-.008),.043,.033)
    k=_smin(k,_cap(q,(.292,1.145,-.008),(.388,.925,.022),.034,.023),.015)
    k=_smin(k,_cap(q,(.392,.905,.026),(.424,.800,.040),.023,.012),.02)
    d=_smin(d,k,.055)
    b=_cap(q,(.090,.86,0),(.098,.49,.006),.086,.050)
    b=_smin(b,_cap(q,(.098,.49,.004),(.102,.10,-.014),.048,.030),.02)
    b=_smin(b,_ell(q,(.099,.37,-.016),(.050,.13,.052)),.03)
    b=_smin(b,_cap(q,(.103,.085,-.018),(.112,.022,.105),.030,.020),.02)
    return _smin(d,b,.055)

def aski(p):
    """Aski: omuz yayi, asagi dogru 12 cm inen ince levha (seyrek kumasin arasindan kaymasin)."""
    x=np.abs(p[:,0]); yl=np.interp(x,[0,.10,.20],[1.478,1.462,1.405]); y=p[:,1]+np.clip(yl-p[:,1],0,.12)
    return _cap(np.c_[np.minimum(x,.2)*0+x,y-yl,p[:,2]],(0,0,0),(.20,0,0),.014,.014)

def grad(f,p,e=1e-3):
    n=np.stack([f(p+v)-f(p-v) for v in np.eye(3)*e],1)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)

def yuzey(f,lo,hi,h):
    """Naif surface nets."""
    ax=[np.arange(lo[i],hi[i]+h,h) for i in range(3)]; s=[len(a) for a in ax]
    G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
    D=np.concatenate([f(c) for c in np.array_split(G,40)]).reshape(s); I=D<0
    c=np.zeros([n-1 for n in s],int)
    for i in (0,1):
        for j in (0,1):
            for k in (0,1): c+=I[i:s[0]-1+i,j:s[1]-1+j,k:s[2]-1+k]
    act=(c>0)&(c<8); idx=-np.ones(act.shape,int); idx[act]=np.arange(act.sum())
    V=np.argwhere(act)*h+np.array(lo)+h/2
    for _ in range(6): V=V-f(V)[:,None]*grad(f,V)*.8
    F=[]
    for a in range(3):
        b,d=(a+1)%3,(a+2)%3
        sl=lambda o:tuple(slice(1 if i!=a else o,-1 if (i!=a or o==0) else None) for i in range(3))
        A=I[sl(0)];B=I[sl(1)]; e=np.argwhere(A!=B); fl=A[tuple(e.T)]
        base=e.copy(); base[:,b]+=1; base[:,d]+=1
        def at(db,dd):
            t=base.copy(); t[:,b]+=db-1; t[:,d]+=dd-1; return idx[tuple(t.T)]
        q=np.stack([at(0,0),at(1,0),at(1,1),at(0,1)],1)
        q=np.where(fl[:,None],q,q[:,::-1]); F+= [q[:,[0,1,2]],q[:,[0,2,3]]]
    F=np.concatenate(F); F=F[(F>=0).all(1)]
    return V,F
