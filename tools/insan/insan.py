"""Rocketbox insanı: okuma, pozlama, deri (LBS) ve ters deri."""
import json,numpy as np
class Insan:
    def __init__(s,yol):
        s.m=json.load(open(yol+'/ham.json',encoding='utf8')); s.b=np.fromfile(yol+'/ham.bin','<f8'); m=s.m
        s.d=m['dugum']; s.ad=[d['ad'] for d in s.d]; s.ix={a:i for i,a in enumerate(s.ad)}
        s.ana=-np.ones(len(s.d),int)
        for i,d in enumerate(s.d):
            for c in d['c']: s.ana[c]=i
        s.eklem=m['eklem']; s.ibm=s.al(m['ibm']).reshape(-1,4,4).transpose(0,2,1)
        s.t0=np.array([d['t'] for d in s.d],float); s.r0=np.array([d['r'] for d in s.d],float); s.s0=np.array([d['s'] for d in s.d],float)
        s.par=[{k:s.al(p[k]) for k in 'PNUJWF'} for p in m['parca']]
        for p in s.par: p['J']=p['J'].astype(int); p['F']=p['F'].astype(int)
    def al(s,r):
        a=s.b[r['o']//8:r['o']//8+r['n']]; return a.reshape(-1,r['en']) if r['en']>1 else a
    def dunya(s,r=None,t=None):
        r=s.r0 if r is None else r; t=s.t0 if t is None else t; W=[None]*len(s.d)
        def git(i):
            if W[i] is not None: return W[i]
            L=np.eye(4); L[:3,:3]=dondur(r[i])*s.s0[i]; L[:3,3]=t[i]; W[i]=L if s.ana[i]<0 else git(s.ana[i])@L; return W[i]
        for i in range(len(s.d)): git(i)
        return np.array(W)
    def matris(s,W): return W[s.eklem]@s.ibm
    def deri(s,M,J,W): return np.einsum('ij,ijkl->ikl',W,M[J])
    def pozla(s,p,M):
        B=s.deri(M,p['J'],p['W']); return np.einsum('ikl,il->ik',B[:,:3,:3],p['P'])+B[:,:3,3]
    def klip(s,ad,zaman):
        r,t=s.r0.copy(),s.t0.copy()
        for k in s.m['anim'][ad]:
            i=s.ix.get(k['dugum']); 
            if i is None: continue
            T=s.al(k['t']); V=s.al(k['v']); x=np.clip(np.interp(zaman,T,np.arange(len(T))),0,len(T)-1); a=int(x); b=min(a+1,len(T)-1); f=x-a
            if k['yol']=='rotation':
                p,q=V[a],V[b]; q=q*np.sign(p@q or 1); v=p*(1-f)+q*f; r[i]=v/np.linalg.norm(v)
            elif k['yol']=='translation': t[i]=V[a]*(1-f)+V[b]*f
        return r,t
def dondur(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def kuat(R):
    w=np.sqrt(max(0,1+np.trace(R)))/2
    if w>1e-3: return np.array([(R[2,1]-R[1,2])/(4*w),(R[0,2]-R[2,0])/(4*w),(R[1,0]-R[0,1])/(4*w),w])
    k=int(np.argmax(np.diag(R))); a,b,c=k,(k+1)%3,(k+2)%3; r=np.sqrt(1+R[a,a]-R[b,b]-R[c,c]); q=np.zeros(4); q[a]=r/2; q[3]=(R[c,b]-R[b,c])/(2*r); q[b]=(R[b,a]+R[a,b])/(2*r); q[c]=(R[c,a]+R[a,c])/(2*r); return q
