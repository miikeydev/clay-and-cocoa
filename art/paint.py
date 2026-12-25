"""Original wrap illustrations for the two UVs. Run with Python, Pillow & NumPy."""
from pathlib import Path
import math
from math import sin, cos, pi, tau
import random as rnd
import numpy as np
from PIL import Image, ImageDraw, ImageColor

ROOT = Path(__file__).resolve().parent
W, H, S = 1536, 704, 3

def rgb(c):
    return ImageColor.getrgb('#'+c) if isinstance(c,str) else c

def cmix(a,b,t):
    return tuple(round((1-t)*x+t*y) for x,y in zip(rgb(a),rgb(b)))

def points(seq):
    return [(round(x*S),round(y*S)) for x,y in seq]

def shape(seq,c):
    draw.polygon(points(seq),fill=rgb(c))

def dot(x,y,r,c,aspect=1):
    if r<0.02: return
    draw.ellipse(points([(x-r,y-r*aspect),(x+r,y+r*aspect)]),fill=rgb(c))

def line(seq,c,w):
    draw.line(points(seq),fill=rgb(c),width=max(1,round(w*S)),joint="curve")

def curve(p0,p1,p2,p3,N=20):
    return [tuple((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d for a,b,c,d in zip(p0,p1,p2,p3)) for t in (i/N for i in range(N+1))]

def arch(x,y,r,a,b,c,w,aspect=1):
    line([(x+r*cos(a+(b-a)*t/70),y+r*sin(a+(b-a)*t/70)*aspect) for t in range(71)],c,w)

def star(x,y,r,c,twist=0,ratio=1.35):
    seq=[]
    for j in range(32):
        a=j*tau/32
        l=cos(a)**3*r
        h=sin(a)**3*r*ratio
        seq.append((x+l*cos(twist)-h*sin(twist),y+l*sin(twist)+h*cos(twist)))
    shape(seq,c)

def lance(x,y,dx,dy,w,c,bend=.2):
    def at(t,off=0):
        k=off*w/math.hypot(dx,dy)
        return x+t*dx-dy*k,y+t*dy+dx*k
    seq=curve(at(0),at(.37,1+bend),at(.75,.85+bend),at(1))
    seq+=curve(at(1),at(.65,-.4+bend),at(.28,-1+bend),at(0))
    shape(seq,c)
    return at

def sun(x,y):
    # Swirling tapering individual strokes
    for j in range(24):
        t=tau*j/24+.11
        dx,dy=cos(t),1.08*sin(t)
        x0,y0=x+dx*64,y+dy*64
        n=27+rnd.uniform(-4,4)+9*(j%2)
        lance(x0,y0,dx*n-dy*7,dy*n+dx*7,5.5 if j%2 else 4,"bf562f" if j%2 else "da8428",-.55)
        if j%2==0: dot(x+(n+74)*dx-6*dy,y+(n+74)*dy+6*dx,2.1,"d28127")
    dot(x,y,58,"af3b20",1.07)
    dot(x-2,y-2,56,"e56026",1.06)
    arch(x,y,50,.12,4.76,"f59031",3.5,1.07)
    arch(x,y,45,2.7,4.6,"ffd477",1.5,1.07)
    for j in range(12):
        t=4.95+.1*j
        dot(x+49*cos(t),y+53*sin(t),1.5,"ffd477")
    for j in range(4):
        t=tau*j/4
        lance(x+8*cos(t),y+8*sin(t),25*cos(t),27*sin(t),5,"ffad35",0)
    star(x,y,14,"ffe89c",.03,1.08)
    for t in [pi*.25,pi*.75,pi*1.25,pi*1.75]:
        dot(x+24*cos(t),y+24*sin(t),2.6,"ffcf5f")

def moon(x,y):
    cream='ffeda5'
    gold='fdb84c'
    # Two intersecting arcs yield a clean crescent with the painted sky visible through it.
    def lunar(t,inner=False):
        a=26+64*cos(t) if inner else 75*cos(t)
        b=-16+64*sin(t) if inner else 75*sin(t)
        return x+a,y+b*1.08
    angle=math.atan2(-16,26)
    d=math.hypot(26,16)
    a=math.acos((d*d+75*75-64*64)/(2*d*75))
    b=math.acos((75*75-d*d-64*64)/(2*d*64))
    outer=[lunar(angle+a+(tau-2*a)*i/100) for i in range(101)]
    inner=[lunar(angle-b-(tau-2*b)*i/100,True) for i in range(101)]
    shape(outer+inner,cream)
    line(outer,gold,3)
    line(inner,'ffda75',2.4)
    arch(x,y,68,1.14,3.8,'ffce57',3.3,1.08)
    arch(x,y,63,1.6,3.35,'fff8d2',2,1.08)
    arch(x,y,88,1.22,4.32,'f2b854',1.7,1.08)
    for j in range(13):
        t=4.5+.165*j
        dot(x+87*cos(t),y+93*sin(t),2.1,gold)
    star(x+27,y-19,25,cream,.10)
    star(x+27,y-19,12,gold,.1)
    star(x+58,y+9,9,'ffcf63',-.2)
    star(x+4,y-56,6,'ffd477',.1)
    dot(x+3,y+12,3,cream)
    dot(x+36,y+23,2,cream)

def sprig(x,y,k,night,small=False):
    colors=['ffe09a','e39c49','fff3bb','fabb64'] if night else ['193e47','1d5656','317675','254752']
    scale=.65 if small else 1
    def p(i,h):
        return x+i*scale*k,y+h*scale
    stem=curve(p(0,0),p(64,-61),p(101,-130),p(55,-196),78)
    line(stem,colors[0],3.7*scale)
    for j,i in enumerate(range(8,76,6)):
        u,v=stem[i]
        sign=1 if (j%2) else -1
        a= -pi/2+.92-i*.019+sign*.91
        lon=scale*rnd.uniform(36,52)*(1-(i/135)**2)
        dx=k*lon*cos(a)
        dy=lon*sin(a)
        if j in [3,8]:
            line([(u,v),(u+dx,v+dy)],colors[2],2.2*scale)
            dot(u+dx,v+dy,7*scale,"eb6940" if night else "d74929")
            dot(u+dx-1,v+dy-2,2*scale,"ffb43d")
        else:
            at=lance(u,v,dx,dy,scale*rnd.uniform(8.5,12),colors[j%4],sign*.45*k)
            line([at(.1),at(.55,sign*.15*k)],colors[(j+1)%4],1.6)
    u,v=stem[-1]
    lance(u,v,-k*scale*19,-scale*24,scale*7,colors[1])

def ridge(x,layer):
    t=x*tau/W
    return (306+layer*31+22*cos(2*t+layer*1.8)+15*sin(8*t+layer*2.7)+
            12*cos(5*t+1+layer*1.3)+6*sin(14*t+layer*3)+4*sin(22*t+layer*3.1)+2*sin(t*49))

def bands(y,width,color,wave=1):
    def path(ofs):
        return [(x,y+ofs+wave*(sin(x*tau/W*7)+.5*sin(x*tau/W*23+ofs*.2))) for x in range(0,W+4,3)]
    shape(path(0)+path(width)[::-1],color)

def paint(night):
    global draw
    rng=np.random.default_rng(1284+night)
    rnd.seed(8102+night)
    cream='ffe4ac' if night else 'ffe9bc'
    gold='f9bd5c' if night else 'f8ba46'
    ink='142642' if night else '993416'
    ramp=[(0,'934726'),(14,'d99857'),(35,cream),(43,'fff4ce'),(53,gold),(60,cream),
          (69,'113354' if night else 'ffeece'),(163,'183563' if night else 'ffedc8'),
          (251,'255889' if night else 'ffda95'),(350,'4bb2b4' if night else 'ffb077'),
          (470,ink),(498,'73331f'),(518,'7e3a23'),
          (532,'143351' if night else 'a3391d'),(610,'204877' if night else 'e56938'),
          (680,'173056' if night else 'a3391d'),(704,ink)]
    im=Image.new("RGB",(W*S,H*S))
    draw=ImageDraw.Draw(im)
    for (a,c),(b,d) in zip(ramp,ramp[1:]):
        for i in range(S*a,S*b):
            draw.line([(0,i),(W*S,i)],cmix(c,d,(i/S-a)/(b-a)))
    # Isolated dots and sparks.
    for j in range(155):
        x=rnd.randrange(W)
        y=rnd.randrange(108,337)
        if min(abs(x-center) for center in [W/2,W/2-510,W/2+510]) < 103: continue
        c=rnd.choice(['ffc760','ffeaa5','fff4d8','91bbcb'] if night else ['c0603f','df802b','fff2d6'])
        if j%4: dot(x,y,rnd.uniform(1,3.6),c)
        else: star(x,y,rnd.uniform(3,10),c,rnd.uniform(-.3,.3))
    for x in [W/2-510,W/2,W/2+510]:
        if night: moon(x,210)
        else: sun(x,212)
        for k in (-1,1):
            star(x+k*125,155,8,cream if night else 'b75d29',.24*k)
            star(x+k*139,131,5,gold,.24*k)
    # Panoramic series of painted hill strata
    cols=['4986a4','225582','173e68','0b2846','132541'] if night else ['e5864a','d66239','b74027','843529','61291f']
    for l,c in enumerate(cols):
        seq=[(x,ridge(x,l)) for x in range(0,W+1,3)]
        shape(seq+[(W,499),(0,499)],c)
        if l in [1,3]:
            line(seq,gold if l==3 else cmix(c,cream,.75),3 if l==3 else 2)
        for j in range(53):
            x=rnd.randrange(W)
            n=rnd.randrange(4,26)
            y=rnd.uniform(6,23)
            line([(i,ridge(i,l)+y) for i in range(x,x+n*3,3)],cmix(c,cream,rnd.uniform(.07,.25)),rnd.uniform(1,4))
    for x in [W/2-510,W/2,W/2+510]:
        for k in [-1,1]:
            sprig(x+k*114,363+(6 if k==1 else 0),k,night)
            sprig(x+k*189,395,-k,night,True)
            for i in range(6):
                dot(x+k*(10+15*i),370+8*sin(i*.8),2.8-i*.15,cream)
    # Exposed biscuit foot, glaze line, hand-gilded edge.
    bands(431,9,ink)
    bands(434,6,gold)
    bands(440,18,'a84729' if night else 'c76132')
    bands(455,35,'bb6037' if night else 'aa4626')
    bands(457,5,'db8350')
    bands(469,6,'87381f')
    bands(43,15,gold,.2)
    bands(46,5,'fff1ac',.26)
    bands(57,12,ink)
    bands(66,4,gold)
    bands(77,2,'e6a14a',1.3)
    for j in range(48):
        x=(j+.5)*W/48
        if j%2: dot(x,89+1.6*sin(x/25),2.6,gold)
        else: star(x,89+1.6*sin(x/25),5,gold if night else ink,0)
    # Separate handle UV strip.
    for x in [240,1260]:
        for off,w in [(-40,10),(-13,30),(31,10)]:
            line([(x+off,520),(x+off,H)],gold,w)
    for x in range(340,1200,100):
        for y in range(553,690,61):
            star(x,y,18,cream if night else 'ffca7c',0,.52)
    # Flecks from iron in the glaze and multiscale scumbled brush marks.
    for j in range(2650):
        x=rnd.randint(0,W-1); y=rnd.randint(4,H-1)
        c=im.getpixel((x*S,y*S))
        tint=cmix(c,rnd.choice(['5a270f','ffe5a7','171927']),rnd.uniform(.13,.74))
        dot(x,y,.4+2.2*rnd.random()**4,tint,rnd.uniform(.71,1.3))
    for j in range(2290):
        x=rnd.randint(0,W-1)
        y=rnd.randint(0,H-1)
        c=im.getpixel((x*S,y*S))
        tint=cmix(c,rnd.choice(['ffefcc','280f07']),rnd.uniform(.04,.17))
        lance(x,y,rnd.uniform(4,49),rnd.uniform(-6,6),rnd.uniform(.3,2.4),tint)
    def noise(u,v):
        field=Image.fromarray(rng.normal(size=(v,u)).astype('float32'))
        return np.array(field.resize((W,H),Image.Resampling.BICUBIC))
    # Slightly displace outlines to keep the gesture of each stroke.
    y,x=np.mgrid[0:H,0:W]
    arr=np.array(im.resize((W*2,H*2),Image.Resampling.LANCZOS))
    def jitter(): return noise(110,66)*1.3+noise(430,162)*.65+noise(833,531)*.35
    x=np.rint(x*2+jitter()).astype(int)% (W*2)
    y=np.clip(np.rint(y*2+jitter()).astype(int),0,H*2-1)
    c=(arr[y,x].astype(float)+arr[y,(x+1)%(W*2)]+arr[(y+1)%(H*2),x]+arr[(y+1)%(H*2),(x+1)%(W*2)])*.25
    grain=noise(16,12)*4+noise(44,40)*3+noise(88,86)*3.1+noise(32,236)*2.1+noise(640,497)*2.7+noise(W,H)*2.2
    c+=grain[:,:,None]*np.array([.92,.85,.82])
    Image.fromarray(np.clip(c,0,255).astype('uint8')).save(ROOT/('lune.png' if night else 'soleil.png'),compress_level=8)

if __name__=='__main__':
    paint(False)
    paint(True)
