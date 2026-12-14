import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_COMPONENTS, DTC_DATABASE, getComponentsForVehicle, getSystemsForVehicle } from '../data/index';
import { filterComponentsBySystem, formatSpecValue, searchAutomotiveKnowledge } from './searchAndFilter';

test('Both launch vehicles have complete mapped component databases with unique meshIds', () => {
  const mcComps = getComponentsForVehicle('2005-chevrolet-monte-carlo-lt');
  const gtiComps = getComponentsForVehicle('2001-volkswagen-gti-18t');

  assert.ok(mcComps.length >= 20, `Expected >= 20 Monte Carlo components, got ${mcComps.length}`);
  assert.ok(gtiComps.length >= 20, `Expected >= 20 GTI components, got ${gtiComps.length}`);

  const mcMeshes = new Set(mcComps.map((c) => c.meshId));
  const gtiMeshes = new Set(gtiComps.map((c) => c.meshId));
  assert.equal(mcMeshes.size, mcComps.length, 'Monte Carlo meshIds must be unique');
  assert.equal(gtiMeshes.size, gtiComps.length, 'GTI meshIds must be unique');

  const mcSystems = getSystemsForVehicle('2005-chevrolet-monte-carlo-lt');
  const gtiSystems = getSystemsForVehicle('2001-volkswagen-gti-18t');
  assert.equal(mcSystems.length, 9, 'Monte Carlo should cover all 9 automotive systems');
  assert.equal(gtiSystems.length, 9, 'GTI should cover all 9 automotive systems');
});

test('searchAutomotiveKnowledge isolates results to active vehicle and ranks DTC/component matches', () => {
  const gtiHits = searchAutomotiveKnowledge('P0299', ALL_COMPONENTS, DTC_DATABASE, '2001-volkswagen-gti-18t');
  assert.ok(gtiHits.length > 0, 'P0299 should match on 2001 VW GTI 1.8T');
  assert.equal(gtiHits[0].dtcCode, 'P0299');

  const mcTurboHits = searchAutomotiveKnowledge('P0299', ALL_COMPONENTS, DTC_DATABASE, '2005-chevrolet-monte-carlo-lt');
  assert.equal(mcTurboHits.length, 0, 'Turbo underboost P0299 must not appear for N/A Monte Carlo');

  const partHits = searchAutomotiveKnowledge('Fel-Pro', ALL_COMPONENTS, DTC_DATABASE, '2005-chevrolet-monte-carlo-lt');
  assert.ok(partHits.some((h) => h.type === 'part' && h.componentId === 'mc-intake-manifold'));
});

test('filterComponentsBySystem and formatSpecValue return accurate vehicle-scoped output', () => {
  const gtiCooling = filterComponentsBySystem(ALL_COMPONENTS, '2001-volkswagen-gti-18t', 'cooling');
  assert.ok(gtiCooling.every((c) => c.vehicleId === '2001-volkswagen-gti-18t' && c.systemId === 'cooling'));
  assert.ok(gtiCooling.some((c) => c.id === 'gti-water-pump'));

  assert.equal(formatSpecValue({ imperial: '89 lb-ft', metric: '120 Nm' }, 'imperial'), '89 lb-ft');
  assert.equal(formatSpecValue({ imperial: '89 lb-ft', metric: '120 Nm' }, 'metric'), '120 Nm');
});
