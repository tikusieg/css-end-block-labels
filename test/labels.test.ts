import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labelText } from '../src/labels';
import { ParseCache } from '../src/cache';
import type { LabelSettings, BlockLabel } from '../src/types';
const config: LabelSettings = {enabled:true,languages:['css'],selectorMode:'resolved',minLines:3,minDepth:0,showAtRules:true,showSingleLine:false,labelPrefix:'',labelSuffix:'',labelMargin:'1em',opacity:1,maxLabelLength:120,debounceDelay:150};
const block: BlockLabel = {close:20,startLine:0,endLine:2,depth:0,local:'&-b',resolved:'.a-b',atRule:false};
test('inclusive lines and single-line override', () => {
  assert.equal(labelText(block, config), '.a-b');
  assert.equal(labelText({...block,endLine:1}, config), undefined);
  assert.equal(labelText({...block,endLine:0}, {...config,showSingleLine:true}), '.a-b');
});
test('depth, at-rule and local mode', () => {
  assert.equal(labelText(block, {...config,minDepth:1}), undefined);
  assert.equal(labelText({...block,atRule:true}, {...config,showAtRules:false}), undefined);
  assert.equal(labelText(block, {...config,selectorMode:'local'}), '&-b');
});
test('prefix, suffix, Unicode truncation and no line breaks', () => {
  assert.equal(labelText(block, {...config,labelPrefix:'[',labelSuffix:']',maxLabelLength:5}), '[.a-…');
  assert.equal(labelText({...block,resolved:'😀😀😀'}, {...config,maxLabelLength:2}), '😀…');
  assert.equal(labelText(block, {...config,maxLabelLength:1}), '…');
  assert.equal(labelText(block, {...config,maxLabelLength:0}), '.a-b');
  assert.equal(labelText({...block,resolved:'.a,\n.b'}, config), '.a, .b');
});
test('cache keys include URI, version and language; close evicts', () => {
  const cache = new ParseCache(); let reads = 0;
  const text = () => { reads++; return '.a {}'; };
  cache.get('a',1,'css',text); cache.get('a',1,'css',text); assert.equal(reads,1);
  cache.get('a',2,'css',text); cache.get('a',2,'scss',text); assert.equal(reads,3);
  cache.delete('a'); cache.get('a',2,'scss',text); assert.equal(reads,4);
});
