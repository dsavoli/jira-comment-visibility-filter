'use strict';
// Unit tests for the export filter (stripComments). The userscript is one IIFE, so the function is
// cut out of the source text and evaluated on its own.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '..', 'jira-comment-visibility-filter.user.js'), 'utf8');
const m = src.match(/function stripComments[\s\S]*?\n {2}\}\n/);
assert.ok(m, 'stripComments not found in the userscript');
const stripComments = new Function(m[0] + '; return stripComments;')();

const row = (id) => `
        <tr id="comment-header-${id}"><td bgcolor="#f0f0f0">Comment by <a>Someone</a></td></tr>
        <tr id="comment-body-${id}"><td bgcolor="#ffffff"><p>body of ${id}</p></td></tr>`;
const html = `<html><body><table>${row(100)}${row(101)}${row(102)}</table></body></html>`;

const xml = `<comments>
  <comment id="100" author="a" created="x">&lt;p&gt;public&lt;/p&gt;</comment>
  <comment id="101" author="b" created="x" rolelevel="Developers" >&lt;p&gt;secret&lt;/p&gt;</comment>
  <comment id="102" author="c" created="x">&lt;p&gt;public too&lt;/p&gt;</comment>
</comments>`;

test('word/html: removes header and body row of a hidden comment', () => {
  const out = stripComments(html, 'word', ['101']);
  assert.ok(!out.includes('comment-header-101'));
  assert.ok(!out.includes('comment-body-101'));
  assert.ok(!out.includes('body of 101'));
  assert.ok(out.includes('body of 100') && out.includes('body of 102'));
});

test('word/html: several ids at once', () => {
  const out = stripComments(html, 'html', ['100', '102']);
  assert.ok(out.includes('body of 101'));
  assert.ok(!out.includes('body of 100') && !out.includes('body of 102'));
});

test('xml: removes the whole <comment> element', () => {
  const out = stripComments(xml, 'xml', ['101']);
  assert.ok(!out.includes('secret'));
  assert.ok(!out.includes('id="101"'));
  assert.ok(out.includes('public') && out.includes('public too'));
});

test('an id that is not in the export changes nothing', () => {
  assert.strictEqual(stripComments(html, 'word', ['999']), html);
  assert.strictEqual(stripComments(xml, 'xml', ['999']), xml);
});

test('an id that is a prefix of another does not remove the longer one', () => {
  const out = stripComments(html.replace(/102/g, '1020'), 'word', ['102']);
  assert.ok(out.includes('body of 1020'));
});

test('no ids: input is returned as is', () => {
  assert.strictEqual(stripComments(html, 'word', []), html);
});
