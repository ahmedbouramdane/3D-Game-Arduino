import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export class ZombieManager {
  constructor(scene, mapSize) {
    this.scene = scene;
    this.mapSize = mapSize;
    this.zombies = [];
    this.loader = new GLTFLoader();
    this.zombieModelTemplate = null;

    // Try to load a real 3D model. If it fails, we use a fallback shape.
    this.loader.load(
      "/static/models/zombie.glb",
      (gltf) => {
        this.zombieModelTemplate = gltf.scene;
        this.zombieModelTemplate.scale.set(2, 2, 2); // Adjust scale based on your model
        this.spawnInitialZombies();
      },
      undefined,
      (error) => {
        console.warn("No real 3D model found. Using fallback capsule shape.");
        this.createFallbackTemplate();
        this.spawnInitialZombies();
      },
    );
  }

  createFallbackTemplate() {
    const geo = new THREE.CapsuleGeometry(1.5, 3, 4, 8);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x880000,
      roughness: 0.5,
    });
    this.zombieModelTemplate = new THREE.Mesh(geo, mat);
  }

  spawnZombie() {
    if (!this.zombieModelTemplate) return;

    const zombieMesh = this.zombieModelTemplate.clone();

    const angle = Math.random() * Math.PI * 2;
    const radius = 30 + Math.random() * 60;
    zombieMesh.position.set(
      Math.cos(angle) * radius,
      2.5,
      Math.sin(angle) * radius,
    );
    this.scene.add(zombieMesh);

    const dot = document.createElement("div");
    dot.className = "zombie-dot";
    document.getElementById("minimap").appendChild(dot);

    this.zombies.push({ mesh: zombieMesh, health: 100, dot: dot });
    this.updateHUD();
  }

  spawnInitialZombies() {
    for (let i = 0; i < 8; i++) this.spawnZombie();
  }

  updateHUD() {
    document.getElementById("z-count").innerText = this.zombies.length;
  }

  update(cameraPos) {
    this.zombies.forEach((z) => {
      // Move toward player
      const dir = new THREE.Vector3().subVectors(cameraPos, z.mesh.position);
      dir.y = 0;
      dir.normalize();
      z.mesh.position.addScaledVector(dir, 0.04); // Speed
      z.mesh.lookAt(cameraPos.x, z.mesh.position.y, cameraPos.z);

      // Update Minimap
      z.dot.style.left =
        ((z.mesh.position.x + this.mapSize / 2) / this.mapSize) * 100 + "%";
      z.dot.style.top =
        ((z.mesh.position.z + this.mapSize / 2) / this.mapSize) * 100 + "%";
    });
  }

  handleShoot(raycaster) {
    // Collect all meshes to test against the ray
    let hitMeshes = [];
    this.zombies.forEach((z) => {
      // If using a GLTF model, we must check its children
      if (z.mesh.isGroup) hitMeshes.push(...z.mesh.children);
      else hitMeshes.push(z.mesh);
    });

    const intersects = raycaster.intersectObjects(hitMeshes, true);

    if (intersects.length > 0) {
      const hitObject = intersects[0].object;
      // Find which zombie object owns this mesh
      const zombieObj = this.zombies.find(
        (z) => z.mesh === hitObject || z.mesh.children.includes(hitObject),
      );

      if (zombieObj) {
        zombieObj.health -= 35;
        if (zombieObj.health <= 0) {
          this.scene.remove(zombieObj.mesh);
          zombieObj.dot.remove();
          this.zombies.splice(this.zombies.indexOf(zombieObj), 1);
          this.updateHUD();
          setTimeout(() => this.spawnZombie(), 1500); // Replace them
        }
      }
    }
  }
}
