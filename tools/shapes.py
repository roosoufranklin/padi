# Builds shapes.js (run from the repo root): every wallpaper object as one outline in a 100x100 box.
import math as m, json, matplotlib, os
from shapely.geometry import *
from shapely.ops import unary_union as U
from shapely import affinity as A
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
L=lambda p,w=8,c=1:LineString(p).buffer(w/2,cap_style=c,join_style=1,quad_segs=10)
C=lambda x,y,r:Point(x,y).buffer(r,quad_segs=24)
ring=lambda x,y,r,i:C(x,y,r)-C(x,y,i)
def R(x,y,w,h,r=3): return box(x+r,y+r,x+w-r,y+h-r).buffer(r,quad_segs=8)
P=lambda *p:Polygon(p)
rnd=lambda g,r=2:g.buffer(-r).buffer(2*r).buffer(-r)
fn=lambda f,a,b,n=90:[f(a+(b-a)*i/n) for i in range(n+1)]
reg=lambda n,x,y,r,o=0:Polygon([(x+r*m.cos(o+i*2*m.pi/n),y+r*m.sin(o+i*2*m.pi/n)) for i in range(n)])
F=TTFont(os.path.join(matplotlib.get_data_path(),'fonts/ttf/DejaVuSerif.ttf'));gs=F.getGlyphSet();cm=F.getBestCmap()
def G(ch):
  pen=DecomposingRecordingPen(gs);gs[cm[ord(ch)]].draw(pen);cs=[];cur=[]
  for op,a in pen.value:
    if op=='moveTo':cur=[a[0]]
    elif op=='lineTo':cur.append(a[0])
    elif op=='qCurveTo':
      p0=cur[-1];pts=list(a)
      for i in range(len(pts)-1):
        c=pts[i];e=pts[i+1] if i==len(pts)-2 else((c[0]+pts[i+1][0])/2,(c[1]+pts[i+1][1])/2)
        cur+=[((1-t)**2*p0[0]+2*t*(1-t)*c[0]+t*t*e[0],(1-t)**2*p0[1]+2*t*(1-t)*c[1]+t*t*e[1]) for t in[k/8 for k in range(1,9)]];p0=e
    elif op in('closePath','endPath'):cs.append(cur)
  g=Polygon()
  for c in cs:g=g.symmetric_difference(Polygon(c).buffer(0))
  return A.scale(g,1,-1).buffer(18)
def gear(n,r,d,h):
  p=[]
  for i in range(n):
    a=i*2*m.pi/n;k=m.pi/n
    for f,q in((-.62,r-d),(-.36,r),(.36,r),(.62,r-d)):p.append((50+q*m.cos(a+f*k),50+q*m.sin(a+f*k)))
  g=rnd(Polygon(p),1)-C(50,50,h)
  return g-U([C(50+(r-d)*.62*m.cos(i*m.pi/2.5),50+(r-d)*.62*m.sin(i*m.pi/2.5),r*.13) for i in range(5)]) if r>42 else g
ell=lambda rx,ry,rot,w=4:A.rotate(LineString(fn(lambda t:(50+rx*m.cos(t),50+ry*m.sin(t)),0,2*m.pi)).buffer(w/2),rot,origin=(50,50))
bulb=lambda:U([C(50,38,28),P((36,58),(64,58),(60,70),(40,70)),R(39,73,22,6),R(42,82,16,6)])-L([(42,62),(42,44),(50,50),(58,44),(58,62)],3)
fl=lambda:rnd(P((41,10),(59,10),(59,38),(86,84),(82,90),(18,90),(14,84),(41,38)),2)
T={
'mech':{'gear':gear(14,48,9,13),'nut':rnd(reg(6,50,50,48),3)-C(50,50,23),'spring':U([L(fn(lambda t:(50+30*m.cos(t),14+72*t/(10*m.pi)+5*m.sin(t)),0,10*m.pi,300),6.5),L([(20,10),(80,10)],7),L([(20,90),(80,90)],7)]),'beam':rnd(U([R(12,10,76,16,1),R(42,10,16,80,1),R(12,74,76,16,1)]),3),'bearing':U([ring(50,50,48,38),ring(50,50,22,13)]+[C(50+30*m.cos(i*m.pi/4),50+30*m.sin(i*m.pi/4),6.6) for i in range(8)]),'bolt':U([rnd(P((28,6),(72,6),(80,17),(72,28),(28,28),(20,17)),2),R(38,28,24,64,3)]+[L([(35,y),(65,y+4)],3.4) for y in range(48,88,7)])},
'math':{k:G(v) for k,v in dict(int='∫',pi='π',sum='Σ',root='√',inf='∞',theta='θ').items()},
'hist':{'olai':U([A.rotate(R(4,24+i*11,92,8.5,2),(-3,2,-1,3,-2)[i],origin=(50,50)) for i in range(5)])-C(26,50,2.6)-C(74,50,2.6),'fort':U([R(14,38,72,54,1),R(8,18,22,74,1),R(70,18,22,74,1)]+[R(x,10,6,12,.8) for x in(8,16,24,70,78,86)]+[R(x,30,7,12,.8) for x in(33,46.5,60)])-U([C(50,70,10),box(40,70,60,95)])-R(17,34,4,12,1.8)-R(79,34,4,12,1.8),'sword':A.rotate(U([P((45,4),(50,-4),(55,4),(55,66),(45,66)),R(28,64,44,7,3),R(46,70,8,20,2),C(50,94,6)]),38,origin=(50,48)),'gopuram':U([P((12,92),(88,92),(82,74),(18,74)),P((20,71),(80,71),(74,55),(26,55)),P((28,52),(72,52),(67,37),(33,37)),P((35,34),(65,34),(61,21),(39,21)),R(34,13,32,9,4)]+[L([(x,13),(x,6)],3) for x in(40,50,60)])-U([C(50,82,5.5),box(44.5,82,55.5,93)]),'pot':rnd(U([R(32,8,36,8,3),R(39,12,22,18,1),A.scale(C(50,58,32),1.05,1),R(36,86,28,7,2)]),2)-box(10,48,90,51)-box(10,63,90,66),'coin':U([ring(50,50,46,38),rnd(reg(8,50,50,26),1).symmetric_difference(C(50,50,12))])},
'phys':{'atom':U([C(50,50,8)]+[ell(46,17,r) for r in(0,60,120)]),'magnet':U([L(fn(lambda t:(50+30*m.cos(t),42-30*m.sin(t)),0,m.pi),20,2),box(10,42,30,72),box(70,42,90,72),box(10,76,30,90),box(70,76,90,90)]),'planet':U([C(50,50,26),ell(48,13,-20,5)-C(50,42,24)]),'wave':L(fn(lambda t:(6+88*t,50-30*m.sin(t*4*m.pi)),0,1),8),'pend':U([R(16,8,68,7),L([(50,12),(76,72)],3),C(78,77,14)]),'prism':rnd(P((50,8),(94,86),(6,86)),2)-rnd(P((50,30),(74,74),(26,74)),1)},
'code':{'brace':U([L([(38,10),(28,14),(27,40),(16,50),(27,60),(28,86),(38,90)],8),L([(62,10),(72,14),(73,40),(84,50),(73,60),(72,86),(62,90)],8)]),'tag':U([L([(30,26),(8,50),(30,74)],9),L([(70,26),(92,50),(70,74)],9),L([(58,16),(42,84)],9)]),'term':R(6,14,88,72,9)-U([L([(24,36),(38,50),(24,64)],6),L([(48,64),(70,64)],6)]),'hash':U([L([(38,10),(30,90)],8),L([(70,10),(62,90)],8),L([(14,34),(90,34)],8),L([(10,66),(86,66)],8)]),'tree':U([L([(50,20),(22,76)],5),L([(50,20),(78,76)],5),C(50,20,14),C(22,78,14),C(78,78,14)]),'cur':rnd(P((22,8),(80,56),(54,60),(68,88),(56,94),(42,66),(22,84)),1.5)},
'chem':{'flask':fl()-R(30,62,40,5,2)-C(44,76,4)-C(58,80,3),'benz':U([rnd(reg(6,50,50,48,m.pi/6),2)-reg(6,50,50,39,m.pi/6),ring(50,50,25,19)]),'dna':U([L(fn(lambda t:(50+26*m.sin(t*3.2*m.pi),6+88*t),0,1),6.5),L(fn(lambda t:(50-26*m.sin(t*3.2*m.pi),6+88*t),0,1),6.5)]+[L([(50+24*m.sin(t*3.2*m.pi),6+88*t),(50-24*m.sin(t*3.2*m.pi),6+88*t)],3) for t in(.08,.16,.24,.4,.48,.56,.7,.78,.86)]),'leaf':(C(14,64,58)&C(76,26,58)).difference(L([(18,86),(70,20)],2.6)),'tube':A.rotate(U([R(30,6,40,8,3),R(35,10,30,84,14)])-R(41,44,18,4,1.5),24,origin=(50,50)),'cell':(ring(50,50,46,38)|C(56,46,13)|C(34,62,5)|C(62,70,4)|C(34,38,4))},
'elec':{'bulb':bulb(),'zap':rnd(P((58,4),(18,56),(46,56),(38,96),(82,40),(53,40)),1.5),'chip':(U([R(22,22,56,56,6)]+[R(x,8,6,84,2) for x in(31,47,63)]+[R(8,y,84,6,2) for y in(31,47,63)])-R(37,37,26,26,3)),'res':L([(4,50),(20,50),(27,26),(39,74),(51,26),(63,74),(73,50),(96,50)],6.5),'batt':U([R(8,28,78,44,9)-R(15,35,64,30,4),R(20,40,14,20,2),R(39,40,14,20,2),R(88,42,8,16,3)]),'sine':L(fn(lambda t:(6+88*t,50-30*m.sin(t*4*m.pi)),0,1),8)},
'any':{'book':U([rnd(P((48,20),(30,12),(6,14),(6,80),(30,78),(48,86)),2),rnd(P((52,20),(70,12),(94,14),(94,80),(70,78),(52,86)),2)])-U([L([(16,y),(38,y+3)],3) for y in(30,42,54)])-U([L([(84,y),(62,y+3)],3) for y in(30,42,54)]),'pencil':A.rotate(U([R(40,2,20,12,3),box(40,17,60,72),P((40,75),(60,75),(50,97))]),35,origin=(50,50)),'bulb':bulb(),'cap':U([P((50,18),(98,40),(50,62),(2,40)),P((24,55),(50,67),(76,55),(76,72),(50,84),(24,72)),L([(90,44),(90,70)],3),C(90,73,4)]),'clock':U([ring(50,50,46,38),L([(50,50),(50,24)],6),L([(50,50),(68,60)],6)]),'puzzle':(U([R(14,26,58,58,4),C(43,24,11),C(74,55,11)])-C(43,84,10)-C(14,55,10))}}
def path(g):
  g=A.translate(g,-g.bounds[0],-g.bounds[1]);x0,y0,x1,y1=g.bounds;s=96/max(x1,y1);g=A.scale(g,s,s,origin=(0,0));x0,y0,x1,y1=g.bounds
  g=A.translate(g,50-x1/2,50-y1/2).simplify(.09);o=''
  for q in(g.geoms if hasattr(g,'geoms') else[g]):
    for r in[q.exterior,*q.interiors]:o+='M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in list(r.coords)[:-1])+'Z'
  return o
out={t:{k:path(g) for k,g in d.items()} for t,d in T.items()}
open('shapes.js','w').write('// Wallpaper objects, one outline each in a 100x100 box. Made by shapes.py.\nconst SHAPES = '+json.dumps(out,indent=1)+';\n')
