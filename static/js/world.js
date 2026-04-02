import * as THREE from "three";
import { randomInt, randomRange } from "./utils.js";

const colliders = [];

export function addCollider(x, z, width, height, doorArea = null) {
  colliders.push({ x, z, width, height, doorArea });
}

export function isBlocked(px, pz, radius = 0.4) {
  for (const c of colliders) {
    const dx = Math.abs(px - c.x);
    const dz = Math.abs(pz - c.z);

    if (dx < c.width / 2 + radius && dz < c.height / 2 + radius) {
      if (c.doorArea) {
        const ddx = Math.abs(px - c.doorArea.x);
        const ddz = Math.abs(pz - c.doorArea.z);
        if (ddx <= c.doorArea.width / 2 + 0.2 && ddz <= c.doorArea.depth / 2 + 0.2) {
          return false;
        }
      }
      return true;
    }
  }
  return false;
}

export function findDoorZone(x, z, maxDistance = 1.5) {
  for (const c of colliders) {
    if (!c.doorArea) continue;
    const dx = x - c.doorArea.x;
    const dz = z - c.doorArea.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= maxDistance) return c.doorArea;
  }
  return null;
}

export function createSky(scene) {
  const skyGeo = new THREE.SphereGeometry(300, 32, 15);
  const skyMat = new THREE.MeshBasicMaterial({
    color: 0x87ceeb,
    side: THREE.BackSide,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  scene.userData.sky = sky;

  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.FogExp2(0x87ceeb, 0.002);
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
// Weather Effects System
// ------------------------------------------------------------

let rainParticles = [];
let snowParticles = [];
let weatherType = 'clear'; // 'clear', 'rain', 'snow'

export function setWeather(scene, type) {
  weatherType = type;
  clearWeather(scene);
  if (type === 'rain') createRain(scene);
  if (type === 'snow') createSnow(scene);
}

function clearWeather(scene) {
  rainParticles.forEach(p => scene.remove(p));
  snowParticles.forEach(p => scene.remove(p));
  rainParticles = [];
  snowParticles = [];
}

function createRain(scene) {
  const rainCount = 500;
  const rainGeometry = new THREE.BufferGeometry();
  const positions = new Float32Array(rainCount * 3);
  const velocities = new Float32Array(rainCount * 3);

  for (let i = 0; i < rainCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 200;
    positions[i * 3 + 1] = Math.random() * 50 + 10;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 200;
    velocities[i * 3] = 0;
    velocities[i * 3 + 1] = -Math.random() * 20 - 10;
    velocities[i * 3 + 2] = 0;
  }

  rainGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const rainMaterial = new THREE.PointsMaterial({
    color: 0x87ceeb,
    size: 0.1,
    transparent: true,
    opacity: 0.6
  });
  const rain = new THREE.Points(rainGeometry, rainMaterial);
  scene.add(rain);
  rainParticles.push(rain);
  rain.userData.velocities = velocities;
}

function createSnow(scene) {
  const snowCount = 300;
  const snowGeometry = new THREE.BufferGeometry();
  const positions = new Float32Array(snowCount * 3);
  const velocities = new Float32Array(snowCount * 3);

  for (let i = 0; i < snowCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 200;
    positions[i * 3 + 1] = Math.random() * 30 + 20;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 200;
    velocities[i * 3] = (Math.random() - 0.5) * 2;
    velocities[i * 3 + 1] = -Math.random() * 5 - 2;
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 2;
  }

  snowGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const snowMaterial = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.2,
    transparent: true,
    opacity: 0.8
  });
  const snow = new THREE.Points(snowGeometry, snowMaterial);
  scene.add(snow);
  snowParticles.push(snow);
  snow.userData.velocities = velocities;
}

export function updateWeather(delta) {
  rainParticles.forEach(particle => {
    const positions = particle.geometry.attributes.position.array;
    const velocities = particle.userData.velocities;
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] += velocities[i] * delta;
      positions[i + 1] += velocities[i + 1] * delta;
      positions[i + 2] += velocities[i + 2] * delta;
      if (positions[i + 1] < -0.2) {
        positions[i + 1] = 50;
        positions[i] = (Math.random() - 0.5) * 200;
        positions[i + 2] = (Math.random() - 0.5) * 200;
      }
    }
    particle.geometry.attributes.position.needsUpdate = true;
  });

  snowParticles.forEach(particle => {
    const positions = particle.geometry.attributes.position.array;
    const velocities = particle.userData.velocities;
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] += velocities[i] * delta;
      positions[i + 1] += velocities[i + 1] * delta;
      positions[i + 2] += velocities[i + 2] * delta;
      if (positions[i + 1] < -0.2) {
        positions[i + 1] = 30;
        positions[i] = (Math.random() - 0.5) * 200;
        positions[i + 2] = (Math.random() - 0.5) * 200;
      }
    }
    particle.geometry.attributes.position.needsUpdate = true;
  });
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
// Sign and Panneau System
// ------------------------------------------------------------

function createSign(scene, x, z, text, height = 2.0, fontSize = 24, color = 0xffffff, bgColor = 0x000000) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = `#${bgColor.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  ctx.font = `${fontSize}px Arial`;
  ctx.textAlign = "center";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + fontSize / 3);

  const texture = new THREE.CanvasTexture(canvas);
  const signMat = new THREE.MeshStandardMaterial({ map: texture });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), signMat);
  sign.position.set(x, height, z);
  scene.add(sign);

  // Add pole
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, height, 8),
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b })
  );
  pole.position.set(x, height / 2, z);
  scene.add(pole);
}

function createPanneau(scene, x, z, texts, height = 3.0) {
  const group = new THREE.Group();
  const panneauHeight = 2.0;
  const panneauWidth = 1.5;
  const panneauMat = new THREE.MeshStandardMaterial({ color: 0xdddddd });
  const panneau = new THREE.Mesh(
    new THREE.BoxGeometry(panneauWidth, panneauHeight, 0.1),
    panneauMat
  );
  panneau.position.y = panneauHeight / 2;
  group.add(panneau);

  // Add texts
  texts.forEach((text, index) => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#000000";
    ctx.font = "20px Arial";
    ctx.textAlign = "center";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 7);

    const texture = new THREE.CanvasTexture(canvas);
    const textMat = new THREE.MeshStandardMaterial({ map: texture });
    const textMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.4),
      textMat
    );
    textMesh.position.set(0, panneauHeight - 0.3 - index * 0.5, 0.06);
    group.add(textMesh);
  });

  // Add pole
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, height, 8),
    new THREE.MeshStandardMaterial({ color: 0x666666 })
  );
  pole.position.y = height / 2;
  group.add(pole);

  group.position.set(x, 0, z);
  scene.add(group);
}

function createAdvancedSign(scene, x, z, title, subtitle, height = 2.5) {
  const group = new THREE.Group();

  // Main sign board
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50 });
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 1.5, 0.15),
    boardMat
  );
  board.position.y = height;
  group.add(board);

  // Title text
  const titleCanvas = document.createElement("canvas");
  titleCanvas.width = 512;
  titleCanvas.height = 128;
  const titleCtx = titleCanvas.getContext("2d");
  titleCtx.fillStyle = "#2c3e50";
  titleCtx.fillRect(0, 0, titleCanvas.width, titleCanvas.height);
  titleCtx.fillStyle = "#ffffff";
  titleCtx.font = "bold 36px Arial";
  titleCtx.textAlign = "center";
  titleCtx.fillText(title, titleCanvas.width / 2, titleCanvas.height / 2 + 12);

  const titleTexture = new THREE.CanvasTexture(titleCanvas);
  const titleMat = new THREE.MeshStandardMaterial({ map: titleTexture });
  const titleMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.8),
    titleMat
  );
  titleMesh.position.set(0, height + 0.2, 0.08);
  group.add(titleMesh);

  // Subtitle text
  const subCanvas = document.createElement("canvas");
  subCanvas.width = 512;
  subCanvas.height = 64;
  const subCtx = subCanvas.getContext("2d");
  subCtx.fillStyle = "#2c3e50";
  subCtx.fillRect(0, 0, subCanvas.width, subCanvas.height);
  subCtx.fillStyle = "#f39c12";
  subCtx.font = "24px Arial";
  subCtx.textAlign = "center";
  subCtx.fillText(subtitle, subCanvas.width / 2, subCanvas.height / 2 + 8);

  const subTexture = new THREE.CanvasTexture(subCanvas);
  const subMat = new THREE.MeshStandardMaterial({ map: subTexture });
  const subMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.4),
    subMat
  );
  subMesh.position.set(0, height - 0.2, 0.08);
  group.add(subMesh);

  // Decorative elements
  const deco1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xf39c12 })
  );
  deco1.position.set(-1.1, height, 0);
  group.add(deco1);

  const deco2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xf39c12 })
  );
  deco2.position.set(1.1, height, 0);
  group.add(deco2);

  // Pole
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, height, 8),
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b })
  );
  pole.position.y = height / 2;
  group.add(pole);

  group.position.set(x, 0, z);
  scene.add(group);
}

// ------------------------------------------------------------
// Additional Building Types
// ------------------------------------------------------------

function createModernHouse(x, z) {
  const group = new THREE.Group();
  const width = 2.2, depth = 2.2, height = 3.0;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.3 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x87ceeb });

  // Walls
  const walls = [
    { pos: [0, height/2, -depth/2], size: [width, height, 0.2] },
    { pos: [0, height/2, depth/2], size: [width, height, 0.2] },
    { pos: [-width/2, height/2, 0], size: [0.2, height, depth] },
    { pos: [width/2, height/2, 0], size: [0.2, height, depth] }
  ];

  walls.forEach(wall => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...wall.size), wallMat);
    mesh.position.set(...wall.pos);
    mesh.castShadow = true;
    group.add(mesh);
  });

  // Roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(width * 0.8, height * 0.8, 4), roofMat);
  roof.position.y = height;
  roof.castShadow = true;
  group.add(roof);

  // Windows
  const windows = [
    { pos: [-width/4, height/2, -depth/2 + 0.11], size: [0.6, 0.8, 0.02] },
    { pos: [width/4, height/2, -depth/2 + 0.11], size: [0.6, 0.8, 0.02] },
    { pos: [0, height/2, depth/2 - 0.11], size: [0.8, 0.8, 0.02] }
  ];

  windows.forEach(win => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...win.size), windowMat);
    mesh.position.set(...win.pos);
    group.add(mesh);
  });

  // Door
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.1), doorMat);
  door.position.set(0, 0.9, -depth/2 + 0.06);
  group.add(door);

  group.position.set(x, 0, z);
  return group;
}

function createVilla(x, z) {
  const group = new THREE.Group();
  const width = 3.0, depth = 2.5, height = 3.5;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5f5dc });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b0000 });

  // Main building
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.y = height / 2;
  body.castShadow = true;
  group.add(body);

  // Flat roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.3, depth + 0.5), roofMat);
  roof.position.y = height + 0.15;
  roof.castShadow = true;
  group.add(roof);

  // Balcony
  const balconyMat = new THREE.MeshStandardMaterial({ color: 0x696969 });
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(width - 0.5, 0.1, depth - 0.5), balconyMat);
  balcony.position.y = height - 0.5;
  group.add(balcony);

  // Pillars
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const pillars = [
    [-width/3, height/2, -depth/3],
    [width/3, height/2, -depth/3],
    [-width/3, height/2, depth/3],
    [width/3, height/2, depth/3]
  ];

  pillars.forEach(pos => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, height, 8), pillarMat);
    pillar.position.set(...pos);
    pillar.castShadow = true;
    group.add(pillar);
  });

  // Door
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x654321 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.1), doorMat);
  door.position.set(0, 1.0, -depth/2 + 0.06);
  group.add(door);

  group.position.set(x, 0, z);
  return group;
}

function createSkyscraper(x, z) {
  const group = new THREE.Group();
  const width = 4.0, depth = 4.0, height = 15.0;
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x87ceeb, transparent: true, opacity: 0.7 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x333333 });

  // Main structure
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), glassMat);
  body.position.y = height / 2;
  body.castShadow = true;
  group.add(body);

  // Frame lines
  const frameWidth = 0.1;
  for (let i = 0; i <= 10; i++) {
    const y = i * (height / 10);
    // Horizontal
    const hFrame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, frameWidth, frameWidth), frameMat);
    hFrame.position.set(0, y, -depth/2 - frameWidth/2);
    group.add(hFrame);
    const hFrame2 = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, frameWidth, frameWidth), frameMat);
    hFrame2.position.set(0, y, depth/2 + frameWidth/2);
    group.add(hFrame2);

    // Vertical
    const vFrame = new THREE.Mesh(new THREE.BoxGeometry(frameWidth, height + 0.2, frameWidth), frameMat);
    vFrame.position.set(-width/2 - frameWidth/2, height/2, 0);
    group.add(vFrame);
    const vFrame2 = new THREE.Mesh(new THREE.BoxGeometry(frameWidth, height + 0.2, frameWidth), frameMat);
    vFrame2.position.set(width/2 + frameWidth/2, height/2, 0);
    group.add(vFrame2);
  }

  // Antenna
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), frameMat);
  antenna.position.y = height + 1.0;
  group.add(antenna);

  group.position.set(x, 0, z);
  return group;
}

function createShop(x, z) {
  const group = new THREE.Group();
  const width = 2.5, depth = 2.0, height = 2.8;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xffebcd });
  const signMat = new THREE.MeshStandardMaterial({ color: 0xff4500 });

  // Building
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.y = height / 2;
  body.castShadow = true;
  group.add(body);

  // Large window
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x87ceeb });
  const window = new THREE.Mesh(new THREE.BoxGeometry(width - 0.5, height - 0.5, 0.1), windowMat);
  window.position.set(0, height/2, depth/2 + 0.06);
  group.add(window);

  // Sign
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.4, 0.1), signMat);
  sign.position.set(0, height + 0.2, depth/2 + 0.06);
  group.add(sign);

  // Door
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.8, 0.1), doorMat);
  door.position.set(-0.7, 0.9, depth/2 + 0.06);
  group.add(door);

  group.position.set(x, 0, z);
  return group;
}

function createFactory(x, z) {
  const group = new THREE.Group();
  const width = 5.0, depth = 4.0, height = 4.0;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x708090 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2f4f4f });

  // Main building
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.y = height / 2;
  body.castShadow = true;
  group.add(body);

  // Sloped roof
  const roofGeo = new THREE.BufferGeometry();
  const roofVertices = new Float32Array([
    -width/2, height, -depth/2,
    width/2, height, -depth/2,
    -width/2, height, depth/2,
    width/2, height, depth/2,
    0, height + 1.0, 0,
  ]);
  const roofIndices = [
    0, 1, 4,
    1, 3, 4,
    3, 2, 4,
    2, 0, 4,
  ];
  roofGeo.setAttribute("position", new THREE.BufferAttribute(roofVertices, 3));
  roofGeo.setIndex(roofIndices);
  roofGeo.computeVertexNormals();
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = true;
  group.add(roof);

  // Chimney
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2.0, 8), wallMat);
  chimney.position.set(width/3, height + 1.0, -depth/3);
  chimney.castShadow = true;
  group.add(chimney);

  // Door
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x654321 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.1), doorMat);
  door.position.set(0, 1.1, -depth/2 + 0.06);
  group.add(door);

  group.position.set(x, 0, z);
  return group;
}

function createTower(x, z) {
  const group = new THREE.Group();
  const radius = 1.5, height = 8.0;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x8b7355 });

  // Main tower
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.2, height, 16), wallMat);
  tower.position.y = height / 2;
  tower.castShadow = true;
  group.add(tower);

  // Windows
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x000000 });
  for (let i = 0; i < 6; i++) {
    const y = 0.8 + i * 1.0;
    for (let j = 0; j < 4; j++) {
      const angle = (j / 4) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const window = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.1), windowMat);
      window.position.set(x, y, z);
      window.lookAt(0, y, 0);
      group.add(window);
    }
  }

  // Door
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x654321 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.8, 0.1), doorMat);
  door.position.set(0, 0.9, radius + 0.06);
  group.add(door);

  group.position.set(x, 0, z);
  return group;
}

// ------------------------------------------------------------
// House types (scaled up)
// ------------------------------------------------------------
function createWoodenHouse(x, z) {
  const group = new THREE.Group();
  const width = 1.8,
    depth = 1.8,
    height = 3.0;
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

  const doorMat = new THREE.MeshStandardMaterial({ color: 0x6f4e37 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.15), doorMat);
  door.position.set(0, 0.9, depth / 2 + 0.08);
  group.add(door);

  // Add door frame
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x402811 });
  const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.0, 0.15), frameMat);
  leftFrame.position.set(-0.35, 1.0, depth / 2 + 0.08);
  group.add(leftFrame);
  const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.0, 0.15), frameMat);
  rightFrame.position.set(0.35, 1.0, depth / 2 + 0.08);
  group.add(rightFrame);
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.15), frameMat);
  topFrame.position.set(0, 1.9, depth / 2 + 0.08);
  group.add(topFrame);

  const windowMat = new THREE.MeshStandardMaterial({ color: 0x87ceeb });
  const windowMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.8, 0.1),
    windowMat,
  );
  windowMesh.position.set(0.6, 1.5, depth / 2 + 0.05);
  group.add(windowMesh);

  group.position.set(x, 0, z);
  return group;
}

function createStoneHouse(x, z) {
  const group = new THREE.Group();
  const width = 2.0,
    depth = 2.0,
    height = 2.6;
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

  const doorMat = new THREE.MeshStandardMaterial({ color: 0x6f4e37 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.3, 0.1), doorMat);
  door.position.set(0, 0.65, depth / 2 + 0.06);
  group.add(door);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b2b1e });
  const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.1), frameMat);
  leftFrame.position.set(-0.38, 0.75, depth / 2 + 0.06);
  group.add(leftFrame);
  const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.1), frameMat);
  rightFrame.position.set(0.38, 0.75, depth / 2 + 0.06);
  group.add(rightFrame);
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.1), frameMat);
  topFrame.position.set(0, 1.4, depth / 2 + 0.06);
  group.add(topFrame);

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
  addCollider(0, 0, 5.0, 5.0, { x: 0, z: -3.0, width: 3.0, depth: 2.0 });
  // Add castle gate visuals
  const gate = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 2.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x332211 }),
  );
  gate.position.set(0, 1.2, -2.5);
  scene.add(gate);

  // Keep roof
  const keepRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.6, 1.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x885544 }),
  );
  keepRoof.position.set(0, 4.5, 0);
  keepRoof.castShadow = true;
  scene.add(keepRoof);
  addCollider(0, 0, 5.0, 5.0, { x: 0, z: -2.2, width: 2.2, depth: 2.2 });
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
    addCollider(pos[0], pos[1], 2.4, 2.4);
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
    addCollider(seg.x, seg.z, seg.len, 0.8);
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

  // ---- SURROUNDING BUILDINGS ----
  const buildingTypes = [createWoodenHouse, createStoneHouse, createVilla, createModernHouse, createShop, createFactory, createTower];
  for (let i = 0; i < 150; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 12 + Math.random() * 35;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x, z) < 8) continue; // avoid castle
    const type = buildingTypes[randomInt(0, buildingTypes.length)];
    const building = type(x, z);
    scene.add(building);
    positions.push({ x, z });
    // Larger door area for better entry/exit
    addCollider(x, z, 3.0, 3.0, { x: x, z: z + 1.2, width: 1.6, depth: 3.0 });

    // Add lamp next to building door for effect
    const lamp = createLampPost(x + 1.5, z + 0.8);
    scene.add(lamp);
    positions.push({ x: x + 1.5, z: z + 0.8 });

    // Add flag or sign near building
    if (Math.random() < 0.2) {
      if (Math.random() < 0.5) {
        const flagType = Math.random() < 0.6 ? createMoroccanFlag : createLydexFlag;
        const flag = flagType(x + 1.0, z + 1.0, 0, 0.8);
        scene.add(flag);
        positions.push({ x: x + 1.0, z: z + 1.0 });
      } else {
        createSign(scene, x + 1.2, z - 1.0, "Welcome", 2.0, 20, 0xffffff, 0x000000);
      }
    }
  }

  // ---- SPECIAL SIGNS AND PANNEAUX ----
  createPanneau(scene, 10, 10, ["Lydex de Rabat", "Innovation Hub"], 3.0);
  createPanneau(scene, -15, 15, ["Developed by", "Ahmed BOURAMDANE"], 3.0);
  createPanneau(scene, 20, -20, ["Inventions", "2026"], 3.0);
  createAdvancedSign(scene, 0, 25, "LYDEX CITY", "Zombie Survival Zone");
  createAdvancedSign(scene, -25, 0, "Welcome", "To the Apocalypse");
  createSign(scene, 15, 15, "Safe Zone", 2.5, 24, 0x00ff00, 0x000000);
  createSign(scene, -10, -20, "Danger Ahead", 2.5, 24, 0xff0000, 0x000000);
  createSign(scene, 25, -10, "Shop Here", 2.5, 24, 0xffff00, 0x000000);
  createSign(scene, -30, 30, "Research Lab", 2.5, 20, 0x0000ff, 0xffffff);
  createSign(scene, 35, 5, "Hospital", 2.5, 22, 0xff00ff, 0x000000);
  createSign(scene, 5, -35, "Police Station", 2.5, 18, 0x00ffff, 0x000000);

  // ---- SKYSCRAPERS ----
  for (let i = 0; i < 5; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 30 + Math.random() * 20;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const skyscraper = createSkyscraper(x, z);
    scene.add(skyscraper);
    positions.push({ x, z });
    addCollider(x, z, 4.5, 4.5);
  }

  // ---- ADDITIONAL FEATURES ----
  // Add fountains
  for (let i = 0; i < 3; i++) {
    const pos = generateRandomPosition(8, 25, 6);
    const fountain = createFountain(pos.x, pos.z);
    scene.add(fountain);
    positions.push({ x: pos.x, z: pos.z });
  }

  // Add benches
  for (let i = 0; i < 8; i++) {
    const pos = generateRandomPosition(10, 30, 6);
    const bench = createBench(pos.x, pos.z);
    scene.add(bench);
    positions.push({ x: pos.x, z: pos.z });
  }

  // Add statues
  for (let i = 0; i < 4; i++) {
    const pos = generateRandomPosition(12, 28, 6);
    const statue = createStatue(pos.x, pos.z);
    scene.add(statue);
    positions.push({ x: pos.x, z: pos.z });
  }

  // Add rocks and bushes for variety
  for (let i = 0; i < 20; i++) {
    const pos = generateRandomPosition(5, 40, 6);
    if (Math.random() < 0.6) {
      const rock = createRock(pos.x, pos.z);
      scene.add(rock);
    } else {
      const bush = createBush(pos.x, pos.z);
      scene.add(bush);
    }
    positions.push({ x: pos.x, z: pos.z });
  }

  // Add flowers
  for (let i = 0; i < 30; i++) {
    const pos = generateRandomPosition(6, 45, 6);
    const flower = createFlower(pos.x, pos.z);
    scene.add(flower);
    positions.push({ x: pos.x, z: pos.z });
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

// ------------------------------------------------------------
// Additional Tree and Plant Types
// ------------------------------------------------------------

function createPineTree(x, z) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
  const leavesMat = new THREE.MeshStandardMaterial({ color: 0x0f5f0f });

  // Trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 3.0, 8), trunkMat);
  trunk.position.y = 1.5;
  trunk.castShadow = true;
  group.add(trunk);

  // Leaves
  const leaves1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.0, 8), leavesMat);
  leaves1.position.y = 3.0;
  leaves1.castShadow = true;
  group.add(leaves1);

  const leaves2 = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.5, 8), leavesMat);
  leaves2.position.y = 4.0;
  leaves2.castShadow = true;
  group.add(leaves2);

  const leaves3 = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.0, 8), leavesMat);
  leaves3.position.y = 4.8;
  leaves3.castShadow = true;
  group.add(leaves3);

  group.position.set(x, 0, z);
  return group;
}

function createBirchTree(x, z) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0xf5f5dc });
  const leavesMat = new THREE.MeshStandardMaterial({ color: 0x90ee90 });

  // Trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 4.0, 8), trunkMat);
  trunk.position.y = 2.0;
  trunk.castShadow = true;
  group.add(trunk);

  // Leaves
  const leaves = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 8), leavesMat);
  leaves.position.y = 4.5;
  leaves.castShadow = true;
  group.add(leaves);

  group.position.set(x, 0, z);
  return group;
}

function createCactus(x, z) {
  const group = new THREE.Group();
  const cactusMat = new THREE.MeshStandardMaterial({ color: 0x228b22 });

  // Main body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 2.0, 8), cactusMat);
  body.position.y = 1.0;
  body.castShadow = true;
  group.add(body);

  // Arms
  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 1.0, 6), cactusMat);
  arm1.position.set(0.5, 1.5, 0);
  arm1.rotation.z = Math.PI / 4;
  arm1.castShadow = true;
  group.add(arm1);

  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.8, 6), cactusMat);
  arm2.position.set(-0.4, 1.8, 0);
  arm2.rotation.z = -Math.PI / 6;
  arm2.castShadow = true;
  group.add(arm2);

  group.position.set(x, 0, z);
  return group;
}

function createFlower(x, z) {
  const group = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x228b22 });
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xff69b4 });

  // Stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), stemMat);
  stem.position.y = 0.4;
  group.add(stem);

  // Petals
  for (let i = 0; i < 5; i++) {
    const petal = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), petalMat);
    petal.position.y = 0.8;
    petal.rotation.y = (i / 5) * Math.PI * 2;
    petal.position.x = Math.cos((i / 5) * Math.PI * 2) * 0.15;
    petal.position.z = Math.sin((i / 5) * Math.PI * 2) * 0.15;
    group.add(petal);
  }

  // Center
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffff00 }));
  center.position.y = 0.8;
  group.add(center);

  group.position.set(x, 0, z);
  return group;
}

function createBush(x, z) {
  const group = new THREE.Group();
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x32cd32 });

  // Multiple spheres for bush
  const spheres = [
    { pos: [0, 0.3, 0], size: 0.6 },
    { pos: [0.4, 0.3, 0], size: 0.4 },
    { pos: [-0.3, 0.3, 0.3], size: 0.5 },
    { pos: [0, 0.5, 0.3], size: 0.4 },
    { pos: [0.2, 0.4, -0.3], size: 0.45 }
  ];

  spheres.forEach(sphere => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(sphere.size, 8, 6), bushMat);
    mesh.position.set(...sphere.pos);
    mesh.castShadow = true;
    group.add(mesh);
  });

  group.position.set(x, 0, z);
  return group;
}

function createRock(x, z) {
  const group = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x696969, roughness: 0.9 });

  // Irregular rock shape
  const rock1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), rockMat);
  rock1.position.set(0, 0.4, 0);
  rock1.rotation.set(Math.random(), Math.random(), Math.random());
  rock1.castShadow = true;
  group.add(rock1);

  const rock2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), rockMat);
  rock2.position.set(0.3, 0.2, 0.2);
  rock2.rotation.set(Math.random(), Math.random(), Math.random());
  rock2.castShadow = true;
  group.add(rock2);

  group.position.set(x, 0, z);
  return group;
}

function createFountain(x, z) {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x708090 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x4682b4, transparent: true, opacity: 0.7 });

  // Base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.5, 16), stoneMat);
  base.position.y = 0.25;
  base.castShadow = true;
  group.add(base);

  // Pillar
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 2.0, 12), stoneMat);
  pillar.position.y = 1.0;
  pillar.castShadow = true;
  group.add(pillar);

  // Bowl
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.0, 0.3, 16), stoneMat);
  bowl.position.y = 2.0;
  bowl.castShadow = true;
  group.add(bowl);

  // Water
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.9, 0.2, 16), waterMat);
  water.position.y = 2.05;
  group.add(water);

  // Jets (simple cylinders)
  for (let i = 0; i < 4; i++) {
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.02, 0.5, 6), waterMat);
    jet.position.set(Math.cos((i / 4) * Math.PI * 2) * 0.8, 2.3, Math.sin((i / 4) * Math.PI * 2) * 0.8);
    group.add(jet);
  }

  group.position.set(x, 0, z);
  return group;
}

function createBench(x, z) {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 });

  // Seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.6), woodMat);
  seat.position.y = 0.5;
  seat.castShadow = true;
  group.add(seat);

  // Legs
  const legPositions = [
    [-0.9, 0.25, -0.25],
    [0.9, 0.25, -0.25],
    [-0.9, 0.25, 0.25],
    [0.9, 0.25, 0.25]
  ];

  legPositions.forEach(pos => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), woodMat);
    leg.position.set(...pos);
    leg.castShadow = true;
    group.add(leg);
  });

  // Backrest
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.8, 0.1), woodMat);
  backrest.position.set(0, 0.9, -0.25);
  backrest.castShadow = true;
  group.add(backrest);

  group.position.set(x, 0, z);
  return group;
}

function createStatue(x, z) {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd3d3d3 });

  // Pedestal
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 0.5, 12), stoneMat);
  pedestal.position.y = 0.25;
  pedestal.castShadow = true;
  group.add(pedestal);

  // Figure (simplified)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 1.5, 8), stoneMat);
  body.position.y = 1.0;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), stoneMat);
  head.position.y = 1.8;
  head.castShadow = true;
  group.add(head);

  group.position.set(x, 0, z);
  return group;
}

// ------------------------------------------------------------
// Utility Functions for World Generation
// ------------------------------------------------------------

function generateRandomPosition(minRadius, maxRadius, avoidRadius = 0) {
  let x, z;
  do {
    const angle = Math.random() * Math.PI * 2;
    const radius = minRadius + Math.random() * (maxRadius - minRadius);
    x = Math.cos(angle) * radius;
    z = Math.sin(angle) * radius;
  } while (Math.hypot(x, z) < avoidRadius);
  return { x, z };
}

function addRandomVariation(baseValue, variation) {
  return baseValue + (Math.random() - 0.5) * variation * 2;
}

function createRandomColor(baseColor, variation = 0.1) {
  const color = new THREE.Color(baseColor);
  color.r += (Math.random() - 0.5) * variation;
  color.g += (Math.random() - 0.5) * variation;
  color.b += (Math.random() - 0.5) * variation;
  return color.getHex();
}

function createProceduralTexture(type, width = 256, height = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (type === "brick") {
    ctx.fillStyle = "#8B4513";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#A0522D";
    for (let y = 0; y < height; y += 20) {
      for (let x = 0; x < width; x += 40) {
        ctx.fillRect(x, y, 38, 18);
      }
      for (let x = -20; x < width; x += 40) {
        ctx.fillRect(x, y + 10, 38, 18);
      }
    }
  } else if (type === "stone") {
    ctx.fillStyle = "#696969";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#808080";
    for (let i = 0; i < 50; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const size = 5 + Math.random() * 10;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

// ------------------------------------------------------------
// Advanced Lighting Effects
// ------------------------------------------------------------

function createVolumetricLight(scene, x, y, z, color = 0xffffff, intensity = 1.0) {
  const light = new THREE.PointLight(color, intensity, 20);
  light.position.set(x, y, z);
  light.castShadow = true;
  light.shadow.mapSize.width = 512;
  light.shadow.mapSize.height = 512;
  scene.add(light);

  // Add a simple glow effect
  const glowGeometry = new THREE.SphereGeometry(0.5, 16, 16);
  const glowMaterial = new THREE.MeshBasicMaterial({
    color: color,
    transparent: true,
    opacity: 0.1
  });
  const glow = new THREE.Mesh(glowGeometry, glowMaterial);
  glow.position.copy(light.position);
  scene.add(glow);

  return { light, glow };
}

function createGodRays(scene, light) {
  // Simplified god rays effect
  const rayCount = 8;
  const rayLength = 10;
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.05
  });

  for (let i = 0; i < rayCount; i++) {
    const angle = (i / rayCount) * Math.PI * 2;
    const ray = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, rayLength),
      rayMat
    );
    ray.position.set(
      light.position.x + Math.cos(angle) * rayLength / 2,
      light.position.y,
      light.position.z + Math.sin(angle) * rayLength / 2
    );
    ray.rotation.y = angle;
    scene.add(ray);
  }
}

// ------------------------------------------------------------
// Particle Effects System
// ------------------------------------------------------------

class ParticleSystem {
  constructor(scene, count, material) {
    this.scene = scene;
    this.count = count;
    this.geometry = new THREE.BufferGeometry();
    this.positions = new Float32Array(count * 3);
    this.velocities = new Float32Array(count * 3);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.points = new THREE.Points(this.geometry, material);
    scene.add(this.points);
  }

  update(delta) {
    const positions = this.geometry.attributes.position.array;
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      positions[i3] += this.velocities[i3] * delta;
      positions[i3 + 1] += this.velocities[i3 + 1] * delta;
      positions[i3 + 2] += this.velocities[i3 + 2] * delta;
    }
    this.geometry.attributes.position.needsUpdate = true;
  }

  setParticle(i, x, y, z, vx, vy, vz) {
    const i3 = i * 3;
    this.positions[i3] = x;
    this.positions[i3 + 1] = y;
    this.positions[i3 + 2] = z;
    this.velocities[i3] = vx;
    this.velocities[i3 + 1] = vy;
    this.velocities[i3 + 2] = vz;
  }
}

function createFireflies(scene, count = 20) {
  const fireflyMat = new THREE.PointsMaterial({
    color: 0xffff00,
    size: 0.05,
    transparent: true,
    opacity: 0.8
  });
  const fireflies = new ParticleSystem(scene, count, fireflyMat);

  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 50;
    const z = (Math.random() - 0.5) * 50;
    const y = 1 + Math.random() * 3;
    fireflies.setParticle(i, x, y, z, (Math.random() - 0.5) * 0.5, Math.random() * 0.2, (Math.random() - 0.5) * 0.5);
  }

  return fireflies;
}

function createDustParticles(scene, count = 100) {
  const dustMat = new THREE.PointsMaterial({
    color: 0xcccccc,
    size: 0.02,
    transparent: true,
    opacity: 0.3
  });
  const dust = new ParticleSystem(scene, count, dustMat);

  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 100;
    const z = (Math.random() - 0.5) * 100;
    const y = Math.random() * 5;
    dust.setParticle(i, x, y, z, (Math.random() - 0.5) * 0.1, Math.random() * 0.05, (Math.random() - 0.5) * 0.1);
  }

  return dust;
}

// ------------------------------------------------------------
// Sound and Audio Effects (placeholders)
// ------------------------------------------------------------

function playAmbientSound(type) {
  // Placeholder for ambient sounds
  console.log(`Playing ambient sound: ${type}`);
}

function playEffectSound(type) {
  // Placeholder for effect sounds
  console.log(`Playing effect sound: ${type}`);
}

// ------------------------------------------------------------
// Performance Optimization Functions
// ------------------------------------------------------------

function createLODObject(scene, highDetail, mediumDetail, lowDetail, distances = [10, 50]) {
  const lod = new THREE.LOD();
  lod.addLevel(highDetail, 0);
  lod.addLevel(mediumDetail, distances[0]);
  lod.addLevel(lowDetail, distances[1]);
  scene.add(lod);
  return lod;
}

function optimizeGeometry(geometry) {
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createInstancedMesh(scene, geometry, material, count, positions) {
  const instancedMesh = new THREE.InstancedMesh(geometry, material, count);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    matrix.setPosition(positions[i].x, positions[i].y, positions[i].z);
    instancedMesh.setMatrixAt(i, matrix);
  }
  scene.add(instancedMesh);
  return instancedMesh;
}

// ------------------------------------------------------------
// Advanced Material Functions
// ------------------------------------------------------------

function createPBRMaterial(baseColor, metalness = 0.0, roughness = 0.5, normalMap = null) {
  const material = new THREE.MeshStandardMaterial({
    color: baseColor,
    metalness: metalness,
    roughness: roughness
  });
  if (normalMap) {
    material.normalMap = normalMap;
  }
  return material;
}

function createEmissiveMaterial(baseColor, emissiveColor, emissiveIntensity = 1.0) {
  return new THREE.MeshStandardMaterial({
    color: baseColor,
    emissive: emissiveColor,
    emissiveIntensity: emissiveIntensity
  });
}

function createGlassMaterial(color = 0xffffff, opacity = 0.3) {
  return new THREE.MeshPhysicalMaterial({
    color: color,
    transparent: true,
    opacity: opacity,
    transmission: 0.9,
    thickness: 0.1,
    ior: 1.5,
    reflectivity: 0.5
  });
}

// ------------------------------------------------------------
// Animation and Movement Functions
// ------------------------------------------------------------

function animateObject(object, animationType, duration = 1000) {
  const startTime = Date.now();
  const startPosition = object.position.clone();
  const startRotation = object.rotation.clone();

  function animate() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / duration, 1);

    if (animationType === "bounce") {
      object.position.y = startPosition.y + Math.sin(progress * Math.PI) * 0.5;
    } else if (animationType === "rotate") {
      object.rotation.y = startRotation.y + progress * Math.PI * 2;
    } else if (animationType === "scale") {
      const scale = 1 + Math.sin(progress * Math.PI) * 0.2;
      object.scale.set(scale, scale, scale);
    }

    if (progress < 1) {
      requestAnimationFrame(animate);
    }
  }

  animate();
}

function createMovingObject(scene, geometry, material, path, speed = 1.0) {
  const object = new THREE.Mesh(geometry, material);
  scene.add(object);
  let pathIndex = 0;

  function move() {
    if (pathIndex < path.length - 1) {
      const current = path[pathIndex];
      const next = path[pathIndex + 1];
      const direction = new THREE.Vector3().subVectors(next, current).normalize();
      object.position.add(direction.multiplyScalar(speed * 0.016)); // Assuming 60fps

      if (object.position.distanceTo(next) < 0.1) {
        pathIndex++;
      }
    } else {
      pathIndex = 0;
      object.position.copy(path[0]);
    }

    requestAnimationFrame(move);
  }

  move();
  return object;
}

// ------------------------------------------------------------
// AI and Pathfinding (simplified)
// ------------------------------------------------------------

function findPath(start, end, obstacles) {
  // Simplified A* pathfinding placeholder
  const path = [start];
  const direction = new THREE.Vector3().subVectors(end, start).normalize();
  const distance = start.distanceTo(end);
  const steps = Math.ceil(distance / 1.0);

  for (let i = 1; i <= steps; i++) {
    const point = start.clone().add(direction.clone().multiplyScalar(i * 1.0));
    // Check for obstacles (simplified)
    let blocked = false;
    for (const obstacle of obstacles) {
      if (point.distanceTo(obstacle) < 1.0) {
        blocked = true;
        break;
      }
    }
    if (!blocked) {
      path.push(point);
    }
  }

  path.push(end);
  return path;
}

function createNPC(scene, x, z, behavior = "wander") {
  const npcGroup = new THREE.Group();

  // Body
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.4, 1.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x8b4513 })
  );
  body.position.y = 0.75;
  body.castShadow = true;
  npcGroup.add(body);

  // Head
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xf5deb3 })
  );
  head.position.y = 1.5;
  head.castShadow = true;
  npcGroup.add(head);

  npcGroup.position.set(x, 0, z);
  scene.add(npcGroup);

  // Simple AI behavior
  let targetX = x + (Math.random() - 0.5) * 10;
  let targetZ = z + (Math.random() - 0.5) * 10;

  function updateAI() {
    const direction = new THREE.Vector3(targetX - npcGroup.position.x, 0, targetZ - npcGroup.position.z).normalize();
    npcGroup.position.x += direction.x * 0.02;
    npcGroup.position.z += direction.z * 0.02;
    npcGroup.rotation.y = Math.atan2(direction.x, direction.z);

    if (npcGroup.position.distanceTo(new THREE.Vector3(targetX, 0, targetZ)) < 0.5) {
      targetX = x + (Math.random() - 0.5) * 10;
      targetZ = z + (Math.random() - 0.5) * 10;
    }

    requestAnimationFrame(updateAI);
  }

  updateAI();

  return npcGroup;
}

// ------------------------------------------------------------
// World Generation Utilities
// ------------------------------------------------------------

function generateBiome(x, z, biomeType) {
  const biomeData = {
    forest: { treeDensity: 0.8, plantDensity: 0.6, color: 0x228b22 },
    desert: { treeDensity: 0.1, plantDensity: 0.2, color: 0xf4a460 },
    mountain: { treeDensity: 0.3, plantDensity: 0.3, color: 0x8b7355 },
    city: { treeDensity: 0.2, plantDensity: 0.1, color: 0x696969 }
  };

  return biomeData[biomeType] || biomeData.forest;
}

function createBiomeMarker(scene, x, z, biomeType) {
  const colors = {
    forest: 0x228b22,
    desert: 0xf4a460,
    mountain: 0x8b7355,
    city: 0x696969
  };

  const marker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.1, 8),
    new THREE.MeshStandardMaterial({ color: colors[biomeType] || 0xffffff })
  );
  marker.position.set(x, 0.05, z);
  scene.add(marker);
}

function createWorldBoundary(scene, radius) {
  const boundaryMat = new THREE.MeshBasicMaterial({
    color: 0xff0000,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide
  });
  const boundary = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.5, radius + 0.5, 64),
    boundaryMat
  );
  boundary.rotation.x = -Math.PI / 2;
  boundary.position.y = 0.01;
  scene.add(boundary);
}

function createHeightMap(scene, width, height, scale = 1.0) {
  const geometry = new THREE.PlaneGeometry(width, height, 64, 64);
  const vertices = geometry.attributes.position.array;

  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i];
    const z = vertices[i + 2];
    vertices[i + 1] = Math.sin(x * 0.1) * Math.cos(z * 0.1) * scale;
  }

  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    color: 0x8b7355,
    wireframe: false
  });

  const terrain = new THREE.Mesh(geometry, material);
  terrain.rotation.x = -Math.PI / 2;
  terrain.receiveShadow = true;
  scene.add(terrain);

  return terrain;
}

// ------------------------------------------------------------
// Debug and Development Tools
// ------------------------------------------------------------

function createDebugGrid(scene, size = 100, divisions = 100) {
  const grid = new THREE.GridHelper(size, divisions, 0x00ff00, 0x008800);
  scene.add(grid);
  return grid;
}

function createCoordinateAxes(scene, size = 5) {
  const axes = new THREE.AxesHelper(size);
  scene.add(axes);
  return axes;
}

function logWorldStats(scene) {
  const stats = {
    meshes: 0,
    vertices: 0,
    triangles: 0,
    materials: 0
  };

  scene.traverse((object) => {
    if (object.isMesh) {
      stats.meshes++;
      if (object.geometry) {
        stats.vertices += object.geometry.attributes.position.count;
        if (object.geometry.index) {
          stats.triangles += object.geometry.index.count / 3;
        } else {
          stats.triangles += object.geometry.attributes.position.count / 3;
        }
      }
      if (object.material) {
        stats.materials++;
      }
    }
  });

  console.log("World Statistics:", stats);
  return stats;
}

function createPerformanceMonitor() {
  const stats = {
    fps: 0,
    frameTime: 0,
    memory: 0
  };

  let lastTime = performance.now();
  let frameCount = 0;

  function update() {
    frameCount++;
    const currentTime = performance.now();
    if (currentTime - lastTime >= 1000) {
      stats.fps = frameCount;
      stats.frameTime = (currentTime - lastTime) / frameCount;
      frameCount = 0;
      lastTime = currentTime;
    }

    if (performance.memory) {
      stats.memory = performance.memory.usedJSHeapSize / 1048576; // MB
    }

    requestAnimationFrame(update);
  }

  update();
  return stats;
}

// ------------------------------------------------------------
// Export Additional Functions
// ------------------------------------------------------------

export {
  createPineTree,
  createBirchTree,
  createCactus,
  createFlower,
  createBush,
  createRock,
  createFountain,
  createBench,
  createStatue,
  generateRandomPosition,
  addRandomVariation,
  createRandomColor,
  createProceduralTexture,
  createVolumetricLight,
  createGodRays,
  ParticleSystem,
  createFireflies,
  createDustParticles,
  playAmbientSound,
  playEffectSound,
  createLODObject,
  optimizeGeometry,
  createInstancedMesh,
  createPBRMaterial,
  createEmissiveMaterial,
  createGlassMaterial,
  animateObject,
  createMovingObject,
  findPath,
  createNPC,
  generateBiome,
  createBiomeMarker,
  createWorldBoundary,
  createHeightMap,
  createDebugGrid,
  createCoordinateAxes,
  logWorldStats,
  createPerformanceMonitor
};
