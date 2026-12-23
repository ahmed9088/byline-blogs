import assert from 'node:assert/strict';
import test from 'node:test';
import { escapeXml } from './xml.js';

test('XML escaping prevents markup and CDATA terminators from breaking the feed', () => {
  assert.equal(
    escapeXml(`A & <tag attr="value"> ' ]]>`),
    'A &amp; &lt;tag attr=&quot;value&quot;&gt; &apos; ]]&gt;'
  );
});
