/** Original, illustrative Mazda3 sedan (2020) GLB. Run from paperclip with: node ui/scripts/generate-mazda3-model.mjs */
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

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
  upholstery: new THREE.MeshStandardMaterial({ color: 0x242327, roughness: .74, side: THREE.DoubleSide }),
  leatherInset: new THREE.MeshStandardMaterial({ color: 0x322e31, roughness: .8 }),
  stitching: new THREE.MeshStandardMaterial({ color: 0x79666a, roughness: .88 }),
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
// Coordinates: X across, Y up, Z back. Length 4.66 m; 2.725 m wheelbase.
// Smooth side shells wrap the wheel arches. A low floor keeps the mechanical assemblies visible.
add('Lower_unibody','Body',new RoundedBoxGeometry(1.43,.057,2.93,3,.028),mats.steel,[0,.401,.45],[0,0,0],[0,-.9,0])
const profile = (z, knots) => {
  for (let i=1;i<knots.length;i++) if (z <= knots[i][0]) {
    const t=Math.max(0,Math.min(1,(z-knots[i-1][0])/(knots[i][0]-knots[i-1][0])))
    const s=t*t*(3-2*t)
    return knots[i-1][1]*(1-s)+knots[i][1]*s
  }
  return knots.at(-1)[1]
}
const halfWidth = z => profile(z,[[-2.17,.754],[-1.65,.885],[-.6,.874],[.8,.865],[1.65,.87],[2.15,.777]])
const upperLine = z => profile(z,[[-2.17,.755],[-1.68,.858],[-1.10,.905],[-.45,.918],[.61,.936],[1.52,.907],[2.15,.831]])
const axles = [-1.365, 1.36]
const archRadius = .359
const archHeight = .342
const rockerHeight = .328
const skinWidth = (z, v) => halfWidth(z) - .055 * (1-v)**3 + .043*Math.sin(Math.PI*v)**2 - .012*Math.cos(z*1.55)*Math.sin(Math.PI*v)
const archFloor = z => {
  const dist = Math.min(...axles.map(axle => Math.abs(z-axle)))
  return dist < archRadius ? archHeight + Math.sqrt(archRadius**2-dist**2) : rockerHeight
}
const sections = [
  ['Front_fender', -2.17, -.975, -.58],
  ['Front_door', -.972, .092, -.17],
  ['Rear_door', .095, .997, .38],
  ['Rear_quarter', 1.000, 2.15, .7],
]
for (const side of [-1,1]) {
  const label = side < 0 ? 'L' : 'R'
  for (const [name, start, end, fore] of sections) {
    sculptedPanel(name+'_'+label,'Body',90,15,(u,v) => {
      const z = start+(end-start)*u
      const base = archFloor(z), top = upperLine(z), y = base+(top-base)*v
      return [side*skinWidth(z,(y-rockerHeight)/(top-rockerHeight)), y, z]
    },mats.red,[side*(name.endsWith('door') ? 1.55 : 1.15),.22,fore])
  }
  for (const [name, axle] of [['Front',axles[0]],['Rear',axles[1]]]) {
    const points = Array.from({length:33},(_,i) => {
      const angle = Math.PI*i/32, z = axle-archRadius*Math.cos(angle), y = archHeight+archRadius*Math.sin(angle)
      return [side*(skinWidth(z,(y-rockerHeight)/(upperLine(z)-rockerHeight))-.006), y-.006, z]
    })
    tube(name+'_wheel_arch_'+label,'Body',points,.007,mats.redDark,[side*1.13,.19,axle*.37])
  }
  const sill = new RoundedBoxGeometry(.057,.046,1.99,3,.02)
  add('Side_sill_'+label,'Body',sill,mats.redDark,[side*.835,.329,.011],[0,0,0],[side*.74,-.32,0])
  for (const z of [-.16,.815]) {
    add('Door_handle_'+label+'_'+(z<0?'front':'rear'),'Body',new RoundedBoxGeometry(.024,.024,.132,4,.010),mats.red,[side*(halfWidth(z)+.012),upperLine(z)-.08,z],[0,0,0],[side*1.6,.24,z*.40])
  }
  add('Mirror_mount_'+label,'Body',new RoundedBoxGeometry(.16,.042,.065,3,.02),mats.blackTrim,[side*.89,1.005,-.74],[0,0,0],[side*1.57,.86,-.39])
  ball('Mirror_housing_'+label,'Body',[.118,.055,.095],[side*.977,1.035,-.742],mats.red,[side*1.59,.88,-.42])
}
function deck(name, start, end, crown, direction) {
  sculptedPanel(name,'Body',42,34,(u,v) => {
    const z = start+(end-start)*v, width = halfWidth(z)-.005, t = u*2-1
    const lip = Math.max(0,name==='Hood_skin'? 1-v*7 : (v-.86)/.14)**2
    const falloff = Math.sqrt(Math.max(0,1-t**4))
    return [width*t, upperLine(z)+crown*(1-t*t)*(1-lip), z+(name==='Hood_skin'?-1:1)*.155*lip*falloff]
  },mats.red,direction)
}
deck('Hood_skin',-2.17,-1.085,.054,[0,1.14,-.56])
deck('Trunk_lid',1.52,2.15,.035,[0,1.04,.8])
// Curved fascia returns to the ends of the left and right fenders.
for (const [name, forward, edgeZ] of [['Front_bumper',true,-2.17],['Rear_bumper',false,2.15]]) {
  sculptedPanel(name,'Body',56,30,(u,v) => {
    const t = u*2-1, zBend = Math.sqrt(Math.max(0,1-t**4))
    const y = .30+(upperLine(edgeZ)-.30)*v+.022*zBend*Math.sin(Math.PI*v)
    return [skinWidth(edgeZ,v)*t,y,edgeZ+(forward?-1:1)*(.159+.019*Math.sin(Math.PI*v))*zBend]
  },mats.red,[0,.1,forward?-1.55:1.6])
}

// Curved canopy with shared glass edges and separate pillars.
const roofFront = -.39, roofRear = .89
function roofEdge(z) {
  const v = (z-roofFront)/(roofRear-roofFront)
  return [profile(v,[[0,.604],[.45,.642],[1,.576]]), 1.395+.044*Math.sin(Math.PI*v)]
}
sculptedPanel('Roof_panel','Body',40,38,(u,v) => {
  const z = roofFront+(roofRear-roofFront)*v, [w,y] = roofEdge(z), t = u*2-1
  return [w*t,y+.039*(1-t*t),z]
},mats.red,[0,1.52,.04])
function endGlass(name, z0, z1, exp) {
  const [endX,endY] = roofEdge(z1)
  const bottomX = halfWidth(z0)-.018, bottomY = upperLine(z0)+.009
  sculptedPanel(name,'Glass_Lights',42,24,(u,v) => {
    const t = u*2-1, bulge = Math.sin(Math.PI*v)
    return [
      THREE.MathUtils.lerp(bottomX,endX,v)*t,
      THREE.MathUtils.lerp(bottomY,endY,v)+(.01*(1-v)+.039*v)*(1-t*t),
      THREE.MathUtils.lerp(z0,z1,v) + (z0<0?-1:1)*.04*bulge*(1-t*t),
    ]
  },mats.glass,exp)
}
endGlass('Windshield',-1.085,roofFront,[0,.88,-.85])
endGlass('Rear_windshield',1.52,roofRear,[0,.89,.81])
for (const side of [-1,1]) {
  const label=side<0?'L':'R'
  const topEdge = z => {
    if (z >= roofFront && z <= roofRear) return roofEdge(z)
    const atFront = z<roofFront, z0 = atFront ? -1.085 : 1.52, z1 = atFront ? roofFront : roofRear
    const [x,y] = roofEdge(z1), v = THREE.MathUtils.clamp((z-z0)/(z1-z0),0,1)
    return [THREE.MathUtils.lerp(halfWidth(z0)-.018,x,v), THREE.MathUtils.lerp(upperLine(z0)+.009,y,v)]
  }
  function sideWindow(z,v) {
    const [w,y] = topEdge(z)
    return [side*THREE.MathUtils.lerp(halfWidth(z)-.017,w,v),THREE.MathUtils.lerp(upperLine(z)+.008,y,v),z]
  }
  for (const [name, start, end, fore] of [['Front_side_glass',-1.071,.101,-.2],['Rear_side_glass',.136,1.287,.44]]) {
    sculptedPanel(name+'_'+label,'Glass_Lights',49,10,(u,v) => sideWindow(start+(end-start)*u,v),mats.glass,[side*1.12,.78,fore])
  }
  sculptedPanel('C_pillar_sail_'+label,'Body',20,12,(u,v) => {
    const z=THREE.MathUtils.lerp(1.02-.13*v,1.52,u)
    return sideWindow(z,THREE.MathUtils.lerp(.98,v,u))
  },mats.red,[side*.77,1.13,.76])
  sculptedPanel('Rear_quarter_glass_'+label,'Glass_Lights',15,9,(u,v) => {
    const z=THREE.MathUtils.lerp(1.287,1.49,u)
    return sideWindow(z,v)
  },mats.glass,[side*1.06,.74,.57])
  for (const [name,start,end] of [['A_pillar',-1.085,roofFront],['Roof_rail',roofFront,roofRear],['C_pillar',roofRear,1.52]]) {
    const span = Array.from({length:16},(_,i)=>sideWindow(start+(end-start)*i/15,1))
    tube(name+'_'+label,'Body',span,name==='C_pillar'?.024:.014,mats.red,[side*.59,1.10,(start+end)*.33])
  }
  tube('B_pillar_'+label,'Body',[sideWindow(.119,0),sideWindow(.119,.52),sideWindow(.119,1)],.018,mats.blackTrim,[side*.86,.85,.05])
  tube('Window_chrome_'+label,'Glass_Lights',Array.from({length:24},(_,i)=>sideWindow(-1.075+2.59*i/23,0)),.006,mats.chrome,[side*1.03,.57,0])
  sculptedPanel('Headlamp_'+label,'Glass_Lights',24,8,(u,v) => {
    const x=.47+.30*u
    const y=.688+.035*u+.058*v*Math.sin(Math.PI*(.12+.79*u))
    return [side*x,y,-2.354+.16*u**2]
  },mats.blackTrim,[side*.75,.24,-.65])
  tube('Headlamp_LED_'+label,'Glass_Lights',[[side*.49,.719,-2.36],[side*.64,.739,-2.307],[side*.754,.745,-2.211]],.007,mats.lamp,[side*.75,.24,-.65])
  ball('Projector_'+label,'Glass_Lights',[.024,.022,.012],[side*.605,.72,-2.326],mats.lamp,[side*.76,.24,-.66])
  const lampZ=2.273
  plane3('Tail_lamp_'+label,'Glass_Lights',[[side*.39,.82,2.305],[side*.72,.811,2.248],[side*.748,.733,2.230],[side*.39,.734,2.305]],mats.tail,[side*.7,.2,.8])
  for (const [x,r] of [[.53,.034],[.648,.026]]) {
    add('Tail_LED_'+label+'_'+x,'Glass_Lights',new THREE.TorusGeometry(r,.005,7,32),mats.tail,[side*x,.776,lampZ+(x<.6?.023:.003)],[0,side*.30,0],[side*.71,.24,.80])
  }
}

// Mazda-inspired five-sided grille with a fine dark mesh and lower chrome wing.
const grilleShape=new THREE.Shape()
grilleShape.moveTo(-.52,.751); grilleShape.lineTo(.52,.751); grilleShape.lineTo(.49,.67)
grilleShape.lineTo(.31,.49); grilleShape.lineTo(0,.43); grilleShape.lineTo(-.31,.49); grilleShape.lineTo(-.49,.67); grilleShape.closePath()
add('Front_grille_dark','Glass_Lights',new THREE.ShapeGeometry(grilleShape),mats.grille,[0,0,-2.348],[0,0,0],[0,.16,-1.45])
const grilleCells = []
for(let row=0;row<7;row++) for(let col=-7;col<=7;col++) {
  const y=.49+row*.040, x=col*.065+(row%2)*.032
  const width=y<.66 ? .3+(y-.49)*1.2 : .5
  if(Math.abs(x)>width-.025) continue
  grilleCells.push(new THREE.SphereGeometry(1,8,6).scale(.014,.008,.004).translate(x,y,-2.356))
}
add('Grille_mesh','Glass_Lights',mergeGeometries(grilleCells),mats.steel,[0,0,0],[0,0,0],[0,.2,-1.45])
tube('Grille_chrome_surround', 'Glass_Lights', [[-.52,.751,-2.361],[-.49,.67,-2.361],[-.31,.49,-2.361],[0,.43,-2.361],[.31,.49,-2.361],[.49,.67,-2.361],[.52,.751,-2.361]], .013, mats.chrome, [0,.38,-1.45])
cyl('Front_Mazda_emblem', 'Glass_Lights', .051,.051,.013,[0,.7,-2.368],mats.chrome,[Math.PI/2,0,0],[0,.4,-1.5])
tube('Front_emblem_wings', 'Glass_Lights', [[-.045,.707,-2.379],[0,.671,-2.379],[.045,.707,-2.379]], .007, mats.dark, [0,.4,-1.5])
cyl('Rear_Mazda_emblem', 'Glass_Lights', .053,.053,.012,[0,.84,2.31],mats.chrome,[Math.PI/2,0,0],[0,.35,1.35])
for (const side of [-1,1]) {
  const name=side<0?'L':'R'
  sculptedPanel('Front_lower_intake_'+name,'Body',20,7,(u,v) => [
    side*(.5+.217*u),.363+.04*u+.043*v*Math.sin(Math.PI*(.08+.86*u)),-2.334+.101*u*u,
  ],mats.blackTrim,[side*.45,.08,-1.32])
}

// Tires remain separate from the four detailed alloy rims.
const tireProfile = [
  [.218,-.098],[.254,-.105],[.291,-.102],[.318,-.088],[.332,-.065],
  [.335,-.038],[.335,.038],[.332,.065],[.318,.088],[.291,.102],
  [.254,.105],[.218,.098],[.218,-.098],
].map(([r,y]) => new THREE.Vector2(r,y))
const tireGeometry = new THREE.LatheGeometry(tireProfile,72)
for (const [axle,z] of [['front',axles[0]],['rear',axles[1]]]) for (const side of [-1,1]) {
  const tag = axle+'_'+(side<0?'L':'R')
  add('Tire_'+tag,'Wheels_Brakes',tireGeometry,mats.tire,[side*.786,.337,z],[0,0,Math.PI/2],[side*1.53,-.20,z*.22])
}

// Rear bench, dash and trim fitted to the curved cabin.
function rounded(name, size, radius, pos, mat, rot, exp) {
  return add(name,'Cabin',new RoundedBoxGeometry(...size,5,radius),mat,pos,rot,exp)
}
rounded('Cabin_carpet',[1.40,.055,2.36],.024,[0,.506,.09],mats.belt,[0,0,0],[0,.45,0])
sculptedPanel('Dashboard_skin','Cabin',34,23,(u,v) => {
  const t=u*2-1, x=t*.745, y=.75+.20*Math.sin(v*Math.PI*.63)+.028*(1-t*t)
  return [x,y,-.755-.293*v+.055*t*t]
},mats.upholstery,[0,1.09,-.63])
sculptedPanel('Dashboard_lower','Cabin',34,18,(u,v) => {
  const t=u*2-1
  return [t*.745,.61+.147*v+.028*(1-t*t),-.84+.087*v+.055*t*t]
},mats.upholstery,[0,1.09,-.63])
tube('Dashboard_trim','Cabin',[[-.72,.843,-.82],[-.32,.843,-.872],[.27,.83,-.884],[.72,.835,-.82]],.017,mats.silver,[0,1.17,-.63])
rounded('Instrument_binnacle',[.325,.103,.125],.043,[-.368,.947,-.89],mats.blackTrim,[.05,0,0],[-.33,1.29,-.48])
rounded('Infotainment_display',[.239,.066,.024],.011,[.046,.994,-.925],mats.blackTrim,[-.15,-.04,0],[.06,1.32,-.54])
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
for(const side of [-1,1]) for(const [tag,start,end] of [['Front',-.94,.068],['Rear',.137,.99]]) {
  const label=side<0?'L':'R'
  const z=(start+end)*.5
  sculptedPanel(tag+'_door_card_'+(side<0?'L':'R'),'Cabin',25,14,(u,v)=>{
    const z=THREE.MathUtils.lerp(start,end,u), y=THREE.MathUtils.lerp(.48,upperLine(z)-.022,v)
    return [side*(halfWidth(z)-.066-.033*Math.sin(Math.PI*v)),y,z]
  },mats.upholstery,[side*1.32,.37,tag==='Front'?-.22:.37])
  rounded(tag+'_door_armrest_'+label,[.10,.074,.46],.033,[side*.755,.746,z],mats.leatherInset,[0,0,0],[side*1.29,.39,tag==='Front'?-.22:.37])
  tube(tag+'_door_trim_'+label,'Cabin',[[side*.785,.832,z-.30],[side*.773,.829,z],[side*.79,.81,z+.27]],.007,mats.silver,[side*1.32,.37,tag==='Front'?-.22:.37])
}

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
  attach(a,b,offsets.meshes)
  a.buffers = [{ byteLength: base.bin.length + donor.bin.length }]
  a.extensionsUsed = [...new Set([...(a.extensionsUsed || []), ...(b.extensionsUsed || [])])]
  return encodeGlb(a, Buffer.concat([base.bin, donor.bin]))
}

function addReferenceInternals(a,b,meshOffset) {
  const children = []
  for (const node of b.nodes || []) {
    const name = node.name || ''
    const category = name.startsWith('Engine component') || name.startsWith('Drivetrain component') ? 'Powertrain'
      : name.startsWith('Chassis component') ? 'Chassis_Suspension'
      : name.startsWith('Brake ') ? 'Wheels_Brakes' : null
    if (!category || node.mesh === undefined) continue
    const n = structuredClone(node), mesh = b.meshes[node.mesh]
    const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity]
    for (const p of mesh.primitives) {
      const pos = b.accessors[p.attributes.POSITION]
      if (!pos?.min || !pos?.max) continue
      for (let k=0;k<3;k++) { min[k]=Math.min(min[k],pos.min[k]); max[k]=Math.max(max[k],pos.max[k]) }
    }
    const center = min.map((v,k) => Number.isFinite(v) ? (v+max[k])/2 : 0)
    const side = center[0] < -.08 ? -1 : center[0] > .08 ? 1 : 0
    const fore = center[2] > .2 ? 1 : center[2] < -.2 ? -1 : 0
    n.mesh += meshOffset
    n.name = `Detail_${name.replaceAll(' ', '_')}`
    n.extras = { ...n.extras, category, part: true,
      explode: category === 'Powertrain' ? [side*.35,1.05,fore*.8] : category === 'Wheels_Brakes' ? [side*1.5,-.25,fore*.32] : [side*.7,-.65,fore*.45] }
    children.push(a.nodes.length)
    a.nodes.push(n)
  }
  const parentIndex = a.nodes.length
  // Source pickup points toward +Z. Rotate it to the Mazda's -Z nose and fit the wheelbase.
  a.nodes.push({ name: 'Detailed_Engine_Frame_Drivetrain', children,
    rotation: [0,1,0,0], scale: [.93,.70,.78], extras: { source: 'User-provided pickup GLB; illustrative fit, not Mazda OEM geometry' } })
  a.scenes[a.scene || 0].nodes.push(parentIndex)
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

const sourceDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/source')
const source = filename => fs.readFile(path.join(sourceDir,filename))
let glb = mergeGlb(originalGlb,await source('pickup_nang_cap_hoan_chinh.glb'),addReferenceInternals)
const sourcedParts = [
  ['mint-seat.glb','car-front-seat',[-1,1].map(side => ({
    name:side<0?'Driver_seat':'Passenger_seat',category:'Cabin',
    position:[side*.368,.881,-.235],scale:.383,euler:[0,Math.PI,0],explode:[side*.76,1.42,-.26],
  }))],
  ['mint-wheel.glb','car-steering-wheel',[{
    name:'Steering_wheel',category:'Cabin',position:[-.376,.943,-.722],scale:.182,euler:[-.29,0,0],explode:[-.43,1.36,-.58],
  }]],
  ['mint-rim.glb','alloy-wheel-rim',axles.flatMap((z,i)=>[-1,1].map(side=>({
    name:`Alloy_rim_${i?'rear':'front'}_${side<0?'L':'R'}`,category:'Wheels_Brakes',
    position:[side*.875,.337,z],scale:.246,euler:[0,side*Math.PI/2,0],explode:[side*1.72,-.20,z*.22],
  })))],
]
for (const [file,slug,placements] of sourcedParts) {
  glb = mergeGlb(glb,await source(file),(a,b,offset) =>
    addMintParts(a,b,offset,`https://mint.gg/free-3d-models/${slug}`,placements))
}
const groups = {}
for (const node of decodeGlb(glb).json.nodes) {
  const category = node.extras?.part ? node.extras.category : undefined
  if (category) groups[category] = (groups[category] || 0) + 1
}
const partCount = Object.values(groups).reduce((a,b)=>a+b,0)
if (partCount < 300 || Object.keys(groups).length !== 6) throw new Error('Incomplete generated Mazda model')
await fs.writeFile(output, glb)
console.log(JSON.stringify({ output, bytes: glb.length, partCount, groups }, null, 2))
