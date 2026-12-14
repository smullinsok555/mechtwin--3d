import * as THREE from 'three';
import type { AutomotiveMaterialPalette } from './materials';
import type { ViewModeId } from '../types/automotive';

export interface SelectablePartHandle {
  meshId: string;
  group: THREE.Group;
  basePosition: THREE.Vector3;
  explodedOffset: THREE.Vector3;
  viewModes: ViewModeId[];
  userHidden: boolean;
  ownedMaterials: THREE.MeshStandardMaterial[];
  baseEmissive: Map<THREE.MeshStandardMaterial, { hex: number; intensity: number }>;
}

export interface ArticulatedShellHandles {
  hoodPivot: THREE.Group;
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  trunkPivot: THREE.Group;
  bodyPanelsGroup: THREE.Group;
  exteriorShellGroup: THREE.Group;
  underFloorGroup: THREE.Group;
  interiorGroup: THREE.Group;
  wheelsGroup: THREE.Group;
}

export interface BuiltVehicleScene {
  root: THREE.Group;
  shell: ArticulatedShellHandles;
  parts: Map<string, SelectablePartHandle>;
  selectableMeshes: THREE.Object3D[];
  dispose: () => void;
}

export function registerPart(
  parent: THREE.Object3D,
  parts: Map<string, SelectablePartHandle>,
  selectableMeshes: THREE.Object3D[],
  meshId: string,
  basePos: [number, number, number],
  explodedOffset: [number, number, number],
  viewModes: ViewModeId[],
  buildFn: (group: THREE.Group) => void,
): THREE.Group {
  const group = new THREE.Group();
  group.name = meshId;
  group.position.set(basePos[0], basePos[1], basePos[2]);
  group.userData.meshId = meshId;

  buildFn(group);

  const ownedMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive = new Map<THREE.MeshStandardMaterial, { hex: number; intensity: number }>();
  const clonedCache = new Map<THREE.Material, THREE.MeshStandardMaterial>();

  group.traverse((obj) => {
    obj.userData.meshId = meshId;
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mat = obj.material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        let cloned = clonedCache.get(mat);
        if (!cloned) {
          cloned = mat.clone();
          clonedCache.set(mat, cloned);
          ownedMaterials.push(cloned);
          baseEmissive.set(cloned, {
            hex: cloned.emissive.getHex(),
            intensity: cloned.emissiveIntensity,
          });
        }
        obj.material = cloned;
      }
      selectableMeshes.push(obj);
    }
  });

  parent.add(group);
  parts.set(meshId, {
    meshId,
    group,
    basePosition: new THREE.Vector3(...basePos),
    explodedOffset: new THREE.Vector3(...explodedOffset),
    viewModes,
    userHidden: false,
    ownedMaterials,
    baseEmissive,
  });

  return group;
}

export function createWheelAssembly(
  radius: number,
  width: number,
  spokeCount: number,
  mats: AutomotiveMaterialPalette,
): THREE.Group {
  const wheel = new THREE.Group();

  // Outer rubber tread band (open-ended cylinder so spokes & brake rotors remain visible!)
  const tireWallThickness = radius * 0.28;
  const rimRadius = radius - tireWallThickness;

  const tireOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 32, 1, true),
    mats.tireRubber,
  );
  tireOuter.rotation.z = Math.PI / 2;
  wheel.add(tireOuter);

  // Sidewalls (outer and inner ring faces)
  for (const sx of [-width * 0.5, width * 0.5]) {
    const sidewallGeo = new THREE.RingGeometry(rimRadius * 0.96, radius, 32);
    sidewallGeo.rotateY(sx > 0 ? Math.PI / 2 : -Math.PI / 2);
    const sidewall = new THREE.Mesh(sidewallGeo, mats.tireRubber);
    sidewall.position.x = sx;
    wheel.add(sidewall);
  }

  // Hollow alloy inner barrel (open-ended cylinder)
  const barrelGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.92, 28, 1, true);
  barrelGeo.rotateZ(Math.PI / 2);
  const barrelMat = mats.chassisSteel.clone();
  barrelMat.side = THREE.DoubleSide;
  const barrel = new THREE.Mesh(barrelGeo, barrelMat);
  wheel.add(barrel);

  // Outer alloy rim lip
  const lipGeo = new THREE.TorusGeometry(rimRadius * 0.97, 0.016, 10, 28);
  lipGeo.rotateY(Math.PI / 2);
  const lipOuter = new THREE.Mesh(lipGeo, mats.alloyWheel);
  lipOuter.position.x = width * 0.44;
  wheel.add(lipOuter);

  // Open alloy spokes letting rotors/calipers show through behind
  for (let i = 0; i < spokeCount; i += 1) {
    const angle = (i / spokeCount) * Math.PI * 2;
    const spokeGeo = new THREE.BoxGeometry(0.022, rimRadius * 0.88, 0.038);
    const spoke = new THREE.Mesh(spokeGeo, mats.alloyWheel);
    spoke.position.x = width * 0.39;
    spoke.position.y = Math.cos(angle) * rimRadius * 0.48;
    spoke.position.z = Math.sin(angle) * rimRadius * 0.48;
    spoke.rotation.x = angle;
    wheel.add(spoke);
  }

  // Center hub cap + 5 lugs
  const hubGeo = new THREE.CylinderGeometry(0.058, 0.064, 0.045, 16);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, mats.chrome);
  hub.position.x = width * 0.4;
  wheel.add(hub);

  const lugGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.03, 8);
  lugGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, mats.chrome);
    lug.position.set(width * 0.41, Math.cos(angle) * 0.038, Math.sin(angle) * 0.038);
    wheel.add(lug);
  }

  return wheel;
}

export function createCylinderFromTo(
  start: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
  material: THREE.Material,
  radialSegments = 10,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = Math.max(0.001, dir.length());
  const geo = new THREE.CylinderGeometry(radius, radius, len, radialSegments);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

export function createCurvedTube(
  points: [number, number, number][],
  radius: number,
  material: THREE.Material,
  tubularSegments = 20,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, 10, false);
  return new THREE.Mesh(geo, material);
}

export function buildVehicleChassisAndShell(
  config: {
    bodyStyle: 'coupe' | 'hatchback';
    wheelbaseHalf: number;
    trackHalf: number;
    wheelRadius: number;
    wheelWidth: number;
    hoodRearZ: number;
    hoodLength: number;
    hoodY: number;
    doorFrontZ: number;
    doorLength: number;
    doorY: number;
    trunkHingeZ: number;
    trunkLength: number;
    trunkY: number;
  },
  mats: AutomotiveMaterialPalette,
): {
  shell: ArticulatedShellHandles;
  rootExtras: THREE.Group;
} {
  const exteriorShellGroup = new THREE.Group();
  exteriorShellGroup.name = 'exteriorShellGroup';

  const bodyPanelsGroup = new THREE.Group();
  bodyPanelsGroup.name = 'bodyPanelsGroup';

  const underFloorGroup = new THREE.Group();
  underFloorGroup.name = 'underFloorGroup';

  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'interiorGroup';

  const wheelsGroup = new THREE.Group();
  wheelsGroup.name = 'wheelsGroup';

  const isHatch = config.bodyStyle === 'hatchback';
  const bodyHalfW = isHatch ? 0.84 : 0.88;
  const frontZ = config.wheelbaseHalf + (isHatch ? 0.68 : 0.86);
  const rearZ = -(config.wheelbaseHalf + (isHatch ? 0.56 : 0.88));

  // Unibody floor pan & rocker frame rails
  const floorGeo = new THREE.BoxGeometry(bodyHalfW * 1.82, 0.06, frontZ - rearZ - 0.5);
  const floor = new THREE.Mesh(floorGeo, mats.chassisSteel);
  floor.position.set(0, 0.24, (frontZ + rearZ) * 0.5);
  underFloorGroup.add(floor);

  for (const sx of [-0.52, 0.52]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.08, frontZ - rearZ - 0.2),
      mats.chassisSteel,
    );
    rail.position.set(sx, 0.25, (frontZ + rearZ) * 0.5);
    underFloorGroup.add(rail);
  }

  // Firewall bulkhead + radiator core support
  const firewall = new THREE.Mesh(new THREE.BoxGeometry(bodyHalfW * 1.88, 0.68, 0.06), mats.chassisSteel);
  firewall.position.set(0, 0.66, config.hoodRearZ - 0.03);
  exteriorShellGroup.add(firewall);

  const upperTieBar = new THREE.Mesh(new THREE.BoxGeometry(bodyHalfW * 1.84, 0.05, 0.08), mats.chassisSteel);
  upperTieBar.position.set(0, 0.91, frontZ - 0.12);
  bodyPanelsGroup.add(upperTieBar);

  // Seamless side body sills, front fenders with wheel-arch bridge, and rear quarters
  for (const side of [-1, 1]) {
    // Full-length lower rocker sill
    const rocker = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.18, frontZ - rearZ - 0.35),
      mats.bodyPaintAccent,
    );
    rocker.position.set(side * (bodyHalfW - 0.04), 0.27, (frontZ + rearZ) * 0.5);
    bodyPanelsGroup.add(rocker);

    // Front fender top bridge over wheel well (seamless from door edge to front bumper)
    const frontFenderTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.34, frontZ - config.doorFrontZ + 0.08),
      mats.bodyPaint,
    );
    frontFenderTop.position.set(
      side * (bodyHalfW - 0.03),
      0.86,
      (frontZ + config.doorFrontZ) * 0.5,
    );
    bodyPanelsGroup.add(frontFenderTop);

    // Front fender apron ahead of wheel
    const frontCorner = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.42, Math.max(0.32, frontZ - (config.wheelbaseHalf + config.wheelRadius + 0.04))),
      mats.bodyPaint,
    );
    frontCorner.position.set(
      side * (bodyHalfW - 0.03),
      0.56,
      (frontZ + config.wheelbaseHalf + config.wheelRadius + 0.04) * 0.5,
    );
    bodyPanelsGroup.add(frontCorner);

    // Front fender vertical strip behind wheel meeting door A-pillar seam
    const behindWheelLen = Math.max(0.18, config.wheelbaseHalf - config.wheelRadius - 0.02 - config.doorFrontZ);
    if (behindWheelLen > 0.02) {
      const aftFender = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.44, behindWheelLen),
        mats.bodyPaint,
      );
      aftFender.position.set(
        side * (bodyHalfW - 0.03),
        0.56,
        config.doorFrontZ + behindWheelLen * 0.5,
      );
      bodyPanelsGroup.add(aftFender);
    }

    // Rear quarter top bridge + behind-wheel quarter panel meeting door seam cleanly
    const doorRearZ = config.doorFrontZ - config.doorLength;
    const rearQuarterTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.34, doorRearZ - rearZ + 0.04),
      mats.bodyPaint,
    );
    rearQuarterTop.position.set(side * (bodyHalfW - 0.03), 0.86, (doorRearZ + rearZ) * 0.5);
    bodyPanelsGroup.add(rearQuarterTop);

    const aheadRearWheelLen = Math.max(0.16, doorRearZ - (-config.wheelbaseHalf + config.wheelRadius + 0.04));
    const aheadRearQuarter = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.48, aheadRearWheelLen),
      mats.bodyPaint,
    );
    aheadRearQuarter.position.set(
      side * (bodyHalfW - 0.03),
      0.56,
      doorRearZ - aheadRearWheelLen * 0.5,
    );
    bodyPanelsGroup.add(aheadRearQuarter);

    const behindRearWheelLen = Math.max(0.24, -config.wheelbaseHalf - config.wheelRadius - 0.04 - rearZ);
    const behindRearQuarter = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.48, behindRearWheelLen),
      mats.bodyPaint,
    );
    behindRearQuarter.position.set(
      side * (bodyHalfW - 0.03),
      0.56,
      rearZ + behindRearWheelLen * 0.5,
    );
    bodyPanelsGroup.add(behindRearQuarter);

    // Structural B-Pillar
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 0.1), mats.darkPlastic);
    bPillar.position.set(side * (bodyHalfW - 0.14), 1.15, doorRearZ + 0.04);
    bPillar.rotation.z = side * 0.14;
    bodyPanelsGroup.add(bPillar);
  }

  // Full Front Bumper Fascia + Integrated Grille + Flush Headlights
  const frontBumper = new THREE.Group();
  const fBumperLower = new THREE.Mesh(new THREE.BoxGeometry(bodyHalfW * 1.96, 0.36, 0.24), mats.bodyPaint);
  fBumperLower.position.set(0, 0.44, frontZ - 0.05);
  frontBumper.add(fBumperLower);

  const fNoseHeader = new THREE.Mesh(new THREE.BoxGeometry(bodyHalfW * 1.92, 0.34, 0.22), mats.bodyPaint);
  fNoseHeader.position.set(0, 0.78, frontZ - 0.08);
  frontBumper.add(fNoseHeader);

  const fGrille = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.05), mats.darkPlastic);
  fGrille.position.set(0, 0.77, frontZ + 0.01);
  frontBumper.add(fGrille);

  const lowerDam = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.11, 0.06), mats.darkPlastic);
  lowerDam.position.set(0, 0.33, frontZ + 0.05);
  frontBumper.add(lowerDam);

  for (const side of [-1, 1]) {
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), mats.headlightGlass);
    headlight.position.set(side * 0.58, 0.78, frontZ);
    frontBumper.add(headlight);

    const fogLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 12), mats.headlightGlass);
    fogLamp.rotation.x = Math.PI / 2;
    fogLamp.position.set(side * 0.56, 0.37, frontZ + 0.06);
    frontBumper.add(fogLamp);
  }
  bodyPanelsGroup.add(frontBumper);

  // Rear Bumper + Flush Taillights + Rear Valance
  const rearBumper = new THREE.Group();
  const rBumperCore = new THREE.Mesh(new THREE.BoxGeometry(bodyHalfW * 1.96, 0.38, 0.22), mats.bodyPaint);
  rBumperCore.position.set(0, 0.44, rearZ + 0.06);
  rearBumper.add(rBumperCore);

  const rUpperPanel = new THREE.Mesh(new THREE.BoxGeometry(bodyHalfW * 1.88, 0.28, 0.16), mats.bodyPaint);
  rUpperPanel.position.set(0, 0.76, rearZ + 0.07);
  rearBumper.add(rUpperPanel);

  for (const side of [-1, 1]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.08), mats.taillightGlass);
    tail.position.set(side * 0.56, 0.82, rearZ + 0.01);
    rearBumper.add(tail);
  }
  bodyPanelsGroup.add(rearBumper);

  // Roof + Pillars + Windshield + Rear Glass
  const roofGroup = new THREE.Group();
  const roofZ = isHatch ? -0.45 : -0.35;
  const roofLen = isHatch ? 1.58 : 1.4;
  const roofTopY = isHatch ? 1.38 : 1.32;
  const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.05, roofLen), mats.bodyPaint);
  roofMesh.position.set(0, roofTopY, roofZ);
  roofGroup.add(roofMesh);

  // Cowl panel bridging windshield base to hood rear
  const cowlPanel = new THREE.Mesh(new THREE.BoxGeometry(bodyHalfW * 1.82, 0.06, 0.2), mats.darkPlastic);
  cowlPanel.position.set(0, config.hoodY - 0.02, config.hoodRearZ - 0.08);
  roofGroup.add(cowlPanel);

  // Windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.03, 0.76), mats.glass);
  windshield.position.set(0, 1.16, config.hoodRearZ - 0.34);
  windshield.rotation.x = isHatch ? 0.64 : 0.56;
  roofGroup.add(windshield);

  // A-pillars & C-pillars
  for (const side of [-1, 1]) {
    roofGroup.add(
      createCylinderFromTo(
        new THREE.Vector3(side * 0.74, 0.96, config.hoodRearZ - 0.04),
        new THREE.Vector3(side * 0.66, roofTopY, roofZ + roofLen * 0.5),
        0.038,
        mats.bodyPaintAccent,
      ),
    );
    roofGroup.add(
      createCylinderFromTo(
        new THREE.Vector3(side * 0.74, 0.98, rearZ + (isHatch ? 0.16 : 0.56)),
        new THREE.Vector3(side * 0.66, roofTopY, roofZ - roofLen * 0.5),
        0.048,
        mats.bodyPaint,
      ),
    );
  }

  if (!isHatch) {
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.03, 0.74), mats.glass);
    rearGlass.position.set(0, 1.16, roofZ - roofLen * 0.5 - 0.22);
    rearGlass.rotation.x = -0.5;
    roofGroup.add(rearGlass);
  }
  bodyPanelsGroup.add(roofGroup);

  // Hood Pivot (encloses engine bay cleanly at hoodY when closed, tilts up +48 deg when open)
  const hoodPivot = new THREE.Group();
  hoodPivot.name = 'hoodPivot';
  hoodPivot.position.set(0, config.hoodY, config.hoodRearZ);

  const hoodPanel = new THREE.Mesh(
    new THREE.BoxGeometry(bodyHalfW * 1.78, 0.065, config.hoodLength + 0.04),
    mats.bodyPaint,
  );
  hoodPanel.position.set(0, -0.008, config.hoodLength * 0.5);
  hoodPanel.rotation.x = 0.062;
  hoodPivot.add(hoodPanel);

  const hoodCrease = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.024, config.hoodLength * 0.86),
    mats.bodyPaint,
  );
  hoodCrease.position.set(0, 0.02, config.hoodLength * 0.46);
  hoodCrease.rotation.x = 0.055;
  hoodPivot.add(hoodCrease);
  bodyPanelsGroup.add(hoodPivot);

  // Left & Right Door Pivots (seamless beltline height matching fenders & quarters)
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(bodyHalfW - 0.03, config.doorY, config.doorFrontZ);
  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(-(bodyHalfW - 0.03), config.doorY, config.doorFrontZ);

  for (const [pivot, sideSign] of [
    [leftDoorPivot, 1],
    [rightDoorPivot, -1],
  ] as const) {
    const doorSkin = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.64, config.doorLength),
      mats.bodyPaint,
    );
    doorSkin.position.set(0, 0.04, -config.doorLength * 0.5);
    pivot.add(doorSkin);

    const sideWindow = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.34, config.doorLength * 0.88),
      mats.glass,
    );
    sideWindow.position.set(-sideSign * 0.06, 0.5, -config.doorLength * 0.48);
    sideWindow.rotation.z = sideSign * 0.14;
    pivot.add(sideWindow);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.09), mats.bodyPaintAccent);
    mirror.position.set(sideSign * 0.1, 0.35, -0.14);
    pivot.add(mirror);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.14), mats.darkPlastic);
    handle.position.set(sideSign * 0.055, 0.22, -config.doorLength * 0.78);
    pivot.add(handle);
  }
  bodyPanelsGroup.add(leftDoorPivot);
  bodyPanelsGroup.add(rightDoorPivot);

  // Trunk / Hatchback Liftgate Pivot
  const trunkPivot = new THREE.Group();
  trunkPivot.position.set(0, config.trunkY, config.trunkHingeZ);
  if (isHatch) {
    const hatchUpper = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.05, 0.58), mats.glass);
    hatchUpper.position.set(0, -0.15, -0.25);
    hatchUpper.rotation.x = -0.76;
    trunkPivot.add(hatchUpper);

    const hatchLower = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.38, 0.08), mats.bodyPaint);
    hatchLower.position.set(0, -0.46, -0.46);
    trunkPivot.add(hatchLower);

    const hatchSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.04, 0.16), mats.bodyPaintAccent);
    hatchSpoiler.position.set(0, 0.02, -0.08);
    trunkPivot.add(hatchSpoiler);
  } else {
    const decklid = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.05, config.trunkLength),
      mats.bodyPaint,
    );
    decklid.position.set(0, 0, -config.trunkLength * 0.5);
    trunkPivot.add(decklid);

    const nascarLip = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.09, 0.06), mats.bodyPaint);
    nascarLip.position.set(0, 0.05, -config.trunkLength + 0.04);
    trunkPivot.add(nascarLip);
  }
  bodyPanelsGroup.add(trunkPivot);

  // Interior Cabin Details (Dashboard, Gauge Cluster, Steering Wheel, Seats, Shifter)
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.3, 0.42), mats.interiorTrim);
  dash.position.set(0, 0.78, config.hoodRearZ - 0.25);
  interiorGroup.add(dash);

  const gaugePod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.18), mats.darkPlastic);
  gaugePod.position.set(-0.36, 0.94, config.hoodRearZ - 0.32);
  interiorGroup.add(gaugePod);

  const steeringCol = createCylinderFromTo(
    new THREE.Vector3(-0.38, 0.78, config.hoodRearZ - 0.12),
    new THREE.Vector3(-0.38, 0.88, config.hoodRearZ - 0.52),
    0.03,
    mats.darkPlastic,
  );
  interiorGroup.add(steeringCol);

  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 10, 24), mats.darkPlastic);
  wheelRim.position.set(-0.38, 0.88, config.hoodRearZ - 0.54);
  wheelRim.rotation.x = 0.28;
  interiorGroup.add(wheelRim);

  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 1.15), mats.interiorTrim);
  consoleBox.position.set(0, 0.4, 0.15);
  interiorGroup.add(consoleBox);

  const shifterBoot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.06, 0.12, 12),
    mats.darkPlastic,
  );
  shifterBoot.position.set(0, 0.56, 0.36);
  interiorGroup.add(shifterBoot);

  const shifterKnob = new THREE.Mesh(
    isHatch ? new THREE.SphereGeometry(0.034, 14, 14) : new THREE.BoxGeometry(0.075, 0.04, 0.045),
    isHatch ? mats.chrome : mats.darkPlastic,
  );
  shifterKnob.position.set(0, 0.64, 0.36);
  interiorGroup.add(shifterKnob);

  for (const sx of [-0.38, 0.38]) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.48), mats.seatUpholstery);
    cushion.position.set(sx, 0.42, -0.05);
    interiorGroup.add(cushion);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.12), mats.seatUpholstery);
    backrest.position.set(sx, 0.72, -0.28);
    backrest.rotation.x = -0.18;
    interiorGroup.add(backrest);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.09), mats.seatUpholstery);
    headrest.position.set(sx, 1.07, -0.34);
    interiorGroup.add(headrest);
  }

  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.46), mats.seatUpholstery);
  rearBench.position.set(0, 0.44, -0.82);
  interiorGroup.add(rearBench);

  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.52, 0.12), mats.seatUpholstery);
  rearBack.position.set(0, 0.72, -1.04);
  rearBack.rotation.x = -0.2;
  interiorGroup.add(rearBack);

  const spokeCount = isHatch ? 6 : 5;
  const wheelCoords: [number, number, number, number][] = [
    [config.trackHalf, config.wheelRadius, config.wheelbaseHalf, 0],
    [-config.trackHalf, config.wheelRadius, config.wheelbaseHalf, Math.PI],
    [config.trackHalf, config.wheelRadius, -config.wheelbaseHalf, 0],
    [-config.trackHalf, config.wheelRadius, -config.wheelbaseHalf, Math.PI],
  ];
  for (const [wx, wy, wz, rotY] of wheelCoords) {
    const w = createWheelAssembly(config.wheelRadius, config.wheelWidth, spokeCount, mats);
    w.position.set(wx, wy, wz);
    w.rotation.y = rotY;
    wheelsGroup.add(w);
  }

  exteriorShellGroup.add(bodyPanelsGroup);
  exteriorShellGroup.add(underFloorGroup);
  exteriorShellGroup.add(interiorGroup);
  exteriorShellGroup.add(wheelsGroup);

  return {
    shell: {
      hoodPivot,
      leftDoorPivot,
      rightDoorPivot,
      trunkPivot,
      bodyPanelsGroup,
      exteriorShellGroup,
      underFloorGroup,
      interiorGroup,
      wheelsGroup,
    },
    rootExtras: exteriorShellGroup,
  };
}
