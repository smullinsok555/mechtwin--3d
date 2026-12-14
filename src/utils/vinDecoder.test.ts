import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeVehicleVin, sanitizeVin } from './vinDecoder';

test('sanitizeVin strips invalid ISO 3779 characters (I, O, Q) and uppercases', () => {
  assert.equal(sanitizeVin('2g1ww12k559123ioq45'), '2G1WW12K55912345');
  assert.equal(sanitizeVin('9bwde61j214012345extra'), '9BWDE61J214012345');
});

test('decodeVehicleVin identifies 2005 Chevrolet Monte Carlo LT 3.8L L36', () => {
  const result = decodeVehicleVin('2G1WW12K559123456');
  assert.equal(result.isValidFormat, true);
  assert.equal(result.matchedVehicleId, '2005-chevrolet-monte-carlo-lt');
  assert.equal(result.modelYear, 2005);
  assert.equal(result.detectedMake, 'Chevrolet');
  assert.equal(result.detectedEngineCode, 'L36 (3.8L 3800 Series II V6)');
  assert.equal(result.confidence, 'exact_match');
});

test('decodeVehicleVin distinguishes L67 supercharged SS 8th digit 1', () => {
  const result = decodeVehicleVin('2G1WX121559123456');
  assert.equal(result.detectedEngineCode, 'L67 (3.8L Supercharged V6 — SS)');
  assert.equal(result.confidence, 'partial_match');
});

test('decodeVehicleVin identifies 2001 Volkswagen GTI 1.8T AWW', () => {
  const result = decodeVehicleVin('9BWDE61J214012345');
  assert.equal(result.isValidFormat, true);
  assert.equal(result.matchedVehicleId, '2001-volkswagen-gti-18t');
  assert.equal(result.modelYear, 2001);
  assert.equal(result.detectedMake, 'Volkswagen');
  assert.equal(result.confidence, 'exact_match');
});

test('decodeVehicleVin handles unrecognized VIN safely', () => {
  const result = decodeVehicleVin('1FA6P8CF5H5123456');
  assert.equal(result.matchedVehicleId, null);
  assert.equal(result.confidence, 'unrecognized');
});
