import * as THREE from 'three';

function createCorticalBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  // Organic sulci/gyri ridges
  ctx.lineCap = 'round';
  for (let i = 0; i < 65; i++) {
    const x = ((i * 97) % 512);
    const y = ((i * 173) % 512);
    const len = 60 + (i % 5) * 28;
    const ang = (i * 1.13) % (Math.PI * 2);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(220,220,220,0.45)' : 'rgba(35,35,35,0.55)';
    ctx.lineWidth = 10 + (i % 4) * 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(
      x + Math.cos(ang) * len * 0.4,
      y + Math.sin(ang) * len * 0.4,
      x + Math.cos(ang + 0.8) * len * 0.7,
      y + Math.sin(ang + 0.8) * len * 0.7,
      x + Math.cos(ang + 0.3) * len,
      y + Math.sin(ang + 0.3) * len
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createStudioFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#141922';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(124, 198, 254, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

export function createMaterialLibrary() {
  const bumpMap = createCorticalBumpTexture();
  const floorMap = createStudioFloorTexture();

  return {
    bumpMap,
    floorMap,
    studioFloor: new THREE.MeshStandardMaterial({
      map: floorMap,
      roughness: 0.65,
      metalness: 0.25
    }),
    obsidianPedestal: new THREE.MeshStandardMaterial({
      color: 0x1e2533,
      roughness: 0.35,
      metalness: 0.45
    }),
    brainHealthy: new THREE.MeshPhysicalMaterial({
      color: 0xf4b942,
      emissive: 0x6b4508,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.08,
      clearcoat: 0.55,
      clearcoatRoughness: 0.25,
      bumpMap,
      bumpScale: 0.06
    }),
    brainStressed: new THREE.MeshPhysicalMaterial({
      color: 0x6b778c,
      emissive: 0x451214,
      emissiveIntensity: 0.35,
      roughness: 0.52,
      metalness: 0.1,
      clearcoat: 0.25,
      bumpMap,
      bumpScale: 0.07
    }),
    crimsonGlow: new THREE.MeshStandardMaterial({
      color: 0xe85d56,
      emissive: 0xe85d56,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.15
    }),
    goldGlow: new THREE.MeshStandardMaterial({
      color: 0xf4b942,
      emissive: 0xf4b942,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.3
    }),
    cyanGlass: new THREE.MeshPhysicalMaterial({
      color: 0x7cc6fe,
      emissive: 0x163854,
      emissiveIntensity: 0.35,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.58,
      clearcoat: 0.8
    }),
    porcelain: new THREE.MeshStandardMaterial({
      color: 0xd8dee9,
      roughness: 0.3,
      metalness: 0.1
    })
  };
}
