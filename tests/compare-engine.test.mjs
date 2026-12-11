import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tool = path.join(root, 'miner-builder', 'verify', 'compare-engine.py');
const have = (cmd) => spawnSync(cmd, ['--version'], { stdio: 'ignore' }).status === 0;
const runnable = process.platform === 'linux' && have('python3') && have('readelf');
const binary = '/bin/ls';

const run = (a, b) => {
  const r = spawnSync('python3', ['-I', tool, a, b], { encoding: 'utf8' });
  return { status: r.status, report: r.stdout ? JSON.parse(r.stdout) : null, stderr: r.stderr };
};

test('compare-engine only says bit-for-bit when the hashes match', { skip: !runnable }, () => {
  const same = run(binary, binary);
  assert.equal(same.status, 0);
  assert.equal(same.report.verdict, 'BIT-FOR-BIT IDENTICAL');

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cmp-engine-'));
  try {
    const copy = path.join(tmp, 'changed');
    const bytes = fs.readFileSync(binary);
    // Flip one byte in the middle of the file: same layout and symbols, different content.
    bytes[Math.floor(bytes.length / 2)] ^= 0xff;
    fs.writeFileSync(copy, bytes);
    const changed = run(binary, copy);
    assert.notEqual(changed.report.verdict, 'BIT-FOR-BIT IDENTICAL');
    assert.notEqual(changed.report.release_sha256, changed.report.rebuilt_sha256);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('compare-engine rejects input that is not a 64-bit ELF file', { skip: !runnable }, () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cmp-engine-'));
  try {
    const text = path.join(tmp, 'text');
    fs.writeFileSync(text, 'not an elf');
    assert.notEqual(run(binary, text).status, 0);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
