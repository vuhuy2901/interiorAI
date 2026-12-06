/** Original, illustrative Mazda3 sedan (2020) GLB. Run from paperclip with: node ui/scripts/generate-mazda3-model.mjs */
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
root.name = 'Mazda3_Sedan_2020_Illustrative'
root.userData = {
  title: 'Mazda 3 Sedan 2020 — illustrative teardown',
  scale: '1 unit = 1 metre',
  note: 'Original visualization mesh; not OEM CAD or a service/repair reference.',
}

const mats = {
  red: new THREE.MeshPhysicalMaterial({ color: 0x9c102a, metalness: .74, roughness: .21, clearcoat: 1, clearcoatRoughness: .1, side: THREE.DoubleSide }),
  redDark: new THREE.MeshPhysicalMaterial({ color: 0x650c20, metalness: .63, roughness: .27, clearcoat: .95, side: THREE.DoubleSide }),
  redLight: new THREE.MeshPhysicalMaterial({ color: 0xb51a37, metalness: .7, roughness: .19, clearcoat: 1, side: THREE.DoubleSide }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x263c51, metalness: .12, roughness: .1, transparent: true, opacity: .52, side: THREE.DoubleSide, depthWrite: false }),
  lamp: new THREE.MeshStandardMaterial({ color: 0xd9edff, emissive: 0x88b5dd, emissiveIntensity: .35, roughness: .16, metalness: .1, side: THREE.DoubleSide }),
  tail: new THREE.MeshStandardMaterial({ color: 0xd30c2b, emissive: 0x9c0924, emissiveIntensity: .38, roughness: .2, side: THREE.DoubleSide }),
  dark: new THREE.MeshStandardMaterial({ color: 0x161b21, metalness: .32, roughness: .48, side: THREE.DoubleSide }),
  tire: new THREE.MeshStandardMaterial({ color: 0x101316, roughness: .83, side: THREE.DoubleSide }),
  grille: new THREE.MeshStandardMaterial({ color: 0x080b10, metalness: .22, roughness: .61, side: THREE.DoubleSide }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xb8c4cb, metalness: .91, roughness: .17, side: THREE.DoubleSide }),
  silver: new THREE.MeshStandardMaterial({ color: 0x6e7e88, metalness: .78, roughness: .29, side: THREE.DoubleSide }),
  steel: new THREE.MeshStandardMaterial({ color: 0x39454c, metalness: .76, roughness: .34, side: THREE.DoubleSide }),
  engine: new THREE.MeshStandardMaterial({ color: 0x586168, metalness: .68, roughness: .39, side: THREE.DoubleSide }),
  copper: new THREE.MeshStandardMaterial({ color: 0xb57b48, metalness: .76, roughness: .33, side: THREE.DoubleSide }),
  cabin: new THREE.MeshStandardMaterial({ color: 0x2b2829, roughness: .82, side: THREE.DoubleSide }),
  leather: new THREE.MeshStandardMaterial({ color: 0x594441, roughness: .7, side: THREE.DoubleSide }),
  blackTrim: new THREE.MeshStandardMaterial({ color: 0x090d12, roughness: .39, side: THREE.DoubleSide }),
}

const count = new Map()
function add(name, category, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], explode = null) {
  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = name
  mesh.position.set(...pos)
  mesh.rotation.set(...rot)
  mesh.userData = { category, part: true, explode: explode || defaultExplode(category, pos) }
  root.add(mesh)
  count.set(category, (count.get(category) || 0) + 1)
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
function box(n, c, size, pos, mat, rot = [0, 0, 0], exp) { return add(n, c, new THREE.BoxGeometry(...size), mat, pos, rot, exp) }
function cyl(n, c, r1, r2, h, pos, mat, rot = [0, 0, 0], exp) { return add(n, c, new THREE.CylinderGeometry(r1, r2, h, 18), mat, pos, rot, exp) }
function ball(n, c, size, pos, mat, exp) { return add(n, c, new THREE.SphereGeometry(1, 14, 10), mat, pos, [0, 0, 0], exp).scale.set(...size) }
function tube(n, c, pts, r, mat, exp) {
  return add(n, c, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), Math.max(12, pts.length * 5), r, 7, false), mat, [0, 0, 0], [0, 0, 0], exp)
}
function poly(n, c, points, mat, exp) {
  const shape = new THREE.Shape()
  points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y))
  shape.closePath()
  return add(n, c, new THREE.ShapeGeometry(shape), mat, [0, 0, 0], [0, 0, 0], exp)
}
function sidePlate(n, outline, x, mat, exp) {
  const shape = new THREE.Shape()
  outline.forEach(([z, y], i) => i ? shape.lineTo(z, y) : shape.moveTo(z, y))
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape, { depth: .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 4 })
  // Shape (z,y,depth) -> scene (x,y,z).
  geo.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1))
  geo.computeVertexNormals()
  return add(n, 'Body', geo, mat, [0, 0, 0], [0, 0, 0], exp)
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
function loft(n, rings, mat, exp) {
  const ringPts = rings.map(([z, w, bottom, top]) => [
    [-w * .83, bottom, z], [-w, bottom + .09, z], [-w, top - .07, z], [-w * .85, top, z],
    [w * .85, top, z], [w, top - .07, z], [w, bottom + .09, z], [w * .83, bottom, z],
  ])
  const verts = ringPts.flat(2)
  const idx = []
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < 8; j++) {
    const a = i * 8 + j, b = i * 8 + (j + 1) % 8, d = (i + 1) * 8 + j, e = (i + 1) * 8 + (j + 1) % 8
    idx.push(a, d, b, b, d, e)
  }
  for (let j = 1; j < 7; j++) { idx.push(0, j + 1, j); idx.push((rings.length - 1) * 8, (rings.length - 1) * 8 + j, (rings.length - 1) * 8 + j + 1) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return add(n, 'Body', geo, mat, [0, 0, 0], [0, 0, 0], exp)
}

// Coordinates: X across, Y up, Z back. Length 4.66 m; 2.725 m wheelbase.
// Smooth side shells wrap the wheel arches. A low floor keeps the mechanical assemblies visible.
box('Lower_unibody', 'Body', [1.37,.055,4.15], [0,.39,0], mats.redDark, [0,0,0], [0,-.9,0])
const profile = (z, knots) => {
  for (let i=1;i<knots.length;i++) if (z <= knots[i][0]) {
    const t=Math.max(0,Math.min(1,(z-knots[i-1][0])/(knots[i][0]-knots[i-1][0])))
    const s=t*t*(3-2*t)
    return knots[i-1][1]*(1-s)+knots[i][1]*s
  }
  return knots.at(-1)[1]
}
const halfWidth = z => profile(z,[[-2.31,.63],[-2.12,.79],[-1.65,.88],[-.6,.88],[.8,.87],[1.65,.83],[2.15,.76],[2.31,.63]])
const upperLine = z => profile(z,[[-2.31,.59],[-2.12,.8],[-1.65,.88],[-.65,.93],[.8,.94],[1.5,.89],[2.16,.77],[2.31,.61]])
for (const s of [-1,1]) {
  const side=s<0?'L':'R', verts=[], indices=[], nz=96, ny=15
  for (let i=0;i<=nz;i++) {
    const z=-2.31+4.62*i/nz, top=upperLine(z), w=halfWidth(z)
    for (let j=0;j<=ny;j++) {
      const v=j/ny, y=.38+(top-.38)*v
      const shoulder=.034*Math.sin(Math.PI*v)-.026*Math.pow((y-.68)/.55,2)
      verts.push(s*(w+shoulder),y,z)
    }
  }
  for(let i=0;i<nz;i++) for(let j=0;j<ny;j++) {
    const z=-2.31+4.62*(i+.5)/nz, top=upperLine(z), y=.38+(top-.38)*(j+.5)/ny
    const cut=[-1.365,1.36].some(axle => {
      const dz=z-axle
      return Math.abs(dz)<.37 && y<.345+Math.sqrt(.37*.37-dz*dz)
    })
    if(cut) continue
    const a=i*(ny+1)+j,b=a+ny+1
    indices.push(a,b,a+1,a+1,b,b+1)
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals()
  add(`Sculpted_body_side_${side}`,'Body',geo,mats.red,[0,0,0],[0,0,0],[s*1.1,.25,0])
  for (const z of [-1.02,.035,1.16]) {
    const w=halfWidth(z)+.01, top=upperLine(z)
    tube(`Door_cutline_${side}_${z}`, 'Body', [[s*w,.42,z],[s*(w+.018),.61,z],[s*w,top-.02,z]],.005,mats.redDark,[s*1.48,.24,z*.4])
  }
  for(const axle of [-1.365,1.36]) {
    const pts=[]
    for(let k=0;k<=20;k++) {
      const t=Math.PI*k/20, z=axle-.37*Math.cos(t), y=.345+.37*Math.sin(t)
      pts.push([s*(halfWidth(z)+.025),y,z])
    }
    tube(`Wheel_arch_lip_${side}_${axle<0?'front':'rear'}`,'Body',pts,.012,mats.redDark,[s*1.12,.21,axle*.32])
  }
}

// Sculpted hood / trunk / bumpers.
sculptedPanel('Hood_skin', 'Body', 24, 16, (u,v) => {
  const x=(u-.5)*(1.54-.14*v), z=-1.05-1.12*v
  return [x, .875-.11*v+.043*(1-(x/.8)**2)+.012*Math.sin(Math.PI*v), z]
}, mats.redLight, [0, 1.05, -.55])
sculptedPanel('Trunk_lid', 'Body', 24, 12, (u,v) => {
  const x=(u-.5)*(1.48+.025*v), z=1.55+.64*v
  return [x,.88-.065*v+.025*(1-(x/.78)**2),z]
}, mats.redLight, [0, 1.02, .8])
add('Front_bumper', 'Body', new RoundedBoxGeometry(1.49,.27,.18,5,.055), mats.red, [0,.57,-2.28], [0,0,0], [0,.13,-1.72])
add('Rear_bumper', 'Body', new RoundedBoxGeometry(1.48,.28,.18,5,.055), mats.red, [0,.57,2.27], [0,0,0], [0,.14,1.65])
for (const s of [-1, 1]) {
  const side = s < 0 ? 'L' : 'R'
  const x = s * .882
  // Door and fender divisions are engraved in the continuous curved shell above.
  box(`Side_sill_${side}`, 'Body', [.11,.085,2.54], [s*.83,.39,.02], mats.redDark, [0,0,0], [s*.65,-.3,0])
  tube(`Beltline_trim_${side}`, 'Body', [[s*.896,.91,-1.08],[s*.9,.95,-.28],[s*.9,.94,.67],[s*.875,.87,1.82]], .009, mats.chrome, [s*1.3,.43,.08])
  for (const z of [-.92, .23]) {
    box(`Door_handle_${side}_${z<0?'front':'rear'}`, 'Body', [.065,.028,.14], [s*.902,.84,z], mats.chrome, [0,0,0], [s*1.5,.27,z*.3])
  }
  box(`Mirror_stalk_${side}`, 'Body', [.14,.055,.06], [s*.91,1.01,-.75], mats.dark, [0,0,0], [s*1.58,.9,-.5])
  ball(`Mirror_housing_${side}`, 'Body', [.16,.07,.11], [s*1.03,1.06,-.76], mats.red, [s*1.65,.88,-.5])
}

// Roof canopy, glass and brightwork.
sculptedPanel('Roof_panel', 'Body', 24, 16, (u,v) => {
  const x=(u-.5)*(1.24+.06*v), z=-.44+1.31*v
  return [x,1.405+.042*Math.sin(Math.PI*v)+.033*(1-(x/.68)**2),z]
}, mats.red, [0,1.55,0])
sculptedPanel('Windshield', 'Glass_Lights', 20, 12, (u,v) => {
  const x=(u-.5)*(1.46-.26*v), z=-1.12+.66*v
  return [x,.92+.5*v+.016*(1-(x/.76)**2),z]
}, mats.glass, [0,.8,-.9])
sculptedPanel('Rear_windshield', 'Glass_Lights', 20, 12, (u,v) => {
  const x=(u-.5)*(1.3+.2*v), z=.86+.71*v
  return [x,1.39-.49*v+.015*(1-(x/.77)**2),z]
}, mats.glass, [0,.85,.8])
for (const s of [-1,1]) {
  const side = s<0?'L':'R'
  plane3(`Front_side_glass_${side}`, 'Glass_Lights', [[s*.75,.98,-1.03],[s*.62,1.4,-.42],[s*.65,1.39,.04],[s*.84,.98,.04]], mats.glass, [s*1.05,.87,-.2])
  plane3(`Rear_side_glass_${side}`, 'Glass_Lights', [[s*.84,.98,.08],[s*.65,1.39,.08],[s*.66,1.36,.84],[s*.78,.98,1.14]], mats.glass, [s*1.09,.88,.48])
  tube(`A_pillar_${side}`, 'Body', [[s*.77,.9,-1.15],[s*.69,1.2,-.79],[s*.61,1.43,-.45]], .028, mats.redDark, [s*.66,1.06,-.75])
  tube(`B_pillar_${side}`, 'Body', [[s*.85,.91,.04],[s*.65,1.39,.04]], .03, mats.blackTrim, [s*.88,.8,.06])
  tube(`C_pillar_${side}`, 'Body', [[s*.66,1.39,.88],[s*.78,.92,1.52]], .036, mats.redDark, [s*.7,1.05,1.1])
  plane3(`Headlamp_${side}`, 'Glass_Lights', [[s*.27,.78,-2.298],[s*.73,.77,-2.19],[s*.77,.68,-2.15],[s*.3,.68,-2.31]], mats.lamp, [s*.75,.24,-.65])
  tube(`Headlamp_signature_${side}`, 'Glass_Lights', [[s*.28,.75,-2.306],[s*.52,.74,-2.26],[s*.72,.73,-2.2]], .011, mats.chrome, [s*.77,.22,-.62])
  plane3(`Tail_lamp_${side}`, 'Glass_Lights', [[s*.33,.79,2.294],[s*.73,.78,2.2],[s*.75,.69,2.19],[s*.34,.69,2.3]], mats.tail, [s*.7,.2,.8])
  cyl(`Tail_ring_${side}`, 'Glass_Lights', .065,.065,.014,[s*.51,.735,2.288],mats.chrome,[Math.PI/2,0,0],[s*.7,.2,.83])
}

// Mazda-inspired five-sided grille with a fine dark mesh and lower chrome wing.
const grilleShape=new THREE.Shape()
grilleShape.moveTo(-.52,.82); grilleShape.lineTo(.52,.82); grilleShape.lineTo(.49,.67)
grilleShape.lineTo(.31,.49); grilleShape.lineTo(0,.43); grilleShape.lineTo(-.31,.49); grilleShape.lineTo(-.49,.67); grilleShape.closePath()
add('Front_grille_dark','Glass_Lights',new THREE.ShapeGeometry(grilleShape),mats.grille,[0,0,-2.41],[0,0,0],[0,.16,-1.45])
for(let row=0;row<7;row++) for(let col=-7;col<=7;col++) {
  const y=.49+row*.046, x=col*.065+(row%2)*.032
  const width=y<.66 ? .3+(y-.49)*1.2 : .5
  if(Math.abs(x)>width-.025) continue
  ball(`Grille_cell_${row}_${col}`,'Glass_Lights',[.014,.008,.004],[x,y,-2.423],mats.steel,[0,.2,-1.45])
}
tube('Grille_chrome_surround', 'Glass_Lights', [[-.52,.82,-2.43],[-.49,.67,-2.43],[-.31,.49,-2.43],[0,.43,-2.43],[.31,.49,-2.43],[.49,.67,-2.43],[.52,.82,-2.43]], .013, mats.chrome, [0,.38,-1.45])
cyl('Front_Mazda_emblem', 'Glass_Lights', .067,.067,.013,[0,.7,-2.436],mats.chrome,[Math.PI/2,0,0],[0,.4,-1.5])
tube('Front_emblem_wings', 'Glass_Lights', [[-.045,.707,-2.45],[0,.671,-2.45],[.045,.707,-2.45]], .007, mats.dark, [0,.4,-1.5])
cyl('Rear_Mazda_emblem', 'Glass_Lights', .053,.053,.012,[0,.84,2.31],mats.chrome,[Math.PI/2,0,0],[0,.35,1.35])
for (const s of [-1,1]) box(`Fog_lamp_${s<0?'L':'R'}`, 'Glass_Lights', [.15,.04,.014],[s*.59,.48,-2.36],mats.lamp,[0,0,0],[s*.8,.05,-1.42])

// Four wheels: tires, alloy rims, spokes, hubs, and disc brakes remain independent parts.
for (const axle of ['front','rear']) for (const s of [-1,1]) {
  const z = axle==='front' ? -1.365 : 1.36
  const side = s<0?'L':'R', tag=`${axle}_${side}`, wx=s*.786
  const exp=[s*1.55,-.2,axle==='front'?-.28:.28]
  add(`Tire_${tag}`, 'Wheels_Brakes', new THREE.TorusGeometry(.255,.075,12,30), mats.tire, [wx,.34,z], [0,Math.PI/2,0], exp)
  cyl(`Alloy_rim_${tag}`, 'Wheels_Brakes', .235,.235,.052,[wx+s*.08,.34,z],mats.silver,[0,0,Math.PI/2],[s*1.68,-.2,z*.25])
  cyl(`Wheel_hub_${tag}`, 'Wheels_Brakes', .055,.055,.068,[wx+s*.117,.34,z],mats.chrome,[0,0,Math.PI/2],[s*1.75,-.2,z*.25])
  cyl(`Brake_disc_${tag}`, 'Wheels_Brakes', .185,.185,.024,[wx-s*.066,.34,z],mats.steel,[0,0,Math.PI/2],[s*1.08,-.45,z*.2])
  box(`Brake_caliper_${tag}`, 'Wheels_Brakes', [.07,.12,.09],[wx-s*.067,.46,z-.055],mats.copper,[0,0,0],[s*1.1,-.47,z*.2])
  for (let i=0;i<5;i++) {
    const a=i*Math.PI*2/5
    const spoke=box(`Rim_spoke_${tag}_${i+1}`, 'Wheels_Brakes', [.028,.145,.024], [wx+s*.117,.34+Math.cos(a)*.115,z+Math.sin(a)*.115], mats.chrome,[a,0,0],[s*1.73,-.2,z*.25])
    spoke.rotation.x=a
  }
}

// Interior, intentionally visible once the outer panels are separated.
box('Cabin_floor', 'Cabin', [1.37,.06,2.65],[0,.51,.16],mats.cabin,[0,0,0],[0,.45,0])
box('Dashboard', 'Cabin', [1.4,.17,.31],[0,.94,-.88],mats.cabin,[0,0,0],[0,1.12,-.57])
box('Instrument_cluster', 'Cabin', [.29,.095,.055],[-.34,1.045,-.96],mats.blackTrim,[0,0,0],[-.34,1.2,-.45])
box('Infotainment_display', 'Cabin', [.25,.11,.021],[.05,1.105,-.97],mats.blackTrim,[0,0,0],[.1,1.28,-.52])
box('Center_console', 'Cabin', [.23,.12,.85],[0,.66,-.36],mats.leather,[0,0,0],[0,.98,-.2])
cyl('Steering_wheel', 'Cabin', .16,.16,.03,[-.37,1.025,-.69],mats.dark,[Math.PI/2,0,0],[-.48,1.38,-.6])
cyl('Steering_hub', 'Cabin', .058,.058,.038,[-.37,1.025,-.66],mats.chrome,[Math.PI/2,0,0],[-.48,1.4,-.6])
tube('Steering_column', 'Cabin', [[-.37,1.02,-.67],[-.37,.94,-.86],[-.34,.85,-1]],.028,mats.steel,[-.42,1.22,-.7])
for (const row of ['front','rear']) for (const s of [-1,1]) {
  const z=row==='front' ? -.38 : .81, x=s*.38, tag=`${row}_${s<0?'L':'R'}`
  box(`Seat_base_${tag}`, 'Cabin', [.41,.13,.44],[x,.65,z],mats.leather,[0,0,0],[s*.73,1.35,z*.2])
  box(`Seat_back_${tag}`, 'Cabin', [.4,.51,.13],[x,.91,z+.19],mats.leather,[-.1,0,0],[s*.76,1.54,z*.2])
  box(`Headrest_${tag}`, 'Cabin', [.25,.14,.11],[x,1.23,z+.22],mats.leather,[0,0,0],[s*.8,1.73,z*.2])
  box(`Seat_rail_${tag}`, 'Cabin', [.32,.03,.4],[x,.55,z],mats.steel,[0,0,0],[s*.55,.65,z*.18])
}

// Transverse four-cylinder engine and its service-visible subassemblies.
box('Engine_block_I4', 'Powertrain', [.72,.45,.49],[.08,.69,-1.57],mats.engine,[0,0,0],[.12,1.1,-1.7])
box('Cylinder_head', 'Powertrain', [.72,.16,.48],[.08,.99,-1.57],mats.silver,[0,0,0],[.16,1.35,-1.75])
box('Valve_cover', 'Powertrain', [.69,.075,.44],[.08,1.105,-1.57],mats.blackTrim,[0,0,0],[.18,1.57,-1.9])
box('Oil_pan', 'Powertrain', [.66,.13,.42],[.08,.4,-1.57],mats.steel,[0,0,0],[.08,.25,-1.9])
for (let i=0;i<4;i++) {
  const x=-.22+i*.2
  cyl(`Ignition_coil_${i+1}`, 'Powertrain', .035,.035,.09,[x,1.16,-1.57],mats.dark,[0,0,0],[x*.9,1.73,-1.9])
  cyl(`Piston_assembly_${i+1}`, 'Powertrain', .048,.048,.15,[x,.74,-1.56],mats.chrome,[0,0,0],[x*.8,1.23,-2.13])
  tube(`Exhaust_runner_${i+1}`, 'Powertrain', [[x,.86,-1.32],[x,.76,-1.12],[x*.6,.57,-1.03]],.022,mats.copper,[x*.8,.75,-1.25])
}
box('Intake_manifold', 'Powertrain', [.7,.18,.16],[.07,.91,-1.96],mats.dark,[0,0,0],[.13,1.45,-2.17])
box('Air_filter_box', 'Powertrain', [.34,.21,.33],[-.52,.83,-1.83],mats.blackTrim,[0,0,0],[-.87,1.25,-2.11])
tube('Intake_hose', 'Powertrain', [[-.51,.9,-1.83],[-.31,1.01,-1.96],[-.13,.97,-1.99]],.055,mats.dark,[-.56,1.4,-2.24])
box('Battery', 'Powertrain', [.26,.18,.18],[.55,.8,-1.97],mats.blackTrim,[0,0,0],[.89,1.3,-2.27])
box('Radiator', 'Powertrain', [1.08,.46,.08],[0,.78,-2.13],mats.steel,[0,0,0],[0,1.24,-2.57])
cyl('Cooling_fan', 'Powertrain', .19,.19,.04,[0,.78,-2.047],mats.dark,[Math.PI/2,0,0],[0,1.3,-2.35])
box('Transaxle_6AT', 'Powertrain', [.42,.34,.4],[-.47,.62,-1.42],mats.engine,[0,0,0],[-.65,.5,-1.67])
for (const s of [-1,1]) tube(`Front_halfshaft_${s<0?'L':'R'}`, 'Powertrain', [[s*.32,.4,-1.36],[s*.56,.37,-1.36],[s*.77,.34,-1.365]],.03,mats.steel,[s*.52,-.1,-.55])

// Platform, suspension, exhaust and steering details.
for (const s of [-1,1]) {
  const side=s<0?'L':'R'
  box(`Longitudinal_rail_${side}`, 'Chassis_Suspension', [.085,.11,3.55],[s*.48,.31,0],mats.steel,[0,0,0],[s*.49,-.95,0])
  tube(`Front_control_arm_${side}`, 'Chassis_Suspension', [[s*.4,.35,-1.05],[s*.72,.33,-1.37],[s*.47,.35,-1.64]],.035,mats.silver,[s*.72,-.7,-.52])
  tube(`Rear_trailing_arm_${side}`, 'Chassis_Suspension', [[s*.42,.34,1.05],[s*.72,.33,1.36],[s*.48,.35,1.63]],.032,mats.silver,[s*.7,-.73,.6])
  cyl(`Front_strut_${side}`, 'Chassis_Suspension', .047,.047,.42,[s*.71,.64,-1.365],mats.steel,[0,0,s*.17],[s*.96,.02,-.6])
  cyl(`Rear_damper_${side}`, 'Chassis_Suspension', .038,.038,.36,[s*.68,.59,1.36],mats.steel,[0,0,s*.15],[s*.92,-.06,.62])
  for (const [axle,z] of [['front',-1.365],['rear',1.36]]) {
    const pts=[]
    for(let k=0;k<=20;k++){const a=k*Math.PI*2*3.5/20;pts.push([s*.64+Math.cos(a)*.07,.48+k*.015,z+Math.sin(a)*.07])}
    tube(`${axle}_spring_${side}`,'Chassis_Suspension',pts,.011,mats.chrome,[s*.89,-.3,z*.31])
  }
}
box('Front_subframe','Chassis_Suspension',[1.18,.08,.16],[0,.27,-1.48],mats.steel,[0,0,0],[0,-.85,-.75])
box('Rear_torsion_beam','Chassis_Suspension',[1.26,.08,.14],[0,.27,1.36],mats.steel,[0,0,0],[0,-.95,.75])
box('Fuel_tank','Chassis_Suspension',[.84,.17,.54],[0,.35,.92],mats.dark,[0,0,0],[0,-.95,.72])
tube('Exhaust_downpipe','Chassis_Suspension',[[.12,.54,-1.12],[.08,.34,-.65],[.1,.24,.2],[.15,.24,1.36],[.17,.32,2.15]],.039,mats.steel,[.18,-.95,.4])
box('Center_muffler','Chassis_Suspension',[.28,.13,.54],[.15,.24,.8],mats.silver,[0,0,0],[.28,-1.08,.7])
box('Rear_muffler','Chassis_Suspension',[.48,.16,.28],[.16,.28,1.97],mats.silver,[0,0,0],[.26,-1.12,1.38])
tube('Exhaust_tip','Chassis_Suspension',[[.17,.31,2.04],[.2,.31,2.34]],.037,mats.chrome,[.3,-1.1,1.55])

// Keep the complete powertrain beneath the hood in the assembled state.
for (const part of root.children) if (part.userData.category === 'Powertrain') {
  part.scale.y *= .65
  part.position.y = .25 + (part.position.y - .25) * .65
}

// The reference assemblies carry the visible mechanical detail. Remove the early
// block prototypes so they cannot obscure that geometry in the finished GLB.
for (const part of [...root.children]) if (['Powertrain','Chassis_Suspension'].includes(part.userData.category)) root.remove(part)
count.set('Powertrain', 0)
count.set('Chassis_Suspension', 0)

const totals = Object.fromEntries(count)
const partCount = [...count.values()].reduce((a,b)=>a+b,0)
if (partCount < 60 || count.size < 6) throw new Error(`Model too sparse: ${partCount} parts across ${count.size} groups`)
const output = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/models/mazda3-sedan-2020.glb')
await fs.mkdir(path.dirname(output), { recursive: true })
const originalGlb = Buffer.from(await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true, includeCustomExtensions: false }))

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
function addReferenceInternals(baseBytes, referenceBytes) {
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
  const children = [], donorCounts = { Powertrain: 0, Chassis_Suspension: 0, Wheels_Brakes: 0 }
  for (const node of b.nodes || []) {
    const name = node.name || ''
    const category = name.startsWith('Engine component') || name.startsWith('Drivetrain component') ? 'Powertrain'
      : name.startsWith('Chassis component') ? 'Chassis_Suspension'
      : name.startsWith('Brake ') ? 'Wheels_Brakes' : null
    if (!category || node.mesh === undefined) continue
    const n = clone(node), mesh = b.meshes[node.mesh]
    const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity]
    for (const p of mesh.primitives) {
      const pos = b.accessors[p.attributes.POSITION]
      if (!pos?.min || !pos?.max) continue
      for (let k=0;k<3;k++) { min[k]=Math.min(min[k],pos.min[k]); max[k]=Math.max(max[k],pos.max[k]) }
    }
    const center = min.map((v,k) => Number.isFinite(v) ? (v+max[k])/2 : 0)
    const side = center[0] < -.08 ? -1 : center[0] > .08 ? 1 : 0
    const fore = center[2] > .2 ? 1 : center[2] < -.2 ? -1 : 0
    n.mesh += offsets.meshes
    n.name = `Detail_${name.replaceAll(' ', '_')}`
    n.extras = { ...n.extras, category, part: true,
      explode: category === 'Powertrain' ? [side*.35,1.05,fore*.8] : category === 'Wheels_Brakes' ? [side*1.5,-.25,fore*.32] : [side*.7,-.65,fore*.45] }
    children.push(a.nodes.length)
    a.nodes.push(n)
    donorCounts[category]++
  }
  const parentIndex = a.nodes.length
  // Source pickup points toward +Z. Rotate it to the Mazda's -Z nose and fit the wheelbase.
  a.nodes.push({ name: 'Detailed_Engine_Frame_Drivetrain', children,
    rotation: [0,1,0,0], scale: [.93,.70,.78], extras: { source: 'User-provided pickup GLB; illustrative fit, not Mazda OEM geometry' } })
  a.scenes[a.scene || 0].nodes.push(parentIndex)
  a.buffers = [{ byteLength: base.bin.length + donor.bin.length }]
  a.extensionsUsed = [...new Set([...(a.extensionsUsed || []), ...(b.extensionsUsed || [])])]
  return { bytes: encodeGlb(a, Buffer.concat([base.bin, donor.bin])), donorCounts }
}

const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/source/pickup_nang_cap_hoan_chinh.glb')
const { bytes: glb, donorCounts } = addReferenceInternals(originalGlb, await fs.readFile(source))
await fs.writeFile(output, glb)
console.log(JSON.stringify({ output, bytes: glb.length, partCount: partCount + Object.values(donorCounts).reduce((a,b)=>a+b,0), groups: totals, referenceInternals: donorCounts }, null, 2))
