'use strict';
// Versioning guard: the @version in the userscript, package.json and the newest CHANGELOG entry
// must agree, and the metadata block must carry what auto-update and the Jira guard need.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const script = read('jira-comment-visibility-filter.user.js');
const header = script.match(/\/\/ ==UserScript==([\s\S]*?)\/\/ ==\/UserScript==/)[1];
const meta = (key) => (header.match(new RegExp('// @' + key + '\\s+(.+)')) || [])[1];

const SEMVER = /^\d+\.\d+\.\d+$/;

test('@version is semantic', () => {
  assert.match(meta('version'), SEMVER);
});

test('@version equals package.json version', () => {
  assert.strictEqual(meta('version'), JSON.parse(read('package.json')).version);
});

test('newest CHANGELOG entry equals @version', () => {
  const first = read('CHANGELOG.md').match(/^## \[(\d+\.\d+\.\d+)\]/m);
  assert.ok(first, 'CHANGELOG.md has no "## [x.y.z]" entry');
  assert.strictEqual(first[1], meta('version'));
});

test('auto-update URLs point at the script in this repository', () => {
  for (const k of ['downloadURL', 'updateURL']) {
    assert.match(meta(k), /^https:\/\/raw\.githubusercontent\.com\/dsavoli\/jira-comment-visibility-filter\/main\/jira-comment-visibility-filter\.user\.js$/);
  }
});

test('no @match/@include regex (Tampermonkey lint: avoid-regexp-include)', () => {
  const lines = header.split('\n').filter((l) => /@(include|match)\s/.test(l));
  assert.ok(lines.length > 0);
  lines.forEach((l) => assert.ok(!/@include\s+\//.test(l), l));
});

test('the Jira Server/DC guard is still in the script', () => {
  assert.ok(script.includes('meta[name="application-name"]'));
});

test('the repository host and raw host are excluded (the repo URL contains "jira")', () => {
  assert.match(header, /\/\/ @exclude\s+https:\/\/github\.com\/\*/);
  assert.match(header, /\/\/ @exclude\s+https:\/\/raw\.githubusercontent\.com\/\*/);
});
