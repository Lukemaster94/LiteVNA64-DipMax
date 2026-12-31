# The sprayed picture of the installer page. Run: node sign.js ../../docs sign.png && python3 spray.py sign.png ../../docs/img/dipmax.webp
import sys
import numpy as np
from PIL import Image
S=4; OX,OY=10,-36
rng=np.random.default_rng(5)
base=np.array(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)/255
base[...,:3]*=base[...,3:]
H,W=base.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def box(x,y,r): return slice(max(0,int(y-r)),max(0,min(H,int(y+r)+1))),slice(max(0,int(x-r)),max(0,min(W,int(x+r)+1)))
def curve(p):
    p=np.array(p,float); p=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); o=[]
    for i in range(1,len(p)-2):
        a,b,c,d=p[i-1:i+3]; L=np.hypot(*(c-b)[:2]); k=max(4,int(L/1.6))
        for t in np.linspace(0,1,k,endpoint=False): o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o)
def spray(D,F,p,wob=1.1,flow=1.0):
    c=curve(p); n=len(c)
    w=np.convolve(rng.normal(size=(n+40)),np.ones(25)/5,'same')[20:20+n]; v=np.convolve(rng.normal(size=(n+40)),np.ones(31)/5.6,'same')[20:20+n]
    for i,(x,y,r) in enumerate(c):
        x=(x+w[i]*wob+OX)*S; y=(y+v[i]*wob+OY)*S; rr=r*(1+.09*w[i])*S; m=box(x,y,3*rr)
        d=np.hypot(xx[m]-x,yy[m]-y)/rr
        D[m]+=flow*.55*np.exp(-(d/.72)**4); F[m]+=flow*.05*np.exp(-(d/1.12)**2)
def drip(D,x,y,l,r=1.7):
    c=x
    for t in np.arange(0,l,.25):
        c+=rng.normal()*.03; rr=r*(1-.35*t/l)*S; X,Y=(c+OX)*S,(y+t+OY)*S; m=box(X,Y,3*rr)
        D[m]+=np.exp(-((np.hypot(xx[m]-X,yy[m]-Y)/rr)**4))
    X,Y,q=(c+OX)*S,(y+l+OY)*S,r*1.35*S; m=box(X,Y,3*q); D[m]+=3*np.exp(-((np.hypot(xx[m]-X,yy[m]-Y)/q)**4))
def flecks(D,cx,cy,sx,sy,n):
    for _ in range(n):
        x,y=cx+rng.normal()*sx,cy+rng.normal()*sy; r=(.4+rng.exponential(.5))*S; X,Y=(x+OX)*S,(y+OY)*S
        if 0<x<320 and 44<y<392: m=box(X,Y,3*r+2); D[m]+=3*np.exp(-(np.hypot(xx[m]-X,yy[m]-Y)/r)**4)
def step(a,lo,hi): t=np.clip((a-lo)/(hi-lo),0,1); return t*t*(3-2*t)
def over(img,al,c):
    al=al[...,None]; c=np.array(c,np.float32)/255
    img[...,:3]=img[...,:3]*(1-al)+c*al; img[...,3:]=img[...,3:]*(1-al)+al
def lay(img,D,F,col,hi,dark):
    a=1-np.exp(-D); f=(1-np.exp(-F*1.7))*(1-a)
    over(img,np.clip(f*.75,0,.6),col)
    n=np.kron(rng.random((H//2,W//2)),np.ones((2,2)))
    over(img,(n<f**1.35*.5).astype(np.float32),col)
    e=step(a,.42,.62); over(img,e,col)
    over(img,step(D,2.9,4.2)*.95,hi)
    n2=np.kron(rng.random((H//2,W//2)),np.ones((2,2))); over(img,((n2<.10)&(a>.6)&(D<3)).astype(np.float32)*.5,dark)
Z=lambda:(np.zeros((H,W),np.float32),np.zeros((H,W),np.float32))
PINK=((240,48,216),(255,128,240),(184,24,168)); img=base
D,F=Z()
spray(D,F,[(137,108,5.5),(180,97,6.2),(240,92,6),(299,78,5),(303,84,5),(250,99,6),(190,106,6),(139,115,6.2)],.8)
for x,y,l in ((160,110,36),(214,102,47),(262,97,26)): drip(D,x,y,l,1.6)
flecks(D,215,100,48,18,40); lay(img,D,F,*PINK)
D,F=Z(); R=10.5
for p,w in (([(40,350,R+1),(37,300,R),(46,240,R-1),(56,199,R-1.5)],1.6),([(53,196,R-1),(68,238,R),(84,276,R+1.5),(98,240,R-1),(116,190,R-1.5)],1.4),([(116,188,R-1),(119,232,R),(124,284,R),(130,336,R+1.5)],1.6),([(146,342,R+1),(158,292,R),(172,236,R-1),(186,187,R-1)],1.5),([(185,185,R-1),(196,230,R),(206,284,R),(219,333,R+1)],1.5),([(142,296,R-2.5),(176,287,R-2),(222,279,R-3)],1.2),([(222,196,R),(246,240,R-1),(272,290,R),(300,336,R+1)],1.6),([(299,180,R-2),(276,226,R-1),(252,276,R),(226,340,R+1.5)],1.6),([(30,376,4.5),(110,366,5.5),(210,360,5),(306,346,3)],1.2)): spray(D,F,p,w)
for x,y,l in ((40,352,46),(84,284,40),(131,340,62),(147,344,30),(218,338,34),(263,284,34),(299,340,42)): drip(D,x,y,min(l,398-y),2)
flecks(D,165,270,95,62,150); lay(img,D,F,*PINK)
D,F=Z(); spray(D,F,[(66,182,2.6),(60,166,2.4),(60,165,2.4),(74,174,2.4),(75,174,2.4),(82,160,2.4),(83,160,2.4),(92,173,2.4),(93,173,2.4),(106,161,2.4),(106,162,2.4),(104,181,2.6),(84,184,2.6),(66,183,2.6)],.5)
lay(img,D,F,(255,208,0),(255,214,40),(216,168,0))
a=img[...,3:]; rgb=np.where(a>0,img[...,:3]/np.maximum(a,1e-4),0)
out=Image.fromarray((np.clip(np.concatenate([rgb,a],2),0,1)*255).astype(np.uint8))
out.save(sys.argv[2],quality=82,method=6)
