import * as THREE from "three";
import { randomInt, randomRange } from "./utils.js";

export function createSky(scene) {
  scene.background = new THREE.Color(0x1a2b3c);
  scene.fog = new THREE.FogExp2(0x1a2b3c, 0.003);
}

export function createGround(scene) {
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x5c9e5e,
    roughness: 0.8,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.2;
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(300, 60, 0x88aaff, 0x335588);
  grid.position.y = -0.15;
  scene.add(grid);
}

// ------------------------------------------------------------
// Flag and Banner factories
// ------------------------------------------------------------
function createMoroccanFlag(x, z, yOffset = 0, scale = 1, isBanner = false) {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });
  const poleHeight = isBanner ? 4.0 * scale : 2.2 * scale;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, poleHeight, 6),
    poleMat,
  );
  pole.position.y = poleHeight / 2;
  group.add(pole);

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext("2d");
  // Moroccan flag: red background, green pentagram
  ctx.fillStyle = "#C1272D";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#006233";
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const outerR = canvas.width * 0.35;
  const innerR = outerR * 0.382;
  const points = 5;
  let angle = -Math.PI / 2;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const xPos = centerX + r * Math.cos(angle);
    const yPos = centerY + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(xPos, yPos);
    else ctx.lineTo(xPos, yPos);
    angle += Math.PI / points;
  }
  ctx.closePath();
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  const flagMat = new THREE.MeshStandardMaterial({
    map: texture,
    side: THREE.DoubleSide,
  });
  const flagWidth = isBanner ? 1.2 * scale : 0.8 * scale;
  const flagHeight = isBanner ? 0.8 * scale : 0.53 * scale;
  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(flagWidth, flagHeight),
    flagMat,
  );
  flagMesh.position.set(0.45 * scale, poleHeight * 0.7, 0);
  flagMesh.rotation.y = 0.2;
  group.add(flagMesh);
  group.position.set(x, yOffset, z);
  return group;
}

function createLydexFlag(x, z, yOffset = 0, scale = 1, isBanner = false) {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xccaa77 });
  const poleHeight = isBanner ? 4.0 * scale : 2.2 * scale;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, poleHeight, 6),
    poleMat,
  );
  pole.position.y = poleHeight / 2;
  group.add(pole);

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0066CC";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold ${Math.floor(64 * scale)}px Arial`;
  ctx.fillText("LYDEX", canvas.width * 0.2, canvas.height * 0.6);
  ctx.font = `${Math.floor(36 * scale)}px Arial`;
  ctx.fillText("Rabat", canvas.width * 0.6, canvas.height * 0.8);
  const texture = new THREE.CanvasTexture(canvas);
  const flagMat = new THREE.MeshStandardMaterial({
    map: texture,
    side: THREE.DoubleSide,
  });
  const flagWidth = isBanner ? 1.2 * scale : 0.8 * scale;
  const flagHeight = isBanner ? 0.8 * scale : 0.53 * scale;
  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(flagWidth, flagHeight),
    flagMat,
  );
  flagMesh.position.set(0.45 * scale, poleHeight * 0.7, 0);
  flagMesh.rotation.y = 0.2;
  group.add(flagMesh);
  group.position.set(x, yOffset, z);
  return group;
}

function createBannerOnWall(x, z, rotationY, flagType = "moroccan") {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xccaa77 });
  const horizontalPole = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.08, 0.08),
    poleMat,
  );
  horizontalPole.position.set(0, 2.2, 0);
  group.add(horizontalPole);
  const flagFunc =
    flagType === "moroccan" ? createMoroccanFlag : createLydexFlag;
  // create a flag without pole (we'll attach the cloth directly)
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext("2d");
  if (flagType === "moroccan") {
    ctx.fillStyle = "#C1272D";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#006233";
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const outerR = canvas.width * 0.35;
    const innerR = outerR * 0.382;
    let angle = -Math.PI / 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const xPos = centerX + r * Math.cos(angle);
      const yPos = centerY + r * Math.sin(angle);
      if (i === 0) ctx.moveTo(xPos, yPos);
      else ctx.lineTo(xPos, yPos);
      angle += Math.PI / 5;
    }
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = "#0066CC";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 64px Arial";
    ctx.fillText("LYDEX", canvas.width * 0.2, canvas.height * 0.6);
    ctx.font = "36px Arial";
    ctx.fillText("Rabat", canvas.width * 0.6, canvas.height * 0.8);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const flagMat = new THREE.MeshStandardMaterial({
    map: texture,
    side: THREE.DoubleSide,
  });
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), flagMat);
  cloth.position.set(0.75, 2.2, 0);
  cloth.rotation.z = 0.1;
  group.add(cloth);
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  return group;
}

// ------------------------------------------------------------
// House types (scaled up)
// ------------------------------------------------------------
function createWoodenHouse(x, z) {
  const group = new THREE.Group();
  const width = 1.8,
    depth = 1.8,
    height = 2.2;
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xbc9a6c,
    roughness: 0.7,
  });
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    woodMat,
  );
  body.position.y = height / 2;
  body.castShadow = true;
  group.add(body);

  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(width * 0.9, height * 0.6, 4),
    roofMat,
  );
  roof.position.y = height;
  roof.castShadow = true;
  group.add(roof);

  const doorMat = new THREE.MeshStandardMaterial({ color: 0xaa8866 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 0.1), doorMat);
  door.position.set(0, 0.6, depth / 2 + 0.05);
  group.add(door);

  const windowMat = new THREE.MeshStandardMaterial({ color: 0x87ceeb });
  const windowMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.6, 0.1),
    windowMat,
  );
  windowMesh.position.set(0.6, 1.2, depth / 2 + 0.05);
  group.add(windowMesh);

  group.position.set(x, 0, z);
  return group;
}

function createStoneHouse(x, z) {
  const group = new THREE.Group();
  const width = 2.0,
    depth = 2.0,
    height = 2.4;
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x9a8c7c,
    roughness: 0.5,
  });
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    stoneMat,
  );
  body.position.y = height / 2;
  body.castShadow = true;
  group.add(body);

  const roofMat = new THREE.MeshStandardMaterial({ color: 0xaa5544 });
  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(width * 0.9, width * 1.0, height * 0.6, 4),
    roofMat,
  );
  roof.position.y = height;
  roof.castShadow = true;
  group.add(roof);

  const doorMat = new THREE.MeshStandardMaterial({ color: 0xaa8866 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.1), doorMat);
  door.position.set(0, 0.6, depth / 2 + 0.05);
  group.add(door);

  const windowMat = new THREE.MeshStandardMaterial({ color: 0xffcc88 });
  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.1), windowMat);
  winL.position.set(-0.7, 1.3, depth / 2 + 0.05);
  group.add(winL);
  const winR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.1), windowMat);
  winR.position.set(0.7, 1.3, depth / 2 + 0.05);
  group.add(winR);

  group.position.set(x, 0, z);
  return group;
}

function createVilla(x, z) {
  const group = new THREE.Group();
  const width = 2.4,
    depth = 2.4,
    height = 2.6;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd4b48c });
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    wallMat,
  );
  body.position.y = height / 2;
  body.castShadow = true;
  group.add(body);

  const roofMat = new THREE.MeshStandardMaterial({ color: 0xaa8866 });
  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(width * 0.85, width * 1.0, height * 0.6, 4),
    roofMat,
  );
  roof.position.y = height;
  roof.castShadow = true;
  group.add(roof);

  const doorMat = new THREE.MeshStandardMaterial({ color: 0xccaa88 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.1), doorMat);
  door.position.set(0, 0.7, depth / 2 + 0.05);
  group.add(door);

  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });
  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.1), shutterMat);
  winL.position.set(-0.9, 1.5, depth / 2 + 0.05);
  group.add(winL);
  const winR = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.1), shutterMat);
  winR.position.set(0.9, 1.5, depth / 2 + 0.05);
  group.add(winR);

  group.position.set(x, 0, z);
  return group;
}

// ------------------------------------------------------------
// Castle elements (scaled up)
// ------------------------------------------------------------
function createCastleTower(x, z, radius = 1.6, height = 4.5) {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xaa9988,
    roughness: 0.4,
  });
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 16),
    stoneMat,
  );
  tower.position.y = height / 2;
  tower.castShadow = true;
  group.add(tower);

  const roofMat = new THREE.MeshStandardMaterial({ color: 0x885544 });
  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.1, radius * 0.9, height * 0.5, 8),
    roofMat,
  );
  roof.position.y = height;
  roof.castShadow = true;
  group.add(roof);

  group.position.set(x, 0, z);
  return group;
}

function createCastleWall(x, z, length, width = 0.8, height = 3.0) {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xaa9988 });
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(length, height, width),
    stoneMat,
  );
  wall.position.y = height / 2;
  wall.castShadow = true;
  group.add(wall);

  // Battlements
  const battlementMat = new THREE.MeshStandardMaterial({ color: 0xbbaa99 });
  for (let i = -length / 2 + 0.6; i <= length / 2 - 0.6; i += 0.8) {
    const merlon = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, width + 0.1),
      battlementMat,
    );
    merlon.position.set(i, height, 0);
    merlon.castShadow = true;
    group.add(merlon);
  }

  group.position.set(x, 0, z);
  return group;
}

// ------------------------------------------------------------
// Trees (scaled)
// ------------------------------------------------------------
function createPalmTree(x, z) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.7, 2.2, 6),
    trunkMat,
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  group.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x5c9e5e });
  const leafPositions = [
    [0, 2.2, 0.8],
    [0, 2.2, -0.8],
    [0.8, 2.2, 0],
    [-0.8, 2.2, 0],
    [0.5, 2.5, 0.5],
    [-0.5, 2.5, -0.5],
    [0.5, 2.5, -0.5],
    [-0.5, 2.5, 0.5],
  ];
  leafPositions.forEach((pos) => {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, 6), leafMat);
    leaf.position.set(pos[0], pos[1], pos[2]);
    leaf.castShadow = true;
    group.add(leaf);
  });
  group.position.set(x, 0, z);
  return group;
}

function createOakTree(x, z) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.9, 2.0, 6),
    trunkMat,
  );
  trunk.position.y = 1.0;
  trunk.castShadow = true;
  group.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x5c9e5e });
  const foliage1 = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8), foliageMat);
  foliage1.position.y = 1.8;
  foliage1.castShadow = true;
  group.add(foliage1);
  const foliage2 = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8), foliageMat);
  foliage2.position.y = 2.4;
  foliage2.castShadow = true;
  group.add(foliage2);

  group.position.set(x, 0, z);
  return group;
}

// ------------------------------------------------------------
// Decorative elements (scaled)
// ------------------------------------------------------------
function createLampPost(x, z) {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xaa8866 });
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.2, 3.0, 6),
    poleMat,
  );
  pole.position.y = 1.5;
  group.add(pole);
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffaa66,
    emissive: 0xff4411,
  });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8), lampMat);
  lamp.position.y = 2.9;
  group.add(lamp);
  group.position.set(x, 0, z);
  return group;
}

function createPathSegment(x, z) {
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xc9b87c });
  const seg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.8), pathMat);
  seg.position.set(x, -0.1, z);
  seg.receiveShadow = true;
  return seg;
}

// ------------------------------------------------------------
// Main world generation
// ------------------------------------------------------------
export function createRiver(scene) {
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x3399ff,
    emissive: 0x004466,
    transparent: true,
    opacity: 0.7,
  });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(18, 120), riverMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(-38, -0.08, 0);
  river.receiveShadow = true;
  scene.add(river);
}

export function createBuildings(scene) {
  const positions = [];

  // ---- CENTRAL CASTLE (larger) ----
  // Main keep
  const keep = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 4.5, 5.0),
    new THREE.MeshStandardMaterial({ color: 0xaa9988, roughness: 0.3 }),
  );
  keep.position.set(0, 2.25, 0);
  keep.castShadow = true;
  scene.add(keep);
  positions.push({ x: 0, z: 0 });
  // Keep roof
  const keepRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.6, 1.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x885544 }),
  );
  keepRoof.position.set(0, 4.5, 0);
  keepRoof.castShadow = true;
  scene.add(keepRoof);
  // Towers
  const towerPositions = [
    [-3.2, -3.2],
    [3.2, -3.2],
    [-3.2, 3.2],
    [3.2, 3.2],
    [-4.5, 0],
    [4.5, 0],
    [0, -4.5],
    [0, 4.5],
  ];
  towerPositions.forEach((pos) => {
    const tower = createCastleTower(pos[0], pos[1], 1.2, 5.0);
    scene.add(tower);
    positions.push({ x: pos[0], z: pos[1] });
    // Add banner on top of each tower
    const banner = createMoroccanFlag(pos[0], pos[1], 4.8, 0.9, true);
    scene.add(banner);
    positions.push({ x: pos[0], z: pos[1] });
  });
  // Walls
  const wallSegments = [
    { x: -2.5, z: -3.8, len: 3.0, rot: 0 },
    { x: 2.5, z: -3.8, len: 3.0, rot: 0 },
    { x: -3.8, z: -2.5, len: 3.0, rot: Math.PI / 2 },
    { x: -3.8, z: 2.5, len: 3.0, rot: Math.PI / 2 },
    { x: 3.8, z: -2.5, len: 3.0, rot: Math.PI / 2 },
    { x: 3.8, z: 2.5, len: 3.0, rot: Math.PI / 2 },
    { x: -2.5, z: 3.8, len: 3.0, rot: 0 },
    { x: 2.5, z: 3.8, len: 3.0, rot: 0 },
  ];
  wallSegments.forEach((seg) => {
    const wall = createCastleWall(seg.x, seg.z, seg.len, 0.8, 3.5);
    wall.rotation.y = seg.rot;
    scene.add(wall);
    positions.push({ x: seg.x, z: seg.z });
    // Add banner on some walls
    if (Math.random() < 0.5) {
      const banner = createBannerOnWall(
        seg.x,
        seg.z,
        seg.rot,
        Math.random() < 0.5 ? "moroccan" : "lydex",
      );
      scene.add(banner);
    }
  });

  // Large Moroccan flag on keep roof
  const mainFlag = createMoroccanFlag(0, 0, 5.0, 1.2, true);
  scene.add(mainFlag);
  positions.push({ x: 0, z: 0 });

  // ---- SURROUNDING HOUSES ----
  const houseTypes = [createWoodenHouse, createStoneHouse, createVilla];
  for (let i = 0; i < 100; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 12 + Math.random() * 28;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x, z) < 6) continue; // avoid castle
    const type = houseTypes[randomInt(0, houseTypes.length)];
    const house = type(x, z);
    scene.add(house);
    positions.push({ x, z });
    // Add flag near house
    if (Math.random() < 0.15) {
      const flagType =
        Math.random() < 0.6 ? createMoroccanFlag : createLydexFlag;
      const flag = flagType(x + 0.8, z + 0.8, 0, 0.8);
      scene.add(flag);
      positions.push({ x: x + 0.8, z: z + 0.8 });
    }
  }

  // ---- TREES ----
  for (let i = 0; i < 120; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 15 + Math.random() * 45;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x, z) < 7) continue;
    const tree =
      Math.random() < 0.6 ? createPalmTree(x, z) : createOakTree(x, z);
    scene.add(tree);
    positions.push({ x, z });
  }

  // ---- LAMPS AND PATHWAYS ----
  for (let i = 0; i < 50; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 9 + Math.random() * 22;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x, z) < 6) continue;
    const lamp = createLampPost(x, z);
    scene.add(lamp);
    positions.push({ x, z });
  }

  // Radial pathways from castle
  for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
    for (let r = 4; r < 14; r += 1.5) {
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const path = createPathSegment(x, z);
      scene.add(path);
    }
  }

  return positions;
}

export function createTrees(scene, count) {
  // Not used directly; trees are in createBuildings
}

export function createPlants(scene, count) {
  const plantMat = new THREE.MeshStandardMaterial({ color: 0x6aab5a });
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 6 + Math.random() * 48;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x, z) < 7) continue;
    const plant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.35, 0.5, 4),
      plantMat,
    );
    plant.position.set(x, 0.25, z);
    plant.castShadow = true;
    scene.add(plant);
  }
}
