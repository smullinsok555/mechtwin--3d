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

export function buildGti3D(
  components: ComponentNode[],
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): BuiltVehicleScene {
  const mats = createAutomotiveMaterials('#1D4ED8', 'hatchback', isSoftwareGl, maxAnisotropy);
  const root = new THREE.Group();
  root.name = 'gtiRoot';

  const { shell, rootExtras } = buildVehicleChassisAndShell(
    {
      bodyStyle: 'hatchback',
      wheelbaseHalf: 1.26,
      trackHalf: 0.79,
      wheelRadius: 0.32,
      wheelWidth: 0.21,
      hoodRearZ: 0.92,
      hoodLength: 1.04,
      hoodY: 1.01,
      doorFrontZ: 0.74,
      doorLength: 1.12,
      doorY: 0.62,
      trunkHingeZ: -1.16,
      trunkLength: 0.58,
      trunkY: 1.36,
    },
    mats,
  );
  root.add(rootExtras);

  const mechGroup = new THREE.Group();
  mechGroup.name = 'gtiMechanical';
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

  // 1. VW 1.8T Engine Block & 20V DOHC Head [0.08, 0.72, 1.38]
  addPart('gti_engine_block', (g) => {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.22), mats.castIron);
    block.position.y = -0.06;
    g.add(block);
    const oilPan = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.2), mats.castAluminum);
    oilPan.position.y = -0.22;
    g.add(oilPan);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.24), mats.castAluminum);
    head.position.y = 0.08;
    g.add(head);
    const valveCover = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.21), mats.castAluminum);
    valveCover.position.y = 0.17;
    g.add(valveCover);
    const oilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.028, 12), mats.darkPlastic);
    oilCap.position.set(0.14, 0.21, 0.05);
    g.add(oilCap);
  });

  // 2. BorgWarner K03 Turbocharger & Exhaust Manifold [0.06, 0.68, 1.06]
  addPart('gti_turbocharger', (g) => {
    const mani = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.08), mats.exhaustMetal);
    mani.position.set(0, 0.07, 0.12);
    g.add(mani);
    const turbine = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.032, 12, 22), mats.exhaustMetal);
    turbine.rotation.y = Math.PI / 2;
    turbine.position.set(-0.04, 0, 0);
    g.add(turbine);
    const comp = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.034, 12, 22), mats.castAluminum);
    comp.rotation.y = Math.PI / 2;
    comp.position.set(0.05, 0, 0);
    g.add(comp);
    const wastegate = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 12), mats.copperBrass);
    wastegate.rotation.x = Math.PI / 2;
    wastegate.position.set(0, 0.09, -0.05);
    g.add(wastegate);
  });

  // 3. Side-Mount Intercooler (SMIC) & Charge Piping [0.64, 0.45, 1.82]
  addPart('gti_intercooler', (g) => {
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), mats.castAluminum);
    g.add(core);
    for (const sy of [-0.125, 0.125]) {
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.04, 0.165), mats.darkPlastic);
      tank.position.y = sy;
      g.add(tank);
    }
    g.add(createCurvedTube([[0, 0.14, 0], [-0.12, 0.28, -0.14], [-0.52, 0.36, -0.25]], 0.026, mats.siliconeBlue, 14));
    g.add(createCurvedTube([[0, -0.14, 0], [-0.25, -0.1, -0.28], [-0.46, 0.2, -0.68]], 0.026, mats.hoseRubber, 14));
  });

  // 4. 710N Diverter Valve [-0.22, 0.88, 1.38]
  addPart('gti_diverter_valve', (g) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.07, 14), mats.darkPlastic);
    g.add(body);
    const port = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.045, 10), mats.darkPlastic);
    port.rotation.z = Math.PI / 2;
    port.position.set(0.03, -0.01, 0);
    g.add(port);
    const vac = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.025, 8), mats.copperBrass);
    vac.position.y = 0.045;
    g.add(vac);
  });

  // 5. N75 Boost Solenoid [-0.32, 0.85, 1.32]
  addPart('gti_n75_valve', (g) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.055, 12), mats.darkPlastic);
    g.add(body);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.026, 0.03), mats.exhaustMetal);
    cap.position.y = 0.035;
    g.add(cap);
  });

  // 6. Bosch MAF Sensor [-0.52, 0.85, 1.48]
  addPart('gti_maf_sensor', (g) => {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.16, 16), mats.darkPlastic);
    tube.rotation.z = Math.PI / 2;
    g.add(tube);
    const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.22), mats.darkPlastic);
    airbox.position.set(-0.15, -0.03, 0.04);
    g.add(airbox);
    g.add(createCurvedTube([[0.08, 0, 0], [0.28, -0.05, -0.18], [0.56, -0.16, -0.4]], 0.034, mats.hoseRubber, 14));
  });

  // 7. 4x Coil-on-Plug Ignition Coils [0.08, 0.94, 1.38]
  addPart('gti_ignition_coils', (g) => {
    for (let i = 0; i < 4; i += 1) {
      const x = (i - 1.5) * 0.095;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 10), mats.machinedSteel);
      stem.position.set(x, -0.01, 0);
      g.add(stem);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.028, 0.048), mats.ignitionRed);
      head.position.set(x, 0.03, 0);
      g.add(head);
    }
  });

  // 8. 4x NGK Spark Plugs [0.08, 0.89, 1.38]
  addPart('gti_spark_plugs', (g) => {
    for (let i = 0; i < 4; i += 1) {
      const x = (i - 1.5) * 0.095;
      const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.065, 10), mats.chrome);
      plug.position.set(x, 0, 0);
      g.add(plug);
    }
  });

  // 9. Drive-by-Wire Throttle Body [-0.24, 0.86, 1.56]
  addPart('gti_throttle_body', (g) => {
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 16), mats.castAluminum);
    bore.rotation.z = Math.PI / 2;
    g.add(bore);
    const motor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 0.045), mats.darkPlastic);
    motor.position.set(0, 0.04, 0.045);
    g.add(motor);
  });

  // 10. 1.8T PCV System & Suction Jet Pump [0.08, 0.78, 1.56]
  addPart('gti_pcv_system', (g) => {
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.032, 14), mats.darkPlastic);
    puck.position.set(-0.22, 0.14, -0.2);
    g.add(puck);
    g.add(createCurvedTube([[0, 0, 0.05], [-0.1, 0.06, 0.04], [-0.2, 0.1, -0.05]], 0.012, mats.hoseRubber, 12));
    const jetPump = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.06, 10), mats.darkPlastic);
    jetPump.rotation.z = Math.PI / 2;
    jetPump.position.set(-0.18, 0.1, -0.1);
    g.add(jetPump);
  });

  // 11. Timing Belt, Tensioner & Idler [0.36, 0.72, 1.38]
  addPart('gti_timing_belt', (g) => {
    const camGear = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 20), mats.machinedSteel);
    camGear.rotation.z = Math.PI / 2;
    camGear.position.set(0, 0.1, 0);
    g.add(camGear);
    const crankGear = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 16), mats.castIron);
    crankGear.rotation.z = Math.PI / 2;
    crankGear.position.set(0, -0.12, 0);
    g.add(crankGear);
    const tensioner = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.032, 14), mats.chrome);
    tensioner.rotation.z = Math.PI / 2;
    tensioner.position.set(0, 0, 0.065);
    g.add(tensioner);
    const beltLoop = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.28, 0.14), mats.hoseRubber);
    beltLoop.position.set(-0.005, -0.01, 0.01);
    g.add(beltLoop);
  });

  // 12. Cast Aluminum Intake Manifold & Injectors [0.08, 0.85, 1.56]
  addPart('gti_intake_manifold', (g) => {
    const plenum = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 16), mats.castAluminum);
    plenum.rotation.z = Math.PI / 2;
    plenum.position.set(0, 0.02, 0.06);
    g.add(plenum);
    for (let i = 0; i < 4; i += 1) {
      const x = (i - 1.5) * 0.095;
      g.add(createCurvedTube([[x, 0.02, 0.06], [x, 0.04, -0.02], [x, -0.02, -0.08]], 0.022, mats.castAluminum, 10));
      const inj = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.05, 8), mats.siliconeBlue);
      inj.position.set(x, 0.05, -0.04);
      g.add(inj);
    }
    const fuelRail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.4, 12), mats.machinedSteel);
    fuelRail.rotation.z = Math.PI / 2;
    fuelRail.position.set(0, 0.075, -0.04);
    g.add(fuelRail);
  });

  // 13. Oil Cooler & Spin-On Oil Filter [0.02, 0.48, 1.56]
  addPart('gti_oil_filter', (g) => {
    const cooler = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.09), mats.castAluminum);
    g.add(cooler);
    const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.11, 16), mats.darkPlastic);
    filter.position.y = -0.075;
    g.add(filter);
  });

  // 14. G28 Crank & G40 Cam Sensors [-0.14, 0.56, 1.48]
  addPart('gti_sensors_engine', (g) => {
    const g28 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.06, 10), mats.darkPlastic);
    g28.rotation.x = Math.PI / 2;
    g.add(g28);
    const g40 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.032, 12), mats.darkPlastic);
    g40.rotation.z = Math.PI / 2;
    g40.position.set(0.42, 0.28, -0.1);
    g.add(g40);
  });

  // 15. Mk4 Aluminum Radiator [0, 0.7, 1.86]
  addPart('gti_radiator', (g) => {
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.36, 0.045), mats.castAluminum);
    g.add(core);
    for (const sx of [-0.39, 0.39]) {
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.065), mats.darkPlastic);
      tank.position.x = sx;
      g.add(tank);
    }
    // Signature Mk4 round coolant expansion ball nearby
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), mats.coolantTank);
    ball.position.set(0.54, 0.12, -0.22);
    g.add(ball);
    const fluid = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 12), mats.coolantFluid);
    fluid.position.set(0.54, 0.1, -0.22);
    g.add(fluid);
  });

  // 16. Timing-Belt Water Pump [0.34, 0.68, 1.38]
  addPart('gti_water_pump', (g) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.055, 0.065, 16), mats.castAluminum);
    body.rotation.z = Math.PI / 2;
    g.add(body);
    const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.028, 16), mats.machinedSteel);
    sprocket.rotation.z = Math.PI / 2;
    sprocket.position.x = 0.045;
    g.add(sprocket);
  });

  // 17. 87°C Thermostat & Coolant Flanges [0.16, 0.56, 1.56]
  addPart('gti_thermostat', (g) => {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.065, 14), mats.darkPlastic);
    flange.rotation.x = Math.PI / 2;
    g.add(flange);
    const rearFlange = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.06), mats.darkPlastic);
    rearFlange.position.set(-0.28, 0.24, -0.3);
    g.add(rearFlange);
  });

  // 18. Dual Electric Fans & G62 Sensor [0, 0.7, 1.76]
  addPart('gti_cooling_fans', (g) => {
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.34, 0.04), mats.darkPlastic);
    g.add(shroud);
    for (const sx of [-0.18, 0.18]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 22), mats.darkPlastic);
      ring.position.set(sx, 0, -0.015);
      g.add(ring);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 12), mats.machinedSteel);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(sx, 0, -0.015);
      g.add(hub);
    }
  });

  // 19. VW 02J 5-Speed Manual Transaxle [-0.36, 0.58, 1.38]
  addPart('gti_trans_assembly', (g) => {
    const mainCase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 16), mats.castAluminum);
    mainCase.rotation.z = Math.PI / 2;
    g.add(mainCase);
    const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 14), mats.darkPlastic);
    endCap.rotation.z = Math.PI / 2;
    endCap.position.x = -0.19;
    g.add(endCap);
  });

  // 20. Clutch Disc, Pressure Plate & DMF [-0.14, 0.6, 1.38]
  addPart('gti_clutch_flywheel', (g) => {
    const dmf = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.045, 22), mats.castIron);
    dmf.rotation.z = Math.PI / 2;
    dmf.position.x = 0.03;
    g.add(dmf);
    const pressure = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.132, 0.04, 20), mats.machinedSteel);
    pressure.rotation.z = Math.PI / 2;
    pressure.position.x = -0.02;
    g.add(pressure);
  });

  // 21. 02J Shift Tower & Pendulum Mount [-0.32, 0.72, 1.28]
  addPart('gti_shift_linkage', (g) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.09), mats.castAluminum);
    g.add(tower);
    const weight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.05), mats.castIron);
    weight.position.set(0, 0.07, 0);
    g.add(weight);
    const dogbone = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.22), mats.castAluminum);
    dogbone.position.set(0.24, -0.34, -0.05);
    g.add(dogbone);
  });

  // 22. In-Tank Fuel Pump & Inline Filter [0.35, 0.36, -1]
  addPart('gti_fuel_pump', (g) => {
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.56), mats.darkPlastic);
    tank.position.x = -0.35;
    g.add(tank);
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 16), mats.coolantTank);
    basket.position.set(-0.15, 0.05, 0);
    g.add(basket);
    const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.13, 12), mats.chrome);
    filter.rotation.x = Math.PI / 2;
    filter.position.set(0.12, -0.02, 0.34);
    g.add(filter);
  });

  // 23. ATE Front & Lucas Rear Calipers, Pads & Rotors [0.74, 0.36, 1.32]
  addPart('gti_brakes_calipers', (g) => {
    const addCorner = (ox: number, oz: number, r: number) => {
      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.026, 22), mats.machinedSteel);
      rotor.rotation.z = Math.PI / 2;
      rotor.position.set(ox, 0, oz);
      g.add(rotor);
      const cal = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.13, 0.1), mats.caliperRed);
      cal.position.set(ox, 0.02, oz - 0.1);
      g.add(cal);
    };
    addCorner(0, 0, 0.155);
    addCorner(-1.48, 0, 0.155);
    addCorner(0, -2.52, 0.13);
    addCorner(-1.48, -2.52, 0.13);
  });

  // 24. Teves MK20 ABS Pump & Master Cylinder [-0.42, 0.85, 1.05]
  addPart('gti_abs_master', (g) => {
    const booster = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.085, 20), mats.darkPlastic);
    booster.rotation.x = Math.PI / 2;
    g.add(booster);
    const mc = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 14), mats.castAluminum);
    mc.rotation.x = Math.PI / 2;
    mc.position.z = 0.1;
    g.add(mc);
    const absBlock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.085), mats.castAluminum);
    absBlock.position.set(0.13, -0.06, 0.08);
    g.add(absBlock);
  });

  // 25. Mk4 MacPherson Struts, Control Arms & Sway Bar [0.58, 0.56, 1.32]
  addPart('gti_front_suspension', (g) => {
    for (const ox of [0, -1.16]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.4, 12), mats.darkPlastic);
      tube.position.set(ox, 0.04, 0);
      g.add(tube);
      for (let r = -2; r <= 2; r += 1) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.01, 8, 16), mats.siliconeBlue);
        coil.rotation.x = Math.PI / 2;
        coil.position.set(ox, 0.08 + r * 0.04, 0);
        g.add(coil);
      }
    }
    const swayBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 10), mats.chassisSteel);
    swayBar.rotation.z = Math.PI / 2;
    swayBar.position.set(-0.58, -0.2, -0.14);
    g.add(swayBar);
  });

  // 26. Front CV Axles & Hubs [0.42, 0.4, 1.32]
  addPart('gti_cv_axles', (g) => {
    g.add(createCylinderFromTo(new THREE.Vector3(-0.35, 0, 0), new THREE.Vector3(0.28, -0.04, 0), 0.02, mats.machinedSteel));
    g.add(createCylinderFromTo(new THREE.Vector3(-0.58, 0, 0), new THREE.Vector3(-1.12, -0.04, 0), 0.02, mats.machinedSteel));
  });

  // 27. Hydraulic Steering Rack & Tie Rods [0, 0.34, 1.15]
  addPart('gti_steering_rack', (g) => {
    const rack = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.92, 14), mats.castAluminum);
    rack.rotation.z = Math.PI / 2;
    g.add(rack);
    for (const sx of [-0.52, 0.52]) {
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.14, 10), mats.hoseRubber);
      boot.rotation.z = Math.PI / 2;
      boot.position.x = sx;
      g.add(boot);
    }
  });

  // 28. Bosch / Valeo 90A/120A Alternator [0.28, 0.78, 1.56]
  addPart('gti_alternator', (g) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.1, 16), mats.castAluminum);
    housing.rotation.z = Math.PI / 2;
    g.add(housing);
    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 14), mats.darkPlastic);
    pulley.rotation.z = Math.PI / 2;
    pulley.position.x = 0.068;
    g.add(pulley);
  });

  // 29. 12V Bosch Starter [-0.22, 0.45, 1.56]
  addPart('gti_starter', (g) => {
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.16, 14), mats.castIron);
    motor.rotation.z = Math.PI / 2;
    g.add(motor);
    const sol = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 10), mats.machinedSteel);
    sol.rotation.z = Math.PI / 2;
    sol.position.set(0.01, 0.046, 0);
    g.add(sol);
  });

  // 30. Battery & Top Fuse Box [-0.55, 0.78, 1.32]
  addPart('gti_battery', (g) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.17), mats.darkPlastic);
    g.add(box);
    const topCarrier = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.09), mats.darkPlastic);
    topCarrier.position.set(0, 0.105, 0);
    g.add(topCarrier);
    for (let f = -1; f <= 1; f += 1) {
      const greenFuse = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.024), mats.siliconeBlue);
      greenFuse.position.set(f * 0.035, 0.122, 0);
      g.add(greenFuse);
    }
  });

  // 31. Bosch Motronic ME7.5 ECU [0, 0.92, 0.95]
  addPart('gti_ecu', (g) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.14), mats.castAluminum);
    g.add(box);
    const plug = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.035), mats.darkPlastic);
    plug.position.set(0, 0, 0.085);
    g.add(plug);
  });

  // 32. Turbo Downpipe, Flex Joint & Cat [0, 0.34, 0.55]
  addPart('gti_exhaust_downpipe', (g) => {
    g.add(createCurvedTube([[0.02, 0.34, 0.45], [0, 0.15, 0.38], [0, -0.02, 0.2]], 0.028, mats.exhaustMetal, 14));
    const flex = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.16, 14), mats.machinedSteel);
    flex.rotation.x = Math.PI / 2;
    flex.position.set(0, -0.04, 0.08);
    g.add(flex);
    const cat = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.32, 16), mats.exhaustMetal);
    cat.rotation.x = Math.PI / 2;
    cat.position.set(0, -0.05, -0.25);
    g.add(cat);
  });

  // 33. Center Resonator & Dual-Tip Rear Muffler [0, 0.28, -1.65]
  addPart('gti_muffler', (g) => {
    g.add(createCurvedTube([[0, 0.02, 1.7], [0, 0.02, 0.4]], 0.026, mats.exhaustMetal, 12));
    const res = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.34, 14), mats.exhaustMetal);
    res.rotation.x = Math.PI / 2;
    res.position.set(0, 0.02, 1.0);
    g.add(res);
    const muf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.36), mats.exhaustMetal);
    muf.position.set(-0.28, 0, -0.06);
    g.add(muf);
    for (const tx of [-0.34, -0.22]) {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 14), mats.chrome);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(tx, -0.01, -0.3);
      g.add(tip);
    }
  });

  // 34. Sanden SD7V16 A/C Compressor & Condenser [0.34, 0.56, 1.62]
  addPart('gti_ac_system', (g) => {
    const comp = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.15, 16), mats.castAluminum);
    comp.rotation.z = Math.PI / 2;
    g.add(comp);
    const cond = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.32, 0.022), mats.machinedSteel);
    cond.position.set(-0.34, 0.14, 0.32);
    g.add(cond);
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
