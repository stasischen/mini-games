import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from common import *
reset()
SKIN=(1.0,0.80,0.66); HAIR=(0.22,0.12,0.08); HOOD=(1.0,0.78,0.16); SHORT=(0.16,0.25,0.5); SHOE=(0.98,0.98,0.98); PINK=(1.0,0.45,0.6)
cloth=vmat('cloth',0.8); skinm=vmat('skin',0.55); hairm=vmat('hair',0.45); gloss=vmat('gloss',0.12)
meshes=[]
def mk(parts,c,m,name,voxel=0.012,faces=3500,smooth=6):
    o=blob(parts,voxel=voxel,smooth=smooth,faces=faces); paint(o,c if callable(c) else (lambda p,n:c)); setmat(o,m); o.name=name; meshes.append(o); return o
# 皮膚：頭、脖子、手、腿
P=[sphere((0,-0.01,0.99),(0.215,0.2,0.2))]
P+=capsule((0,0,0.74),(0,0,0.82),0.06,0.06,3)
for s in (-1,1):
    P.append(sphere((s*0.21,0.0,0.97),(0.035,0.03,0.045)))
    P.append(sphere((s*0.455,0,0.405),(0.055,0.05,0.06)))
    P+=capsule((s*0.09,0,0.1),(s*0.095,0,0.4),0.052,0.068,6)
mk(P,lambda p,n: mix(SKIN,(1.0,0.6,0.6), 0.55*max(0,1-ell(p,(0.12*(1 if p[0]>0 else -1),-0.17,0.93),(0.06,0.08,0.04)))) ,skinm,'skin',faces=4500)
# 帽T＋短褲
P=capsule((0,0,0.5),(0,0,0.72),0.155,0.145,5)
P.append(sphere((0,0.09,0.77),(0.13,0.1,0.09)))
for s in (-1,1):
    P+=capsule((s*0.15,0,0.72),(s*0.3,0,0.58),0.068,0.062,5); P+=capsule((s*0.3,0,0.58),(s*0.42,0,0.44),0.062,0.066,5)
def hood(p,n):
    c=HOOD
    if p[2]<0.52: c=mix(HOOD,(0.9,0.62,0.1), ss(0.52,0.5,p[2]))
    if ell(p,(0,-0.15,0.6),(0.07,0.05,0.045))<1: c=(0.95,0.6,0.1)
    return c
mk(P,hood,cloth,'hoodie',faces=4500)
P=[sphere((0,0,0.46),(0.165,0.135,0.1))]
for s in (-1,1): P+=capsule((s*0.092,0,0.45),(s*0.095,0,0.36),0.088,0.086,3)
mk(P,SHORT,cloth,'shorts',faces=1800)
for s in (-1,1):
    mk([sphere((s*0.09,-0.035,0.05),(0.07,0.12,0.052)),sphere((s*0.09,0.0,0.085),(0.062,0.07,0.05))],lambda p,n: mix(SHOE,PINK, ss(0.035,0.02,p[2])+ (0.9 if (p[2]>0.07 and abs(p[1]+0.06)<0.02) else 0)),cloth,'shoe',faces=700)
# 頭髮
P=[sphere((0,0.045,1.03),(0.232,0.215,0.205))]
P.append(sphere((0,-0.13,1.125),(0.2,0.1,0.075)))
P.append(sphere((0.1,-0.17,1.07),(0.11,0.06,0.07))); P.append(sphere((-0.09,-0.175,1.08),(0.12,0.055,0.06)))
for s in (-1,1): P.append(sphere((s*0.2,-0.07,0.96),(0.045,0.07,0.13)))
pts=[(0,0.2,1.12),(0,0.3,1.14),(0,0.4,1.08),(0,0.46,0.96),(0,0.47,0.84),(0,0.44,0.74)]; P+=tube(pts,[0.06,0.075,0.085,0.08,0.06,0.03])
mk(P,lambda p,n: mix(HAIR,(0.4,0.24,0.14), ss(0.3,0.9,n[2])*0.6),hairm,'hair',faces=4000)
mk([sphere((0,0.22,1.125),(0.07,0.035,0.07))],PINK,cloth,'tie',faces=300)
# 臉
parts=[]
def part(o,c,m):
    act(o); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bpy.ops.object.shade_smooth(); solid(o,c); setmat(o,m); parts.append(o)
for s in (-1,1):
    part(sphere((s*0.085,-0.198,0.985),(0.036,0.016,0.05),20),(0.12,0.06,0.04),gloss)
    part(sphere((s*0.097,-0.212,1.003),(0.012,0.006,0.014),10),(1,1,1),gloss)
    part(sphere((s*0.09,-0.19,1.06),(0.04,0.01,0.009),10),HAIR,hairm)
part(sphere((0,-0.2,0.895),(0.04,0.015,0.035),16),(0.55,0.1,0.12),hairm)
part(sphere((0,-0.206,0.88),(0.025,0.01,0.014),12),(1.0,0.5,0.55),hairm)
face=join(parts); face.name='girl_face'
body=join(meshes); body.name='girl_body'
bones=[('root',(0,0,0),(0,0,0.1),None),('hips',(0,0,0.42),(0,0,0.52),'root'),('spine',(0,0,0.52),(0,0,0.64),'hips'),('chest',(0,0,0.64),(0,0,0.76),'spine'),
 ('neck',(0,0,0.76),(0,0,0.83),'chest'),('head',(0,0,0.83),(0,0,1.1),'neck'),('pony1',(0,0.22,1.12),(0,0.42,1.05),'head'),('pony2',(0,0.42,1.05),(0,0.46,0.8),'pony1')]
for n,s in (('L',1),('R',-1)):
    bones+=[('arm'+n,(s*0.15,0,0.72),(s*0.3,0,0.58),'chest'),('fore'+n,(s*0.3,0,0.58),(s*0.42,0,0.44),'arm'+n),('hand'+n,(s*0.42,0,0.44),(s*0.48,0,0.37),'fore'+n),
            ('thigh'+n,(s*0.09,0,0.44),(s*0.093,0,0.26),'hips'),('shin'+n,(s*0.093,0,0.26),(s*0.09,0,0.08),'thigh'+n),('foot'+n,(s*0.09,0,0.08),(s*0.09,-0.12,0.03),'shin'+n)]
arm=armature('girlrig',bones)
skin_auto(body,arm)
print('groups',len(body.vertex_groups), len(body.data.vertices), len(body.data.polygons))
skin_rigid(face,arm,'head')
export(os.path.join(HERE, '..', 'models', 'girl.glb'),[arm,body,face])
