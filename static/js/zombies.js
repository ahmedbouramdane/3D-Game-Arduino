import * as THREE from "three";

export class Zombie {
  constructor(scene, x, z) {
    const typeRoll = Math.random();
    this.type = typeRoll < 0.12 ? "spitter" : typeRoll < 0.45 ? "runner" : typeRoll < 0.75 ? "brute" : "walker";
    const typeConfigs = {
      walker: { health: 70 + Math.random() * 20, speed: 0.6 + Math.random() * 0.4, scale: 1.0, color: 0x8b3a2b },
      runner: { health: 50 + Math.random() * 15, speed: 1.1 + Math.random() * 0.5, scale: 0.95, color: 0xc54a2b },
      brute: { health: 120 + Math.random() * 40, speed: 0.35 + Math.random() * 0.15, scale: 1.3, color: 0x5f2a1a },
      spitter: { health: 55 + Math.random() * 18, speed: 0.5 + Math.random() * 0.2, scale: 0.9, color: 0x5c8a4d },
    };
    const config = typeConfigs[this.type];
    this.health = config.health;
    this.maxHealth = this.health;
    this.speed = config.speed;
    this.scale = config.scale;
    this.skinColor = config.color;
    this.hasWeapon = this.type === "brute" ? Math.random() > 0.6 : Math.random() > 0.76;
    this.spitCooldown = 0;
    this.spitRate = 2.2;
    this.attackCooldown = 0;

    const skinColors = [0xbc9a6c, 0xab8a5c, 0x9c7a4c];
    const clothColors = [0x8b3a2b, 0x7a2e1a, 0x5a2a1a, 0x4a2a1a];
    const pantsColors = [0x4a2a1a, 0x3a2a1a, 0x2a2a2a];
    this.skinColor = this.skinColor || skinColors[Math.floor(Math.random() * skinColors.length)];
    this.clothColor =
      clothColors[Math.floor(Math.random() * clothColors.length)];
    this.pantsColor =
      pantsColors[Math.floor(Math.random() * pantsColors.length)];
    const heightScale = 0.9 + Math.random() * 0.3;

    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.scale.set(this.scale, this.scale, this.scale);

    // Torso
    const torsoGeo = new THREE.BoxGeometry(0.7, 1.2, 0.5);
    const torsoMat = new THREE.MeshStandardMaterial({
      color: this.clothColor,
      roughness: 0.5,
    });
    const torso = new THREE.Mesh(torsoGeo, torsoMat);
    torso.position.y = 0.8;
    torso.castShadow = true;
    torso.receiveShadow = true;
    group.add(torso);

    // Head
    const headGeo = new THREE.SphereGeometry(0.45, 24, 24);
    const headMat = new THREE.MeshStandardMaterial({
      color: this.skinColor,
      roughness: 0.3,
    });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 1.4;
    head.castShadow = true;
    head.receiveShadow = true;
    group.add(head);

    // Hair
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1a });
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), hairMat);
    hair.position.y = 1.8;
    hair.scale.set(1, 0.3, 1);
    hair.castShadow = true;
    group.add(hair);

    // Eyes
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const eyeBlackMat = new THREE.MeshStandardMaterial({ color: 0x000000 });
    const leftEyeWhite = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 16, 16),
      eyeWhiteMat,
    );
    leftEyeWhite.position.set(-0.18, 1.55, 0.45);
    leftEyeWhite.castShadow = true;
    group.add(leftEyeWhite);
    const rightEyeWhite = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 16, 16),
      eyeWhiteMat,
    );
    rightEyeWhite.position.set(0.18, 1.55, 0.45);
    rightEyeWhite.castShadow = true;
    group.add(rightEyeWhite);
    const leftEyeBlack = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 16, 16),
      eyeBlackMat,
    );
    leftEyeBlack.position.set(-0.18, 1.55, 0.52);
    leftEyeBlack.castShadow = true;
    group.add(leftEyeBlack);
    const rightEyeBlack = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 16, 16),
      eyeBlackMat,
    );
    rightEyeBlack.position.set(0.18, 1.55, 0.52);
    rightEyeBlack.castShadow = true;
    group.add(rightEyeBlack);

    // Mouth
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0xaa4422 });
    const mouth = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.08, 0.1),
      mouthMat,
    );
    mouth.position.set(0, 1.45, 0.48);
    group.add(mouth);

    // Arms
    const armGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.9, 6);
    const armMat = new THREE.MeshStandardMaterial({ color: this.clothColor });
    const leftArm = new THREE.Mesh(armGeo, armMat);
    leftArm.position.set(-0.45, 1.15, 0);
    leftArm.rotation.z = 0.3;
    leftArm.castShadow = true;
    group.add(leftArm);
    const rightArm = new THREE.Mesh(armGeo, armMat);
    rightArm.position.set(0.45, 1.15, 0);
    rightArm.rotation.z = -0.3;
    rightArm.castShadow = true;
    group.add(rightArm);

    // Hands
    const handMat = new THREE.MeshStandardMaterial({ color: this.skinColor });
    const leftHand = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      handMat,
    );
    leftHand.position.set(-0.65, 0.95, 0);
    group.add(leftHand);
    const rightHand = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      handMat,
    );
    rightHand.position.set(0.65, 0.95, 0);
    group.add(rightHand);

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.25, 0.25, 1.0, 6);
    const legMat = new THREE.MeshStandardMaterial({ color: this.pantsColor });
    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.position.set(-0.25, 0.4, 0);
    leftLeg.castShadow = true;
    group.add(leftLeg);
    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.25, 0.4, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    // Feet
    const footMat = new THREE.MeshStandardMaterial({ color: 0x4a2a1a });
    const leftFoot = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.2, 0.5),
      footMat,
    );
    leftFoot.position.set(-0.25, 0.0, 0.1);
    group.add(leftFoot);
    const rightFoot = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.2, 0.5),
      footMat,
    );
    rightFoot.position.set(0.25, 0.0, 0.1);
    group.add(rightFoot);

    // Weapon (optional)
    if (this.hasWeapon) {
      const gunGroup = new THREE.Group();
      const barrel = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 0.4),
        new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.8 }),
      );
      barrel.position.set(0.25, 0, 0.2);
      gunGroup.add(barrel);
      const grip = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.25, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x884422 }),
      );
      grip.position.set(-0.1, -0.1, 0);
      gunGroup.add(grip);
      const trigger = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.08, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xcc8844 }),
      );
      trigger.position.set(-0.05, -0.05, 0.08);
      gunGroup.add(trigger);
      gunGroup.position.set(0.85, 0.85, 0.2);
      gunGroup.rotation.z = -0.2;
      gunGroup.rotation.x = 0.3;
      group.add(gunGroup);
      this.weapon = gunGroup;
    }

    scene.add(group);

    this.barElement = document.createElement('div');
    this.barElement.style.position = 'absolute';
    this.barElement.style.width = '50px';
    this.barElement.style.height = '6px';
    this.barElement.style.backgroundColor = 'red';
    this.barElement.style.border = '1px solid black';
    this.barElement.style.zIndex = '1000';
    this.barElement.style.pointerEvents = 'none';
    this.barInner = document.createElement('div');
    this.barInner.style.height = '100%';
    this.barInner.style.backgroundColor = 'green';
    this.barInner.style.width = '100%';
    this.barElement.appendChild(this.barInner);
    document.body.appendChild(this.barElement);

    this.mesh = group;
  }

  update(delta, playerPos) {
    const dir = new THREE.Vector3()
      .subVectors(playerPos, this.mesh.position)
      .normalize();
    this.mesh.position.x += dir.x * this.speed * delta;
    this.mesh.position.z += dir.z * this.speed * delta;

    // Rotate to face player
    const angle = Math.atan2(
      playerPos.x - this.mesh.position.x,
      playerPos.z - this.mesh.position.z,
    );
    this.mesh.rotation.y = angle;

    const dist = this.mesh.position.distanceTo(playerPos);

    let attack = { meleeHit: false, spitDamage: 0 };
    if (dist < 1.5 && this.attackCooldown <= 0) {
      attack.meleeHit = true;
      this.attackCooldown = 1.0; // 1 second cooldown
    } else {
      this.attackCooldown -= delta;
    }

    if (this.type === "spitter") {
      this.spitCooldown -= delta;
      if (dist > 3 && dist < 15 && this.spitCooldown <= 0) {
        this.spitCooldown = this.spitRate;
        attack.spitDamage = 10;
      }
    }

    return attack;
  }

  updateHealthBar(camera) {
    if (!this.barElement) return;
    if (this.health <= 0) {
      this.barElement.style.display = 'none';
      return;
    }
    const vector = new THREE.Vector3();
    vector.copy(this.mesh.position);
    vector.y += 2; // above head
    vector.project(camera);
    const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-vector.y * 0.5 + 0.5) * window.innerHeight;
    this.barElement.style.left = `${x - 25}px`; // center
    this.barElement.style.top = `${y - 10}px`;
    // Hide if behind camera or out of screen
    if (vector.z > 1 || x < -50 || x > window.innerWidth + 50 || y < -10 || y > window.innerHeight + 10) {
      this.barElement.style.display = 'none';
    } else {
      this.barElement.style.display = 'block';
    }
  }

  damage(amount) {
    this.health -= amount;
    if (this.health <= 0) {
      if (this.barElement) this.barElement.style.display = 'none';
    }
    const percent = Math.max(0, this.health / this.maxHealth);
    if (this.barInner) {
      this.barInner.style.width = `${percent * 100}%`;
    }
    return this.health <= 0;
  }
}
