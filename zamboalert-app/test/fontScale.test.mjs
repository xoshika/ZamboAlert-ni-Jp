import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FONT_SCALE_OPTIONS,
  FONT_SCALE_STORAGE_KEY,
  fontScaleFor,
  parseFontScaleOption,
  scaleFont,
  scaleTypography,
} from '../src/theme/fontScale.ts';

test('offers four text sizes in order, default 1.0', () => {
  assert.deepEqual(
    FONT_SCALE_OPTIONS.map((o) => [o.id, o.label, o.multiplier]),
    [
      ['small', 'Small', 0.9],
      ['default', 'Default', 1],
      ['large', 'Large', 1.15],
      ['xlarge', 'Extra large', 1.3],
    ],
  );
  assert.equal(FONT_SCALE_STORAGE_KEY, 'zamboalert_font_scale');
});

test('reads a stored option id; anything else means default', () => {
  for (const id of ['small', 'default', 'large', 'xlarge']) assert.equal(parseFontScaleOption(id), id);
  for (const bad of [null, undefined, '', 'LARGE', 'huge', '1.3', 1.3, {}]) {
    assert.equal(parseFontScaleOption(bad), 'default', String(bad));
  }
});

test('maps option ids to multipliers', () => {
  assert.equal(fontScaleFor('small'), 0.9);
  assert.equal(fontScaleFor('xlarge'), 1.3);
  assert.equal(fontScaleFor('nope'), 1);
});

test('scales sizes to whole pixels and leaves them alone at 1.0', () => {
  assert.equal(scaleFont(15, 1.3), 20);
  assert.equal(scaleFont(14, 1.15), 16);
  assert.equal(scaleFont(11, 0.9), 10);
  assert.equal(scaleFont(15, 0.9), 14);
  assert.equal(scaleFont(11.5, 1), 11.5);
  assert.equal(scaleFont(14, 1), 14);
});

test('scales fontSize and lineHeight of every token, nothing else', () => {
  const tokens = {
    body: { fontFamily: 'Inter', fontSize: 14, color: '#111' },
    para: { fontSize: 13, lineHeight: 19, letterSpacing: 0.6 },
    plain: { color: '#222' },
  };
  const out = scaleTypography(tokens, 1.3);
  assert.deepEqual(out, {
    body: { fontFamily: 'Inter', fontSize: 18, color: '#111' },
    para: { fontSize: 17, lineHeight: 25, letterSpacing: 0.6 },
    plain: { color: '#222' },
  });
  // The input is not changed.
  assert.equal(tokens.body.fontSize, 14);
  assert.deepEqual(scaleTypography(tokens, 1), tokens);
});
