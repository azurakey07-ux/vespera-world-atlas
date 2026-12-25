/* === CINCIN VESPERA — PROCEDURAL 3D TABLETOP MINIATURE ASSETS ===
 * Lightweight, GPU-instanced 3D assets (60–120 FPS):
 * 1. Sharp multi-peak 3D mountain clusters (rocky Valenmar + jagged snowy Kaldorath barrier)
 * 2. Stylized 3D tabletop miniature cities (Egyptian-Steampunk Men-Aten, tidal Mareth-Sal, Frost holds, Orc camps, etc.)
 * 3. Animated 3D Sea Serpent (Selat Jormun) & Trio of 3D Ancient Golden Dragons (Pulau 3 Naga)
 * 4. GPU-instanced 3D Forests (Rimba Elf Aeloria & mainland pine woodlands)
 */
import * as THREE from "../vendor/three.module.min.js";

// Deterministic PRNG so mountains/trees/buildings look identical every reload
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// =====================================================================
// 1. SHARP MULTI-PEAK 3D MOUNTAIN RANGES (InstancedMesh — 3 draw calls!)
// =====================================================================
function createFacetedPeakGeometry(seed, style = "rocky") {
  const rand = mulberry32(seed);
  const geo = new THREE.ConeGeometry(1.0, 1.0, 7, 4, false);
  geo.translate(0, 0.5, 0); // Base at y = 0, summit at y = 1

  const pos = geo.attributes.position;
  // Angular flute offsets per radial sector so peaks look craggy & natural, NEVER smooth cones!
  const sectorScale = [];
  for (let s = 0; s < 7; s++) {
    sectorScale.push(0.72 + rand() * 0.56);
  }
  const leanX = (rand() - 0.5) * 0.24;
  const leanZ = (rand() - 0.5) * 0.24;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i); // 0 .. 1
    let z = pos.getZ(i);

    const angle = Math.atan2(z, x);
    const sector = ((Math.round(((angle + Math.PI) / (Math.PI * 2)) * 7) % 7) + 7) % 7;
    const radFactor = sectorScale[sector];

    // Crag modulation stronger at mid-slopes, pinched sharp at peak
    const midWeight = Math.sin(y * Math.PI);
    const ridgeNoise = 1.0 + (rand() - 0.5) * 0.28 * midWeight;

    x = x * radFactor * ridgeNoise + leanX * y;
    z = z * radFactor * ridgeNoise + leanZ * y;
    // Slight vertical crag variation except base (y==0 stays rooted cleanly into terrain!)
    if (y > 0.02 && y < 0.98) {
      y += (rand() - 0.5) * 0.08;
    }
    pos.setXYZ(i, x, Math.max(0, y), z);
  }

  // Convert to non-indexed for crisp faceted flat-shaded rocky faces!
  const faceted = geo.toNonIndexed();
  geo.dispose();
  faceted.computeVertexNormals();

  // Assign painterly vertex colors by elevation
  const fPos = faceted.attributes.position;
  const colors = new Float32Array(fPos.count * 3);
  const cBase = new THREE.Color();
  const cMid = new THREE.Color();
  const cTop = new THREE.Color();

  if (style === "snow") {
    cBase.setHex(0x4b5866);
    cMid.setHex(0x8899ab);
    cTop.setHex(0xf3f8fc);
  } else if (style === "volcanic") {
    cBase.setHex(0x3a362e);
    cMid.setHex(0x5d5144);
    cTop.setHex(0x857460);
  } else {
    // Painterly rocky Valenmar ochre/umber mountain palette
    cBase.setHex(0x5d583c);
    cMid.setHex(0x8d6e4c);
    cTop.setHex(0xdccbb0);
  }

  const tmp = new THREE.Color();
  for (let i = 0; i < fPos.count; i++) {
    const h = Math.max(0, Math.min(1, fPos.getY(i)));
    if (style === "snow") {
      if (h < 0.35) tmp.lerpColors(cBase, cMid, h / 0.35);
      else tmp.lerpColors(cMid, cTop, Math.min(1, (h - 0.35) / 0.36));
    } else {
      if (h < 0.52) tmp.lerpColors(cBase, cMid, h / 0.52);
      else tmp.lerpColors(cMid, cTop, (h - 0.52) / 0.48);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  faceted.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return faceted;
}

export function createSharpMountainRanges(mapToWorldXZ, getTerrainY, getSeaY) {
  const group = new THREE.Group();
  const rand = mulberry32(2026);

  // Define distinct mountain range spine segments:
  // Each segment generates MANY individual clustered peaks (tall main ridge + smaller foothills)
  // Carefully positioned strictly CLEAR of roads and settlements (Miralis, Caldmere, W7, W9, E1, E4)!
  const rockySpines = [
    // Western Mountain Range (Valenmar West — northern diagonal arm)
    { x0: 345, y0: 350, x1: 458, y1: 438, count: 44, spread: 24, minH: 4.5, maxH: 13.5, minR: 2.2, maxR: 5.2 },
    // Western Mountain Range (southern spur)
    { x0: 454, y0: 442, x1: 422, y1: 520, count: 28, spread: 19, minH: 4.0, maxH: 11.5, minR: 2.0, maxR: 4.6 },
    // Western foothills pocket (tiny rocky ridge west of K3, clear of W7/W8/K3)
    { x0: 356, y0: 512, x1: 392, y1: 525, count: 10, spread: 12, minH: 2.5, maxH: 6.2, minR: 1.6, maxR: 3.2 },
    // Central Valenmar Mountain Spine (cleanly between K2/K5 and K4 — NEVER swallows Miralis or Caldmere!)
    { x0: 822, y0: 432, x1: 834, y1: 530, count: 38, spread: 14, minH: 4.2, maxH: 12.8, minR: 1.9, maxR: 4.4 }
  ];

  // Eastern Continent Snowy Alpine Dividing Barrier (dozens of distinct razor-sharp snow peaks!)
  const snowSpines = [
    { x0: 1568, y0: 326, x1: 1685, y1: 314, count: 46, spread: 17, minH: 5.5, maxH: 15.8, minR: 2.2, maxR: 5.0 },
    { x0: 1685, y0: 314, x1: 1806, y1: 334, count: 44, spread: 18, minH: 5.2, maxH: 15.2, minR: 2.1, maxR: 4.8 },
    // High glacial ridges inside Skaldheim (sparse dramatic ice crags well clear of E1/E1b/E1c)
    { x0: 1630, y0: 235, x1: 1720, y1: 255, count: 14, spread: 20, minH: 3.0, maxH: 7.4, minR: 1.8, maxR: 3.8 }
  ];

  // Rugged smaller crags along Orc Archipelago & SE Ancient Ruins
  const volcanicSpines = [
    { x0: 1040, y0: 1090, x1: 1185, y1: 1005, count: 16, spread: 14, minH: 2.0, maxH: 5.2, minR: 1.4, maxR: 3.0 },
    { x0: 1240, y0: 945, x1: 1405, y1: 915, count: 14, spread: 12, minH: 2.0, maxH: 5.0, minR: 1.4, maxR: 2.8 },
    { x0: 1680, y0: 1235, x1: 1845, y1: 1285, count: 16, spread: 24, minH: 2.2, maxH: 5.6, minR: 1.5, maxR: 3.2 }
  ];

  // Settlement exclusion zones (so NO mountain peak ever pokes through a city or road junction!)
  const clearPoints = [
    [400, 314, 30], [322, 461, 32], [543, 467, 34], [421, 559, 30],
    [657, 459, 34], [838, 398, 28], [885, 555, 32],
    [1545, 236, 36], [1611, 450, 36], [1756, 200, 30]
  ];

  function isClear(mx, my) {
    for (const [cx, cy, cr] of clearPoints) {
      if (Math.hypot(mx - cx, my - cy) < cr) return false;
    }
    return true;
  }

  const allRecords = [];

  function buildInstancedCluster(spines, style, seedBase) {
    const instances = [];
    spines.forEach((sp) => {
      const dx = sp.x1 - sp.x0;
      const dy = sp.y1 - sp.y0;
      const len = Math.hypot(dx, dy) || 1;
      const perpX = -dy / len;
      const perpY = dx / len;

      for (let i = 0; i < sp.count; i++) {
        const t = (i + rand() * 0.85) / sp.count;
        // Center peaks taller, flanks lower foothills
        const side = (rand() - 0.5) * 2.0;
        const offset = side * Math.abs(side) * sp.spread;
        const mx = sp.x0 + dx * t + perpX * offset;
        const my = sp.y0 + dy * t + perpY * offset;
        if (!isClear(mx, my)) continue;

        const spineFactor = 1.0 - Math.min(0.7, Math.abs(side) * 0.72);
        const endTaper = 0.65 + 0.35 * Math.sin(t * Math.PI);
        const h = (sp.minH + rand() * (sp.maxH - sp.minH)) * spineFactor * endTaper;
        const r = (sp.minR + rand() * (sp.maxR - sp.minR)) * (0.78 + spineFactor * 0.35);
        const rotY = rand() * Math.PI * 2;
        instances.push({ mx, my, h, r, rotY });
      }
    });

    const geo = createFacetedPeakGeometry(seedBase, style);
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: style === "snow" ? 0.68 : 0.88,
      metalness: 0.04,
      flatShading: true
    });

    const mesh = new THREE.InstancedMesh(geo, mat, instances.length);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(mesh);
    allRecords.push({ mesh, instances });
  }

  buildInstancedCluster(rockySpines, "rocky", 101);
  buildInstancedCluster(snowSpines, "snow", 202);
  buildInstancedCluster(volcanicSpines, "volcanic", 303);

  const dummy = new THREE.Object3D();

  function updateHeights(reliefMult) {
    const hScale = Math.max(0.15, reliefMult * 0.85);
    allRecords.forEach(({ mesh, instances }) => {
      instances.forEach((inst, i) => {
        const { x, z } = mapToWorldXZ(inst.mx, inst.my);
        const baseY = Math.max(getSeaY() + 0.15, getTerrainY(inst.mx, inst.my) - 0.45);
        dummy.position.set(x, baseY, z);
        dummy.rotation.set(0, inst.rotY, 0);
        dummy.scale.set(inst.r, inst.h * hScale, inst.r);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  return { group, updateHeights };
}

// =====================================================================
// 2. GPU-INSTANCED 3D FORESTS (Rimba Elf Aeloria & Mainland Woodlands)
// =====================================================================
export function create3DForests(treePoints, mapToWorldXZ, getTerrainY, getSeaY) {
  const group = new THREE.Group();
  if (!treePoints || !treePoints.length) {
    return { group, updateHeights: () => {} };
  }

  // Stylized 2-tier faceted pine tree (single merged BufferGeometry with vertex colors!)
  function buildTreeGeo(isElf) {
    const trunkGeo = new THREE.CylinderGeometry(0.08, 0.13, 0.5, 5);
    trunkGeo.translate(0, 0.25, 0);
    const botCone = new THREE.ConeGeometry(0.62, 1.15, 6);
    botCone.translate(0, 0.95, 0);
    const topCone = new THREE.ConeGeometry(0.42, 0.95, 6);
    topCone.translate(0, 1.65, 0);

    const parts = [
      { g: trunkGeo.toNonIndexed(), col: new THREE.Color(0x4a3525) },
      { g: botCone.toNonIndexed(), col: new THREE.Color(isElf ? 0x1d5b44 : 0x2c4f24) },
      { g: topCone.toNonIndexed(), col: new THREE.Color(isElf ? 0x2f8562 : 0x3e6b2f) }
    ];

    let totalVerts = 0;
    parts.forEach((p) => (totalVerts += p.g.attributes.position.count));
    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const colors = new Float32Array(totalVerts * 3);

    let offset = 0;
    parts.forEach(({ g, col }) => {
      g.computeVertexNormals();
      const p = g.attributes.position.array;
      const n = g.attributes.normal.array;
      positions.set(p, offset * 3);
      normals.set(n, offset * 3);
      for (let i = 0; i < g.attributes.position.count; i++) {
        colors[(offset + i) * 3] = col.r;
        colors[(offset + i) * 3 + 1] = col.g;
        colors[(offset + i) * 3 + 2] = col.b;
      }
      offset += g.attributes.position.count;
      g.dispose();
    });
    trunkGeo.dispose(); botCone.dispose(); topCone.dispose();

    const merged = new THREE.BufferGeometry();
    merged.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    merged.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    merged.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return merged;
  }

  const elfTrees = treePoints.filter((t) => t[3] === 1);
  const stdTrees = treePoints.filter((t) => t[3] !== 1);
  const records = [];

  function makeLayer(pts, isElf) {
    if (!pts.length) return;
    const geo = buildTreeGeo(isElf);
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true
    });
    const mesh = new THREE.InstancedMesh(geo, mat, pts.length);
    group.add(mesh);
    records.push({ mesh, pts, isElf });
  }

  makeLayer(stdTrees, false);
  makeLayer(elfTrees, true);

  const dummy = new THREE.Object3D();
  const rand = mulberry32(909);
  const rots = treePoints.map(() => rand() * Math.PI * 2);

  function updateHeights() {
    let rIdx = 0;
    records.forEach(({ mesh, pts, isElf }) => {
      pts.forEach(([mx, my, scale], i) => {
        const { x, z } = mapToWorldXZ(mx, my);
        const y = Math.max(getSeaY() + 0.1, getTerrainY(mx, my) - 0.12);
        const s = scale * (isElf ? 1.25 : 1.05);
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, rots[rIdx++ % rots.length], 0);
        dummy.scale.set(s, s * 1.15, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  return { group, updateHeights };
}

// =====================================================================
// 3. STYLIZED 3D TABLETOP MINIATURE CITIES (All 32+ Settlements + Orc + Altar!)
// =====================================================================
export function create3DCities(locations, mapToWorldXZ, getTerrainY, getSeaY) {
  const group = new THREE.Group();
  const cityNodes = [];

  // Shared lightweight stylized tabletop materials
  const mats = {
    sandstone: new THREE.MeshStandardMaterial({ color: 0xd9b87c, roughness: 0.82, flatShading: true }),
    sandDark: new THREE.MeshStandardMaterial({ color: 0xa6834c, roughness: 0.85, flatShading: true }),
    gold: new THREE.MeshStandardMaterial({ color: 0xeec152, roughness: 0.34, metalness: 0.72, flatShading: true }),
    brass: new THREE.MeshStandardMaterial({ color: 0xb87b32, roughness: 0.42, metalness: 0.68, flatShading: true }),
    copper: new THREE.MeshStandardMaterial({ color: 0x4b9987, roughness: 0.48, metalness: 0.45, flatShading: true }),
    stone: new THREE.MeshStandardMaterial({ color: 0x99958c, roughness: 0.86, flatShading: true }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x5c5b5a, roughness: 0.88, flatShading: true }),
    marble: new THREE.MeshStandardMaterial({ color: 0xe8e2d5, roughness: 0.65, flatShading: true }),
    roofRed: new THREE.MeshStandardMaterial({ color: 0x9e3b2e, roughness: 0.78, flatShading: true }),
    roofBlue: new THREE.MeshStandardMaterial({ color: 0x355c82, roughness: 0.75, flatShading: true }),
    roofSnow: new THREE.MeshStandardMaterial({ color: 0xdce8f2, roughness: 0.72, flatShading: true }),
    wood: new THREE.MeshStandardMaterial({ color: 0x593d28, roughness: 0.9, flatShading: true }),
    orcDark: new THREE.MeshStandardMaterial({ color: 0x382820, roughness: 0.92, flatShading: true }),
    ember: new THREE.MeshStandardMaterial({ color: 0xff6b2b, emissive: 0xff4500, emissiveIntensity: 1.6 }),
    oasis: new THREE.MeshStandardMaterial({ color: 0x2ec2b8, emissive: 0x166b66, emissiveIntensity: 0.5, roughness: 0.25 }),
    artifactGold: new THREE.MeshStandardMaterial({ color: 0xffe680, emissive: 0xf5b82e, emissiveIntensity: 1.8, roughness: 0.2 }),
    arcaneTeal: new THREE.MeshStandardMaterial({ color: 0x6ce8e0, emissive: 0x2aa8a0, emissiveIntensity: 1.4 }),
    elfIvory: new THREE.MeshStandardMaterial({ color: 0xdfe8dd, roughness: 0.55, flatShading: true })
  };

  function addBox(parent, w, h, d, x, y, z, mat, ry = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    m.rotation.y = ry;
    parent.add(m);
    return m;
  }

  function addCyl(parent, rt, rb, h, segs, x, y, z, mat) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
    m.position.set(x, y + h / 2, z);
    parent.add(m);
    return m;
  }

  function addCone(parent, r, h, segs, x, y, z, mat, ry = 0) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, segs), mat);
    m.position.set(x, y + h / 2, z);
    m.rotation.y = ry;
    parent.add(m);
    return m;
  }

  // --- MEN-ATEN (W1): ANCIENT EGYPTIAN + STEAMPUNK + MEDIEVAL + FANTASY GRAND METROPOLIS ---
  function buildMenAten() {
    const g = new THREE.Group();
    // Grand sandstone terrace plinth
    addCyl(g, 5.2, 5.8, 0.7, 8, 0, -0.35, 0, mats.sandDark);
    addBox(g, 7.6, 0.9, 7.2, 0, 0.2, 0, mats.sandstone); // Outer medieval fortress perimeter

    // 4 Corner sandstone medieval bastions with brass caps
    [[-3.6, -3.4], [3.6, -3.4], [-3.6, 3.4], [3.6, 3.4]].forEach(([bx, bz]) => {
      addBox(g, 1.3, 2.2, 1.3, bx, 0.2, bz, mats.sandstone);
      addCone(g, 0.95, 0.9, 4, bx, 2.4, bz, mats.brass, Math.PI / 4);
    });

    // Iconic Grand Stepped Egyptian Pyramid with Golden Capstone
    addBox(g, 3.8, 1.0, 3.8, -0.7, 1.1, -0.5, mats.sandstone);
    addBox(g, 2.8, 1.0, 2.8, -0.7, 2.1, -0.5, mats.sandstone);
    addBox(g, 1.9, 0.9, 1.9, -0.7, 3.1, -0.5, mats.sandstone);
    addCone(g, 1.35, 1.4, 4, -0.7, 4.0, -0.5, mats.gold, Math.PI / 4);

    // Twin Gilded Egyptian Obelisks flanking the main avenue
    [[-2.5, 2.2], [1.4, 2.3]].forEach(([ox, oz]) => {
      addCyl(g, 0.22, 0.42, 3.3, 4, ox, 1.0, oz, mats.sandstone);
      addCone(g, 0.30, 0.65, 4, ox, 4.3, oz, mats.gold, Math.PI / 4);
    });

    // Steampunk Copper-Domed Engine Citadel & Brass Clockwork Spire!
    addCyl(g, 1.45, 1.65, 2.0, 8, 2.1, 1.0, -1.1, mats.sandDark);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), mats.gold);
    dome.position.set(2.1, 3.0, -1.1);
    g.add(dome);
    // Brass Steampunk Steam-Spire / Clocktower
    addCyl(g, 0.38, 0.55, 4.6, 6, 2.3, 1.0, 1.1, mats.brass);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.12, 6, 12), mats.gold);
    ring.position.set(2.3, 4.6, 1.1);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    addCone(g, 0.45, 1.1, 6, 2.3, 5.6, 1.1, mats.copper);

    // Shimmering Turquoise Oasis Canal & Glowing Artifact Core
    addBox(g, 2.4, 0.22, 1.2, -0.3, 1.05, 2.1, mats.oasis);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.artifactGold);
    crystal.position.set(-0.7, 5.95, -0.5);
    crystal.userData.isBeacon = true;
    g.add(crystal);

    return g;
  }

  // --- MARETH-SAL (W4): TIDAL LAKE-ISLAND FORTRESS + SUBMERGING STONE CAUSEWAY ---
  function buildMarethSal() {
    const g = new THREE.Group();
    addCyl(g, 2.4, 2.9, 1.0, 8, 0, -0.3, 0, mats.stoneDark);
    addCyl(g, 1.5, 1.7, 2.4, 8, 0, 0.7, 0, mats.stone);
    addCone(g, 1.65, 1.6, 8, 0, 3.1, 0, mats.roofBlue);
    [[-1.6, 0.6], [1.6, -0.5], [0.4, -1.6]].forEach(([tx, tz]) => {
      addCyl(g, 0.5, 0.6, 1.8, 6, tx, 0.7, tz, mats.stone);
      addCone(g, 0.62, 0.9, 6, tx, 2.5, tz, mats.roofBlue);
    });
    // Famous low-lying Stone Causeway stretching south across the shallow lake!
    addBox(g, 0.75, 0.35, 8.5, 0.1, 0.05, 5.2, mats.stone);
    return g;
  }

  // --- MYRRHA-POLIS (E5): OPULENT MARBLE PALACE + RING OF 65% POOR COMMONER HOUSES ---
  function buildMyrrhaPolis() {
    const g = new THREE.Group();
    addCyl(g, 3.8, 4.3, 0.6, 8, 0, -0.25, 0, mats.stoneDark);
    // Raised opulent noble marble palace
    addBox(g, 2.8, 2.2, 2.8, 0, 0.35, 0, mats.marble);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2), mats.gold);
    dome.position.set(0, 2.55, 0);
    g.add(dome);
    addCyl(g, 0.3, 0.38, 3.3, 6, 1.5, 0.35, -1.2, mats.marble);
    addCone(g, 0.42, 0.85, 6, 1.5, 3.65, -1.2, mats.gold);
    // Dense humble commoner houses crowding around the outer walls
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const hx = Math.cos(a) * 3.1;
      const hz = Math.sin(a) * 3.1;
      addBox(g, 0.95, 0.65, 0.85, hx, 0.1, hz, mats.wood, a);
      addCone(g, 0.7, 0.48, 4, hx, 0.75, hz, mats.roofRed, a + Math.PI / 4);
    }
    return g;
  }

  // --- NORDIC FROST FORTRESS (E1, E1b, E1c, E2, E3) ---
  function buildFrostCity(isCapital = false) {
    const g = new THREE.Group();
    const s = isCapital ? 1.25 : 0.9;
    addCyl(g, 2.4 * s, 2.9 * s, 0.6, 7, 0, -0.25, 0, mats.stoneDark);
    addBox(g, 2.2 * s, 2.1 * s, 2.0 * s, 0, 0.3, 0, mats.stoneDark);
    addCone(g, 1.7 * s, 1.5 * s, 4, 0, 0.3 + 2.1 * s, 0, mats.roofSnow, Math.PI / 4);
    addCyl(g, 0.45 * s, 0.58 * s, 3.2 * s, 6, 1.3 * s, 0.3, -0.7 * s, mats.stone);
    addCone(g, 0.6 * s, 1.1 * s, 6, 1.3 * s, 0.3 + 3.2 * s, -0.7 * s, mats.roofSnow);
    addBox(g, 1.1 * s, 1.0 * s, 1.0 * s, -1.3 * s, 0.3, 0.8 * s, mats.wood);
    addCone(g, 0.85 * s, 0.7 * s, 4, -1.3 * s, 0.3 + 1.0 * s, 0.8 * s, mats.roofSnow, Math.PI / 4);
    return g;
  }

  // --- STANDARD MEDIEVAL / STEAMPUNK / DESERT PORT CITY ---
  function buildMedievalCity(loc) {
    const g = new THREE.Group();
    const isEmpire = loc.category === "empire";
    const isDesert = loc.id === "W2" || loc.id === "W3";
    const isIndustrial = loc.id === "W7" || loc.id === "W8";
    const isPort = ["W2", "W3", "W6", "W8", "K2", "K6", "K7", "K7b", "E6", "E7", "K5b"].includes(loc.id);
    const s = isEmpire ? 1.18 : 0.92;

    const wallMat = isDesert ? mats.sandstone : isIndustrial ? mats.stoneDark : mats.stone;
    const roofMat = isDesert ? mats.gold : isEmpire ? mats.roofBlue : mats.roofRed;

    addCyl(g, 2.4 * s, 2.8 * s, 0.55, 7, 0, -0.25, 0, mats.stoneDark);
    // Central keep
    addBox(g, 1.85 * s, 1.9 * s, 1.75 * s, 0, 0.25, 0, wallMat);
    if (isDesert) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.95 * s, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), mats.gold);
      d.position.set(0, 0.25 + 1.9 * s, 0);
      g.add(d);
    } else {
      addCone(g, 1.42 * s, 1.3 * s, 4, 0, 0.25 + 1.9 * s, 0, roofMat, Math.PI / 4);
    }

    // Flanking tower (steampunk brass spire on techLevel >= 3)
    const towerMat = (loc.techLevel || 0) >= 3 ? mats.brass : wallMat;
    addCyl(g, 0.38 * s, 0.50 * s, 2.9 * s, 6, 1.25 * s, 0.25, -0.65 * s, towerMat);
    addCone(g, 0.52 * s, 0.95 * s, 6, 1.25 * s, 0.25 + 2.9 * s, -0.65 * s, (loc.techLevel || 0) >= 4 ? mats.copper : roofMat);

    // Side houses
    addBox(g, 1.1 * s, 0.95 * s, 1.0 * s, -1.25 * s, 0.25, 0.65 * s, wallMat, 0.25);
    addCone(g, 0.85 * s, 0.72 * s, 4, -1.25 * s, 0.25 + 0.95 * s, 0.65 * s, roofMat, 0.25 + Math.PI / 4);

    if (isPort) {
      // Wooden harbor pier + coastal beacon tower
      addBox(g, 0.65 * s, 0.28, 2.6 * s, 0.2, 0.1, 2.2 * s, mats.wood);
      addCyl(g, 0.24 * s, 0.35 * s, 2.4 * s, 6, -1.1 * s, 0.25, -1.1 * s, mats.marble);
      addCone(g, 0.34 * s, 0.6 * s, 6, -1.1 * s, 0.25 + 2.4 * s, -1.1 * s, mats.gold);
    }
    return g;
  }

  // --- ORC TRIBAL WAR-CAMP (Spiky palisades + glowing war bonfire) ---
  function buildOrcCamp(scale = 1.0) {
    const g = new THREE.Group();
    addCyl(g, 1.6 * scale, 1.9 * scale, 0.4, 7, 0, -0.15, 0, mats.orcDark);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      addCone(g, 0.22 * scale, 1.3 * scale, 5, Math.cos(a) * 1.45 * scale, 0.15, Math.sin(a) * 1.45 * scale, mats.wood);
    }
    addCone(g, 0.95 * scale, 1.75 * scale, 5, 0.3 * scale, 0.2, -0.2 * scale, mats.orcDark);
    const fire = new THREE.Mesh(new THREE.OctahedronGeometry(0.32 * scale, 0), mats.ember);
    fire.position.set(-0.4 * scale, 0.65 * scale, 0.45 * scale);
    g.add(fire);
    return g;
  }

  // --- DRAGON SANCTUARY ALTAR (DRG) ---
  function buildDragonAltar() {
    const g = new THREE.Group();
    addCyl(g, 1.9, 2.6, 1.4, 7, 0, -0.4, 0, mats.stoneDark);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      addCyl(g, 0.16, 0.22, 1.8, 5, Math.cos(a) * 1.15, 0.9, Math.sin(a) * 1.15, mats.stone);
    }
    const relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mats.artifactGold);
    relic.position.set(0, 2.35, 0);
    relic.userData.isBeacon = true;
    g.add(relic);
    return g;
  }

  // --- ANCIENT RUINS (ANC — Kepulauan Valyr-Mu) ---
  function buildAncientRuins() {
    const g = new THREE.Group();
    addCyl(g, 2.6, 3.2, 0.5, 7, 0, -0.2, 0, mats.stoneDark);
    [[-1.4, -0.8, 2.5], [1.4, -0.8, 2.1], [-1.0, 1.2, 1.4], [1.3, 1.1, 2.8]].forEach(([px, pz, ph]) => {
      addCyl(g, 0.24, 0.3, ph, 6, px, 0.2, pz, mats.marble);
    });
    addBox(g, 3.1, 0.35, 0.5, 0, 2.3, -0.8, mats.marble, 0.08);
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), mats.arcaneTeal);
    shard.position.set(0.1, 1.65, 0.2);
    shard.userData.isBeacon = true;
    g.add(shard);
    return g;
  }

  // --- ELVEN SPIRE SANCTUARY (ELF) ---
  function buildElvenSanctuary() {
    const g = new THREE.Group();
    addCyl(g, 0.45, 0.72, 2.6, 6, 0, 0, 0, mats.elfIvory);
    addCone(g, 0.65, 1.9, 6, 0, 2.6, 0, mats.copper);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mats.arcaneTeal);
    orb.position.set(0, 4.75, 0);
    orb.userData.isBeacon = true;
    g.add(orb);
    return g;
  }

  // Place 3D miniatures for all locations
  locations.forEach((loc) => {
    if (loc.id === "SRP" || loc.id === "MYS") return; // Sea Serpent handled in creatures; MYS is wild ring atoll
    let model;
    if (loc.id === "W1") model = buildMenAten();
    else if (loc.id === "W4") model = buildMarethSal();
    else if (loc.id === "E5") model = buildMyrrhaPolis();
    else if (["E1", "E1b", "E1c", "E2", "E3"].includes(loc.id)) model = buildFrostCity(loc.id === "E1");
    else if (loc.id === "ORC") model = buildOrcCamp(1.2);
    else if (loc.id === "DRG") model = buildDragonAltar();
    else if (loc.id === "ANC") model = buildAncientRuins();
    else if (loc.id === "ELF") model = buildElvenSanctuary();
    else model = buildMedievalCity(loc);

    group.add(model);
    cityNodes.push({ node: model, mx: loc.x, my: loc.y });
  });

  // Add the 8 individual Orc Clan War-Camps along the crescent archipelago arms!
  const orcClanCoords = [
    [1008, 1094, 0.9], [1082, 1086, 0.95], [1145, 1034, 1.0],
    [1188, 982, 0.95], [1236, 954, 0.95], [1304, 922, 1.0], [1412, 932, 0.9]
  ];
  orcClanCoords.forEach(([ox, oy, os]) => {
    const camp = buildOrcCamp(os);
    group.add(camp);
    cityNodes.push({ node: camp, mx: ox, my: oy });
  });

  const beacons = [];
  group.traverse((obj) => {
    if (obj.userData && obj.userData.isBeacon) beacons.push(obj);
  });

  function updateHeights() {
    cityNodes.forEach(({ node, mx, my }) => {
      const { x, z } = mapToWorldXZ(mx, my);
      const y = Math.max(getSeaY() + 0.08, getTerrainY(mx, my) - 0.15);
      node.position.set(x, y, z);
    });
  }

  function animateBeacons(elapsed) {
    beacons.forEach((b, i) => {
      b.rotation.y = elapsed * 1.1 + i;
      b.scale.setScalar(0.92 + Math.sin(elapsed * 2.5 + i) * 0.14);
    });
  }

  return { group, updateHeights, animateBeacons };
}

// =====================================================================
// 4. 3D ANIMATED SEA SERPENT (Selat Jormun) & 3 ANCIENT GOLDEN DRAGONS
// =====================================================================
export function create3DCreatures(mapToWorldXZ, getTerrainY, getSeaY) {
  const group = new THREE.Group();

  // --- A. 3D SEA SERPENT (SRP at 1300, 383) ---
  const serpentRoot = new THREE.Group();
  const scaleMat = new THREE.MeshStandardMaterial({ color: 0x22384c, roughness: 0.35, metalness: 0.32, flatShading: true });
  const finMat = new THREE.MeshStandardMaterial({ color: 0x8f2930, roughness: 0.5, metalness: 0.2, flatShading: true });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffd24d, emissive: 0xff9900, emissiveIntensity: 2.0 });
  const foamRingMat = new THREE.MeshBasicMaterial({ color: 0xdff5fa, transparent: true, opacity: 0.55, side: THREE.DoubleSide });

  const serpentParts = [];

  // 3 Coiling arched body loops rising dramatically out of the sea!
  const archSpecs = [
    { ox: -5.5, oz: 1.0, r: 2.2, tube: 0.58, rot: 0.18 },
    { ox: -0.6, oz: -0.7, r: 2.8, tube: 0.72, rot: -0.14 },
    { ox: 4.4, oz: 0.5, r: 2.0, tube: 0.52, rot: 0.22 }
  ];
  archSpecs.forEach((sp, idx) => {
    const loopGrp = new THREE.Group();
    loopGrp.position.set(sp.ox, 0, sp.oz);
    loopGrp.rotation.y = sp.rot;

    const arch = new THREE.Mesh(new THREE.TorusGeometry(sp.r, sp.tube, 7, 16, Math.PI), scaleMat);
    loopGrp.add(arch);

    // Jagged crimson dorsal spine fins along the top of the arch
    for (let f = 0; f < 5; f++) {
      const a = 0.35 + (f / 4) * (Math.PI - 0.7);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 4), finMat);
      fin.position.set(Math.cos(a) * (sp.r + sp.tube * 0.8), Math.sin(a) * (sp.r + sp.tube * 0.8), 0);
      fin.rotation.z = a - Math.PI / 2;
      loopGrp.add(fin);
    }

    // White foam splashes where the coils break the water surface
    [-sp.r, sp.r].forEach((fx) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(sp.tube * 0.9, sp.tube * 1.9, 14), foamRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(fx, 0.14, 0);
      loopGrp.add(ring);
    });

    serpentRoot.add(loopGrp);
    serpentParts.push({ node: loopGrp, phase: idx * 1.1 });
  });

  // Horned Sea Serpent Neck & Head emerging boldly on the left!
  const headGrp = new THREE.Group();
  headGrp.position.set(-8.6, 0.2, 0.9);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, 3.1, 7), scaleMat);
  neck.position.set(0.4, 1.35, 0);
  neck.rotation.z = 0.28;
  headGrp.add(neck);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.2, 5), scaleMat);
  snout.position.set(-0.7, 2.85, 0);
  snout.rotation.z = Math.PI / 2 + 0.15;
  headGrp.add(snout);
  // Twin horns & glowing eyes
  [-0.38, 0.38].forEach((hz) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.1, 4), finMat);
    horn.position.set(0.35, 3.4, hz);
    horn.rotation.z = -0.55;
    headGrp.add(horn);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), eyeMat);
    eye.position.set(-0.35, 3.0, hz * 0.82);
    headGrp.add(eye);
  });
  const headFoam = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.6, 14), foamRingMat);
  headFoam.rotation.x = -Math.PI / 2;
  headFoam.position.set(0.7, 0.14, 0);
  headGrp.add(headFoam);
  serpentRoot.add(headGrp);
  serpentParts.push({ node: headGrp, phase: -0.6 });

  group.add(serpentRoot);

  // --- B. TRIO OF 3D ANCIENT GOLDEN DRAGONS (DRG orbiting 1288, 1028) ---
  const dragonGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf2c249,
    emissive: 0x5c3c05,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.78,
    flatShading: true
  });
  const wingGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd99e2e,
    emissive: 0x452b03,
    emissiveIntensity: 0.25,
    roughness: 0.42,
    metalness: 0.55,
    side: THREE.DoubleSide,
    flatShading: true
  });

  function buildGoldenDragon(scale = 1.0) {
    const d = new THREE.Group();
    d.scale.setScalar(scale);

    // Sleek torso + neck + horned head + long tail (+Z = forward direction)
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.46, 2.2, 6), dragonGoldMat);
    body.rotation.x = Math.PI / 2;
    d.add(body);

    const neckD = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.30, 1.35, 5), dragonGoldMat);
    neckD.position.set(0, 0.25, 1.45);
    neckD.rotation.x = Math.PI / 2 - 0.32;
    d.add(neckD);

    const headD = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 5), dragonGoldMat);
    headD.position.set(0, 0.42, 2.25);
    headD.rotation.x = Math.PI / 2 + 0.1;
    d.add(headD);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.6, 5), dragonGoldMat);
    tail.position.set(0, -0.05, -2.25);
    tail.rotation.x = -Math.PI / 2;
    d.add(tail);

    // Sweeping articulated wing geometry (Left & Right pivots for graceful wingbeat!)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.4);
    wingShape.lineTo(2.8, 0.9);
    wingShape.lineTo(3.4, -0.35);
    wingShape.lineTo(2.0, -0.55);
    wingShape.lineTo(1.2, -0.9);
    wingShape.lineTo(0, -0.6);
    wingShape.closePath();

    const wingGeo = new THREE.ShapeGeometry(wingShape);
    wingGeo.rotateX(-Math.PI / 2);

    const leftWingPivot = new THREE.Group();
    leftWingPivot.position.set(0.28, 0.12, 0.25);
    leftWingPivot.add(new THREE.Mesh(wingGeo, wingGoldMat));
    d.add(leftWingPivot);

    const rightWingPivot = new THREE.Group();
    rightWingPivot.position.set(-0.28, 0.12, 0.25);
    const rw = new THREE.Mesh(wingGeo, wingGoldMat);
    rw.scale.x = -1;
    rightWingPivot.add(rw);
    d.add(rightWingPivot);

    return { root: d, leftWing: leftWingPivot, rightWing: rightWingPivot };
  }

  const dragonsOrbitCenter = new THREE.Group();
  const dragonConfigs = [
    { name: "Aurexion", scale: 1.28, radius: 5.8, altitude: 6.2, speed: 0.42, phase: 0.0 },
    { name: "Vritra-Sol", scale: 0.94, radius: 4.1, altitude: 4.5, speed: 0.56, phase: 2.1 },
    { name: "Tiamara", scale: 0.88, radius: 4.8, altitude: 5.3, speed: 0.49, phase: 4.2 }
  ];

  const dragons = dragonConfigs.map((cfg) => {
    const built = buildGoldenDragon(cfg.scale);
    dragonsOrbitCenter.add(built.root);
    return { ...cfg, ...built };
  });
  group.add(dragonsOrbitCenter);

  function updateHeights() {
    const sPos = mapToWorldXZ(1300, 383);
    serpentRoot.position.set(sPos.x, getSeaY() - 0.05, sPos.z);

    const dPos = mapToWorldXZ(1288, 1028);
    dragonsOrbitCenter.position.set(dPos.x, Math.max(getSeaY(), getTerrainY(1288, 1028)), dPos.z);
  }

  function animate(elapsed) {
    // Gentle Sea Serpent wave undulation
    serpentParts.forEach((p) => {
      p.node.position.y = Math.sin(elapsed * 1.4 + p.phase) * 0.28;
    });

    // Graceful 3D circling orbits & slow wingbeats for the 3 Ancient Golden Dragons
    dragons.forEach((dr, idx) => {
      const angle = elapsed * dr.speed + dr.phase;
      const dx = Math.cos(angle) * dr.radius;
      const dz = Math.sin(angle) * dr.radius;
      const bob = Math.sin(elapsed * 1.8 + idx * 1.7) * 0.42;
      dr.root.position.set(dx, dr.altitude + bob, dz);

      // Face tangent along orbit & bank subtly inward!
      const nextAngle = angle + 0.05;
      const nx = Math.cos(nextAngle) * dr.radius;
      const nz = Math.sin(nextAngle) * dr.radius;
      dr.root.lookAt(
        dragonsOrbitCenter.position.x + nx,
        dragonsOrbitCenter.position.y + dr.altitude + bob,
        dragonsOrbitCenter.position.z + nz
      );
      dr.root.rotateZ(-0.24);

      const flap = Math.sin(elapsed * 3.6 + idx * 1.3) * 0.42;
      dr.leftWing.rotation.z = flap;
      dr.rightWing.rotation.z = -flap;
    });
  }

  return { group, updateHeights, animate };
}
