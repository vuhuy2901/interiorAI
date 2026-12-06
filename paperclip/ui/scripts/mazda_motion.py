"""Motion metadata in the assembled model coordinate system (metres, Y up)."""
import re
import numpy as np


def annotate_motion(doc):
    for node in doc['nodes']:
        if 'mesh' not in node or not node.get('extras', {}).get('part'):
            continue
        name = node['name']
        extras = node['extras']
        if name in {'Trunk_lid', 'Trunk_lid_lining', 'Sedan_BackLo', 'Sedan_TailLi', 'Sedan_Tailli#1', 'Mazda3Logo_S', 'Skyactive_lo'} or name.startswith('Trunk_lid_'):
            extras['trunk'] = True
            extras['trunkPivot'] = [0, 1.075, 1.80]
            extras['explode'] = [0, 1.05, .85]
        bounds = [doc['accessors'][p['attributes']['POSITION']] for p in doc['meshes'][node['mesh']]['primitives']]
        center = (np.min([a['min'] for a in bounds],axis=0)+np.max([a['max'] for a in bounds],axis=0))/2
        center += node.get('translation',[0,0,0])
        door = None
        match = re.fullmatch(r'(Front|Rear)_door_[LR]',name)
        if match:
            side = 'L' if center[0] < 0 else 'R'
            door = match[1].lower()+'_'+side
            node['name'] = match[1]+'_door_'+side
        lining = re.fullmatch(r'(Front|Rear)_door_lining_([LR])', name)
        if lining: door = lining[1].lower()+'_'+lining[2]
        match = re.fullmatch(r'Door_(?:glass|belt_trim|mirror|mirror_glass)_(front|rear)_([LR])',name)
        if match: door = match[1]+'_'+match[2]
        match = re.match(r'(Front|Rear)_(?:door|window|speaker).*?_(-1|1)(?:_\d+)?$',name)
        if match: door = match[1].lower()+'_'+('L' if match[2]=='-1' else 'R')
        if door:
            side = -1 if door.endswith('L') else 1
            front = door.startswith('front')
            extras['door'] = door
            extras['hinge'] = [side*(.79 if front else .835),.65,-.82 if front else .23]
            extras['openSign'] = side
            extras['explode'][0] = side * abs(extras['explode'][0])
        match = re.fullmatch(r'(Tire|Rim)_(front|rear)_([LR])',name)
        brake = name.startswith('Brake_')
        if match or brake:
            front = match[2]=='front' if match else center[2]<0
            side = (-1 if match[3]=='L' else 1) if match else (-1 if center[0]<0 else 1)
            extras['wheel'] = ('front' if front else 'rear')+'_'+('L' if side<0 else 'R')
            extras['wheelPivot'] = [side*.766,.32,-1.356 if front else 1.324]
            extras['wheelRoll'] = not brake


def fit_door_linings(doc, binary):
    """Use each original inner door surface as a full-outline upholstered shell."""
    from copy import deepcopy
    dark_index=len(doc['materials'])
    doc['materials'].append({'name':'Door_inner_structure_charcoal','doubleSided':False,
        'pbrMetallicRoughness':{'baseColorFactor':[.014,.018,.022,1],'roughnessFactor':.83,'metallicFactor':0}})
    lining_index=len(doc['materials'])
    doc['materials'].append({'name':'Door_full_moulded_trim','doubleSided':True,
        'pbrMetallicRoughness':{'baseColorFactor':[.023,.028,.034,1],'roughnessFactor':.72,'metallicFactor':0}})
    def read(index):
        a=doc['accessors'][index];v=doc['bufferViews'][a['bufferView']]
        dtype={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]
        width={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']];item=np.dtype(dtype).itemsize
        return np.ndarray((a['count'],width),dtype=dtype,buffer=binary,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',width*item),item)).copy()
    def register(array):
        values=np.asarray(array,dtype='<f4');payload=values.tobytes();binary.extend(b'\0'*(-len(binary)%4))
        vi=len(doc['bufferViews']);doc['bufferViews'].append({'buffer':0,'byteOffset':len(binary),'byteLength':len(payload),'target':34962});binary.extend(payload)
        ai=len(doc['accessors']);doc['accessors'].append({'bufferView':vi,'componentType':5126,'count':len(values),'type':'VEC3','min':values.min(axis=0).tolist(),'max':values.max(axis=0).tolist()});return ai
    for node in list(doc['nodes']):
        trunk = node.get('name') == 'Trunk_lid'
        if not trunk and not re.fullmatch(r'(Front|Rear)_door_[LR]',node.get('name','')):continue
        lining=[];side=0
        for primitive in doc['meshes'][node['mesh']]['primitives']:
            color=doc['materials'][primitive['material']].get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])
            # OpenSKP's pale blue-gray reverse face; never recolor exterior red paint.
            if not(color[2]>color[0]*1.3 and color[1]>color[0]):continue
            p=deepcopy(primitive);positions=read(p['attributes']['POSITION']);side=-1 if positions[:,0].mean()<0 else 1
            low=positions.min(axis=0);span=np.maximum(positions.max(axis=0)-low,.001)
            yz=(positions[:,1:]-low[1:])/span[1:]
            sculpt=np.maximum(0,np.sin(np.pi*yz[:,0])*np.sin(np.pi*yz[:,1]))**.6
            if trunk:
                positions += read(p['attributes']['NORMAL']) * .008
            else:
                positions[:,0]-=side*(.012+.075*sculpt)
            triangles=read(p['indices']).reshape(-1,3)
            edges=positions[triangles];fn=np.cross(edges[:,1]-edges[:,0],edges[:,2]-edges[:,0])
            normals=np.zeros_like(positions)
            for k in range(3):np.add.at(normals,triangles[:,k],fn)
            length=np.linalg.norm(normals,axis=1);valid=length>1e-12
            normals[valid]/=length[valid,None]
            if (~valid).any():normals[~valid]=read(p['attributes']['NORMAL'])[~valid]
            p['attributes']['POSITION']=register(positions);p['attributes']['NORMAL']=register(normals)
            p['material']=lining_index;lining.append(p);primitive['material']=dark_index
        if not lining:raise ValueError('Missing source inner door surface: '+node['name'])
        tag=node['name'].split('_')[0];name='Trunk_lid_lining' if trunk else tag+'_door_lining_'+('L' if side<0 else 'R')
        mi=len(doc['meshes']);doc['meshes'].append({'name':name,'primitives':lining})
        doc['scenes'][0]['nodes'].append(len(doc['nodes']))
        doc['nodes'].append({'name':name,'mesh':mi,'extras':{'part':True,'category':'Cabin','explode':[side*1.32,.37,-.22 if tag=='Front' else .37],'fittedToSourceLid' if trunk else 'fittedToSourceDoor':True}})
