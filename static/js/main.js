import * as THREE from "three";
import {
  createSky,
  createGround,
  createRiver,
  createTrees,
  createPlants,
  createBuildings,
  setWeather,
  updateWeather,
} from "./world.js";
import { Zombie } from "./zombies.js";
import { Player } from "./player.js";
import { setBuildingPositions, updateUI, setupMinimap } from "./ui.js";

// Dashboard
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById("play-btn").onclick = startGame;
  document.getElementById("settings-btn-menu").onclick = () => {
    document.getElementById("settings-panel").style.display = "flex";
  };
  document.getElementById("developers-btn").onclick = () => {
    Swal.fire({
      title: 'Developers',
      text: 'Developed by Ahmed BOURAMDANE',
      icon: 'info',
      confirmButtonText: 'OK'
    });
  };
  document.getElementById("quit-btn").onclick = () => {
    Swal.fire({
      title: 'Quit Game',
      text: 'Are you sure you want to quit?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes',
      cancelButtonText: 'No'
    }).then((result) => {
      if (result.isConfirmed) {
        window.close();
      }
    });
  };
});

function startGame() {
  document.getElementById("dashboard").style.display = "none";
  document.getElementById("game").style.display = "block";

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
camera.position.set(0, 2, 8);
camera.rotation.order = "YXZ";
camera.lookAt(0, 0, 0);
console.log("Start at castle gate position:", camera.position);

// Renderers
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio || 1);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x87ceeb, 1); // sky-blue fallback
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById("game").appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0x8a9abf, 0.9);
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

let dayTimer = 0;
let dayNightEnabled = true;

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
    updateUI(player.score, health, player.kills, zombies.length, player.weapons[player.currentWeapon].name);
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

const crosshairToggle = document.getElementById("crosshair-toggle");
crosshairToggle.addEventListener("change", (e) => {
  document.getElementById("crosshair").style.display = e.target.checked ? "block" : "none";
});

const daynightToggle = document.getElementById("daynight-toggle");
daynightToggle.addEventListener("change", (e) => {
  dayNightEnabled = e.target.checked;
});

const effectsToggle = document.getElementById("effects-toggle");
effectsToggle.addEventListener("change", (e) => {
  // TODO: enable/disable effects
});

const zombieSoundsToggle = document.getElementById("zombie-sounds-toggle");
zombieSoundsToggle.addEventListener("change", (e) => {
  // TODO: enable/disable zombie sounds
});

const weatherSelect = document.getElementById("weather-select");
weatherSelect.addEventListener("change", (e) => {
  setWeather(scene, e.target.value);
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

// Handle resizing
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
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
    const result = zombie.update(delta, camera.position);

    if (result.meleeHit) {
      const newHealth = player.applyDamage(25 * delta);
      updateUI(player.score, newHealth, player.kills, zombies.length, player.weapons[player.currentWeapon].name);
    }
    if (result.spitDamage) {
      const newHealth = player.applyDamage(result.spitDamage);
      updateUI(player.score, newHealth, player.kills, zombies.length, player.weapons[player.currentWeapon].name);
      document.getElementById("debug-panel").innerText = "💨 Spitter hit!";
    }
    zombie.updateHealthBar(camera);
  }

  // Remove dead zombies
  for (let i = zombies.length - 1; i >= 0; i--) {
    if (zombies[i].health <= 0) {
      scene.remove(zombies[i].mesh);
      if (zombies[i].barElement && zombies[i].barElement.parentNode) {
        document.body.removeChild(zombies[i].barElement);
      }
      zombies.splice(i, 1);
      // Spawn new zombie after delay
      setTimeout(() => {
        if (zombies.length < 12) {
          const angle = Math.random() * Math.PI * 2;
          const radius = 20 + Math.random() * 15;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          const newZombie = new Zombie(scene, x, z);
          zombies.push(newZombie);
        }
      }, 500);
    }
  }

  updateUI(player.score, player.health, player.kills, zombies.length, player.weapons[player.currentWeapon].name);
  updateMinimap();

  if (dayNightEnabled) {
    dayTimer += delta * 0.03;
    const t = (Math.sin(dayTimer) + 1) / 2;
    const dayColor = new THREE.Color(0x87ceeb);
    const nightColor = new THREE.Color(0x08112c);
    const currentColor = dayColor.clone().lerp(nightColor, 1 - t);
    scene.background = currentColor;
    scene.fog.color = currentColor;

    if (scene.userData.sky) {
      scene.userData.sky.material.color = currentColor;
    }
    ambientLight.color = new THREE.Color(0x808ea4).lerp(new THREE.Color(0x151d34), 1 - t);
    dirLight.intensity = 0.6 + 0.8 * t;
    fillLight.intensity = 0.2 + 0.4 * t;
  }

  updateWeather(delta);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

// Start
updateUI(player.score, player.health, player.kills, zombies.length, player.weapons[player.currentWeapon].name);
animate();
}
