import * as THREE from "three";

export function createStoneFacadeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#2d2822";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle ashlar stone blocks with warm limestone variation
  const rows = 12;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : 64;
    for (let c = -1; c < 5; c++) {
      const shade = 38 + Math.floor(Math.sin(r * 13.7 + c * 7.3) * 8 + Math.cos(r * 3.1 + c * 11.2) * 5);
      ctx.fillStyle = `rgb(${shade + 8}, ${shade + 2}, ${shade - 4})`;
      ctx.fillRect(c * 128 + offset + 2, r * rowH + 2, 124, rowH - 4);
    }
    ctx.fillStyle = "rgba(10, 8, 6, 0.55)";
    ctx.fillRect(0, r * rowH, 512, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMarbleFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "#1f1c18");
  grad.addColorStop(0.5, "#2b2620");
  grad.addColorStop(1, "#181512");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle diagonal gold/ivory marble veins
  ctx.strokeStyle = "rgba(199, 166, 106, 0.16)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    let x = (i * 47) % 512;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < 512) {
      x += Math.sin(y * 0.03 + i) * 14;
      y += 28;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Tile seams
  ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
  ctx.lineWidth = 2;
  for (let p = 0; p <= 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWindowGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 96);
  grad.addColorStop(0, "#ffe4ad");
  grad.addColorStop(0.55, "#d9a75f");
  grad.addColorStop(1, "#3d2a15");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 96);

  // Subtle side drapery curtains
  ctx.fillStyle = "rgba(18, 14, 10, 0.52)";
  ctx.fillRect(0, 0, 22, 96);
  ctx.fillRect(106, 0, 22, 96);

  // Subtle vertical mullion
  ctx.fillStyle = "rgba(25, 20, 15, 0.65)";
  ctx.fillRect(62, 0, 4, 96);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTwilightSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "#05070e");
  grad.addColorStop(0.35, "#0d1424");
  grad.addColorStop(0.62, "#1c2233");
  grad.addColorStop(0.78, "#453429");
  grad.addColorStop(0.90, "#755133");
  grad.addColorStop(1.0, "#120e0b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle crisp stars near zenith
  for (let i = 0; i < 90; i++) {
    const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 47.3) * 0.5 + 0.5) * 240;
    const alpha = 0.25 + (i % 5) * 0.14;
    ctx.fillStyle = `rgba(255, 244, 220, ${alpha})`;
    ctx.fillRect(x, y, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
