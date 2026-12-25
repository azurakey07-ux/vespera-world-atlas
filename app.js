/* === CINCIN VESPERA 3D — TACTILE RPG ATLAS + FEMALE STORYTELLER VOICE-OVER === */
import * as THREE from "./vendor/three.module.min.js";
import { CSS2DRenderer, CSS2DObject } from "./vendor/CSS2DRenderer.js";
import CameraControls from "./vendor/camera-controls.module.js";
import {
  createSharpMountainRanges,
  create3DForests,
  create3DCities,
  create3DCreatures
} from "./src/world3d-assets.js";

CameraControls.install({ THREE });

const STORAGE_KEY = "vespera_atlas_state_v5";
const OUTER_NOTES_KEY = "vespera_outer_notes_v1";
const THEME_KEY = "vespera_atlas_theme_v2";
const EDITOR_NAME_KEY = "vespera_editor_name_v1";
const CLOUD_API = (window.VESPERA_CLOUD_API || "").replace(/\/+$/, "");

const MAP_W = 2000;
const MAP_H = 1500;
const WORLD_W = 400;
const WORLD_H = 300;
const SEA_LEVEL_NORM = 0.15;
const BASE_TERRAIN_DISP = 11.0;

// === STATE ===
function mergeDefaultsIntoLocation(loc) {
  const def = window.VESPERA_DEFAULT_DATA.locations.find((d) => d.id === loc.id);
  if (!def) return loc;
  return {
    ...def,
    ...loc,
    image: loc.image || def.image,
    epithet: loc.epithet !== undefined ? loc.epithet : def.epithet,
    population: loc.population !== undefined ? loc.population : def.population,
    climate: loc.climate !== undefined ? loc.climate : def.climate,
    economy: loc.economy !== undefined ? loc.economy : def.economy
  };
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.locations)) {
        parsed.locations = parsed.locations.map(mergeDefaultsIntoLocation);
        parsed.subLabels = parsed.subLabels || window.VESPERA_DEFAULT_DATA.subLabels;
        parsed.tourStops = window.VESPERA_DEFAULT_DATA.tourStops; // Always pick latest audio + scripts
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Could not read saved state:", e);
  }
  return JSON.parse(JSON.stringify(window.VESPERA_DEFAULT_DATA));
}

let data = loadState();
let selectedId = null;
let chroniclePreviewId = null;
let activeCategory = "all";
let searchQuery = "";
let editMode = false;
let relocatingPinId = null;
let reliefMultiplier = 1.0;
let sunHour = 13.5;
let semanticLodEnabled = true;
let currentLod = 1;

const layers = {
  cities3d: true,
  mountains3d: true,
  creatures3d: true,
  forests3d: true,
  rivers: true,
  pins: true,
  subLabels: true,
  regionLabels: true,
  landRoutes: true,
  seaRoutes: true,
  territories: true,
  dangerZones: true,
  waterShader: true,
  clouds: true,
  compass: true
};

let heightPixels = null;
let heightW = 0;
let heightH = 0;

// DOM refs
const viewport = document.getElementById("map-viewport");
const webglMount = document.getElementById("webgl-mount");
const css2dMount = document.getElementById("css2d-mount");
const loadingOverlay = document.getElementById("loading-overlay");
const inspector = document.getElementById("inspector-panel");
const inspectorBody = document.getElementById("inspector-body");
const locationList = document.getElementById("location-list");
const locationCount = document.getElementById("location-count");
const chronicleModal = document.getElementById("modal-chronicle");
const chroniclePreview = document.getElementById("chronicle-preview");
const atmospherePanel = document.getElementById("panel-atmosphere");
const floatingFilter = document.getElementById("left-filter");
const btnShowFilter = document.getElementById("btn-show-filter");
const hudLod = document.getElementById("hud-lod");
const hudLodNum = document.getElementById("hud-lod-num");
const lodBarFill = document.getElementById("lod-bar-fill");
const hudTilt = document.getElementById("hud-tilt");
const hudCoords = document.getElementById("hud-coords");
const tagSunHour = document.getElementById("tag-sun-hour");
const tagSunPhase = document.getElementById("tag-sun-phase");
const editBanner = document.getElementById("edit-banner");
const editBannerText = document.getElementById("edit-banner-text");
const btnEditMode = document.getElementById("btn-edit-mode");
const toastEl = document.getElementById("toast");
const btnSyncCloud = document.getElementById("btn-sync-cloud");
const cloudSyncText = document.getElementById("cloud-sync-text");
const btnExpandScroll = document.getElementById("btn-expand-scroll");
const expandScrollIcon = document.getElementById("expand-scroll-icon");

let cloudLastSyncIso = null;
let cloudSyncBusy = false;

function setCloudStatus(mode, label) {
  if (!btnSyncCloud || !cloudSyncText) return;
  btnSyncCloud.classList.remove("synced", "syncing", "offline");
  if (mode) btnSyncCloud.classList.add(mode);
  cloudSyncText.textContent = label;
}

function getSavedEditorName() {
  return (localStorage.getItem(EDITOR_NAME_KEY) || "").trim();
}

function saveEditorName(name) {
  const clean = String(name || "").trim();
  if (clean) localStorage.setItem(EDITOR_NAME_KEY, clean);
}

function formatIndoDate(isoStr) {
  if (!isoStr) return "";
  try {
    const d = new Date(isoStr);
    return d.toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch { return isoStr; }
}

function applyCloudPayload(cloud) {
  if (!cloud || !cloud.ok) return false;
  const baseDefaults = JSON.parse(JSON.stringify(window.VESPERA_DEFAULT_DATA));
  const deletedSet = new Set(cloud.deletedIds || []);
  const byId = new Map();

  for (const loc of baseDefaults.locations) {
    if (!deletedSet.has(loc.id)) byId.set(loc.id, loc);
  }
  for (const cloudLoc of cloud.locations || []) {
    if (!deletedSet.has(cloudLoc.id)) {
      byId.set(cloudLoc.id, mergeDefaultsIntoLocation(cloudLoc));
    }
  }

  data.locations = Array.from(byId.values());
  data.tourStops = window.VESPERA_DEFAULT_DATA.tourStops;

  if (cloud.meta && cloud.meta.outer_notes && typeof cloud.meta.outer_notes.value === "string") {
    localStorage.setItem(OUTER_NOTES_KEY, cloud.meta.outer_notes.value);
    const el = document.getElementById("outer-world-notes");
    if (el && document.activeElement !== el) el.value = cloud.meta.outer_notes.value;
  }

  saveState();
  cloudLastSyncIso = cloud.latestUpdate || new Date().toISOString();
  return true;
}

async function syncFromCloud(quiet = true) {
  if (!CLOUD_API) {
    setCloudStatus("offline", "Lokal");
    return false;
  }
  if (cloudSyncBusy) return false;
  cloudSyncBusy = true;
  setCloudStatus("syncing", "Sinkron…");
  try {
    const res = await fetch(`${CLOUD_API}/api/atlas`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    if (applyCloudPayload(payload)) {
      if (citySys) rebuildCitiesOnly();
      buildCss2dLabels();
      renderChronicleDirectory();
      if (selectedId) {
        const activeLoc = data.locations.find((l) => l.id === selectedId);
        if (activeLoc) renderInspector(activeLoc, { keepScroll: true });
      }
      setCloudStatus("synced", "Cloud");
      if (!quiet) showToast("Data terbaru berhasil disinkronkan dari Database Cloud.");
      return true;
    }
    throw new Error("Invalid payload");
  } catch (err) {
    console.warn("Cloud sync error:", err);
    setCloudStatus("offline", "Offline");
    if (!quiet) showToast("Tidak dapat menghubungi Database Cloud — memakai salinan lokal.");
    return false;
  } finally {
    cloudSyncBusy = false;
  }
}

async function saveLocationToCloud(loc, editorName) {
  saveState();
  if (!CLOUD_API) return { ok: false, localOnly: true };
  setCloudStatus("syncing", "Simpan…");
  try {
    const res = await fetch(`${CLOUD_API}/api/locations/${encodeURIComponent(loc.id)}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Editor-Name": editorName
      },
      body: JSON.stringify({ editorName, location: loc })
    });
    const out = await res.json();
    if (!res.ok || !out.ok) throw new Error(out.error || `HTTP ${res.status}`);
    if (out.location && out.location._meta) {
      loc._meta = out.location._meta;
      saveState();
    }
    setCloudStatus("synced", "Cloud");
    return { ok: true, data: out };
  } catch (err) {
    console.warn("Cloud save error:", err);
    setCloudStatus("offline", "Gagal");
    return { ok: false, error: err.message };
  }
}

async function deleteLocationInCloud(id, editorName) {
  saveState();
  if (!CLOUD_API) return { ok: false, localOnly: true };
  setCloudStatus("syncing", "Hapus…");
  try {
    const res = await fetch(`${CLOUD_API}/api/locations/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "X-Editor-Name": editorName }
    });
    const out = await res.json();
    if (!res.ok || !out.ok) throw new Error(out.error || `HTTP ${res.status}`);
    setCloudStatus("synced", "Cloud");
    return { ok: true };
  } catch (err) {
    setCloudStatus("offline", "Gagal");
    return { ok: false, error: err.message };
  }
}

async function saveOuterNotesToCloud(text, editorName) {
  localStorage.setItem(OUTER_NOTES_KEY, text);
  if (!CLOUD_API) return { ok: false, localOnly: true };
  setCloudStatus("syncing", "Simpan…");
  try {
    const res = await fetch(`${CLOUD_API}/api/meta/outer-notes`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Editor-Name": editorName },
      body: JSON.stringify({ value: text, editorName })
    });
    const out = await res.json();
    if (!res.ok || !out.ok) throw new Error(out.error || `HTTP ${res.status}`);
    setCloudStatus("synced", "Cloud");
    return { ok: true, data: out };
  } catch (err) {
    setCloudStatus("offline", "Offline");
    return { ok: false, error: err.message };
  }
}

// === HELPERS ===
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  catch (e) { console.warn("Save failed:", e); }
}

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 3200);
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function mapToWorldXZ(mx, my) {
  return { x: (mx / MAP_W - 0.5) * WORLD_W, z: (my / MAP_H - 0.5) * WORLD_H };
}

function worldXZToMap(wx, wz) {
  return {
    x: Math.max(0, Math.min(MAP_W, Math.round((wx / WORLD_W + 0.5) * MAP_W))),
    y: Math.max(0, Math.min(MAP_H, Math.round((wz / WORLD_H + 0.5) * MAP_H)))
  };
}

function sampleHeightNorm(mx, my) {
  if (!heightPixels || !heightW || !heightH) return SEA_LEVEL_NORM;
  const u = Math.max(0, Math.min(1, mx / MAP_W));
  const v = Math.max(0, Math.min(1, my / MAP_H));
  const px = u * (heightW - 1), py = v * (heightH - 1);
  const x0 = Math.floor(px), y0 = Math.floor(py);
  const x1 = Math.min(heightW - 1, x0 + 1), y1 = Math.min(heightH - 1, y0 + 1);
  const fx = px - x0, fy = py - y0;
  const g00 = heightPixels[(y0 * heightW + x0) * 4] / 255;
  const g10 = heightPixels[(y0 * heightW + x1) * 4] / 255;
  const g01 = heightPixels[(y1 * heightW + x0) * 4] / 255;
  const g11 = heightPixels[(y1 * heightW + x1) * 4] / 255;
  return (g00 * (1 - fx) + g10 * fx) * (1 - fy) + (g01 * (1 - fx) + g11 * fx) * fy;
}

function getTerrainY(mx, my, lift = 0) {
  return sampleHeightNorm(mx, my) * BASE_TERRAIN_DISP + lift;
}

function getSeaY() {
  return SEA_LEVEL_NORM * BASE_TERRAIN_DISP + 0.08;
}

function sampleSvgPath(pathStr, segmentsPerCurve = 24) {
  const tokens = pathStr.match(/[MLQT]|-?\d*\.?\d+/g) || [];
  const pts = [];
  let i = 0, cx = 0, cy = 0, lastCtrlX = 0, lastCtrlY = 0, lastCmd = "";
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === "M") {
      cx = parseFloat(tokens[i++]); cy = parseFloat(tokens[i++]);
      pts.push({ x: cx, y: cy });
      lastCtrlX = cx; lastCtrlY = cy;
    } else if (cmd === "L") {
      const nx = parseFloat(tokens[i++]), ny = parseFloat(tokens[i++]);
      for (let s = 1; s <= 12; s++) pts.push({ x: cx + (nx - cx) * (s / 12), y: cy + (ny - cy) * (s / 12) });
      cx = nx; cy = ny; lastCtrlX = cx; lastCtrlY = cy;
    } else if (cmd === "Q") {
      const qx = parseFloat(tokens[i++]), qy = parseFloat(tokens[i++]);
      const nx = parseFloat(tokens[i++]), ny = parseFloat(tokens[i++]);
      for (let s = 1; s <= segmentsPerCurve; s++) {
        const t = s / segmentsPerCurve, u = 1 - t;
        pts.push({ x: u * u * cx + 2 * u * t * qx + t * t * nx, y: u * u * cy + 2 * u * t * qy + t * t * ny });
      }
      lastCtrlX = qx; lastCtrlY = qy; cx = nx; cy = ny;
    } else if (cmd === "T") {
      const qx = lastCmd === "Q" || lastCmd === "T" ? 2 * cx - lastCtrlX : cx;
      const qy = lastCmd === "Q" || lastCmd === "T" ? 2 * cy - lastCtrlY : cy;
      const nx = parseFloat(tokens[i++]), ny = parseFloat(tokens[i++]);
      for (let s = 1; s <= segmentsPerCurve; s++) {
        const t = s / segmentsPerCurve, u = 1 - t;
        pts.push({ x: u * u * cx + 2 * u * t * qx + t * t * nx, y: u * u * cy + 2 * u * t * qy + t * t * ny });
      }
      lastCtrlX = qx; lastCtrlY = qy; cx = nx; cy = ny;
    }
    lastCmd = cmd;
  }
  return pts;
}

// === THREE.JS SCENE SETUP ===
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x120f0c);
scene.fog = new THREE.FogExp2(0x16120e, 0.00105);

const camera = new THREE.PerspectiveCamera(42, 1, 1.0, 1800);
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
webglMount.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.style.position = "absolute";
labelRenderer.domElement.style.top = "0";
labelRenderer.domElement.style.left = "0";
css2dMount.appendChild(labelRenderer.domElement);

const controls = new CameraControls(camera, renderer.domElement);
controls.minDistance = 26;
controls.maxDistance = 490;
controls.minPolarAngle = 0.02;
controls.maxPolarAngle = Math.PI * 0.375;
controls.dollyToCursor = true;
controls.smoothTime = 0.24;
controls.draggingSmoothTime = 0.12;
controls.truckSpeed = 1.85;
controls.dollySpeed = 1.1;
controls.polarRotateSpeed = 0.65;
controls.azimuthRotateSpeed = 0.65;
controls.mouseButtons.left = CameraControls.ACTION.TRUCK;
controls.mouseButtons.right = CameraControls.ACTION.ROTATE;
controls.mouseButtons.middle = CameraControls.ACTION.ROTATE;
controls.mouseButtons.wheel = CameraControls.ACTION.DOLLY;
controls.touches.one = CameraControls.ACTION.TOUCH_TRUCK;
controls.touches.two = CameraControls.ACTION.TOUCH_DOLLY_ROTATE;

controls.setBoundary(new THREE.Box3(
  new THREE.Vector3(-WORLD_W * 0.54, -4, -WORLD_H * 0.54),
  new THREE.Vector3(WORLD_W * 0.54, 30, WORLD_H * 0.54)
));
controls.boundaryFriction = 0.25;

window.addEventListener("keydown", (e) => {
  if (e.key === "Shift") controls.mouseButtons.left = CameraControls.ACTION.ROTATE;
});
window.addEventListener("keyup", (e) => {
  if (e.key === "Shift") controls.mouseButtons.left = CameraControls.ACTION.TRUCK;
});

// === LIGHTING ===
const hemiLight = new THREE.HemisphereLight(0xd9e4eb, 0x2c2319, 0.88);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
sunLight.position.set(170, 210, 110);
scene.add(sunLight);
const rimLight = new THREE.DirectionalLight(0x7aa3b8, 0.36);
rimLight.position.set(-180, 80, -140);
scene.add(rimLight);

// === TERRAIN + PLINTH ===
const terrainGeo = new THREE.PlaneGeometry(WORLD_W, WORLD_H, 512, 384);
terrainGeo.rotateX(-Math.PI / 2);
const terrainMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.86,
  metalness: 0.03,
  displacementScale: BASE_TERRAIN_DISP,
  normalScale: new THREE.Vector2(1.05, 1.05)
});
const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
scene.add(terrainMesh);

const plinthGroup = new THREE.Group();
const plinthMat = new THREE.MeshStandardMaterial({ color: 0x16120e, roughness: 0.78, metalness: 0.25 });
const brassTrimMat = new THREE.MeshStandardMaterial({ color: 0xb88f46, roughness: 0.42, metalness: 0.72 });
const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(WORLD_W + 8, 5.2, WORLD_H + 8), plinthMat);
plinthBase.position.y = -2.7;
plinthGroup.add(plinthBase);
[
  [WORLD_W + 9, 0.9, 1.4, 0, 0.2, -WORLD_H / 2 - 4.0],
  [WORLD_W + 9, 0.9, 1.4, 0, 0.2, WORLD_H / 2 + 4.0],
  [1.4, 0.9, WORLD_H + 9, -WORLD_W / 2 - 4.0, 0.2, 0],
  [1.4, 0.9, WORLD_H + 9, WORLD_W / 2 + 4.0, 0.2, 0]
].forEach(([w, h, d, x, y, z]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brassTrimMat);
  m.position.set(x, y, z);
  plinthGroup.add(m);
});
scene.add(plinthGroup);

// === WATER & SHORELINE FOAM SHADER ===
const waterUniforms = {
  uTime: { value: 0 },
  uOceanMask: { value: null },
  uSunDir: { value: new THREE.Vector3(0.5, 0.75, 0.35).normalize() },
  uSunColor: { value: new THREE.Color(0xffe8ba) }
};

const waterMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: waterUniforms,
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vWorldPos;
    void main() {
      vUv = uv;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform sampler2D uOceanMask;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    varying vec2 vUv;
    varying vec3 vWorldPos;

    float waveH(vec2 p, float t) {
      float w1 = sin(p.x * 0.36 + t * 0.85) * cos(p.y * 0.32 - t * 0.65);
      float w2 = sin(p.x * 0.78 - p.y * 0.64 + t * 1.25) * 0.5;
      float w3 = cos(p.x * 1.45 + p.y * 1.25 - t * 1.5) * 0.25;
      return (w1 + w2 + w3) * 0.57;
    }

    void main() {
      vec3 mask = texture2D(uOceanMask, vUv).rgb;
      float isOcean = smoothstep(0.22, 0.68, mask.r);
      if (isOcean < 0.01) discard;

      float shoreSDF = mask.g;
      float shallow = mask.b;

      vec2 wp = vWorldPos.xz * 0.65;
      float e = 0.22;
      float hC = waveH(wp, uTime);
      float hX = waveH(wp + vec2(e, 0.0), uTime);
      float hZ = waveH(wp + vec2(0.0, e), uTime);
      vec3 N = normalize(vec3((hC - hX) * 0.32, 1.0, (hC - hZ) * 0.32));

      vec3 V = normalize(cameraPosition - vWorldPos);
      vec3 H = normalize(uSunDir + V);
      float spec = pow(max(dot(N, H), 0.0), 62.0);
      float broadGlint = pow(max(dot(N, H), 0.0), 10.0) * 0.13;
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

      float foamWave = sin(shoreSDF * 28.0 - uTime * 2.2 + hC * 2.2) * 0.5 + 0.5;
      float innerRim = smoothstep(0.68, 0.95, shoreSDF);
      float outerRipple = smoothstep(0.24, 0.72, shoreSDF) * smoothstep(0.55, 0.88, foamWave);
      float foam = clamp(innerRim * 0.75 + outerRipple * 0.48, 0.0, 1.0);

      vec3 col = mix(vec3(0.16, 0.34, 0.44), vec3(0.30, 0.72, 0.78), shallow * 0.8);
      col += uSunColor * (spec * 1.1 + broadGlint);
      col = mix(col, vec3(0.88, 0.96, 0.98), foam * 0.72);

      float alpha = isOcean * clamp(0.10 + fresnel * 0.22 + shallow * 0.10 + spec * 0.55 + foam * 0.36, 0.0, 0.76);
      gl_FragColor = vec4(col, alpha);
    }
  `
});

const waterGeo = new THREE.PlaneGeometry(WORLD_W, WORLD_H, 1, 1);
waterGeo.rotateX(-Math.PI / 2);
const waterMesh = new THREE.Mesh(waterGeo, waterMat);
waterMesh.position.y = getSeaY();
scene.add(waterMesh);

// === CLOUDS & OUTER EXPANSE MIST SHADER ===
const cloudUniforms = {
  uTime: { value: 0 },
  uCloudFade: { value: 0.75 },
  uMistColor: { value: new THREE.Color(0x529aa3) }
};

const cloudMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: cloudUniforms,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform float uTime; uniform float uCloudFade; uniform vec3 uMistColor; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    float fbm(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.04; a*=0.5; } return v; }
    void main(){
      vec2 drift = vec2(uTime*0.008, uTime*0.003);
      float wisps = smoothstep(0.58, 0.82, fbm(vUv*vec2(7.5,5.5)+drift)) * 0.20 * uCloudFade;
      float edgeDist = min(min(vUv.x,1.0-vUv.x)*1.33, min(vUv.y,1.0-vUv.y));
      float borderMist = smoothstep(0.095, 0.0, edgeDist + (fbm(vUv*vec2(14.0,10.0)-drift*1.8)-0.5)*0.04) * 0.56;
      vec3 col = mix(vec3(0.95,0.93,0.88), uMistColor, clamp(borderMist*1.25,0.0,1.0));
      float alpha = clamp(wisps + borderMist, 0.0, 0.65);
      if(alpha < 0.005) discard;
      gl_FragColor = vec4(col, alpha);
    }
  `
});

const cloudGeo = new THREE.PlaneGeometry(WORLD_W + 44, WORLD_H + 44, 1, 1);
cloudGeo.rotateX(-Math.PI / 2);
const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
cloudMesh.position.y = 26.0;
scene.add(cloudMesh);

// === OVERLAY GROUPS ===
const grpTerritories = new THREE.Group();
const grpDanger = new THREE.Group();
const grpRivers = new THREE.Group();
const grpLandRoutes = new THREE.Group();
const grpSeaRoutes = new THREE.Group();
const grpCompass = new THREE.Group();
const grpLabels = new THREE.Group();

let mountainSys = null, forestSys = null, citySys = null, creatureSys = null;
scene.add(grpTerritories, grpDanger, grpRivers, grpLandRoutes, grpSeaRoutes, grpCompass, grpLabels);

const routeMeshes = [];
let pinObjects = [], regionObjects = [], subLabelObjects = [], outerObjects = [];

function clearGroup(group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }
  }
}

function clearCss2dGroup() {
  while (grpLabels.children.length > 0) {
    const c = grpLabels.children[0];
    if (c.element && c.element.parentNode) c.element.parentNode.removeChild(c.element);
    grpLabels.remove(c);
  }
  pinObjects = []; regionObjects = []; subLabelObjects = []; outerObjects = [];
}

function buildCompass3D() {
  clearGroup(grpCompass);
  const { x: cx, z: cz } = mapToWorldXZ(104, 665);
  const y = getSeaY() + 0.35;
  const rhumbMat = new THREE.LineBasicMaterial({ color: 0xd9b66c, transparent: true, opacity: 0.13 });
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    grpCompass.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(cx, y, cz),
        new THREE.Vector3(cx + Math.cos(a) * 460, y, cz + Math.sin(a) * 460)
      ]),
      rhumbMat
    ));
  }

  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.translate(256, 256);
  ctx.beginPath(); ctx.arc(0, 0, 178, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(18, 14, 10, 0.56)"; ctx.fill();
  ctx.lineWidth = 7; ctx.strokeStyle = "#cfa452"; ctx.stroke();
  ctx.beginPath(); ctx.setLineDash([12, 10]); ctx.arc(0, 0, 150, 0, Math.PI * 2);
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(240, 212, 145, 0.62)"; ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate(Math.PI / 4 + (i * Math.PI) / 2);
    ctx.beginPath(); ctx.moveTo(0, -162); ctx.lineTo(20, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = "#b88a38"; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -162); ctx.lineTo(-20, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = "#704d16"; ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate((i * Math.PI) / 2);
    const tip = i === 0 ? 228 : 198;
    ctx.beginPath(); ctx.moveTo(0, -tip); ctx.lineTo(28, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = "#efd084"; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -tip); ctx.lineTo(-28, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = "#966920"; ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fillStyle = "#ebd086"; ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const roseGeo = new THREE.PlaneGeometry(30, 30);
  roseGeo.rotateX(-Math.PI / 2);
  const roseMesh = new THREE.Mesh(roseGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  roseMesh.position.set(cx, y + 0.08, cz);
  grpCompass.add(roseMesh);
}

function buildPolygonOverlay(group, items, isDanger = false) {
  clearGroup(group);
  items.forEach((item) => {
    const rawPts = item.points.trim().split(/\s+/).map((p) => {
      const [px, py] = p.split(",").map(Number);
      return { x: px, y: py };
    });
    if (rawPts.length < 3) return;
    const border3D = [];
    for (let i = 0; i < rawPts.length; i++) {
      const a = rawPts[i], b = rawPts[(i + 1) % rawPts.length];
      for (let s = 0; s < 10; s++) {
        const t = s / 10, mx = a.x + (b.x - a.x) * t, my = a.y + (b.y - a.y) * t;
        const { x, z } = mapToWorldXZ(mx, my);
        border3D.push(new THREE.Vector3(x, Math.max(getSeaY(), getTerrainY(mx, my)) + (isDanger ? 0.55 : 0.40), z));
      }
    }
    border3D.push(border3D[0].clone());
    const strokeCol = isDanger ? 0xd94b43 : new THREE.Color(item.stroke || "#d9ad54");
    const mat = (isDanger || item.dashed)
      ? new THREE.LineDashedMaterial({ color: strokeCol, dashSize: isDanger ? 3.2 : 2.6, gapSize: 2.0, transparent: true, opacity: isDanger ? 0.88 : 0.70 })
      : new THREE.LineBasicMaterial({ color: strokeCol, transparent: true, opacity: 0.85 });
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(border3D), mat);
    if (line.computeLineDistances) line.computeLineDistances();
    group.add(line);

    const shapeGeo = new THREE.ShapeGeometry(new THREE.Shape(rawPts.map((p) => new THREE.Vector2(p.x, p.y))), 4);
    const pos = shapeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const mx = pos.getX(i), my = pos.getY(i);
      const { x, z } = mapToWorldXZ(mx, my);
      pos.setXYZ(i, x, Math.max(getSeaY(), getTerrainY(mx, my)) + (isDanger ? 0.30 : 0.18), z);
    }
    shapeGeo.computeVertexNormals();
    group.add(new THREE.Mesh(shapeGeo, new THREE.MeshBasicMaterial({
      color: isDanger ? 0xc2342d : strokeCol, transparent: true, opacity: isDanger ? 0.16 : 0.09, side: THREE.DoubleSide, depthWrite: false
    })));
  });
}

function buildNaturalRivers3D() {
  clearGroup(grpRivers);
  const riverMat = new THREE.MeshStandardMaterial({ color: 0x3b8aa1, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  (data.suggestedRivers || []).forEach((rv) => {
    const pts2d = sampleSvgPath(rv.path, 28);
    if (pts2d.length < 3) return;
    const positions = [], indices = [];
    for (let i = 0; i < pts2d.length; i++) {
      const t = i / (pts2d.length - 1), halfW = 0.28 + t * 0.68;
      const curr = mapToWorldXZ(pts2d[i].x, pts2d[i].y);
      const prev = mapToWorldXZ(pts2d[Math.max(0, i - 1)].x, pts2d[Math.max(0, i - 1)].y);
      const next = mapToWorldXZ(pts2d[Math.min(pts2d.length - 1, i + 1)].x, pts2d[Math.min(pts2d.length - 1, i + 1)].y);
      const dx = next.x - prev.x, dz = next.z - prev.z, len = Math.hypot(dx, dz) || 1;
      const px = -dz / len, pz = dx / len;
      const y = Math.max(getSeaY() + 0.08, getTerrainY(pts2d[i].x, pts2d[i].y) + 0.14);
      positions.push(curr.x + px * halfW, y, curr.z + pz * halfW, curr.x - px * halfW, y, curr.z - pz * halfW);
      if (i < pts2d.length - 1) { const b = i * 2; indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    grpRivers.add(new THREE.Mesh(geo, riverMat));
  });
}

function buildRoutes3D() {
  clearGroup(grpLandRoutes); clearGroup(grpSeaRoutes);
  routeMeshes.length = 0;
  data.routes.forEach((rt) => {
    const pts2d = sampleSvgPath(rt.path, 24);
    const pts3d = pts2d.map((p) => {
      const { x, z } = mapToWorldXZ(p.x, p.y);
      const y = rt.type === "sea" ? getSeaY() + 0.36 : Math.max(getSeaY(), getTerrainY(p.x, p.y)) + 0.38;
      return new THREE.Vector3(x, y, z);
    });
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts3d),
      new THREE.LineDashedMaterial({ color: rt.type === "land" ? 0xf2ecdc : 0xf2d45c, dashSize: 2.6, gapSize: 2.1, transparent: true, opacity: 0.85 })
    );
    line.computeLineDistances();
    (rt.type === "land" ? grpLandRoutes : grpSeaRoutes).add(line);
    routeMeshes.push(line);

    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts3d), Math.max(24, pts3d.length), 0.22, 6, false),
      new THREE.MeshBasicMaterial({ color: rt.type === "land" ? 0xf5df9e : 0xf5d64a, transparent: true, opacity: 0.78 })
    );
    tube.visible = false;
    tube.userData = { isHighlightTube: true, from: rt.from, to: rt.to };
    (rt.type === "land" ? grpLandRoutes : grpSeaRoutes).add(tube);
    routeMeshes.push(tube);
  });
}

function rebuildAll3DOverlays() {
  waterMesh.position.y = getSeaY();
  buildCompass3D();
  buildPolygonOverlay(grpTerritories, data.territories, false);
  buildPolygonOverlay(grpDanger, data.dangerZones, true);
  buildRoutes3D();
  buildNaturalRivers3D();
  if (mountainSys) mountainSys.updateHeights(reliefMultiplier);
  if (forestSys) forestSys.updateHeights();
  if (citySys) citySys.updateHeights();
  if (creatureSys) creatureSys.updateHeights();
  updatePinElevations();
  highlightConnectedRoutes(selectedId);
}

// === CSS2D LABELS + PER-LABEL DISTANCE CULLING ===
function getFilteredLocations() {
  const q = searchQuery.trim().toLowerCase();
  return data.locations.filter((loc) => {
    if (activeCategory !== "all" && loc.category !== activeCategory) return false;
    if (!q) return true;
    const hay = [loc.code, loc.name, loc.polity, loc.continent, loc.summary, loc.lore,
      ...(loc.artifacts || []), ...(loc.highlights || []), ...(loc.sublist || [])].join(" ").toLowerCase();
    return hay.includes(q);
  });
}

function getPinLodTier(loc) {
  if (["W1", "W4", "W7", "E1", "E5"].includes(loc.id)) return 1;
  if (loc.category === "kingdom" || loc.category === "empire" || loc.category === "extreme") return 2;
  return 3;
}

function buildCss2dLabels() {
  clearCss2dGroup();

  data.regionLabels.forEach((rl) => {
    const div = document.createElement("div");
    div.className = `region-label-3d ${rl.style} lod-tier-${rl.style === "continent" ? 1 : 2}`;
    div.innerHTML = `<div class="r-title">${escapeHtml(rl.text)}</div>${rl.sub ? `<div class="r-sub">${escapeHtml(rl.sub)}</div>` : ""}`;
    const obj = new CSS2DObject(div);
    const { x, z } = mapToWorldXZ(rl.x, rl.y);
    obj.position.set(x, Math.max(getSeaY(), getTerrainY(rl.x, rl.y)) + 4.0, z);
    obj.userData = { mx: rl.x, my: rl.y, lift: 4.0 };
    grpLabels.add(obj);
    regionObjects.push(obj);
  });

  [
    { text: "▲ Benua Luar · 2–3× Lebih Luas ▲", mx: 1000, my: 26 },
    { text: "▼ Batas Dunia yang Diketahui · Terra Incognita ▼", mx: 1000, my: 1474 }
  ].forEach((oe) => {
    const div = document.createElement("div");
    div.className = "outer-label-3d lod-tier-1";
    div.textContent = oe.text;
    div.addEventListener("click", (e) => { e.stopPropagation(); openOuterModal(); });
    const obj = new CSS2DObject(div);
    const { x, z } = mapToWorldXZ(oe.mx, oe.my);
    obj.position.set(x, getSeaY() + 2.5, z);
    obj.userData = { mx: oe.mx, my: oe.my, lift: 2.5 };
    grpLabels.add(obj);
    outerObjects.push(obj);
  });

  data.locations.forEach((loc) => {
    const cat = data.categories[loc.category] || data.categories.kingdom;
    const tier = getPinLodTier(loc);
    const isMajor = loc.category === "empire" || loc.category === "extreme";
    const div = document.createElement("div");
    div.className = `map-pin-3d lod-tier-${tier}${loc.id === selectedId ? " selected force-visible" : ""}`;
    div.innerHTML = `
      <div class="pin-seal${isMajor ? " major" : ""}${loc.danger === "EXTREME" ? " extreme" : ""}"
           style="background:${cat.color};color:${cat.text};border-color:${cat.border}">
        <span>${escapeHtml(loc.code)}</span>
      </div>
      <div class="pin-stem"></div>
      <div class="pin-name">${escapeHtml(loc.mapLabel || loc.name)}</div>
    `;
    div.addEventListener("click", (e) => {
      e.stopPropagation();
      selectLocation(loc.id, false);
    });
    const obj = new CSS2DObject(div);
    const { x, z } = mapToWorldXZ(loc.x, loc.y);
    const lift = loc.id === "W1" ? 8.2 : loc.id === "DRG" ? 9.5 : loc.id === "SRP" ? 5.8 : isMajor ? 5.5 : 4.4;
    obj.position.set(x, Math.max(getSeaY(), getTerrainY(loc.x, loc.y)) + lift, z);
    obj.userData = { id: loc.id, mx: loc.x, my: loc.y, lift };
    grpLabels.add(obj);
    pinObjects.push(obj);
  });

  (data.subLabels || []).forEach((sl) => {
    const div = document.createElement("div");
    div.className = `sub-label-3d kind-${sl.kind || "landmark"} lod-tier-4`;
    div.innerHTML = `<div class="sub-chip">${escapeHtml(sl.text)}</div>${sl.sub ? `<div class="sub-sub">${escapeHtml(sl.sub)}</div>` : ""}`;
    div.addEventListener("click", (e) => {
      e.stopPropagation();
      if (sl.parentId) selectLocation(sl.parentId, false);
    });
    const obj = new CSS2DObject(div);
    const { x, z } = mapToWorldXZ(sl.x, sl.y);
    obj.position.set(x, Math.max(getSeaY(), getTerrainY(sl.x, sl.y)) + 3.2, z);
    obj.userData = { mx: sl.x, my: sl.y, lift: 3.2 };
    grpLabels.add(obj);
    subLabelObjects.push(obj);
  });

  syncLayerVisibility();
}

function updatePinElevations() {
  [...pinObjects, ...regionObjects, ...subLabelObjects, ...outerObjects].forEach((obj) => {
    const { mx, my, lift } = obj.userData;
    const { x, z } = mapToWorldXZ(mx, my);
    obj.position.set(x, Math.max(getSeaY(), getTerrainY(mx, my)) + lift, z);
  });
}

function syncLayerVisibility() {
  css2dMount.classList.toggle("lod-auto", semanticLodEnabled);
  pinObjects.forEach((o) => o.element.classList.toggle("hidden-2d", !layers.pins));
  subLabelObjects.forEach((o) => o.element.classList.toggle("hidden-2d", !layers.subLabels));
  regionObjects.forEach((o) => o.element.classList.toggle("hidden-2d", !layers.regionLabels));
  outerObjects.forEach((o) => o.element.classList.toggle("hidden-2d", !layers.clouds));

  if (citySys) citySys.group.visible = layers.cities3d;
  if (mountainSys) mountainSys.group.visible = layers.mountains3d;
  if (creatureSys) creatureSys.group.visible = layers.creatures3d;
  if (forestSys) forestSys.group.visible = layers.forests3d;

  grpLandRoutes.visible = layers.landRoutes;
  grpSeaRoutes.visible = layers.seaRoutes;
  grpTerritories.visible = layers.territories;
  grpDanger.visible = layers.dangerZones;
  grpRivers.visible = layers.rivers;
  waterMesh.visible = layers.waterShader;
  cloudMesh.visible = layers.clouds;
  grpCompass.visible = layers.compass;
}

function highlightConnectedRoutes(locId) {
  routeMeshes.forEach((obj) => {
    if (obj.userData.isHighlightTube) {
      obj.visible = Boolean(locId && (obj.userData.from === locId || obj.userData.to === locId));
    }
  });
}

// === SUN TIME-OF-DAY LIGHTING ===
function updateSunLighting(hour) {
  sunHour = hour;
  const t = (hour - 6.5) / (18.0 - 6.5);
  const elev = Math.sin(t * Math.PI) * 1.15 + 0.18;
  const azim = (t - 0.5) * 2.55;
  const dist = 320;
  const sx = Math.sin(azim) * Math.cos(elev) * dist;
  const sy = Math.sin(elev) * dist;
  const sz = Math.cos(azim) * Math.cos(elev) * dist * 0.65;

  sunLight.position.set(sx, sy, sz);
  waterUniforms.uSunDir.value.set(sx, sy, sz).normalize();

  let sunCol, fogCol, skyCol, intensity, labelStr;
  if (hour < 9.5) {
    sunCol = new THREE.Color(0xffc99e); fogCol = new THREE.Color(0x181512); skyCol = new THREE.Color(0xdccdc0);
    intensity = 1.62; labelStr = "Fajar";
  } else if (hour < 15.2) {
    sunCol = new THREE.Color(0xfff4de); fogCol = new THREE.Color(0x13110e); skyCol = new THREE.Color(0xd6e6f0);
    intensity = 1.92; labelStr = "Siang";
  } else {
    sunCol = new THREE.Color(0xffaa5c); fogCol = new THREE.Color(0x1c1411); skyCol = new THREE.Color(0xe8b58a);
    intensity = 1.78; labelStr = "Senja";
  }

  sunLight.color.copy(sunCol);
  sunLight.intensity = intensity;
  hemiLight.color.copy(skyCol);
  waterUniforms.uSunColor.value.copy(sunCol);
  scene.fog.color.copy(fogCol);
  scene.background.copy(fogCol);

  const hh = Math.floor(hour);
  const mm = Math.round((hour - hh) * 60);
  const timeStr = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  document.getElementById("label-sun-time").textContent = `${timeStr} · ${labelStr}`;
  tagSunHour.textContent = timeStr;
  tagSunPhase.textContent = labelStr;
}

function flyCameraTo(mx, my, distance = 96, tiltDeg = 54, azimuthDeg = 0, smooth = true) {
  const { x, z } = mapToWorldXZ(mx, my);
  const y = Math.max(getSeaY(), getTerrainY(mx, my)) + 1.5;
  const polar = THREE.MathUtils.degToRad(tiltDeg);
  const azim = THREE.MathUtils.degToRad(azimuthDeg);
  controls.setLookAt(
    x + distance * Math.sin(polar) * Math.sin(azim),
    y + distance * Math.cos(polar),
    z + distance * Math.sin(polar) * Math.cos(azim),
    x, y, z, smooth
  );
}

function resetWorldView(tiltDeg = 42, smooth = true) {
  flyCameraTo(1000, 745, 325, tiltDeg, 0, smooth);
}

// === ILLUMINATED ROYAL PARCHMENT SCROLL INFOGRAPHIC & CHRONICLE ===
function getBiomeMedallionSvg(loc) {
  const txt = `${loc.climate || ""} ${loc.continent || ""} ${loc.category || ""}`.toLowerCase();
  if (txt.includes("gurun") || txt.includes("iunu")) {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="11" r="4"/><path d="M12 3v2M12 17v2M4 11h2M18 11h2M6.3 5.3l1.4 1.4M16.3 15.3l1.4 1.4M17.7 5.3l-1.4 1.4M7.7 15.3l-1.4 1.4M3 20l6-5 4 3 4-4 4 6"/></svg>';
  }
  if (txt.includes("es") || txt.includes("dingin") || txt.includes("skaldheim") || txt.includes("salju")) {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/><circle cx="12" cy="12" r="2.5"/></svg>';
  }
  if (loc.category === "elf" || txt.includes("hutan") || txt.includes("rimba")) {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 21V9M12 13c-4-1-6-4-6-8 4 0 6 2 6 6ZM12 11c4-1 6-4 6-8-4 0-6 2-6 6Z"/><path d="M7 21h10"/></svg>';
  }
  if (loc.category === "extreme" || txt.includes("naga") || txt.includes("orc")) {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2 15 8l6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1 3-6Z"/></svg>';
  }
  if (txt.includes("laut") || txt.includes("selat") || txt.includes("danau") || txt.includes("pesisir") || txt.includes("pulau")) {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 14c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><circle cx="12" cy="7" r="3"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 20h16M6 20V9l6-5 6 5v11M9 20v-5h6v5"/></svg>';
}

function getDefaultImageForLocation(loc) {
  const def = window.VESPERA_DEFAULT_DATA.locations.find((d) => d.id === loc.id);
  if (def && def.image) return def.image;
  if (loc.category === "elf") return "assets/cities/rimba-aeloria.jpg";
  if (loc.category === "extreme") return "assets/cities/kargath-orc.jpg";
  if ((loc.climate || "").toLowerCase().includes("es")) return "assets/cities/arch-ice-island.jpg";
  if ((loc.climate || "").toLowerCase().includes("gurun")) return "assets/cities/arch-desert-port.jpg";
  return "assets/cities/arch-medieval-valley.jpg";
}

function buildLoreHtml(loc) {
  const lvl = loc.techLevel || 0;
  const gaugeHtml = `
    <div class="tech-gauge">
      ${Array.from({ length: 5 }, (_, i) => `<span class="tech-seg${i < lvl ? " on" : ""}"></span>`).join("")}
      <span class="tech-num">${lvl}/5</span>
    </div>
  `;

  const connectedRoutes = data.routes.filter((r) => r.from === loc.id || r.to === loc.id);
  const routesHtml = connectedRoutes.length
    ? connectedRoutes.map((rt) => {
        const otherId = rt.from === loc.id ? rt.to : rt.from;
        const otherLoc = data.locations.find((l) => l.id === otherId);
        const otherName = otherLoc ? `${otherLoc.name} (${otherLoc.code})` : otherId;
        return `
          <button class="route-link-btn" data-jump="${escapeHtml(otherId)}">
            <span>${escapeHtml(rt.name)}<br><small>→ ${escapeHtml(otherName)}</small></span>
            <span class="route-tag ${rt.type}">${rt.type === "land" ? "Darat" : "Laut"}</span>
          </button>
        `;
      }).join("")
    : `<div style="font-size:14px;font-style:italic;opacity:0.75;">Terisolasi — tidak terhubung rute resmi.</div>`;

  const imgSrc = loc.image || getDefaultImageForLocation(loc);
  const waxClass =
    loc.danger === "EXTREME" || loc.danger === "Tinggi" ? "" :
    loc.category === "elf" ? " elf" :
    loc.category === "mystery" ? " mystery" : " safe";

  const artifactsHtml = (loc.artifacts && loc.artifacts.length)
    ? `<div class="insp-block"><h3>Artefak &amp; Peninggalan</h3>${loc.artifacts.map((a) => `<div class="artifact-card">${escapeHtml(a)}</div>`).join("")}</div>` : "";
  const sublistHtml = (loc.sublist && loc.sublist.length)
    ? `<div class="insp-block"><h3>${escapeHtml(loc.sublistTitle || "Daftar Khusus")}</h3><ul class="sublist">${loc.sublist.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul></div>` : "";
  const highlightsHtml = (loc.highlights && loc.highlights.length)
    ? `<div class="insp-block"><h3>Catatan Wilayah</h3><ul class="highlight-list">${loc.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul></div>` : "";

  const auditText = loc._meta
    ? `Disunting oleh <strong>${escapeHtml(loc._meta.updatedBy)}</strong> · ${escapeHtml(formatIndoDate(loc._meta.updatedAt))}`
    : `Arsip Kanon Vespera · Siap disunting bersama`;

  const historyBtnHtml = CLOUD_API
    ? `<button class="history-link-btn" data-history="${escapeHtml(loc.id)}">Riwayat Revisi</button>`
    : "";

  return `
    <div class="medallion-row">
      <div class="medallion-circle" title="Lambang Bioma">${getBiomeMedallionSvg(loc)}</div>
      <div class="medallion-center-line">
        <span class="medallion-kicker">Piagam Resmi Kartografi Vespera</span>
        <div class="medallion-flourish"></div>
      </div>
      <div class="wax-seal-badge${waxClass}" title="Stempel Resmi & Tingkat Bahaya">
        <span>${escapeHtml(loc.code)}<br>${escapeHtml(loc.danger === "EXTREME" ? "EXTR" : loc.danger.slice(0, 4).toUpperCase())}</span>
      </div>
    </div>

    <div class="scroll-title-block">
      <h2 class="insp-title">${escapeHtml(loc.name)}</h2>
      ${loc.epithet ? `<div class="insp-epithet">“${escapeHtml(loc.epithet)}”</div>` : ""}
      <div class="insp-polity">${escapeHtml(loc.polity)}</div>
      <div class="insp-continent">${escapeHtml(loc.continent)} · ${loc.x}° E, ${loc.y}° S</div>
    </div>

    <div class="codex-layout">
      <div class="codex-col-visual">
        <div class="scroll-art-stage" data-expand-art="1" title="Klik untuk memperluas / meringkas gulungan infografis">
          <img src="${escapeHtml(imgSrc)}" alt="Ilustrasi ${escapeHtml(loc.name)}" loading="lazy" onerror="this.src='assets/cities/arch-medieval-valley.jpg'" />
          <div class="scroll-art-caption">
            <span>Sketsa Lapangan · ${escapeHtml(loc.name)}</span>
            <span>${connectedRoutes.length ? `${connectedRoutes.length} Jalur Aktif` : "Wilayah Terisolasi"}</span>
          </div>
        </div>

        <div class="codex-infographic-grid">
          <div class="info-cell">
            <span class="info-ico"><svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="3.2"/><path d="M10 2v3M10 15v3M2 10h3M15 10h3M4.3 4.3l2.1 2.1M13.6 13.6l2.1 2.1M15.7 4.3l-2.1 2.1M6.4 13.6l-2.1 2.1"/></svg></span>
            <div>
              <label>Teknologi Steampunk</label>
              ${gaugeHtml}
            </div>
          </div>
          <div class="info-cell">
            <span class="info-ico"><svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7.5" cy="6.5" r="2.5"/><path d="M3 16c.5-3 2.5-4.5 4.5-4.5S11.5 13 12 16M13.5 7.5a2 2 0 1 0 0-4M14 11.5c1.8.3 3 1.5 3.3 4.5"/></svg></span>
            <div>
              <label>Populasi &amp; Skala</label>
              <div class="info-val">${escapeHtml(loc.population || "Belum tercatat")}</div>
            </div>
          </div>
          <div class="info-cell">
            <span class="info-ico"><svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 15h12a3 3 0 0 0 .5-5.9A4.5 4.5 0 0 0 8 7.5 3.2 3.2 0 0 0 4 15Z"/></svg></span>
            <div>
              <label>Iklim &amp; Bioma</label>
              <div class="info-val">${escapeHtml(loc.climate || loc.continent)}</div>
            </div>
          </div>
          <div class="info-cell">
            <span class="info-ico"><svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><polygon points="10,2 17,7 14,17 6,17 3,7"/></svg></span>
            <div>
              <label>Ekonomi &amp; Kekuatan</label>
              <div class="info-val">${escapeHtml(loc.economy || "Perdagangan Regional")}</div>
            </div>
          </div>
        </div>

        <p class="insp-summary">“${escapeHtml(loc.summary)}”</p>
      </div>

      <div class="codex-col-text">
        <div class="insp-block" style="margin-top:4px;"><h3>Kronik &amp; Sejarah</h3><p class="insp-lore">${escapeHtml(loc.lore)}</p></div>
        ${artifactsHtml}${sublistHtml}${highlightsHtml}
        <div class="insp-block"><h3>Akses Jalur</h3><div class="route-links">${routesHtml}</div></div>
      </div>
    </div>

    <div class="scroll-audit-stamp">
      <span>${auditText}</span>
      ${historyBtnHtml}
    </div>
  `;
}

function setScrollExpanded(expanded) {
  inspector.classList.toggle("expanded", expanded);
  expandScrollIcon.innerHTML = expanded
    ? '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7"/>'
    : '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>';
  btnExpandScroll.title = expanded ? "Ringkas Gulungan ke Sisi Kanan" : "Perluas Gulungan Layar Penuh";
}

function renderInspector(loc, { keepScroll = false } = {}) {
  const cat = data.categories[loc.category] || data.categories.kingdom;
  const codeEl = document.getElementById("insp-code");
  codeEl.textContent = loc.code;
  codeEl.style.background = cat.color;
  codeEl.style.color = cat.text;

  document.getElementById("insp-category").textContent = cat.label;
  const dangerEl = document.getElementById("insp-danger");
  dangerEl.textContent = `Bahaya: ${loc.danger}`;
  dangerEl.className = `scroll-danger-tag danger-${loc.danger}`;

  const prevTop = inspectorBody.scrollTop;
  inspectorBody.innerHTML = buildLoreHtml(loc);
  inspectorBody.scrollTop = keepScroll ? prevTop : 0;

  inspectorBody.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => selectLocation(btn.getAttribute("data-jump"), true));
  });
  inspectorBody.querySelectorAll("[data-expand-art]").forEach((el) => {
    el.addEventListener("click", () => setScrollExpanded(!inspector.classList.contains("expanded")));
  });
  inspectorBody.querySelectorAll("[data-history]").forEach((btn) => {
    btn.addEventListener("click", () => openRevisionHistory(loc.id, loc.name));
  });

  inspector.classList.remove("closed");
}

function selectLocation(id, shouldFly = false) {
  const loc = data.locations.find((l) => l.id === id);
  if (!loc) return;
  selectedId = id;
  atmospherePanel.classList.add("hidden");

  // PERSISTENT VOICE-OVER: NEVER stop audio! Gracefully tuck tour card into Mini Ribbon!
  if (tourActive && !tourMinimized) {
    setTourMinimized(true);
  } else if (!tourActive) {
    setActiveNavTab("map");
  }

  buildCss2dLabels();
  highlightConnectedRoutes(id);
  renderInspector(loc);
  if (shouldFly) flyCameraTo(loc.x + 56, loc.y, 76, 54, -14, true);
}

function closeInspector() {
  selectedId = null;
  setScrollExpanded(false);
  inspector.classList.add("closed");
  highlightConnectedRoutes(null);
  buildCss2dLabels();
}

function renderChronicleDirectory() {
  const visible = getFilteredLocations();
  locationCount.textContent = visible.length;
  locationList.innerHTML = "";
  if (!visible.length) {
    locationList.innerHTML = `<div style="padding:18px;color:#968975;font-style:italic;text-align:center;">Tidak ada wilayah yang cocok.</div>`;
    return;
  }
  visible.forEach((loc) => {
    const cat = data.categories[loc.category] || data.categories.kingdom;
    const btn = document.createElement("button");
    btn.className = `loc-item${loc.id === chroniclePreviewId ? " selected" : ""}`;
    btn.innerHTML = `
      <span class="loc-code-badge" style="background:${cat.color};color:${cat.text}">${escapeHtml(loc.code)}</span>
      <span class="loc-meta"><strong>${escapeHtml(loc.name)}</strong><small>${escapeHtml(loc.polity)}</small></span>
    `;
    btn.addEventListener("click", () => {
      chroniclePreviewId = loc.id;
      renderChronicleDirectory();
      chroniclePreview.innerHTML = `
        ${buildLoreHtml(loc)}
        <div style="margin-top:18px;padding-top:12px;border-top:1px solid var(--gold-hair);display:flex;gap:8px;">
          <button id="btn-chronicle-fly" class="rpg-btn gold-btn">Buka Gulungan &amp; Terbang ke Lokasi →</button>
        </div>
      `;
      chroniclePreview.querySelectorAll("[data-jump]").forEach((jbtn) => {
        jbtn.addEventListener("click", () => {
          chronicleModal.classList.add("hidden");
          selectLocation(jbtn.getAttribute("data-jump"), true);
        });
      });
      document.getElementById("btn-chronicle-fly").addEventListener("click", () => {
        chronicleModal.classList.add("hidden");
        selectLocation(loc.id, true);
      });
    });
    locationList.appendChild(btn);
  });
}

// =========================================================================
// PERSISTENT FEMALE STORYTELLER VOICE-OVER ENGINE (BAB I–IX)
// Keeps playing smoothly even when opening, reading, or editing any city!
// =========================================================================
const tourCard = document.getElementById("tour-card");
const voMiniBar = document.getElementById("vo-mini-bar");
const voWave = document.getElementById("vo-wave");
const miniWave = document.getElementById("mini-wave");
const voFill = document.getElementById("vo-fill");
const miniFill = document.getElementById("mini-fill");
const voTime = document.getElementById("vo-time");
const miniTime = document.getElementById("mini-time");
const voStatusLabel = document.getElementById("vo-status-label");
const voPlayIcon = document.getElementById("vo-play-icon");
const miniPlayIcon = document.getElementById("mini-play-icon");
const voMuteIcon = document.getElementById("vo-mute-icon");
const chapterDrawer = document.getElementById("tour-chapter-drawer");

const voAudio = new Audio();
voAudio.preload = "auto";

let tourActive = false;
let tourMinimized = false;
let tourPaused = false;
let tourMuted = false;
let tourIndex = 0;
let fallbackTimer = null;

function fmtSec(sec) {
  if (!isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function setVoPlayingUI(playing) {
  const anim = playing && !tourMuted;
  voWave.classList.toggle("playing", anim);
  miniWave.classList.toggle("playing", anim);
  const svgHtml = playing
    ? '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>'
    : '<polygon points="7,4 20,12 7,20"/>';
  voPlayIcon.innerHTML = svgHtml;
  miniPlayIcon.innerHTML = svgHtml;
}

function setTourMinimized(mini) {
  tourMinimized = mini;
  if (!tourActive) {
    tourCard.classList.add("hidden");
    voMiniBar.classList.add("hidden");
    return;
  }
  tourCard.classList.toggle("hidden", mini);
  voMiniBar.classList.toggle("hidden", !mini);
  if (mini) chapterDrawer.classList.add("hidden");
}

voAudio.addEventListener("timeupdate", () => {
  if (voAudio.duration) {
    const pct = `${(voAudio.currentTime / voAudio.duration) * 100}%`;
    const txt = `${fmtSec(voAudio.currentTime)} / ${fmtSec(voAudio.duration)}`;
    voFill.style.width = pct;
    miniFill.style.width = pct;
    voTime.textContent = txt;
    miniTime.textContent = txt;
  }
});

voAudio.addEventListener("loadedmetadata", () => {
  const txt = `0:00 / ${fmtSec(voAudio.duration)}`;
  voTime.textContent = txt;
  miniTime.textContent = txt;
});

voAudio.addEventListener("play", () => setVoPlayingUI(true));
voAudio.addEventListener("pause", () => setVoPlayingUI(false));

voAudio.addEventListener("ended", () => {
  setVoPlayingUI(false);
  voFill.style.width = "100%";
  miniFill.style.width = "100%";
  if (!tourActive || tourPaused) return;
  const stops = data.tourStops || [];
  if (tourIndex < stops.length - 1) {
    voStatusLabel.textContent = "Melanjutkan ke bab berikutnya…";
    // Keep camera parked on the city scroll if user is reading a city!
    fallbackTimer = setTimeout(() => {
      const readingCity = Boolean(selectedId) || !inspector.classList.contains("closed");
      showTourStop(tourIndex + 1, { moveCamera: !readingCity });
    }, 1500);
  } else {
    voStatusLabel.textContent = "Akhir Kisah Cincin Vespera";
  }
});

function renderChapterDrawer() {
  const stops = data.tourStops || [];
  chapterDrawer.innerHTML = stops.map((st, idx) => `
    <button class="chapter-pick${idx === tourIndex ? " active" : ""}" data-ch="${idx}">
      <i></i>
      <span><strong>${escapeHtml(st.chapterNum || `Bab ${idx + 1}`)}</strong> · ${escapeHtml(st.title.split("—")[0].trim())}</span>
    </button>
  `).join("");
  chapterDrawer.querySelectorAll("[data-ch]").forEach((btn) => {
    btn.addEventListener("click", () => showTourStop(Number(btn.getAttribute("data-ch")), { moveCamera: true }));
  });
}

function showTourStop(idx, { moveCamera = true } = {}) {
  const stops = data.tourStops || [];
  if (!stops.length) return;
  clearTimeout(fallbackTimer);

  tourIndex = (idx + stops.length) % stops.length;
  const stop = stops[tourIndex];
  const chLabel = stop.chapterNum || `Bab ${tourIndex + 1}`;
  const shortTitle = stop.title.split("—")[0].trim();

  document.getElementById("tour-chapter-num").textContent = chLabel;
  document.getElementById("tour-subtitle").textContent = stop.subtitle;
  document.getElementById("tour-title").textContent = stop.title;
  document.getElementById("tour-narration").textContent = stop.narration;
  document.getElementById("tour-progress").textContent = `${tourIndex + 1} / ${stops.length}`;
  document.getElementById("mini-ch").textContent = chLabel;
  document.getElementById("mini-title").textContent = shortTitle;
  voStatusLabel.textContent = `Narator · ${chLabel}`;
  voFill.style.width = "0%";
  miniFill.style.width = "0%";
  voTime.textContent = "0:00 / 0:00";
  miniTime.textContent = "0:00 / 0:00";

  renderChapterDrawer();

  if (moveCamera) {
    if (typeof stop.sunHour === "number") {
      document.getElementById("slider-sun").value = stop.sunHour;
      updateSunLighting(stop.sunHour);
    }
    const d2x = stop.id === "tour-overview" ? 315 : Math.max(66, stop.distance * 1.55);
    flyCameraTo(stop.x, stop.y, d2x, stop.tiltDeg, stop.azimuthDeg, true);
    highlightConnectedRoutes(stop.locationId);
  }

  // Play expressive Gemini 3.8 TTS female narrator MP3!
  voAudio.pause();
  voAudio.currentTime = 0;
  if (stop.audio) {
    voAudio.src = stop.audio;
    voAudio.muted = tourMuted;
    if (!tourPaused) {
      voAudio.play().catch(() => {
        voStatusLabel.textContent = "Klik tombol ▶ untuk memutar suara narator";
        setVoPlayingUI(false);
      });
    }
  }
}

function startTour() {
  atmospherePanel.classList.add("hidden");
  chronicleModal.classList.add("hidden");
  setEditMode(false);
  if (tourActive) {
    // Already running: simply restore the full story card without restarting audio!
    closeInspector();
    setActiveNavTab("tour");
    setTourMinimized(false);
    return;
  }
  closeInspector();
  tourActive = true;
  tourPaused = false;
  setActiveNavTab("tour");
  setTourMinimized(false);
  showTourStop(0, { moveCamera: true });
}

function stopTour(resetCam = false) {
  if (!tourActive) return;
  tourActive = false;
  tourMinimized = false;
  tourPaused = false;
  clearTimeout(fallbackTimer);
  voAudio.pause();
  voAudio.currentTime = 0;
  setVoPlayingUI(false);
  tourCard.classList.add("hidden");
  voMiniBar.classList.add("hidden");
  chapterDrawer.classList.add("hidden");
  setActiveNavTab("map");
  highlightConnectedRoutes(selectedId);
  if (resetCam) resetWorldView(42, true);
}

function toggleVoPlayback() {
  if (voAudio.paused) {
    tourPaused = false;
    voAudio.play().catch(() => {});
  } else {
    tourPaused = true;
    clearTimeout(fallbackTimer);
    voAudio.pause();
  }
}

document.getElementById("btn-vo-toggle").addEventListener("click", toggleVoPlayback);
document.getElementById("btn-mini-toggle").addEventListener("click", toggleVoPlayback);

document.getElementById("btn-vo-replay").addEventListener("click", () => {
  tourPaused = false;
  clearTimeout(fallbackTimer);
  voAudio.currentTime = 0;
  voAudio.play().catch(() => {});
});

document.getElementById("btn-vo-mute").addEventListener("click", () => {
  tourMuted = !tourMuted;
  voAudio.muted = tourMuted;
  const anim = !voAudio.paused && !tourMuted;
  voWave.classList.toggle("playing", anim);
  miniWave.classList.toggle("playing", anim);
  voMuteIcon.innerHTML = tourMuted
    ? '<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="m22 9-6 6M16 9l6 6"/>'
    : '<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9.5 9.5 0 0 1 0 14"/>';
});

function seekVoByClick(e) {
  if (!voAudio.duration) return;
  const r = e.currentTarget.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  voAudio.currentTime = ratio * voAudio.duration;
}
document.getElementById("vo-track").addEventListener("click", seekVoByClick);
document.getElementById("mini-track").addEventListener("click", seekVoByClick);

document.getElementById("btn-tour-prev").addEventListener("click", () => { tourPaused = false; showTourStop(tourIndex - 1, { moveCamera: true }); });
document.getElementById("btn-tour-next").addEventListener("click", () => { tourPaused = false; showTourStop(tourIndex + 1, { moveCamera: true }); });
document.getElementById("btn-mini-prev").addEventListener("click", () => {
  tourPaused = false;
  const readingCity = Boolean(selectedId) || !inspector.classList.contains("closed");
  showTourStop(tourIndex - 1, { moveCamera: !readingCity });
});
document.getElementById("btn-mini-next").addEventListener("click", () => {
  tourPaused = false;
  const readingCity = Boolean(selectedId) || !inspector.classList.contains("closed");
  showTourStop(tourIndex + 1, { moveCamera: !readingCity });
});
document.getElementById("btn-tour-chapters").addEventListener("click", () => chapterDrawer.classList.toggle("hidden"));
document.getElementById("btn-tour-minimize").addEventListener("click", () => setTourMinimized(true));
document.getElementById("btn-mini-expand").addEventListener("click", () => {
  closeInspector();
  setActiveNavTab("tour");
  setTourMinimized(false);
});
document.getElementById("btn-mini-stop").addEventListener("click", () => stopTour(false));
document.getElementById("btn-tour-stop").addEventListener("click", () => stopTour(true));

// === TOP NAV TABS ===
function setActiveNavTab(viewName) {
  document.querySelectorAll(".rpg-tab").forEach((t) => {
    t.classList.toggle("active", t.getAttribute("data-view") === viewName);
  });
}

document.getElementById("tab-map").addEventListener("click", () => {
  atmospherePanel.classList.add("hidden");
  chronicleModal.classList.add("hidden");
  modalOuter.classList.add("hidden");
  setActiveNavTab("map");
});

document.getElementById("btn-start-tour").addEventListener("click", startTour);

document.getElementById("btn-open-chronicle").addEventListener("click", () => {
  atmospherePanel.classList.add("hidden");
  setActiveNavTab("chronicle");
  renderChronicleDirectory();
  chronicleModal.classList.remove("hidden");
});

document.getElementById("btn-close-chronicle").addEventListener("click", () => {
  chronicleModal.classList.add("hidden");
  setActiveNavTab(tourActive ? "tour" : "map");
});

document.getElementById("btn-open-atmosphere").addEventListener("click", () => {
  const opening = atmospherePanel.classList.contains("hidden");
  atmospherePanel.classList.toggle("hidden", !opening);
  setActiveNavTab(opening ? "atmosphere" : (tourActive ? "tour" : "map"));
});

document.getElementById("btn-quick-sun").addEventListener("click", () => {
  atmospherePanel.classList.toggle("hidden");
});

document.getElementById("btn-close-atmosphere").addEventListener("click", () => {
  atmospherePanel.classList.add("hidden");
  setActiveNavTab(tourActive ? "tour" : "map");
});

// === BORDERLESS FILTER EYE TOGGLES ===
document.querySelectorAll(".filter-row[data-layer]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.getAttribute("data-layer");
    layers[key] = !layers[key];
    btn.classList.toggle("active", layers[key]);
    syncLayerVisibility();
  });
});

document.getElementById("btn-toggle-filter").addEventListener("click", () => {
  floatingFilter.classList.add("collapsed");
  btnShowFilter.classList.remove("hidden");
});

btnShowFilter.addEventListener("click", () => {
  floatingFilter.classList.remove("collapsed");
  btnShowFilter.classList.add("hidden");
});

// Popover checkboxes
document.querySelectorAll("#panel-atmosphere input[data-layer]").forEach((cb) => {
  cb.addEventListener("change", () => {
    const key = cb.getAttribute("data-layer");
    if (key === "semanticLod") semanticLodEnabled = cb.checked;
    else layers[key] = cb.checked;
    syncLayerVisibility();
  });
});

// === 3D RAYCASTING & EDIT MODE ===
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

function raycastTerrain(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(terrainMesh, false);
  return hits.length > 0 ? worldXZToMap(hits[0].point.x, hits[0].point.z) : null;
}

renderer.domElement.addEventListener("pointermove", (e) => {
  const pt = raycastTerrain(e.clientX, e.clientY);
  if (pt) hudCoords.textContent = `${pt.x} E · ${pt.y} S`;
});
renderer.domElement.addEventListener("pointerdown", (e) => { downPos = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener("pointerup", async (e) => {
  if (e.button !== 0 || Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5) return;
  if (relocatingPinId) {
    const pt = raycastTerrain(e.clientX, e.clientY);
    if (pt) {
      const loc = data.locations.find((l) => l.id === relocatingPinId);
      if (loc) {
        loc.x = pt.x; loc.y = pt.y;
        const editorName = getSavedEditorName() || "Kartografer";
        const res = await saveLocationToCloud(loc, editorName);
        rebuildCitiesOnly();
        showToast(res.ok
          ? `Posisi "${loc.name}" dipindahkan & tersimpan ke Cloud (${pt.x}, ${pt.y})`
          : `Posisi "${loc.name}" dipindahkan ke (${pt.x}, ${pt.y})`);
        relocatingPinId = null;
        setEditMode(false);
        selectLocation(loc.id, false);
      }
    }
    return;
  }
  if (editMode) {
    const pt = raycastTerrain(e.clientX, e.clientY);
    if (pt) openEditModal(null, pt);
  }
});

// === EDIT ROYAL SCROLL MODAL + CUSTOM IMAGE UPLOADER + REVISION HISTORY ===
const modalEdit = document.getElementById("modal-edit");
const formEdit = document.getElementById("form-edit-location");
const btnDeletePin = document.getElementById("btn-delete-pin");
const btnSaveEdit = document.getElementById("btn-save-edit");
const editImageUrl = document.getElementById("edit-image-url");
const editImgPreview = document.getElementById("edit-img-preview");
const editImageFile = document.getElementById("edit-image-file");
const modalHistory = document.getElementById("modal-history");
const historyListEl = document.getElementById("history-list");

function setEditMode(enabled, customBanner = null) {
  editMode = enabled;
  if (!enabled) relocatingPinId = null;
  btnEditMode.classList.toggle("active-mode", enabled);
  viewport.classList.toggle("edit-active", enabled);
  editBanner.classList.toggle("hidden", !enabled);
  editBannerText.innerHTML = customBanner || "<strong>Mode Kartografer:</strong> Klik permukaan peta 3D untuk menanam penanda baru.";
}

function rebuildCitiesOnly() {
  if (citySys) { scene.remove(citySys.group); citySys = null; }
  citySys = create3DCities(data.locations, mapToWorldXZ, getTerrainY, getSeaY);
  citySys.updateHeights();
  citySys.group.visible = layers.cities3d;
  scene.add(citySys.group);
}

function updateEditImgPreview(url) {
  editImgPreview.src = url || "assets/cities/arch-medieval-valley.jpg";
}

editImageUrl.addEventListener("input", () => updateEditImgPreview(editImageUrl.value.trim()));

async function compressImageFileToDataUrl(file, maxW = 960, quality = 0.80) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca berkas gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak didukung."));
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#e4d0aa";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let dataUrl = canvas.toDataURL("image/jpeg", quality);
        if (dataUrl.length > 340_000) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.65);
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

editImageFile.addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    showToast("Mengompresi gambar untuk penyimpanan Cloud…");
    const dataUrl = await compressImageFileToDataUrl(f);
    editImageUrl.value = dataUrl;
    updateEditImgPreview(dataUrl);
    showToast(`Ilustrasi "${f.name}" siap disimpan ke Cloud!`);
  } catch (err) {
    showToast(err.message || "Gagal memproses gambar.");
  } finally {
    e.target.value = "";
  }
});

document.getElementById("btn-reset-art").addEventListener("click", () => {
  const id = document.getElementById("edit-id").value;
  const def = window.VESPERA_DEFAULT_DATA.locations.find((d) => d.id === id);
  const url = def?.image || "assets/cities/arch-medieval-valley.jpg";
  editImageUrl.value = url;
  updateEditImgPreview(url);
});

function openEditModal(loc = null, newCoords = null) {
  const isNew = !loc;
  document.getElementById("modal-edit-title").textContent = isNew ? "Tambah Gulungan Lokasi Baru" : `Sunting Gulungan — ${loc.name}`;
  document.getElementById("edit-id").value = isNew ? "" : loc.id;
  document.getElementById("edit-editor-name").value = getSavedEditorName();
  document.getElementById("edit-code").value = isNew ? `P${data.locations.length + 1}` : loc.code;
  document.getElementById("edit-name").value = isNew ? "" : loc.name;
  document.getElementById("edit-epithet").value = isNew ? "" : (loc.epithet || "");
  document.getElementById("edit-polity").value = isNew ? "" : loc.polity;
  document.getElementById("edit-continent").value = isNew ? "Benua Valenmar" : loc.continent;
  document.getElementById("edit-category").value = isNew ? "kingdom" : loc.category;
  document.getElementById("edit-danger").value = isNew ? "Rendah" : loc.danger;
  document.getElementById("edit-population").value = isNew ? "" : (loc.population || "");
  document.getElementById("edit-climate").value = isNew ? "" : (loc.climate || "");
  document.getElementById("edit-economy").value = isNew ? "" : (loc.economy || "");
  document.getElementById("edit-tech").value = isNew ? 2 : (loc.techLevel ?? 2);
  document.getElementById("edit-x").value = isNew ? newCoords.x : loc.x;
  document.getElementById("edit-y").value = isNew ? newCoords.y : loc.y;
  const imgUrl = isNew ? "assets/cities/arch-medieval-valley.jpg" : (loc.image || getDefaultImageForLocation(loc));
  editImageUrl.value = imgUrl;
  updateEditImgPreview(imgUrl);
  document.getElementById("edit-summary").value = isNew ? "" : loc.summary;
  document.getElementById("edit-lore").value = isNew ? "" : loc.lore;
  document.getElementById("edit-artifacts").value = isNew ? "" : (loc.artifacts || []).join("\n");
  document.getElementById("edit-highlights").value = isNew ? "" : (loc.highlights || []).join("\n");
  document.getElementById("edit-sublist-title").value = isNew ? "" : (loc.sublistTitle || "");
  document.getElementById("edit-sublist").value = isNew ? "" : (loc.sublist || []).join("\n");
  btnDeletePin.classList.toggle("hidden", isNew);
  btnSaveEdit.textContent = CLOUD_API ? "Simpan ke Cloud" : "Simpan Lokal";
  btnSaveEdit.disabled = false;
  modalEdit.classList.remove("hidden");
}

function closeEditModal() { modalEdit.classList.add("hidden"); }

formEdit.addEventListener("submit", async (e) => {
  e.preventDefault();
  const editorName = document.getElementById("edit-editor-name").value.trim() || "Kartografer";
  saveEditorName(editorName);

  const existingId = document.getElementById("edit-id").value;
  const code = document.getElementById("edit-code").value.trim().toUpperCase();
  const existingLoc = existingId ? data.locations.find((l) => l.id === existingId) : null;

  const updated = {
    id: existingId || `${code}_${Date.now().toString(36)}`,
    code,
    name: document.getElementById("edit-name").value.trim(),
    mapLabel: existingLoc?.mapLabel,
    epithet: document.getElementById("edit-epithet").value.trim(),
    polity: document.getElementById("edit-polity").value.trim(),
    continent: document.getElementById("edit-continent").value.trim(),
    category: document.getElementById("edit-category").value,
    danger: document.getElementById("edit-danger").value,
    population: document.getElementById("edit-population").value.trim(),
    climate: document.getElementById("edit-climate").value.trim(),
    economy: document.getElementById("edit-economy").value.trim(),
    techLevel: Math.max(0, Math.min(5, Number(document.getElementById("edit-tech").value) || 0)),
    x: Math.max(0, Math.min(MAP_W, Number(document.getElementById("edit-x").value) || 0)),
    y: Math.max(0, Math.min(MAP_H, Number(document.getElementById("edit-y").value) || 0)),
    image: editImageUrl.value.trim() || getDefaultImageForLocation({ id: existingId, category: document.getElementById("edit-category").value }),
    summary: document.getElementById("edit-summary").value.trim(),
    lore: document.getElementById("edit-lore").value.trim(),
    artifacts: document.getElementById("edit-artifacts").value.split("\n").map((s) => s.trim()).filter(Boolean),
    highlights: document.getElementById("edit-highlights").value.split("\n").map((s) => s.trim()).filter(Boolean),
    sublistTitle: document.getElementById("edit-sublist-title").value.trim(),
    sublist: document.getElementById("edit-sublist").value.split("\n").map((s) => s.trim()).filter(Boolean),
    labelAbove: existingLoc?.labelAbove
  };

  if (existingId) {
    const idx = data.locations.findIndex((l) => l.id === existingId);
    if (idx !== -1) data.locations[idx] = updated;
  } else {
    data.locations.push(updated);
  }

  btnSaveEdit.disabled = true;
  btnSaveEdit.textContent = "Menyimpan…";

  const cloudRes = await saveLocationToCloud(updated, editorName);
  rebuildCitiesOnly();
  renderChronicleDirectory();
  closeEditModal();
  selectLocation(updated.id, false);

  if (cloudRes.ok) {
    showToast(`Gulungan "${updated.name}" tersimpan ke Cloud oleh ${editorName}!`);
  } else if (cloudRes.localOnly) {
    showToast(`Gulungan "${updated.name}" disimpan secara lokal.`);
  } else {
    showToast(`Disimpan lokal (Cloud gagal: ${cloudRes.error || "offline"}).`);
  }
});

btnDeletePin.addEventListener("click", async () => {
  const id = document.getElementById("edit-id").value;
  if (!id || !confirm("Hapus lokasi ini dari peta? (Salinan cadangan tetap aman di Riwayat Cloud)")) return;
  const editorName = document.getElementById("edit-editor-name").value.trim() || getSavedEditorName() || "Kartografer";
  saveEditorName(editorName);
  data.locations = data.locations.filter((l) => l.id !== id);
  const cloudRes = await deleteLocationInCloud(id, editorName);
  rebuildCitiesOnly();
  renderChronicleDirectory();
  closeEditModal();
  closeInspector();
  showToast(cloudRes.ok ? "Lokasi dihapus & disinkronkan ke Cloud." : "Penanda dihapus secara lokal.");
});

async function openRevisionHistory(locId, locName) {
  document.getElementById("modal-history-title").textContent = `Riwayat Revisi — ${locName}`;
  historyListEl.innerHTML = `<div style="padding:18px;text-align:center;color:var(--muted);">Memuat riwayat dari Database Cloud…</div>`;
  modalHistory.classList.remove("hidden");

  if (!CLOUD_API) {
    historyListEl.innerHTML = `<div style="padding:18px;text-align:center;color:var(--muted);">Database Cloud belum aktif.</div>`;
    return;
  }

  try {
    const res = await fetch(`${CLOUD_API}/api/history/${encodeURIComponent(locId)}`, { cache: "no-store" });
    const out = await res.json();
    const list = out.history || [];
    if (!list.length) {
      historyListEl.innerHTML = `<div style="padding:18px;text-align:center;color:var(--muted);font-style:italic;">Belum ada riwayat suntingan Cloud untuk wilayah ini — masih menggunakan arsip kanon asli.</div>`;
      return;
    }
    historyListEl.innerHTML = list.map((rev, i) => `
      <div class="history-row">
        <div>
          <strong>${escapeHtml(rev.editorName)} · <em>${escapeHtml(rev.action === "create" ? "Dibuat" : rev.action === "delete" ? "Dihapus" : "Disunting")}</em></strong>
          <small>${escapeHtml(formatIndoDate(rev.createdAt))} — ${escapeHtml((rev.snapshot?.summary || "").slice(0, 72))}…</small>
        </div>
        ${rev.snapshot ? `<button class="rpg-btn" data-restore-idx="${i}">Pulihkan</button>` : ""}
      </div>
    `).join("");

    historyListEl.querySelectorAll("[data-restore-idx]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const rev = list[Number(btn.getAttribute("data-restore-idx"))];
        if (!rev?.snapshot) return;
        const editorName = getSavedEditorName() || "Kartografer";
        const restored = mergeDefaultsIntoLocation(rev.snapshot);
        const idx = data.locations.findIndex((l) => l.id === restored.id);
        if (idx !== -1) data.locations[idx] = restored;
        else data.locations.push(restored);
        const saveRes = await saveLocationToCloud(restored, `${editorName} (Pulihkan)`);
        rebuildCitiesOnly();
        renderChronicleDirectory();
        modalHistory.classList.add("hidden");
        selectLocation(restored.id, false);
        showToast(saveRes.ok ? `Versi oleh ${rev.editorName} berhasil dipulihkan ke Cloud!` : "Versi dipulihkan secara lokal.");
      });
    });
  } catch (err) {
    historyListEl.innerHTML = `<div style="padding:18px;text-align:center;color:#eb938a;">Gagal memuat riwayat: ${escapeHtml(err.message)}</div>`;
  }
}

document.getElementById("btn-close-history").addEventListener("click", () => modalHistory.classList.add("hidden"));

// === OUTER EXPANSE MODAL ===
const modalOuter = document.getElementById("modal-outer");
const outerNotesEl = document.getElementById("outer-world-notes");
const outerSaveStatus = document.getElementById("outer-save-status");
function openOuterModal() {
  atmospherePanel.classList.add("hidden");
  outerNotesEl.value = localStorage.getItem(OUTER_NOTES_KEY) || "";
  outerSaveStatus.textContent = CLOUD_API ? "Siap disinkronkan ke Database Cloud" : "";
  setActiveNavTab("outer");
  modalOuter.classList.remove("hidden");
}
outerNotesEl.addEventListener("input", () => {
  localStorage.setItem(OUTER_NOTES_KEY, outerNotesEl.value);
  outerSaveStatus.textContent = "Tersimpan lokal — klik Simpan ke Cloud agar teman melihatnya";
});
document.getElementById("btn-save-outer-cloud").addEventListener("click", async () => {
  const editorName = getSavedEditorName() || prompt("Masukkan nama kamu untuk stempel catatan:") || "Kartografer";
  saveEditorName(editorName);
  outerSaveStatus.textContent = "Menyimpan ke Cloud…";
  const res = await saveOuterNotesToCloud(outerNotesEl.value, editorName);
  outerSaveStatus.textContent = res.ok
    ? `Tersimpan di Cloud oleh ${editorName}`
    : "Tersimpan secara lokal (Cloud tidak terjangkau)";
  if (res.ok) showToast("Catatan Benua Luar tersimpan ke Cloud!");
});

// === ASSET INITIALIZATION ===
const texLoader = new THREE.TextureLoader();
function extractHeightPixelsFromImage(img) {
  const c = document.createElement("canvas");
  c.width = Math.min(1024, img.width); c.height = Math.min(768, img.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0, c.width, c.height);
  heightW = c.width; heightH = c.height;
  heightPixels = ctx.getImageData(0, 0, c.width, c.height).data;
}

function loadTextureAsync(url, isSRGB = false) {
  return new Promise((resolve, reject) => {
    texLoader.load(url, (tex) => {
      if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      resolve(tex);
    }, undefined, reject);
  });
}

async function initAssets() {
  try {
    const bust = "?v=4";
    const [diffuseTex, heightTex, normalTex, oceanTex, forestPts] = await Promise.all([
      loadTextureAsync(`assets/base-map-4k-clean.jpg${bust}`, true),
      loadTextureAsync(`assets/heightmap.png${bust}`, false),
      loadTextureAsync(`assets/normalmap.png${bust}`, false),
      loadTextureAsync(`assets/oceanmask.png${bust}`, false),
      fetch(`assets/forest-points.json${bust}`).then((r) => (r.ok ? r.json() : [])).catch(() => [])
    ]);

    extractHeightPixelsFromImage(heightTex.image);
    terrainMat.map = diffuseTex;
    terrainMat.displacementMap = heightTex;
    terrainMat.normalMap = normalTex;
    terrainMat.needsUpdate = true;
    waterUniforms.uOceanMask.value = oceanTex;

    mountainSys = createSharpMountainRanges(mapToWorldXZ, getTerrainY, getSeaY);
    forestSys = create3DForests(forestPts, mapToWorldXZ, getTerrainY, getSeaY);
    citySys = create3DCities(data.locations, mapToWorldXZ, getTerrainY, getSeaY);
    creatureSys = create3DCreatures(mapToWorldXZ, getTerrainY, getSeaY);
    scene.add(mountainSys.group, forestSys.group, citySys.group, creatureSys.group);

    rebuildAll3DOverlays();
    buildCss2dLabels();
    renderChronicleDirectory();
    updateSunLighting(sunHour);
    resizeView();
    resetWorldView(42, false);

    // Fetch live collaborative edits from Cloudflare D1 in background!
    syncFromCloud(true);
    setInterval(() => { if (!document.hidden && modalEdit.classList.contains("hidden")) syncFromCloud(true); }, 45000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && modalEdit.classList.contains("hidden")) syncFromCloud(true);
    });
  } catch (err) {
    console.error("Failed to load assets:", err);
    showToast("Gagal memuat sebagian aset 3D.");
  } finally {
    loadingOverlay.classList.add("fade-out");
    setTimeout(() => loadingOverlay.classList.add("hidden"), 450);
  }
}

// === BUTTON BINDINGS ===
btnSyncCloud.addEventListener("click", () => syncFromCloud(false));
btnExpandScroll.addEventListener("click", () => setScrollExpanded(!inspector.classList.contains("expanded")));
document.getElementById("btn-close-inspector").addEventListener("click", closeInspector);
document.getElementById("btn-focus-pin").addEventListener("click", () => {
  const loc = data.locations.find((l) => l.id === selectedId);
  if (loc) flyCameraTo(loc.x + 25, loc.y, 48, 58, -16, true);
});
document.getElementById("btn-edit-pin").addEventListener("click", () => {
  const loc = data.locations.find((l) => l.id === selectedId);
  if (loc) openEditModal(loc);
});
document.getElementById("btn-relocate-pin").addEventListener("click", () => {
  const loc = data.locations.find((l) => l.id === selectedId);
  if (!loc) return;
  relocatingPinId = loc.id;
  setEditMode(true, `<strong>Pindahkan "${escapeHtml(loc.name)}":</strong> Klik titik baru di permukaan peta 3D.`);
});

document.getElementById("btn-close-edit-modal").addEventListener("click", closeEditModal);
document.getElementById("btn-cancel-edit").addEventListener("click", closeEditModal);
document.getElementById("btn-outer-world").addEventListener("click", openOuterModal);
document.getElementById("btn-close-outer-modal").addEventListener("click", () => { modalOuter.classList.add("hidden"); setActiveNavTab(tourActive ? "tour" : "map"); });
document.getElementById("btn-ok-outer").addEventListener("click", () => { modalOuter.classList.add("hidden"); setActiveNavTab(tourActive ? "tour" : "map"); });

btnEditMode.addEventListener("click", () => setEditMode(!editMode));
document.getElementById("btn-exit-edit").addEventListener("click", () => setEditMode(false));
document.getElementById("btn-reset-data").addEventListener("click", () => {
  if (!confirm("Kembalikan seluruh catatan lokasi ke bawaan awal?")) return;
  localStorage.removeItem(STORAGE_KEY);
  data = JSON.parse(JSON.stringify(window.VESPERA_DEFAULT_DATA));
  closeInspector();
  rebuildCitiesOnly();
  rebuildAll3DOverlays();
  buildCss2dLabels();
  renderChronicleDirectory();
  showToast("Atlas dikembalikan ke bawaan awal.");
});

document.getElementById("slider-sun").addEventListener("input", (e) => updateSunLighting(parseFloat(e.target.value)));
document.getElementById("slider-relief").addEventListener("input", (e) => {
  reliefMultiplier = parseFloat(e.target.value);
  document.getElementById("label-relief").textContent = `${reliefMultiplier.toFixed(1)}×`;
  if (mountainSys) mountainSys.updateHeights(reliefMultiplier);
});

document.getElementById("search-input").addEventListener("input", (e) => { searchQuery = e.target.value; renderChronicleDirectory(); });
document.querySelectorAll("#category-filters .cat-link").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll("#category-filters .cat-link").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    activeCategory = pill.getAttribute("data-cat");
    renderChronicleDirectory();
  });
});

document.getElementById("btn-zoom-in").addEventListener("click", () => controls.dolly(42, true));
document.getElementById("btn-zoom-out").addEventListener("click", () => controls.dolly(-42, true));
document.getElementById("btn-tilt-2d").addEventListener("click", () => controls.rotatePolarTo(0.03, true));
document.getElementById("btn-tilt-45").addEventListener("click", () => controls.rotatePolarTo(THREE.MathUtils.degToRad(42), true));
document.getElementById("btn-tilt-62").addEventListener("click", () => controls.rotatePolarTo(THREE.MathUtils.degToRad(62), true));
document.getElementById("btn-reset-north").addEventListener("click", () => resetWorldView(42, true));

document.getElementById("input-swap-texture").addEventListener("change", async (e) => {
  const f = e.target.files?.[0]; if (!f) return;
  const tex = await loadTextureAsync(URL.createObjectURL(f), true);
  if (terrainMat.map) terrainMat.map.dispose();
  terrainMat.map = tex; terrainMat.needsUpdate = true;
  showToast(`Tekstur diganti ke "${f.name}"`);
  e.target.value = "";
});

document.getElementById("input-swap-height").addEventListener("change", async (e) => {
  const f = e.target.files?.[0]; if (!f) return;
  const tex = await loadTextureAsync(URL.createObjectURL(f), false);
  extractHeightPixelsFromImage(tex.image);
  if (terrainMat.displacementMap) terrainMat.displacementMap.dispose();
  terrainMat.displacementMap = tex; terrainMat.needsUpdate = true;
  rebuildAll3DOverlays();
  showToast(`Heightmap diperbarui dari "${f.name}"`);
  e.target.value = "";
});

document.getElementById("btn-snapshot").addEventListener("click", () => {
  renderer.render(scene, camera);
  const a = document.createElement("a");
  a.download = "cincin-vespera-3d.png";
  a.href = renderer.domElement.toDataURL("image/png");
  a.click();
  showToast("Foto 3D berhasil diunduh.");
});

document.getElementById("btn-export-json").addEventListener("click", () => {
  const payload = { ...data, outerWorldUserNotes: localStorage.getItem(OUTER_NOTES_KEY) || "" };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
  a.download = "cincin-vespera-lore.json";
  a.click();
  showToast("Arsip lore JSON diunduh.");
});

document.getElementById("input-import-json").addEventListener("change", (e) => {
  const f = e.target.files?.[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const parsed = JSON.parse(r.result);
      if (!Array.isArray(parsed.locations)) throw new Error("Invalid");
      data = parsed;
      saveState(); closeInspector(); rebuildCitiesOnly(); rebuildAll3DOverlays(); buildCss2dLabels(); renderChronicleDirectory();
      showToast(`Lore dimuat dari "${f.name}"`);
    } catch { showToast("Format JSON tidak sesuai."); }
  };
  r.readAsText(f);
  e.target.value = "";
});

const btnTheme = document.getElementById("btn-theme");
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  btnTheme.textContent = theme === "espresso" ? "Tema: Espresso Gelap" : "Tema: Perkamen Terang";
}
applyTheme(localStorage.getItem(THEME_KEY) || "espresso");
btnTheme.addEventListener("click", () => {
  applyTheme(document.documentElement.getAttribute("data-theme") === "espresso" ? "parchment" : "espresso");
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!modalHistory.classList.contains("hidden")) modalHistory.classList.add("hidden");
    else if (!modalEdit.classList.contains("hidden")) closeEditModal();
    else if (!chronicleModal.classList.contains("hidden")) { chronicleModal.classList.add("hidden"); setActiveNavTab(tourActive ? "tour" : "map"); }
    else if (!atmospherePanel.classList.contains("hidden")) { atmospherePanel.classList.add("hidden"); setActiveNavTab(tourActive ? "tour" : "map"); }
    else if (!modalOuter.classList.contains("hidden")) { modalOuter.classList.add("hidden"); setActiveNavTab(tourActive ? "tour" : "map"); }
    else if (inspector.classList.contains("expanded")) setScrollExpanded(false);
    else if (!inspector.classList.contains("closed")) closeInspector();
    else if (tourActive && !tourMinimized) setTourMinimized(true);
  }
});

// === RESIZE & RENDER LOOP ===
function resizeView() {
  const w = Math.max(1, viewport.clientWidth);
  const h = Math.max(1, viewport.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
}
window.addEventListener("resize", resizeView);

const LOD_INFO = {
  1: { name: "Skala Dunia", roman: "I / IV", pct: "25%" },
  2: { name: "Skala Regional", roman: "II / IV", pct: "50%" },
  3: { name: "Skala Lokal", roman: "III / IV", pct: "75%" },
  4: { name: "Detail Wilayah", roman: "IV / IV", pct: "100%" }
};

function updatePerLabelCulling(camDist, polarRad) {
  if (!semanticLodEnabled) {
    subLabelObjects.forEach((o) => o.element.classList.remove("distance-culled"));
    pinObjects.forEach((o) => o.element.classList.remove("distance-culled"));
    regionObjects.forEach((o) => o.element.classList.remove("distance-culled"));
    return;
  }
  subLabelObjects.forEach((obj) => obj.element.classList.toggle("distance-culled", camera.position.distanceTo(obj.position) > 128));
  const isTiltedClose = polarRad > 0.72 && camDist < 185;
  const horizonCutoff = Math.max(155, camDist * 2.1);
  pinObjects.forEach((obj) => {
    if (obj.userData.id === selectedId) { obj.element.classList.remove("distance-culled"); return; }
    obj.element.classList.toggle("distance-culled", isTiltedClose && camera.position.distanceTo(obj.position) > horizonCutoff);
  });
  regionObjects.forEach((obj) => {
    obj.element.classList.toggle("distance-culled", isTiltedClose && camera.position.distanceTo(obj.position) > horizonCutoff * 1.1);
  });
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const elapsed = clock.getElapsedTime();
  controls.update(delta);
  waterUniforms.uTime.value = elapsed;
  cloudUniforms.uTime.value = elapsed;
  if (creatureSys && layers.creatures3d) creatureSys.animate(elapsed);
  if (citySys && layers.cities3d) citySys.animateBeacons(elapsed);

  const dist = controls.distance;
  const newLod = dist >= 255 ? 1 : dist >= 165 ? 2 : dist >= 105 ? 3 : 4;
  if (newLod !== currentLod) {
    currentLod = newLod;
    css2dMount.setAttribute("data-lod", String(currentLod));
    const info = LOD_INFO[currentLod];
    hudLod.textContent = info.name;
    hudLodNum.textContent = info.roman;
    lodBarFill.style.width = info.pct;
  }

  cloudUniforms.uCloudFade.value = THREE.MathUtils.clamp((dist - 95) / 145, 0.0, 1.0);
  updatePerLabelCulling(dist, controls.polarAngle);
  hudTilt.textContent = `${Math.round(THREE.MathUtils.radToDeg(controls.polarAngle))}°`;

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

initAssets();
animate();
