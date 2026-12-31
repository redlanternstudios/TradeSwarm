"""Original TradeRoom PBR asset authoring. Blender 4.3; no downloaded geometry."""
import bpy, math, os, sys
from mathutils import Vector
from pathlib import Path

OUT = Path(sys.argv[sys.argv.index("--")+1]) if "--" in sys.argv else Path("public/traderoom-ui/models")
OUT.mkdir(parents=True, exist_ok=True)
def clear():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
    for m in list(bpy.data.materials):
        if m.users == 0: bpy.data.materials.remove(m)
def xyz(v): return (v[0],-v[2],v[1])
def linear(v):
    v=v/255
    return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def material(name,hexcode,rough=.55,metal=0,emission=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    rgb=tuple(linear(int(hexcode[i:i+2],16)) for i in (0,2,4))+(1,)
    n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=rgb;n.inputs['Roughness'].default_value=rough;n.inputs['Metallic'].default_value=metal
    if emission: n.inputs['Emission Color'].default_value=rgb;n.inputs['Emission Strength'].default_value=emission
    return m
def materials():
    return dict(cream=material('Satin ceramic ivory','E6DED1',.32,.08),gold=material('Brushed brass','B99152',.29,.78),joint=material('Graphite actuator','292E2B',.54,.24),dark=material('Black sealed visor','071611',.17,.45),eye=material('Green optical aperture','88F4C2',.23,.08,2.5),stone=material('Warm gray stone','8B8D86',.67),stone_dark=material('Deep gray stone','505957',.74),wood=material('Satin gray oak','858A81',.51),forest=material('Deep forest casing','183C2D',.58),light=material('Warm practical LED','FFC77D',.35,0,2.0),leather=material('Graphite upholstery','202725',.7),paper=material('Warm paper','D0C6AD',.85),book1=material('Muted olive book','65745B',.8),book2=material('Burgundy book','775046',.79),book3=material('Muted ochre book','B19C70',.76))
M={}
def empty(name,pos=(0,0,0),parent=None):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.parent=parent;o.location=xyz(pos);return o
def finish(o,name,parent,pos,mat):
    o.name=name;o.parent=parent;o.location=xyz(pos);o.data.materials.append(M[mat]);return o
def sphere(name,parent,pos,dims,mat,seg=24,rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,radius=.5)
    o=bpy.context.object;finish(o,name,parent,pos,mat);o.scale=xyz(dims);o.scale=(abs(o.scale.x),abs(o.scale.y),abs(o.scale.z))
    for p in o.data.polygons:p.use_smooth=True
    return o
def box(name,parent,pos,dims,mat,bevel=.02):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;finish(o,name,parent,pos,mat)
    o.scale=(dims[0],dims[2],dims[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new('Rounded manufactured edges','BEVEL');mod.width=min(bevel,min(dims)*.27);mod.segments=3;mod.affect='EDGES'
        mod=o.modifiers.new('Weighted manufacturing normals','WEIGHTED_NORMAL');mod.keep_sharp=True
    return o
def cyl(name,parent,pos,r,depth,mat,axis='y'):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=r,depth=depth)
    o=bpy.context.object;finish(o,name,parent,pos,mat)
    if axis=='x':o.rotation_euler[1]=math.pi/2
    if axis=='z':o.rotation_euler[0]=math.pi/2
    for p in o.data.polygons:p.use_smooth=True
    return o
def prism(name,parent,points,low,high,mat,bevel=.02):
    verts=[xyz((x,y,z)) for y in (low,high) for x,z in points];n=len(points)
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.parent=parent;o.data.materials.append(M[mat])
    b=o.modifiers.new('Soft millwork edges','BEVEL');b.width=bevel;b.segments=3
    o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def consolidate():
    # Evaluate bevels before joining only within each local articulation group.
    for parent in [o for o in bpy.data.objects if o.type=="EMPTY"]:
        by={}
        for o in list(parent.children):
            if o.type=='MESH':by.setdefault(o.data.materials[0].name,[]).append(o)
        for mat,items in by.items():
            for o in items:
                bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
                for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
            if len(items)>1:
                bpy.ops.object.select_all(action='DESELECT')
                for o in items:o.select_set(True)
                bpy.context.view_layer.objects.active=items[0];bpy.ops.object.join()
            items[0].name=parent.name+'_'+mat.replace(' ','_')
def export(name):
    consolidate()
    bpy.ops.export_scene.gltf(filepath=str(OUT/name),export_format='GLB',export_yup=True,export_apply=True,export_materials='EXPORT',export_lights=False,export_cameras=False,export_animations=False)
def robot():
    root=empty('RobotRoot');body=empty('RobotBody',parent=root)
    # Satin molded torso, chest plate and rear mechanical spine.
    sphere('Torso understructure',body,(0,.77,0),(.33,.43,.25),'joint')
    box('Tapered body armor',body,(0,.88,0),(.37,.40,.30),'cream',.075)
    sphere('Upper shoulder shell',body,(0,1.025,0),(.43,.18,.28),'cream')
    box('Chest dark recess',body,(0,.89,.151),(.235,.21,.045),'dark',.036)
    box('Chest ivory panel',body,(0,.915,.175),(.16,.09,.023),'cream',.014)
    box('Chest status light',body,(0,.866,.181),(.105,.025,.018),'eye',.007)
    for x in (-.139,.139):box('Brass chest side rails',body,(x,.88,.143),(.017,.20,.035),'gold',.006)
    sphere('Lower pelvic module',body,(0,.57,0),(.305,.15,.235),'cream')
    cyl('Waist ring',body,(0,.66,0),.126,.045,'gold')
    box('Rear actuator housing',body,(0,.875,-.147),(.19,.28,.045),'joint',.034)
    for y in (.80,.85,.90,.95):box('Rear ventilation rib',body,(0,y,-.176),(.135,.012,.015),'gold',.004)
    cyl('Neck mount',body,(0,1.105,0),.080,.11,'joint');cyl('Neck trim',body,(0,1.14,0),.087,.021,'gold')
    head=empty('RobotHead',(0,1.30,0),body)
    sphere('Helmet ceramic shell',head,(0,0,0),(.43,.46,.42),'cream',32,18)
    sphere('Recessed helmet front',head,(0,-.018,.102),(.395,.304,.255),'gold',32,16)
    sphere('Curved black optical visor',head,(0,-.016,.128),(.368,.276,.252),'dark',32,18)
    for x in (-.081,.081):
        sphere('Optical lens mount',head,(x,-.012,.238),(.081,.087,.036),'joint')
        sphere('Green optical lens',head,(x,-.012,.255),(.058,.063,.024),'eye')
        sphere('Lens inner glint',head,(x-.012,.004,.265),(.017,.018,.008),'cream')
    for s in (-1,1):
        cyl('Acoustic ring',head,(s*.211,.006,0),.107,.050,'gold','x')
        cyl('Dark rotary inset',head,(s*.238,.006,0),.075,.016,'joint','x')
        cyl('Ivory side cap',head,(s*.249,.006,0),.054,.009,'cream','x')
        box('Helmet temple seam',head,(s*.168,.117,.072),(.018,.074,.048),'joint',.005)
    box('Rear helmet panel',head,(0,-.025,-.188),(.15,.12,.025),'joint',.02)
    for y in (-.052,-.016,.020): box('Rear helmet vent',head,(0,y,-.204),(.10,.010,.012),'gold',.003)
    for side,s in [('L',-1),('R',1)]:
        thigh=empty('Leg_'+side,(s*.113,.51,0),body);sphere('Hip actuator',thigh,(0,0,0),(.15,.15,.15),'joint')
        box('Thigh ceramic armor',thigh,(0,-.132,0),(.15,.235,.15),'cream',.04)
        sphere('Knee actuator',thigh,(0,-.28,0),(.131,.137,.132),'joint')
        cyl('Knee brass pin',thigh,(s*.061,-.28,0),.047,.018,'gold','x')
        shin=empty('Shin_'+side,(0,-.28,0),thigh)
        box('Shin casing',shin,(0,-.098,0),(.142,.185,.145),'cream',.037)
        box('Ankle actuator',shin,(0,-.194,.006),(.109,.071,.122),'joint',.012)
        box('Boot sole',shin,(0,-.226,.044),(.172,.050,.235),'joint',.018)
        box('Boot ceramic shell',shin,(0,-.201,.044),(.158,.058,.208),'cream',.020)
        arm=empty('Arm_'+side,(s*.235,.96,0),body)
        sphere('Shoulder black bearing',arm,(0,0,0),(.19,.19,.19),'joint')
        sphere('Molded shoulder cap',arm,(s*.014,.012,0),(.181,.178,.179),'cream')
        cyl('Shoulder trim',arm,(s*.088,0,0),.064,.014,'gold','x')
        box('Upper arm armor',arm,(0,-.122,.003),(.13,.21,.13),'cream',.035)
        sphere('Elbow bearing',arm,(0,-.245,.025),(.125,.125,.125),'joint')
        cyl('Elbow brass pin',arm,(s*.058,-.245,.025),.046,.018,'gold','x')
        fore=empty('Forearm_'+side,(0,-.245,.025),arm)
        box('Tapered forearm shell',fore,(0,-.092,.017),(.134,.172,.128),'cream',.035)
        cyl('Wrist swivel',fore,(0,-.181,.029),.046,.043,'gold')
        box('Gripper palm',fore,(0,-.213,.031),(.091,.065,.071),'joint',.018)
        for i in range(3):box('Gripper articulated finger',fore,((i-1)*.025,-.258,.035),(.019,.055,.032),'cream',.009)
        box('Gripper thumb',fore,(s*.052,-.222,.052),(.026,.04,.031),'cream',.008)
    export('robot.glb')
def workstation():
    root=empty('WorkstationRoot')
    # Curved front cutaway desk with physical frame, satin stone countertop, modest brass seam.
    pts=[(-.60,-.39),(.60,-.39),(.68,-.30),(.68,.19),(.59,.31),(.42,.40),(-.42,.40),(-.59,.31),(-.68,.19),(-.68,-.30)]
    # Two actual side pedestals; open center permits knee/foot clearance for seated roles.
    for side in (-1,1):
        pedestal=[(side*.405+x*.24,z*.82) for x,z in [(-1,-.39),(1,-.39),(1,.20),(.80,.34),(-.80,.34),(-1,.20)]]
        prism('Recessed pedestal plinth',root,pedestal,.035,.10,'stone_dark',.015)
        prism('Side pedestal millwork',root,pedestal,.10,.72,'stone',.024)
    box('Structural back apron',root,(0,.63,-.30),(.64,.14,.09),'stone_dark',.02)
    prism('Floating dark seam',root,[(x*.99,z*.95) for x,z in pts],.725,.765,'forest',.018)
    prism('Brass reveal',root,pts,.765,.786,'gold',.008)
    prism('Satin stone desktop',root,[(x*1.03,z*1.02) for x,z in pts],.786,.865,'wood',.022)
    for s in (-1,1):
        box('Recessed drawer face',root,(s*.35,.405,.325),(.40,.47,.044),'stone_dark',.016)
        box('Upper drawer face',root,(s*.35,.48,.350),(.36,.19,.028),'stone',.011)
        box('Lower drawer face',root,(s*.35,.27,.350),(.36,.18,.028),'stone',.011)
        for y in (.53,.33):box('Satin brass drawer pull',root,(s*.35,y,.372),(.15,.019,.021),'gold',.005)
    box('Rear cable recess',root,(0,.49,-.30),(.23,.30,.035),'forest',.014)
    box('Rear cable management',root,(0,.78,-.34),(.88,.035,.08),'joint',.008)
    for x in (-.39,.39): box('Cable port',root,(x,.87,-.275),(.085,.018,.075),'joint',.008)
    export('workstation.glb')
def library():
    root=empty('LibraryRoot')
    box('Stone cabinet backing',root,(0,.78,0),(.72,1.56,.30),'stone_dark',.025)
    box('Deep oak recessed back',root,(0,.78,.126),(.58,1.38,.024),'wood',.009)
    for s in (-1,1):box('Stone side stanchion',root,(s*.345,.79,.035),(.067,1.57,.36),'stone',.014)
    for y in (.12,.47,.82,1.17,1.52):
        box('Satin oak shelf',root,(0,y,.04),(.64,.049,.34),'wood',.012)
        box('Shelf gold lip',root,(0,y,.20),(.61,.018,.018),'gold',.004)
        if y>.14:box('Recessed practical light',root,(0,y-.033,.13),(.54,.016,.023),'light',.004)
    for shelf in range(4):
        y=.135+shelf*.35
        for i in range(5+(shelf%2)):
            x=-.26+i*.086;h=.15+((i+shelf*2)%4)*.026;w=.052+((i+shelf)%3)*.007
            mat=['book1','book2','book3','forest','paper'][((shelf+1)*3+i)%5]
            box('Bound book spine',root,(x,y+h/2,.132),(w,h,.167),mat,.006)
            box('Gold book binding',root,(x,y+h*.24,.219),(w*.72,.009,.006),'gold',.002)
    for y in (.047,1.57):box('Stone cabinet cornice',root,(0,y,.028),(.77,.07,.37),'stone',.016)
    export('library.glb')
only=sys.argv[sys.argv.index("--")+2] if "--" in sys.argv and len(sys.argv)>sys.argv.index("--")+2 else None
for fn in (robot,workstation,library):
    if only and fn.__name__!=only:continue
    clear();M=materials();fn()
