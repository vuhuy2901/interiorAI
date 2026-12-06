import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { describePart, normalizePartSearch, placePartTag, type PartCategory } from "./mazda-part-catalog";
import { MazdaPartSelection } from "./mazda-part-selection";

const bytes = readFileSync(new URL("../../../public/models/mazda3-sketchup.glb", import.meta.url));
const glb = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
const nodes = glb.nodes.filter((n: {extras?: {part?: boolean}}) => n.extras?.part) as Array<{name:string;extras:{category:PartCategory;door?:string;wheel?:string;trunk?:boolean}}>;
describe("Mazda part catalogue", () => {
  it("identifies every shipped part, precomputing search once per part", () => {
    const catalog=nodes.map(n=>describePart(n.name,n.extras.category,n.extras));
    expect(nodes.length).toBeGreaterThan(500);
    expect(catalog.filter(n=>!n.identified).map(n=>n.sourceName)).toEqual([]);
    for (const term of ["ghe","can so","dong co","cop","phanh"]) expect(catalog.filter(n=>n.search.includes(term)).length).toBeGreaterThan(0);
    expect(normalizePartSearch("Động cơ")).toBe("dong co");
  });
  it("uses numbered donor names without guessing internal mechanical identity", () => {
    const info=describePart("Engine_014","Powertrain");
    expect(info.title).toBe("Chi tiết động cơ · 014"); expect(info.description).toContain("chưa có tên riêng");
    expect(describePart("Front_door_L","Body",{door:"front_L"}).assembly).toBe("Cửa trước trái");
    expect(describePart("Trunk_lid","Body",{trunk:true}).assembly).toBe("Cốp & khoang hành lý");
    expect(describePart("unknown","Cabin").identified).toBe(false);
  });
  it("keeps the tag inside desktop and mobile viewport edges", () => {
    for(const [w,h,tw,th] of [[1200,700,264,140],[320,360,220,150]]) for(const x of [0,w/2,w]) for(const y of [0,h/2,h]) {
      const pos=placePartTag(x,y,w,h,tw,th);
      expect(pos.left).toBeGreaterThanOrEqual(12);expect(pos.left+tw).toBeLessThanOrEqual(w-12);
      expect(pos.top).toBeGreaterThanOrEqual(12);expect(pos.top+th).toBeLessThanOrEqual(h-12);
    }
  });
});
function fixture(reducedMotion = false) {
  const style=()=>({visibility:"",transform:"",transformOrigin:"",opacity:""});
  const card={style:style(),offsetWidth:220,offsetHeight:140};
  const wire={style:style(),setAttribute:vi.fn()},dot={style:style(),setAttribute:vi.fn()};
  const changed=vi.fn();
  const selection=new MazdaPartSelection(()=>({card,wire,dot}) as never,changed,()=>reducedMotion);
  const camera=new THREE.PerspectiveCamera(45,1,.1,100);camera.position.z=5;camera.updateMatrixWorld();
  const parent=new THREE.Group();const material=new THREE.MeshStandardMaterial();
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(),material);parent.add(mesh);parent.updateMatrixWorld(true);
  return {card,wire,dot,selection,changed,camera,parent,mesh,material};
}
describe("selection lifecycle and moving anchor", () => {
  it("follows parent motion and restores shared materials when switching or clearing", () => {
    const f=fixture();f.selection.select(f.mesh,new THREE.Vector3(.2,.1,.5));
    const cloned=f.mesh.material;const dispose=vi.spyOn(cloned,"dispose");
    expect(cloned).not.toBe(f.material);
    f.selection.update(f.camera,500,500);const before=f.card.style.transform;
    f.parent.position.x=1;f.parent.rotation.y=.4;f.parent.scale.setScalar(.7);
    f.selection.update(f.camera,500,500);expect(f.card.style.transform).not.toBe(before);
    const other=new THREE.Mesh(new THREE.BoxGeometry(),f.material);
    f.selection.select(other);expect(f.mesh.material).toBe(f.material);expect(dispose).toHaveBeenCalledOnce();
    f.selection.clear();expect(other.material).toBe(f.material);expect(f.card.style.visibility).toBe("hidden");expect(f.changed).toHaveBeenLastCalledWith(null);
  });
  it("hides for hidden ancestors, off-screen points and points behind the camera", () => {
    const f=fixture();f.selection.select(f.mesh);f.selection.update(f.camera,500,500);expect(f.card.style.visibility).toBe("visible");
    f.parent.visible=false;f.selection.update(f.camera,500,500);expect(f.card.style.visibility).toBe("hidden");
    f.parent.visible=true;f.parent.position.x=100;f.selection.update(f.camera,500,500);expect(f.card.style.visibility).toBe("hidden");
    f.parent.position.set(0,0,10);f.selection.update(f.camera,500,500);expect(f.card.style.visibility).toBe("hidden");
    f.parent.position.set(0,0,0);f.selection.update(f.camera,500,500);expect(f.card.style.visibility).toBe("visible");f.selection.clear();
  });
});

describe("tag reveal from the picked part", () => {
  it("grows the connector before settling the panel, and restarts on a new selection", () => {
    const f=fixture();f.selection.select(f.mesh,undefined,1000);
    f.selection.update(f.camera,500,500,1000);
    expect(f.card.style.opacity).toBe("0");
    expect(f.card.style.transform).toContain("scale(0.12)");
    expect(f.wire.setAttribute).toHaveBeenLastCalledWith("d","M 250 250 L 250 250 L 250 250");
    f.selection.update(f.camera,500,500,1160);
    expect(Number(f.card.style.opacity)).toBeGreaterThan(0);expect(Number(f.card.style.opacity)).toBeLessThan(1);
    f.selection.update(f.camera,500,500,1420);expect(f.card.style.opacity).toBe("1");expect(f.card.style.transform).toContain("scale(1)");
    const settled=f.card.style.transform;f.selection.update(f.camera,500,500,2000);expect(f.card.style.transform).toBe(settled);
    f.selection.select(f.mesh,new THREE.Vector3(.2,.1,0),2000);f.selection.update(f.camera,500,500,2000);expect(f.card.style.opacity).toBe("0");f.selection.clear();
  });
  it("shows the final panel immediately for reduced motion", () => {
    const f=fixture(true);f.selection.select(f.mesh,undefined,1000);f.selection.update(f.camera,500,500,1000);
    expect(f.card.style.opacity).toBe("1");expect(f.card.style.transform).toContain("scale(1)");f.selection.clear();
  });
});
