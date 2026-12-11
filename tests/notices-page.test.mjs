import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseNotices, purposeNames } from '../website/src/legal/notices.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const markdown = fs.readFileSync(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'utf8');
const groups = parseNotices(markdown);
const all = groups.flatMap((g) => g.notices);

test('the notices page lists every #### entry of THIRD_PARTY_NOTICES.md', () => {
  const entries = markdown.match(/^#### /gm) ?? [];
  assert.equal(all.length, entries.length);
  assert.ok(all.length >= 40);
  assert.equal(new Set(all.map((n) => n.name)).size, all.length, 'names are unique');
});

test('every component has a purpose, a version, an SPDX license and https links', () => {
  for (const n of all) {
    assert.ok(n.purpose, `${n.name}: purpose`);
    assert.ok(n.version, `${n.name}: version`);
    assert.ok(n.license, `${n.name}: license`);
    // The coin logos point at a file in this repository, not at an upstream project.
    if (n.name !== 'Coin logos') assert.match(n.source, /^https:\/\//, `${n.name}: source`);
    if (n.licenseFile) assert.match(n.licenseFile, /^https:\/\//, `${n.name}: license file`);
  }
});

test('no purpose is kept for a component that is not in the notices', () => {
  const names = new Set(all.map((n) => n.name));
  for (const name of purposeNames) assert.ok(names.has(name), `stale purpose: ${name}`);
});

test('license files are pinned to a version or commit, never a moving branch', () => {
  for (const n of all.filter((x) => x.licenseFile)) {
    assert.doesNotMatch(n.licenseFile, /\/(blob|raw|tree)\/(master|main|HEAD)\//, n.name);
  }
});

test('terms that are not a single plain license are flagged on the page', () => {
  const byName = Object.fromEntries(all.map((n) => [n.name, n]));
  assert.equal(byName['libc++'].terms, 'multiple');
  assert.equal(byName['Coin logos'].terms, 'custom');
  assert.equal(byName['Coin logos'].licenseFile, undefined);
  assert.equal(byName.XMRig.terms, 'single');
});

test('the page links to licenses instead of inlining their text', () => {
  const page = fs.readFileSync(path.join(root, 'website/src/legal/NoticesPage.vue'), 'utf8');
  assert.doesNotMatch(page, /Permission is hereby granted|GNU GENERAL PUBLIC LICENSE/);
  assert.match(page, /THIRD_PARTY_NOTICES\.md\?raw/);
  assert.match(page, /not a substitute for the license texts/);
});
