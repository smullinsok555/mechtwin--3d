import * as THREE from 'three';

export interface AutomotiveMaterialPalette {
  bodyPaint: THREE.MeshPhysicalMaterial;
  bodyPaintAccent: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  headlightGlass: THREE.MeshPhysicalMaterial;
  taillightGlass: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  castAluminum: THREE.MeshStandardMaterial;
  machinedSteel: THREE.MeshStandardMaterial;
  castIron: THREE.MeshStandardMaterial;
  darkPlastic: THREE.MeshStandardMaterial;
  tireRubber: THREE.MeshStandardMaterial;
  alloyWheel: THREE.MeshStandardMaterial;
  caliperRed: THREE.MeshStandardMaterial;
  copperBrass: THREE.MeshStandardMaterial;
  coolantTank: THREE.MeshStandardMaterial;
  coolantFluid: THREE.MeshStandardMaterial;
  hoseRubber: THREE.MeshStandardMaterial;
  siliconeBlue: THREE.MeshStandardMaterial;
  ignitionRed: THREE.MeshStandardMaterial;
  interiorTrim: THREE.MeshStandardMaterial;
  seatUpholstery: THREE.MeshStandardMaterial;
  exhaustMetal: THREE.MeshStandardMaterial;
  chassisSteel: THREE.MeshStandardMaterial;
  disposables: Array<{ dispose: () => void }>;
}

export function createGarageFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d1016';
  ctx.fillRect(0, 0, size, size);

  // Subtle concrete grain
  for (let i = 0; i < 2400; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = 14 + Math.floor(Math.random() * 14);
    ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Bay tile seams
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);

  // Fine calibration grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  const step = size / 4;
  for (let i = step; i < size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBrushedMetalBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    const v = 112 + Math.floor(Math.random() * 32);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createTireTreadBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#303030';
  for (let y = 0; y < size; y += 16) {
    ctx.fillRect(0, y, size, 4);
  }
  for (let x = 24; x < size; x += 48) {
    ctx.fillRect(x, 0, 6, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createPlaidSeatTexture(accentHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1b1f29';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  for (let i = 0; i < size; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(212, 216, 224, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 16; i < size; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createAutomotiveMaterials(
  paintColorHex: string,
  bodyStyle: 'coupe' | 'hatchback',
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): AutomotiveMaterialPalette {
  const metalBump = createBrushedMetalBumpTexture(maxAnisotropy);
  const treadBump = createTireTreadBumpTexture(maxAnisotropy);
  const seatMap = createPlaidSeatTexture(bodyStyle === 'hatchback' ? '#2563eb' : '#475569');

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paintColorHex),
    metalness: 0.65,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const bodyPaintAccent = new THREE.MeshStandardMaterial({
    color: new THREE.Color(paintColorHex).multiplyScalar(0.82),
    metalness: 0.45,
    roughness: 0.38,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xbfe0ff,
    metalness: 0.05,
    roughness: 0.06,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.88,
    ior: 1.5,
    depthWrite: false,
  });

  const headlightGlass = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.35,
    metalness: 0.1,
    roughness: 0.08,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });

  const taillightGlass = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.45,
    metalness: 0.2,
    roughness: 0.18,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    metalness: 0.94,
    roughness: 0.14,
  });

  const castAluminum = new THREE.MeshStandardMaterial({
    color: 0xaab2bf,
    metalness: 0.82,
    roughness: 0.42,
    bumpMap: metalBump,
    bumpScale: 0.004,
  });

  const machinedSteel = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.9,
    roughness: 0.2,
    bumpMap: metalBump,
    bumpScale: 0.002,
  });

  const castIron = new THREE.MeshStandardMaterial({
    color: 0x4b515c,
    metalness: 0.72,
    roughness: 0.64,
    bumpMap: metalBump,
    bumpScale: 0.006,
  });

  const darkPlastic = new THREE.MeshStandardMaterial({
    color: 0x1c212b,
    metalness: 0.08,
    roughness: 0.65,
  });

  const tireRubber = new THREE.MeshStandardMaterial({
    color: 0x15181e,
    metalness: 0.04,
    roughness: 0.88,
    bumpMap: treadBump,
    bumpScale: 0.008,
  });

  const alloyWheel = new THREE.MeshStandardMaterial({
    color: 0xcfd6e2,
    metalness: 0.88,
    roughness: 0.22,
  });

  const caliperRed = new THREE.MeshStandardMaterial({
    color: 0xc81e1e,
    metalness: 0.32,
    roughness: 0.28,
  });

  const copperBrass = new THREE.MeshStandardMaterial({
    color: 0xb08a4b,
    metalness: 0.85,
    roughness: 0.28,
  });

  const coolantTank = new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    metalness: 0.05,
    roughness: 0.35,
    transparent: true,
    opacity: 0.72,
  });

  const coolantFluid = new THREE.MeshStandardMaterial({
    color: bodyStyle === 'hatchback' ? 0xf43f5e : 0xf97316,
    emissive: bodyStyle === 'hatchback' ? 0x4c0519 : 0x431407,
    emissiveIntensity: 0.25,
    metalness: 0.05,
    roughness: 0.2,
  });

  const hoseRubber = new THREE.MeshStandardMaterial({
    color: 0x171b22,
    metalness: 0.04,
    roughness: 0.78,
  });

  const siliconeBlue = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    metalness: 0.1,
    roughness: 0.42,
  });

  const ignitionRed = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    metalness: 0.18,
    roughness: 0.38,
  });

  const interiorTrim = new THREE.MeshStandardMaterial({
    color: 0x202530,
    metalness: 0.06,
    roughness: 0.76,
  });

  const seatUpholstery = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bodyStyle === 'hatchback' ? seatMap : null,
    metalness: 0.05,
    roughness: 0.84,
  });
  if (bodyStyle !== 'hatchback') {
    seatUpholstery.color.setHex(0x2b303c);
  }

  const exhaustMetal = new THREE.MeshStandardMaterial({
    color: 0x7c746c,
    metalness: 0.78,
    roughness: 0.46,
    bumpMap: metalBump,
    bumpScale: 0.004,
  });

  const chassisSteel = new THREE.MeshStandardMaterial({
    color: 0x2a303b,
    metalness: 0.58,
    roughness: 0.58,
  });

  const allMaterials = [
    bodyPaint,
    bodyPaintAccent,
    glass,
    headlightGlass,
    taillightGlass,
    chrome,
    castAluminum,
    machinedSteel,
    castIron,
    darkPlastic,
    tireRubber,
    alloyWheel,
    caliperRed,
    copperBrass,
    coolantTank,
    coolantFluid,
    hoseRubber,
    siliconeBlue,
    ignitionRed,
    interiorTrim,
    seatUpholstery,
    exhaustMetal,
    chassisSteel,
  ];

  return {
    bodyPaint,
    bodyPaintAccent,
    glass,
    headlightGlass,
    taillightGlass,
    chrome,
    castAluminum,
    machinedSteel,
    castIron,
    darkPlastic,
    tireRubber,
    alloyWheel,
    caliperRed,
    copperBrass,
    coolantTank,
    coolantFluid,
    hoseRubber,
    siliconeBlue,
    ignitionRed,
    interiorTrim,
    seatUpholstery,
    exhaustMetal,
    chassisSteel,
    disposables: [...allMaterials, metalBump, treadBump, seatMap],
  };
}
