"""Original TradeRoom architectural shell. No imported model, image or texture."""
import bpy, math, json, sys
from pathlib import Path
from collections import defaultdict
L=json.loads(Path(__file__).with_name('architecture-layout.json').read_text())
OUT=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path('public/traderoom-ui/models')
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def linear(v):
    v=int(v,16)/255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def mat(name,hex,rough=.65,metal=0,emit=0,alpha=1):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
    rgb=tuple(linear(hex[i:i+2]) for i in (0,2,4))+(1,)
    p.inputs['Base Color'].default_value=rgb;p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    # Embedded vertex-color tint supplies deterministic surface relief/contact variation, not a baked screenshot.
    v=m.node_tree.nodes.new('ShaderNodeVertexColor');v.layer_name='SurfaceTint'
    m["asset_rgb"]=rgb;m.node_tree.links.new(v.outputs["Color"],p.inputs["Base Color"])
    if emit:p.inputs['Emission Color'].default_value=rgb;p.inputs['Emission Strength'].default_value=emit
    if alpha<1:p.inputs['Alpha'].default_value=alpha;m.surface_render_method='DITHERED'
    return m
M={
'stone':mat('Cool gray ashlar','737C7A',.72),'cap':mat('Honed gray stone cap','838C89',.53),'dark':mat('Charcoal structural stone','444B48',.83),
'black':mat('Deep recessed wall','151F1C',.76),'green':mat('Forest acoustic panel','1A352B',.63),'green_dark':mat('Deep forest recess','112B20',.72),
'gold':mat('Brushed antique brass','A4834C',.36,.73),'lamp':mat('Warm architectural LED','FFD092',.48,0,1.55),'tile':mat('Honed warm-gray floor stone','656D68',.58),
'carpet':mat('Forest runner','214A38',.93),'glass':mat('Clear tinted balustrade','C7DED4',.14,.05,0,.23),
'wood':mat('Warm gray council tabletop','888C80',.57),'grout':mat('Dark stone grout','454B44',.84)}
meshdata=defaultdict(lambda:[[],[],[]])
def xyz(p):return (p[0],-p[2],p[1])
def transform(p,origin=(0,0),yaw=0):
    x,y,z=p;c=math.cos(yaw);s=math.sin(yaw)
    return (origin[0]+c*x+s*z,y,origin[1]-s*x+c*z)
def add_prism(matname,points,low,high,origin=(0,0),yaw=0,tint=1):
    # top must be CCW in Blender XY, which is (x,-z).
    if sum(points[i][0]*points[(i+1)%len(points)][1]-points[(i+1)%len(points)][0]*points[i][1] for i in range(len(points)))>0:points=list(reversed(points))
    vs,fs,cs=meshdata[matname];offset=len(vs);n=len(points)
    vertices=[transform((x,y,z),origin,yaw) for y in (low,high) for x,z in points]
    vs.extend(xyz(v) for v in vertices)
    faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    for fi,face in enumerate(faces):
        fs.append(tuple(offset+i for i in face))
        # Physically motivated contact tint: lower/inner faces darker; crown and exposed upper face lighter.
        for vi in face:
            y=vertices[vi][1];bottom=.88 if matname in ('stone','dark','green','tile','cap') and fi!=1 else .97
            v=max(.66,min(1,tint*(bottom+(min(1,max(0,y))*.08 if fi!=1 else .03))))
            cs.append((v,v,v,1))
def box(m,x,y,z,w,h,d,origin=(0,0),yaw=0,ch=.022,tint=1):
    w=max(w,.008);h=max(h,.008);d=max(d,.008);q=min(ch,w*.25,d*.25)
    a,b=x-w/2,x+w/2;c,e=z-d/2,z+d/2
    pts=[(a+q,c),(b-q,c),(b,c+q),(b,e-q),(b-q,e),(a+q,e),(a,e-q),(a,c+q)]
    add_prism(m,pts,y-h/2,y+h/2,origin,yaw,tint)
def seg(m,a,b,y,w,h,ch=.012,tint=1):
    dx=b[0]-a[0];dz=b[1]-a[1]
    box(m,0,y,0,math.hypot(dx,dz),h,w,((a[0]+b[0])/2,(a[1]+b[1])/2),-math.atan2(dz,dx),ch,tint)
def disc(m,x,y,z,r,h,tint=1):
    add_prism(m,[(x+math.cos(i*math.tau/64)*r,z+math.sin(i*math.tau/64)*r) for i in range(64)],y-h/2,y+h/2,tint=tint)
# Solid raised floor, physically grouted tile surface (not painted photo).
box('dark',.40,-.24,.48,16.70,.46,13.82,ch=.06);box('gold',.40,-.055,.48,16.57,.055,13.70,ch=.025);box('grout',.40,.004,.48,16.45,.084,13.62,ch=.03)
for row in range(17):
    for col in range(21):
        x=-7.43+col*.782;z=-5.95+row*.792
        tint=.86+((row*17+col*13)%9)*.015
        box('tile',x,.047,z,.770,.012,.780,ch=.006,tint=tint)
# Enclosing dark near-black arc with individually recessed insets and actual gray structural stone.
for i in range(10):
    x=-7.12+i*1.58
    box('dark',x,1.93,-6.59,1.56,3.86,.27,ch=.035)
    box('black',x,2.08,-6.43,1.35,3.10,.045,ch=.02,tint=.80)
    box('stone',x-.70,1.96,-6.39,.18,3.88,.22,ch=.025)
    box('cap',x-.70,3.93,-6.39,.235,.13,.29,ch=.025)
    box('gold',x,1.24,-6.34,1.29,.033,.034,ch=.005)
    box('lamp',x,1.29,-6.32,1.25,.028,.026,ch=.003)
for s in (-1,1):
    for i in range(3 if s>0 else 4):
        z=-5.88+i*1.47
        box('dark',s*7.77,1.53,z,.25,3.06,1.46,ch=.026)
        box('black',s*7.61,1.63,z,.05,2.58,1.26,ch=.012,tint=.82)
        box('stone',s*7.59,1.56,z-.65,.24,3.12,.17,ch=.016)
        box('cap',s*7.59,3.11,z-.65,.30,.13,.20,ch=.018)
        box('lamp',s*7.53,1.47,z,.033,.028,1.21,ch=.004)
# Reference-shaped wall segments. Geometry is solid, recessed, and bevel-chamfered.
for p in L['panels']:
    a,b=p['a'],p['b'];h=p['height'];dx=b[0]-a[0];dz=b[1]-a[1];l=math.hypot(dx,dz);o=((a[0]+b[0])/2,(a[1]+b[1])/2);yaw=-math.atan2(dz,dx);kind=p['kind'];side=p['side']
    def B(m,x,y,z,w,hh,d,ch=.02,tint=1):box(m,x,y,z,w,hh,d,o,yaw,ch,tint)
    if kind=='council':
        # Smooth continuous faceted arc, not repetitive vertical LED slats.
        B('dark',0,h/2,0,l+.035,h,.28,.012)
        B('green',0,h*.55,.152,l-.025,h*.80,.075,.01,.94)
        B('cap',0,h+.035,0,l+.055,.126,.38,.012)
        B('stone',0,.15,.17,l+.035,.21,.12,.008)
        B('gold',0,.28,.244,l-.025,.025,.025,.004)
        B('lamp',0,.325,.245,l-.035,.021,.019,.003)
        continue
    if kind=='cutaway':
        B('dark',0,h/2,0,l,h,.30,.018);B('stone',0,h*.62,.14,l-.10,h*.62,.09,.018)
        B('cap',0,h+.025,0,l+.09,.13,.41,.024)
        B('gold',0,h-.18,.225,l-.12,.022,.028,.004);B('lamp',0,h-.22,.245,l-.16,.020,.019,.003)
        continue
    # Recessed wall field, structural plinth, broad gray stone lintel and cap.
    top=h-.12 if p['name']=='GLOBAL INTELLIGENCE' else h
    B('dark',0,top/2,0,l,top,.31,.025)
    B('green_dark' if not side else 'stone',0,h*.53,.168,max(.12,l-.32),h*.76,.05,.012,.91)
    B('stone',0,.155,.17,l,.23,.14,.018)
    B('cap',0,top+.025,0,l+.13,.14,.46,.028)
    B('dark',0,h-.145,.18,l-.15,.15,.12,.018)
    B('lamp',0,h-.205,.254,max(.08,l-.32),.024,.019,.004)
    B('gold',0,h-.232,.251,max(.08,l-.29),.018,.024,.004)
    for s in (-1,1):
        x=s*(l/2-.105)
        B('stone',x,h/2,.115,.23,h,.37,.022)
        B('cap',x,h-.10,.135,.27,.16,.42,.017)
        B('dark',x,.17,.14,.27,.18,.39,.012)
        for frac in (.28,.52,.76):B('dark',x,h*frac,.308,.22,.015,.018,.003)
        # Sconce instead of bright continuous vertical strips.
        if l>1.35:
            B('dark',x-s*.17,h*.54,.256,.09,.39,.07,.01)
            B('lamp',x-s*.17,h*.54,.308,.036,.30,.018,.004)
    if not side:
        B('black',0,h-.43,.218,max(.10,l-.40),.59,.07,.012)
        B('green',0,h-.77,.226,max(.10,l-.46),.055,.035,.005)
        B('gold',0,h-.81,.248,max(.10,l-.60),.019,.022,.004)
# Forest aisle inlays and brass/real LED boundary channels; no painted texture.
for path in L['paths']:
    add_prism('carpet',[tuple(p) for p in path],.054,.069,tint=.89)
    for i,a in enumerate(path):
        b=path[(i+1)%len(path)]
        seg('gold',a,b,.071,.095,.022,.005)
        seg('lamp',a,b,.091,.040,.014,.004)
# Council platform, table and clear glass front rail (open entrance preserved).
cx,cz=0,1.55
for m,y,r,h in [('dark',.10,2.43,.17),('stone',.22,2.39,.09),('green_dark',.28,2.30,.055),('dark',.49,1.40,.46),('gold',.735,1.65,.10),('wood',.80,1.60,.08),('gold',.853,1.25,.045),('green',.878,1.20,.035)]:disc(m,cx,y,cz,r,h)
for i in range(14):
    if i in (6,7):continue
    a=i*math.pi/14;b=(i+1)*math.pi/14
    pa=(math.cos(a)*2.57,cz+math.sin(a)*2.57);pb=(math.cos(b)*2.57,cz+math.sin(b)*2.57)
    seg('glass',pa,pb,.285,.032,.40,.004)
    seg('gold',pa,pb,.49,.047,.045,.006);seg('gold',pa,pb,.14,.04,.04,.005)
    box('gold',pa[0],.30,pa[1],.037,.39,.037,ch=.004)
# Real rear researcher raised step and right risk step, preserving existing workstation coordinates.
box('stone',-.35,.19,-4.94,5.28,.34,1.80,ch=.055);box('lamp',-.35,.35,-4.05,4.88,.035,.035,ch=.006)
box('stone',6.61,.10,-.28,1.55,.18,1.45,ch=.045)
root=bpy.data.objects.new('ArchitectureRoot',None);bpy.context.collection.objects.link(root)
for name,(vs,fs,cs) in meshdata.items():
    mesh=bpy.data.meshes.new('Shell_'+name);mesh.from_pydata(vs,[],fs);mesh.update()
    obj=bpy.data.objects.new('Shell_'+name,mesh);bpy.context.collection.objects.link(obj);obj.parent=root;mesh.materials.append(M[name])
    attr=mesh.color_attributes.new(name='SurfaceTint',type='FLOAT_COLOR',domain='CORNER')
    assert len(attr.data)==len(cs)
    for i,color in enumerate(cs):attr.data[i].color=tuple(color[j]*M[name]["asset_rgb"][j] for j in range(3))+(1,)
    mesh.color_attributes.active_color=attr
    uv=mesh.uv_layers.new(name='UVMap')
    for poly in mesh.polygons:
        n=poly.normal;axis=max(range(3),key=lambda j:abs(n[j]));axes=[j for j in range(3) if j!=axis]
        for loop in poly.loop_indices:
            v=mesh.vertices[mesh.loops[loop].vertex_index].co
            uv.data[loop].uv=(v[axes[0]]*.86,v[axes[1]]*.86)
if '--bake-ao'  in sys.argv:
    # Actual Cycles ambient-occlusion vertex bake over this original shell geometry.
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=False
    scene.render.bake.target='VERTEX_COLORS';scene.render.bake.use_clear=True
    targets=[o for o in root.children if o.type=='MESH' and o.name not in ('Shell_glass','Shell_lamp')]
    for obj in root.children:
        if obj.name in ('Shell_glass','Shell_lamp'):obj.hide_render=True
    bpy.ops.object.select_all(action='DESELECT')
    for obj in targets:
        mesh=obj.data;ao=mesh.color_attributes.new(name='BakedArchitectureAO',type='FLOAT_COLOR',domain='CORNER');mesh.color_attributes.active_color=ao;obj.select_set(True)
    bpy.context.view_layer.objects.active=targets[0]
    bpy.ops.object.bake(type='AO')
    values=[]
    for obj in targets:
        mesh=obj.data;ao=mesh.color_attributes['BakedArchitectureAO'];color=mesh.color_attributes['SurfaceTint']
        for i,a in enumerate(ao.data):
            # Retain medium indirect-light floor; only actual geometry occlusion varies the material.
            shade=.76+.24*max(0,min(1,a.color[0]));old=color.data[i].color;values.append(a.color[0])
            color.data[i].color=(old[0]*shade,old[1]*shade,old[2]*shade,1)
        mesh.color_attributes.remove(ao);mesh.color_attributes.active_color=color
    for obj in root.children:obj.hide_render=False
    print('ACTUAL_CYCLES_AO',len(values),min(values),max(values),sum(values)/len(values))
bpy.ops.export_scene.gltf(filepath=str(OUT/'architecture.glb'),export_format='GLB',export_yup=True,export_apply=True,export_materials='EXPORT',export_lights=False,export_cameras=False,export_animations=False,export_vertex_color='ACTIVE')
print('ARCHITECTURE',len(L['panels']),len(meshdata),sum(len(v[0]) for v in meshdata.values()))
