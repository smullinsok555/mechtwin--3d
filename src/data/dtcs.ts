import type { DtcRecord } from '../types/automotive';

export const DTC_DATABASE: DtcRecord[] = [
  {
    code: 'P0300',
    vehicleIds: ['2005-chevrolet-monte-carlo-lt', '2001-volkswagen-gti-18t'],
    title: 'Random / Multiple Cylinder Misfire Detected',
    systemId: 'engine',
    severity: 'High',
    description:
      'The ECM/PCM has detected crankshaft angular velocity variations indicating combustion misfires across more than one cylinder.',
    possibleCauses: [
      { cause: 'Worn spark plugs or failed ignition coils / coil pack', likelihood: 'High' },
      { cause: 'Vacuum / intake manifold leak causing lean misfire', likelihood: 'High' },
      { cause: 'Low fuel rail pressure or fouled injectors', likelihood: 'Medium' },
      { cause: 'MAF sensor contamination skewing air-fuel calculation', likelihood: 'Medium' },
    ],
    diagnosticTests: [
      'Read freeze-frame data and check Mode $06 misfire counters per cylinder to isolate whether all cylinders or one bank/coil pair is affected.',
      'Inspect spark plugs for fouling, oil contamination, or excessive gap; inspect ignition coils/boots for carbon tracking.',
      'Perform a smoke test on the intake tract and vacuum lines (especially L36 upper intake plenum / 1.8T PCV breather hoses).',
      'Verify fuel pressure at the rail Schrader valve with engine idling and under load.',
    ],
    suspectedComponentIds: [
      'mc-ignition-coils',
      'mc-spark-plugs',
      'mc-intake-manifold',
      'mc-maf-sensor',
      'gti-ignition-coils',
      'gti-spark-plugs',
      'gti-pcv-system',
      'gti-maf-sensor',
    ],
    verificationNote: 'A P0300 code indicates the symptom of misfire, never a single guaranteed part replacement without isolation testing.',
  },
  {
    code: 'P0171',
    vehicleIds: ['2005-chevrolet-monte-carlo-lt', '2001-volkswagen-gti-18t'],
    title: 'System Too Lean (Bank 1)',
    systemId: 'fuel',
    severity: 'Moderate',
    description:
      'Long-term and short-term fuel trims have exceeded the positive enrichment threshold (+20% to +25%) because unmeasured air is entering or fuel delivery is insufficient.',
    possibleCauses: [
      { cause: 'Unmetered vacuum or charge-pipe air leak after the MAF sensor', likelihood: 'High' },
      { cause: 'Cracked PCV breather / suction jet pump hoses (especially 1.8T) or UIM gasket (3.8L)', likelihood: 'High' },
      { cause: 'Under-reporting Mass Airflow (MAF) sensor', likelihood: 'Medium' },
      { cause: 'Weak fuel pump, clogged fuel filter, or leaking fuel pressure regulator', likelihood: 'Medium' },
    ],
    diagnosticTests: [
      'Monitor Short-Term (STFT) and Long-Term Fuel Trim (LTFT) at idle vs 2,500 rpm: high trims at idle that drop at RPM point strongly to a vacuum leak.',
      'Smoke-test intake boot, PCV hoses, diverter valve hoses (1.8T), and brake booster check valve.',
      'Log MAF g/s at warm idle (~4.0–5.0 g/s on 3.8L; ~2.5–3.5 g/s on 1.8T) and wide-open throttle.',
      'Test mechanical fuel pressure against factory spec.',
    ],
    suspectedComponentIds: [
      'mc-maf-sensor',
      'mc-intake-manifold',
      'mc-fuel-filter',
      'mc-fpr',
      'gti-pcv-system',
      'gti-maf-sensor',
      'gti-diverter-valve',
      'gti-fuel-filter',
    ],
    verificationNote: 'Always smoke-test before replacing an oxygen sensor—upstream O2 sensors usually report a real lean condition rather than failing.',
  },
  {
    code: 'P0420',
    vehicleIds: ['2005-chevrolet-monte-carlo-lt', '2001-volkswagen-gti-18t'],
    title: 'Catalyst System Efficiency Below Threshold (Bank 1)',
    systemId: 'exhaust',
    severity: 'Moderate',
    description:
      'The downstream oxygen sensor waveform mirrors the upstream sensor too closely, indicating reduced oxygen storage capacity inside the catalytic converter.',
    possibleCauses: [
      { cause: 'Aged or thermally damaged catalytic converter substrate', likelihood: 'High' },
      { cause: 'Exhaust leak upstream of or near the rear O2 sensor', likelihood: 'Medium' },
      { cause: 'Lazy/contaminated downstream O2 sensor or prior misfire/coolant ingestion', likelihood: 'Medium' },
    ],
    diagnosticTests: [
      'Inspect exhaust flange gaskets, flex pipe (1.8T downpipe), and manifold crossover (3.8L) for soot or acoustic leaks.',
      'Graph upstream vs downstream O2 sensor voltage at warm steady 2,000 rpm: a healthy catalyst holds downstream voltage steady around 0.6–0.7V.',
      'Verify there are no active misfire or fuel-trim faults before condemning the converter.',
    ],
    suspectedComponentIds: ['mc-catalytic-converter', 'mc-exhaust-manifold', 'gti-exhaust-downpipe'],
    verificationNote: 'Coolant leaks from an L36 intake manifold gasket or raw fuel from 1.8T misfires can poison a new catalyst if not fixed first.',
  },
  {
    code: 'P0335',
    vehicleIds: ['2005-chevrolet-monte-carlo-lt', '2001-volkswagen-gti-18t'],
    title: 'Crankshaft Position (CKP) Sensor Circuit Malfunction',
    systemId: 'engine',
    severity: 'High',
    description:
      'Loss of crankshaft position reference signal (GM 18x/3x CKP or VW G28 Engine Speed Sensor), frequently causing hard start, crank-no-start, or sudden stalling when hot.',
    possibleCauses: [
      { cause: 'Heat-soaked or failing crankshaft position sensor', likelihood: 'High' },
      { cause: 'Damaged sensor harness/connector near harmonic balancer or oil filter housing', likelihood: 'Medium' },
      { cause: 'Reluctor ring / tone wheel damage or incorrect sensor air gap', likelihood: 'Low' },
    ],
    diagnosticTests: [
      'Check live scan-tool RPM signal while cranking: 0 RPM during crank strongly points to CKP / G28 circuit failure.',
      'Inspect wiring harness for oil saturation, chaffing, or heat damage.',
      'Verify 5V/12V reference, ground, and signal toggle with a multimeter or oscilloscope.',
    ],
    suspectedComponentIds: ['mc-ckp-sensor', 'gti-sensors-engine'],
    verificationNote: 'Thermal failure often clears after 15 minutes of cooling; test signal during a hot stall condition when possible.',
  },
  {
    code: 'P0299',
    vehicleIds: ['2001-volkswagen-gti-18t'],
    title: 'Turbocharger / Supercharger Underboost Condition',
    systemId: 'engine',
    severity: 'Moderate',
    description:
      'Actual boost pressure measured by the MAP sensor fell significantly below ECU requested boost target on the 1.8T engine.',
    possibleCauses: [
      { cause: 'Torn diaphragm in 710N compressor diverter valve', likelihood: 'High' },
      { cause: 'Split intercooler charge hose or loose clamp at SMIC', likelihood: 'High' },
      { cause: 'Faulty N75 boost control solenoid valve or cracked wastegate actuator hose', likelihood: 'Medium' },
      { cause: 'Sticking turbo wastegate flapper or worn K03 turbocharger', likelihood: 'Medium' },
    ],
    diagnosticTests: [
      'Perform a pressurized boost-leak test (10–15 psi regulated air) into the turbo inlet hose.',
      'Remove and vacuum-test the diverter valve diaphragm—it must hold vacuum without bleeding down.',
      'Log Measuring Block 115 (Specified vs Actual Boost) and N75 duty cycle via VAG-COM/VCDS.',
    ],
    suspectedComponentIds: ['gti-diverter-valve', 'gti-intercooler', 'gti-n75-valve', 'gti-turbocharger'],
    verificationNote: 'Applies strictly to turbocharged vehicles (2001 VW GTI 1.8T).',
  },
  {
    code: 'P0128',
    vehicleIds: ['2005-chevrolet-monte-carlo-lt', '2001-volkswagen-gti-18t'],
    title: 'Coolant Thermostat (Coolant Temp Below Regulating Temp)',
    systemId: 'cooling',
    severity: 'Low',
    description:
      'Engine coolant temperature did not reach expected closed-loop operating temperature within the calibrated drive-cycle time.',
    possibleCauses: [
      { cause: 'Thermostat stuck open or seal bypassed', likelihood: 'High' },
      { cause: 'Skewed Engine Coolant Temperature (ECT / G62) sensor', likelihood: 'Medium' },
      { cause: 'Low coolant level or trapped air pocket', likelihood: 'Low' },
    ],
    diagnosticTests: [
      'Compare cold-soak ECT sensor reading to ambient air and intake air temp (IAT) before starting—they should match within a few degrees.',
      'Monitor ECT warm-up rate while idling and feel the upper radiator hose: if the hose warms immediately with the engine, the thermostat is stuck open.',
    ],
    suspectedComponentIds: ['mc-thermostat', 'mc-radiator', 'gti-thermostat', 'gti-cooling-fans'],
    verificationNote: 'On the 2001 VW GTI 1.8T, a failing green/black G62 sensor very commonly triggers false P0128 or cold-start issues.',
  },
  {
    code: 'P0741',
    vehicleIds: ['2005-chevrolet-monte-carlo-lt'],
    title: 'Torque Converter Clutch (TCC) System Performance / Stuck Off',
    systemId: 'transmission',
    severity: 'Moderate',
    description:
      'PCM commanded the 4T65-E torque converter lock-up clutch engaged at highway cruise, but measured engine-to-input-shaft slip remained above threshold.',
    possibleCauses: [
      { cause: 'Worn TCC PWM / lock-up solenoid or valve body bore wear', likelihood: 'High' },
      { cause: 'Degraded transmission fluid or internal seal leak', likelihood: 'Medium' },
      { cause: 'Failed torque converter lock-up friction lining', likelihood: 'Medium' },
    ],
    diagnosticTests: [
      'Check ATF fluid level, color, and burnt odor on the 4T65-E dipstick at warm idle in Park.',
      'Monitor TCC slip RPM on a scan tool at steady 50 mph in 4th gear.',
      'Command TCC solenoid actuation bi-directionally and check line pressure.',
    ],
    suspectedComponentIds: ['mc-torque-converter', 'mc-trans-assembly'],
    verificationNote: 'Applies strictly to automatic transmission vehicles (2005 Monte Carlo 4T65-E).',
  },
];
