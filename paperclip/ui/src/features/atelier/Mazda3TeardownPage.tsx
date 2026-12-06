import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Download, Eye, EyeOff, Focus, Maximize2, RotateCcw, RotateCw, Search, X, Crosshair, Layers3 } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import "./mazda3-teardown.css";
import { describePart, normalizePartSearch } from "./mazda-part-catalog";
import { MazdaPartSelection } from "./mazda-part-selection";

type Category = "Body" | "Glass_Lights" | "Wheels_Brakes" | "Cabin" | "Powertrain" | "Chassis_Suspension";
type DoorId = "front_L" | "front_R" | "rear_L" | "rear_R";
const DOORS: Array<{ id: DoorId; label: string }> = [
  { id: "front_L", label: "Cửa trước trái" }, { id: "front_R", label: "Cửa trước phải" },
  { id: "rear_L", label: "Cửa sau trái" }, { id: "rear_R", label: "Cửa sau phải" },
];
const CLOSED_DOORS: Record<DoorId, boolean> = { front_L: false, front_R: false, rear_L: false, rear_R: false };
type Part = { info: ReturnType<typeof describePart>; trunk?: boolean; trunkPivot?: THREE.Vector3; rotation: THREE.Quaternion; door?: DoorId; hinge?: THREE.Vector3; openSign: number; wheel?: string; wheelPivot?: THREE.Vector3; wheelRoll: boolean; object: THREE.Object3D; name: string; category: Category; origin: THREE.Vector3; explode: THREE.Vector3 };
type Cutaway = "engine" | "frame" | null;
const CATEGORIES: Array<{ id: Category; label: string; number: string }> = [
  { id: "Body", label: "Thân vỏ", number: "01" },
  { id: "Glass_Lights", label: "Kính & đèn", number: "02" },
  { id: "Wheels_Brakes", label: "Bánh & phanh", number: "03" },
  { id: "Cabin", label: "Khoang lái", number: "04" },
  { id: "Powertrain", label: "Động cơ", number: "05" },
  { id: "Chassis_Suspension", label: "Khung gầm", number: "06" },
];
const MODEL_FILE = "mazda3-sketchup.glb";
const MODEL_URL = `${import.meta.env.BASE_URL}models/${MODEL_FILE}`;
const cutawayCovers = {
  engine: new Set(["Hood_skin", "Original_underbody"]),
  frame: new Set(["Original_underbody", "Rear_underbody", "Rear_underbody_cover"]),
};
function partVisible(name: string, category: Category, hidden: Set<Category>, cutaway: Cutaway) {
  return !hidden.has(category) && (!cutaway || !cutawayCovers[cutaway].has(name));
}

export function Mazda3TeardownPage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const partsRef = useRef<Part[]>([]);
  const modelRef = useRef<THREE.Object3D | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const explodeTarget = useRef(0);
  const scaleTarget = useRef(1);
  const spinningRef = useRef(false);
  const selectedRef = useRef<THREE.Object3D | null>(null);
  const hiddenRef = useRef<Set<Category>>(new Set());
  const cutawayRef = useRef<Cutaway>(null);
  const [loading, setLoading] = useState(true);
  const [loadPercent, setLoadPercent] = useState(0);
  const [error, setError] = useState("");
  const [explode, setExplode] = useState(0);
  const [mini, setMini] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [activeCategory, setActiveCategory] = useState<Category>("Body");
  const [selected, setSelected] = useState("");
  const [partQuery, setPartQuery] = useState("");
  const [tagAnimation, setTagAnimation] = useState(true);
  const tagRef = useRef<HTMLDivElement>(null);
  const tagWireRef = useRef<SVGPathElement>(null);
  const tagDotRef = useRef<SVGCircleElement>(null);
  const selectionRef = useRef<MazdaPartSelection | null>(null);
  useEffect(() => { selectionRef.current?.setAnimationEnabled(tagAnimation); }, [tagAnimation]);
  const [hidden, setHidden] = useState<Set<Category>>(new Set());
  const [cutaway, setCutaway] = useState<Cutaway>(null);
  const [doors, setDoors] = useState({ ...CLOSED_DOORS });
  const [trunkOpen, setTrunkOpen] = useState(false);
  const [wheelsRunning, setWheelsRunning] = useState(false);
  const [steering, setSteering] = useState(0);
  const motionRef = useRef({ doors: { ...CLOSED_DOORS }, trunkOpen: false, wheelsRunning: false, steering: 0 });
  const wheelPhase = useRef(0);
  useEffect(() => { motionRef.current = { doors, trunkOpen, wheelsRunning, steering }; }, [doors, trunkOpen, wheelsRunning, steering]);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => { explodeTarget.current = explode / 100; }, [explode]);
  useEffect(() => { scaleTarget.current = mini ? .38 : 1; }, [mini]);
  useEffect(() => { spinningRef.current = spinning; if (controlsRef.current) controlsRef.current.autoRotate = spinning; }, [spinning]);
  useEffect(() => {
    hiddenRef.current = hidden;
    cutawayRef.current = cutaway;
    partsRef.current.forEach(({ object, name, category }) => { object.visible = partVisible(name, category, hidden, cutaway); });
    if (selectedRef.current && !selectedRef.current.visible) selectionRef.current?.clear();
  }, [hidden, cutaway]);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    let disposed = false;
    let frame = 0;
    const selection = new MazdaPartSelection(
      () => ({ card: tagRef.current, wire: tagWireRef.current, dot: tagDotRef.current }),
      (object) => {
        selectedRef.current = object; setSelected(object?.name || "");
        if (object) setActiveCategory(object.userData.category as Category);
      },
    );
    selectionRef.current = selection;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0c1119");
    scene.fog = new THREE.FogExp2("#0c1119", .016);
    const camera = new THREE.PerspectiveCamera(42, 1, .04, 100);
    camera.position.set(5.15, 3.15, -6.2);
    camera.lookAt(0, .72, 0);
    cameraRef.current = camera;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    const environment = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envMap = pmrem.fromScene(environment);
    scene.environment = envMap.texture;
    scene.environmentIntensity = 1.05;
    const hemi = new THREE.HemisphereLight(0xecf5ff, 0x293745, 1.45);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xf5f9ff, 2.45);
    key.position.set(-3, 7, -5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -7; key.shadow.camera.right = 7;
    key.shadow.camera.top = 7; key.shadow.camera.bottom = -7;
    key.shadow.bias = -.0002;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xc85a60, 1.7);
    rim.position.set(4, 3, 5);
    scene.add(rim);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(3.75, 80), new THREE.MeshBasicMaterial({ color: 0x18222c }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -.034;
    floor.receiveShadow = true;
    scene.add(floor);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.7, .012, 5, 96), new THREE.MeshBasicMaterial({ color: 0x976b73 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -.025;
    scene.add(ring);
    const grid = new THREE.GridHelper(7.5, 20, 0x44515d, 0x25313c);
    grid.position.y = -.03;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = .18;
    scene.add(grid);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = .055;
    controls.minDistance = 1.1;
    controls.maxDistance = 19;
    controls.maxPolarAngle = Math.PI * .49;
    controls.target.set(0, .72, 0);
    controls.autoRotateSpeed = .55;
    controlsRef.current = controls;
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let pointerStart: { x: number; y: number } | null = null;
    let pointerDragged = false;
    const onPointerDown = (event: PointerEvent) => {
      if (!event.isPrimary) { pointerDragged = true; return; }
      pointerStart = { x: event.clientX, y: event.clientY }; pointerDragged = false;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (pointerStart && Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 6) pointerDragged = true;
    };
    function onClick(event: MouseEvent) {
      if (pointerDragged || (pointerStart && Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 6)) return;
      if (!modelRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(mouse, camera);
      for (const hit of raycaster.intersectObjects(modelRef.current.children, true)) {
        let part: THREE.Object3D | null = hit.object;
        while (part && !part.userData.part) part = part.parent;
        if (!part?.visible) continue;
        selection.select(part, hit.point);
        return;
      }
      selection.clear();
    }
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") selection.clear(); };
    window.addEventListener("keydown", onKeyDown);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", onClick);
    const resize = () => {
      if (disposed) return;
      const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight);
      camera.aspect = width / height; camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    const loader = new GLTFLoader();
    loader.load(MODEL_URL, (gltf) => {
      if (disposed) return;
      const model = gltf.scene;
      modelRef.current = model;
      const next: Part[] = [];
      const groupCounts: Record<string, number> = {};
      model.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          (node as THREE.Mesh).castShadow = true;
          (node as THREE.Mesh).receiveShadow = true;
        }
        if (!node.userData.part) return;
        const category = node.userData.category as Category;
        if (!CATEGORIES.some((item) => item.id === category)) return;
        next.push({ info: describePart(node.name, category, node.userData), object: node, name: node.name, category, origin: node.position.clone(),
          rotation: node.quaternion.clone(), explode: new THREE.Vector3(...node.userData.explode),
          door: node.userData.door, hinge: node.userData.hinge ? new THREE.Vector3(...node.userData.hinge) : undefined,
          openSign: node.userData.openSign || 1, wheel: node.userData.wheel,
          wheelPivot: node.userData.wheelPivot ? new THREE.Vector3(...node.userData.wheelPivot) : undefined,
          wheelRoll: !!node.userData.wheelRoll,
          trunk: !!node.userData.trunk,
          trunkPivot: node.userData.trunkPivot ? new THREE.Vector3(...node.userData.trunkPivot) : undefined,
        });
        node.visible = partVisible(node.name, category, hiddenRef.current, cutawayRef.current);
        groupCounts[category] = (groupCounts[category] || 0) + 1;
      });
      partsRef.current = next;
      setCounts(groupCounts);
      scene.add(model);
      setLoading(false);
    }, (progress) => {
      if (progress.total) setLoadPercent(Math.round(progress.loaded / progress.total * 100));
    }, () => { if (!disposed) { setLoading(false); setError("Không tải được mô hình GLB. Hãy kiểm tra tệp trong thư mục public/models."); } });
    let currentExplode = 0, currentScale = 1, currentSteering = 0, currentTrunk = 0;
    const currentDoors: Record<DoorId, number> = { front_L: 0, front_R: 0, rear_L: 0, rear_R: 0 };
    const xAxis = new THREE.Vector3(1, 0, 0), yAxis = new THREE.Vector3(0, 1, 0);
    const rotation = new THREE.Quaternion(), rolling = new THREE.Quaternion();
    const clock = new THREE.Clock();
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), .05);
      const amount = 1 - Math.exp(-dt * 7.5);
      currentExplode += (explodeTarget.current - currentExplode) * amount;
      currentScale += (scaleTarget.current - currentScale) * amount;
      const motion = motionRef.current;
      const assembled = explodeTarget.current === 0;
      for (const { id } of DOORS) currentDoors[id] += ((assembled && motion.doors[id] ? 1 : 0) - currentDoors[id]) * amount;
      currentTrunk += ((assembled && motion.trunkOpen ? 1 : 0) - currentTrunk) * amount;
      currentSteering += ((assembled ? THREE.MathUtils.degToRad(motion.steering) : 0) - currentSteering) * amount;
      if (assembled && motion.wheelsRunning) wheelPhase.current = (wheelPhase.current - dt * 2.8) % (Math.PI * 2);
      partsRef.current.forEach((part) => {
        const { object, origin, explode: vector } = part;
        object.position.copy(origin);
        object.quaternion.copy(part.rotation);
        let pivot: THREE.Vector3 | undefined;
        rotation.identity();
        if (part.door && part.hinge) {
          rotation.setFromAxisAngle(yAxis, currentDoors[part.door] * part.openSign * 1.08);
          pivot = part.hinge;
        } else if (part.trunk && part.trunkPivot) {
          rotation.setFromAxisAngle(xAxis, -1.65 * currentTrunk);
          pivot = part.trunkPivot;
        } else if (part.wheel && part.wheelPivot) {
          rotation.setFromAxisAngle(yAxis, part.wheel.startsWith("front") ? currentSteering : 0);
          if (part.wheelRoll) rotation.multiply(rolling.setFromAxisAngle(xAxis, wheelPhase.current));
          pivot = part.wheelPivot;
        }
        if (pivot) {
          object.position.sub(pivot).applyQuaternion(rotation).add(pivot);
          object.quaternion.premultiply(rotation);
        }
        object.position.addScaledVector(vector, currentExplode);
      });
      if (modelRef.current) modelRef.current.scale.setScalar(currentScale);
      // Lower the stage with the chassis so detached parts stay visible.
      floor.position.y = -.034 - currentExplode * .9;
      ring.position.y = floor.position.y + .009;
      grid.position.y = floor.position.y + .004;
      controls.autoRotate = spinningRef.current;
      controls.update();
      camera.updateMatrixWorld();
      selection.update(camera, host.clientWidth, host.clientHeight);
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onClick);
      controls.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      selection.clear(false);
      selectionRef.current = null;
      window.removeEventListener("keydown", onKeyDown);
      modelRef.current?.traverse((node) => {
        if (!(node as THREE.Mesh).isMesh) return;
        const mesh = node as THREE.Mesh;
        mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((material) => {
          for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
          material.dispose();
        });
      });
      modelRef.current = null;
      partsRef.current = [];
      floor.geometry.dispose(); (floor.material as THREE.Material).dispose();
      ring.geometry.dispose(); (ring.material as THREE.Material).dispose();
      grid.geometry.dispose(); (grid.material as THREE.Material).dispose();
      envMap.dispose(); pmrem.dispose(); environment.dispose();
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  const clearSelection = () => {
    selectionRef.current?.clear();
  };
  const resetMotion = () => {
    setTrunkOpen(false); setDoors({ ...CLOSED_DOORS }); setWheelsRunning(false); setSteering(0); wheelPhase.current = 0;
  };
  const changeExplode = (value: number) => { if (value > 0) resetMotion(); setExplode(value); };
  const toggleDoor = (id: DoorId) => {
    setExplode(0); setHidden(new Set()); setCutaway(null); clearSelection();
    setDoors((previous) => ({ ...previous, [id]: !previous[id] }));
  };
  const toggleTrunk = () => {
    setExplode(0); setHidden(new Set()); setCutaway(null); clearSelection();
    setTrunkOpen((previous) => !previous);
  };
  const inspectTrunk = () => {
    resetMotion(); setTrunkOpen(true); setExplode(0); setMini(false);
    setHidden(new Set()); setCutaway(null); setSpinning(false); clearSelection();
    setActiveCategory("Cabin");
    cameraRef.current?.position.set(1.65, 2.05, 3.65);
    controlsRef.current?.target.set(0, .78, 1.70);
    controlsRef.current?.update();
  };
  const focusCar = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(5.15, 3.15, -6.2);
    controlsRef.current.target.set(0, .72, 0);
    controlsRef.current.update();
    clearSelection();
  };
  const focusSelected = () => {
    const object = selectedRef.current, camera = cameraRef.current, controls = controlsRef.current;
    if (!object || !camera || !controls) return;
    const bounds = new THREE.Box3().setFromObject(object);
    const center = bounds.getCenter(new THREE.Vector3());
    const radius = bounds.getSize(new THREE.Vector3()).length() / 2;
    const direction = camera.position.clone().sub(controls.target).normalize();
    const fit = Math.max(1.1, radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.3 / Math.min(1, camera.aspect));
    camera.position.copy(center).addScaledVector(direction, fit);
    controls.target.copy(center); controls.update(); setSpinning(false);
  };
  const selectFromList = (part: Part) => {
    const next = new Set(hidden); next.delete(part.category); setHidden(next); setCutaway(null);
    part.object.visible = true; selectionRef.current?.select(part.object);
  };
  const toggleCategory = (category: Category) => setHidden((previous) => {
    const next = new Set(previous);
    if (next.has(category)) next.delete(category); else next.add(category);
    return next;
  });
  const inspectEngine = () => {
    setHidden(new Set());
    setCutaway("engine");
    setExplode(0);
    setSpinning(false);
    setActiveCategory("Powertrain");
    clearSelection();
    cameraRef.current?.position.set(2.8, 2.8, -4.2);
    controlsRef.current?.target.set(0, .75, -1.45);
    controlsRef.current?.update();
  };
  const inspectCabin = () => {
    setHidden(new Set<Category>(["Body", "Glass_Lights", "Wheels_Brakes", "Powertrain", "Chassis_Suspension"]));
    setCutaway(null);
    setExplode(0);
    setSpinning(false);
    setActiveCategory("Cabin");
    clearSelection();
    cameraRef.current?.position.set(1.85, 2.2, 2.65);
    controlsRef.current?.target.set(0, .78, -.3);
    controlsRef.current?.update();
  };
  const inspectFrame = () => {
    setHidden(new Set<Category>(["Body", "Glass_Lights", "Cabin"]));
    setCutaway("frame");
    setExplode(0);
    setSpinning(false);
    setActiveCategory("Chassis_Suspension");
    clearSelection();
    cameraRef.current?.position.set(3.2, 2.1, -4.3);
    controlsRef.current?.target.set(0, .35, 0);
    controlsRef.current?.update();
  };
  const partCount = Object.values(counts).reduce((total, count) => total + count, 0);
  const categories = CATEGORIES.filter(({ id }) => loading || !!counts[id]);
  const groupName = CATEGORIES.find((item) => item.id === activeCategory)?.label || "";
  const activeParts = useMemo(() => partsRef.current.filter((part) => part.category === activeCategory), [activeCategory, counts]);
  const selectedPart = partsRef.current.find(part => part.name === selected);
  const matches = useMemo(() => {
    const query = normalizePartSearch(partQuery.trim());
    return query ? partsRef.current.filter(part => part.info.search.includes(query)) : activeParts;
  }, [partQuery, activeParts, counts]);

  return (
    <main className="mazda-lab" data-testid="mazda3-teardown">
      <div className="mazda-lab-noise" aria-hidden="true" />
      <header className="mazda-lab-header">
        <a href="/design-studio" className="mazda-back"><ArrowLeft size={16} /> ATELIER STUDIO</a>
        <div className="mazda-header-line" />
        <a href={MODEL_URL} download={MODEL_FILE} className="mazda-download"><Download size={15} /> Tải GLB</a>
      </header>

      <div className="mazda-lab-body">
        <section className={`mazda-stage ${selected ? "has-selection" : ""}`} aria-label="Mô hình Mazda 3 ba chiều">
          <div ref={mountRef} className="mazda-canvas" />
          <svg className="mazda-tag-wires" aria-hidden="true"><path ref={tagWireRef} /><circle ref={tagDotRef} r="5" /></svg>
          {selectedPart && <div ref={tagRef} data-part={selectedPart.name} className="mazda-part-tag" role="region" aria-label="Linh kiện đang chọn">
            <div className="mazda-tag-top"><span><Layers3 size={12} />{selectedPart.info.assembly}</span><button type="button" onClick={clearSelection} aria-label="Bỏ chọn linh kiện"><X size={15} /></button></div>
            <strong>{selectedPart.info.title}</strong>
            <div className="mazda-tag-bottom"><span>{selectedPart.info.position || selectedPart.info.group}</span><button type="button" onClick={focusSelected}><Crosshair size={13} />Xem gần</button></div>
          </div>}
          <span className="mazda-sr-only" role="status" aria-live="polite">{selectedPart ? `${selectedPart.info.title}. Thuộc ${selectedPart.info.assembly}.` : ""}</span>
          <div className="mazda-stage-title">
            <span className="mazda-eyebrow">THE ANATOMY OF MOTION</span>
            <h1>MAZDA<span>3</span></h1>
            <p>SEDAN <b> / </b> MẪU SKETCHUP</p>
          </div>
          <div className="mazda-stage-stats">
            <div><small>CHIỀU DÀI</small><strong>4.55 <em>m</em></strong></div>
            <div><small>CHI TIẾT</small><strong>{partCount || "—"}</strong></div>
            <div><small>CHẾ ĐỘ</small><strong>{mini ? "1 : 2.6" : "1 : 1"}</strong></div>
          </div>
          <div className="mazda-stage-hint">KÉO ĐỂ XOAY <span>·</span> LĂN CHUỘT ĐỂ THU PHÓNG <span>·</span> CHẠM VÀO CHI TIẾT</div>
          {loading && <div className="mazda-overlay" role="status"><span className="mazda-loader" />Đang dựng Mazda 3… {loadPercent ? `${loadPercent}%` : ""}</div>}
          {error && <div className="mazda-overlay mazda-error" role="alert">{error}</div>}
        </section>

        <aside className="mazda-panel">
          <div className="mazda-panel-top"><span>01 / EXPLORE</span><span>3D OBJECT LAB</span></div>
          <div className="mazda-panel-intro">
            <span className="mazda-overline">MÔ HÌNH THÁO LẮP</span>
            <h2>Từng lớp.<br /><i>Từng chi tiết.</i></h2>
            <p>Kéo thanh điều khiển để tách xe thành các bộ phận. Chọn một cụm để quan sát cấu tạo bên trong.</p>
          </div>
          <div className="mazda-control-block">
            <div className="mazda-control-label"><span>MỨC THÁO RỜI</span><strong>{explode}%</strong></div>
            <input aria-label="Mức tháo rời" type="range" min="0" max="100" value={explode} onChange={(event) => changeExplode(Number(event.target.value))} style={{ "--range-progress": `${explode}%` } as React.CSSProperties} />
            <div className="mazda-range-labels"><span>HOÀN CHỈNH</span><span>THÁO TUNG</span></div>
            <div className="mazda-action-row">
              <button type="button" onClick={() => { setHidden(new Set()); setCutaway(null); changeExplode(100); focusCar(); }} disabled={loading || !!error}><Maximize2 size={15} /> Tháo toàn bộ</button>
              <button type="button" onClick={() => { setHidden(new Set()); setCutaway(null); resetMotion(); setExplode(0); focusCar(); }} disabled={loading || !!error}><RotateCcw size={15} /> Lắp lại</button>
            </div>
          </div>
          <div className="mazda-secondary-row">
            <button type="button" className={mini ? "active" : ""} onClick={() => setMini((value) => !value)}><span className="mazda-button-icon">↘</span>{mini ? "Kích thước thật" : "Thu nhỏ mô hình"}</button>
            <button type="button" className={spinning ? "active" : ""} onClick={() => setSpinning((value) => !value)}><RotateCw size={15} />{spinning ? "Dừng xoay" : "Tự xoay"}</button>
            <button type="button" onClick={focusCar}><Focus size={15} />Góc nhìn gốc</button>
          </div>
          <div className="mazda-inspect-row">
            <button type="button" onClick={inspectCabin} disabled={loading || !!error}>Khoang lái</button>
            <button type="button" onClick={inspectEngine} disabled={loading || !!error}>Khoang máy</button>
            <button type="button" onClick={inspectFrame} disabled={loading || !!error}>Khung gầm</button>
          </div>
          <div className="mazda-motion-block">
            <div className="mazda-control-label"><span>CỬA & CHUYỂN ĐỘNG</span><strong>LIVE</strong></div>
            <div className="mazda-door-buttons">
              {DOORS.map(({ id, label }) => <button key={id} type="button" aria-pressed={doors[id]} disabled={loading || !!error} onClick={() => toggleDoor(id)}>{doors[id] ? "Đóng" : "Mở"} {label.toLowerCase()}</button>)}
            </div>
            <div className="mazda-action-row">
              <button type="button" aria-pressed={trunkOpen} disabled={loading || !!error} onClick={toggleTrunk}>{trunkOpen ? "Đóng cốp sau" : "Mở cốp sau"}</button>
              <button type="button" disabled={loading || !!error} onClick={inspectTrunk}>Xem khoang cốp</button>
            </div>
            <div className="mazda-action-row">
              <button type="button" disabled={loading || !!error} onClick={() => { setExplode(0); setDoors({ ...CLOSED_DOORS }); }}>{"Đóng tất cả cửa"}</button>
              <button type="button" aria-pressed={wheelsRunning} disabled={loading || !!error} onClick={() => { setExplode(0); setWheelsRunning((value) => !value); }}>{wheelsRunning ? "Dừng bánh xe" : "Quay bánh xe"}</button>
            </div>
            <label className="mazda-steering-label" htmlFor="mazda-steering"><span>ĐÁNH LÁI BÁNH TRƯỚC</span><strong>{steering}°</strong></label>
            <input id="mazda-steering" aria-label="Góc đánh lái" type="range" min="-28" max="28" step="1" value={steering} disabled={loading || !!error} onChange={(event) => { setExplode(0); setSteering(Number(event.target.value)); }} />
          </div>
          <div className="mazda-parts-heading"><span>KHÁM PHÁ CẤU TẠO</span><span>{categories.length} CỤM</span></div>
          <div className="mazda-categories">
            {categories.map((category) => <div className={`mazda-category ${activeCategory === category.id ? "active" : ""}`} key={category.id}>
              <button className="mazda-category-main" type="button" onClick={() => { clearSelection(); setActiveCategory(category.id); }}><em>{category.number}</em><span>{category.label}</span><small>{counts[category.id] ?? "—"}</small></button>
              <button className="mazda-eye" type="button" aria-label={`${hidden.has(category.id) ? "Hiện" : "Ẩn"} ${category.label}`} onClick={() => toggleCategory(category.id)}>{hidden.has(category.id) ? <EyeOff size={15} /> : <Eye size={15} />}</button>
            </div>)}
          </div>
          <div className="mazda-part-detail">
            {selectedPart ? <>
              <span className="mazda-overline">LINH KIỆN ĐANG CHỌN</span>
              <strong>{selectedPart.info.title}</strong>
              <p className="mazda-part-assembly"><Layers3 size={14} />{selectedPart.info.assembly}</p>
              <p className="mazda-part-description">{selectedPart.info.description}</p>
              <dl className="mazda-part-facts"><div><dt>Hệ thống</dt><dd>{selectedPart.info.group}</dd></div>{selectedPart.info.position && <div><dt>Vị trí</dt><dd>{selectedPart.info.position}</dd></div>}</dl>
              <div className="mazda-action-row"><button type="button" onClick={focusSelected}><Crosshair size={14} />Xem gần</button><button type="button" onClick={clearSelection}>Bỏ chọn</button></div>
              <details className="mazda-source-name"><summary>Tên trong tệp mô hình</summary><code>{selectedPart.name}</code></details>
            </> : <><span className="mazda-overline">KHÁM PHÁ LINH KIỆN</span><strong>{groupName}</strong><p className="mazda-part-description">Chạm vào xe hoặc chọn trong danh sách để xem tên và cụm bộ phận.</p></>}
            <label className="mazda-tag-motion"><input type="checkbox" checked={tagAnimation} onChange={event => setTagAnimation(event.target.checked)} />Hiệu ứng trượt của tag</label>
            <label className="mazda-part-search"><Search size={15} /><input type="search" aria-label="Tìm linh kiện" placeholder="Tìm ghế, cần số, động cơ…" value={partQuery} onChange={event => setPartQuery(event.target.value)} /></label>
            <div className="mazda-result-count">{matches.length} linh kiện{partQuery ? " phù hợp" : " trong cụm"}</div>
            <div className="mazda-part-results" aria-label="Danh sách linh kiện">
              {matches.map(part => <button key={part.name} type="button" aria-pressed={selected === part.name} onClick={() => selectFromList(part)}><span>{part.info.title}</span><small>{part.info.position || part.info.assembly}</small></button>)}
              {!matches.length && <p>Không có linh kiện phù hợp. Thử tên cụm hoặc từ khóa khác.</p>}
            </div>
          </div>
          <p className="mazda-disclaimer">Thân xe từ Mazda+3.skp; máy và gầm từ traditional_car_chassis.glb. Nội thất bổ sung ghế, vô lăng, màn hình và điều hòa. Mô hình ghép minh họa, không phải bản CAD chính hãng.</p>
        </aside>
      </div>
    </main>
  );
}
