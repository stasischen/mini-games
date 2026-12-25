import bpy, bmesh, math
from mathutils import Vector, Matrix
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def act(ob):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
def sphere(loc, rad, seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg//2, radius=1, location=loc)
    o = bpy.context.object; r = rad if hasattr(rad,'__len__') else (rad,rad,rad); o.scale = r; return o
def cone(loc, r1, r2, depth, rot=(0,0,0), scale=(1,1,1)):
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot); o=bpy.context.object; o.scale=scale; return o
def capsule(a, b, r1, r2=None, n=10):
    """chain of spheres from a to b"""
    r2 = r1 if r2 is None else r2; a=Vector(a); b=Vector(b); out=[]
    for i in range(n+1):
        t=i/n; out.append(sphere(a.lerp(b,t), r1+(r2-r1)*t, 16))
    return out
def tube(points, radii):
    out=[]
    for i in range(len(points)-1):
        out += capsule(points[i], points[i+1], radii[i], radii[i+1], 6)
    return out
def join(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join(); return bpy.context.object
def mod(ob, typ, **kw):
    act(ob); m = ob.modifiers.new(typ, typ)
    for k,v in kw.items(): setattr(m,k,v)
    bpy.ops.object.modifier_apply(modifier=m.name)
def blob(obs, voxel=0.018, smooth=12, faces=9000):
    o = join(obs)
    mod(o,'REMESH', mode='VOXEL', voxel_size=voxel)
    mod(o,'SMOOTH', factor=0.6, iterations=smooth)
    n=len(o.data.polygons)
    if n>faces: mod(o,'DECIMATE', ratio=faces/ n / 2 if False else min(1.0, faces/(n*2)))  # quads->tris count ~2x
    mod(o,'SMOOTH', factor=0.4, iterations=3)
    act(o); bpy.ops.object.shade_smooth(); return o
def ss(a,b,x):
    t=max(0.0,min(1.0,(x-a)/(b-a))) if a!=b else float(x>=a); return t*t*(3-2*t)
def mix(c1,c2,t): return tuple(c1[i]+(c2[i]-c1[i])*t for i in range(3))
def paint(ob, fn):
    me=ob.data; ca=me.color_attributes.get('Color') or me.color_attributes.new('Color','FLOAT_COLOR','POINT')
    me.color_attributes.active_color = ca
    try: me.color_attributes.render_color_index = me.color_attributes.find('Color')
    except Exception: pass
    A={}
    for v in me.vertices:
        c=fn(v.co, v.normal); A[v.index]=c[3] if len(c)>3 else 1.0; ca.data[v.index].color=(c[0]**2.2,c[1]**2.2,c[2]**2.2,1.0)
    uv=me.uv_layers.get('fur') or me.uv_layers.new(name='fur')
    for l in me.loops: uv.data[l.index].uv=(A[l.vertex_index],0.5)
def solid(ob, col): paint(ob, lambda p,n: col)
def ell(p,c,r): return math.sqrt(sum(((p[i]-c[i])/r[i])**2 for i in range(3)))
def vmat(name, rough=0.7, metal=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes.get('Principled BSDF')
    a=nt.nodes.new('ShaderNodeVertexColor'); a.layer_name='Color'; nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; return m
def setmat(ob,m): ob.data.materials.clear(); ob.data.materials.append(m)
def armature(name, bones):
    """bones: list of (name, head, tail, parent)"""
    arm=bpy.data.armatures.new(name); ao=bpy.data.objects.new(name, arm); bpy.context.collection.objects.link(ao); act(ao)
    bpy.ops.object.mode_set(mode='EDIT')
    for n,h,t,p in bones:
        b=arm.edit_bones.new(n); b.head=h; b.tail=t
        if p: b.parent=arm.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT'); return ao
def skin_auto(mesh, arm):
    bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active=arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
def skin_rigid(mesh, arm, bone):
    mesh.parent=arm; m=mesh.modifiers.new('Armature','ARMATURE'); m.object=arm
    g=mesh.vertex_groups.new(name=bone); g.add([v.index for v in mesh.data.vertices],1.0,'REPLACE')
def export(path, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=False, export_yup=True, export_skins=True, export_animations=False, export_vertex_color='MATERIAL', export_all_vertex_colors=False, export_normals=True, export_texcoords=True)
