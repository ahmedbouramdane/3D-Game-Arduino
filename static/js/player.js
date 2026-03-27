import * as THREE from "three";
import { Zombie } from "./zombies.js";

export class Player {
  constructor(camera, scene, zombies, socket, onShoot, onHit, onDamage) {
    this.camera = camera;
    this.scene = scene;
    this.zombies = zombies;
    this.socket = socket;
    this.onShoot = onShoot;
    this.onHit = onHit;
    this.onDamage = onDamage;
    this.moveForward = 0;
    this.moveRight = 0;
    this.turnSpeed = 0;
    this.cameraAngleYaw = 0;
    this.cameraAnglePitch = 0;
    this.fireRequest = false;
    this.fireCooldown = false;
    this.sensitivity = 1.2;
    this.turnSensitivity = 2.5;
    this.health = 100;
    this.score = 0;
    this.kills = 0;

    // Keyboard
    this.keyState = {};
    window.addEventListener("keydown", (e) => {
      this.keyState[e.key] = true;
      if (e.key === " " && !this.fireCooldown) this.shoot();
    });
    window.addEventListener("keyup", (e) => {
      this.keyState[e.key] = false;
    });
    window.addEventListener("click", (e) => {
      if (e.target === document.body || e.target === renderer.domElement)
        this.shoot();
    });

    // Joystick
    socket.on("joystick", (data) => {
      let x = data.x;
      let y = data.y;
      const deadzone = 0.1;
      if (Math.abs(x) < deadzone) x = 0;
      if (Math.abs(y) < deadzone) y = 0;
      this.turnSpeed = x * this.turnSensitivity;
      this.moveForward = -y * this.sensitivity;
      if (data.fire && !this.fireCooldown) this.fireRequest = true;
    });
  }

  update(delta) {
    this.cameraAngleYaw += this.turnSpeed * delta;

    let moveZ = this.moveForward;
    let moveX = 0;
    if (Math.abs(moveZ) < 0.01) {
      if (this.keyState["ArrowUp"] || this.keyState["w"]) moveZ = -1;
      if (this.keyState["ArrowDown"] || this.keyState["s"]) moveZ = 1;
    }
    if (this.keyState["ArrowLeft"] || this.keyState["a"]) moveX = -1;
    if (this.keyState["ArrowRight"] || this.keyState["d"]) moveX = 1;
    if (moveX !== 0 || moveZ !== 0) {
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;
    }
    const speed = 8.0 * delta;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(
      this.camera.quaternion,
    );
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(
      this.camera.quaternion,
    );
    let dx = (right.x * moveX + forward.x * moveZ) * speed;
    let dz = (right.z * moveX + forward.z * moveZ) * speed;
    let newX = this.camera.position.x + dx;
    let newZ = this.camera.position.z + dz;
    newX = Math.min(38, Math.max(-38, newX));
    newZ = Math.min(38, Math.max(-38, newZ));
    this.camera.position.x = newX;
    this.camera.position.z = newZ;

    this.camera.rotation.order = "YXZ";
    this.camera.rotation.y = this.cameraAngleYaw;
    this.camera.rotation.x = this.cameraAnglePitch;

    if (this.fireRequest) {
      this.shoot();
      this.fireRequest = false;
    }
  }

  shoot() {
    if (this.fireCooldown) return;
    this.fireCooldown = true;
    setTimeout(() => {
      this.fireCooldown = false;
    }, 300);
    this.onShoot();

    const raycaster = new THREE.Raycaster();
    // Aim at 33% from bottom (y = -0.34 in NDC)
    const aimY = -0.34;
    raycaster.setFromCamera(new THREE.Vector2(0, aimY), this.camera);
    const intersects = raycaster.intersectObjects(
      this.zombies.map((z) => z.mesh),
      true,
    );
    if (intersects.length > 0) {
      let hitZombie = null;
      for (let obj of intersects) {
        const parent = obj.object.parent;
        if (parent && this.zombies.find((z) => z.mesh === parent)) {
          hitZombie = this.zombies.find((z) => z.mesh === parent);
          break;
        }
      }
      if (hitZombie) {
        const killed = hitZombie.damage(35);
        if (killed) {
          this.scene.remove(hitZombie.mesh);
          this.scene.remove(hitZombie.label);
          const index = this.zombies.indexOf(hitZombie);
          if (index !== -1) this.zombies.splice(index, 1);
          this.score += 100;
          this.kills++;
          // Spawn new zombie after delay
          setTimeout(() => {
            if (this.zombies.length < 12) {
              const angle = Math.random() * Math.PI * 2;
              const radius = 20 + Math.random() * 15;
              const x = Math.cos(angle) * radius;
              const z = Math.sin(angle) * radius;
              const newZombie = new Zombie(this.scene, x, z);
              this.zombies.push(newZombie);
            }
          }, 500);
        }
        this.onHit();
      }
    }
  }

  applyDamage(amount) {
    this.health -= amount;
    if (this.health <= 0) {
      alert("GAME OVER! You died. Reload page to restart.");
      this.health = 100;
      location.reload();
    }
    this.onDamage(this.health);
    return this.health;
  }
}
