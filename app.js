/* === CINCIN VESPERA 3D v2 — 2x SPACIOUS LIVING RELIEF WORLD ATLAS === */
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

const STORAGE_KEY = "vespera_atlas_state_v3";
const OUTER_NOTES_KEY = "vespera_outer_notes_v1";
const THEME_KEY = "vespera_atlas_theme_v1";

const MAP_W = 2000;
const MAP_H = 1500;
// 2x Expanded World Scale (400 x 300) for spacious, breathable cartography!
const WORLD_W = 400;
const WORLD_H = 300;
const SEA_LEVEL_NORM = 0.15;
// Realistic coastal elevation scaling (~20m-250m gentle coasts, sharp 3D mountain meshes provide alpine peaks!)
const BASE_TERRAIN_DISP = 11.0;

// === STATE ===
function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.locations)) {
        parsed.subLabels = parsed.subLabels || window.VESPERA_DEFAULT_DATA.subLabels;
        parsed.tourStops = parsed.tourStops || window.VESPERA_DEFAULT_DATA.tourStops;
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
  rivers: true, // User approved permanent natural rivers!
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

// CPU Heightmap sampling buffer
let heightPixels = null;
let heightW = 0;
let heightH = 0;

// DOM refs
const viewport = document.getElementById("map-viewport");
const webglMount = document.getElementById("webgl-mount");
const css2dMount = document.getElementById("css2d-mount");
const loadingOverlay = document.getElementById("loading-overlay");
const leftSidebar = document.getElementById("left-sidebar");
const inspector = document.getElementById("inspector-panel");
const inspectorBody = document.getElementById("inspector-body");
const locationList = document.getElementById("location-list");
const locationCount = document.getElementById("location-count");
const hudLod = document.getElementById("hud-lod");
const hudTilt = document.getElementById("hud-tilt");
const hudCoords = document.getElementById("hud-coords");
const editBanner = document.getElementById("edit-banner");
const editBannerText = document.getElementById("edit-banner-text");
const btnEditMode = document.getElementById("btn-edit-mode");
const controlHints = document.getElementById("control-hints");
const toastEl = document.getElementById("toast");

// === HELPERS ===
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn("Save failed:", e);
  }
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
  return {
    x: (mx / MAP_W - 0.5) * WORLD_W,
    z: (my / MAP_H - 0.5) * WORLD_H
  };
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
  const px = u * (heightW - 1);
  const py = v * (heightH - 1);
  const x0 = Math.floor(px);
  const y0 = Math.floor(py);
  const x1 = Math.min(heightW - 1, x0 + 1);
  const y1 = Math.min(heightH - 1, y0 + 1);
  const fx = px - x0;
  const fy = py - y0;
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
      for (let s = 1; s <= 12; s++) {
        const t = s / 12;
        pts.push({ x: cx + (nx - cx) * t, y: cy + (ny - cy) * t });
      }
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

// === THREE.JS SCENE SETUP (2x WORLD SCALE) ===
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b151c);
scene.fog = new THREE.FogExp2(0x0e1d26, 0.00105);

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

// Google Earth-style CameraControls scaled cleanly for 400 x 300 world!
const controls = new CameraControls(camera, renderer.domElement);
controls.minDistance = 26;
controls.maxDistance = 490;
controls.minPolarAngle = 0.02;
controls.maxPolarAngle = Math.PI * 0.375; // ~67.5 deg low diorama angle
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

const worldBox = new THREE.Box3(
  new THREE.Vector3(-WORLD_W * 0.54, -4, -WORLD_H * 0.54),
  new THREE.Vector3(WORLD_W * 0.54, 30, WORLD_H * 0.54)
);
controls.setBoundary(worldBox);
controls.boundaryFriction = 0.25;

window.addEventListener("keydown", (e) => {
  if (e.key === "Shift") controls.mouseButtons.left = CameraControls.ACTION.ROTATE;
});
window.addEventListener("keyup", (e) => {
  if (e.key === "Shift") controls.mouseButtons.left = CameraControls.ACTION.TRUCK;
});

// === LIGHTING ===
const hemiLight = new THREE.HemisphereLight(0xcfe4f5, 0x2a2319, 0.88);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
sunLight.position.set(170, 210, 110);
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x6fa8c7, 0.38);
rimLight.position.set(-180, 80, -140);
scene.add(rimLight);

// === HIGH-RES 512x384 TERRAIN MESH + ANTIQUE BRASS PLINTH ===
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

// Tabletop Plinth
const plinthGroup = new THREE.Group();
const plinthMat = new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.72, metalness: 0.35 });
const brassTrimMat = new THREE.MeshStandardMaterial({ color: 0xc29238, roughness: 0.4, metalness: 0.75 });
const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(WORLD_W + 8, 5.2, WORLD_H + 8), plinthMat);
plinthBase.position.y = -2.7;
plinthGroup.add(plinthBase);

const trimBars = [
  [WORLD_W + 9, 0.9, 1.4, 0, 0.2, -WORLD_H / 2 - 4.0],
  [WORLD_W + 9, 0.9, 1.4, 0, 0.2, WORLD_H / 2 + 4.0],
  [1.4, 0.9, WORLD_H + 9, -WORLD_W / 2 - 4.0, 0.2, 0],
  [1.4, 0.9, WORLD_H + 9, WORLD_W / 2 + 4.0, 0.2, 0]
];
trimBars.forEach(([w, h, d, x, y, z]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brassTrimMat);
  m.position.set(x, y, z);
  plinthGroup.add(m);
});
scene.add(plinthGroup);

// === CUSTOM GLSL WATER & SHORELINE FOAM SHADER ===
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

      vec3 shallowTint = vec3(0.30, 0.72, 0.78);
      vec3 deepSheen = vec3(0.16, 0.34, 0.44);
      vec3 col = mix(deepSheen, shallowTint, shallow * 0.8);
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

// === ATMOSPHERIC CLOUDS & OUTER EXPANSE MIST SHADER ===
const cloudUniforms = {
  uTime: { value: 0 },
  uCloudFade: { value: 0.75 },
  uMistColor: { value: new THREE.Color(0x4cb8c7) }
};

const cloudMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: cloudUniforms,
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uCloudFade;
    uniform vec3 uMistColor;
    varying vec2 vUv;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, amp = 0.5;
      for (int i = 0; i < 4; i++) { v += amp * noise(p); p *= 2.04; amp *= 0.5; }
      return v;
    }

    void main() {
      vec2 drift = vec2(uTime * 0.008, uTime * 0.003);
      float n = fbm(vUv * vec2(7.5, 5.5) + drift);
      float wisps = smoothstep(0.58, 0.82, n) * 0.22 * uCloudFade;

      float edgeX = min(vUv.x, 1.0 - vUv.x);
      float edgeY = min(vUv.y, 1.0 - vUv.y);
      float edgeDist = min(edgeX * 1.33, edgeY);
      float edgeNoise = fbm(vUv * vec2(14.0, 10.0) - drift * 1.8);
      float borderMist = smoothstep(0.095, 0.0, edgeDist + (edgeNoise - 0.5) * 0.04) * 0.58;

      vec3 finalCol = mix(vec3(0.95, 0.94, 0.90), uMistColor, clamp(borderMist * 1.3, 0.0, 1.0));
      float alpha = clamp(wisps + borderMist, 0.0, 0.68);
      if (alpha < 0.005) discard;
      gl_FragColor = vec4(finalCol, alpha);
    }
  `
});

const cloudGeo = new THREE.PlaneGeometry(WORLD_W + 44, WORLD_H + 44, 1, 1);
cloudGeo.rotateX(-Math.PI / 2);
const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
cloudMesh.position.y = 26.0;
scene.add(cloudMesh);

// === 3D OVERLAY & ASSET GROUPS ===
const grpTerritories = new THREE.Group();
const grpDanger = new THREE.Group();
const grpRivers = new THREE.Group();
const grpLandRoutes = new THREE.Group();
const grpSeaRoutes = new THREE.Group();
const grpCompass = new THREE.Group();
const grpLabels = new THREE.Group();

// Dynamic 3D Asset Modules
let mountainSys = null;
let forestSys = null;
let citySys = null;
let creatureSys = null;

scene.add(grpTerritories, grpDanger, grpRivers, grpLandRoutes, grpSeaRoutes, grpCompass, grpLabels);

const routeMeshes = [];
let pinObjects = [];
let regionObjects = [];
let subLabelObjects = [];
let outerObjects = [];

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
  pinObjects = [];
  regionObjects = [];
  subLabelObjects = [];
  outerObjects = [];
}

// === 3D COMPASS ROSE ===
function buildCompass3D() {
  clearGroup(grpCompass);
  const { x: cx, z: cz } = mapToWorldXZ(104, 665);
  const y = getSeaY() + 0.35;

  const rhumbMat = new THREE.LineBasicMaterial({ color: 0xe6c373, transparent: true, opacity: 0.14 });
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const pts = [
      new THREE.Vector3(cx, y, cz),
      new THREE.Vector3(cx + Math.cos(a) * 460, y, cz + Math.sin(a) * 460)
    ];
    grpCompass.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), rhumbMat));
  }

  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.translate(256, 256);

  ctx.beginPath(); ctx.arc(0, 0, 178, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(11, 18, 24, 0.56)"; ctx.fill();
  ctx.lineWidth = 7; ctx.strokeStyle = "#deb04c"; ctx.stroke();

  ctx.beginPath(); ctx.setLineDash([12, 10]); ctx.arc(0, 0, 150, 0, Math.PI * 2);
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(247, 217, 140, 0.65)"; ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI * 2) / 20;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 116, Math.sin(a) * 116);
    ctx.lineTo(Math.cos(a) * 134, Math.sin(a) * 134);
    ctx.lineWidth = 6; ctx.strokeStyle = "#e0b354"; ctx.stroke();
  }

  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate(Math.PI / 4 + (i * Math.PI) / 2);
    ctx.beginPath(); ctx.moveTo(0, -162); ctx.lineTo(22, 0); ctx.lineTo(0, 0); ctx.closePath();
    ctx.fillStyle = "#c99636"; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -162); ctx.lineTo(-22, 0); ctx.lineTo(0, 0); ctx.closePath();
    ctx.fillStyle = "#7a5314"; ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate((i * Math.PI) / 2);
    const tip = i === 0 ? 228 : 200;
    ctx.beginPath(); ctx.moveTo(0, -tip); ctx.lineTo(30, 0); ctx.lineTo(0, 0); ctx.closePath();
    ctx.fillStyle = "#f7d982"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#2b1d07"; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -tip); ctx.lineTo(-30, 0); ctx.lineTo(0, 0); ctx.closePath();
    ctx.fillStyle = "#9c6d1e"; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fillStyle = "#f3ce72"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#2b1d07"; ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const roseGeo = new THREE.PlaneGeometry(30, 30);
  roseGeo.rotateX(-Math.PI / 2);
  const roseMesh = new THREE.Mesh(roseGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  roseMesh.position.set(cx, y + 0.08, cz);
  grpCompass.add(roseMesh);
}

// === TERRITORIES & EXTREME DANGER POLYGONS ===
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
        const t = s / 10;
        const mx = a.x + (b.x - a.x) * t;
        const my = a.y + (b.y - a.y) * t;
        const { x, z } = mapToWorldXZ(mx, my);
        const y = Math.max(getSeaY(), getTerrainY(mx, my)) + (isDanger ? 0.55 : 0.40);
        border3D.push(new THREE.Vector3(x, y, z));
      }
    }
    border3D.push(border3D[0].clone());

    const lineGeo = new THREE.BufferGeometry().setFromPoints(border3D);
    const strokeCol = isDanger ? 0xff4c4c : new THREE.Color(item.stroke || "#f0be52");
    const mat = (isDanger || item.dashed)
      ? new THREE.LineDashedMaterial({ color: strokeCol, dashSize: isDanger ? 3.2 : 2.6, gapSize: 2.0, transparent: true, opacity: isDanger ? 0.9 : 0.72 })
      : new THREE.LineBasicMaterial({ color: strokeCol, transparent: true, opacity: 0.88 });
    const line = new THREE.Line(lineGeo, mat);
    if (line.computeLineDistances) line.computeLineDistances();
    group.add(line);

    const shape = new THREE.Shape(rawPts.map((p) => new THREE.Vector2(p.x, p.y)));
    const shapeGeo = new THREE.ShapeGeometry(shape, 4);
    const pos = shapeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const mx = pos.getX(i), my = pos.getY(i);
      const { x, z } = mapToWorldXZ(mx, my);
      const y = Math.max(getSeaY(), getTerrainY(mx, my)) + (isDanger ? 0.30 : 0.18);
      pos.setXYZ(i, x, y, z);
    }
    shapeGeo.computeVertexNormals();
    const fillMat = new THREE.MeshBasicMaterial({
      color: isDanger ? 0xd93030 : strokeCol,
      transparent: true,
      opacity: isDanger ? 0.16 : 0.10,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    group.add(new THREE.Mesh(shapeGeo, fillMat));
  });
}

// === NATURAL TAPERED DOWNHILL RIVERS (Permanent & Terrain-Conforming!) ===
function buildNaturalRivers3D() {
  clearGroup(grpRivers);
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x3b8aa1,
    roughness: 0.25,
    metalness: 0.2,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide
  });

  (data.suggestedRivers || []).forEach((rv) => {
    const pts2d = sampleSvgPath(rv.path, 28);
    if (pts2d.length < 3) return;

    // Build tapered flat ribbon strip hugging the terrain smoothly (narrow headwater -> wider delta!)
    const positions = [];
    const indices = [];

    for (let i = 0; i < pts2d.length; i++) {
      const t = i / (pts2d.length - 1);
      const halfW = 0.28 + t * 0.68; // Widens naturally downstream!
      const curr = mapToWorldXZ(pts2d[i].x, pts2d[i].y);
      const prev = mapToWorldXZ(pts2d[Math.max(0, i - 1)].x, pts2d[Math.max(0, i - 1)].y);
      const next = mapToWorldXZ(pts2d[Math.min(pts2d.length - 1, i + 1)].x, pts2d[Math.min(pts2d.length - 1, i + 1)].y);

      const dx = next.x - prev.x;
      const dz = next.z - prev.z;
      const len = Math.hypot(dx, dz) || 1;
      const px = -dz / len;
      const pz = dx / len;

      const y = Math.max(getSeaY() + 0.08, getTerrainY(pts2d[i].x, pts2d[i].y) + 0.14);
      positions.push(curr.x + px * halfW, y, curr.z + pz * halfW);
      positions.push(curr.x - px * halfW, y, curr.z - pz * halfW);

      if (i < pts2d.length - 1) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    grpRivers.add(new THREE.Mesh(geo, riverMat));
  });
}

// === 3D ROUTES (Clean White Land / Yellow Sea + Sleek Golden Highlight) ===
function buildRoutes3D() {
  clearGroup(grpLandRoutes);
  clearGroup(grpSeaRoutes);
  routeMeshes.length = 0;

  data.routes.forEach((rt) => {
    const pts2d = sampleSvgPath(rt.path, 24);
    const pts3d = pts2d.map((p) => {
      const { x, z } = mapToWorldXZ(p.x, p.y);
      const y = rt.type === "sea"
        ? getSeaY() + 0.36
        : Math.max(getSeaY(), getTerrainY(p.x, p.y)) + 0.38;
      return new THREE.Vector3(x, y, z);
    });

    const geo = new THREE.BufferGeometry().setFromPoints(pts3d);
    const baseColor = rt.type === "land" ? 0xf7f4eb : 0xffe44d;
    const mat = new THREE.LineDashedMaterial({
      color: baseColor,
      dashSize: 2.6,
      gapSize: 2.1,
      transparent: true,
      opacity: 0.88
    });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    line.userData = { route: rt };
    (rt.type === "land" ? grpLandRoutes : grpSeaRoutes).add(line);
    routeMeshes.push(line);

    const curve = new THREE.CatmullRomCurve3(pts3d);
    const tubeGeo = new THREE.TubeGeometry(curve, Math.max(24, pts3d.length), 0.22, 6, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: rt.type === "land" ? 0xffe9a6 : 0xffdf42,
      transparent: true,
      opacity: 0.78
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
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

// === CSS2D LABELS + PER-LABEL 3D DISTANCE CULLING ===
function getFilteredLocations() {
  const q = searchQuery.trim().toLowerCase();
  return data.locations.filter((loc) => {
    if (activeCategory !== "all" && loc.category !== activeCategory) return false;
    if (!q) return true;
    const hay = [
      loc.code, loc.name, loc.polity, loc.continent, loc.summary, loc.lore,
      ...(loc.artifacts || []), ...(loc.highlights || []), ...(loc.sublist || [])
    ].join(" ").toLowerCase();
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

  // 1. Region Labels
  data.regionLabels.forEach((rl) => {
    const div = document.createElement("div");
    const tier = rl.style === "continent" ? 1 : 2;
    div.className = `region-label-3d ${rl.style} lod-tier-${tier}`;
    div.innerHTML = `<div class="r-title">${escapeHtml(rl.text)}</div>${rl.sub ? `<div class="r-sub">${escapeHtml(rl.sub)}</div>` : ""}`;
    const obj = new CSS2DObject(div);
    const { x, z } = mapToWorldXZ(rl.x, rl.y);
    obj.position.set(x, Math.max(getSeaY(), getTerrainY(rl.x, rl.y)) + 4.0, z);
    obj.userData = { mx: rl.x, my: rl.y, lift: 4.0, isContinent: rl.style === "continent" };
    grpLabels.add(obj);
    regionObjects.push(obj);
  });

  // 2. Outer Expanse Edge Callouts
  [
    { text: "▲ BENUA LUAR (THE OUTER EXPANSE • 2–3× LEBIH LUAS) ▲", mx: 1000, my: 26 },
    { text: "▼ BATAS DUNIA YANG DIKETAHUI — TERRA INCOGNITA ▼", mx: 1000, my: 1474 }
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

  // 3. Location Pins (lifted neatly above each 3D miniature city / creature!)
  const visibleLocs = getFilteredLocations();
  const isFiltering = activeCategory !== "all" || searchQuery.trim().length > 0;

  visibleLocs.forEach((loc) => {
    const cat = data.categories[loc.category] || data.categories.kingdom;
    const tier = getPinLodTier(loc);
    const isMajor = loc.category === "empire" || loc.category === "extreme";
    const div = document.createElement("div");
    div.className = `map-pin-3d lod-tier-${tier}${loc.id === selectedId ? " selected force-visible" : ""}${isFiltering ? " force-visible" : ""}`;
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
      stopTour(false);
      selectLocation(loc.id, false);
    });

    const obj = new CSS2DObject(div);
    const { x, z } = mapToWorldXZ(loc.x, loc.y);
    // Lift pin cleanly above Men-Aten's pyramid / 3D dragon orbit / Sea Serpent head!
    const lift = loc.id === "W1" ? 8.2 : loc.id === "DRG" ? 9.5 : loc.id === "SRP" ? 5.8 : isMajor ? 5.5 : 4.4;
    obj.position.set(x, Math.max(getSeaY(), getTerrainY(loc.x, loc.y)) + lift, z);
    obj.userData = { id: loc.id, mx: loc.x, my: loc.y, lift, tier };
    grpLabels.add(obj);
    pinObjects.push(obj);
  });

  // 4. LOD 4 Close-Up Sub-Labels (with Per-Label Distance Culling so horizon stays 100% clean!)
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
    const lift = 3.2;
    obj.position.set(x, Math.max(getSeaY(), getTerrainY(sl.x, sl.y)) + lift, z);
    obj.userData = { mx: sl.x, my: sl.y, lift };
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
    sunCol = new THREE.Color(0xffc99e);
    fogCol = new THREE.Color(0x16222c);
    skyCol = new THREE.Color(0xd9c7e0);
    intensity = 1.6;
    labelStr = "Fajar";
  } else if (hour < 15.2) {
    sunCol = new THREE.Color(0xfff4de);
    fogCol = new THREE.Color(0x0f1f29);
    skyCol = new THREE.Color(0xd2e8f8);
    intensity = 1.92;
    labelStr = "Siang";
  } else {
    sunCol = new THREE.Color(0xffaa5c);
    fogCol = new THREE.Color(0x1b1822);
    skyCol = new THREE.Color(0xe8b58a);
    intensity = 1.78;
    labelStr = "Senja Emas";
  }

  sunLight.color.copy(sunCol);
  sunLight.intensity = intensity;
  hemiLight.color.copy(skyCol);
  waterUniforms.uSunColor.value.copy(sunCol);
  scene.fog.color.copy(fogCol);
  scene.background.copy(fogCol);

  const hh = Math.floor(hour);
  const mm = Math.round((hour - hh) * 60);
  document.getElementById("label-sun-time").textContent = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} • ${labelStr}`;
}

// === CAMERA NAVIGATION ===
function flyCameraTo(mx, my, distance = 96, tiltDeg = 54, azimuthDeg = 0, smooth = true) {
  const { x, z } = mapToWorldXZ(mx, my);
  const y = Math.max(getSeaY(), getTerrainY(mx, my)) + 1.5;
  const polar = THREE.MathUtils.degToRad(tiltDeg);
  const azim = THREE.MathUtils.degToRad(azimuthDeg);
  const camX = x + distance * Math.sin(polar) * Math.sin(azim);
  const camY = y + distance * Math.cos(polar);
  const camZ = z + distance * Math.sin(polar) * Math.cos(azim);
  controls.setLookAt(camX, camY, camZ, x, y, z, smooth);
}

function resetWorldView(tiltDeg = 42, smooth = true) {
  flyCameraTo(1000, 745, 325, tiltDeg, 0, smooth);
}

// === DIRECTORY & INSPECTOR ===
function renderDirectory() {
  const visible = getFilteredLocations();
  locationCount.textContent = visible.length;
  locationList.innerHTML = "";

  if (visible.length === 0) {
    locationList.innerHTML = `<div style="padding:14px;color:var(--text-muted);font-size:12.5px;text-align:center;">Tidak ada lokasi yang cocok.</div>`;
    return;
  }

  visible.forEach((loc) => {
    const cat = data.categories[loc.category] || data.categories.kingdom;
    const btn = document.createElement("button");
    btn.className = `loc-item${loc.id === selectedId ? " selected" : ""}`;
    btn.innerHTML = `
      <span class="loc-code-badge" style="background:${cat.color};color:${cat.text};border:1px solid ${cat.border}">${escapeHtml(loc.code)}</span>
      <span class="loc-meta">
        <strong>${escapeHtml(loc.name)}</strong>
        <small>${escapeHtml(loc.polity)}</small>
      </span>
    `;
    btn.addEventListener("click", () => {
      stopTour(false);
      selectLocation(loc.id, true);
    });
    locationList.appendChild(btn);
  });
}

function renderInspector(loc) {
  const cat = data.categories[loc.category] || data.categories.kingdom;
  const codeEl = document.getElementById("insp-code");
  codeEl.textContent = loc.code;
  codeEl.style.background = cat.color;
  codeEl.style.color = cat.text;

  const catEl = document.getElementById("insp-category");
  catEl.textContent = cat.label;
  catEl.style.border = `1px solid ${cat.border}`;
  catEl.style.color = cat.border;

  const dangerEl = document.getElementById("insp-danger");
  dangerEl.textContent = loc.danger;
  dangerEl.className = `danger-tag danger-${loc.danger}`;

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
            <span>${escapeHtml(rt.name)}<br><small style="color:var(--ink-secondary)">→ ${escapeHtml(otherName)}</small></span>
            <span class="route-tag ${rt.type}">${rt.type === "land" ? "Darat" : "Laut"}</span>
          </button>
        `;
      }).join("")
    : `<div style="font-size:12.5px;color:var(--ink-secondary);">Terisolasi — tidak terhubung rute resmi.</div>`;

  const artifactsHtml = (loc.artifacts && loc.artifacts.length)
    ? `<div class="insp-block">
        <h3>Artefak &amp; Peninggalan</h3>
        ${loc.artifacts.map((a) => `<div class="artifact-card">${escapeHtml(a)}</div>`).join("")}
      </div>`
    : "";

  const sublistHtml = (loc.sublist && loc.sublist.length)
    ? `<div class="insp-block">
        <h3>${escapeHtml(loc.sublistTitle || "Daftar Khusus")}</h3>
        <ul class="sublist">${loc.sublist.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
      </div>`
    : "";

  const highlightsHtml = (loc.highlights && loc.highlights.length)
    ? `<div class="insp-block">
        <h3>Poin Kunci Wilayah</h3>
        <ul class="highlight-list">${loc.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
      </div>`
    : "";

  inspectorBody.innerHTML = `
    <h2 class="insp-title">${escapeHtml(loc.name)}</h2>
    <div class="insp-polity">${escapeHtml(loc.polity)}</div>
    <div class="insp-continent">${escapeHtml(loc.continent)} · ${loc.x}E ${loc.y}S</div>

    <div class="insp-stats">
      <div class="stat-box">
        <label>Teknologi Steampunk</label>
        ${gaugeHtml}
      </div>
      <div class="stat-box">
        <label>Koneksi Rute</label>
        <strong style="font-family:'JetBrains Mono',monospace;font-size:12px;color:var(--ink-gold)">${connectedRoutes.length ? `${connectedRoutes.length} Jalur Aktif` : "Terisolasi"}</strong>
      </div>
    </div>

    <p class="insp-summary">“${escapeHtml(loc.summary)}”</p>

    <div class="insp-block">
      <h3>Sejarah &amp; Lore</h3>
      <p class="insp-lore">${escapeHtml(loc.lore)}</p>
    </div>

    ${artifactsHtml}
    ${sublistHtml}
    ${highlightsHtml}

    <div class="insp-block">
      <h3>Jalur Terhubung</h3>
      <div class="route-links">${routesHtml}</div>
    </div>
  `;

  inspectorBody.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => selectLocation(btn.getAttribute("data-jump"), true));
  });

  inspector.classList.remove("closed");
  controlHints.classList.add("hidden");
}

function selectLocation(id, shouldFly = false) {
  const loc = data.locations.find((l) => l.id === id);
  if (!loc) return;
  selectedId = id;
  buildCss2dLabels();
  renderDirectory();
  highlightConnectedRoutes(id);
  renderInspector(loc);
  if (shouldFly) {
    // Smooth close-up framed cleanly to the left of the open Lore Inspector!
    flyCameraTo(loc.x + 48, loc.y, 76, 54, -14, true);
  }
}

function closeInspector() {
  selectedId = null;
  inspector.classList.add("closed");
  controlHints.classList.remove("hidden");
  highlightConnectedRoutes(null);
  buildCss2dLabels();
  renderDirectory();
}

// === CINEMATIC 3D FLY-THROUGH TOUR ===
const tourCard = document.getElementById("tour-card");
const btnTourPlayPause = document.getElementById("btn-tour-playpause");
let tourActive = false;
let tourPaused = false;
let tourIndex = 0;
let tourTimer = null;

function showTourStop(idx) {
  const stops = data.tourStops || [];
  if (!stops.length) return;
  tourIndex = (idx + stops.length) % stops.length;
  const stop = stops[tourIndex];

  document.getElementById("tour-subtitle").textContent = stop.subtitle;
  document.getElementById("tour-title").textContent = stop.title;
  document.getElementById("tour-narration").textContent = stop.narration;
  document.getElementById("tour-progress").textContent = `${tourIndex + 1} / ${stops.length}`;

  if (typeof stop.sunHour === "number") {
    document.getElementById("slider-sun").value = stop.sunHour;
    updateSunLighting(stop.sunHour);
  }
  // Scale tour distance neatly to 2x world space
  const d2x = stop.id === "tour-overview" ? 315 : Math.max(66, stop.distance * 1.65);
  flyCameraTo(stop.x, stop.y, d2x, stop.tiltDeg, stop.azimuthDeg, true);
  highlightConnectedRoutes(stop.locationId);

  clearTimeout(tourTimer);
  if (tourActive && !tourPaused) {
    tourTimer = setTimeout(() => showTourStop(tourIndex + 1), 9000);
  }
}

function startTour() {
  closeInspector();
  setEditMode(false);
  tourActive = true;
  tourPaused = false;
  btnTourPlayPause.textContent = "Jeda";
  tourCard.classList.remove("hidden");
  showTourStop(0);
}

function stopTour(resetCam = false) {
  if (!tourActive) return;
  tourActive = false;
  tourPaused = false;
  clearTimeout(tourTimer);
  tourCard.classList.add("hidden");
  highlightConnectedRoutes(selectedId);
  if (resetCam) resetWorldView(42, true);
}

document.getElementById("btn-start-tour").addEventListener("click", startTour);
document.getElementById("btn-tour-prev").addEventListener("click", () => showTourStop(tourIndex - 1));
document.getElementById("btn-tour-next").addEventListener("click", () => showTourStop(tourIndex + 1));
document.getElementById("btn-tour-stop").addEventListener("click", () => stopTour(true));
btnTourPlayPause.addEventListener("click", () => {
  tourPaused = !tourPaused;
  btnTourPlayPause.textContent = tourPaused ? "Lanjut" : "Jeda";
  clearTimeout(tourTimer);
  if (!tourPaused) tourTimer = setTimeout(() => showTourStop(tourIndex + 1), 5000);
});

// === 3D RAYCASTING ===
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

function raycastTerrain(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(terrainMesh, false);
  if (hits.length > 0) return worldXZToMap(hits[0].point.x, hits[0].point.z);
  return null;
}

renderer.domElement.addEventListener("pointermove", (e) => {
  const pt = raycastTerrain(e.clientX, e.clientY);
  if (pt) hudCoords.textContent = `${pt.x}E ${pt.y}S`;
});

renderer.domElement.addEventListener("pointerdown", (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener("pointerup", (e) => {
  if (e.button !== 0) return;
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5) return;

  if (relocatingPinId) {
    const pt = raycastTerrain(e.clientX, e.clientY);
    if (pt) {
      const loc = data.locations.find((l) => l.id === relocatingPinId);
      if (loc) {
        loc.x = pt.x; loc.y = pt.y;
        saveState();
        rebuildCitiesOnly();
        showToast(`Posisi "${loc.name}" dipindahkan ke (${pt.x}, ${pt.y})!`);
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

// === EDIT / ADD LOCATION MODAL ===
const modalEdit = document.getElementById("modal-edit");
const formEdit = document.getElementById("form-edit-location");
const btnDeletePin = document.getElementById("btn-delete-pin");

function setEditMode(enabled, customBanner = null) {
  editMode = enabled;
  if (!enabled) relocatingPinId = null;
  btnEditMode.classList.toggle("active-mode", enabled);
  viewport.classList.toggle("edit-active", enabled);
  editBanner.classList.toggle("hidden", !enabled);
  editBannerText.innerHTML = customBanner || "<strong>Mode Edit 3D:</strong> Klik langsung di permukaan peta 3D untuk menambah pin baru di koordinat tersebut.";
}

function rebuildCitiesOnly() {
  if (citySys) {
    scene.remove(citySys.group);
    citySys = null;
  }
  citySys = create3DCities(data.locations, mapToWorldXZ, getTerrainY, getSeaY);
  citySys.updateHeights();
  citySys.group.visible = layers.cities3d;
  scene.add(citySys.group);
}

function openEditModal(loc = null, newCoords = null) {
  const isNew = !loc;
  document.getElementById("modal-edit-title").textContent = isNew ? "Tambah Pin 3D Baru" : `Edit Lokasi — ${loc.name}`;
  document.getElementById("edit-id").value = isNew ? "" : loc.id;
  document.getElementById("edit-code").value = isNew ? `P${data.locations.length + 1}` : loc.code;
  document.getElementById("edit-name").value = isNew ? "" : loc.name;
  document.getElementById("edit-polity").value = isNew ? "" : loc.polity;
  document.getElementById("edit-continent").value = isNew ? "Benua Valenmar" : loc.continent;
  document.getElementById("edit-category").value = isNew ? "kingdom" : loc.category;
  document.getElementById("edit-danger").value = isNew ? "Rendah" : loc.danger;
  document.getElementById("edit-tech").value = isNew ? 2 : (loc.techLevel ?? 2);
  document.getElementById("edit-x").value = isNew ? newCoords.x : loc.x;
  document.getElementById("edit-y").value = isNew ? newCoords.y : loc.y;
  document.getElementById("edit-summary").value = isNew ? "" : loc.summary;
  document.getElementById("edit-lore").value = isNew ? "" : loc.lore;
  document.getElementById("edit-artifacts").value = isNew ? "" : (loc.artifacts || []).join("\n");
  document.getElementById("edit-highlights").value = isNew ? "" : (loc.highlights || []).join("\n");
  btnDeletePin.classList.toggle("hidden", isNew);
  modalEdit.classList.remove("hidden");
}

function closeEditModal() {
  modalEdit.classList.add("hidden");
}

formEdit.addEventListener("submit", (e) => {
  e.preventDefault();
  const existingId = document.getElementById("edit-id").value;
  const code = document.getElementById("edit-code").value.trim().toUpperCase();
  const updated = {
    id: existingId || `${code}_${Date.now().toString(36)}`,
    code,
    name: document.getElementById("edit-name").value.trim(),
    polity: document.getElementById("edit-polity").value.trim(),
    continent: document.getElementById("edit-continent").value.trim(),
    category: document.getElementById("edit-category").value,
    danger: document.getElementById("edit-danger").value,
    techLevel: Math.max(0, Math.min(5, Number(document.getElementById("edit-tech").value) || 0)),
    x: Math.max(0, Math.min(MAP_W, Number(document.getElementById("edit-x").value) || 0)),
    y: Math.max(0, Math.min(MAP_H, Number(document.getElementById("edit-y").value) || 0)),
    summary: document.getElementById("edit-summary").value.trim(),
    lore: document.getElementById("edit-lore").value.trim(),
    artifacts: document.getElementById("edit-artifacts").value.split("\n").map((s) => s.trim()).filter(Boolean),
    highlights: document.getElementById("edit-highlights").value.split("\n").map((s) => s.trim()).filter(Boolean)
  };

  if (existingId) {
    const idx = data.locations.findIndex((l) => l.id === existingId);
    if (idx !== -1) {
      updated.mapLabel = data.locations[idx].mapLabel;
      updated.sublistTitle = data.locations[idx].sublistTitle;
      updated.sublist = data.locations[idx].sublist;
      data.locations[idx] = updated;
    }
    showToast(`Lokasi "${updated.name}" diperbarui!`);
  } else {
    data.locations.push(updated);
    showToast(`Pin baru "${updated.name}" ditambahkan!`);
  }

  saveState();
  rebuildCitiesOnly();
  closeEditModal();
  selectLocation(updated.id, false);
});

btnDeletePin.addEventListener("click", () => {
  const id = document.getElementById("edit-id").value;
  if (!id) return;
  data.locations = data.locations.filter((l) => l.id !== id);
  saveState();
  rebuildCitiesOnly();
  closeEditModal();
  closeInspector();
  showToast("Pin berhasil dihapus.");
});

// === OUTER EXPANSE MODAL ===
const modalOuter = document.getElementById("modal-outer");
const outerNotesEl = document.getElementById("outer-world-notes");
const outerSaveStatus = document.getElementById("outer-save-status");

function openOuterModal() {
  outerNotesEl.value = localStorage.getItem(OUTER_NOTES_KEY) || "";
  outerSaveStatus.textContent = "";
  modalOuter.classList.remove("hidden");
}

outerNotesEl.addEventListener("input", () => {
  localStorage.setItem(OUTER_NOTES_KEY, outerNotesEl.value);
  outerSaveStatus.textContent = "Tersimpan otomatis ✓";
});

// === LOAD CLEAN 4K TEXTURE, HEIGHTMAP, NORMAL MAP, OCEAN MASK, & FOREST POINTS ===
const texLoader = new THREE.TextureLoader();

function extractHeightPixelsFromImage(img) {
  const c = document.createElement("canvas");
  c.width = Math.min(1024, img.width);
  c.height = Math.min(768, img.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0, c.width, c.height);
  heightW = c.width;
  heightH = c.height;
  heightPixels = ctx.getImageData(0, 0, c.width, c.height).data;
}

function loadTextureAsync(url, isSRGB = false) {
  return new Promise((resolve, reject) => {
    texLoader.load(
      url,
      (tex) => {
        if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject
    );
  });
}

async function initAssets() {
  try {
    const bust = `?v=${Date.now()}`;
    const [diffuseTex, heightTex, normalTex, oceanTex, forestPts] = await Promise.all([
      loadTextureAsync(`assets/base-map-4k-clean.jpg${bust}`, true).catch(() => loadTextureAsync("assets/base-map-4k.jpg", true)),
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

    // Build all procedural 3D miniature world systems!
    mountainSys = createSharpMountainRanges(mapToWorldXZ, getTerrainY, getSeaY);
    forestSys = create3DForests(forestPts, mapToWorldXZ, getTerrainY, getSeaY);
    citySys = create3DCities(data.locations, mapToWorldXZ, getTerrainY, getSeaY);
    creatureSys = create3DCreatures(mapToWorldXZ, getTerrainY, getSeaY);

    scene.add(mountainSys.group, forestSys.group, citySys.group, creatureSys.group);

    rebuildAll3DOverlays();
    buildCss2dLabels();
    renderDirectory();
    updateSunLighting(sunHour);
    resizeView();
    resetWorldView(42, false);
  } catch (err) {
    console.error("Failed to load 3D v2 assets:", err);
    showToast("Gagal memuat sebagian aset 3D — cek konsol browser.");
  } finally {
    loadingOverlay.classList.add("fade-out");
    setTimeout(() => loadingOverlay.classList.add("hidden"), 450);
  }
}

// === CUSTOM TEXTURE & HEIGHTMAP SWAP ===
document.getElementById("input-swap-texture").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const tex = await loadTextureAsync(URL.createObjectURL(file), true);
  if (terrainMat.map) terrainMat.map.dispose();
  terrainMat.map = tex;
  terrainMat.needsUpdate = true;
  showToast(`Tekstur diganti ke "${file.name}"!`);
  e.target.value = "";
});

document.getElementById("input-swap-height").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const tex = await loadTextureAsync(URL.createObjectURL(file), false);
  extractHeightPixelsFromImage(tex.image);
  if (terrainMat.displacementMap) terrainMat.displacementMap.dispose();
  terrainMat.displacementMap = tex;
  terrainMat.needsUpdate = true;
  rebuildAll3DOverlays();
  showToast(`Heightmap diperbarui dari "${file.name}"!`);
  e.target.value = "";
});

// === UI EVENT BINDINGS ===
document.getElementById("btn-toggle-sidebar").addEventListener("click", () => {
  leftSidebar.classList.toggle("collapsed");
  setTimeout(resizeView, 260);
});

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
document.getElementById("btn-close-outer-modal").addEventListener("click", () => modalOuter.classList.add("hidden"));
document.getElementById("btn-ok-outer").addEventListener("click", () => modalOuter.classList.add("hidden"));

btnEditMode.addEventListener("click", () => setEditMode(!editMode));
document.getElementById("btn-exit-edit").addEventListener("click", () => setEditMode(false));

document.getElementById("btn-reset-data").addEventListener("click", () => {
  if (!confirm("Kembalikan seluruh nama, pin, dan lore ke bawaan awal?")) return;
  localStorage.removeItem(STORAGE_KEY);
  data = JSON.parse(JSON.stringify(window.VESPERA_DEFAULT_DATA));
  closeInspector();
  rebuildCitiesOnly();
  rebuildAll3DOverlays();
  buildCss2dLabels();
  renderDirectory();
  showToast("Seluruh data atlas dikembalikan ke bawaan awal.");
});

document.getElementById("slider-sun").addEventListener("input", (e) => {
  updateSunLighting(parseFloat(e.target.value));
});

document.getElementById("slider-relief").addEventListener("input", (e) => {
  reliefMultiplier = parseFloat(e.target.value);
  document.getElementById("label-relief").textContent = `${reliefMultiplier.toFixed(1)}×`;
  if (mountainSys) mountainSys.updateHeights(reliefMultiplier);
});

document.getElementById("search-input").addEventListener("input", (e) => {
  searchQuery = e.target.value;
  buildCss2dLabels();
  renderDirectory();
});

// Ledger 3-tab switching (Indeks / Layer / Atmosfer)
document.querySelectorAll(".ledger-tab").forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    const target = tabBtn.getAttribute("data-tab");
    document.querySelectorAll(".ledger-tab").forEach((t) => {
      const active = t === tabBtn;
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".ledger-pane").forEach((pane) => {
      pane.classList.toggle("active", pane.getAttribute("data-pane") === target);
    });
  });
});

document.querySelectorAll("#category-filters .chip").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll("#category-filters .chip").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    activeCategory = pill.getAttribute("data-cat");
    buildCss2dLabels();
    renderDirectory();
  });
});

document.querySelectorAll(".layer-toggles input[data-layer]").forEach((cb) => {
  cb.addEventListener("change", () => {
    const key = cb.getAttribute("data-layer");
    if (key === "semanticLod") semanticLodEnabled = cb.checked;
    else layers[key] = cb.checked;
    syncLayerVisibility();
  });
});

document.getElementById("btn-zoom-in").addEventListener("click", () => controls.dolly(42, true));
document.getElementById("btn-zoom-out").addEventListener("click", () => controls.dolly(-42, true));
document.getElementById("btn-tilt-2d").addEventListener("click", () => controls.rotatePolarTo(0.03, true));
document.getElementById("btn-tilt-45").addEventListener("click", () => controls.rotatePolarTo(THREE.MathUtils.degToRad(42), true));
document.getElementById("btn-tilt-62").addEventListener("click", () => controls.rotatePolarTo(THREE.MathUtils.degToRad(62), true));
document.getElementById("btn-reset-north").addEventListener("click", () => resetWorldView(42, true));

document.getElementById("btn-snapshot").addEventListener("click", () => {
  renderer.render(scene, camera);
  const a = document.createElement("a");
  a.download = "cincin-vespera-3d-v2.png";
  a.href = renderer.domElement.toDataURL("image/png");
  a.click();
  showToast("Foto 3D cincin-vespera-3d-v2.png berhasil diunduh!");
});

document.getElementById("btn-export-json").addEventListener("click", () => {
  const payload = { ...data, outerWorldUserNotes: localStorage.getItem(OUTER_NOTES_KEY) || "" };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "cincin-vespera-3d-lore.json";
  a.click();
  showToast("File JSON lore berhasil diunduh!");
});

document.getElementById("input-import-json").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed.locations)) throw new Error("Format tidak valid");
      data = parsed;
      if (typeof parsed.outerWorldUserNotes === "string") {
        localStorage.setItem(OUTER_NOTES_KEY, parsed.outerWorldUserNotes);
      }
      saveState();
      closeInspector();
      rebuildCitiesOnly();
      rebuildAll3DOverlays();
      buildCss2dLabels();
      renderDirectory();
      showToast(`Lore dimuat dari "${file.name}"!`);
    } catch {
      showToast("Gagal membaca JSON — format tidak sesuai.");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

const btnTheme = document.getElementById("btn-theme");
const themeIconSvg = document.getElementById("theme-icon-svg");
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  if (themeIconSvg) {
    themeIconSvg.innerHTML = theme === "brass"
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>'
      : '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.5 6.5 0 0 0 11 11Z"/>';
  }
}
applyTheme(localStorage.getItem(THEME_KEY) || "brass");
btnTheme.addEventListener("click", () => {
  applyTheme(document.documentElement.getAttribute("data-theme") === "brass" ? "parchment" : "brass");
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!modalEdit.classList.contains("hidden")) closeEditModal();
    else if (!modalOuter.classList.contains("hidden")) modalOuter.classList.add("hidden");
    else if (tourActive) stopTour(false);
    else if (!inspector.classList.contains("closed")) closeInspector();
  }
});

// === RESIZE & 60–120 FPS ANIMATION LOOP WITH TRUE PER-LABEL DISTANCE CULLING ===
function resizeView() {
  const w = Math.max(1, viewport.clientWidth);
  const h = Math.max(1, viewport.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
}

window.addEventListener("resize", resizeView);

const LOD_LABELS = {
  1: "LOD I · DUNIA",
  2: "LOD II · REGIONAL",
  3: "LOD III · LOKAL",
  4: "LOD IV · DISTRIK"
};

const clock = new THREE.Clock();

function updatePerLabelCulling(camDist, polarRad) {
  if (!semanticLodEnabled) {
    subLabelObjects.forEach((o) => o.element.classList.remove("distance-culled"));
    pinObjects.forEach((o) => o.element.classList.remove("distance-culled"));
    regionObjects.forEach((o) => o.element.classList.remove("distance-culled"));
    return;
  }

  // 1. Sub-labels (LOD 4): ONLY appear for landmarks actually CLOSE to camera (eliminates Foto 3 horizon stack!)
  const subCutoff = 128;
  subLabelObjects.forEach((obj) => {
    const d = camera.position.distanceTo(obj.position);
    obj.element.classList.toggle("distance-culled", d > subCutoff);
  });

  // 2. When tilted steeply at close/medium zoom, cull far-horizon pins & region titles cleanly!
  const isTiltedClose = polarRad > 0.72 && camDist < 185;
  const horizonCutoff = Math.max(155, camDist * 2.1);

  pinObjects.forEach((obj) => {
    if (obj.userData.id === selectedId) {
      obj.element.classList.remove("distance-culled");
      return;
    }
    const d = camera.position.distanceTo(obj.position);
    obj.element.classList.toggle("distance-culled", isTiltedClose && d > horizonCutoff);
  });

  regionObjects.forEach((obj) => {
    const d = camera.position.distanceTo(obj.position);
    obj.element.classList.toggle("distance-culled", isTiltedClose && d > horizonCutoff * 1.1);
  });
}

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
    hudLod.textContent = LOD_LABELS[currentLod];
  }

  // Smooth Google Earth cloud fade + Per-Label 3D horizon culling
  cloudUniforms.uCloudFade.value = THREE.MathUtils.clamp((dist - 95) / 145, 0.0, 1.0);
  updatePerLabelCulling(dist, controls.polarAngle);

  const tiltDeg = Math.round(THREE.MathUtils.radToDeg(controls.polarAngle));
  hudTilt.textContent = `${tiltDeg}°`;

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

initAssets();
animate();
