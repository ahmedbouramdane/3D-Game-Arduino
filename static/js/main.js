import * as THREE from "three";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import {
  createSky,
  createGround,
  createRiver,
  createTrees,
  createPlants,
  createBuildings,
} from "./world.js";
import { Zombie } from "./zombies.js";
import { Player } from "./player.js";
import { setBuildingPositions, updateUI, setupMinimap } from "./ui.js";

// Setup scene
const scene = new THREE.Scene();
createSky(scene);
createGround(scene);
createRiver(scene);
createTrees(scene, 30); // fewer trees for performance
createPlants(scene, 50);
const buildingPositions = createBuildings(scene);
setBuildingPositions(buildingPositions);

// Camera
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000,
);
camera.position.set(0, 2, 0);
camera.rotation.order = "YXZ";
console.log("Camera position:", camera.position);

// Renderers
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = "absolute";
labelRenderer.domElement.style.top = "0px";
labelRenderer.domElement.style.left = "0px";
labelRenderer.domElement.style.pointerEvents = "none";
document.body.appendChild(labelRenderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0x404060);
scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xfff5e6, 1.2);
dirLight.position.set(10, 20, 5);
dirLight.castShadow = true;
dirLight.receiveShadow = true;
dirLight.shadow.mapSize.width = 1024;
dirLight.shadow.mapSize.height = 1024;
scene.add(dirLight);
const fillLight = new THREE.PointLight(0x4466cc, 0.5);
fillLight.position.set(-5, 10, -5);
scene.add(fillLight);

// Spawn zombies
let zombies = [];
function spawnInitialZombies() {
  for (let i = 0; i < 6; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 20 + Math.random() * 15;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const zombie = new Zombie(scene, x, z);
    zombies.push(zombie);
  }
}
spawnInitialZombies();

// Socket
const socket = io();
socket.on("connect", () => {
  document.getElementById("joystick-status").innerHTML =
    "🕹️ Joystick: Connected";
  document.getElementById("debug-panel").innerHTML =
    "📡 Connected. Move joystick to turn & walk.";
});

// Audio
const gunshotAudio = new Audio(
  "https://www.soundjay.com/misc/sounds/gun-shot-01.mp3",
);
const zombieHitAudio = new Audio(
  "https://www.soundjay.com/misc/sounds/hit-01.mp3",
);
const bgMusic = new Audio(
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
);
bgMusic.loop = true;
bgMusic.volume = 0.3;
document.body.addEventListener("click", () => {
  if (bgMusic.paused) bgMusic.play();
});

const soundVol = document.getElementById("sound-volume");
const musicVol = document.getElementById("music-volume");
soundVol.addEventListener("input", () => {
  gunshotAudio.volume = soundVol.value;
  zombieHitAudio.volume = soundVol.value;
});
musicVol.addEventListener("input", () => {
  bgMusic.volume = musicVol.value;
});

// Player
const player = new Player(
  camera,
  scene,
  zombies,
  socket,
  () => {
    gunshotAudio.currentTime = 0;
    gunshotAudio.play();
  },
  () => {
    zombieHitAudio.currentTime = 0;
    zombieHitAudio.play();
  },
  (health) => {
    updateUI(player.score, health, player.kills, zombies.length);
  },
);

// Settings
const settingsBtn = document.getElementById("settings-btn");
const settingsPanel = document.getElementById("settings-panel");
const closeSettings = document.getElementById("close-settings");
settingsBtn.onclick = () => {
  settingsPanel.style.display = "flex";
};
closeSettings.onclick = () => {
  settingsPanel.style.display = "none";
};
const sensSlider = document.getElementById("sens");
sensSlider.addEventListener("input", (e) => {
  player.sensitivity = parseFloat(e.target.value);
});

// Minimap
const updateMinimap = setupMinimap(camera, zombies);

// Mouse look
document.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement === renderer.domElement) {
    player.cameraAngleYaw += e.movementX * 0.002;
    player.cameraAnglePitch += e.movementY * 0.002;
    player.cameraAnglePitch = Math.min(
      0.5,
      Math.max(-0.5, player.cameraAnglePitch),
    );
  }
});
renderer.domElement.addEventListener("click", () => {
  renderer.domElement.requestPointerLock();
});

// Animation loop
let lastTime = performance.now();
function animate() {
  const now = performance.now();
  let delta = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;

  player.update(delta);

  // Update zombies and check for damage
  for (let i = 0; i < zombies.length; i++) {
    const zombie = zombies[i];
    const damage = zombie.update(delta, camera.position);
    if (damage) {
      const newHealth = player.applyDamage(20 * delta);
      updateUI(player.score, newHealth, player.kills, zombies.length);
    }
  }

  updateUI(player.score, player.health, player.kills, zombies.length);
  updateMinimap();

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  requestAnimationFrame(animate);
}

// Start
updateUI(player.score, player.health, player.kills, zombies.length);
animate();
