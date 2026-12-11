import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8').replace(/\r\n/g, '\n');
const engines = { xmrig: 'v6.26.0', xmrigcc: '3.4.9', xlarig: 'v5.2.4' };

test('root LICENSE stays MIT and is the copy shipped in the app', () => {
  const license = read('LICENSE');
  assert.match(license, /^MIT License/);
  assert.equal(read('public/licenses/AndroMiner-MIT.txt').trim(), license.trim());
});

test('the shipped notices are the repository notices', () => {
  assert.equal(read('public/licenses/THIRD_PARTY_NOTICES.md'), read('THIRD_PARTY_NOTICES.md'));
});

test('GPL text is GPLv3 and identical to upstream (same bytes for all three engines)', () => {
  const gpl = read('public/licenses/GPL-3.0-or-later.txt');
  assert.match(gpl, /GNU GENERAL PUBLIC LICENSE\s+Version 3, 29 June 2007/);
  const work = path.join(root, 'miner-builder', 'work', 'src');
  for (const e of Object.keys(engines)) {
    const upstream = path.join(work, e, 'LICENSE');
    if (fs.existsSync(upstream))
      assert.equal(
        gpl,
        fs.readFileSync(upstream, 'utf8').replace(/\r\n/g, '\n').replace(/\s+$/, '') + '\n'
      );
  }
});

const data = await import('../src/data/openSourceLicenses.ts');
const components = data.licenseGroups.flatMap((g) => g.components);
// Identifiers the screen may show: SPDX ids, or an SPDX "WITH" expression.
const spdx = new Set([
  'MIT',
  'Apache-2.0',
  'GPL-3.0-or-later',
  'BSD-3-Clause',
  'CC0-1.0',
  'OFL-1.1',
  '0BSD',
  'Apache-2.0 WITH LLVM-exception'
]);

test('every listed dependency has a valid license identifier and a name', () => {
  assert.ok(components.length >= 30);
  for (const c of components) {
    assert.ok(c.name.trim(), 'name');
    assert.ok(spdx.has(c.license), `${c.name}: ${c.license}`);
  }
  assert.equal(
    new Set(components.map((c) => c.name + (c.version ?? ''))).size,
    components.length,
    'duplicate entry'
  );
});

test('every license link is a well-formed HTTPS URL', () => {
  for (const c of components) {
    const u = new URL(c.url);
    assert.equal(u.protocol, 'https:', c.name);
    assert.ok(!u.username && !u.password && !/\s/.test(c.url), c.name);
    assert.ok(
      ['github.com', 'www.gnu.org', 'www.apache.org'].includes(u.hostname),
      `${c.name}: ${u.hostname}`
    );
  }
});

test('engine entries link to the pinned upstream tag and note keys exist in every locale', () => {
  const engines = components.filter((c) => c.note === 'engine');
  assert.deepEqual(
    engines.map((c) => c.name),
    ['XMRig', 'XMRigCC', 'XLArig']
  );
  for (const c of engines) assert.match(c.url, /\/blob\/(v?\d[^/]*)\/LICENSE$/);
  for (const f of fs.readdirSync(path.join(root, 'src/i18n/locales'))) {
    const j = JSON.parse(fs.readFileSync(path.join(root, 'src/i18n/locales', f), 'utf8'));
    for (const k of ['view', 'viewNamed', 'offline', 'offlineBody'])
      assert.ok(j.licenses[k], `${f} ${k}`);
    for (const n of ['engine', 'tlsOnly', 'xlarigOnly'])
      assert.ok(j.licenses.note[n], `${f} note.${n}`);
  }
});

test('every license text the screen offers offline exists, GPL first', () => {
  assert.equal(data.licenseTexts[0].id, 'GPL-3.0-or-later');
  for (const t of data.licenseTexts) {
    const file = path.join(root, 'public/licenses', t.file);
    assert.ok(fs.existsSync(file) && fs.statSync(file).size > 500, t.file);
  }
  for (const f of [
    'GPL-3.0-or-later.txt',
    'Apache-2.0.txt',
    'AndroMiner-MIT.txt',
    'THIRD_PARTY_NOTICES.md'
  ]) {
    assert.ok(fs.existsSync(path.join(root, 'public/licenses', f)), f);
  }
});

test('the screen opens links through the Capacitor browser, never by rewriting the page', () => {
  const view = read('src/views/LicensesView.vue');
  assert.match(view, /@capacitor\/browser/);
  assert.match(view, /Browser\.open\(\{ url \}\)/);
  assert.doesNotMatch(view, /<a [^>]*href=/);
});

test('license files ship in the APK (web build output and, when built, the APK itself)', (t) => {
  assert.match(read('capacitor.config.ts'), /webDir: 'dist'/);
  const dist = path.join(root, 'dist/licenses');
  if (fs.existsSync(dist)) assert.ok(fs.existsSync(path.join(dist, 'GPL-3.0-or-later.txt')));
  const apk = path.join(root, 'android/app/build/outputs/apk/debug/app-debug.apk');
  if (!fs.existsSync(apk)) return t.skip('no APK built');
  let listing;
  try {
    listing = execFileSync('unzip', ['-l', apk], { encoding: 'utf8' });
  } catch {
    return t.skip('unzip not available');
  }
  for (const f of [
    'GPL-3.0-or-later.txt',
    'Apache-2.0.txt',
    'AndroMiner-MIT.txt',
    'THIRD_PARTY_NOTICES.md'
  ]) {
    assert.ok(listing.includes(`assets/public/licenses/${f}`), f);
  }
});

test('engine versions in the notices match the build script and release workflow', () => {
  const notices = read('THIRD_PARTY_NOTICES.md');
  const script = read('miner-builder/build-xmrig-android.sh');
  const workflow = read('.github/workflows/release-build.yml');
  assert.match(script, /XMRIG_REF:-v6\.26\.0/);
  assert.match(script, /XMRIGCC_REF:-3\.4\.9/);
  assert.match(script, /XLARIG_REF:-v5\.2\.4/);
  assert.match(workflow, /XMRIG_REF: v6\.26\.0/);
  for (const v of ['6.26.0', '3.4.9', '5.2.4', '1.48.0', '4.0.0'])
    assert.ok(notices.includes(v), v);
});

test('every engine patch is documented and the build no longer edits source with perl', () => {
  const notices = read('THIRD_PARTY_NOTICES.md');
  const script = read('miner-builder/build-xmrig-android.sh');
  assert.doesNotMatch(script, /perl -0?pi/);
  for (const e of Object.keys(engines)) {
    const dir = path.join(root, 'miner-builder', 'patches', e);
    const patches = fs.readdirSync(dir).filter((f) => f.endsWith('.patch'));
    assert.ok(patches.length >= 2, e);
    for (const p of patches) {
      assert.ok(notices.includes(p), `${p} missing from THIRD_PARTY_NOTICES.md`);
      assert.match(fs.readFileSync(path.join(dir, p), 'utf8'), /^diff --git /m);
    }
  }
});

test('patches apply to pristine upstream tags (when the engine sources are checked out)', (t) => {
  const work = path.join(root, 'miner-builder', 'work', 'src');
  for (const e of Object.keys(engines)) {
    if (!fs.existsSync(path.join(work, e, '.git'))) return t.skip('engine sources not checked out');
    const tmp = fs.mkdtempSync(
      path.join(fs.realpathSync(process.env.TEMP || '/tmp'), `patch-${e}-`)
    );
    try {
      const git = (...a) =>
        execFileSync('git', ['-c', 'core.autocrlf=false', ...a], { cwd: tmp, stdio: 'pipe' });
      const tag = execFileSync('git', ['-C', path.join(work, e), 'rev-parse', 'HEAD'], {
        encoding: 'utf8'
      }).trim();
      git('clone', '-q', '--shared', '--no-checkout', path.join(work, e), '.');
      git('checkout', '-q', '-f', tag);
      const dir = path.join(root, 'miner-builder', 'patches', e);
      for (const p of fs.readdirSync(dir).filter((f) => f.endsWith('.patch')))
        git('apply', path.join(dir, p));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
});

test('randomx_vector.cpp is marked GPL', () => {
  assert.match(
    read('miner-builder/validate/randomx_vector.cpp'),
    /^\/\/ SPDX-License-Identifier: GPL-3\.0-or-later/
  );
});

test('release workflow attaches the engine source bundle', () => {
  const workflow = read('.github/workflows/release-build.yml');
  assert.match(workflow, /package-engine-source\.sh/);
  assert.match(workflow, /androminer-engine-source-/);
  assert.match(workflow, /sha256sum \*\.apk \*\.zip \*\.tar\.gz/);
  assert.match(read('.github/workflows/binary-build.yml'), /SOURCE\.md/);
});

test('repository links use the canonical repository', () => {
  const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
  const stale = tracked.filter(
    (f) =>
      !f.startsWith('android/app/src/main/assets/') &&
      // These two name the old repository on purpose (the audit's L4 note, this search string).
      f !== 'LICENSING_AUDIT.md' &&
      f !== 'tests/licenses.test.mjs' &&
      /\.(md|ts|vue|mjs|java|sh|ps1|html|yml|json|env\.example)$/.test(f) &&
      fs.existsSync(path.join(root, f)) &&
      read(f).includes('Stawa/AndroMiner')
  );
  assert.deepEqual(stale, []);
});

test('no signing keys are tracked', () => {
  const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' });
  assert.doesNotMatch(tracked, /\.(jks|keystore|p12|pem)$|\.jks\.base64$/m);
});

const noticeEntries = () => {
  const out = [];
  for (const part of read('THIRD_PARTY_NOTICES.md')
    .split(/^#### /m)
    .slice(1)) {
    const [title, ...rest] = part.split('\n');
    const entry = { name: title.trim() };
    for (const line of rest) {
      const m = line.match(/^- ([A-Za-z ]+): (.*)$/);
      if (m) entry[m[1]] = m[2].trim();
    }
    out.push(entry);
  }
  return out;
};
const unlink = (v) => (v ?? '').replace(/^<|>$/g, '');
const movingRef = /\/(blob|tree)\/(main|master|HEAD|develop|trunk|androidx-main)(\/|$)/;

test('notices: every dependency has version, copyright, SPDX id, source and license links', () => {
  const entries = noticeEntries().filter((e) => e.name !== 'Coin logos');
  assert.ok(entries.length >= 40, `only ${entries.length} entries`);
  const hosts = new Set(['github.com', 'www.apache.org', 'android.googlesource.com']);
  for (const e of entries) {
    for (const key of ['Version', 'Copyright', 'License', 'Source', 'License file']) {
      assert.ok(e[key], `${e.name}: missing ${key}`);
    }
    assert.ok(spdx.has(e.License), `${e.name}: ${e.License}`);
    for (const key of ['Source', 'License file']) {
      const u = new URL(unlink(e[key]));
      assert.equal(u.protocol, 'https:', `${e.name} ${key}`);
      assert.ok(hosts.has(u.hostname), `${e.name} ${key}: ${u.hostname}`);
      assert.ok(!/\s/.test(unlink(e[key])), `${e.name} ${key} has whitespace`);
    }
  }
});

test('notices: links are pinned to a tag or commit and the license file is in the source repository', () => {
  for (const e of noticeEntries().filter((x) => x.name !== 'Coin logos')) {
    const src = unlink(e.Source);
    const lic = unlink(e['License file']);
    assert.ok(!movingRef.test(src) && !movingRef.test(lic), `${e.name}: moving branch link`);
    if (!src.startsWith('https://github.com/')) continue;
    assert.match(src, /^https:\/\/github\.com\/[^/]+\/[^/]+\/tree\//, `${e.name} source`);
    assert.match(lic, /^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\//, `${e.name} license`);
    const repo = (u) => u.split('/').slice(3, 5).join('/');
    assert.equal(repo(lic), repo(src), `${e.name}: license file is in another repository`);
  }
});

test('notices: every license link on the licenses screen is listed with the same license and version', () => {
  const entries = noticeEntries();
  const byUrl = new Map(entries.map((e) => [unlink(e['License file']), e]));
  for (const c of components.filter((x) => x.name !== 'AndroMiner')) {
    const e = byUrl.get(c.url);
    assert.ok(e, `${c.name}: ${c.url} is not a license link in THIRD_PARTY_NOTICES.md`);
    assert.equal(e.License, c.license, c.name);
    if (c.version)
      assert.ok(e.Version.includes(c.version), `${c.name}: ${e.Version} vs ${c.version}`);
    assert.ok(!movingRef.test(c.url), `${c.name}: moving branch link`);
  }
});

test('notices: Android dependencies match the resolved release classpath', () => {
  const notices = read('THIRD_PARTY_NOTICES.md');
  const by = Object.fromEntries(noticeEntries().map((e) => [e.name, e]));
  assert.equal(by['JetBrains annotations'].Version, '23.0.0');
  assert.equal(by.JSpecify.Version, '1.0.0');
  assert.equal(by['Guava ListenableFuture'].Version, '1.0');
  assert.doesNotMatch(notices, /annotations 13\.0|Version: 13\.0/);
  assert.match(notices, /^\| `androidx\.activity:activity` +\| +\d/m);
  assert.match(notices, /^\| `androidx\.webkit:webkit` +\| +\d/m);
});

test('notices: static and dynamic linking stay distinct', () => {
  const notices = read('THIRD_PARTY_NOTICES.md');
  const by = Object.fromEntries(noticeEntries().map((e) => [e.name, e]));
  assert.match(
    by['libc++ (Android NDK 27.2)'].Notes,
    /Linked statically .* not a dynamic dependency/
  );
  assert.match(by.libuv.Notes, /statically/);
  assert.match(by.OpenSSL.Notes, /TLS builds only; linked statically/);
  assert.match(notices, /plus \*\*liblog\*\* for XMRigCC/);
  assert.match(notices, /libc, libm and libdl for every engine/);
});

test('notices: argon2 keeps its MIT identifier and states the unverified ancestry', () => {
  const a = Object.fromEntries(noticeEntries().map((e) => [e.name, e])).argon2;
  assert.equal(a.License, 'MIT');
  assert.match(a.Copyright, /Ondrej Mosnáček/);
  assert.match(a.Notes, /P-H-C\/phc-winner-argon2, CC0 1\.0 or Apache-2\.0/);
  assert.match(a.Notes, /\*\*unverified\*\*/);
});

test('notices: the local license texts they refer to exist and the root and APK copies are identical', () => {
  const notices = read('THIRD_PARTY_NOTICES.md');
  const table = notices.split('## Local license texts')[1].split('## Not bundled')[0];
  const files = [...table.matchAll(/\]\(((?:public|website\/public)\/licenses\/[^)]+)\)/g)].map(
    (m) => m[1]
  );
  assert.ok(files.length >= 8);
  for (const f of files) assert.ok(fs.existsSync(path.join(root, f)), f);
  assert.deepEqual(
    fs.readFileSync(path.join(root, 'THIRD_PARTY_NOTICES.md')),
    fs.readFileSync(path.join(root, 'public/licenses/THIRD_PARTY_NOTICES.md'))
  );
});

test('the patches README limits 0001 on XMRigCC to the strip step', () => {
  assert.match(
    read('miner-builder', 'patches', 'README.md'),
    /XMRigCC: skips the host strip step only/
  );
});

test('website notices page is routed, linked and backed by the static file', () => {
  assert.ok(fs.existsSync(path.join(root, 'website/public/licenses/website-components.txt')));
  assert.match(read('website', 'src', 'site', 'SiteFooter.vue'), /links\.notices/);
  assert.match(read('website', 'src', 'site', 'content.ts'), /notices: '\/notices'/);
  assert.match(read('website', 'vite.config.ts'), /'\/notices'/);
  assert.match(read('vercel.json'), /"source": "\/notices"/);
  assert.match(read('website', 'src', 'legal', 'LegalApp.vue'), /NoticesPage/);
  assert.match(
    read('website', 'src', 'legal', 'NoticesPage.vue'),
    /licenses\/website-components\.txt/
  );
});
