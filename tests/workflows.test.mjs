import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, '.github', 'workflows');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.yml'));
const text = (name) => fs.readFileSync(path.join(dir, name), 'utf8').replace(/\r\n/g, '\n');
const script = fs.readFileSync(path.join(root, 'miner-builder', 'build-xmrig-android.sh'), 'utf8');

test('no workflow builds engines from a floating source ref', () => {
  for (const f of files) {
    const t = text(f);
    assert.doesNotMatch(
      t,
      /(XMRIG|LIBUV|OPENSSL|XMRIGCC|XLARIG)_REF:\s*['"]?(master|main|HEAD)\b/,
      f
    );
  }
});

test('workflow source pins equal the build script defaults', () => {
  for (const [name, ref] of [
    ['XMRIG_REF', 'v6.26.0'],
    ['LIBUV_REF', 'v1.48.0'],
    ['OPENSSL_REF', 'openssl-4.0.0']
  ]) {
    assert.match(script, new RegExp(`\\$\\{${name}:-${ref}\\}`), `script default ${name}`);
    for (const f of ['release-build.yml', 'binary-build.yml', 'validation.yml']) {
      assert.match(text(f), new RegExp(`${name}:\\s*${ref}`), `${f}: ${name}`);
    }
  }
  for (const f of files.filter((x) => text(x).includes('NDK_VERSION'))) {
    assert.match(text(f), /NDK_VERSION:\s*27\.2\.12479018/, `${f}: NDK`);
  }
});

test('release build checks each variant, verifies assets and never overwrites them', () => {
  const t = text('release-build.yml');
  assert.doesNotMatch(t, /--clobber/);
  assert.match(t, /TLS APK: lib\/\$abi\/libxmrig\.so must contain exactly one OpenSSL 4\.0\.0/);
  assert.match(t, /No-TLS APK: lib\/\$abi\/libxmrig\.so must not contain OpenSSL/);
  assert.match(
    t,
    /name: Verify release assets[\s\S]*sha256sum -c SHA256SUMS[\s\S]*SHA256SUMS\.txt/
  );
  assert.match(t, /## Source code/);
  assert.match(t, /package-engine-source\.sh/);
});

test('every release-only step is gated on a release event, never skipped by accident', () => {
  const t = text('release-build.yml');
  const steps = t.split(/\n {6}- name: /).slice(1);
  const always = ['Check formatting', 'Lint frontend', 'Run frontend unit tests', 'Build web app'];
  for (const name of always) {
    const step = steps.find((s) => s.startsWith(name));
    assert.ok(step, name);
    assert.doesNotMatch(step.split('\n\n')[0], /\n {8}if:/, `${name} must always run`);
  }
});

test('the miner-builder payload ships license, patches and source pointers', () => {
  const t = text('binary-build.yml');
  assert.match(t, /miner-payload\/LICENSE/);
  assert.match(t, /miner-payload\/patches/);
  assert.match(t, /miner-payload\/SOURCE\.md/);
  assert.match(t, /tls\/libxmrig\.so/);
  assert.match(t, /notls\/libxmrig\.so/);
});

test('the release verification workflow is manual, read-only and never publishes', () => {
  const t = text('verify-release.yml');
  assert.match(t, /on:\n {2}workflow_dispatch:/);
  assert.match(t, /permissions:\n {2}contents: read/);
  assert.doesNotMatch(t, /gh release (upload|edit|create|delete)|git push|secrets\./);
  assert.match(t, /compare-engine\.py/);
});
