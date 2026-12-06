import * as THREE from "three";
import { placePartTag } from "./mazda-part-catalog";

type Overlay = { card: HTMLDivElement | null; wire: SVGPathElement | null; dot: SVGCircleElement | null };
/** Owns temporary selection materials and a local-space anchor, independent of React renders. */
export class MazdaPartSelection {
  object: THREE.Object3D | null = null;
  private anchor = new THREE.Vector3();
  private world = new THREE.Vector3();
  private projected = new THREE.Vector3();
  private bounds = new THREE.Box3();
  private originals: Array<{ mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }> = [];
  private clones: THREE.Material[] = [];
  private enteredAt: number | null = null;
  constructor(private overlay: () => Overlay, private changed: (object: THREE.Object3D | null) => void, private reducedMotion: () => boolean = () => false) {}
  select(object: THREE.Object3D, hitPoint?: THREE.Vector3) {
    this.clear(false);
    this.enteredAt = null;
    this.object = object;
    object.updateWorldMatrix(true, true);
    if (hitPoint) this.anchor.copy(hitPoint);
    else this.bounds.setFromObject(object).getCenter(this.anchor);
    object.worldToLocal(this.anchor);
    object.traverse((node) => {
      if (!(node as THREE.Mesh).isMesh) return;
      const mesh = node as THREE.Mesh;
      this.originals.push({ mesh, material: mesh.material });
      const tint = (material: THREE.Material) => {
        const clone = material.clone();
        if (clone instanceof THREE.MeshStandardMaterial || clone instanceof THREE.MeshPhongMaterial) {
          clone.emissive.setRGB(.24, .055, .075); clone.emissiveIntensity = .75;
        }
        this.clones.push(clone); return clone;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(tint) : tint(mesh.material);
    });
    this.changed(object);
  }
  clear(notify = true) {
    for (const {mesh, material} of this.originals) mesh.material = material;
    this.clones.forEach(material => material.dispose());
    this.originals = []; this.clones = []; this.object = null;
    this.hide();
    if (notify) this.changed(null);
  }
  private hide() {
    const {card,wire,dot} = this.overlay();
    if (card) card.style.visibility = "hidden";
    if (wire) wire.style.visibility = "hidden";
    if (dot) dot.style.visibility = "hidden";
  }
  update(camera: THREE.Camera, width: number, height: number, now = performance.now()) {
    const {card,wire,dot} = this.overlay();
    if (!this.object || !card || !wire || !dot) return this.hide();
    // React may commit late on a busy WebGL frame. Never spend the reveal budget
    // on the old card, or while the new card does not exist yet.
    if (card.dataset.part !== this.object.name) return this.hide();
    for (let node: THREE.Object3D | null = this.object; node; node = node.parent) if (!node.visible) return this.hide();
    this.object.updateWorldMatrix(true,false);
    this.world.copy(this.anchor).applyMatrix4(this.object.matrixWorld);
    this.projected.copy(this.world).project(camera);
    const p=this.projected;
    if (p.z < -1 || p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return this.hide();
    const x=(p.x+1)*width/2, y=(1-p.y)*height/2;
    const w=card.offsetWidth, h=card.offsetHeight;
    const {left,top}=placePartTag(x,y,width,height,w,h);
    this.enteredAt ??= now;
    const elapsed=this.reducedMotion() ? 760 : Math.max(0,now-this.enteredAt);
    const panelProgress=THREE.MathUtils.clamp((elapsed-140)/620,0,1);
    const ease=panelProgress*panelProgress*(3-2*panelProgress);
    const opensRight=left+w/2>=x;
    const startX=opensRight ? x : x-w;
    const slideX=THREE.MathUtils.lerp(startX,left,ease);
    card.style.transform=`translate3d(${slideX}px,${top}px,0)`;
    card.style.clipPath=opensRight ? `inset(0 ${(1-ease)*100}% 0 0)` : `inset(0 0 0 ${(1-ease)*100}%)`;
    card.style.opacity=String(Math.min(1,panelProgress*5));
    card.style.pointerEvents=panelProgress===1 ? "auto" : "none";
    const endX=x<left ? left : x>left+w ? left+w : x;
    const endY=Math.max(top+12,Math.min(y,top+h-12));
    const lineEase=1-Math.pow(1-Math.min(1,elapsed/260),3);
    const lineX=THREE.MathUtils.lerp(x,endX,lineEase), lineY=THREE.MathUtils.lerp(y,endY,lineEase);
    wire.setAttribute("d",`M ${x} ${y} L ${(x+lineX)/2} ${y} L ${lineX} ${lineY}`);
    dot.setAttribute("cx",String(x)); dot.setAttribute("cy",String(y));
    card.style.visibility="visible"; wire.style.visibility="visible"; dot.style.visibility="visible";
  }
}
