"""Bake and separate the user supplied chassis while retaining its UV/materials."""
from collections import Counter
from pathlib import Path
import numpy as np
import trimesh


def connected_faces(mesh):
    # Weld by position only for connectivity, but retain the original UV vertices.
    _, ids = np.unique(np.round(mesh.vertices, 5), axis=0, return_inverse=True)
    parent = np.arange(ids.max() + 1)
    def root(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    for a,b,c in ids[mesh.faces]:
        ra = root(a)
        parent[root(b)] = ra
        parent[root(c)] = ra
    labels = np.array([root(a) for a in ids[mesh.faces[:,0]]])
    groups = [np.flatnonzero(labels == k) for k in np.unique(labels)]
    large = [g for g in groups if len(g) >= 12]
    small = [g for g in groups if len(g) < 12]
    if small:
        large.append(np.concatenate(small))
    return large


def prepare_chassis(source, output):
    scene = trimesh.load(source, force='scene')
    result = trimesh.Scene()
    # Source wheel centers: X=-155 and +138, Z=-116 and +34.
    # Fit to Mazda source wheelbase 2.68 m and track 1.53 m; retain source detail.
    transform = np.array([[0,0,-.0102,-.419],[0,.0088,0,-.482], [.00915,0,0,.062],[0,0,0,1]])
    labels = {
        'Fadongji': ('Engine', 'Powertrain'), 'BianSuQi': ('Gearbox','Powertrain'),
        'SanReQi': ('Radiator','Powertrain'), 'ChuanDongZhou': ('Drivetrain','Powertrain'),
        'OilTank': ('Fuel_tank','Chassis_Suspension'), 'PaiQiGuan': ('Exhaust','Chassis_Suspension'),
        'XuanguaXitong': ('Suspension','Chassis_Suspension'), 'ShaChe': ('Brake','Wheels_Brakes'),
        'Zhaungxiang': ('Steering_rack','Chassis_Suspension'), 'DiPan': ('Chassis_frame','Chassis_Suspension'),
    }
    counts=Counter(); metadata={}
    for node in scene.graph.nodes_geometry:
        prefix=node.split('_')[0]
        if prefix not in labels: continue  # Keep original Mazda wheels.
        matrix, geometry=scene.graph[node]
        mesh=scene.geometry[geometry].copy()
        mesh.apply_transform(transform @ matrix)
        name, category=labels[prefix]
        if prefix == 'PaiQiGuan':
            # The generic donor's wide rear silencers protruded beyond the curved
            # Mazda bumper. Shorten only the run aft of Z=1.5 m, continuously.
            vertices = mesh.vertices.copy()
            vertices[:, 2] = np.where(vertices[:, 2] > 1.5,
                                      1.5 + (vertices[:, 2] - 1.5) * .60,
                                      vertices[:, 2])
            mesh.vertices = vertices
        elif prefix == 'DiPan':
            # Keep the original axle area; tuck the rear apron inside the bumper.
            vertices = mesh.vertices.copy()
            vertices[:, 2] = np.where(vertices[:, 2] > 1.65,
                                      1.65 + (vertices[:, 2] - 1.65) * .68,
                                      vertices[:, 2])
            mesh.vertices = vertices
        if prefix=='Zhaungxiang':
            # Donor includes its own wheel/column; keep only steering rack below dash.
            mesh=mesh.submesh([np.flatnonzero(mesh.triangles_center[:,1]<.72)],append=True,repair=False)
        for indices in connected_faces(mesh):
            part=mesh.submesh([indices],append=True,repair=False)
            counts[name]+=1; key=f'{name}_{counts[name]:03d}'
            center=part.bounds.mean(axis=0)
            if name=='Engine':
                # Expand each shell/accessory relative to the engine center and stagger layers.
                delta=center-np.array([0,.58,-1.57]); i=counts[name]
                explode=[float(delta[0]*3.1), float(1.10+delta[1]*3.2+(i%3)*.08),float(-1.0+delta[2]*3.2)]
            elif category=='Powertrain':
                explode=[float(center[0]*1.1), .65+counts[name]*.045,float(-.6+center[2]*.4)]
            elif category=='Wheels_Brakes':
                explode=[float(np.sign(center[0])*1.0+center[0]*.15),-.1,float(center[2]*.24)]
            else:
                explode=[float(center[0]*.9),-.44-float((counts[name]%4)*.04),float(center[2]*.24)]
            result.add_geometry(part,node_name=key,geom_name=key)
            metadata[key]={'part':True,'category':category,'explode':explode,'referenceMechanics':True,'sourceComponent':node}
    output.write_bytes(trimesh.exchange.gltf.export_glb(result))
    return metadata, dict(counts)
