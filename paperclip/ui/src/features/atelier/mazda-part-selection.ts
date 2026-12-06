import * as THREE from "three";
import { placePartTag } from "./mazda-part-catalog";

type Overlay = { card: HTMLDivElement | null; wire: SVGPathElement | null; dot: SVGCircleElement | null };
const CONNECTOR_DURATION = 300;
const PANEL_DELAY = 180;
const PANEL_DURATION = 820;
const MAX_FRAME_STEP = 85;

/** Owns temporary selection materials and a local-space anchor, independent of React renders. */
export class MazdaPartSelection {
  object: THREE.Object3D | null = null;
  private anchor = new THREE.Vector3();
  private world = new THREE.Vector3();
  private projected = new THREE.Vector3();
  private bounds = new THREE.Box3();
  private originals: Array<{ mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }> = [];
  private clones: THREE.Material[] = [];
  private lastFrame: number | null = null;
  private elapsed = 0;
  private animationEnabled = true;

  constructor(private overlay: () => Overlay, private changed: (object: THREE.Object3D | null) => void) {}

  setAnimationEnabled(enabled: boolean) {
    if (this.animationEnabled === enabled) return;
    this.animationEnabled = enabled;
    this.restartReveal();
  }

  private restartReveal() {
    this.lastFrame = null;
    this.elapsed = 0;
  }

  select(object: THREE.Object3D, hitPoint?: THREE.Vector3) {
    this.clear(false);
    this.restartReveal();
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
    // WebGL can block a frame during selection. Resume with a bounded step so
    // the user still sees intermediate positions after the frame is painted.
    const duration = PANEL_DELAY + PANEL_DURATION;
    const frameStep = this.lastFrame === null ? 0 : THREE.MathUtils.clamp(now - this.lastFrame, 0, MAX_FRAME_STEP);
    this.lastFrame = now;
    this.elapsed = this.animationEnabled ? Math.min(duration, this.elapsed + frameStep) : duration;
    const panelProgress=THREE.MathUtils.clamp((this.elapsed-PANEL_DELAY)/PANEL_DURATION,0,1);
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
    const lineEase=THREE.MathUtils.smoothstep(this.elapsed,0,CONNECTOR_DURATION);
    const lineX=THREE.MathUtils.lerp(x,endX,lineEase), lineY=THREE.MathUtils.lerp(y,endY,lineEase);
    wire.setAttribute("d",`M ${x} ${y} L ${(x+lineX)/2} ${y} L ${lineX} ${lineY}`);
    dot.setAttribute("cx",String(x)); dot.setAttribute("cy",String(y));
    card.style.visibility="visible"; wire.style.visibility="visible"; dot.style.visibility="visible";
  }
}
