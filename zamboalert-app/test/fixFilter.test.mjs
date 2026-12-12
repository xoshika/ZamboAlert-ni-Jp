import test from 'node:test';
import assert from 'node:assert/strict';

import { acceptFix } from '../src/rescuer/services/fixFilter.ts';

const T0 = 1_700_000_000_000;
// About 111 m per 0.001 deg of latitude.
const fix = (latOffset, accuracy, timestamp) => ({ lat: 6.9 + latOffset, lng: 122.07, accuracy, timestamp });

test('the first fresh fix is always accepted, however poor', () => {
  assert.equal(acceptFix(null, fix(0, 500, T0)), true);
  assert.equal(acceptFix(null, fix(0, null, T0)), true);
});

test('a fix not newer than the last accepted one is rejected', () => {
  const last = fix(0, 10, T0);
  assert.equal(acceptFix(last, fix(0.00001, 5, T0)), false);
  assert.equal(acceptFix(last, fix(0.00001, 5, T0 - 1000)), false);
  assert.equal(acceptFix(last, fix(0.00001, 5, T0 + 1000)), true);
});

test('a poor fix is rejected while a good fix is less than 30 s old', () => {
  const last = fix(0, 20, T0);
  assert.equal(acceptFix(last, fix(0, 150, T0 + 5000)), false);
  assert.equal(acceptFix(last, fix(0, 150, T0 + 29_999)), false);
  assert.equal(acceptFix(last, fix(0, 150, T0 + 30_000)), true);
  assert.equal(acceptFix(last, fix(0, 100, T0 + 5000)), true, '100 m still counts as good');
});

test('a poor fix after a poor one is accepted', () => {
  assert.equal(acceptFix(fix(0, 300, T0), fix(0.0001, 250, T0 + 3000)), true);
});

test('unknown accuracy is accepted, never blocked as poor', () => {
  assert.equal(acceptFix(fix(0, 20, T0), fix(0.00002, null, T0 + 3000)), true);
});

test('a jump faster than 60 m/s is rejected', () => {
  // ~555 m in 3 s = 185 m/s
  assert.equal(acceptFix(fix(0, 20, T0), fix(0.005, 20, T0 + 3000)), false);
  // ~111 m in 3 s = 37 m/s: plausible driving
  assert.equal(acceptFix(fix(0, 20, T0), fix(0.001, 20, T0 + 3000)), true);
});

test('a jump is accepted when it is more precise than the last fix', () => {
  assert.equal(acceptFix(fix(0, 60, T0), fix(0.005, 15, T0 + 3000)), true);
  assert.equal(acceptFix(fix(0, 15, T0), fix(0.005, 15, T0 + 3000)), false, 'equal accuracy is not better');
});

test('a jump with unknown accuracy is never more precise', () => {
  assert.equal(acceptFix(fix(0, 60, T0), fix(0.005, null, T0 + 3000)), false);
  assert.equal(acceptFix(fix(0, null, T0), fix(0.005, null, T0 + 3000)), false);
});

test('a known accuracy beats an unknown last accuracy on a jump', () => {
  assert.equal(acceptFix(fix(0, null, T0), fix(0.005, 30, T0 + 3000)), true);
});

test('a jump is accepted once the last accepted fix is over 30 s old (no getting stuck)', () => {
  // ~5.5 km in 31 s = 179 m/s
  const last = fix(0, 10, T0);
  assert.equal(acceptFix(last, fix(0.05, 20, T0 + 30_000)), false);
  assert.equal(acceptFix(last, fix(0.05, 20, T0 + 31_000)), true);
});

test('two fixes a few ms apart are timed as 1 s apart for the speed check', () => {
  // 5 m in 10 ms would be 500 m/s; at 1 s it is 5 m/s.
  assert.equal(acceptFix(fix(0, 10, T0), fix(0.000045, 10, T0 + 10)), true);
});

test('a fix with a non-finite position or time is rejected', () => {
  assert.equal(acceptFix(null, fix(Number.NaN, 10, T0)), false);
  assert.equal(acceptFix(null, fix(0, 10, Number.NaN)), false);
});
