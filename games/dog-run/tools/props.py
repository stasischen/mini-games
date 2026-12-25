import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from common import *
reset()
matte=vmat('matte',0.55); gl=vmat('glaze',0.2); out=[]
def mk(parts,c,m,name,voxel=0.012,faces=900,smooth=5):
    o=blob(parts,voxel=voxel,smooth=smooth,faces=faces); paint(o,c if callable(c) else (lambda p,n:c)); setmat(o,m); o.name=name; return o
def fin(objs,name):
    o=join(objs) if len(objs)>1 else objs[0]; o.name=name; out.append(o); return o
# 雞腿
def c_drum(p,n):
    if p[2]<-0.12: return (0.98,0.95,0.88)
    return mix((0.78,0.42,0.12),(0.95,0.68,0.25), ss(-0.2,0.8,n[2])*0.8)
fin([mk([sphere((0,0,0.1),(0.2,0.18,0.22)),sphere((0,0,-0.06),(0.13,0.12,0.14))]+capsule((0,0,-0.1),(0,0,-0.3),0.05,0.04,4)+[sphere((0.035,0,-0.32),0.05),sphere((-0.035,0,-0.32),0.05)],c_drum,gl,'drum')],'f_drum')
# 烤香腸
st=mk(capsule((0,0,-0.42),(0,0,0.1),0.018,0.018,10),(0.85,0.7,0.45),matte,'st',voxel=0.008,faces=200)
def c_saus(p,n):
    c=mix((0.75,0.2,0.12),(0.95,0.45,0.25), ss(-0.3,0.9,n[1])*0.7)
    if abs(((p[2]+p[0]*0.6)*9)%1-0.5)<0.07 and n[1]<0: c=(0.4,0.1,0.05)
    return c
fin([st,mk(capsule((-0.02,0,-0.12),(0.02,0,0.3),0.1,0.1,8),c_saus,gl,'s')],'f_sausage')
# 珍奶
def c_boba(p,n):
    z=p[2]
    if z>0.25: return (0.95,0.95,1.0) if z<0.3 else (0.95,0.3,0.4)
    c=mix((0.8,0.6,0.42),(0.93,0.8,0.65), ss(-0.25,0.25,z))
    if z<-0.12:
        a=math.atan2(p[1],p[0]);
        if (math.sin(a*7+z*40)>0.55): c=(0.12,0.07,0.05)
    return c
cup=cone((0,0,0),0.15,0.2,0.56); mod(cup,'BEVEL',width=0.02,segments=3); act(cup); bpy.ops.object.shade_smooth(); paint(cup,c_boba); setmat(cup,gl)
straw=cone((0.04,0,0.42),0.028,0.028,0.4,rot=(0,math.radians(8),0)); act(straw); bpy.ops.object.shade_smooth(); solid(straw,(0.95,0.3,0.4)); setmat(straw,gl)
fin([cup,straw],'f_boba')
# 小籠包
def c_bun(p,n):
    c=mix((0.9,0.85,0.75),(1,0.98,0.93), ss(-0.2,0.8,n[2]))
    a=math.atan2(p[1],p[0]); r=math.hypot(p[0],p[1])
    if p[2]>0.02 and math.sin(a*14+r*20)>0.7 and r<0.17: c=mix(c,(0.8,0.72,0.6),0.6)
    return c
fin([mk([sphere((0,0,-0.02),(0.24,0.24,0.16)),sphere((0,0,0.1),(0.1,0.1,0.09)),sphere((0,0,0.18),(0.04,0.04,0.04))],c_bun,matte,'bun')],'f_bun')
# 甜甜圈
bpy.ops.mesh.primitive_torus_add(major_radius=0.17,minor_radius=0.095,major_segments=32,minor_segments=16,rotation=(math.radians(90),0,0)); d=bpy.context.object
act(d); bpy.ops.object.transform_apply(rotation=True); bpy.ops.object.shade_smooth()
import random; random.seed(3); spr=[(random.uniform(-0.25,0.25),random.uniform(-0.25,0.25),random.choice([(1,1,1),(1,0.9,0.2),(0.3,0.8,1),(0.5,1,0.5)])) for i in range(40)]
def c_donut(p,n):
    if n[1]<-0.15+0.12*math.sin(math.atan2(p[2],p[0])*5):
        for sx,sz,cc in spr:
            if abs(p[0]-sx)<0.022 and abs(p[2]-sz)<0.01: return cc
        return (1.0,0.5,0.7)
    return (0.85,0.6,0.3)
paint(d,c_donut); setmat(d,gl); fin([d],'f_donut')
# 飯糰
def c_oni(p,n):
    if p[2]<-0.02 and abs(p[0])<0.11: return (0.06,0.1,0.07)
    return (1,1,0.98)
fin([mk([sphere((0,0,0.14),(0.1,0.1,0.1)),sphere((-0.14,0,-0.1),(0.11,0.1,0.11)),sphere((0.14,0,-0.1),(0.11,0.1,0.11)),sphere((0,0,-0.02),(0.14,0.105,0.14))],c_oni,matte,'oni',smooth=8)],'f_onigiri')
# 糖葫蘆
st=mk(capsule((0,0,-0.45),(0,0,0.36),0.016,0.016,12),(0.85,0.7,0.45),matte,'st',voxel=0.008,faces=200)
bs=[mk([sphere((0,0,-0.14+i*0.2),0.11)],lambda p,n: mix((0.75,0.05,0.08),(1.0,0.25,0.2), ss(0.2,0.9,n[2])),gl,'b',faces=300) for i in range(3)]
fin([st]+bs,'f_tanghulu')
# 便當（大）
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,0)); b=bpy.context.object; b.scale=(0.6,0.42,0.16); mod(b,'BEVEL',width=0.04,segments=3); act(b); bpy.ops.object.shade_smooth()
paint(b,lambda p,n: (0.55,0.12,0.1) if n[2]<0.8 else ((1,1,0.97) if p[0]<0 else (0.35,0.6,0.25))); setmat(b,gl)
egg=mk([sphere((-0.14,0.0,0.085),(0.06,0.06,0.04))],(0.85,0.1,0.1),gl,'ume',faces=200)
kat=mk([sphere((0.14,-0.02,0.09),(0.13,0.1,0.045))],(0.82,0.55,0.2),matte,'katsu',faces=300)
fin([b,egg,kat],'f_bento')
# 馬桶
def porcelain(parts,name,faces=2500,voxel=0.02,smooth=6):
    return mk(parts,(0.97,0.97,0.98),gl,name,voxel=voxel,faces=faces,smooth=smooth)
base=porcelain([sphere((0,0.05,0.2),(0.26,0.3,0.24)),sphere((0,0.0,0.06),(0.3,0.36,0.08)),sphere((0,-0.05,0.42),(0.34,0.42,0.14))],'t_base')
# 挖碗
bpy.ops.mesh.primitive_uv_sphere_add(radius=1,location=(0,-0.06,0.5)); cut=bpy.context.object; cut.scale=(0.25,0.32,0.2)
act(base); m=base.modifiers.new('b','BOOLEAN'); m.operation='DIFFERENCE'; m.object=cut; bpy.ops.object.modifier_apply(modifier=m.name); bpy.data.objects.remove(cut)
act(base); bpy.ops.object.shade_smooth(); paint(base,lambda p,n: (0.55,0.8,0.95) if (p[2]>0.3 and math.hypot(p[0]/0.24,(p[1]+0.06)/0.31)<0.95 and p[2]<0.44) else (0.97,0.97,0.98))
bpy.ops.mesh.primitive_torus_add(major_radius=0.3,minor_radius=0.05,major_segments=40,minor_segments=12,location=(0,-0.06,0.56)); seat=bpy.context.object; seat.scale=(1,1.28,0.7); act(seat); bpy.ops.object.transform_apply(scale=True); bpy.ops.object.shade_smooth(); solid(seat,(0.93,0.94,0.97)); setmat(seat,gl)
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0.47,0.82)); tank=bpy.context.object; tank.scale=(0.72,0.26,0.6); mod(tank,'BEVEL',width=0.06,segments=4); act(tank); bpy.ops.object.shade_smooth(); solid(tank,(0.97,0.97,0.98)); setmat(tank,gl)
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0.47,1.14)); lidt=bpy.context.object; lidt.scale=(0.78,0.32,0.07); mod(lidt,'BEVEL',width=0.03,segments=3); act(lidt); bpy.ops.object.shade_smooth(); solid(lidt,(0.9,0.92,0.96)); setmat(lidt,gl)
bpy.ops.mesh.primitive_cylinder_add(radius=0.36,depth=0.05,location=(0,0.32,0.93),rotation=(math.radians(78),0,0)); lid=bpy.context.object; lid.scale=(1,1.25,1); mod(lid,'BEVEL',width=0.02,segments=3); act(lid); bpy.ops.object.shade_smooth(); solid(lid,(0.93,0.94,0.97)); setmat(lid,gl)
gold=vmat('gold',0.25,1.0)
h=sphere((-0.3,0.33,0.98),(0.07,0.03,0.03)); act(h); bpy.ops.object.shade_smooth(); solid(h,(1.0,0.78,0.3)); setmat(h,gold)
fin([base,seat,tank,lidt,lid,h],'toilet')
bpy.ops.object.select_all(action='DESELECT')
for o in out: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, '..', 'models', 'props.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_vertex_color='MATERIAL', export_texcoords=False)
print('OK',[ (o.name,len(o.data.polygons)) for o in out])
