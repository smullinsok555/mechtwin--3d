import * as THREE from 'three';
import type { ComponentNode } from '../types/automotive';
import { createAutomotiveMaterials } from './materials';
import {
  buildVehicleChassisAndShell,
  createCurvedTube,
  createCylinderFromTo,
  registerPart,
  type BuiltVehicleScene,
  type SelectablePartHandle,
} from './vehicleBuilderCommon';

export function buildMonteCarlo3D(
  components: ComponentNode[],
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): BuiltVehicleScene {
  const mats = createAutomotiveMaterials('#8C1D24', 'coupe', isSoftwareGl, maxAnisotropy);
  const root = new THREE.Group();
  root.name = 'monteCarloRoot';

  const { shell, rootExtras } = buildVehicleChassisAndShell(
    {
      bodyStyle: 'coupe',
      wheelbaseHalf: 1.38,
      trackHalf: 0.82,
      wheelRadius: 0.34,
      wheelWidth: 0.22,
      hoodRearZ: 0.92,
      hoodLength: 1.24,
      hoodY: 1.03,
      doorFrontZ: 0.72,
      doorLength: 1.18,
      doorY: 0.62,
      trunkHingeZ: -1.38,
      trunkLength: 0.78,
      trunkY: 1.0,
    },
    mats,
  );
  root.add(rootExtras);

  const mechGroup = new THREE.Group();
  mechGroup.name = 'monteCarloMechanical';
  root.add(mechGroup);

  const parts = new Map<string, SelectablePartHandle>();
  const selectableMeshes: THREE.Object3D[] = [];
  const metaMap = new Map(components.map((c) => [c.meshId, c]));

  const addPart = (meshId: string, buildFn: (group: THREE.Group) => void) => {
    const meta = metaMap.get(meshId);
    if (!meta) return;
    registerPart(
      mechGroup,
      parts,
      selectableMeshes,
      meshId,
      meta.cameraTarget,
      meta.explodedOffset,
      meta.viewModes,
      buildFn,
    );
  };

  // 1. GM 3800 Series II Engine Block & 90° V6 Heads [0.05, 0.72, 1.38]
  addPart('mc_engine_block', (g) => {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.44), mats.castIron);
    block.position.y = -0.05;
    g.add(block);

    const oilPan = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.4), mats.darkPlastic);
    oilPan.position.y = -0.23;
    g.add(oilPan);

    // Front & Rear 90-deg V6 Cylinder Banks (transverse: banks face +Z and -Z)
    for (const dir of [-1, 1]) {
      const bank = new THREE.Group();
      bank.position.set(0, 0.08, dir * 0.14);
      bank.rotation.x = dir * 0.52;

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.11, 0.18), mats.castIron);
      bank.add(head);

      const valveCover = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.15), mats.castAluminum);
      valveCover.position.y = 0.08;
      bank.add(valveCover);

      g.add(bank);
    }

    // Harmonic balancer & serpentine pulleys on +X accessory drive face
    const crankPulley = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.04, 20),
      mats.castIron,
    );
    crankPulley.rotation.z = Math.PI / 2;
    crankPulley.position.set(0.26, -0.08, 0.02);
    g.add(crankPulley);

    const tensionerPulley = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.035, 16),
      mats.machinedSteel,
    );
    tensionerPulley.rotation.z = Math.PI / 2;
    tensionerPulley.position.set(0.26, 0.08, -0.04);
    g.add(tensionerPulley);

    // Oil fill cap
    const oilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 12), mats.darkPlastic);
    oilCap.position.set(-0.1, 0.19, 0.16);
    g.add(oilCap);
  });

  // 2. Upper & Lower Intake Manifold Assembly (UIM / LIM) [0.05, 0.94, 1.38]
  addPart('mc_intake_manifold', (g) => {
    const lim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.24), mats.castAluminum);
    lim.position.y = -0.05;
    g.add(lim);

    const uimPlenum = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.26), mats.darkPlastic);
    uimPlenum.position.y = 0.03;
    g.add(uimPlenum);

    for (let i = -1; i <= 1; i += 1) {
      const runner = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 12), mats.darkPlastic);
      runner.rotation.x = Math.PI / 2;
      runner.position.set(i * 0.13, 0.07, 0);
      g.add(runner);
    }

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.12, 16), mats.darkPlastic);
    neck.rotation.z = Math.PI / 2;
    neck.position.set(-0.24, 0.02, 0);
    g.add(neck);
  });

  // 3. Cable-Driven Throttle Body [-0.26, 0.95, 1.38]
  addPart('mc_throttle_body', (g) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.11, 18), mats.castAluminum);
    housing.rotation.z = Math.PI / 2;
    g.add(housing);

    const iac = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.065, 12), mats.darkPlastic);
    iac.position.set(0, 0.06, 0.03);
    g.add(iac);

    const tps = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.045, 0.045), mats.darkPlastic);
    tps.position.set(0, 0.01, 0.065);
    g.add(tps);

    const camWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 14), mats.machinedSteel);
    camWheel.rotation.x = Math.PI / 2;
    camWheel.position.set(0, 0.02, -0.065);
    g.add(camWheel);
  });

  // 4. MAF Sensor [-0.46, 0.94, 1.46]
  addPart('mc_maf_sensor', (g) => {
    const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.18, 16), mats.darkPlastic);
    duct.rotation.z = Math.PI / 2;
    g.add(duct);

    const sensorMod = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.05), mats.darkPlastic);
    sensorMod.position.set(0, 0.05, 0);
    g.add(sensorMod);

    const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.2), mats.darkPlastic);
    airbox.position.set(-0.16, -0.04, 0.02);
    g.add(airbox);
  });

  // 5. DIS 3-Coil Waste-Spark Pack & ICM [-0.22, 0.88, 1.56]
  addPart('mc_ignition_coils', (g) => {
    const icmBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.11), mats.castAluminum);
    g.add(icmBase);
    for (let i = -1; i <= 1; i += 1) {
      const coil = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.09), mats.darkPlastic);
      coil.position.set(i * 0.07, 0.048, 0);
      g.add(coil);

      for (const tz of [-0.026, 0.026]) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.032, 10), mats.machinedSteel);
        tower.position.set(i * 0.07, 0.09, tz);
        g.add(tower);
      }
    }
  });

  // 6. Spark Plugs & 7mm Ignition Wires [0.05, 0.85, 1.48]
  addPart('mc_spark_plugs', (g) => {
    for (let i = -1; i <= 1; i += 1) {
      const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.06, 10), mats.chrome);
      plug.position.set(i * 0.13, -0.02, 0.06);
      plug.rotation.x = 0.7;
      g.add(plug);

      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 10), mats.ignitionRed);
      boot.position.set(i * 0.13, 0.01, 0.09);
      boot.rotation.x = 0.7;
      g.add(boot);

      g.add(
        createCurvedTube(
          [
            [i * 0.13, 0.02, 0.1],
            [i * 0.11 - 0.08, 0.06, 0.12],
            [-0.27 + i * 0.04, 0.04, 0.08],
          ],
          0.006,
          mats.hoseRubber,
          12,
        ),
      );
    }
  });

  // 7. Sequential Fuel Injectors & Rail [0.05, 0.89, 1.38]
  addPart('mc_fuel_injectors', (g) => {
    for (const rz of [-0.1, 0.1]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.4, 12), mats.machinedSteel);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, 0.02, rz);
      g.add(rail);
      for (let i = -1; i <= 1; i += 1) {
        const inj = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.01, 0.055, 10), mats.darkPlastic);
        inj.position.set(i * 0.13, -0.015, rz);
        g.add(inj);
      }
    }
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 10), mats.machinedSteel);
    cross.rotation.x = Math.PI / 2;
    cross.position.set(0.19, 0.02, 0);
    g.add(cross);
  });

  // 8. Crankshaft Position Sensor [0.38, 0.56, 1.38]
  addPart('mc_ckp_sensor', (g) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 12), mats.darkPlastic);
    body.rotation.z = Math.PI / 2;
    g.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.008, 8, 20), mats.machinedSteel);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(-0.04, 0, 0);
    g.add(ring);
  });

  // 9. Camshaft Position Sensor [0.35, 0.78, 1.48]
  addPart('mc_cmp_sensor', (g) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.075, 12), mats.darkPlastic);
    housing.rotation.x = Math.PI / 2;
    g.add(housing);
    const plug = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.03), mats.copperBrass);
    plug.position.set(0, 0.025, 0.03);
    g.add(plug);
  });

  // 10. Upper Dogbone Engine Struts & Lower Mount [0.22, 0.72, 1.72]
  addPart('mc_engine_mounts', (g) => {
    for (const sx of [-0.34, 0.08]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.24), mats.castAluminum);
      strut.position.set(sx, 0.18, 0.04);
      g.add(strut);
      for (const bz of [-0.1, 0.1]) {
        const bush = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 12), mats.hoseRubber);
        bush.rotation.z = Math.PI / 2;
        bush.position.set(sx, 0.18, bz + 0.04);
        g.add(bush);
      }
    }
    const lowerMount = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.11, 14), mats.hoseRubber);
    lowerMount.position.set(-0.06, -0.22, -0.06);
    g.add(lowerMount);
  });

  // 11. PCV Valve [0.16, 0.99, 1.44]
  addPart('mc_pcv_valve', (g) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.05, 14), mats.darkPlastic);
    g.add(cap);
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 10), mats.machinedSteel);
    valve.position.y = -0.03;
    g.add(valve);
  });

  // 12. Oil Filter & Pump Housing [0.38, 0.44, 1.44]
  addPart('mc_oil_filter', (g) => {
    const adapter = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), mats.castAluminum);
    g.add(adapter);
    const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.11, 16), mats.siliconeBlue);
    filter.position.set(0.04, -0.06, 0.02);
    filter.rotation.z = -0.35;
    g.add(filter);
  });

  // 13. Crossflow Aluminum Radiator [0, 0.72, 1.88]
  addPart('mc_radiator', (g) => {
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.38, 0.05), mats.castAluminum);
    g.add(core);
    for (const sx of [-0.41, 0.41]) {
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.4, 0.07), mats.darkPlastic);
      tank.position.x = sx;
      g.add(tank);
    }
    const radCap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 12), mats.machinedSteel);
    radCap.position.set(0.38, 0.21, 0);
    g.add(radCap);
  });

  // 14. Belt-Driven Water Pump [0.38, 0.78, 1.38]
  addPart('mc_water_pump', (g) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.06, 16), mats.castAluminum);
    housing.rotation.z = Math.PI / 2;
    g.add(housing);
    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.032, 18), mats.darkPlastic);
    pulley.rotation.z = Math.PI / 2;
    pulley.position.x = 0.05;
    g.add(pulley);
  });

  // 15. Thermostat & Bleeder [-0.18, 0.88, 1.56]
  addPart('mc_thermostat', (g) => {
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.044, 0.075, 14), mats.castAluminum);
    g.add(neck);
    const bleeder = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.025, 8), mats.copperBrass);
    bleeder.position.set(0, 0.048, 0);
    g.add(bleeder);
  });

  // 16. Dual Electric Cooling Fans [0, 0.72, 1.78]
  addPart('mc_cooling_fans', (g) => {
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 0.04), mats.darkPlastic);
    g.add(shroud);
    for (const sx of [-0.19, 0.19]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.014, 8, 22), mats.darkPlastic);
      ring.position.set(sx, 0, -0.015);
      g.add(ring);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.035, 12), mats.machinedSteel);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(sx, 0, -0.015);
      g.add(hub);
      for (let b = 0; b < 5; b += 1) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.11, 0.008), mats.darkPlastic);
        const angle = (b / 5) * Math.PI * 2;
        blade.position.set(sx + Math.cos(angle) * 0.07, Math.sin(angle) * 0.07, -0.015);
        blade.rotation.z = angle;
        blade.rotation.x = 0.35;
        g.add(blade);
      }
    }
  });

  // 17. Coolant Recovery Tank [0.58, 0.82, 1.72]
  addPart('mc_coolant_reservoir', (g) => {
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.16), mats.coolantTank);
    g.add(tank);
    const fluid = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.14), mats.coolantFluid);
    fluid.position.y = -0.025;
    g.add(fluid);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 12), mats.darkPlastic);
    cap.position.y = 0.09;
    g.add(cap);
  });

  // 18. GM 4T65-E Automatic Transaxle [-0.36, 0.58, 1.38]
  addPart('mc_trans_assembly', (g) => {
    const caseMain = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.42), mats.castAluminum);
    g.add(caseMain);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.16, 18), mats.castAluminum);
    bell.rotation.z = Math.PI / 2;
    bell.position.set(0.18, 0.02, 0);
    g.add(bell);
    const pan = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.34), mats.darkPlastic);
    pan.position.set(-0.04, -0.16, 0);
    g.add(pan);
  });

  // 19. Lock-Up Torque Converter [-0.14, 0.62, 1.38]
  addPart('mc_torque_converter', (g) => {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 20), mats.machinedSteel);
    drum.rotation.z = Math.PI / 2;
    g.add(drum);
    const flexplate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.015, 22), mats.castIron);
    flexplate.rotation.z = Math.PI / 2;
    flexplate.position.x = 0.065;
    g.add(flexplate);
  });

  // 20. Transmission Mount & Shift Cable [-0.46, 0.48, 1.38]
  addPart('mc_trans_mount', (g) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.14), mats.chassisSteel);
    g.add(bracket);
    const rubber = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.07, 12), mats.hoseRubber);
    rubber.position.y = -0.05;
    g.add(rubber);
    g.add(createCurvedTube([[0, 0.05, 0], [0.05, 0.08, -0.25], [0.22, -0.02, -0.65]], 0.008, mats.hoseRubber, 12));
  });

  // 21. 17-Gal Fuel Tank & In-Tank Pump Module [0, 0.35, -1.1]
  addPart('mc_fuel_tank', (g) => {
    const tank = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.2, 0.64), mats.darkPlastic);
    g.add(tank);
    const pumpRing = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16), mats.machinedSteel);
    pumpRing.position.set(0.15, 0.11, 0);
    g.add(pumpRing);
    for (const sx of [-0.36, 0.36]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.68), mats.chassisSteel);
      strap.position.x = sx;
      g.add(strap);
    }
  });

  // 22. Inline Fuel Filter [-0.55, 0.32, -0.55]
  addPart('mc_fuel_filter', (g) => {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.14, 14), mats.chrome);
    can.rotation.x = Math.PI / 2;
    g.add(can);
    const line1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 8), mats.machinedSteel);
    line1.rotation.x = Math.PI / 2;
    g.add(line1);
  });

  // 23. Fuel Pressure Regulator [-0.12, 0.91, 1.32]
  addPart('mc_fpr', (g) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.055, 14), mats.chrome);
    g.add(body);
    const nip = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.03, 8), mats.copperBrass);
    nip.position.y = 0.035;
    g.add(nip);
  });

  // 24. Floating Brake Calipers & Pads [0.76, 0.38, 1.38] (front left anchor + right front visual sibling)
  addPart('mc_front_calipers', (g) => {
    const addCaliper = (ox: number, oz: number) => {
      const cal = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.14, 0.11), mats.caliperRed);
      cal.position.set(ox, 0, oz - 0.1);
      g.add(cal);
    };
    addCaliper(0, 0);
    addCaliper(-1.52, 0);
  });

  // 25. Vented Front & Solid Rear Brake Rotors [0.76, 0.34, 1.38]
  addPart('mc_brake_rotors', (g) => {
    const addRotor = (ox: number, oz: number, r: number) => {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.028, 24), mats.machinedSteel);
      disc.rotation.z = Math.PI / 2;
      disc.position.set(ox, 0, oz);
      g.add(disc);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.48, 0.05, 16), mats.castIron);
      hat.rotation.z = Math.PI / 2;
      hat.position.set(ox, 0, oz);
      g.add(hat);
    };
    addRotor(0, 0, 0.165);
    addRotor(-1.52, 0, 0.165);
    addRotor(0, -2.76, 0.145);
    addRotor(-1.52, -2.76, 0.145);
  });

  // 26. Master Cylinder, Booster & EBCM [-0.46, 0.88, 1.05]
  addPart('mc_master_cylinder', (g) => {
    const booster = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 20), mats.darkPlastic);
    booster.rotation.x = Math.PI / 2;
    g.add(booster);
    const mc = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 14), mats.castAluminum);
    mc.rotation.x = Math.PI / 2;
    mc.position.z = 0.11;
    g.add(mc);
    const res = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.12), mats.coolantTank);
    res.position.set(0, 0.05, 0.11);
    g.add(res);
    const ebcm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.09), mats.castAluminum);
    ebcm.position.set(0.12, -0.1, 0.14);
    g.add(ebcm);
  });

  // 27. ABS Wheel Speed Sensors [0.68, 0.36, 1.38]
  addPart('mc_wheel_speed_sensor', (g) => {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 14), mats.castIron);
    hub.rotation.z = Math.PI / 2;
    g.add(hub);
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.05), mats.darkPlastic);
    sensor.position.set(-0.04, 0.05, 0);
    g.add(sensor);
    g.add(createCurvedTube([[-0.04, 0.06, 0], [-0.14, 0.18, -0.05], [-0.2, 0.32, -0.1]], 0.005, mats.hoseRubber, 10));
  });

  // 28. MacPherson Front & Tri-Link Rear Struts [0.64, 0.68, 1.38]
  addPart('mc_front_struts', (g) => {
    const addStrut = (ox: number, oz: number) => {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 12), mats.darkPlastic);
      tube.position.set(ox, -0.04, oz);
      g.add(tube);
      for (let r = -2; r <= 2; r += 1) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.011, 8, 16), mats.ignitionRed);
        coil.rotation.x = Math.PI / 2 + 0.12;
        coil.position.set(ox, r * 0.045 + 0.04, oz);
        g.add(coil);
      }
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 14), mats.chassisSteel);
      mount.position.set(ox, 0.2, oz);
      g.add(mount);
    };
    addStrut(0, 0);
    addStrut(-1.28, 0);
    addStrut(0, -2.76);
    addStrut(-1.28, -2.76);
  });

  // 29. Lower Control Arms, Ball Joints & Tie Rods [0.46, 0.32, 1.38]
  addPart('mc_control_arms', (g) => {
    for (const ox of [0, -0.92]) {
      const dir = ox === 0 ? 1 : -1;
      const arm1 = createCylinderFromTo(new THREE.Vector3(ox - dir * 0.22, 0, -0.1), new THREE.Vector3(ox + dir * 0.18, 0, 0), 0.024, mats.chassisSteel);
      const arm2 = createCylinderFromTo(new THREE.Vector3(ox - dir * 0.22, 0, 0.14), new THREE.Vector3(ox + dir * 0.18, 0, 0), 0.024, mats.chassisSteel);
      g.add(arm1, arm2);
      const bj = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), mats.machinedSteel);
      bj.position.set(ox + dir * 0.18, 0.01, 0);
      g.add(bj);
    }
  });

  // 30. Front CV Half-Shafts [0.45, 0.42, 1.38]
  addPart('mc_cv_axles', (g) => {
    const addAxle = (startX: number, endX: number) => {
      g.add(createCylinderFromTo(new THREE.Vector3(startX, 0, 0), new THREE.Vector3(endX, -0.04, 0), 0.022, mats.machinedSteel));
      for (const bx of [startX + (endX - startX) * 0.18, startX + (endX - startX) * 0.84]) {
        const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.03, 0.08, 12), mats.hoseRubber);
        boot.rotation.z = Math.PI / 2;
        boot.position.set(bx, -0.02, 0);
        g.add(boot);
      }
    };
    addAxle(-0.4, 0.28);
    addAxle(-0.62, -1.18);
  });

  // 31. Hydraulic Steering Rack & PS Pump [0, 0.34, 1.15]
  addPart('mc_steering_rack', (g) => {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.96, 14), mats.castAluminum);
    tube.rotation.z = Math.PI / 2;
    g.add(tube);
    for (const sx of [-0.54, 0.54]) {
      const bellow = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.022, 0.16, 12), mats.hoseRubber);
      bellow.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      bellow.position.x = sx;
      g.add(bellow);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), mats.machinedSteel);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(sx + (sx > 0 ? 0.14 : -0.14), 0, 0.04);
      g.add(rod);
    }
    const pinion = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 12), mats.castAluminum);
    pinion.position.set(-0.36, 0.06, -0.02);
    pinion.rotation.x = -0.35;
    g.add(pinion);
  });

  // 32. 105A/125A Alternator [0.34, 0.94, 1.5]
  addPart('mc_alternator', (g) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.11, 18), mats.castAluminum);
    housing.rotation.z = Math.PI / 2;
    g.add(housing);
    const stator = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.03, 18), mats.copperBrass);
    stator.rotation.z = Math.PI / 2;
    g.add(stator);
    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.035, 16), mats.machinedSteel);
    pulley.rotation.z = Math.PI / 2;
    pulley.position.x = 0.075;
    g.add(pulley);
  });

  // 33. 12V PMGR Starter Motor [0.18, 0.42, 1.52]
  addPart('mc_starter', (g) => {
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.18, 14), mats.castIron);
    motor.rotation.z = Math.PI / 2;
    g.add(motor);
    const solenoid = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 12), mats.machinedSteel);
    solenoid.rotation.z = Math.PI / 2;
    solenoid.position.set(0.02, 0.052, 0);
    g.add(solenoid);
  });

  // 34. 12V Battery & Underhood Fuse Block [0.62, 0.78, 1.56]
  addPart('mc_battery', (g) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.17), mats.darkPlastic);
    g.add(box);
    const topLid = new THREE.Mesh(new THREE.BoxGeometry(0.224, 0.025, 0.174), mats.ignitionRed);
    topLid.position.y = 0.095;
    g.add(topLid);
    const posTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.025, 10), mats.ignitionRed);
    posTerm.rotation.x = Math.PI / 2;
    posTerm.position.set(-0.06, 0.05, 0.095);
    g.add(posTerm);
    const fuseBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.18), mats.darkPlastic);
    fuseBox.position.set(0, -0.02, -0.22);
    g.add(fuseBox);
  });

  // 35. Powertrain Control Module [-0.62, 0.72, 1.56]
  addPart('mc_pcm', (g) => {
    const finBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.05), mats.castAluminum);
    g.add(finBox);
    for (let i = -2; i <= 2; i += 1) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.008, 0.06), mats.castAluminum);
      fin.position.y = i * 0.03;
      g.add(fin);
    }
    const plug1 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.03), mats.siliconeBlue);
    plug1.position.set(-0.03, 0.09, 0);
    g.add(plug1);
    const plug2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.03), mats.ignitionRed);
    plug2.position.set(0.03, 0.09, 0);
    g.add(plug2);
  });

  // 36. Front & Rear Exhaust Manifolds + Crossover [0.05, 0.72, 1.56]
  addPart('mc_exhaust_manifold', (g) => {
    const frontLog = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.42, 12), mats.exhaustMetal);
    frontLog.rotation.z = Math.PI / 2;
    g.add(frontLog);
    const rearLog = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.42, 12), mats.exhaustMetal);
    rearLog.rotation.z = Math.PI / 2;
    rearLog.position.set(0, 0, -0.36);
    g.add(rearLog);
    g.add(createCurvedTube([[0.2, 0, 0], [0.24, 0.02, -0.18], [0.2, 0, -0.36]], 0.022, mats.exhaustMetal, 14));
    g.add(createCurvedTube([[-0.05, 0, -0.36], [-0.05, -0.24, -0.52], [-0.05, -0.44, -0.82]], 0.026, mats.exhaustMetal, 16));
  });

  // 37. Catalytic Converter & O2 Sensors [0, 0.25, 0.25]
  addPart('mc_catalytic_converter', (g) => {
    const cat = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.34, 16), mats.exhaustMetal);
    cat.rotation.x = Math.PI / 2;
    g.add(cat);
    for (const cz of [-0.26, 0.26]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 12), mats.exhaustMetal);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.z = cz;
      g.add(pipe);
    }
    const o2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 8), mats.chrome);
    o2.position.set(0.04, 0.05, -0.2);
    o2.rotation.z = -0.5;
    g.add(o2);
  });

  // 38. Center Resonator & Dual Rear Mufflers [0, 0.26, -1.75]
  addPart('mc_mufflers', (g) => {
    g.add(createCurvedTube([[0, 0.02, 1.4], [0, 0.02, 0.65]], 0.026, mats.exhaustMetal, 10));
    const res = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 14), mats.exhaustMetal);
    res.rotation.x = Math.PI / 2;
    res.position.set(0, 0.02, 0.95);
    g.add(res);

    for (const sx of [-0.46, 0.46]) {
      g.add(createCurvedTube([[0, 0.02, 0.55], [sx * 0.65, 0.02, 0.25], [sx, 0, -0.05]], 0.024, mats.exhaustMetal, 12));
      const muf = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.36), mats.exhaustMetal);
      muf.position.set(sx, 0, -0.2);
      g.add(muf);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.14, 14), mats.chrome);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(sx, -0.01, -0.44);
      g.add(tip);
    }
  });

  // 39. V5 A/C Compressor [0.38, 0.56, 1.56]
  addPart('mc_ac_compressor', (g) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.16, 16), mats.castAluminum);
    body.rotation.z = Math.PI / 2;
    g.add(body);
    const clutch = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.03, 18), mats.darkPlastic);
    clutch.rotation.z = Math.PI / 2;
    clutch.position.x = 0.095;
    g.add(clutch);
  });

  // 40. A/C Condenser [0, 0.72, 1.98]
  addPart('mc_ac_condenser', (g) => {
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 0.024), mats.machinedSteel);
    g.add(core);
    const dryer = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 12), mats.castAluminum);
    dryer.position.set(0.41, 0.02, 0);
    g.add(dryer);
  });

  return {
    root,
    shell,
    parts,
    selectableMeshes,
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
      parts.forEach((p) => p.ownedMaterials.forEach((m) => m.dispose()));
      mats.disposables.forEach((d) => d.dispose());
    },
  };
}
