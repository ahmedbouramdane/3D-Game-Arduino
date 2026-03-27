let buildingPositions = [];

export function setBuildingPositions(positions) {
  buildingPositions = positions;
}

export function updateUI(score, health, kills, zombieCount) {
  document.getElementById("score").innerHTML = `🔫 SCORE: ${score}`;
  document.getElementById("health").innerHTML =
    `❤️ HEALTH: ${Math.max(0, health)}`;
  document.getElementById("kills").innerHTML = `💀 ZOMBIES KILLED: ${kills}`;
  document.getElementById("zombieCount").innerHTML =
    `🧟 ZOMBIES LEFT: ${zombieCount}`;
}

export function setupMinimap(camera, zombies) {
  const canvas = document.getElementById("minimap");
  const ctx = canvas.getContext("2d");
  return function update() {
    ctx.fillStyle = "#1a2a2a";
    ctx.fillRect(0, 0, 200, 200);

    // Draw buildings (brown squares)
    ctx.fillStyle = "#8B5A2B";
    for (const pos of buildingPositions) {
      const x = (pos.x / 50) * 200 + 100;
      const zz = (pos.z / 50) * 200 + 100;
      ctx.fillRect(x - 2, zz - 2, 4, 4);
    }

    // Draw zombies (red circles)
    zombies.forEach((z) => {
      const x = (z.mesh.position.x / 50) * 200 + 100;
      const zz = (z.mesh.position.z / 50) * 200 + 100;
      ctx.fillStyle = "#ff0000";
      ctx.beginPath();
      ctx.arc(x, zz, 3, 0, 2 * Math.PI);
      ctx.fill();
    });

    // Draw player (green circle)
    const px = (camera.position.x / 50) * 200 + 100;
    const pz = (camera.position.z / 50) * 200 + 100;
    ctx.fillStyle = "#00ff00";
    ctx.beginPath();
    ctx.arc(px, pz, 4, 0, 2 * Math.PI);
    ctx.fill();

    // Draw direction line
    const dirX = Math.sin(camera.rotation.y) * 8;
    const dirZ = Math.cos(camera.rotation.y) * 8;
    ctx.beginPath();
    ctx.moveTo(px, pz);
    ctx.lineTo(px + dirX, pz + dirZ);
    ctx.strokeStyle = "white";
    ctx.stroke();
  };
}
