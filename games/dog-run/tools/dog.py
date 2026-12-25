import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from common import *
reset()
P=[]
# body
P.append(sphere((0,0.02,0.44),(0.25,0.36,0.235)))
P.append(sphere((0,-0.2,0.47),(0.245,0.24,0.245)))
P.append(sphere((0,0.24,0.45),(0.24,0.22,0.23)))
# neck + head
P+=capsule((0,-0.3,0.56),(0,-0.44,0.72),0.19,0.2,5)
P.append(sphere((0,-0.5,0.8),(0.27,0.25,0.245)))
for s in (-1,1): P.append(sphere((s*0.16,-0.56,0.72),(0.15,0.14,0.13)))      # 臉頰毛
P.append(sphere((0,-0.73,0.725),(0.105,0.12,0.085)))                         # 口鼻
P.append(sphere((0,-0.7,0.685),(0.085,0.1,0.06)))
# ears
for s in (-1,1):
    e=cone((s*0.17,-0.47,1.07),0.105,0.012,0.26,rot=(math.radians(-8),math.radians(s*14),0),scale=(1,0.55,1)); P.append(e)
# legs + paws
for s in (-1,1):
    for y in (-0.25,0.27):
        P+=capsule((s*0.135,y,0.38),(s*0.135,y-0.01,0.09),0.09,0.07,6)
        P.append(sphere((s*0.135,y-0.045,0.055),(0.082,0.105,0.055)))
# hind thigh bulge
for s in (-1,1): P.append(sphere((s*0.16,0.25,0.38),(0.12,0.16,0.16)))
# curled tail
pts=[];rad=[]
for i in range(13):
    a=math.radians(-40+i*22); r=0.13
    pts.append((0,0.44-math.cos(a)*r*0.9+0.02,0.72+math.sin(a)*r)); rad.append(0.085-0.004*i)
P+=tube(pts,rad)
body=blob(P, voxel=0.016, smooth=10, faces=11000)
ORANGE=(0.93,0.58,0.24); DARK=(0.80,0.42,0.13); CREAM=(1.0,0.93,0.80); PINK=(0.95,0.55,0.55)
def col(p,n):
    x,y,z=p; ax=abs(x)
    c=mix(ORANGE,DARK, ss(0.08,0.0,ax)*ss(0.55,0.68,z)*ss(-0.35,0.0,y)*0.55)
    w=0.0
    w=max(w, ss(0.36,0.26,z)*ss(-0.5,0.5,y+1)*ss(0.2,-0.35,n.z))            # 肚子
    w=max(w, ss(0.34,0.24,z)*ss(0.25,0.05,ax))                              # 肚子正下
    w=max(w, ss(0.6,0.45,z)*ss(-0.3,-0.42,y)*ss(0.2,0.08,ax))               # 胸口
    w=max(w, ss(0.16,0.07,z))                                               # 襪子
    # 臉：口鼻、臉頰
    w=max(w, ss(-0.58,-0.66,y)*ss(0.84,0.74,z))
    w=max(w, ss(-0.5,-0.6,y)*ss(0.8,0.7,z)*ss(0.05,0.12,ax))
    w=max(w, ss(0.76,0.68,z)*ss(-0.42,-0.5,y)*ss(0.3,0.1,ax))
    # 眉點
    for s in (-1,1):
        d=math.dist((x,z),(s*0.085,0.935));
        if y<-0.6: w=max(w, ss(0.04,0.022,d))
    w=max(w, ss(0.5,0.38,z)*ss(0.3,0.42,y)*ss(0.24,0.1,ax))                 # 屁股褲子
    # 尾巴內側、尾尖
    if y>0.3 and z>0.6: w=max(w, ss(0.3,-0.3,n.y)*0.95, ss(0.36,0.3,y)*ss(0.78,0.84,z), ss(0.1,0.6,n.z)*0.6)
    c=mix(c,CREAM,w)
    # 耳朵內側
    if z>0.99 and n.y<-0.3: c=mix(c,PINK, ss(0.99,1.03,z)*ss(-0.3,-0.7,n.y)*0.85)
    # 毛長：臉短、眼睛周圍最短、腳短、臉頰胸口尾巴長
    f=1.0
    f=min(f, 0.35+0.65*ss(-0.6,-0.45,y)) if z>0.6 else f
    for s in (-1,1): f=min(f, 0.05+0.95*ss(0.06,0.13,math.dist((x,y,z),(s*0.105,-0.715,0.845))))
    f=min(f, 0.1+0.9*ss(0.05,0.12,math.dist((x,y,z),(0,-0.82,0.73))))
    f=min(f, 0.35+0.65*ss(0.08,0.3,z))
    if z>0.95: f=min(f,0.5)
    if y>0.3 and z>0.6: f=1.35
    f*=1+0.3*ss(0.6,0.45,z)*ss(-0.25,-0.4,y)
    return (c[0],c[1],c[2],min(1.0,f/1.4))
paint(body,col)
fur=vmat('fur',0.85); setmat(body,fur); body.name='dog_body'
gloss=vmat('gloss',0.12); mat2=vmat('matte',0.6)
parts=[]
def part(o,c,m,name):
    act(o); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bpy.ops.object.shade_smooth(); solid(o,c); setmat(o,m); o.name=name; parts.append(o); return o
BLACK=(0.03,0.02,0.02)
for s in (-1,1):
    part(sphere((s*0.105,-0.722,0.845),(0.05,0.035,0.058),20),BLACK,gloss,'eye')
    part(sphere((s*0.12,-0.748,0.868),(0.015,0.008,0.016),10),(1,1,1),gloss,'eyehi')
part(sphere((0,-0.845,0.755),(0.042,0.03,0.03),20),BLACK,gloss,'nose')
part(sphere((0,-0.77,0.655),(0.05,0.07,0.022),16),(0.35,0.08,0.1),mat2,'mouth')
tongue=part(sphere((0,-0.8,0.64),(0.036,0.07,0.012),16),(1.0,0.5,0.6),mat2,'tongue')
head_parts=join(parts); head_parts.name='dog_face'
bones=[('root',(0,0,0),(0,0,0.12),None),
 ('hips',(0,0.3,0.46),(0,0.03,0.47),'root'),('chest',(0,0.03,0.47),(0,-0.27,0.5),'hips'),
 ('belly',(0,0.02,0.42),(0,0.02,0.22),'hips'),
 ('neck',(0,-0.27,0.55),(0,-0.42,0.68),'chest'),('head',(0,-0.42,0.68),(0,-0.62,0.88),'neck'),
 ('earL',(0.15,-0.46,0.98),(0.2,-0.46,1.16),'head'),('earR',(-0.15,-0.46,0.98),(-0.2,-0.46,1.16),'head'),
 ('tail1',(0,0.36,0.58),(0,0.5,0.74),'hips'),('tail2',(0,0.5,0.74),(0,0.36,0.86),'tail1')]
for n,s,y,p in (('FL',1,-0.25,'chest'),('FR',-1,-0.25,'chest'),('HL',1,0.27,'hips'),('HR',-1,0.27,'hips')):
    bones.append(('leg'+n,(s*0.135,y,0.4),(s*0.135,y,0.2),p)); bones.append(('paw'+n,(s*0.135,y,0.2),(s*0.135,y-0.03,0.03),'leg'+n))
arm=armature('dogrig',bones)
skin_auto(body,arm)
print('groups',[g.name for g in body.vertex_groups], len(body.data.vertices), len(body.data.polygons))
skin_rigid(head_parts,arm,'head')
export(os.path.join(HERE, '..', 'models', 'dog.glb'),[arm,body,head_parts])
