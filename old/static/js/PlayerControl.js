import * as THREE from "three";

export class PlayerControls {
  constructor(camera, zombieManager) {
    this.camera = camera;
    this.zombieManager = zombieManager;
    this.moveSpeed = 0;
    this.rotSpeed = 0;
    this.lastBtn = 1;
    this.raycaster = new THREE.Raycaster();

    this.setupSocket();
  }

  setupSocket() {
    const socket = io();
    socket.on("joystick", (data) => {
      // Parse Arduino Data (adjust 400/600 based on your specific joystick's center values)
      if (data.y < 400) this.moveSpeed = 0.4;
      else if (data.y > 600) this.moveSpeed = -0.4;
      else this.moveSpeed = 0;

      if (data.x < 400) this.rotSpeed = 0.05;
      else if (data.x > 600) this.rotSpeed = -0.05;
      else this.rotSpeed = 0;

      if (data.btn === 0 && this.lastBtn === 1) {
        this.shoot();
      }
      this.lastBtn = data.btn;
    });
  }

  shoot() {
    // Screen flash effect for shooting
    const flash = document.createElement("div");
    flash.style.position = "absolute";
    flash.style.top = "0";
    flash.style.left = "0";
    flash.style.width = "100vw";
    flash.style.height = "100vh";
    flash.style.background = "rgba(255,255,0,0.2)";
    flash.style.pointerEvents = "none";
    flash.style.zIndex = "20";
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 50);

    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    this.zombieManager.handleShoot(this.raycaster);
  }

  update() {
    this.camera.translateZ(-this.moveSpeed);
    this.camera.rotation.y += this.rotSpeed;
  }
}
