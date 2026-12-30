# DÍA 1 · dos objetos modelados y con la luz de la mesa (Blender): el interrogante servido en salsa y la libreta de anillas donde apunto lo que veo.
#   bl/bin/python dia1.py <salida.png> interrogante|libreta <lado> <muestras>
import bpy, math, sys, random
from mathutils import Matrix, Vector
sal,que,lado,mue=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=mue; sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.render.threads_mode='FIXED'; sc.render.threads=3
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; random.seed(5)
def mat(n,col,ro=.4,me=0,sss=0,capa=0,bump=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=ro; b.inputs['Metallic'].default_value=me
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.05,.06,.03); b.inputs['Subsurface Scale'].default_value=.5
    if capa: b.inputs['Coat Weight'].default_value=capa; b.inputs['Coat Roughness'].default_value=.08
    if bump:
        co=t.nodes.new('ShaderNodeTexCoord'); z=t.nodes.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=bump[0]; z.inputs['Detail'].default_value=6; u=t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump[1]; u.inputs['Distance'].default_value=bump[2]; t.links.new(co.outputs['Object'],z.inputs['Vector']); t.links.new(z.outputs['Fac'],u.inputs['Height']); t.links.new(u.outputs['Normal'],b.inputs['Normal'])
    return m
def pon(me,m,n='o'):
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); me.materials.append(m); return o
def malla(v,f,m,suave=True):
    me=bpy.data.meshes.new('m'); me.from_pydata(v,[],f); me.update(); o=pon(me,m)
    if suave: [setattr(p,'use_smooth',True) for p in me.polygons]
    return o
def tubo(P,m,r=.02,radios=None,res=8,cic=False,tapa=True):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.resolution_u=14; c.use_fill_caps=tapa; s=c.splines.new('NURBS'); s.points.add(len(P)-1); s.order_u=4; s.use_endpoint_u=True; s.use_cyclic_u=cic
    for i,p in enumerate(P): s.points[i].co=(*p,1); s.points[i].radius=radios[i] if radios else 1
    return pon(c,m)
def luz(p,t,e,c=(1,1,1)):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=t; l.energy=e; l.color=c; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector((0,0,0))-Vector(p)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.20,.18,.16,1)
def suelo():
    bpy.ops.mesh.primitive_plane_add(size=12); o=bpy.context.object; o.is_shadow_catcher=True; return o
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.sensor_width=36
if que=='interrogante':
    sc.render.resolution_x=sc.render.resolution_y=lado; suelo()
    sa=mat('salsa',(.300,.375,.150),.36,0,.5,.22,(14,.35,.02)); ho=mat('hoja',(.055,.150,.030),.42,0,.2,0,(9,.25,.01)); ho2=mat('hoja2',(.10,.22,.045),.42,0,.2,0,(9,.25,.01)); sal_=mat('sal',(.9,.9,.88),.15,0,.5); ac=mat('aceite',(.30,.34,.03),.06,0,.3,1)
    # el trazo de la manga: arco, cuello y pie, con las dos puntas redondas y el pulso de una mano
    L=[]
    for i in range(41): g=math.radians(202-232*i/40); L.append((.55*math.cos(g),.50+.55*math.sin(g)))
    p0=L[-1]; p1=(p0[0]-.17,p0[1]-.30); p2=(0,.02); p3=(0,-.30)
    for i in range(1,26): k=i/25; L.append(tuple((1-k)**3*p0[j]+3*k*(1-k)**2*p1[j]+3*k*k*(1-k)*p2[j]+k**3*p3[j] for j in(0,1)))
    for i in range(1,8): L.append((.004*i/7,-.30-.20*i/7))
    D=[0]
    for i in range(1,len(L)): D.append(D[-1]+math.dist(L[i],L[i-1]))
    T=D[-1]; r0=.158; Q=[]; RR=[]
    for i in range(141):
        d=T*(.5-.5*math.cos(math.pi*i/140)); j=max(1,next((n for n,x in enumerate(D) if x>=d),len(D)-1)); k=(d-D[j-1])/(D[j]-D[j-1]+1e-9); x,y=[L[j-1][q]*(1-k)+L[j][q]*k for q in(0,1)]
        rr=r0*(1+.06*math.sin(d*5.3)+.05*math.sin(d*13+1)+.03*math.sin(d*29+2))*(1-.12*d/T); m=min(d,T-d); Q.append((x,y,.030)); RR.append(rr*math.sqrt(max(.0004,1-max(0,1-m/rr)**2))/.165)
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=.165; c.bevel_resolution=12; c.use_fill_caps=True; s=c.splines.new('POLY'); s.points.add(len(Q)-1)
    for i,p in enumerate(Q): s.points[i].co=(*p,1); s.points[i].radius=RR[i]
    o=pon(c,sa); o.scale=(1,1,.36); P=[L[min(len(L)-1,int(i*(len(L)-1)/10))] for i in range(11)]
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o=bpy.context.object
    s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=1; tx=bpy.data.textures.new('t','CLOUDS'); tx.noise_scale=.13; d=o.modifiers.new('d','DISPLACE'); d.texture=tx; d.strength=.055; d.mid_level=.5
    def gota(x,y,r,m,al=.40):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=48,ring_count=24,location=(x,y,0)); g=bpy.context.object; g.scale=(1,1,al); g.data.materials.append(m); [setattr(p,'use_smooth',True) for p in g.data.polygons]; return g
    gota(.004,-.86,.165,sa,.42)
    for x,y,r in((.36,-.80,.044),(.50,-.66,.026),(-.36,-.58,.032),(-.50,-.42,.019),(.56,-.86,.017)): gota(x,y,r,sa)
    for x,y,r in((-.26,-.98,.032),(-.40,-.84,.019),(.30,-.48,.024),(.66,-.50,.015)): gota(x,y,r,ac,.35)
    # el aceite que suelta la crema por los bordes
    for i in(8,24,41,52,66):
        x,y=L[i]; g=math.atan2(L[i+1][1]-y,L[i+1][0]-x)+math.pi/2*(1 if i%2 else -1); gota(x+math.cos(g)*.165,y+math.sin(g)*.165,.030+.012*(i%3),ac,.16)
    # brotes: hojas pequeñas, curvadas, con su tallo
    def hoja(x,y,z,g,t,m,inc=.5):
        n=10; v=[]; f=[]
        for i in range(n+1):
            a=i/n; an=math.sin(math.pi*a**.75)*.42*(1-.15*a)
            for j in range(-3,4): b=j/3; v.append((b*an,a,.18*abs(b)**1.6*an*2+.30*math.sin(a*2.4)*inc))
        for i in range(n):
            for j in range(6): q=i*7+j; f.append((q,q+1,q+8,q+7))
        o=malla(v,f,m); o.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(g,4,'Z')@Matrix.Diagonal((t,t,t,1)); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.03
    def brote(x,y,g,t,z=.075):
        P=[(x,y,z-.03)]; 
        for k in(.35,.7,1): P.append((x-math.sin(g)*t*k*1.0+.04*t*math.sin(k*4),y+math.cos(g)*t*k*1.0,z+.05*k))
        tubo(P,ho2,.010,None,3)
        for (k,dg,tt) in((.55,.95,.55),(.72,-.9,.60),(1.0,.35,.78),(1.0,-.45,.72)): hoja(x-math.sin(g)*t*k,y+math.cos(g)*t*k,z+.045,g+dg,t*tt,ho if dg>0 else ho2)
    brote(-.47,.66,.6,.25); brote(.02,1.04,-1.0,.27); brote(.52,.58,-2.4,.23); brote(.24,.06,2.0,.21); brote(.01,-.86,-.5,.18,.09)
    for i in range(26):# escamas de sal
        k=random.random()*9.6; a=int(k); u=k-a; x=P[a][0]*(1-u)+P[a+1][0]*u+random.gauss(0,.05); y=P[a][1]*(1-u)+P[a+1][1]*u+random.gauss(0,.05); bpy.ops.mesh.primitive_cube_add(size=.022+.018*random.random(),location=(x*.97,y*.98,.082)); c=bpy.context.object; c.rotation_euler=[random.random()*3 for _ in'abc']; c.scale=(1,1,.4); c.data.materials.append(sal_)
    luz((-3.2,3.0,3.4),(1.6,1.6),230,(1,.93,.82)); luz((3.4,-2.6,3.2),(1.2,2.6),55,(1,.95,.88)); luz((.6,3.9,1.8),(2.6,.5),60,(1,.97,.92))
    co.location=(0,.02,9); cam.lens=36*9/2.75
else:
    sc.render.resolution_x=round(lado*.80); sc.render.resolution_y=lado; suelo()
    pa=mat('papel',(.86,.835,.76),.80,0,0,0,(90,.35,.004)); ta=mat('tapa',(.020,.020,.019),.55,0,0,0,(120,.3,.002)); al=mat('alambre',(.62,.60,.57),.22,1); ag=mat('agujero',(.012,.011,.010),.9)
    W,H=1.0,1.46
    def hojas(z,dx,dy,g,m,e=.004,al=0):# una hoja con la punta de abajo un poco levantada
        n=24; v=[]; f=[]
        for i in range(n+1):
            for j in range(13): x=(j/12-.5)*W; y=H/2-i/n*H; zz=z+al*max(0,(i/n-.55)/.45)**2*(1+.8*(j/12-.5)); v.append((x,y,zz))
        for i in range(n):
            for j in range(12): q=i*13+j; f.append((q+1,q,q+13,q+14))
        o=malla(v,f,m); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=e; o.matrix_world=Matrix.Translation((dx,dy,0))@Matrix.Rotation(g,4,'Z'); return o
    t=hojas(.012,0,0,0,ta,.022); t.scale=(1.02,1.012,1)
    for i in range(11): hojas(.024+i*.0052,random.gauss(0,.0035),random.gauss(0,.003),random.gauss(0,.0022),pa,.0042,.004*i)
    hojas(.0845,0,0,0,pa,.0035,.060)
    N=17
    for i in range(N):
        x=(i-(N-1)/2)*W/(N+.6); bpy.ops.mesh.primitive_cylinder_add(radius=.0115,depth=.004,location=(x,H/2-.055,.0885)); bpy.context.object.data.materials.append(ag)
        r=.062; tubo([(x+.006*math.sin(a),H/2-.055+.036+math.cos(a)*r*1.05-.012,.055+math.sin(a)*r*1.12) for a in[math.pi*1.10-k*math.pi*1.62/9 for k in range(10)]],al,.0068,None,4)
    luz((-3.0,2.6,3.0),(1.0,1.0),185,(1,.80,.56)); luz((2.6,-2.8,3.4),(2.2,2.2),26,(1,.90,.80)); w.node_tree.nodes['Background'].inputs[1].default_value=.6
    # la misma cámara que la mesa: un poco inclinada
    co.location=(0,-3.1,6.6); co.rotation_euler=(Vector((0,-.01,0))-Vector(co.location)).to_track_quat('-Z','Y').to_euler(); cam.lens=36*7.29/2.10*(1.0)
sc.render.filepath=sal; bpy.ops.render.render(write_still=True)
