# Reloj y moneda DE VERDAD: modelados y con luz de estudio (Blender por dentro, motor Cycles). Pedido del dueño el 26/12: «que se vean más realistas».
#   python3 -m venv bl && bl/bin/pip install bpy pillow numpy
#   bl/bin/python metal.py <salida> <que> [desde hasta total] [lado] [muestras]     que: moneda | reloj | cristal | hora | minuto | vuelta (el reloj con agujas) | dos (el reloj por delante y la moneda del € por detrás, en una pieza: idea del dueño)
# La moneda tiene dos caras: el € por delante y el PRECIO por detrás. Si cambia el precio en pase-textos.mjs hay que volver a sacarla (variable PRECIO).
import bpy, math, sys, os
from mathutils import Matrix
sal,que=sys.argv[1],sys.argv[2];a=[int(x) for x in sys.argv[3:]]+[0]*5
d0,d1,tot,lado,mue=(a[0],a[1] or 1,a[2] or 1,a[3] or 480,a[4] or 48)
PRECIO='950';AQUI=os.path.dirname(os.path.abspath(sal))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=mue;sc.cycles.use_denoising=True;sc.render.film_transparent=True
sc.render.resolution_x=sc.render.resolution_y=lado;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
F7=bpy.data.fonts.load(os.path.join(AQUI,'sg700.ttf'));F4=bpy.data.fonts.load(os.path.join(AQUI,'sg400.ttf'))
def mat(n,col,ro=.3,me=1,ao=0,ray=0,oscuro=(.10,.06,.02)):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Metallic'].default_value=me;b.inputs['Roughness'].default_value=ro;b.inputs['Base Color'].default_value=(*col,1);L=t.links.new
    co=t.nodes.new('ShaderNodeTexCoord');nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=7;nz.inputs['Detail'].default_value=9;L(co.outputs['Object'],nz.inputs['Vector'])
    if me:
        r=t.nodes.new('ShaderNodeMapRange');r.inputs['From Min'].default_value=.35;r.inputs['From Max'].default_value=.7;r.inputs['To Min'].default_value=ro*.93;r.inputs['To Max'].default_value=ro*1.12;L(nz.outputs['Fac'],r.inputs['Value']);L(r.outputs['Result'],b.inputs['Roughness'])
    if ray:# arañazos finos de bolsillo
        z=t.nodes.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=60;z.inputs['Detail'].default_value=4;mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,.12,1);mp.inputs['Rotation'].default_value=(0,0,.7);L(co.outputs['Object'],mp.inputs['Vector']);L(mp.outputs['Vector'],z.inputs['Vector'])
        z2=t.nodes.new('ShaderNodeTexNoise');z2.inputs['Scale'].default_value=46;z2.inputs['Detail'].default_value=3;m2=t.nodes.new('ShaderNodeMapping');m2.inputs['Scale'].default_value=(.14,1,1);m2.inputs['Rotation'].default_value=(0,0,.35);L(co.outputs['Object'],m2.inputs['Vector']);L(m2.outputs['Vector'],z2.inputs['Vector'])
        ad=t.nodes.new('ShaderNodeMath');L(z.outputs['Fac'],ad.inputs[0]);L(z2.outputs['Fac'],ad.inputs[1]);bu=t.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=ray;bu.inputs['Distance'].default_value=.004;L(ad.outputs[0],bu.inputs['Height']);L(bu.outputs['Normal'],b.inputs['Normal'])
    if ao:# suciedad en los rincones: lo que hace que parezca usada
        o=t.nodes.new('ShaderNodeAmbientOcclusion');o.inputs['Distance'].default_value=.10;o.samples=8;rr=t.nodes.new('ShaderNodeMapRange');rr.inputs['From Min'].default_value=.38;rr.inputs['From Max'].default_value=.80;L(o.outputs['AO'],rr.inputs['Value']);mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.inputs[6].default_value=(*oscuro,1);mx.inputs[7].default_value=(*col,1);L(rr.outputs['Result'],mx.inputs[0]);L(mx.outputs[2],b.inputs['Base Color'])
    return m
def torno(perfil,n=256,m=None,dientes=None,cierra=True):# perfil [(r,z)] girado alrededor de Z
    v=[];f=[];k=len(perfil)
    for i in range(n):
        g=2*math.pi*i/n
        for r,z in perfil:
            q=r-(dientes(i) if dientes and r>dientes.r else 0);v.append((q*math.cos(g),q*math.sin(g),z))
    for i in range(n):
        for j in range(k-1):
            A,B=i*k+j,((i+1)%n)*k+j;f.append((A,B,B+1,A+1))
    me=bpy.data.meshes.new('t');me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new('t',me);sc.collection.objects.link(o)
    for p in me.polygons:p.use_smooth=True
    if m:me.materials.append(m)
    md=o.modifiers.new('e','EDGE_SPLIT');md.split_angle=math.radians(28);return o
def letra(t,f,al,alt,bis,m,x=0,y=0,z=0,rz=0,ry=0,sx=1):
    c=bpy.data.curves.new('l','FONT');c.body=t;c.font=f;c.align_x='CENTER';c.size=al;c.extrude=alt;c.bevel_depth=bis;c.bevel_resolution=3;c.resolution_u=16
    o=bpy.data.objects.new('l',c);sc.collection.objects.link(o);c.materials.append(m);bpy.context.view_layer.update()
    ys=[v[1] for v in o.bound_box];cy=(min(ys)+max(ys))/2
    o.matrix_world=Matrix.Rotation(ry,4,'Y')@Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,'Z')@Matrix.Diagonal((sx,1,1,1))@Matrix.Translation((0,-cy,0));return o
raiz=bpy.data.objects.new('raiz',None);sc.collection.objects.link(raiz)
R=1.0
if que in('moneda','dos'):
    oro=mat('oro',(.93,.545,.165),.27,1,1,.05,(.27,.12,.03));niq=mat('niq',(.72,.71,.68),.25,1,1,.055,(.16,.145,.12));E=.082
    N=1152
    def d(i):return .009*(1 if (i%8)<4 else 0)
    d.r=.985
    # aro de níquel: canto estriado, reborde alto, perlas y campo hundido
    ar=[(.755,E*.62),(.905,E*.62),(.925,E*.70),(.940,E*.96),(.955,E*1.02),(.978,E*1.0),(.994,E*.86),(R,E*.70)]
    torno(ar+[(r,-z) for r,z in ar[::-1]],N,niq,d)
    ce=[(0.0001,E*.60),(.715,E*.60),(.738,E*.70),(.755,E*.72),(.7551,E*.40)]
    torno(ce,256,oro);torno([(r,-z) for r,z in ce[::-1]],256,oro)
    for s in (0,math.pi):
        for i in range(72):
            g=2*math.pi*i/72;bpy.ops.mesh.primitive_uv_sphere_add(radius=.0125,segments=12,ring_count=8,location=(0,0,0));o=bpy.context.object;o.matrix_world=Matrix.Rotation(s,4,'Y')@Matrix.Translation((.888*math.cos(g),.888*math.sin(g),E*.62));o.data.materials.append(niq);[setattr(p,'use_smooth',True) for p in o.data.polygons]
        T='GASTROGOAN · GASTROGOAN · '
        for i,ch in enumerate(T):
            if ch==' ':continue
            g=math.pi/2-2*math.pi*(i+.5)/len(T);letra(ch,F7,.098,.010,.004,niq,.824*math.cos(g),.824*math.sin(g),E*.62,g-math.pi/2,s)
    letra('€',F7,1.36,.034,.016,oro,-.025,0,E*.60)
    if que=='moneda':
        letra(PRECIO,F7,.80,.034,.014,oro,0,.10,E*.60,0,math.pi)
        letra('€',F7,.36,.028,.010,oro,0,-.44,E*.60,0,math.pi)
    else:# la moneda, a la espalda del reloj
        bpy.context.view_layer.update()
        for o in list(sc.collection.objects):
            if o is not raiz:o.matrix_world=Matrix.Translation((0,0,-.085))@Matrix.Rotation(math.pi,4,'Y')@o.matrix_world
if que!='moneda':
    ace=mat('ace',(.74,.75,.76),.24,1,0,.04);neg=mat('neg',(.012,.013,.014),.32,0);esf=mat('esf',(.86,.845,.80),.55,0);ver=mat('ver',(.045,.12,.065),.35,0)
    if que in('reloj','vuelta','dos'):
        torno([(.872,-.02),(.874,.05),(.884,.12),(.905,.160),(.932,.178),(.962,.172),(.986,.140),(.998,.09),(R,.04),(R,-.06),(.96,-.10),(0.001,-.10)],256,ace)
        torno([(0.001,.012),(.88,.012)],256,esf)
        for i in range(60):
            g=math.pi/2-2*math.pi*i/60;h=i%5==0;w,l=(.021,.105) if h else (.0065,.045);r=.848-l/2
            bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.matrix_world=Matrix.Translation((r*math.cos(g),r*math.sin(g),.014))@Matrix.Rotation(g,4,'Z')@Matrix.Diagonal((l,w,.004,1));o.data.materials.append(neg)
        for i in range(1,13):
            g=math.pi/2-2*math.pi*i/12;letra(str(i),F7,.185,.0008,0,neg,.645*math.cos(g),.645*math.sin(g),.016)
    if que=='cristal':
        gl=bpy.data.materials.new('gl');gl.use_nodes=True;b=gl.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(0,0,0,1);b.inputs['Roughness'].default_value=.03;b.inputs['Specular IOR Level'].default_value=.9
        torno([(0.001,.24)]+[(.905*math.sin(t/20*math.pi/2),.10+.14*math.cos(t/20*math.pi/2)) for t in range(1,21)],256,gl)
    # en la vuelta al aire, las agujas van puestas: las 10 y 10 pasadas
    for q in(['hora','minuto'] if que in('vuelta','dos') else [que] if que in('hora','minuto') else []):
        L,w0,w1=(.50,.034,.022) if q=='hora' else (.77,.026,.014)
        me=bpy.data.meshes.new('m');P=[(-w0,-.16),(w0,-.16),(w1,L),(-w1,L)];z0,z1=.0,.018;me.from_pydata([(x,y,z1) for x,y in P]+[(x,y,z0) for x,y in P],[],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]);o=bpy.data.objects.new('m',me);sc.collection.objects.link(o);me.materials.append(neg);o.matrix_world=(Matrix.Rotation(math.radians({'hora':55,'minuto':-60}[q]),4,'Z')@Matrix.Translation((0,0,.04 if q=='hora' else .07))) if que in('vuelta','dos') else Matrix();bv=o.modifiers.new('b','BEVEL');bv.width=.006;bv.segments=3
        torno([(0.001,.032),(.040,.032),(.050,.024),(.050,0)],64,neg)
for o in list(sc.collection.objects):
    if o is not raiz and o.parent is None:mw=o.matrix_world.copy();o.parent=raiz;o.matrix_world=mw
# luz de estudio: paneles grandes (el metal es lo que refleja)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.17,.175,.18,1);w.node_tree.nodes['Background'].inputs[1].default_value=1 if que!='cristal' else 0
def luz(p,t,e,c=(1,1,1)):
    l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size,l.size_y=t;l.energy=e;l.color=c;o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);o.location=p;o.rotation_euler=(Matrix.Translation(p).translation*-1).to_track_quat('-Z','Y').to_euler()
if que=='cristal':luz((-2.6,3.2,5.0),(2.2,3.0),420);luz((3.6,-2.2,4.2),(.7,2.4),60)
else:
    luz((-3.0,3.4,3.6),(3.4,2.2),330,(1,.965,.91));luz((3.9,1.2,2.2),(.9,4.2),150,(.93,.97,1));luz((0,-4.4,2.4),(4.6,1.2),190,(1,.95,.88));luz((-4.6,-1.6,1.6),(1.0,3.4),110,(1,.97,.93));luz((-1.2,1.0,6.5),(2.0,2.0),95)
cam=bpy.data.cameras.new('c');cam.type='PERSP';cam.lens=170;co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);co.location=(0,0,10.2);cam.sensor_width=36;sc.camera=co
cam.lens=36*10.2/2.12
for i in range(d0,d1):
    raiz.rotation_euler=(0,2*math.pi*i/tot,0);sc.render.filepath=f'{sal}_{i:02d}.png' if tot>1 else f'{sal}.png';bpy.ops.render.render(write_still=True)
