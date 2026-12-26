"""Dikis kaliplari: sag yarinin dis cizgisi (metre). etiket: a=acik, d=dikis."""
import numpy as np
def egri(p,n=14):
    p=np.array(p,float); t=np.linspace(0,1,n)[:,None]
    if len(p)==3: return (1-t)**2*p[0]+2*t*(1-t)*p[1]+t*t*p[2]
    return (1-t)**3*p[0]+3*t*(1-t)**2*p[1]+3*t*t*(1-t)*p[2]+t**3*p[3]
def ust(on,arka,omuz,kol_ust,mansetler,alt_kol,yan):
    def y(boyun): return [('a',egri(boyun)),('d',np.array([boyun[-1],*omuz,*kol_ust])),('a',np.array(mansetler)),('d',egri(alt_kol)),('d',egri(yan)),('a',np.array([yan[-1],(0,yan[-1][1])]))]
    return y(on),y(arka)
K={}
K['bluz']=dict(zip(('on','arka'),ust([(0,1.405),(.085,1.405),(.105,1.492)],[(0,1.468),(.07,1.468),(.105,1.492)],
  [(.205,1.455)],[(.355,1.180),(.470,.900)],[(.470,.900),(.235,.800)],[(.235,.800),(.245,1.08),(.225,1.17)],[(.225,1.17),(.205,1.08),(.205,.885)])))
def f(m,r,q):  # yan dikiste buzgu
    r=r*np.where((np.abs(m[:,0])>.150)&(m[:,1]<1.17)&(np.abs(m[:,0])<.23)&(np.abs(q[:,1])>.5*np.linalg.norm(q,axis=1)),.60,1); return r*np.where(m[:,1]<.905,np.where(np.abs(q[:,0])>np.abs(q[:,1]),.86,1),1)
K['bluz']['esneme']=f
K['body']=dict(zip(('on','arka'),ust([(0,1.532),(.05,1.532),(.083,1.545)],[(0,1.540),(.05,1.540),(.083,1.545)],
  [(.092,1.488)],[(.128,1.462)],[(.128,1.462),(.122,1.40),(.150,1.315),(.212,1.262)],[(.212,1.262),(.212,1.24),(.211,1.22)],[(.211,1.22),(.190,1.12),(.200,1.020)])))
K['body']['esneme']=lambda m,r,q:r*np.where((m[:,1]>1.485),.93,1)
K['fermuarli']=dict(zip(('on','arka'),ust([(0,1.555),(.05,1.555),(.092,1.565)],[(0,1.560),(.05,1.560),(.092,1.565)],
  [(.104,1.492),(.225,1.460)],[(.392,1.190),(.478,.905)],[(.478,.905),(.342,.858)],[(.342,.858),(.250,1.10),(.236,1.210)],[(.236,1.210),(.243,1.10),(.240,.945)])))
def f(m,r,q):
    kol=(np.abs(m[:,0])>.31)&(m[:,1]<.985)&((np.abs(m[:,0])-.41)*.38-(m[:,1]-.885)*.92>-.045)
    et=(m[:,1]<.992)&(np.abs(m[:,0])<.27); ya=np.abs(q[:,0])>.6*np.linalg.norm(q,axis=1)
    return r*np.where(et&ya,.76,1)*np.where(kol&ya,.70,1)*np.where((m[:,1]>1.49)&(np.abs(m[:,0])<.12)&ya,.97,1)
K['fermuarli']['esneme']=f
def alt(dis,ic,y0):
    o=[('a',np.array([(0,1.062),dis[0]])),('d',egri(dis) if len(dis)<5 else np.array(dis)),('a',np.array([dis[-1],ic[0]])),('d',np.array(ic)),('d',np.array([ic[-1],(0,.770)]))]
    return dict(on=o,arka=o,alt=True)
def bel(ek=None):
    def f(m,r,q):
        ya=np.abs(q[:,0])>.6*np.linalg.norm(q,axis=1); r=r*np.where((m[:,1]>1.025)&ya,.72,1)
        return ek(m,r,q,ya) if ek else r
    return f
K['palazzo']=alt([(.186,1.062),(.290,.90),(.320,.50),(.395,.065)],[(.022,.065),(.014,.755)],0); K['palazzo']['esneme']=bel()
K['yuruyus']=alt([(.180,1.062),(.270,.92),(.248,.55),(.240,.085)],[(.026,.085),(.014,.755)],0); K['yuruyus']['esneme']=bel()
K['balon']=alt([(.182,1.062),(.250,.92),(.470,.42),(.262,.030)],[(.016,.030),(.014,.755)],0)
K['balon']['esneme']=bel(lambda m,r,q,ya:r*np.where((m[:,1]<.085)&ya,.46,1))
K['uzunkol']=dict(zip(('on','arka'),ust([(0,1.462),(.060,1.466),(.086,1.512)],[(0,1.500),(.060,1.500),(.086,1.512)],
  [(.168,1.462)],[(.345,1.197),(.460,.964)],[(.460,.964),(.378,.923)],[(.378,.923),(.266,1.154),(.192,1.156)],[(.192,1.156),(.174,1.078),(.196,1.000)])))
K['uzunkol']['esneme']=lambda m,r,q:r*np.where((m[:,1]>1.47)&(np.abs(m[:,0])<.1),.95,1)
K['ispanyol']=alt([(.176,1.062),(.206,.99),(.232,.90),(.232,.80),(.212,.66),(.186,.50),(.186,.42),(.205,.32),(.238,.18),(.268,.045)],[(.026,.045),(.018,.42),(.014,.755)],0); K['ispanyol']['esneme']=bel()
