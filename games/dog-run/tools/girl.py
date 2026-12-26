"""blender -b -P games/dog-run/tools/girl.py"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import *

reset()
SKIN = (1, .765, .61)
INK = (.115, .124, .205)
DENIM = (.18, .245, .37)
GOLD = (1, .69, .105)
RIB = (.86, .395, .065)
WHITE = (1, .965, .865)
HAIR = (.18, .085, .075)
CHESTNUT = (.32, .155, .102)
RED = (.86, .205, .16)
cloth = vmat('cloth', .74)
skin = vmat('skin', .58)
hair = vmat('hair', .42)
gloss = vmat('gloss', .22)
body, face = [], []

# Z is height, -Y is forward. Each ring gives height, width and depth radii,
# then optional offsets. Rounded profiles keep the elbows and knees flexible.
def profile(rows, count=24):
    verts, polys = [], []
    for z, w, d, *offset in rows:
        x, y = (offset + [0, 0])[:2]
        for j in range(count):
            a = math.tau*j/count
            verts.append((x+w*math.cos(a), y+d*math.sin(a), z))
    for i in range(len(rows)-1):
        for j in range(count):
            a, b = i*count+j, i*count+(j+1)%count
            polys.append((a,b,b+count,a+count))
    polys.extend([tuple(reversed(range(count))), tuple(range(len(verts)-count,len(verts)))])
    me = bpy.data.meshes.new('profile')
    me.from_pydata(verts, [], polys)
    me.update()
    obj = bpy.data.objects.new('profile', me)
    bpy.context.collection.objects.link(obj)
    return obj

# One skinned primitive for girl_body. The game's legacy bindRunner only
# rebuilds child primitives on the old multi-material body.
def piece(o, color, joint='head', material=cloth):
    act(o)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.shade_smooth()
    paint(o, color if callable(color) else lambda p,n: color)
    setmat(o, material)
    if joint == 'head':
        face.append(o)
        return
    groups = {}
    for v in o.data.vertices:
        weights = joint(v.co) if callable(joint) else [(joint,1)]
        for name, weight in weights:
            if weight <= 0:
                continue
            if name not in groups:
                groups[name] = o.vertex_groups.new(name=name)
            groups[name].add([v.index], weight, 'REPLACE')
    body.append(o)

def blend(a,b,t):
    return [(a,1-t),(b,t)]

def oval(p,r,c,rotation=0,material=skin,joint='head',seg=16):
    o = sphere(p,r,seg)
    o.rotation_euler.y = rotation
    piece(o,c,joint,material)

def torso(p):
    return blend('hips','chest',ss(.755,.98,p.z))

bones = [
    ('root',(0,0,0),(0,0,.1),None),
    ('hips',(0,0,.72),(0,0,.83),'root'),
    ('spine',(0,0,.83),(0,0,.97),'hips'),
    ('chest',(0,0,.97),(0,0,1.15),'spine'),
    ('neck',(0,0,1.15),(0,0,1.255),'chest'),
    ('head',(0,0,1.255),(0,0,1.42),'neck'),
    ('pony1',(0,.09,1.37),(0,.19,1.32),'head'),
    ('pony2',(0,.19,1.32),(0,.25,1.175),'pony1')]

# Cropped saffron track jacket, ribbing, contrast piping and metal pull.
pants = [profile([(.684,.116,.084),(.715,.138,.102),(.76,.132,.096),
               (.792,.118,.086),(.82,.113,.084),(.85,.111,.083)])]
piece(profile([(.837,.114,.087),(.853,.123,.097),(.885,.126,.098),
               (.925,.121,.093),(.935,.123,.094,0,-.002),(.938,.124,.095,0,-.002),
               (.958,.127,.098,0,-.005),(.963,.128,.099,0,-.006),
               (1.017,.146,.115,0,-.014),(1.052,.152,.117,0,-.014),
               (1.098,.158,.099),(1.129,.164,.086),(1.15,.139,.073),
               (1.17,.072,.061)]),
      lambda p,n: WHITE if .937 < p.z < .96 else GOLD, torso)
piece(profile([(1.145,.081,.073),(1.187,.078,.071),(1.198,.07,.064)]), GOLD,'chest')
piece(profile([(1.192,.073,.067),(1.201,.072,.066)]), WHITE,'chest')
piece(profile([(1.17,.052,.05),(1.21,.041,.042),(1.26,.043,.046),(1.3,.054,.05)]),
      SKIN, lambda p: blend('neck','head',ss(1.21,1.275,p.z)))
zipper = [(.837,-.087),(.853,-.098),(.87,-.099),(.925,-.095),(.963,-.107),
          (1.017,-.131),(1.052,-.133),(1.098,-.101),(1.14,-.083),(1.16,-.073),(1.2,-.068)]
piece(profile([(z,.005,.004,0,y) for z,y in zipper],8), WHITE,torso)
oval((0,-.081,1.162),(.009,.006,.02),INK,material=cloth,joint='chest')
oval((.084,-.105,1.05),(.023,.008,.015),WHITE,-.3,cloth,'chest')

for suffix,s in [('L',1),('R',-1)]:
    arm, fore, hand, thigh, shin, foot = [k+suffix for k in ('arm','fore','hand','thigh','shin','foot')]
    shoulder, elbow, wrist = (s*.155,0,1.103),(s*.341,0,.912),(s*.495,0,.749)
    hip, knee, ankle = (s*.076,0,.72),(s*.081,0,.395),(s*.084,0,.079)
    bones.extend([(arm,shoulder,elbow,'chest'),(fore,elbow,wrist,arm),
                  (hand,wrist,(s*.565,0,.668),fore),(thigh,hip,knee,'hips'),
                  (shin,knee,ankle,thigh),(foot,ankle,(s*.084,-.13,.032),shin)])

    def sleeve(p):
        if abs(p.x)<.24:
            return blend('chest',arm,ss(.102,.195,abs(p.x)))
        return blend(arm,fore,ss(.265,.395,abs(p.x)))
    # Rings along the arm, with two narrow stripes at the biceps.
    sleeve_rows = [(-.47,.039),(-.43,.047),(-.39,.05),(-.32,.051),(-.27,.054),
                   (-.23,.056),(-.18,.059),(-.16,.06),(-.157,.06),(-.145,.06),
                   (-.142,.06),(-.13,.061),(-.127,.061),(-.102,.062),(-.099,.062),
                   (-.045,.065),(0,.065),(.03,.058),(.05,.042),(.062,.024),(.065,.012)]
    jacket = profile([(z,r,r) for z,r in sleeve_rows])
    jacket.rotation_euler.y = -s*.765
    jacket.location = shoulder
    def stripe(p,n):
        t = (abs(p.x)-.155)*.693 + (1.103-p.z)*.721
        return WHITE if .1<t<.129 or .144<t<.159 else GOLD
    piece(jacket,stripe,sleeve)
    oval((s*.473,0,.772),(.04,.042,.035),RIB,-s*.78,cloth,fore)
    oval((s*.516,0,.722),(.029,.034,.067),SKIN,-s*.716,cloth,hand)
    oval((s*.493,-.025,.718),(.014,.016,.032),SKIN,-s*.48,cloth,hand)
    rows = [(.127,.035,.038),(.155,.041,.043),(.18,.046,.046),
            (.27,.054,.061),(.33,.051,.052),(.375,.048,.05),(.396,.051,.054),
            (.42,.053,.056),(.47,.058,.063),(.56,.067,.077),(.635,.073,.088),
            (.688,.077,.094),(.725,.074,.091),(.755,.061,.073)]
    pants.append(profile([(z,w,d,s*(.084-.012*z),.009 if z<.34 else 0) for z,w,d in rows]))
    piece(profile([(.12,.039,.041,s*.084),(.149,.042,.045,s*.084)]),INK,shin)
    piece(profile([(.065,.032,.034,s*.084),(.127,.035,.037,s*.084)]),WHITE,shin)
    shoe = [(.0,.043,.072,-.044),(.009,.053,.107,-.048),(.027,.054,.112,-.048),
            (.035,.053,.111,-.048),(.052,.052,.103,-.044),(.066,.046,.079,-.023),
            (.09,.041,.05,.001),(.104,.038,.044,.001)]
    piece(profile([(z,w,d,s*.084,y) for z,w,d,y in shoe]),
          lambda p,n: INK if p.z<.004 else GOLD if p.z>.085 else WHITE,foot)
    oval((s*.129,-.042,.05),(.009,.046,.011),RED,material=cloth,joint=foot)

def leg(p):
    side = 'L' if p.x>0 else 'R'
    if p.z>.6:
        return blend('thigh'+side,'hips',ss(.65,.78,p.z))
    return blend('shin'+side,'thigh'+side,ss(.33,.46,p.z))

piece(blob(pants,voxel=.006,faces=4200),lambda p,n: mix(DENIM,INK,ss(.25,.95,-math.copysign(1,p.x)*n.x)*.65),leg)

# Tapered jaw, cheek tint, shaped nose, lashes, brows, earrings and parted lips.
def blush(p,n):
    return mix(SKIN,(1,.42,.35),.6*max(0,1-ell(p,(math.copysign(.047,p.x),-.078,1.30),(.032,.03,.024))))
piece(profile([(1.242,.015,.022,0,-.043),(1.248,.03,.04,0,-.033),
               (1.266,.05,.055,0,-.025),(1.295,.071,.078,0,-.009),
               (1.315,.076,.085,0,-.004),(1.35,.078,.09),
               (1.39,.076,.085),(1.423,.059,.068),(1.44,.02,.029)],32),blush,material=skin)
oval((0,-.088,1.309),(.011,.013,.019),SKIN)
for s in (-1,1):
    oval((s*.074,0,1.309),(.015,.013,.022),SKIN)
    oval((s*.08,-.008,1.288),(.008,.008,.011),GOLD,material=gloss)
    oval((s*.034,-.079,1.326),(.019,.009,.012),WHITE,-s*.16)
    oval((s*.032,-.086,1.326),(.009,.006,.012),HAIR,material=gloss)
    oval((s*.032-.003,-.092,1.33),.003,WHITE,material=gloss,seg=10)
    oval((s*.036,-.083,1.337),(.022,.005,.0037),HAIR,-s*.16,hair)
    oval((s*.034,-.082,1.354),(.022,.005,.004),HAIR,-s*.21,hair)
oval((0,-.083,1.278),(.021,.005,.009),(.58,.105,.093))
oval((0,-.087,1.281),(.015,.003,.003),WHITE)
oval((0,-.085,1.272),(.014,.004,.004),RED)

# Swept side part and a tied, two-joint ponytail.
def brunette(p,n):
    return mix(HAIR,CHESTNUT,ss(.1,.97,n.z))
oval((0,.035,1.362),(.092,.091,.099),brunette,material=hair,seg=32)
oval((0,.061,1.316),(.078,.061,.075),brunette,material=hair,seg=24)
oval((-.024,-.047,1.403),(.087,.054,.045),brunette,-.43,hair,seg=24)
oval((.062,-.039,1.39),(.037,.046,.059),brunette,-.51,hair,seg=24)
for s in (-1,1):
    oval((s*.077,-.024,1.35),(.013,.027,.045),brunette,material=hair)
oval((0,.119,1.376),(.048,.027,.048),RED,material=hair)
piece(blob(tube([(0,.131,1.378),(0,.185,1.36),(0,.21,1.305),
                 (0,.219,1.227),(0,.257,1.17),(0,.283,1.177)],
                [.035,.055,.052,.044,.026,.008]),voxel=.0045,faces=1450),
      brunette,lambda p: blend('pony1','pony2',ss(1.36,1.275,p.z)))

rig = armature('girlrig',bones)
runner = join(body)
runner.name = 'girl_body'
runner.parent = rig
runner.modifiers.new('Armature','ARMATURE').object = rig
portrait = join(face)
portrait.name = 'girl_face'
skin_rigid(portrait,rig,'head')
export(os.path.join(HERE,'..','models','girl.glb'),[rig,runner,portrait])
