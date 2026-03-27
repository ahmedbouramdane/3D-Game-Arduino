import * as THREE from "three";
import { World } from "./World.js";
import { ZombieManager } from "./ZombieManager.js";
import { PlayerControls } from "./PlayerControls.js";

const MAP_SIZE = 250;

// 1. Core Engine Setup
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  1000,
);
camera.position.set(0, 3, 0); // Player height

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// 2. Initialize Game Modules
const world = new World(scene);
const zombieManager = new ZombieManager(scene, MAP_SIZE);
const playerControls = new PlayerControls(camera, zombieManager);

// 3. Game Loop
function animate() {
  requestAnimationFrame(animate);

  playerControls.update();
  zombieManager.update(camera.position);

  // Update Player Minimap Dot
  const pDot = document.getElementById("player-dot");
  pDot.style.left = ((camera.position.x + MAP_SIZE / 2) / MAP_SIZE) * 100 + "%";
  pDot.style.top = ((camera.position.z + MAP_SIZE / 2) / MAP_SIZE) * 100 + "%";

  renderer.render(scene, camera);
}

// Handle window resizing
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Start!
animate();
