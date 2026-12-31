"""Original shell layout; world coordinates in Three (x,y,z)."""
import json,math
from pathlib import Path
panels=[]
def wall(name,a,b,h,side=False,kind='wall'):
    panels.append(dict(name=name,a=list(a),b=list(b),height=h,side=side,kind=kind))
def W(x,z,cx,cz,yaw):
    dx=x-cx; dz=z-cz
    return (cx+math.cos(yaw)*dx+math.sin(yaw)*dz,cz-math.sin(yaw)*dx+math.cos(yaw)*dz)
wall('GLOBAL INTELLIGENCE',(-4.38,-6.02),(4.38,-6.02),4.38)
wall('',(-6.8,-4.85),(-4.38,-6.02),2.95,True);wall('',(4.38,-6.02),(6.8,-4.85),2.95,True)
for s in (-1,1):wall('',(s*7,-4.85),(s*7.5,-2.3),1.77,True)
for name,c,z,yaw,h in [('STOCKS / EQUITIES',-4.75,-2.67,.22,2.25),('OPTIONS',0,-2.82,0,2.79),('CRYPTO',4.75,-2.67,-.22,2.25)]:
    l,r=c-1.85,c+1.85;p=lambda x,d:W(x,d,c,z,yaw)
    bl=l-1.20 if name=="STOCKS / EQUITIES" else l;br=r+.28 if name=="CRYPTO" else r
    wall(name,p(bl,z-1.07),p(br,z-1.07),h)
    wall('',p(l-.70 if bl!=l else l-.50,z-.04),p(bl,z-1.07),1.95,True,'pier');wall('',p(br,z-1.07),p(r+.50,z-.04),1.95,True,'pier')
for i in range(12):
    a=math.pi+i*math.pi/12;b=math.pi+(i+1)*math.pi/12
    wall('',(math.cos(a)*2.55,1.55+math.sin(a)*2.55),(math.cos(b)*2.55,1.55+math.sin(b)*2.55),1.83 if i in (5,6) else 1.42,True,'council')
wall('SWARM',(-1.45,-.49),(1.45,-.49),1.65,False,'council_sign')
wall('RISK REVIEW GATE',(6.30,-2.18),(9.18,-1.35),3.36)
wall('PAPER ORDERS',(6.00,1.02),(8.66,1.80),2.22)
for name,left,right,z,yaw in [('STRATEGY TESTING',-7.28,-1.35,4.35,.12),('RECONCILIATION',1.35,6.80,4.40,-.12)]:
    c=(left+right)/2;p=lambda x,d:W(x,d,c,z,yaw)
    wall(name,p(left+.47,z),p(right-.47,z),2.06 if yaw>0 else 2.13)
    wall('',p(left-.18,z+.77),p(left+.47,z),2.04,True,'pier');wall('',p(right-.47,z),p(right+.18,z+.77),2.04,True,'pier')
    wall('',p(left-.18,z+.77),p(left-.42,z+2.25),1.22,True,'cutaway');wall('',p(right+.42,z+2.25),p(right+.18,z+.77),1.22,True,'cutaway')
for x in (-7,7):wall('',(x,-5.15),(x,1.8),.72,True,'cutaway')
paths=[
[[-1.10,7.23],[-1.10,4.17],[-.82,3.92],[.82,3.92],[1.10,4.17],[1.10,7.23]],
[[-6.72,-.77],[-4.23,-.77],[-3.16,-.32],[-2.70,.43],[-3.08,1.53],[-4.04,2.47],[-6.72,2.47],[-6.72,1.86],[-4.28,1.75],[-3.66,1.12],[-3.39,.40],[-4.37,-.12],[-6.72,-.12]],
[[6.69,-.77],[4.23,-.77],[3.16,-.32],[2.70,.43],[3.08,1.53],[4.04,2.47],[5.18,2.47],[5.18,1.86],[4.28,1.75],[3.66,1.12],[3.39,.40],[4.37,-.12],[6.69,-.12]]
]
# Exact ref frame 1204×759 (x136,y88 to x1340,y847), measured sign centroids.
plate={'GLOBAL INTELLIGENCE':[49.67,4.74],'STOCKS / EQUITIES':[22.76,27.93],'OPTIONS':[50,23.58],'CRYPTO':[74.83,27.93],'SWARM':[49.92,46.9],'RISK REVIEW GATE':[92.52,28.2],'PAPER ORDERS':[92.52,53.36],'STRATEGY TESTING':[22.34,74.18],'RECONCILIATION':[75.75,74.05]}
layout={'version':1,'source':'Plate01 measured geometry, not copied image','panels':panels,'paths':paths,'plateAnchorsPercent':plate,'camera':{'target':[0,1.08,.2],'distance':17.15,'elevation':13.55,'desktopFov':29.7,'mobileFov':37,'stage':[1204,759]}}
if __name__=='__main__':Path(__file__).with_name('architecture-layout.json').write_text(json.dumps(layout,indent=2)+'\n')
