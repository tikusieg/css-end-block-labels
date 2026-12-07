import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLabels } from '../src/parser';
import { ParseCache } from '../src/cache';

test('local mode keeps nested selectors unexpanded', () => {
  const source = '.a { &-inner { & + & {} } }';
  const labels = parseLabels(source, 'scss', 'local');
  assert.deepEqual(labels.map(b => b.resolved), ['& + &', '&-inner', '.a']);
  assert.deepEqual(labels.map(b => b.local), labels.map(b => b.resolved));
});

test('cache reparses when selector mode changes without editing', () => {
  const cache = new ParseCache();
  let reads = 0;
  const text = () => { reads++; return '.a { .b {} }'; };
  assert.equal(cache.get('sample', 1, 'scss', text, 'local')[0].resolved, '.b');
  cache.get('sample', 1, 'scss', text, 'local');
  assert.equal(reads, 1);
  assert.equal(cache.get('sample', 1, 'scss', text, 'resolved')[0].resolved, '.a .b');
  assert.equal(cache.get('sample', 1, 'scss', text, 'local')[0].resolved, '.b');
  assert.equal(reads, 3);
});

test('repeated nesting references remain bounded across levels', () => {
  const source = '.a {' + '& & {'.repeat(20) + '}'.repeat(21);
  const labels = parseLabels(source, 'scss');
  assert.equal(labels.length, 21);
  assert.ok(labels.every(b => b.resolved.length <= 4096));
  assert.ok(labels.some(b => b.resolved === '& &'));
});

for (const language of ['css', 'scss', 'less']) {
  test(`${language}: basic nesting, at-rule, and brace positions`, () => {
    const source = '.about {\n @media (width < 800px) {\n .title {\n color: red;\n }\n }\n}';
    const labels = parseLabels(source, language);
    assert.deepEqual(labels.map(b => b.resolved), ['.about .title', '@media (width < 800px)', '.about']);
    assert.deepEqual(labels.map(b => b.depth), [2, 1, 0]);
    for (const block of labels) assert.equal(source[block.close], '}');
  });
  test(`${language}: comments, strings, URL and adjacent braces`, () => {
    const source = '.a { /* } */ .b { content: "}"; background: url("data:image/svg+xml,{x}"); }}';
    const labels = parseLabels(source, language);
    assert.equal(labels.length, 2);
    assert.equal(labels[0].close, source.length - 2);
    assert.equal(labels[1].close, source.length - 1);
  });
  test(`${language}: CRLF and inclusive line count`, () => {
    const labels = parseLabels('.a {\r\n color: red;\r\n}', language);
    assert.equal(labels[0].endLine - labels[0].startLine + 1, 3);
  });
  test(`${language}: empty block and keyframes`, () => {
    assert.equal(parseLabels('.empty {}', language).length, 1);
    const labels = parseLabels('@keyframes fade { from { opacity: 0 } to { opacity: 1 }}', language);
    assert.deepEqual(labels.map(b => b.resolved), ['from', 'to', '@keyframes fade']);
  });
  test(`${language}: syntax errors never throw or decorate missing braces`, () => {
    assert.doesNotThrow(() => parseLabels('.ok {}\n.broken { color: "', language));
    const source = '.ok {}\n.broken {\n .child {}';
    const blocks = parseLabels(source, language);
    assert.ok(blocks.some(b => b.local === '.ok'));
    assert.ok(!blocks.some(b => b.local === '.broken'));
  });
}
test('SCSS interpolation and suffix expansion', () => {
  const source = '.about { &-inner { &-title {} } .#{$name} { content: "#{foo}"; } }';
  assert.deepEqual(parseLabels(source, 'scss').map(b => b.resolved), ['.about-inner-title', '.about-inner', '.#{$name}', '.about']);
});
test('Less interpolation', () => {
  assert.deepEqual(parseLabels('.a { .@{name} {} }', 'less').map(b => b.resolved), ['.@{name}', '.a']);
});
test('custom property brace values are declarations', () => {
  assert.deepEqual(parseLabels('.a { --value: { x: y }; color: red; }', 'css').map(b => b.local), ['.a']);
});
test('large file', () => {
  const source = Array.from({length: 5000}, (_, i) => `.item-${i} {\n color: red;\n}`).join('\n');
  assert.equal(parseLabels(source, 'scss').length, 5000);
});
test('minLines starts at the opening brace, not the selector', () => {
  const block = parseLabels('.a,\n.b\n{\n color: red;\n}', 'css')[0];
  assert.equal(block.startLine, 2);
  assert.equal(block.endLine, 4);
});
test('opening brace skips interpolation and quoted braces', () => {
  const block = parseLabels('.x-#{"{"}\n{\n color: red;\n}', 'scss')[0];
  assert.equal(block.startLine, 1);
});
