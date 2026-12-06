import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Download, Eye, EyeOff, Focus, Maximize2, RotateCcw, RotateCw } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import "./mazda3-teardown.css";

type Category = "Body" | "Glass_Lights" | "Wheels_Brakes" | "Cabin" | "Powertrain" | "Chassis_Suspension";
type Part = { object: THREE.Object3D; name: string; category: Category; origin: THREE.Vector3; explode: THREE.Vector3 };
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
const prettyName = (name: string) => name.replaceAll("_", " ").replace(/\bL\b/g, "trái").replace(/\bR\b/g, "phải");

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
  const [hidden, setHidden] = useState<Set<Category>>(new Set());
  const [cutaway, setCutaway] = useState<Cutaway>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => { explodeTarget.current = explode / 100; }, [explode]);
  useEffect(() => { scaleTarget.current = mini ? .38 : 1; }, [mini]);
  useEffect(() => { spinningRef.current = spinning; if (controlsRef.current) controlsRef.current.autoRotate = spinning; }, [spinning]);
  useEffect(() => {
    hiddenRef.current = hidden;
    cutawayRef.current = cutaway;
    partsRef.current.forEach(({ object, name, category }) => { object.visible = partVisible(name, category, hidden, cutaway); });
  }, [hidden, cutaway]);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    let disposed = false;
    let frame = 0;
    let highlight: THREE.BoxHelper | null = null;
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
    function onClick(event: MouseEvent) {
      if (!modelRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(mouse, camera);
      for (const hit of raycaster.intersectObjects(modelRef.current.children, true)) {
        let part: THREE.Object3D | null = hit.object;
        while (part && !part.userData.part) part = part.parent;
        if (!part?.visible) continue;
        selectedRef.current = part;
        setSelected(part.name);
        setActiveCategory(part.userData.category as Category);
        if (highlight) { scene.remove(highlight); highlight.geometry.dispose(); (highlight.material as THREE.Material).dispose(); }
        highlight = new THREE.BoxHelper(part, 0xe8be92);
        scene.add(highlight);
        break;
      }
    }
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
        next.push({ object: node, name: node.name, category, origin: node.position.clone(), explode: new THREE.Vector3(...node.userData.explode) });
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
    let currentExplode = 0, currentScale = 1;
    const clock = new THREE.Clock();
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), .05);
      const amount = 1 - Math.exp(-dt * 7.5);
      currentExplode += (explodeTarget.current - currentExplode) * amount;
      currentScale += (scaleTarget.current - currentScale) * amount;
      partsRef.current.forEach(({ object, origin, explode: vector }) => {
        object.position.copy(origin).addScaledVector(vector, currentExplode);
      });
      if (modelRef.current) modelRef.current.scale.setScalar(currentScale);
      // Lower the stage with the chassis so detached parts stay visible.
      floor.position.y = -.034 - currentExplode * .9;
      ring.position.y = floor.position.y + .009;
      grid.position.y = floor.position.y + .004;
      if (highlight) {
        highlight.visible = selectedRef.current?.visible ?? false;
        if (highlight.visible) highlight.update();
      }
      controls.autoRotate = spinningRef.current;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("click", onClick);
      controls.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      if (highlight) { scene.remove(highlight); highlight.geometry.dispose(); (highlight.material as THREE.Material).dispose(); }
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
    setSelected("");
    selectedRef.current = null;
  };
  const focusCar = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(5.15, 3.15, -6.2);
    controlsRef.current.target.set(0, .72, 0);
    controlsRef.current.update();
    clearSelection();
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
  const activeParts = partsRef.current.filter((part) => part.category === activeCategory);

  return (
    <main className="mazda-lab" data-testid="mazda3-teardown">
      <div className="mazda-lab-noise" aria-hidden="true" />
      <header className="mazda-lab-header">
        <a href="/design-studio" className="mazda-back"><ArrowLeft size={16} /> ATELIER STUDIO</a>
        <div className="mazda-header-line" />
        <a href={MODEL_URL} download={MODEL_FILE} className="mazda-download"><Download size={15} /> Tải GLB</a>
      </header>

      <div className="mazda-lab-body">
        <section className="mazda-stage" aria-label="Mô hình Mazda 3 ba chiều">
          <div ref={mountRef} className="mazda-canvas" />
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
            <input aria-label="Mức tháo rời" type="range" min="0" max="100" value={explode} onChange={(event) => setExplode(Number(event.target.value))} style={{ "--range-progress": `${explode}%` } as React.CSSProperties} />
            <div className="mazda-range-labels"><span>HOÀN CHỈNH</span><span>THÁO TUNG</span></div>
            <div className="mazda-action-row">
              <button type="button" onClick={() => { setHidden(new Set()); setCutaway(null); setExplode(100); focusCar(); }} disabled={loading || !!error}><Maximize2 size={15} /> Tháo toàn bộ</button>
              <button type="button" onClick={() => { setHidden(new Set()); setCutaway(null); setExplode(0); focusCar(); }} disabled={loading || !!error}><RotateCcw size={15} /> Lắp lại</button>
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
          <div className="mazda-parts-heading"><span>KHÁM PHÁ CẤU TẠO</span><span>{categories.length} CỤM</span></div>
          <div className="mazda-categories">
            {categories.map((category) => <div className={`mazda-category ${activeCategory === category.id ? "active" : ""}`} key={category.id}>
              <button className="mazda-category-main" type="button" onClick={() => { clearSelection(); setActiveCategory(category.id); }}><em>{category.number}</em><span>{category.label}</span><small>{counts[category.id] ?? "—"}</small></button>
              <button className="mazda-eye" type="button" aria-label={`${hidden.has(category.id) ? "Hiện" : "Ẩn"} ${category.label}`} onClick={() => toggleCategory(category.id)}>{hidden.has(category.id) ? <EyeOff size={15} /> : <Eye size={15} />}</button>
            </div>)}
          </div>
          <div className="mazda-part-detail">
            <span className="mazda-overline">{selected ? "CHI TIẾT ĐANG CHỌN" : `${groupName.toUpperCase()} / ${activeParts.length} CHI TIẾT`}</span>
            <strong>{selected ? prettyName(selected) : groupName}</strong>
            {!selected && <div className="mazda-part-list">{activeParts.slice(0, 9).map((part) => <span key={part.name}>{prettyName(part.name)}</span>)}{activeParts.length > 9 && <span>+ {activeParts.length - 9} chi tiết khác</span>}</div>}
          </div>
          <p className="mazda-disclaimer">Thân xe từ Mazda+3.skp; máy và gầm từ traditional_car_chassis.glb. Nội thất bổ sung ghế, vô lăng, màn hình và điều hòa. Mô hình ghép minh họa, không phải bản CAD chính hãng.</p>
        </aside>
      </div>
    </main>
  );
}
