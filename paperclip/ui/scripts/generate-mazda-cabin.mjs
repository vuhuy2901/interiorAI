/** Detailed cabin supplement for Mazda+3.skp. Pass an optional custom artwork directory after the output path. */
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// GLTFExporter uses the browser FileReader API when writing GLB buffers.
if (!globalThis.FileReader) globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then((value) => { this.result = value; this.onloadend?.() }) }
}

const root = new THREE.Group()
root.name = 'Detailed_Mazda_Cabin'
root.userData = {
  title: 'Mazda 3 Sedan 2020 — illustrative teardown',
  scale: '1 unit = 1 metre',
  note: 'Original visualization mesh; not OEM CAD or a service/repair reference.',
}

const mats = {
  upholstery: new THREE.MeshStandardMaterial({ color: 0x171a1f, roughness: .55, side: THREE.DoubleSide }),
  leatherInset: new THREE.MeshStandardMaterial({ color: 0x22272d, roughness: .8 }),
  stitching: new THREE.MeshStandardMaterial({ color: 0x787b7d, roughness: .88 }),
  belt: new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: .85 }),
  red: new THREE.MeshPhysicalMaterial({ color: 0x830c24, metalness: .58, roughness: .24, clearcoat: 1, clearcoatRoughness: .1, side: THREE.DoubleSide }),
  redDark: new THREE.MeshPhysicalMaterial({ color: 0x650c20, metalness: .63, roughness: .27, clearcoat: .95, side: THREE.DoubleSide }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x19232e, metalness: .12, roughness: .1, transparent: true, opacity: .67, side: THREE.DoubleSide, depthWrite: false }),
  lamp: new THREE.MeshStandardMaterial({ color: 0xd9edff, emissive: 0x88b5dd, emissiveIntensity: .35, roughness: .16, metalness: .1, side: THREE.DoubleSide }),
  tail: new THREE.MeshStandardMaterial({ color: 0xd30c2b, emissive: 0x9c0924, emissiveIntensity: .38, roughness: .2, side: THREE.DoubleSide }),
  dark: new THREE.MeshStandardMaterial({ color: 0x161b21, metalness: .32, roughness: .48, side: THREE.DoubleSide }),
  tire: new THREE.MeshStandardMaterial({ color: 0x101316, roughness: .83, side: THREE.DoubleSide }),
  grille: new THREE.MeshStandardMaterial({ color: 0x080b10, metalness: .22, roughness: .61, side: THREE.DoubleSide }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xb8c4cb, metalness: .91, roughness: .17, side: THREE.DoubleSide }),
  silver: new THREE.MeshStandardMaterial({ color: 0x6e7e88, metalness: .78, roughness: .29, side: THREE.DoubleSide }),
  steel: new THREE.MeshStandardMaterial({ color: 0x39454c, metalness: .76, roughness: .34, side: THREE.DoubleSide }),
  blackTrim: new THREE.MeshStandardMaterial({ color: 0x090d12, roughness: .39, side: THREE.DoubleSide }),
}

function add(name, category, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], explode = null) {
  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = name
  mesh.position.set(...pos)
  mesh.rotation.set(...rot)
  mesh.userData = { category, part: true, explode: explode || defaultExplode(category, pos) }
  root.add(mesh)
  return mesh
}
function defaultExplode(cat, p) {
  const side = p[0] < -.04 ? -1 : p[0] > .04 ? 1 : 0
  const fore = p[2] < -.2 ? -1 : p[2] > .2 ? 1 : 0
  const bases = {
    Body: [side * .85, .28, fore * .42],
    Glass_Lights: [side * 1.22, .85, fore * .65],
    Wheels_Brakes: [side * 1.22, -.14, fore * .28],
    Cabin: [side * .45, 1.18, fore * .22],
    Powertrain: [side * .25, .9, -1.35],
    Chassis_Suspension: [side * .47, -.72, fore * .36],
  }
  return bases[cat] || [side, .5, fore]
}
function cyl(n, c, r1, r2, h, pos, mat, rot = [0, 0, 0], exp) { return add(n, c, new THREE.CylinderGeometry(r1, r2, h, 18), mat, pos, rot, exp) }
function ball(n, c, size, pos, mat, exp) { return add(n, c, new THREE.SphereGeometry(1, 14, 10), mat, pos, [0, 0, 0], exp).scale.set(...size) }
function tube(n, c, pts, r, mat, exp) {
  return add(n, c, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), Math.max(12, pts.length * 5), r, 7, false), mat, [0, 0, 0], [0, 0, 0], exp)
}
function plane3(n, c, points, mat, exp) {
  const vertices = new Float32Array(points.flat())
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3))
  geo.setIndex(points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2])
  geo.computeVertexNormals()
  return add(n, c, geo, mat, [0, 0, 0], [0, 0, 0], exp)
}
function sculptedPanel(n, c, columns, rows, sample, mat, exp) {
  const verts = [], indices = []
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) verts.push(...sample(i / columns, j / rows))
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const a = j * (columns + 1) + i, b = a + 1, c0 = a + columns + 1, d = c0 + 1
    indices.push(a, c0, b, b, c0, d)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return add(n, c, geo, mat, [0,0,0], [0,0,0], exp)
}
function rounded(name, size, radius, pos, mat, rot, exp) {
  return add(name,'Cabin',new RoundedBoxGeometry(...size,5,radius),mat,pos,rot,exp)
}
rounded('Cabin_carpet',[1.36,.055,2.36],.024,[0,.335,.09],mats.belt,[0,0,0],[0,.45,0])
sculptedPanel('Dashboard_skin','Cabin',34,23,(u,v) => {
  const t=u*2-1, x=t*.675, y=.75+.20*Math.sin(v*Math.PI*.63)+.028*(1-t*t)
  return [x,y,-.755-.293*v+.055*t*t]
},mats.upholstery,[0,1.09,-.63])
sculptedPanel('Dashboard_lower','Cabin',34,18,(u,v) => {
  const t=u*2-1
  return [t*.675,.61+.147*v+.028*(1-t*t),-.84+.087*v+.055*t*t]
},mats.upholstery,[0,1.09,-.63])
tube('Dashboard_trim','Cabin',[[-.72,.843,-.82],[-.32,.843,-.872],[.27,.83,-.884],[.72,.835,-.82]],.017,mats.silver,[0,1.17,-.63])
rounded('Instrument_binnacle',[.325,.103,.125],.043,[-.368,.947,-.89],mats.blackTrim,[.05,0,0],[-.33,1.29,-.48])
rounded('Legacy_display',[.239,.066,.024],.011,[.046,.994,-.925],mats.blackTrim,[-.15,-.04,0],[.06,1.32,-.54])
rounded('Center_console',[.212,.159,.91],.06,[0,.591,-.17],mats.upholstery,[0,0,0],[0,.91,-.12])
rounded('Gear_selector',[.065,.094,.066],.025,[0,.702,-.42],mats.blackTrim,[-.18,0,0],[0,1.12,-.22])
cyl('Infotainment_dial','Cabin',.026,.032,.016,[0,.678,-.202],mats.silver,[0,0,0],[0,1.16,-.05])
rounded('Rear_bench_cushion',[1.322,.143,.415],.066,[0,.618,.744],mats.upholstery,[.08,0,0],[0,1.17,.43])
rounded('Rear_bench_backrest',[1.34,.428,.162],.074,[0,.816,.984],mats.upholstery,[.19,0,0],[0,1.37,.62])
for (const x of [-.442,0,.442]) {
  const suffix=x<0?'L':x>0?'R':'center'
  rounded('Rear_headrest_'+suffix,[x===0?.195:.246,.129,.109],.052,[x,1.065,.995],mats.leatherInset,[.17,0,0],[x,1.59,.74])
  const cushion = rounded('Rear_cushion_panel_'+suffix,[.416,.092,.36],.043,[x,.669,.738],mats.leatherInset,[.08,0,0],[x*.86,1.25,.49])
  const backrest = rounded('Rear_backrest_panel_'+suffix,[.416,.326,.116],.055,[x,.827,.928],mats.leatherInset,[.19,0,0],[x*.86,1.43,.61])
  for (const pad of [cushion,backrest]) {
    const vertices=pad.geometry.getAttribute('position')
    for (let i=0;i<vertices.count;i++) {
      const sideRise = (vertices.getX(i)/.208)**4
      if (pad === cushion) vertices.setY(i,vertices.getY(i)+.018*sideRise)
      else vertices.setZ(i,vertices.getZ(i)-.022*sideRise)
    }
    pad.geometry.computeVertexNormals()
  }
  tube('Rear_upholstery_seam_'+suffix,'Cabin',[[x-.15,.727,.614],[x,.724,.602],[x+.15,.727,.614]],.002,mats.stitching,[x*.86,1.25,.49])
}
function decodeGlb(bytes) {
  if (bytes.toString('utf8', 0, 4) !== 'glTF') throw new Error('Invalid GLB source')
  let cursor = 12, json, bin
  while (cursor < bytes.length) {
    const length = bytes.readUInt32LE(cursor), type = bytes.toString('utf8', cursor + 4, cursor + 8)
    const payload = bytes.subarray(cursor + 8, cursor + 8 + length)
    if (type === 'JSON') json = JSON.parse(payload.toString('utf8'))
    if (type === 'BIN\0') bin = payload
    cursor += 8 + length
  }
  if (!json || !bin) throw new Error('Incomplete GLB source')
  return { json, bin }
}
function encodeGlb(json, bin) {
  const payload = Buffer.from(JSON.stringify(json))
  const jsonPad = (4 - payload.length % 4) % 4, binPad = (4 - bin.length % 4) % 4
  const total = 12 + 8 + payload.length + jsonPad + 8 + bin.length + binPad
  const result = Buffer.alloc(total)
  result.write('glTF', 0); result.writeUInt32LE(2, 4); result.writeUInt32LE(total, 8)
  let at = 12
  result.writeUInt32LE(payload.length + jsonPad, at); result.write('JSON', at + 4); at += 8
  payload.copy(result, at); result.fill(0x20, at + payload.length, at + payload.length + jsonPad); at += payload.length + jsonPad
  result.writeUInt32LE(bin.length + binPad, at); result.write('BIN\0', at + 4); at += 8
  bin.copy(result, at)
  return result
}
function mergeGlb(baseBytes, referenceBytes, attach) {
  const base = decodeGlb(baseBytes), donor = decodeGlb(referenceBytes)
  const a = base.json, b = donor.json
  const offsets = Object.fromEntries(['bufferViews','accessors','materials','textures','images','samplers','meshes','nodes'].map(key => [key, (a[key] || []).length]))
  const clone = value => structuredClone(value)
  const moveTextureIndices = value => {
    if (!value || typeof value !== 'object') return
    for (const [key, child] of Object.entries(value)) {
      if (key.toLowerCase().endsWith('texture') && typeof child?.index === 'number') child.index += offsets.textures
      moveTextureIndices(child)
    }
  }
  for (const key of ['bufferViews','accessors','materials','textures','images','samplers','meshes']) a[key] ||= []
  for (const item of b.bufferViews || []) {
    const v = clone(item); v.buffer = 0; v.byteOffset = (v.byteOffset || 0) + base.bin.length; a.bufferViews.push(v)
  }
  for (const item of b.accessors || []) {
    const v = clone(item)
    if (v.bufferView !== undefined) v.bufferView += offsets.bufferViews
    if (v.sparse) {
      v.sparse.indices.bufferView += offsets.bufferViews
      v.sparse.values.bufferView += offsets.bufferViews
    }
    a.accessors.push(v)
  }
  for (const item of b.images || []) {
    const v = clone(item); if (v.bufferView !== undefined) v.bufferView += offsets.bufferViews; a.images.push(v)
  }
  for (const item of b.samplers || []) a.samplers.push(clone(item))
  for (const item of b.textures || []) {
    const v = clone(item)
    if (v.source !== undefined) v.source += offsets.images
    if (v.sampler !== undefined) v.sampler += offsets.samplers
    a.textures.push(v)
  }
  for (const item of b.materials || []) { const v = clone(item); moveTextureIndices(v); a.materials.push(v) }
  for (const item of b.meshes || []) {
    const v = clone(item)
    for (const p of v.primitives) {
      for (const name of Object.keys(p.attributes || {})) p.attributes[name] += offsets.accessors
      if (p.indices !== undefined) p.indices += offsets.accessors
      if (p.material !== undefined) p.material += offsets.materials
      for (const target of p.targets || []) for (const name of Object.keys(target)) target[name] += offsets.accessors
    }
    a.meshes.push(v)
  }
  if ((b.meshes || []).length === 1) {
    for (let i=offsets.materials;i<a.materials.length;i++) {
      const pbr=a.materials[i].pbrMetallicRoughness ||= {}
      const old=pbr.baseColorFactor || [1,1,1,1]
      pbr.baseColorFactor=[old[0]*.35,old[1]*.38,old[2]*.42,old[3]]
      pbr.roughnessFactor=.58
    }
  }
  attach(a,b,offsets.meshes)
  a.buffers = [{ byteLength: base.bin.length + donor.bin.length }]
  a.extensionsUsed = [...new Set([...(a.extensionsUsed || []), ...(b.extensionsUsed || [])])]
  return encodeGlb(a, Buffer.concat([base.bin, donor.bin]))
}

function addMintParts(a,b,meshOffset,sourceUrl,placements) {
  const donorNode = b.nodes.find(node => node.mesh !== undefined)
  if (!donorNode || b.meshes.length !== 1 || donorNode.translation || donorNode.rotation || donorNode.scale) {
    throw new Error(`Unexpected mesh layout from ${sourceUrl}`)
  }
  const rootIndex = a.scenes[a.scene || 0].nodes[0]
  for (const {name,category,position,scale,euler,explode} of placements) {
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(...euler)).toArray()
    a.nodes[rootIndex].children.push(a.nodes.length)
    a.nodes.push({
      name, mesh: donorNode.mesh + meshOffset, translation: position, scale: [scale,scale,scale], rotation,
      extras: { part:true, category, explode, source:sourceUrl, license:'CC0-1.0' },
    })
  }
}

// Fine dashboard controls, screens and door furniture. All positions are in metres.
const face = new THREE.MeshStandardMaterial({color:0x0b1117,roughness:.32,metalness:.1})
const glow = new THREE.MeshStandardMaterial({color:0xdceef5,emissive:0x829da8,emissiveIntensity:.55,roughness:.4})
const redGlow = new THREE.MeshStandardMaterial({color:0xe65c58,emissive:0x8d2424,emissiveIntensity:.5})
const screenNames=[]
function screen(name,size,pos,texture,exp) {
  rounded(name+'_housing',[size[0]+.018,size[1]+.018,.026],.012,pos,mats.blackTrim,[0,0,0],exp)
  const material=face.clone(); material.name=texture
  add(name,'Cabin',new THREE.PlaneGeometry(...size),material,[pos[0],pos[1],pos[2]+.014],[0,0,0],exp)
  screenNames.push(texture)
}
// Fit inside the source windshield, not the nominal exterior bounding box.
// The forward lower edge of the housing seats into the sloped dashboard.
screen('Center_display',[.34,.135],[.065,.947,-.82],'infotainment',[.16,1.65,-.65])
screen('Digital_instrument_cluster',[.295,.105],[-.355,.90,-.767],'instruments',[-.4,1.48,-.65])
rounded('Climate_control_panel',[.295,.09,.045],.015,[.025,.742,-.737],mats.blackTrim,[0,0,0],[.12,1.15,-.45])
screen('Climate_temperature_display',[.142,.038],[.025,.746,-.709],'climate',[.12,1.15,-.45])
for(const x of [-.095,.145]) {
  cyl('Climate_knob_'+(x<0?'L':'R'),'Cabin',.025,.025,.016,[x,.746,-.70],mats.chrome,[Math.PI/2,0,0],[x*1.8,1.24,-.42])
  cyl('Climate_knob_face_'+(x<0?'L':'R'),'Cabin',.020,.020,.017,[x,.746,-.69],face,[Math.PI/2,0,0],[x*1.8,1.24,-.42])
  rounded('Climate_knob_marker_'+x,[.002,.007,.002],.001,[x,.758,-.68],glow,[0,0,0],[x*1.8,1.24,-.42])
}
for (const [tag,x,w] of [['Left',-.575,.115],['Center',.04,.29],['Right',.572,.115]]) {
  const exp=[x*.9,1.2,-.55]
  rounded('Air_vent_'+tag,[w,.052,.032],.014,[x,.85,-.763],mats.chrome,[0,0,0],exp)
  rounded('Air_vent_inset_'+tag,[w-.009,.042,.033],.01,[x,.85,-.757],face,[0,0,0],exp)
  for(let i=0;i<4;i++) rounded('Vent_'+tag+'_slat_'+i,[w-.019,.003,.013],.001,[x,.835+i*.01,-.733],mats.silver,[0,0,0],exp)
}
rounded('Hazard_button',[.025,.019,.009],.004,[.235,.847,-.744],redGlow,[0,0,0],[.25,1.25,-.5])
rounded('Passenger_glovebox',[.40,.15,.055],.027,[.385,.685,-.775],mats.upholstery,[0,0,0],[.5,1.02,-.4])
rounded('Glovebox_handle',[.07,.012,.012],.005,[.385,.734,-.741],mats.silver,[0,0,0],[.5,1.02,-.4])
for(const [x,z] of [[-.047,-.06],[.047,.055]]) {
  cyl('Cupholder_bezel_'+x,'Cabin',.042,.042,.012,[x,.675,z],mats.silver,[0,0,0],[.25,1.05,.1])
  cyl('Cupholder_inset_'+x,'Cabin',.036,.036,.013,[x,.679,z],face,[0,0,0],[.25,1.05,.1])
}
rounded('Padded_center_armrest',[.19,.09,.31],.04,[0,.742,.24],mats.leatherInset,[0,0,0],[0,1.35,.2])
for(const side of [-1,1]) {
 const exp=[side*1.2,.45,0]
 for(const [tag,z] of [['Front',-.40],['Rear',.65]]) {
  rounded(tag+'_door_card_'+side,[.048,.40,.84],.022,[side*.677,.64,z],mats.upholstery,[0,0,0],exp)
  rounded(tag+'_door_inlay_'+side,[.052,.14,.62],.024,[side*.659,.735,z],mats.leatherInset,[0,0,0],exp)
  rounded(tag+'_door_armrest_'+side,[.10,.06,.4],.028,[side*.625,.665,z+.03],mats.blackTrim,[0,0,0],exp)
  rounded(tag+'_door_handle_'+side,[.025,.025,.13],.01,[side*.625,.805,z-.17],mats.chrome,[0,0,0],exp)
  cyl(tag+'_door_speaker_'+side,'Cabin',.065,.065,.008,[side*.647,.515,z-.20],face,[0,0,Math.PI/2],exp)
  for(let i=0;i<4;i++) rounded(tag+'_window_switch_'+side+'_'+i,[.018,.008,.023],.003,[side*.61,.70,z-.09+i*.033],mats.silver,[0,0,0],exp)
 }
 for(let i=0;i<2;i++) rounded('Seat_rail_'+side+'_'+i,[.025,.03,.48],.01,[side*.35+(i-.5)*.26,.40,-.17],mats.steel,[0,0,0],[side*.6,.65,-.15])
 rounded('Seatbelt_buckle_'+side,[.035,.065,.043],.01,[side*.14,.61,-.02],redGlow,[0,0,side*.1],[side*.7,.9,0])
}
// Remove placeholder instrument/display meshes covered by detailed replacements.
for(const n of [...root.children]) if(['Legacy_display','Instrument_binnacle'].includes(n.name)) root.remove(n)

// CR-001: sculpted gear selector, hollow cup wells and a complete command console.
const satin = new THREE.MeshStandardMaterial({color:0x707b85,metalness:.88,roughness:.3})
const piano = new THREE.MeshPhysicalMaterial({color:0x080b0e,metalness:.12,roughness:.24,clearcoat:1,clearcoatRoughness:.14})
const bootLeather = new THREE.MeshStandardMaterial({color:0x191b20,roughness:.67,side:THREE.DoubleSide})
const consoleExp=[0,1.05,-.12], selectorExp=[0,1.45,-.42]
for(const n of [...root.children]) {
 if(['Center_console','Gear_selector','Infotainment_dial','Padded_center_armrest'].includes(n.name) || n.name.startsWith('Cupholder_')) root.remove(n)
}
rounded('Console_lower_shell',[.252,.15,.89],.055,[0,.505,-.245],mats.upholstery,[0,0,0],consoleExp)
for(const side of [-1,1]) {
 rounded('Console_leather_side_'+side,[.043,.095,.87],.021,[side*.124,.59,-.245],mats.leatherInset,[0,0,0],consoleExp)
 tube('Console_stitched_edge_'+side,'Cabin',[[side*.129,.629,-.62],[side*.132,.635,-.35],[side*.132,.635,.08],[side*.126,.63,.17]],.0014,mats.stitching,consoleExp)
 tube('Console_satin_edge_'+side,'Cabin',[[side*.106,.632,-.64],[side*.113,.636,-.4],[side*.113,.636,.12],[side*.1,.63,.18]],.003,satin,consoleExp)
}
// Horizontal deck with actual holes; the wells remain visibly below the surface.
const deck=new THREE.Shape()
deck.moveTo(-.10,-.68);deck.lineTo(.10,-.68);deck.quadraticCurveTo(.116,-.68,.116,-.65)
deck.lineTo(.116,.17);deck.quadraticCurveTo(.116,.20,.09,.20);deck.lineTo(-.09,.20);deck.quadraticCurveTo(-.116,.20,-.116,.17);deck.lineTo(-.116,-.65);deck.quadraticCurveTo(-.116,-.68,-.10,-.68)
for(const x of [-.054,.054]) {const hole=new THREE.Path();hole.absarc(x,-.61,.043,0,Math.PI*2,true);deck.holes.push(hole)}
const deckGeo=new THREE.ExtrudeGeometry(deck,{depth:.009,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:3,curveSegments:32})
// XY -> XZ, with extrusion pointing upward.
deckGeo.rotateX(Math.PI/2)
add('Console_piano_black_deck','Cabin',deckGeo,piano,[0,.637,0],[0,0,0],consoleExp)
for(const [i,x] of [-.054,.054].entries()) {
 const z=-.61
 const exp=[0,1.17,.12+i*.15]
 add('Cupholder_metal_rim_'+i,'Cabin',new THREE.TorusGeometry(.044,.002,10,56),satin,[x,.639,z],[Math.PI/2,0,0],exp)
 add('Cupholder_deep_wall_'+i,'Cabin',new THREE.CylinderGeometry(.042,.036,.062,48,1,true),face,[x,.604,z],[0,0,0],exp)
 cyl('Cupholder_rubber_floor_'+i,'Cabin',.036,.036,.004,[x,.574,z],mats.blackTrim,[0,0,0],exp)
 for(let k=0;k<3;k++) {const a=k*Math.PI*2/3;rounded('Cupholder_grip_'+i+'_'+k,[.009,.026,.014],.004,[x+Math.cos(a)*.035,.62,z+Math.sin(a)*.035],bootLeather,[0,-a,0],exp)}
}
rounded('Center_armrest_leather',[.222,.095,.22],.037,[0,.70,.085],mats.leatherInset,[0,0,0],[0,1.35,.35])
for(const x of [-.095,.095]) tube('Armrest_stitch_'+x,'Cabin',[[x,.727,.008],[x,.744,.045],[x,.744,.125],[x,.727,.165]],.0015,mats.stitching,[0,1.35,.35])
// Gear-selector satin bezel and folded leather boot, not a solid rectangular stick.
rounded('Selector_bezel',[.154,.018,.205],.035,[-.018,.65,-.435],satin,[0,0,0],selectorExp)
rounded('Selector_boot_seat',[.138,.018,.185],.032,[-.018,.659,-.435],mats.blackTrim,[0,0,0],selectorExp)
const bootVertices=[],bootIndices=[],segments=64,levels=14
for(let j=0;j<=levels;j++) {
 const t=j/levels,rx=THREE.MathUtils.lerp(.063,.016,t),rz=THREE.MathUtils.lerp(.083,.022,t)
 for(let i=0;i<=segments;i++) {const a=i/segments*Math.PI*2,fold=(Math.sin(a*7+t*3)*.0035+Math.cos(a*11-t*4)*.002)*Math.sin(Math.PI*t);bootVertices.push(-.018+Math.cos(a)*(rx+fold),.668+t*.062,-.435+Math.sin(a)*(rz+fold)+t*.014)}
}
for(let j=0;j<levels;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+1,c=a+segments+1;bootIndices.push(a,c,b,b,c,c+1)}
const bootGeo=new THREE.BufferGeometry();bootGeo.setAttribute('position',new THREE.Float32BufferAttribute(bootVertices,3));bootGeo.setIndex(bootIndices);bootGeo.computeVertexNormals()
add('Selector_folded_leather_boot','Cabin',bootGeo,bootLeather,[0,0,0],[0,0,0],selectorExp)
tube('Selector_boot_double_stitch','Cabin',[[-.018,.669,-.35],[-.018,.692,-.375],[-.018,.718,-.396],[-.018,.732,-.401]],.0013,mats.stitching,selectorExp)
cyl('Selector_metal_stem','Cabin',.013,.015,.043,[-.018,.745,-.42],satin,[0,0,0],[0,1.62,-.43])
rounded('Selector_satin_backbone',[.047,.079,.078],.022,[-.018,.787,-.424],satin,[-.2,0,0],[0,1.72,-.45])
rounded('Selector_leather_grip',[.055,.067,.085],.024,[-.018,.796,-.412],bootLeather,[-.2,0,0],[0,1.78,-.43])
rounded('Selector_release_button',[.024,.018,.016],.005,[-.018,.787,-.368],satin,[-.2,0,0],[0,1.78,-.35])
tube('Selector_grip_stitch','Cabin',[[-.044,.778,-.39],[-.044,.811,-.411],[-.034,.828,-.43]],.0011,mats.stitching,[0,1.78,-.43])
function topLabel(name,size,pos,art,exp) {
 const material=face.clone();material.name=art
 add(name,'Cabin',new THREE.PlaneGeometry(...size),material,pos,[-Math.PI/2,0,0],exp)
 screenNames.push(art)
}
rounded('Gear_indicator_panel',[.031,.012,.182],.008,[.083,.653,-.435],mats.blackTrim,[0,0,0],selectorExp)
topLabel('PRND_illuminated_markings',[.025,.163],[.083,.661,-.435],'shift_label',selectorExp)
rounded('Sport_mode_switch',[.049,.015,.024],.006,[.061,.654,-.292],mats.blackTrim,[0,0,0],[.15,1.2,-.29])
topLabel('Sport_mode_label',[.04,.015],[.061,.663,-.292],'sport_label',[.15,1.2,-.29])
// Machined commander dial with fine knurling and five shortcut buttons.
const commander=[0,1.35,-.14]
cyl('Commander_metal_base','Cabin',.041,.043,.012,[0,.65,-.17],satin,[0,0,0],commander)
cyl('Commander_knurled_ring','Cabin',.038,.038,.025,[0,.669,-.17],satin,[0,0,0],commander)
cyl('Commander_black_cap','Cabin',.034,.034,.008,[0,.684,-.17],piano,[0,0,0],commander)
for(let i=0;i<40;i++){const a=i/40*Math.PI*2;cyl('Commander_knurl_'+i,'Cabin',.0012,.0012,.018,[Math.cos(a)*.038,.669,-.17+Math.sin(a)*.038],mats.blackTrim,[0,0,0],commander)}
for(const [name,x,z,art] of [['Home',0,-.242,'home_label'],['Music',-.067,-.225,'music_label'],['Navigation',.067,-.225,'nav_label'],['Back',-.065,-.14,'back_label'],['Favorite',.065,-.14,'star_label']]) {
 rounded('Commander_'+name+'_button',[.041,.012,.031],.009,[x,.649,z],mats.blackTrim,[0,0,0],commander)
 topLabel('Commander_'+name+'_symbol',[.026,.018],[x,.657,z],art,commander)
}
cyl('Volume_knob_satin','Cabin',.019,.020,.020,[.075,.656,-.07],satin,[0,0,0],[.15,1.3,0])
cyl('Volume_knob_cap','Cabin',.016,.016,.005,[.075,.668,-.07],mats.blackTrim,[0,0,0],[.15,1.3,0])
topLabel('Volume_power_symbol',[.018,.018],[.075,.671,-.07],'power_label',[.15,1.3,0])
rounded('Electronic_parking_brake',[.042,.018,.043],.008,[-.065,.65,-.055],mats.blackTrim,[0,0,0],commander)
topLabel('Parking_brake_symbol',[.029,.026],[-.065,.661,-.055],'parking_label',commander)
// Recess the instruments into a continuous padded hood.
rounded('Instrument_cluster_pod',[.345,.142,.10],.047,[-.355,.905,-.821],mats.blackTrim,[0,0,0],[-.4,1.48,-.65])
tube('Instrument_hood_soft_edge','Cabin',[[-.53,.88,-.772],[-.51,.96,-.783],[-.355,.988,-.797],[-.20,.96,-.783],[-.18,.88,-.772]],.013,mats.upholstery,[-.4,1.48,-.65])
// Slim dark louvers, small chrome adjusters and precise climate key caps.
for(const n of root.children) {
 if(n.name.startsWith('Vent_') && n.name.includes('_slat_')) n.material=mats.blackTrim
 if(n.name.startsWith('Air_vent_')&&!n.name.startsWith('Air_vent_inset_')) n.material=satin
}
for(const [tag,x] of [['Left',-.575],['Center',.04],['Right',.572]])rounded('Vent_adjuster_'+tag,[.018,.010,.012],.003,[x,.853,-.721],satin,[0,0,0],[x*.9,1.2,-.55])
for(let i=0;i<5;i++){
 rounded('Climate_key_'+i,[.038,.017,.010],.003,[-.065+i*.045,.704,-.71],mats.blackTrim,[0,0,0],[.12,1.15,-.45])
 rounded('Climate_key_light_'+i,[.014,.002,.002],.001,[-.065+i*.045,.707,-.704],glow,[0,0,0],[.12,1.15,-.45])
}
// Dashboard double stitch and door speaker grilles give surfaces visible scale.
for(const y of [.891,.895])tube('Dashboard_stitch_'+y,'Cabin',[[-.65,y,-.881],[-.3,y+.008,-.902],[.25,y,-.918],[.65,y,-.881]],.0009,mats.stitching,[0,1.09,-.63])
for(const side of [-1,1])for(const [tag,z] of [['Front',-.40],['Rear',.65]])for(let i=1;i<7;i++)add(tag+'_speaker_grille_'+side+'_'+i,'Cabin',new THREE.TorusGeometry(i*.008,.001,5,48),satin,[side*.642,.515,z-.20],[0,Math.PI/2,0],[side*1.2,.45,0])

// Close the missing cabin-to-engine joint, following the supplied hood's curved edge.
// The top stays below the hood; a closed volume prevents sightlines into the chassis.
function closedSection(name, category, columns, section, material, explode) {
 const vertices=[],indices=[],corners=section(0).length
 for(let i=0;i<=columns;i++)vertices.push(...section(i/columns).flat())
 for(let i=0;i<columns;i++)for(let j=0;j<corners;j++){
  const a=i*corners+j,b=i*corners+(j+1)%corners,c=a+corners,d=b+corners
  indices.push(a,b,c,b,d,c)
 }
 for(let j=1;j<corners-1;j++){indices.push(0,j+1,j);const k=columns*corners;indices.push(k,k+j,k+j+1)}
 const geometry=new THREE.BufferGeometry()
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals()
 return add(name,category,geometry,material,[0,0,0],[0,0,0],explode)
}
closedSection('Windshield_cowl_panel','Body',48,u=>{
 const t=u*2-1,x=t*.752,front=-1.165+.17*Math.abs(t)**3,back=-.985+.03*t*t
 const y=.946-.008*t*t
 return [[x,y,front],[x,y+.005,back],[x,y-.017,back],[x,y-.022,front]]
},mats.blackTrim,[0,1.05,-.58])
closedSection('Cabin_engine_firewall','Chassis_Suspension',32,u=>{
 const t=u*2-1,x=t*.727,z=-1.095+.102*Math.abs(t)**3,top=.937-.008*t*t
 return [[x,top,z-.012],[x,top,z+.012],[x,.345,z+.047],[x,.345,z+.019]]
},mats.steel,[0,.58,-.36])
// Seal the curved side corners into the original A-pillar/inner-fender edges.
for(const side of [-1,1])closedSection('Cowl_corner_seal_'+(side<0?'L':'R'),'Body',12,u=>{
 const x=side*(.665+.089*u),z=-1.07+.07*u,y=.937-.008*u
 return [[x,y,z-.045],[x,y,z+.075],[x,y-.05,z+.075],[x,y-.05,z-.045]]
},mats.blackTrim,[side*.4,.94,-.50])

// Short, hollow outlets remain visible below the rear bumper, connected to the
// shortened donor silencers. Their small rolled mouths stop at Z=2.134, with only a short sleeve exposed.
const exhaustBore=new THREE.MeshStandardMaterial({color:0x15191c,metalness:.5,roughness:.7,side:THREE.DoubleSide})
for(const side of [-1,1]) {
 const label=side<0?'L':'R',exp=[side*.62,-.44,.52],x=side*.59,y=.246
 tube('Exhaust_tail_connector_'+label,'Chassis_Suspension',[[side*.56,.29,1.91],[side*.57,.27,1.98],[x,y,2.055],[x,y,2.102]],.029,mats.steel,exp)
 add('Exhaust_short_tip_'+label,'Chassis_Suspension',new THREE.CylinderGeometry(.028,.028,.03,48,1,true),mats.chrome,[x,y,2.116],[Math.PI/2,0,0],exp)
 add('Exhaust_tip_inner_wall_'+label,'Chassis_Suspension',new THREE.CylinderGeometry(.023,.023,.029,48,1,true),exhaustBore,[x,y,2.116],[Math.PI/2,0,0],exp)
 add('Exhaust_rolled_lip_'+label,'Chassis_Suspension',new THREE.TorusGeometry(.0255,.0025,12,48),mats.chrome,[x,y,2.131],[0,0,0],exp)
 add('Exhaust_inner_shadow_'+label,'Chassis_Suspension',new THREE.CircleGeometry(.023,48),mats.blackTrim,[x,y,2.101],[0,0,0],exp)
}
// The source-fitted full door lining is generated in the converter; remove the
// old rectangular card and place its furniture against the fitted inner shell.
for (const node of [...root.children]) {
 const match=node.name.match(/^(Front|Rear)_(?:door|window|speaker).*?_(-1|1)(?:_\d+)?$/)
 if(!match)continue
 if(node.name.includes('_door_card_')) {root.remove(node);continue}
 const side=Number(match[2])
 node.position.x+=side*(node.name.includes('speaker')?.16:.14)
}

// A continuous passenger floor separates the cabin from the donor drivetrain.
// It steps up under the rear bench, with an enclosed central transmission tunnel.
for(const node of [...root.children])if(node.name==='Cabin_carpet')root.remove(node)
const cabinShellMaterial=mats.belt.clone();cabinShellMaterial.side=THREE.DoubleSide
const cabinFloorHeight=z=>z<.30?.415:THREE.MathUtils.lerp(.415,.525,THREE.MathUtils.smoothstep(z,.30,.55))
closedSection('Cabin_sealed_floor','Cabin',64,u=>{
 const z=-1.09+2.55*u,y=cabinFloorHeight(z)
 const width=z<-.75?.76: z>.91?THREE.MathUtils.lerp(.80,.64,THREE.MathUtils.smoothstep(z,.91,1.22)):.80
 return [[-width,y,z],[width,y,z],[width,y-.035,z],[-width,y-.035,z]]
},cabinShellMaterial,[0,.58,0])
closedSection('Cabin_transmission_tunnel','Cabin',40,u=>{
 const z=-1.09+1.64*u,base=cabinFloorHeight(z)-.005
 const top=Math.max(base+.012,.54-.055*THREE.MathUtils.smoothstep(z,-.65,.1))
 return [[-.205,base,z],[-.17,Math.min(base+.08,top),z],[-.105,top,z],[.105,top,z],[.17,Math.min(base+.08,top),z],[.205,base,z]]
},cabinShellMaterial,[0,.78,-.08])
for(const side of [-1,1]) {
 rounded('Cabin_door_sill_'+side,[.078,.045,1.90],.018,[side*.796,.410,-.03],mats.blackTrim,[0,0,0],[side*.62,.48,0])
 // Thin inner wheelhouse shields; the wheels and suspension remain outside these.
 const arch=new THREE.Shape();arch.moveTo(-.41,0)
 arch.absarc(0,0,.41,Math.PI,0,true);arch.lineTo(.41,-.04);arch.lineTo(-.41,-.04);arch.closePath()
 const shell=new THREE.ExtrudeGeometry(arch,{depth:.018,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:3,curveSegments:32})
 shell.rotateY(Math.PI/2)
 add('Cabin_rear_wheelhouse_'+side,'Cabin',shell,mats.belt,[side*.637,.34,1.324],[0,0,0],[side*.65,.66,.48])
}
rounded('Cabin_rear_bulkhead',[1.34,.52,.044],.02,[0,.77,1.10],mats.belt,[0,0,0],[0,.8,.65])
rounded('Cabin_rear_parcel_shelf',[1.28,.035,.55],.017,[0,1.016,1.39],mats.upholstery,[0,0,0],[0,1.0,.72])

// Close the vertical gap below the raised floor, not just its horizontal top.
// The sidewalls sit behind the painted door skins and bridge down to the rocker.
for(const side of [-1,1]) {
 closedSection('Cabin_sill_riser_'+side,'Cabin',48,u=>{
  const z=-1.015+2.02*u,top=cabinFloorHeight(z)+.006
  const outer=.852-.035*THREE.MathUtils.smoothstep(z,.88,1.005)
  const inner=.772
  return [[side*inner,top,z],[side*outer,top,z],[side*outer,.205,z],[side*inner,.205,z]]
 },cabinShellMaterial,[side*.65,.46,0])
 rounded('Cabin_front_floor_endcap_'+side,[.22,.23,.035],.015,[side*.722,.322,-1.02],mats.blackTrim,[0,0,0],[side*.5,.52,-.3])
 rounded('Cabin_rear_floor_endcap_'+side,[.22,.32,.035],.015,[side*.707,.365,1.005],mats.blackTrim,[0,0,0],[side*.5,.58,.35])
}
// Carpeted luggage tub: overlaps the cabin bulkhead and seals the rear bumper
// cavity while keeping the loading mouth below the original moving lid.
const cargoMaterial=new THREE.MeshStandardMaterial({color:0x272b30,roughness:.96,side:THREE.DoubleSide})
closedSection('Trunk_carpet_floor','Cabin',32,u=>{
 const z=1.08+1.035*u,w=.575-.025*THREE.MathUtils.smoothstep(z,1.88,2.115)
 return [[-w,.555,z],[w,.555,z],[w,.515,z],[-w,.515,z]]
},cargoMaterial,[0,.65,.85])
for(const side of [-1,1]) {
 closedSection('Trunk_side_lining_'+side,'Cabin',40,u=>{
  const z=1.09+1.025*u,w=.575-.025*THREE.MathUtils.smoothstep(z,1.88,2.115)
  const top=THREE.MathUtils.lerp(.99,.655,THREE.MathUtils.smoothstep(z,1.78,2.115))
  return [[side*w,.53,z],[side*w,top,z],[side*(w+.025),top,z],[side*(w+.025),.53,z]]
 },cargoMaterial,[side*.65,.78,.8])
 tube('Trunk_loading_seal_'+side,'Cabin',[[side*.575,1.005,1.79],[side*.57,.935,1.91],[side*.56,.79,2.04],[side*.55,.652,2.112]],.009,mats.blackTrim,[side*.65,.85,.9])
 rounded('Trunk_tie_down_base_'+side,[.052,.012,.045],.006,[side*.46,.563,1.94],mats.blackTrim,[0,0,0],[side*.65,.8,.9])
 add('Trunk_tie_down_ring_'+side,'Cabin',new THREE.TorusGeometry(.016,.0025,8,24),mats.steel,[side*.46,.575,1.94],[Math.PI/2,0,0],[side*.65,.8,.9])
}
rounded('Trunk_front_lining',[1.17,.45,.035],.015,[0,.765,1.12],cargoMaterial,[0,0,0],[0,.75,.65])
rounded('Trunk_loading_sill',[1.13,.135,.045],.016,[0,.594,2.10],cargoMaterial,[0,0,0],[0,.7,1.05])
tube('Trunk_loading_seal_rear','Cabin',[[-.55,.659,2.112],[0,.659,2.118],[.55,.659,2.112]],.009,mats.blackTrim,[0,.85,1.05])
rounded('Trunk_threshold_protector',[.72,.012,.065],.006,[0,.667,2.095],mats.blackTrim,[0,0,0],[0,.88,1.05])
for(let i=-5;i<=5;i++)rounded('Trunk_threshold_rib_'+i,[.004,.003,.047],.001,[i*.057,.674,2.095],mats.upholstery,[0,0,0],[0,.88,1.05])
rounded('Trunk_floor_pull_tab',[.045,.006,.065],.003,[0,.579,1.99],mats.belt,[0,0,0],[0,.85,.92])
rounded('Trunk_lamp_housing',[.055,.028,.012],.006,[.39,.945,1.68],mats.blackTrim,[0,0,0],[.4,1.1,.8])
rounded('Trunk_lamp_lens',[.043,.016,.014],.004,[.39,.945,1.687],glow,[0,0,0],[.4,1.1,.8])
rounded('Trunk_lid_pull_handle',[.095,.022,.027],.008,[.27,.75,2.132],mats.blackTrim,[0,0,0],[0,1.05,.85])
const sourceDir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../assets/source')
const artworkDir = process.argv[3] || path.join(sourceDir, 'mazda-screen-art')
const source=filename=>fs.readFile(path.join(sourceDir,filename))
root.traverse(n=>{if(n.isMesh&&!n.geometry.index) n.geometry.setIndex(Array.from({length:n.geometry.attributes.position.count},(_,i)=>i))})
let data=Buffer.from(await new GLTFExporter().parseAsync(root,{binary:true}))
for(const [filename,slug,placements] of [
 ['mint-seat.glb','car-front-seat',[-1,1].map(side=>({name:side<0?'Driver_seat':'Passenger_seat',category:'Cabin',position:[side*.35,.805,-.17],scale:.35,euler:[0,Math.PI,0],explode:[side*.8,1.5,-.12]}))],
 ['mint-wheel.glb','car-steering-wheel',[{name:'Steering_wheel',category:'Cabin',position:[-.355,.885,-.58],scale:.17,euler:[-.29,0,0],explode:[-.65,1.55,-.3]}]],
]) data=mergeGlb(data,await source(filename),(a,b,offset)=>addMintParts(a,b,offset,`https://mint.gg/free-3d-models/${slug}`,placements))
// Embed screen artwork: the exported GLB remains self-contained, including its displays.
const packed=decodeGlb(data); let binary=packed.bin; const doc=packed.json
for(const name of screenNames) {
 const bytes=await fs.readFile(path.join(artworkDir,name+'.png'))
 const view=doc.bufferViews.length
 doc.bufferViews.push({buffer:0,byteOffset:binary.length,byteLength:bytes.length})
 binary=Buffer.concat([binary,bytes,Buffer.alloc((4-bytes.length%4)%4)])
 const imageIndex=doc.images.length;doc.images.push({bufferView:view,mimeType:'image/png'})
 const textureIndex=doc.textures.length;doc.textures.push({source:imageIndex})
 const material=doc.materials.find(m=>m.name===name)
 material.pbrMetallicRoughness={baseColorFactor:[1,1,1,1],baseColorTexture:{index:textureIndex},metallicFactor:0,roughnessFactor:.5}
 material.emissiveFactor=[.55,.55,.55];material.emissiveTexture={index:textureIndex}
}
doc.buffers=[{byteLength:binary.length}]
const output=process.argv[2] || path.join(process.env.TEMP,'mazda3-skp-import','cabin.glb')
await fs.writeFile(output,encodeGlb(doc,binary))
console.log('Detailed cabin:',output,doc.nodes.filter(n=>n.extras?.part).length,'parts')
