"""Build the two wheel-thrown silhouettes and the two pulled handles.
With an empty Blender session, run
    blender --background --factory-startup --python art/kiln.py
Running inside Blender with run_name="inspect" only checks in-memory BMeshes.
"""
import bpy
import bmesh
from math import pi, tau, sin, cos, exp
from mathutils import Vector
from mathutils.geometry import interpolate_bezier
from pathlib import Path

HERE=Path(__file__).resolve().parent
N=40
# radius and height (mm); last value is the painted row on the wrap.
L=[
    (0,4,498),(34,4,493),(47,4,486),(51,3.8,484),(54,.7,481),
    (56,0,480),(67,0,476),(71,1.5,474),(72,4,471),(72,10,461),
    (73,13,455),(81,16,441),(86,19,431),(92,25,413),(99,36,386),
    (104,55,343),(109,76,293),(111.5,95,249),(112,113,207),
    (111,132,165),(110,145,135),(109,158,105),(108,170,79),
    (108.5,180,60),(107.5,185,54),(104,188,49),(100,187.5,45),
    (97,185,42),(96,180,40),(96,175,38),(98,145,34),(99.5,114,30),
    (99,95,27),(96.5,76,24),(91,55,21),(85,40,17),(77,30,14),
    (65,23,11),(52,19,9),(31,17,7),(0,17,6)
]
R=[
    (0,3.5,498),(38,3.5,493),(47,3.5,486),(50,2.7,484),(52,.6,481),
    (55,0,479),(68,0,476),(71,1,474),(73,4,471),(73,10,461),
    (74,14,455),(76,17,446),(80,20,434),(84,26,420),(89,39,392),
    (92,55,355),(96.5,76,316),(100,95,275),(102,115,235),(103,133,197),
    (103.5,145,175),(104,163,137),(106,181,99),(107.5,198,62),
    (107,204,54),(104,207.5,50),(100,208,46),(97,206.5,43),
    (95,202,40),(95,195,38),(93,171,35),(91,145,31),(90,115,28),
    (87,95,25),(83,76,22),(79,55,19),(75,40,16),(69,30,13),
    (58,23,10),(39,19,8),(0,18,6)
]

def revolved(name,profile,phase):
    verts,ball,bowl,faces,uvs=[],[],[],[],[]
    last=len(profile)-1
    height=max(v[1] for v in profile)
    for i,(r,h,row) in enumerate(profile):
        for j in range(1 if i in (0,last) else N):
            a=tau*(j/N-.5)
            v=h/height
            # The lip was pinched a little on the wheel.
            w=(.008*cos(3*a+phase+v)+.007*sin(2*a-2*v+phase)+
               .0038*cos(5*a+4*v)+.0023*sin(7*a-2*v+phase))
            dz=(1.34*sin(3*a+phase)+.77*sin(5*a+v)-.66*sin(2*a))*v*v*r/100
            rr=r*(1+w+.0027*sin(47*v+.7*sin(4*a)))
            def point(rad,z):
                return (rad*sin(a)/1000,-rad*cos(a)/1000,z/1000)
            verts.append(point(rr,h+dz))
            # The first winding covers the lower hemisphere, the returning wall
            # unfurls from the cap during opening.
            angle=pi*(i/last-.5)
            radial=91*cos(angle)*(1+w*1.35)
            z=91*(1+sin(angle))+1.15*sin(3*a+phase)*cos(angle)**2
            ball.append(point(radial,z))
            inner=i>=26
            br=rr*(.84+.26*v)
            bh=112*v+dz*.75+(21*(1-v)**3 if inner else 0)
            bowl.append(point(br,bh))
        if not i: continue
        def idx(ring,col):
            if ring==0:return 0
            if ring==last:return 1+(last-1)*N
            return 1+(ring-1)*N+col%N
        for j in range(N):
            corners=[(i-1,j),(i-1,j+1),(i,j+1),(i,j)]
            if i==1: corners.pop(0)
            if i==last: corners.pop()
            faces.append([idx(k,t) for k,t in corners])
            uvs.append([((j+.5)/N if k in [0,last] else t/N,1-profile[k][2]/704) for k,t in corners])
    return name,verts,faces,uvs,{'Ball':ball,'Bowl':bowl}

def pulled(name,side):
    if side==-1:
        spans=[[(104,143),(127,149),(165,171),(171,126)],
               [(171,126),(176,84),(143,66),(98,56)]]
    else:
        spans=[[(99,164),(142,172),(167,177),(169,137)],
               [(169,137),(172,94),(121,67),(86,59)]]
    path=[]
    for span in spans:
        points=interpolate_bezier(*(Vector((side*x,0,z)) for x,z in span),17)
        path.extend(points[1:] if path else points)
    verts,faces,uvs=[],[],[]
    n=14
    for i,p in enumerate(path):
        t=i/(len(path)-1)
        tangent=(path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized()
        normal=Vector((tangent.z,0,-tangent.x))
        r=12.4+4.9*exp(-min(1-t,t)*22)+1.15*sin(t*tau+.3)
        for j in range(n):
            angle=tau*j/n
            radial=r*(1+.04*cos(3*angle+4*t))
            v=p+normal*(radial*cos(angle))+Vector((0,radial*1.18*sin(angle)+2.5*sin(5*t),0))
            verts.append(tuple(v*.001))
            if not i: continue
            corners=[(i-1,j),(i-1,j+1),(i,j+1),(i,j)]
            faces.append([k*n+s%n for k,s in corners])
            uvs.append([(k/(len(path)-1),1-(526+172*s/n)/704) for k,s in corners])
    for offset in (0,(len(path)-1)*n):
        idx=[offset+j for j in range(n)]
        faces.append(idx if offset else idx[::-1])
        uvs.append([(.1,.09)]*n)
    return name,verts,faces,uvs,{}

def bodies():
    return [revolved("CupL",L,.48),pulled("HandleL",-1),revolved("CupR",R,3.7),pulled("HandleR",1)]

def inspect_payload(data):
    for name,verts,faces,uvs,keys in data:
        for stage,xyz in {'Wheel':verts,**keys}.items():
            mesh=bmesh.new()
            vv=[mesh.verts.new(p) for p in xyz]
            for f in faces: mesh.faces.new([vv[k] for k in f])
            mesh.normal_update()
            assert all(e.is_manifold and e.is_contiguous for e in mesh.edges)
            assert all(f.calc_area()>1e-11 for f in mesh.faces)
            volume=mesh.calc_volume(signed=True)
            assert volume>0
            print(name,stage,len(vv),'verts',len(faces),'faces',round(volume*1e6,2),'cm3')
            mesh.free()

if __name__=='inspect':
    inspect_payload(bodies())

def glaze(label,image_name):
    mat=bpy.data.materials.new(label)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    bsdf=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    bsdf.inputs["Roughness"].default_value=.60
    mat.use_backface_culling=True
    img=bpy.data.images.load(str(HERE/image_name))
    # Clear the entire saved path field, including bytes after the terminator.
    img.filepath_raw='_'*512
    img.filepath_raw='//'+image_name
    raw=(HERE/image_name).read_bytes()
    img.pack(data=raw,data_len=len(raw))
    link=nodes.new("ShaderNodeTexImage")
    link.image=img
    link.location=(-520,340)
    mat.node_tree.links.new(link.outputs['Color'],bsdf.inputs['Base Color'])
    return mat

def make(data,mat,coll):
    name,verts,faces,uvs,keys=data
    geom=bpy.data.meshes.new(name)
    geom.from_pydata(verts,[],faces)
    geom.update()
    assert not geom.validate()
    obj=bpy.data.objects.new(name,geom)
    coll.objects.link(obj)
    uv=geom.uv_layers.new()
    for poly,coords in zip(geom.polygons,uvs):
        poly.use_smooth=True
        for loop,coord in zip(poly.loop_indices,coords):
            uv.data[loop].uv=coord
    geom.materials.append(mat)
    if keys:
        obj.shape_key_add(name="Vessel")
        for stage,xyz in keys.items():
            shape=obj.shape_key_add(name=stage,from_mix=False)
            shape.value=0.0
            for v,p in zip(shape.data,xyz):
                v.co=p
    return obj

def look(obj,p):
    obj.rotation_euler=(Vector(p)-obj.location).to_track_quat('-Z','Y').to_euler()

def stage(sc):
    import sys
    studio=bpy.data.collections.new("Studio")
    sc.collection.children.link(studio)
    def create(data,at):
        obj=bpy.data.objects.new(data.name,data)
        studio.objects.link(obj)
        obj.location=at
        return obj
    cam=create(bpy.data.cameras.new("Portrait"),(0,-1.23,.59))
    cam.data.lens=64
    look(cam,(0,0,.088))
    sc.camera=cam
    mesh=bpy.data.meshes.new("Surface")
    mesh.from_pydata([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[],[(0,1,2,3)])
    ground=create(mesh,(0,0,-.00015))
    mat=bpy.data.materials.new("Midnight")
    mat.use_nodes=True
    bsdf=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value=(.025,.055,.11,1)
    bsdf.inputs['Roughness'].default_value=1
    mesh.materials.append(mat)
    for name,p,w,size,col in [
        ("Golden",(-.4,-.54,.84),14,.64,(1,.82,.59)),
        ("Sky",(.54,-.54,.48),7,.54,(.7,.83,1)),
        ("Halo",(.1,.45,.45),17,.37,(1,.72,.44))]:
        lamp=create(bpy.data.lights.new(name,'AREA'),p)
        lamp.data.energy=w
        lamp.data.size=size
        lamp.data.color=col
        look(lamp,(0,0,.09))
    world=bpy.data.worlds.new("Velvet")
    sc.world=world
    world.color=(.35,.31,.28)
    sc.render.engine="CYCLES"
    sc.cycles.samples=6
    sc.cycles.max_bounces=4
    sc.cycles.use_denoising=True
    sc.render.resolution_x=1200
    sc.render.resolution_y=720
    sc.render.resolution_percentage=100
    for key in dir(sc.render):
        if key.startswith('use_stamp_'):
            setattr(sc.render,key,False)
    sc.render.filepath="//study.png"
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.overlay.show_overlays=False
            view.region_3d.view_perspective='CAMERA'
            view.shading.color_type='TEXTURE'
    # Factory Shading workspace stores a personal File Browser path by default.
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type=='FILE_BROWSER' and space.params:
                    space.params.directory=b'_'*512
                    space.params.directory=b'//'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'cups.blend'))
    if '--study' in sys.argv:
        bpy.ops.render.render(write_still=True)

def build():
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError("Run in a fresh background session with --factory-startup.")
    data=bodies()
    inspect_payload(data)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    mats={'L':glaze('Aurore','soleil.png'),'R':glaze('Vespérale','lune.png')}
    objects=[]
    for side in ['L','R']:
        coll=bpy.data.collections.new(mats[side].name)
        sc.collection.children.link(coll)
        for payload in data:
            if payload[0][-1]==side:
                objects.append(make(payload,mats[side],coll))
    bpy.ops.export_scene.gltf(
        filepath=str(HERE.parent/'public'/'cups.glb'),export_format='GLB',export_image_format='JPEG',
        export_jpeg_quality=92,export_yup=True,export_morph=True,export_morph_normal=True,
        export_animations=False,export_extras=False,export_cameras=False,export_lights=False)
    for obj in objects:
        obj.location.x=-.14 if obj.name.endswith('L') else .14
    bpy.context.view_layer.objects.active=objects[0]
    objects[0].select_set(True)
    stage(sc)

if __name__=='__main__':
    build()




