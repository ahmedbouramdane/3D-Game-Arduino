import * as THREE from "three";
import { Zombie } from "./zombies.js";
import { isBlocked, findDoorZone } from "./world.js";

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

    this.weapons = {
      pistole: { name: "Pistole", damage: 35, cooldown: 250, range: 80, melee: false },
      epee: { name: "Epee", damage: 90, cooldown: 600, range: 2.2, melee: true },
      shotgun: { name: "Shotgun", damage: 70, cooldown: 400, range: 30, spread: 0.06, melee: false },
    };
    this.currentWeapon = "pistole";
    this.stamina = 100;
    this.lastSpit = 0;

    // Keyboard
    this.keyState = {};
    window.addEventListener("keydown", (e) => {
      this.keyState[e.key] = true;
      if (e.key === " " && !this.fireCooldown) this.shoot();
      if (e.key === "1") this.switchWeapon("pistole");
      if (e.key === "2") this.switchWeapon("epee");
      if (e.key === "3") this.switchWeapon("shotgun");
      if (e.key.toLowerCase() === "e") this.tryEnterHouse();
    });
    window.addEventListener("keyup", (e) => {
      this.keyState[e.key] = false;
    });
    window.addEventListener("click", (e) => {
      const target = e.target;
      if (target === document.body || target.id === "crosshair" || target.tagName === "CANVAS") {
        this.shoot();
      }
    });

    // Joystick
    socket.on("joystick", (data) => {
      let x = data.x;
      let y = data.y;
      const deadzone = 0.1;
      if (Math.abs(x) < deadzone) x = 0;
      if (Math.abs(y) < deadzone) y = 0;
      this.turnSpeed = -x * this.turnSensitivity * 0.45;
      this.moveForward = -y * this.sensitivity;
      if (data.fire && !this.fireCooldown) this.fireRequest = true;
    });
  }

  switchWeapon(weapon) {
    if (this.weapons[weapon]) {
      this.currentWeapon = weapon;
    }
  }

  update(delta) {
    this.cameraAngleYaw += this.turnSpeed * delta;

    let moveZ = this.moveForward;
    let moveX = this.moveRight;
    if (Math.abs(moveZ) < 0.01) {
      if (this.keyState["ArrowUp"] || this.keyState["w"]) moveZ = -1;
      if (this.keyState["ArrowDown"] || this.keyState["s"]) moveZ = 1;
    }
    if (Math.abs(moveX) < 0.01) {
      // Left right for strafe, but user wants turn?
      // Keep strafe for now
    }
    if (this.keyState["ArrowLeft"] || this.keyState["a"]) this.turnSpeed = 1;
    if (this.keyState["ArrowRight"] || this.keyState["d"]) this.turnSpeed = -1;
    if (moveX !== 0 || moveZ !== 0) {
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;
    }

    const staminaFactor = this.stamina > 0 ? Math.min(1.0, this.stamina / 100) : 0;
    const baseSpeed = 10.0 * (0.6 + staminaFactor * 0.4);
    const speed = baseSpeed * delta;

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(
      this.camera.quaternion,
    );
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(
      this.camera.quaternion,
    );

    const dx = (right.x * moveX + forward.x * moveZ) * speed;
    const dz = (right.z * moveX + forward.z * moveZ) * speed;

    let newX = this.camera.position.x + dx;
    let newZ = this.camera.position.z + dz;
    newX = Math.min(45, Math.max(-45, newX));
    newZ = Math.min(45, Math.max(-45, newZ));

    if (!isBlocked(newX, newZ, 0.35)) {
      this.camera.position.x = newX;
      this.camera.position.z = newZ;
    }

    this.camera.rotation.order = "YXZ";
    this.camera.rotation.y = this.cameraAngleYaw;
    this.camera.rotation.x = this.cameraAnglePitch;

    if (this.fireRequest) {
      this.shoot();
      this.fireRequest = false;
    }

    const moving = Math.hypot(this.moveForward, this.moveRight) > 0 ||
      this.keyState["ArrowUp"] ||
      this.keyState["ArrowDown"] ||
      this.keyState["w"] ||
      this.keyState["s"] ||
      this.keyState["a"] ||
      this.keyState["d"];
    if (moving) {
      this.stamina = Math.max(0, this.stamina - delta * 5);
    } else {
      this.stamina = Math.min(100, this.stamina + delta * 15);
    }

    const mvStr = `POS(${this.camera.position.x.toFixed(1)},${this.camera.position.z.toFixed(1)}) STM${Math.round(this.stamina)}%`;
    const joyStr = `JOY(${this.moveRight.toFixed(2)},${this.moveForward.toFixed(2)}) TURN:${this.turnSpeed.toFixed(2)}`;
    const dbg = document.getElementById("debug-panel");
    if (dbg) dbg.innerText = `${mvStr} | ${joyStr}`;
  }

  shoot() {
    if (this.fireCooldown) return;
    const weapon = this.weapons[this.currentWeapon];
    this.fireCooldown = true;
    setTimeout(() => {
      this.fireCooldown = false;
    }, weapon.cooldown);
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
        const dist = this.camera.position.distanceTo(hitZombie.mesh.position);
        if (dist <= weapon.range) {
          const killed = hitZombie.damage(weapon.damage);
          if (killed) {
            this.score += 100;
            this.kills++;
          }
          this.onHit();
          // Hit flash effect
          const flash = document.getElementById("hit-flash");
          if (flash) {
            flash.style.opacity = "0.3";
            setTimeout(() => { flash.style.opacity = "0"; }, 100);
          }
        }
      }
    }
  }

  applyDamage(amount) {
    this.health -= amount;
    if (this.health <= 0) {
      Swal.fire({
        title: 'GAME OVER!',
        text: 'You died. Reload page to restart.',
        icon: 'error',
        confirmButtonText: 'Restart',
        allowOutsideClick: false
      }).then(() => {
        location.reload();
      });
      this.health = 100;
    }
    this.onDamage(this.health);
    return this.health;
  }

  switchWeapon(weaponKey) {
    if (!this.weapons[weaponKey]) return;
    this.currentWeapon = weaponKey;
    const label = document.getElementById("weapon");
    if (label) label.textContent = `🗡️ WEAPON: ${this.weapons[weaponKey].name}`;
  }

  tryEnterHouse() {
    const door = findDoorZone(this.camera.position.x, this.camera.position.z);
    if (!door) {
      document.getElementById("debug-panel").innerText = "🚪 Find a door to enter.";
      return;
    }

    const insideZ = door.z - (door.depth / 2 + 1.2);
    const outsideZ = door.z + (door.depth / 2 + 1.2);
    const px = this.camera.position.x;

    if (Math.abs(this.camera.position.z - outsideZ) < 1.5) {
      this.camera.position.set(door.x, this.camera.position.y, insideZ);
      document.getElementById("debug-panel").innerText = "🏠 You entered the house! Press E to exit.";
    } else {
      this.camera.position.set(door.x, this.camera.position.y, outsideZ);
      document.getElementById("debug-panel").innerText = "🚪 You exited the house.";
    }
  }

  shoot() {
    const weapon = this.weapons[this.currentWeapon];
    if (!weapon || this.fireCooldown) return;
    this.fireCooldown = true;
    setTimeout(() => {
      this.fireCooldown = false;
    }, weapon.cooldown);
    this.onShoot();

    if (weapon.melee) {
      let hit = false;
      this.zombies.forEach((zombie) => {
        const d = zombie.mesh.position.distanceTo(this.camera.position);
        if (d <= weapon.range + 0.4) {
          hit = true;
          const killed = zombie.damage(weapon.damage);
          if (killed) {
            this.score += 80;
            this.kills += 1;
            this.scene.remove(zombie.mesh);
            const idx = this.zombies.indexOf(zombie);
            if (idx !== -1) this.zombies.splice(idx, 1);
          }
        }
      });
      if (hit) this.onHit();
      return;
    }

    const raycaster = new THREE.Raycaster();
    let raySpread = new THREE.Vector2(0, -0.34);
    if (this.currentWeapon === "shotgun") {
      const spread = weapon.spread;
      raySpread = new THREE.Vector2(
        (Math.random() - 0.5) * spread,
        -0.34 + (Math.random() - 0.5) * spread,
      );
    }
    raycaster.setFromCamera(raySpread, this.camera);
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
        const killed = hitZombie.damage(weapon.damage);
        if (killed) {
          this.scene.remove(hitZombie.mesh);
          const index = this.zombies.indexOf(hitZombie);
          if (index !== -1) this.zombies.splice(index, 1);
          this.score += 100;
          this.kills++;
          setTimeout(() => {
            if (this.zombies.length < 16) {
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
}
