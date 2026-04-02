let buildingPositions = [];

export function setBuildingPositions(positions) {
  buildingPositions = positions;
}

export function updateUI(score, health, kills, zombieCount, weaponName = "Pistole") {
  document.getElementById("score").innerHTML = `🔫 SCORE: ${score}`;
  const healthBar = document.getElementById("health-bar");
  const healthText = document.getElementById("health-text");
  if (healthBar) healthBar.value = Math.max(0, health);
  if (healthText) healthText.innerHTML = `HEALTH: ${Math.max(0, health)}`;
  document.getElementById("weapon").innerHTML = `🗡️ WEAPON: ${weaponName}`;
  document.getElementById("kills").innerHTML = `💀 ZOMBIES KILLED: ${kills}`;
  document.getElementById("zombieCount").innerHTML =
    `🧟 ZOMBIES LEFT: ${zombieCount}`;
}

export function setupMinimap(camera, zombies) {
  const canvas = document.getElementById("minimap");
  const ctx = canvas.getContext("2d");
  const scale = 25; // units per half-canvas (50 units total width)
  return function update() {
    ctx.fillStyle = "#1a2a2a";
    ctx.fillRect(0, 0, 200, 200);

    // Draw grid
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 200; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 200);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(200, i);
      ctx.stroke();
    }

    const offsetX = camera.position.x;
    const offsetZ = camera.position.z;

    // Draw buildings (brown squares)
    ctx.fillStyle = "#8B5A2B";
    for (const pos of buildingPositions) {
      const x = ((pos.x - offsetX) / scale) * 100 + 100;
      const zz = ((pos.z - offsetZ) / scale) * 100 + 100;
      if (x >= -5 && x <= 205 && zz >= -5 && zz <= 205) {
        ctx.fillRect(x - 2, zz - 2, 4, 4);
      }
    }

    // Draw zombies (red circles)
    zombies.forEach((z) => {
      const x = ((z.mesh.position.x - offsetX) / scale) * 100 + 100;
      const zz = ((z.mesh.position.z - offsetZ) / scale) * 100 + 100;
      if (x >= -5 && x <= 205 && zz >= -5 && zz <= 205) {
        ctx.fillStyle = "#ff0000";
        ctx.beginPath();
        ctx.arc(x, zz, 3, 0, 2 * Math.PI);
        ctx.fill();
      }
    });

    // Draw player (green circle) at center
    ctx.fillStyle = "#00ff00";
    ctx.beginPath();
    ctx.arc(100, 100, 4, 0, 2 * Math.PI);
    ctx.fill();

    // Draw direction line
    const dirX = Math.sin(camera.rotation.y) * 8;
    const dirZ = Math.cos(camera.rotation.y) * 8;
    ctx.beginPath();
    ctx.moveTo(100, 100);
    ctx.lineTo(100 + dirX, 100 + dirZ);
    ctx.strokeStyle = "white";
    ctx.stroke();

    // Update position text
    document.getElementById("map-pos").innerText = `Pos: ${camera.position.x.toFixed(1)}, ${camera.position.z.toFixed(1)}`;
  };
}
