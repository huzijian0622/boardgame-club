"""Render the opening sprites with Blender 4.3 (cycles, transparent).
From project root: blender -b -t 2 -P art/opening.py -- die
"""
import os,sys,bpy as b
from mathutils import Vector,Euler
from math import pi,sin,cos,radians as rad
scene=b.context.scene
ops=b.ops
ops.object.select_all(action='SELECT');ops.object.delete()
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.use_denoising=False
scene.cycles.max_bounces=7
scene.cycles.transparent_max_bounces=6
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_percentage=100
scene.view_settings.view_transform='Khronos PBR Neutral'
scene.view_settings.exposure=-0.9
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.12,.18,.26,1)
def aim(o,target=(0,0,0)):
 o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(pos,energy,color=(1,1,1),w=4,h=None):
 ops.object.light_add(type='AREA',location=pos)
 l=b.context.object;l.data.energy=energy;l.data.color=color
 l.data.shape='RECTANGLE';l.data.size=w;l.data.size_y=h or w
 aim(l);return l
ops.object.camera_add(location=(0,-10,5.2))
cam=b.context.object;scene.camera=cam;aim(cam)
cam.data.lens=100
def material(name,col,rough=.28,metal=0,coat=.18,light=0,glass=0):
 m=b.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes['Principled BSDF'].inputs
 for n,v in [('Base Color',(*col,1)),('Roughness',rough),('Metallic',metal),('Coat Weight',coat),('Coat Roughness',.1),('Transmission Weight',glass),('Emission Color',(*col,1)),('Emission Strength',light)]:
  bs[n].default_value=v
 return m
def finish(o,m,edge=0,segments=6):
 if m:o.data.materials.append(m)
 if edge:
  bev=o.modifiers.new('polish','BEVEL');bev.width=edge;bev.segments=segments;bev.harden_normals=True
  o.modifiers.new('normals','WEIGHTED_NORMAL')
 return o
def box(m,x=2,y=2,z=2,edge=.2,pos=(0,0,0),seg=10):
 ops.mesh.primitive_cube_add(size=1,location=pos)
 o=b.context.object;o.dimensions=(x,y,z)
 ops.object.transform_apply(location=False,rotation=False,scale=True)
 return finish(o,m,edge,seg)
def cylinder(m,r,d,pos,edge=.02,sides=64):
 ops.mesh.primitive_cylinder_add(vertices=sides,radius=r,depth=d,location=pos)
 return finish(b.context.object,m,edge)
def group():
 ops.object.empty_add(type='PLAIN_AXES');return b.context.object
def render(name,res,samples=6):
 scene.render.resolution_x=res;scene.render.resolution_y=res
 scene.cycles.samples=samples
 scene.render.filepath=os.path.abspath('art/renders/'+name+'.png')
 ops.render.render(write_still=True)
def lightstage():
 lamp((-4,-3,6),380,(1,1,.94),4,1.7)
 lamp((4,1.5,3),1450,(.64,.89,1),1.6,5)
 lamp((-3,2,1),1220,(.68,1,.42),1,4)
 lamp((2,-5,-2),100,(.6,.85,1),2,1)
 lamp((0,4,4),850,(.86,1,.53),6,1)
 lamp((1,0,-4),420,(.66,1,.21),3)
def make_die():
 root=group()
 lime=material('lemon quartz',(.495,1,.062),.18,.07,.55,.23,.038)
 pip=material('black enamel',(.002,.004,.009),.23,.62,.04)
 cube=box(lime,edge=.235,seg=14);cube.parent=root
 cuts=[]
 for v,n in [((0,0,1),1),((0,-1,0),2),((1,0,0),3),((-1,0,0),4),((0,1,0),5),((0,0,-1),6)]:
  normal=Vector(v)
  u=Vector((-v[1],v[0],0)) if not v[2] else Vector((1,0,0))
  up=normal.cross(u)
  flip=-1 if n==2 else 1
  spots=([(0,0)] if n%2 else [])+([(-1,-flip),(1,flip)] if n>=2 else [])+([(-1,1),(1,-1)] if n>=4 else [])+([(-1,0),(1,0)] if n==6 else [])
  for x,y in spots:
   center=normal+(.455*x*u+.455*y*up)
   r=.265 if n==1 else .193
   for cut in [True,False]:
    o=cylinder(None if cut else pip,r+(.018 if cut else 0),.195 if cut else .06,center+normal*(.025 if cut else -.047),.032 if cut else .025)
    o.rotation_euler=normal.to_track_quat('Z','Y').to_euler()
    if cut:cuts.append(o)
    else:o.parent=root
 b.context.view_layer.objects.active=cube
 for mod in list(cube.modifiers):ops.object.modifier_apply(modifier=mod.name)
 ops.object.select_all(action='DESELECT')
 for o in cuts:
  for mod in list(o.modifiers):
   b.context.view_layer.objects.active=o;ops.object.modifier_apply(modifier=mod.name)
  o.select_set(True)
 b.context.view_layer.objects.active=cuts[0];ops.object.join()
 cutter=b.context.object;b.context.view_layer.objects.active=cube
 mod=cube.modifiers.new('sockets','BOOLEAN');mod.operation='DIFFERENCE';mod.object=cutter;mod.solver='FAST'
 ops.object.modifier_apply(modifier=mod.name)
 b.data.objects.remove(cutter,do_unlink=True)
 finish(cube,None,.016,3)
 return root
mode=sys.argv[-1]
if mode in ('die','roll','test'):
 lightstage()
 root=make_die()
 root.rotation_euler=Euler((0,0,rad(-37)))
 if mode=='test':render('test',400,12)
 if mode=='die':render('die',768,40)
 if mode=='roll':
  scene.render.use_persistent_data=True
  for i in range(39):
   # 30 fps. Impulses change the angular velocity on contact.
   if i<=18:
    a=(18-i)/18;rot=(30-315*a,20-127*a,-64-203*a)
   elif i<=31:
    a=(31-i)/13;rot=(-9+39*a,-4+24*a,-32-32*a)
   else:
    a=(39-i)/8;rot=(-9*a,-4*a,-37+5*a)
   root.rotation_euler=Euler(tuple(map(rad,rot)))
   render('roll%02d'%i,304,10)
def extrude(m,pts,thick,edge,parent,z=0):
 count=len(pts)
 verts=[(x,y,h) for h in [z-thick/2,z+thick/2] for x,y in pts]
 faces=[tuple(reversed(range(count))),tuple(range(count,2*count))]
 faces+=[(i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count)]
 mesh=b.data.meshes.new('silhouette');mesh.from_pydata(verts,[],faces);mesh.update()
 obj=b.data.objects.new('silhouette',mesh);scene.collection.objects.link(obj);obj.parent=parent
 finish(obj,m,edge)
 return obj
def line(pts,m,thickness,parent,loop=True):
 curve=b.data.curves.new('inlay','CURVE');curve.dimensions='3D';curve.bevel_depth=thickness;curve.bevel_resolution=2
 poly=curve.splines.new('POLY');poly.points.add(len(pts)-1)
 for p,pos in zip(poly.points,pts):p.co=(*pos,1)
 poly.use_cyclic_u=loop
 obj=b.data.objects.new('inlay',curve);scene.collection.objects.link(obj);obj.parent=parent;obj.data.materials.append(m)
 return obj
def star(n,a,r):
 return [(cos(i*pi/n)*[a,r][i%2],sin(i*pi/n)*[a,r][i%2]) for i in range(n*2)]
def arc(x,y,r,a,k):
 return [(x+r*cos(rad(a+i*(k-a)/10)),y+r*sin(rad(a+i*(k-a)/10))) for i in range(11)]
def rectangle(w,h,r):
 return sum([arc(x*(w-r),y*(h-r),r,90*i,90*(i+1)) for i,(x,y) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)])],[])
if mode=='props':
 lamp((-4,-4,7),710,(.85,.95,1),3,2)
 lamp((3,3,4),1450,(.5,.82,1),2,5)
 lamp((-4,3,0),950,(.55,1,.5),1,5)
 lamp((1,-3,-3),110,(.43,.63,1),3)
 lamp((5,-1,0),390,(1,.7,.41),1,4)
 scene.view_settings.exposure=-.54
 gold=material('brass',(1,.52,.105),.24,.82)
 foil=material('foil',(1,.74,.34),.29,.67,.1,.13)
 black=material('midnight',(.012,.023,.058),.39,.22)
 blue=material('royal',(.025,.115,.66),.26,.22)
 jade=material('jade',(.013,.5,.45),.26,.26)
 red=material('vermilion',(.84,.1,.029),.31,.1)
 ivory=material('ivory',(.98,.894,.66),.31)
 def show(obj,name,angle,size=492):
  obj.rotation_euler=Euler(tuple(map(rad,angle)))
  render(name,size,10)
  for child in obj.children_recursive:child.hide_render=True
 root=group()
 for i in [2,1,0]:
  card=group();card.parent=root;card.rotation_euler.z=rad(17*i);card.location=(-.31*i,-i*.036,-i*.068)
  extrude([black,red,black][i],rectangle(.77,1.12,.105),.047,.016,card)
  for w in [.072,.102]:
   line([(x,y,.026) for x,y in rectangle(.77-w,1.12-w,.06)],foil,.008 if w<.09 else .004,card)
  def spade(x,y,s):
   # one continuous stem and two circular lobes
   pts=[(0,.51)]+arc(-.182,0,.21,140,310)+[(-.032,-.131),(-.05,-.286),(-.141,-.399),(.141,-.399),(.05,-.286),(.032,-.131)]+arc(.182,0,.21,230,400)
   extrude(foil,[(x+s*a,y+s*b) for a,b in pts],.006,.001,card,.032)
  spade(0,-.05,1.03)
  for sign in [1,-1]:
   spade(-.526*sign,.562*sign,.225*sign)
   ops.object.text_add();letter=b.context.object;letter.parent=card;letter.location=(-.53*sign,.828*sign,.029)
   letter.data.body='A';letter.data.size=.37;letter.data.align_x='CENTER';letter.data.align_y='CENTER'
   letter.rotation_euler.z=0 if sign==1 else pi;letter.data.materials.append(foil)
   for y in [.7,.81,.92]:
    extrude(gold,[(a+.01,b+y*sign) for a,b in star(4,.044,.016)],.003,0,card,.03)
  line([(cos(i*pi/60)*.56,sin(i*pi/60)*.57,.03) for i in range(120)],gold,.008,card)
  line([(x,y,.03) for x,y in [(0,.653),(-.646,0),(0,-.653),(.646,0)]],gold,.009,card)
 show(root,'ace',(72,23,19),600)
 root=group()
 half=[(.0,-.454),(.51,-1.017),(.94,-1.017),(.988,-.949),(.64,-.21),(.58,.09),(.92,.017),(1.068,.05),(1.119,.16),(1.091,.285),(.93,.422),(.36,.64),(.30,.69)]
 # rounded game pawn profile
 pts=half+arc(0,.895,.35,-31,211)+[(-x,y) for x,y in half[:0:-1]]
 extrude(red,pts,.67,.064,root,-.1)
 show(root,'meeple',(83,-24,-25))
 root=group()
 def pawn(m):
  profile=[(0,-1.32),(.81,-1.32),(.848,-1.29),(.85,-1.19),(.815,-1.14),(.75,-1.13),(.75,-1.043),(.665,-.94),(.505,-.88),(.38,-.68),(.295,-.446),(.24,-.17),(.25,.016),(.3,.106),(.45,.173),(.467,.256),(.404,.317),(.25,.356)]+arc(0,.86,.57,-62,90)
  profile[-1]=(0,1.43)
  pts=[(r*cos(i*pi/32),r*sin(i*pi/32),z) for r,z in profile for i in range(64)]
  faces=[(a*64+i,a*64+(i+1)%64,(a+1)*64+(i+1)%64,(a+1)*64+i) for a in range(len(profile)-1) for i in range(64)]
  mesh=b.data.meshes.new('pawn');mesh.from_pydata(pts,[],faces)
  o=b.data.objects.new('pawn',mesh);scene.collection.objects.link(o)
  o.parent=root;finish(o,m)
  for f in mesh.polygons:f.use_smooth=True
  o.modifiers.new('soft','SUBSURF').render_levels=2
  for z,r in [(-1.116,.751),(.216,.465)]:
   cylinder(foil,r,.054,(0,0,z),.012).parent=root
 pawn(jade);show(root,'pawn',(-15,29,-13))
 root=group()
 cylinder(gold,1.04,.22,(0,0,0),.04,96).parent=root
 for i in range(48):
  a=i*pi/24
  p=box(foil,.028,.059,.153,.007,(1.04*cos(a),1.04*sin(a),0),2);p.parent=root;p.rotation_euler.z=a
 for r in [.98,.868,.74]:
  line([(r*cos(i*pi/60),r*sin(i*pi/60),.116) for i in range(120)],foil,.023,root)
 extrude(foil,star(4,.666,.28),.09,.02,root,.134)
 show(root,'coin',(56,32,29),320)
 root=group()
 cylinder(blue,1.29,.28,(0,0,0),.04,96).parent=root
 for i in range(10):
  a=2*pi*i/10;p=box(ivory,.367,.34,.29,.015,(1.092*cos(a),1.092*sin(a),0),2)
  p.rotation_euler.z=a;p.parent=root
 for r,m,w in [(.94,ivory,.018),(.78,foil,.02),(.718,foil,.01)]:
  line([(r*cos(i*pi/60),r*sin(i*pi/60),.144) for i in range(120)],m,w,root)
 cylinder(black,.75,.02,(0,0,.146),.006).parent=root
 extrude(foil,[(-.36,-.22),(.36,-.22),(.481,.274),(.21,.079),(0,.405),(-.21,.079),(-.481,.274)],.016,.006,root,.17)
 box(foil,.689,.068,.017,.005,(0,-.315,.17)).parent=root
 show(root,'chip',(35,-21,-10))
