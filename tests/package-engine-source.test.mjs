import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(root, 'miner-builder', 'package-engine-source.sh');
const deps = ['xmrig', 'xmrigcc', 'xlarig', 'libuv', 'openssl'];
const onLinux = process.platform === 'linux';
const git = (cwd, ...args) =>
  execFileSync(
    'git',
    ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args],
    { cwd, encoding: 'utf8' }
  );

// The upstream trees must come out byte for byte, whatever the clone's attributes or autocrlf say.
function makeUpstream(dir) {
  fs.mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q');
  fs.writeFileSync(path.join(dir, 'crlf.txt'), 'one\r\ntwo\r\n');
  fs.writeFileSync(path.join(dir, 'lf.txt'), 'one\ntwo\n');
  fs.writeFileSync(path.join(dir, 'skipped.txt'), 'export-ignore must not drop this\n');
  fs.mkdirSync(path.join(dir, '.hidden dir'));
  fs.writeFileSync(path.join(dir, '.hidden dir', 'a file.txt'), 'hidden\n');
  fs.writeFileSync(path.join(dir, 'run.sh'), '#!/bin/sh\n', { mode: 0o755 });
  fs.symlinkSync('lf.txt', path.join(dir, 'link'));
  git(dir, 'add', '-A');
  git(
    dir,
    'update-index',
    '--add',
    '--cacheinfo',
    '160000,0123456789012345678901234567890123456789,sub'
  );
  git(dir, 'commit', '-q', '-m', 'seed');
  // Attributes and autocrlf arrive after the blobs exist, as in a real clone that is later checked out on Windows.
  git(dir, 'config', 'core.autocrlf', 'true');
  fs.writeFileSync(
    path.join(dir, '.gitattributes'),
    '* text eol=crlf\nskipped.txt export-ignore\n'
  );
  git(dir, 'add', '.gitattributes');
  git(dir, 'commit', '-q', '-m', 'attributes');
  fs.writeFileSync(path.join(dir, 'lf.txt'), 'dirty work tree edit\n'); // the archive must use HEAD, not this
}

test(
  'package-engine-source.sh writes upstream trees exactly as committed',
  { skip: !onLinux },
  () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pkg-engine-'));
    try {
      const srcDir = path.join(tmp, 'src');
      for (const dep of deps) makeUpstream(path.join(srcDir, dep));
      const run = (name) => {
        const out = path.join(tmp, name);
        const r = spawnSync('bash', [script, out, 'vtest'], {
          env: { ...process.env, ENGINE_SRC_DIR: srcDir },
          encoding: 'utf8'
        });
        assert.equal(r.status, 0, r.stderr);
        return out;
      };
      const first = run('one.tar.gz');
      assert.deepEqual(
        fs.readFileSync(first),
        fs.readFileSync(run('two.tar.gz')),
        'archive is deterministic'
      );

      const ex = path.join(tmp, 'x');
      fs.mkdirSync(ex);
      execFileSync('tar', ['-xzf', first, '-C', ex]);
      const bundle = path.join(ex, 'androminer-engine-source-vtest');
      for (const dep of deps) {
        const t = path.join(bundle, 'upstream', dep);
        assert.equal(
          fs.readFileSync(path.join(t, 'crlf.txt'), 'latin1'),
          'one\r\ntwo\r\n',
          `${dep}: CRLF kept`
        );
        assert.equal(
          fs.readFileSync(path.join(t, 'lf.txt'), 'latin1'),
          'one\ntwo\n',
          `${dep}: HEAD content, no eol conversion`
        );
        assert.ok(fs.existsSync(path.join(t, 'skipped.txt')), `${dep}: export-ignore file kept`);
        assert.ok(fs.existsSync(path.join(t, '.gitattributes')), `${dep}: dotfile kept`);
        assert.ok(
          fs.existsSync(path.join(t, '.hidden dir', 'a file.txt')),
          `${dep}: hidden dir with spaces kept`
        );
        assert.ok(fs.statSync(path.join(t, 'run.sh')).mode & 0o111, `${dep}: executable bit kept`);
        assert.equal(fs.readlinkSync(path.join(t, 'link')), 'lf.txt', `${dep}: symlink kept`);
      }
      const manifest = fs.readFileSync(path.join(bundle, 'MANIFEST.txt'), 'utf8');
      assert.match(manifest, /openssl\/sub 0123456789012345678901234567890123456789/);
      for (const dep of deps)
        assert.match(
          manifest,
          new RegExp(`^ {2}${dep} +[0-9a-f]{40} +tree [0-9a-f]{40} +7 files`, 'm')
        );

      // AndroMiner's own build inputs and licensing files travel with the source.
      for (const p of [
        'LICENSE',
        'THIRD_PARTY_NOTICES.md',
        'licenses/GPL-3.0-or-later.txt',
        'miner-builder/build-xmrig-android.sh',
        'miner-builder/print-engine-pins.sh',
        'miner-builder/patches/README.md',
        '.github/workflows/release-build.yml',
        'android/app/build.gradle'
      ]) {
        assert.ok(fs.existsSync(path.join(bundle, p)), `${p} is in the bundle`);
      }
      const sums = spawnSync('sha256sum', ['-c', '--quiet', 'SHA256SUMS.txt'], {
        cwd: bundle,
        encoding: 'utf8'
      });
      assert.equal(sums.status, 0, sums.stdout + sums.stderr);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
);

test('package-engine-source.sh stops when an upstream clone is missing', { skip: !onLinux }, () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pkg-engine-'));
  try {
    const r = spawnSync('bash', [script, path.join(tmp, 'o.tar.gz'), 'vtest'], {
      env: { ...process.env, ENGINE_SRC_DIR: path.join(tmp, 'empty') },
      encoding: 'utf8'
    });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /source is missing/);
    assert.equal(fs.existsSync(path.join(tmp, 'o.tar.gz')), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
