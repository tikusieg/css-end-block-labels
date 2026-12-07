import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveSelector } from '../src/parser/selector-resolver';
test('expansion length is bounded even with a single parent', () => {
  const parent = '.' + 'a'.repeat(2100);
  assert.equal(resolveSelector('& + &', parent, 'scss'), '& + &');
});
test('aggregate selector list length is bounded', () => {
  const parent = '.' + 'a'.repeat(100);
  const local = Array.from({length: 50}, (_, i) => `.child${i}`).join(', ');
  assert.equal(resolveSelector(local, parent, 'scss'), local);
});
test('oversized inputs fall back to the local selector', () => {
  assert.equal(resolveSelector('&', '.' + 'a'.repeat(5000), 'scss'), '&');
  const local = '.' + 'a'.repeat(5000);
  assert.equal(resolveSelector(local, '.parent', 'scss'), local);
});
for (const [local, parent, expected] of [
  ['&-inner', '.about', '.about-inner'],
  ['&:hover', '.button', '.button:hover'],
  ['.active &', '.button', '.active .button'],
  ['.x, .y', '.a, .b', '.a .x, .b .x, .a .y, .b .y'],
  [':is(.x, .y):not(.z, .w)', '.a', '.a :is(.x, .y):not(.z, .w)'],
  ['[data-text="&"]', '.a', '.a [data-text="&"]'],
  ['& + &', '.a', '.a + .a'],
  ['.x\\,y', '.a', '.a .x\\,y']
]) test(`${parent} / ${local}`, () => assert.equal(resolveSelector(local, parent, 'scss'), expected));
test('CSS list nesting preserves specificity', () => {
  assert.equal(resolveSelector('&:hover', '.a, #b', 'css'), ':is(.a, #b):hover');
});
test('dynamic selectors remain local', () => {
  assert.equal(resolveSelector('.#{$name}', '.a', 'scss'), '.#{$name}');
});
test('combinatorial expansion is bounded', () => {
  const many = Array.from({length: 20}, (_, i) => `.a${i}`).join(', ');
  assert.equal(resolveSelector(many, many, 'scss'), many);
});
test('multiple nesting references produce independent combinations', () => {
  assert.equal(resolveSelector('& + &', '.a, .b', 'scss'), '.a + .a, .a + .b, .b + .a, .b + .b');
});
test('native CSS does not perform Sass suffix concatenation', () => {
  assert.equal(resolveSelector('&-item', '.a', 'css'), '&-item');
});
