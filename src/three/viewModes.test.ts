import test from 'node:test';
import assert from 'node:assert/strict';
import { getComponentsForVehicle } from '../data/index';
import { getViewModePreset, resolveConnectedComponents, VIEW_MODE_PRESETS } from './viewModes';

test('VIEW_MODE_PRESETS defines all 10 required interactive viewing modes', () => {
  assert.equal(VIEW_MODE_PRESETS.length, 10);
  const ids = new Set(VIEW_MODE_PRESETS.map((v) => v.id));
  for (const required of [
    'exterior',
    'engine_bay',
    'undercarriage',
    'front_suspension',
    'rear_suspension',
    'transmission',
    'braking',
    'cooling',
    'electrical',
    'interior',
  ] as const) {
    assert.ok(ids.has(required), `Missing preset ${required}`);
    assert.equal(getViewModePreset(required).id, required);
  }
});

test('resolveConnectedComponents links component relationships to real mapped vehicle parts', () => {
  const gtiComps = getComponentsForVehicle('2001-volkswagen-gti-18t');
  const turbo = gtiComps.find((c) => c.id === 'gti-turbocharger');
  assert.ok(turbo);
  const connected = resolveConnectedComponents(turbo, gtiComps);
  assert.ok(connected.length >= 2, 'Turbocharger should resolve >= 2 connected components');
  assert.ok(connected.every((c) => c.vehicleId === '2001-volkswagen-gti-18t'));
});
