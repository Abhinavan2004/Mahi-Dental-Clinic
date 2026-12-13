"""Regenerate the original educational dental meshes using Blender 4.x in background mode."""
import math
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector
from math import sin, cos, exp, pi, sqrt

OUT = Path(__file__).resolve().parents[2] / 'public' / 'models'
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def material(name, rgba, rough=.28):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgba,1)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*rgba,1)
    bs.inputs['Roughness'].default_value=rough
    return m

enamel=material('Enamel',(.84,.86,.95))
cement=material('Cementum',(.78,.74,.74),.42)
dentin=material('Dentin',(.82,.55,.26),.4)
pulp=material('Pulp',(.65,.13,.23),.48)
nerve=material('Neurovascular tissue',(.94,.58,.18),.4)
gingiva=material('Gingiva',(.62,.24,.33),.32)
bone=material('Alveolar bone',(.86,.72,.58),.48)

def mesh(name, verts, faces, mat, smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    me.materials.append(mat)
    if smooth:
        for f in me.polygons: f.use_smooth=True
    # Fix winding on closed bodies to support realistic lighting on both sides.
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces)); bm.to_mesh(me); bm.free()
    return ob

def ring_mesh(name,rings,mat):
    n=len(rings[0]); pts=[p for ring in rings for p in ring]; faces=[tuple(reversed(range(n)))]
    for i in range(len(rings)-1):
        for j in range(n):
            a=i*n+j;b=i*n+(j+1)%n
            faces.append((a,b,b+n,a+n))
    faces.append(tuple(range((len(rings)-1)*n,len(rings)*n)))
    return mesh(name,pts,faces,mat)

def section(ob, slice_y=-.13):
    bm=bmesh.new();bm.from_mesh(ob.data)
    cut=bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=1e-5,
         plane_co=(0,slice_y,0),plane_no=(0,1,0),clear_inner=True)
    cut_edges=[e for e in cut['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and e.is_boundary]
    fs=bmesh.ops.holes_fill(bm,edges=cut_edges).get('faces',[])
    for f in fs:f.smooth=False
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    me=bpy.data.meshes.new('Section_'+ob.name);bm.to_mesh(me);bm.free()
    me.materials.append(ob.data.materials[0])
    o=bpy.data.objects.new('Section_'+ob.name,me);bpy.context.collection.objects.link(o)
    # The dentin lies immediately inside the enamel at the cut face.
    if ob.name=='Crown':
        dvs=[]; dfs=[]
        for face in me.polygons:
            if all(abs(me.vertices[v].co.y-slice_y)<.0003 for v in face.vertices):
                ni=len(dvs)
                for v in face.vertices:
                    p=me.vertices[v].co
                    dvs.append((p.x*.88,slice_y-.003, .08 + (p.z-.08)*.85))
                dfs.append((ni,ni+1,ni+2))
        if dfs: mesh('Section_Dentin',dvs,dfs,dentin,False)

def ribbon(name,pts,widths,mat,y):
    verts=[];faces=[]
    for i,(x,z) in enumerate(pts):
        a=pts[max(0,i-1)];b=pts[min(len(pts)-1,i+1)]
        dx=b[0]-a[0];dz=b[1]-a[1];l=max(.0001,sqrt(dx*dx+dz*dz)); w=widths[i]
        verts.extend([(x-dz/l*w,y,z+dx/l*w),(x+dz/l*w,y,z-dx/l*w)])
        if i:faces.append((i*2-2,i*2-1,i*2+1,i*2))
    return mesh(name,verts,faces,mat,False)

def tooth(model):
    kind={'lower-first-molar':'molar','lower-molar':'molar','lower-wisdom':'wisdom','single-premolar':'premolar'}.get(model,model)
    n=64
    molar=kind in ('molar','wisdom')
    posterior=molar or kind=='premolar'
    rx={'molar':.81,'wisdom':.74,'premolar':.61,'incisor':.60,'canine':.52}[kind]
    ry={'molar':.71,'wisdom':.70,'premolar':.60,'incisor':.37,'canine':.42}[kind]
    h={'molar':.91,'wisdom':.85,'premolar':1.01,'incisor':1.15,'canine':1.21}[kind]
    def xy(t,scale):
        m=2.85 if molar else (2.65 if kind=='incisor' else 2.2)
        a=cos(t);b=sin(t)
        return ((1 if a>=0 else -1)*abs(a)**(2/m)*rx*scale*(1+.032*sin(3*t+.6)),
                (1 if b>=0 else -1)*abs(b)**(2/m)*ry*scale*(1+.028*cos(3*t)))
    def morph(t,r):
        x,y=xy(t,r)
        if molar:
            peaks=[(-.47,-.43,.44),(.48,-.4,.43),(-.4,.43,.39),(.4,.4,.40)]
            if model=='lower-first-molar':
                peaks=[(-.56,-.38,.36),(.02,-.45,.31),(.59,-.33,.28),(-.42,.42,.43),(.39,.46,.43)]
            height=sum(a*exp(-((x/ rx-u)**2*5.0+(y/ry-v)**2*4.5)) for u,v,a in peaks)
            # A shallow developmental groove separates the four bulbous cusps.
            return h*(.765+height - .046*exp(-((x/rx+.065*sin(6*y))/.105)**2)*exp(-(y/ry/.76)**6))
        if kind=='premolar':
            return h*(.77+.34*exp(-((x/rx)**2*3+(y/ry+.4)**2*5))+.27*exp(-((x/rx)**2*3+(y/ry-.38)**2*8)))
        if kind=='canine': return h*(.77+.28*exp(-((x/rx+.03)**2*3+(y/ry+.2)**2*1.9)))
        return h*(.94+.055*cos(2.6*x/rx)-.045*(y/ry)**2+.021*cos(x/rx*8))
    neck=[xy(j*2*pi/n,.74) for j in range(n)]
    rings=[]
    # Soft transition from the narrower cervical margin to the equator.
    crown_profiles=[(.0,.74),(.045,.78),(.13,.85),(.28,.925),(.49,.99),(.62,1.015),(.70,1.005)]
    for z,s in crown_profiles:
        row=[]
        for j in range(n):
            t=2*pi*j/n
            s1=s
            if kind in ('incisor','canine'): s1=s*(.90+.15*z/h)
            x,y=xy(t,s1)
            if kind=='incisor': y*=max(.45,1-z*.53)
            row.append((x,y, z*h+.028*cos(t*2+.3)*(1-z)))
        rings.append(row)
    for r in [ .985,.95,.89,.8,.7,.58,.46,.34,.22,.11,.012]:
        row=[]
        for j in range(n):
            t=2*pi*j/n;x,y=xy(t,r)
            if kind=='incisor': y*=.49
            end=morph(t,r)
            blend=min(1,(1.007-r)/.13)**.58
            row.append((x,y,h*.70*(1-blend)+end*blend))
        rings.append(row)
    crown=ring_mesh('Crown',rings,enamel)
    # Independent tapered curves merge into one contiguous root body.
    def root_ellipse(xr,yr,angle):
        return xr*cos(angle),yr*sin(angle)
    if model.startswith('lower-'):
        tips=[(-.52,.02,-1.62),(.55,-.04,-1.50)]
    elif molar:
        tips=[(-.62,-.19,-1.62),(.65,-.22,-1.42),(.11,.56,-1.78)]
    elif model=='premolar':
        tips=[(-.20,-.25,-1.57),(.14,.36,-1.48)]
    else: tips=[(.11,.13,-1.85 if kind=='canine' else -1.55)]
    roots=[]
    base_rad=(rx*.97,ry*.99) if len(tips)==1 else (rx*(.53 if molar else .67),ry*.57)
    if model.startswith('lower-'): base_rad=(rx*.53,ry*.83)
    if len(tips)==1: base_rad=(rx*.72,ry*.76)
    for k,(tx,ty,tz) in enumerate(tips):
        rows=[]
        for i in range(31):
            u=i/30;z=.015+(tz-.015)*u
            px=tx*(.29+.63*u+.08*u*u)+.059*sin(pi*1.85*u+k)*u
            py=ty*(.32+.68*u)+.07*sin(pi*u)*cos(k)
            w=((1-u)**.57)*(.98-.11*u)+.009
            row=[]
            for j in range(32):
                t=2*pi*j/32
                x,y=root_ellipse(base_rad[0]*w,base_rad[1]*w,t)
                row.append((x+px,y+py,z))
            rows.append(row)
        roots.append(ring_mesh('RootPart',rows,cement))
    rows=[]
    for z,s in [(.055,.735),(.015,.755),(-.13,.749),(-.27,.70),(-.39,.58),(-.53,.43),(-.61,.17)]:
        rows.append([(*xy(2*pi*j/n,s*(.9 if kind in ('incisor','canine') else 1)), z) for j in range(n)])
    roots.append(ring_mesh('RootTrunk',rows,cement))
    bpy.ops.object.select_all(action='DESELECT')
    for o in roots:o.select_set(True)
    bpy.context.view_layer.objects.active=roots[-1];bpy.ops.object.join()
    root=bpy.context.object;root.name='Root';root.data.remesh_voxel_size=.034
    bpy.ops.object.voxel_remesh()
    mod=root.modifiers.new('Blend the furcation','SMOOTH');mod.factor=.7;mod.iterations=3
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=root.modifiers.new('Web topology','DECIMATE');mod.ratio=.31
    bpy.ops.object.modifier_apply(modifier=mod.name)
    for f in root.data.polygons:f.use_smooth=True
    section(crown);section(root)
    # These diagrammatic lumens and vessels occupy the longitudinal section plane.
    if posterior:
        outline=[(-.035,-.32),(-.16,-.09),(-.29,.33),(-.34,.60),(-.23,.51),(-.13,.37),(.01,.35),(.15,.41),(.28,.57),(.27,.35),(.15,.11),(.075,-.20)]
    else:
        outline=[(-.052,-.38),(-.12,.04),(-.17,.44),(-.13,.74),(-.05,.54),(.07,.56),(.145,.71),(.15,.4),(.10,.04),(.04,-.38)]
    mesh('Section_Pulp',[(x,-.141,z) for x,z in outline],[tuple(range(len(outline)))],pulp,False)
    for k,(tx,ty,tz) in enumerate(tips[:2] if molar else tips):
        pts=[(0,.26)]
        for i in range(1,21):
            u=i/20
            pts.append((tx*(.04+.88*u**1.27)+.025*sin(pi*u*2+k)*u,.26+(tz*.91-.26)*u))
        ribbon('Section_Canal'+str(k),pts,[.048*(1-i/21)**.7+.004 for i in range(21)],pulp,-.143)
        ribbon('Section_Nerve'+str(k),pts,[.014*(1-i/21)+.002 for i in range(21)],nerve,-.145)

def arch_pos(t):
    return 3.24*sin(t), 3.32*cos(t)-1.04*(sqrt(t*t+.18**2)-.18)-.42

def arch():
    for isbone in (False,True):
        rings=[]
        for i in range(145):
            t=(i/144*2-1)*1.66
            x,z=arch_pos(t)
            dx=3.24*cos(t); dz=-3.32*sin(t)-1.04*t/sqrt(t*t+.18**2)
            length=sqrt(dx*dx+dz*dz);nx=-dz/length;nz=dx/length
            # Rounded end caps behind the wisdom teeth. Gentle interdental scalloping.
            tip=min(1,max(.06,(1.665-abs(t))/.075))**.38
            scallop=.055*cos(abs(t)*32)
            radius=(.418+.137*abs(t))*(.91 if isbone else 1)*tip
            row=[]
            for j in range(22):
                a=j/22*2*pi
                hh=-.891+.805*sin(a) if isbone else -.269+.403*sin(a)
                hh+=scallop*(.5+.5*sin(a))
                xx=x+radius*cos(a)*nx;zz=z+radius*cos(a)*nz
                row.append((xx,-zz,hh))
            rings.append(row)
        ring_mesh('Bone' if isbone else 'Gums',rings,bone if isbone else gingiva)

def export(label):
    bpy.ops.export_scene.gltf(filepath=str(OUT/(label+'.glb')),export_format='GLB',export_tangents=False,
                              export_texcoords=False,export_materials='EXPORT',export_yup=True,
                              export_cameras=False,export_lights=False,export_extras=False)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete()
for kind in ('molar','premolar','incisor','canine','wisdom','lower-first-molar','lower-molar','lower-wisdom','single-premolar'):
    tooth(kind);export(kind)
arch();export('arch')
