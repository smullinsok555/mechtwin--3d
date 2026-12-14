import type { VehicleConfig, VehicleSystemMeta } from '../types/automotive';

export const VEHICLE_SYSTEMS: VehicleSystemMeta[] = [
  {
    id: 'engine',
    name: 'Engine',
    shortName: 'Engine',
    description: 'Block, cylinder heads, intake/exhaust manifolds, valvetrain, ignition, and sensors.',
  },
  {
    id: 'cooling',
    name: 'Cooling System',
    shortName: 'Cooling',
    description: 'Radiator, water pump, thermostat, cooling fans, reservoir, and coolant hoses.',
  },
  {
    id: 'transmission',
    name: 'Transmission',
    shortName: 'Transmission',
    description: 'Transaxle assembly, torque converter or clutch/flywheel, mounts, and linkage.',
  },
  {
    id: 'fuel',
    name: 'Fuel System',
    shortName: 'Fuel',
    description: 'Fuel tank, pump module, inline filter, fuel rail, injectors, and pressure regulator.',
  },
  {
    id: 'braking',
    name: 'Braking System',
    shortName: 'Braking',
    description: 'Calipers, rotors, pads, master cylinder, brake booster, ABS module, and speed sensors.',
  },
  {
    id: 'suspension',
    name: 'Suspension & Steering',
    shortName: 'Suspension',
    description: 'Struts, shocks, control arms, ball joints, tie rods, CV axles, wheel bearings, and steering rack.',
  },
  {
    id: 'electrical',
    name: 'Electrical System',
    shortName: 'Electrical',
    description: 'Alternator, starter, battery, fuse boxes, relays, ECM/ECU, and harnesses.',
  },
  {
    id: 'exhaust',
    name: 'Exhaust System',
    shortName: 'Exhaust',
    description: 'Exhaust manifolds/downpipe, catalytic converter, oxygen sensors, resonator, and mufflers.',
  },
  {
    id: 'ac',
    name: 'Air Conditioning',
    shortName: 'A/C',
    description: 'Compressor, condenser, expansion/orifice valve, blower motor, and refrigerant lines.',
  },
];

export const LAUNCH_VEHICLES: VehicleConfig[] = [
  {
    id: '2005-chevrolet-monte-carlo-lt',
    year: 2005,
    make: 'Chevrolet',
    model: 'Monte Carlo',
    trim: 'LT',
    engineSize: '3.8L',
    engineConfig: 'V6 (90° OHV Pushrod)',
    engineCode: 'L36 (3800 Series II)',
    aspiration: 'Naturally Aspirated',
    transmission: '4T65-E 4-Speed Automatic',
    transmissionType: 'Automatic',
    drivetrain: 'Front-Wheel Drive (FWD)',
    platformCode: 'GM W-Body (6th Generation)',
    bodyStyle: 'coupe',
    paintColorHex: '#8C1D24',
    vinPatternHint: '2G1WW12E559xxxxxx (8th digit K = 3.8L L36 V6, 10th digit 5 = 2005)',
    summary:
      'Transverse-mounted GM 3800 Series II (L36) 3.8L naturally aspirated V6 paired with the 4T65-E 4-speed electronically controlled automatic transaxle.',
    verificationNotes: [
      'Confirm VIN 8th digit is "K" (L36 3.8L naturally aspirated) rather than "1" (L67 supercharged SS).',
      'Inspect the Underhood Service Parts Identification (SPID) label in the trunk spare-tire lid for exact RPO codes (e.g., L36, M15, JL9).',
      'Always verify coolant type before topping off—factory fill is GM Dex-Cool (orange), unless previously flushed to universal.',
    ],
    specs: [
      { label: 'Engine Displacement', imperial: '231 cu in (3.8L)', metric: '3,791 cc', sourceType: 'Factory Service Manual' },
      { label: 'Horsepower / Torque', imperial: '200 hp @ 5,200 rpm · 225 lb-ft @ 4,000 rpm', metric: '149 kW · 305 Nm', sourceType: 'Factory Service Manual' },
      { label: 'Firing Order', imperial: '1-6-5-4-3-2', metric: '1-6-5-4-3-2', sourceType: 'Factory Service Manual' },
      { label: 'Engine Oil Capacity (w/ Filter)', imperial: '4.5 qt (5W-30)', metric: '4.3 L (5W-30)', sourceType: 'Factory Service Manual' },
      { label: 'Cooling System Capacity', imperial: '~11.6 qt (Dex-Cool 50/50)', metric: '~11.0 L (Dex-Cool 50/50)', sourceType: 'Verified Reference' },
      { label: '4T65-E Pan Drop ATF Capacity', imperial: '7.4 qt (Dexron-VI)', metric: '7.0 L (Dexron-VI)', sourceType: 'Factory Service Manual' },
      { label: 'Spark Plug Gap', imperial: '0.060 in', metric: '1.52 mm', sourceType: 'Factory Service Manual' },
      { label: 'Wheel Lug Nut Torque', imperial: '100 lb-ft', metric: '136 Nm', sourceType: 'Factory Service Manual' },
    ],
  },
  {
    id: '2001-volkswagen-gti-18t',
    year: 2001,
    make: 'Volkswagen',
    model: 'GTI',
    trim: 'GLS 1.8T',
    engineSize: '1.8L',
    engineConfig: 'Inline-4 (DOHC 20-Valve)',
    engineCode: 'AWW (1.8T)',
    aspiration: 'Turbocharged',
    transmission: '02J 5-Speed Manual',
    transmissionType: 'Manual',
    drivetrain: 'Front-Wheel Drive (FWD)',
    platformCode: 'VW A4 / Mk4 Platform',
    bodyStyle: 'hatchback',
    paintColorHex: '#1D4ED8',
    vinPatternHint: '9BWDE61J214xxxxxx (9BW/WVW Mk4, 10th digit 1 = 2001, engine stamp AWW)',
    summary:
      'Transverse-mounted VW 1.8T 20-valve DOHC turbocharged inline-4 (AWW) with BorgWarner K03 turbo, side-mount intercooler, Bosch Motronic ME7.5, and 02J 5-speed manual transaxle.',
    verificationNotes: [
      'Check the 3-letter engine code stamped on the cylinder head front tab and trunk sticker: 2001 MY North American GTI 1.8T uses AWW (150 hp), while mid-2002 switched to AWP (180 hp).',
      'Ignition coils on 2001 AWW transitioned between bolt-down and push-down styles—verify connector latch and coil barrel length via VIN before ordering.',
      'Timing belt & water pump replacement is critical on this interference 20-valve engine; verify whether the water pump impeller has been upgraded to cast metal.',
    ],
    specs: [
      { label: 'Engine Displacement', imperial: '108.7 cu in (1.8L)', metric: '1,781 cc', sourceType: 'Factory Service Manual' },
      { label: 'Horsepower / Torque (AWW)', imperial: '150 hp @ 5,700 rpm · 155 lb-ft @ 1,750 rpm', metric: '110 kW · 210 Nm', sourceType: 'Factory Service Manual' },
      { label: 'Firing Order', imperial: '1-3-4-2', metric: '1-3-4-2', sourceType: 'Factory Service Manual' },
      { label: 'Engine Oil Capacity (w/ Filter)', imperial: '4.8 qt (VW 502 00 5W-40)', metric: '4.5 L (VW 502 00 5W-40)', sourceType: 'Factory Service Manual' },
      { label: 'Cooling System Capacity', imperial: '~5.3 qt (G12/G12+ 50/50)', metric: '~5.0 L (G12/G12+ 50/50)', sourceType: 'Verified Reference' },
      { label: '02J Manual Gear Oil', imperial: '2.1 qt (75W-90 GL-4)', metric: '2.0 L (75W-90 GL-4)', sourceType: 'Factory Service Manual' },
      { label: 'Spark Plug Gap', imperial: '0.028–0.032 in', metric: '0.70–0.80 mm', sourceType: 'Factory Service Manual' },
      { label: 'Wheel Lug Bolt Torque', imperial: '89 lb-ft', metric: '120 Nm', sourceType: 'Factory Service Manual' },
    ],
  },
];

export function getVehicleById(vehicleId: string): VehicleConfig {
  return LAUNCH_VEHICLES.find((v) => v.id === vehicleId) ?? LAUNCH_VEHICLES[0];
}
