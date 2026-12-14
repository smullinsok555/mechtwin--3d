import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_COMPONENTS, DTC_DATABASE, getVehicleById } from '../data/index';
import { buildLocalDiagnosticFallback } from './localDiagnostics';

test('buildLocalDiagnosticFallback matches DTC P0299 to VW GTI K03 Turbocharger', () => {
  const gti = getVehicleById('2001-volkswagen-gti-18t');
  const dtcs = DTC_DATABASE.filter((d) => d.vehicleIds.includes(gti.id));
  const comps = ALL_COMPONENTS.filter((c) => c.vehicleId === gti.id);

  const res = buildLocalDiagnosticFallback({
    vehicle: gti,
    symptoms: 'lack of boost under throttle',
    dtcCodes: ['P0299'],
    vehicleDtcs: dtcs,
    vehicleComponents: comps,
  });

  assert.equal(res.decodedCodes[0]?.code, 'P0299');
  assert.ok(res.rankedCauses.length > 0);
  assert.ok(res.rankedCauses.some((c) => c.relatedComponentId === 'gti-turbocharger'));
  assert.ok(res.recommendedTests.length > 0);
});

test('buildLocalDiagnosticFallback matches symptom keywords on Monte Carlo without DTCs', () => {
  const mc = getVehicleById('2005-chevrolet-monte-carlo-lt');
  const dtcs = DTC_DATABASE.filter((d) => d.vehicleIds.includes(mc.id));
  const comps = ALL_COMPONENTS.filter((c) => c.vehicleId === mc.id);

  const res = buildLocalDiagnosticFallback({
    vehicle: mc,
    symptoms: 'battery warning light dim headlights alternator whine',
    dtcCodes: [],
    vehicleDtcs: dtcs,
    vehicleComponents: comps,
  });

  assert.ok(res.rankedCauses.some((c) => c.relatedComponentId === 'mc-alternator'));
});
