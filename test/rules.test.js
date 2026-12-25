import test from 'node:test';
import assert from 'node:assert';
import { findProblems, getSubsidy, getPriority } from '../server/rules.js';

const goodApp = {
  step: 'documents', sent_back: false, created_at: new Date(),
  farmer_en: 'Test Farmer', ecrop_name: 'test farmer', bank_name: 'Test Farmer',
  crop: 'paddy', ecrop_crop: 'paddy', area: 2, ecrop_area: 2,
  has_land: true, has_bank: true, has_aadhaar: true,
  damage_percent: 50, damaged_area: 2,
};

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

test('good application has no problems', () => {
  assert.deepEqual(findProblems(goodApp), []);
});

test('finds missing papers and wrong records', () => {
  const app = { ...goodApp, has_bank: false, bank_name: 'Other Person', area: 3 };
  assert.deepEqual(findProblems(app), ['no_bank', 'bank_name', 'area']);
});

test('33 percent damage is eligible, 32 is not', () => {
  assert.equal(getSubsidy({ ...goodApp, damage_percent: 33 }).eligible, true);
  assert.equal(getSubsidy({ ...goodApp, damage_percent: 32 }).eligible, false);
});

test('amount uses e-Crop area and the maximum acres', () => {
  assert.equal(getSubsidy(goodApp).amount, 20000);
  assert.equal(getSubsidy({ ...goodApp, damaged_area: 3 }).amount, 20000);
  assert.equal(getSubsidy({ ...goodApp, damaged_area: 9, ecrop_area: 9 }).acres, 5);
});

test('late applications come before new ones', () => {
  const late = getPriority({ ...goodApp, created_at: daysAgo(16) });
  const soon = getPriority({ ...goodApp, created_at: daysAgo(13) });
  const fresh = getPriority(goodApp);
  assert.equal(late.reason, 'late');
  assert.equal(soon.reason, 'soon');
  assert.ok(late.order < soon.order && soon.order < fresh.order);
});
