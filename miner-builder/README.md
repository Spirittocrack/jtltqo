# Android miner builder

Builds the CPU-only XMRig executable used by AndroMiner. The default target is
`arm64-v8a`, Android API 29, with TLS enabled. `ABI=armeabi-v7a` builds the 32-bit ARM
miner (API 24, NEON required, stripped release flags); see
[docs/engines.md](../docs/engines.md#armv7-armeabi-v7a) for what is and is not verified.

The app can download prebuilt miners from the
[`miner-builder` branch](https://github.com/AnnoyTech/AndroMiner/tree/miner-builder).
Build locally when you need a different XMRig version or build configuration.

The downloader uses an immutable revision and the SHA-256 pins embedded in
`MinerIntegrity.java`. It never executes the current branch head.
Publishing a new binary does not automatically authorize existing APKs to run it.
Review the binary's source/version, independently verify both variant hashes, and
update the APK pins when approving a new engine. APK signing authenticates those pins;
this is not a replacement for reproducible builds or signed build provenance.

## Engines

`ENGINE` selects the upstream miner: `xmrig` (default), `xmrigcc` (miner only, remote-control
client, shell and server disabled) or `xlarig` (Scala, Panthera). Each engine builds in its own
source and build directories and installs its own library (`libxmrig.so`, `libxmrigcc.so`,
`libxlarig.so`). XMRigCC and XLArig are built for `arm64-v8a` and `armeabi-v7a`.
`build-all-engines.sh` builds every engine for every ABI into `jniLibs`, and
`print-engine-pins.sh` produces the download pins after a publish. See
[docs/engines.md](../docs/engines.md) for status and
[validate-engine-device.sh](validate-engine-device.sh) for checking one on a real device.

```bash
ENGINE=xmrigcc WITH_TLS=ON RELEASE_BUILD=1 bash miner-builder/build-xmrig-android.sh
```

## Licenses and source

The engines are GPL-3.0-or-later and are modified only by [patches](patches/README.md).
`package-engine-source.sh <out.tar.gz> <tag> [files to hash]` bundles the corresponding source
(pristine upstream trees at the commits that were built, patches, scripts, manifest). Run it after
the engine builds; the release workflow does and attaches the result to the release. Upstream files
are written byte for byte (no line-ending conversion, `export-ignore` files kept) and each tree is
checked against its commit before packaging, so run it on Linux; `SHA256SUMS.txt` in the bundle
covers every other file. See
[THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

### Verifying a release

TLS and non-TLS engines are built by separate runs (`WITH_TLS=ON` / `OFF`); the non-TLS library
contains no OpenSSL, and the release workflow fails if that, or the TLS banner, is wrong.
The Verify release engine build workflow (`verify-release.yml`, manual and read-only) rebuilds a
tag's engines and runs `verify/compare-engine.py` against the library in the release APKs. Its verdict
says "bit-for-bit" only when the SHA-256 values match. Local rebuilds of all five existing releases
were source-corresponding but not bit-for-bit: the build embeds build dates and the CI workspace and
NDK paths, and the TLS build is not repeatable even against itself. See the reproducibility entry
(H2) in [LICENSING_AUDIT.md](../LICENSING_AUDIT.md).

## Requirements

- Android SDK and NDK, Git, CMake, and Ninja. The Bash builder also requires pkg-config.
- TLS builds also need `make` and a full Perl installation. On Windows, use MSYS2
  Perl; Git for Windows Perl and Strawberry Perl are not supported by this TLS build.

Set `ANDROID_HOME` or `ANDROID_SDK_ROOT` to the SDK directory. The scripts detect
an installed NDK, or you can select one with `ANDROID_NDK_HOME`.

## Build

Run from the repository root.

Windows:

```powershell
.\miner-builder\build-xmrig-android.ps1
```

Linux or WSL, using a Linux SDK/NDK:

```bash
bash miner-builder/build-xmrig-android.sh
```

| Option                                         | PowerShell               | Bash environment  |
| ---------------------------------------------- | ------------------------ | ----------------- |
| Disable TLS                                    | `-NoTls`                 | `WITH_TLS=OFF`    |
| Build without copying into the Android project | `-SkipInstall`           | `SKIP_INSTALL=1`  |
| Show compiler output                           | `-ShowBuildOutput`       | `QUIET=OFF`       |
| Limit parallel build jobs                      | `-Jobs 4`                | `JOBS=4`          |
| Select an XMRig tag or branch                  | `-XmrigRef <ref>`        | `XMRIG_REF=<ref>` |
| Target ABI (`arm64-v8a` or `armeabi-v7a`)      | `-Abi` (no v7a defaults) | `ABI=<abi>`       |
| Strip and drop debug info/build ids            | Bash builder only        | `RELEASE_BUILD=1` |

The Bash builder pins XMRig to `v6.26.0` (so does the PowerShell builder);
libuv defaults to `v1.48.0`, and OpenSSL to
`openssl-4.0.0`. TLS builds link OpenSSL statically. A no-TLS binary cannot connect
to encrypted pools.

CI uses Ubuntu 24.04, NDK `27.2.12479018`, `arm64-v8a`, and API 29 for both miners.
Native build directories and dependency installation prefixes are rebuilt rather
than cached. Only the release job's Gradle dependencies are cached.

## Output

By default, the builder copies the executable to:

```text
android/app/src/main/jniLibs/arm64-v8a/libxmrig.so
```

For `ABI=armeabi-v7a` the target is `jniLibs/armeabi-v7a/libxmrig.so`. A bundled APK
contains whichever ABI directories exist; Android installs the one matching the device.

AndroMiner runs this file as a separate process. The `.so` name lets Android
package it as a native library. TLS and no-TLS builds write to the same destination,
so the last installed build determines which variant the APK contains.

With `-SkipInstall` or `SKIP_INSTALL=1`, the executable stays under
`miner-builder/work/build/xmrig-arm64-v8a/`; the script prints its exact path.
Treat `work/` as generated: rebuilds reset its source checkouts.

## Bundle in an APK

From the repository root:

```powershell
npm run android:sync
.\android\gradlew.bat -p android assembleDebug -PbundleMiner=true
```

Direct Gradle builds require `-PbundleMiner=true` to include the miner. The
PowerShell release helper, `.\scripts\build-release-apk.ps1`, bundles it by
default and requires release signing credentials; see the [project README](../README.md).

## Build failures

The Bash builder saves logs in `miner-builder/work/logs/<ABI>-<ON|OFF>/`;
the PowerShell builder uses `miner-builder/work/logs/`. Quiet builds print the last
120 lines when a build step fails. Use `-ShowBuildOutput` or `QUIET=OFF` to stream output.

The Bash builder restricts pkg-config to the Android dependency prefixes. CMake's
`FindOpenSSL` otherwise reads host `openssl.pc` metadata even when Android archives
are supplied explicitly. This can add Ubuntu-only static dependencies such as
`libjitterentropy.a` and `libzstd` to the Android link command.

OpenSSL is configured with `no-jitter no-zstd` and `--with-rand-seed=os`.
Android's OS entropy seeds the random generator; TLS, certificate verification,
and the default cryptographic algorithms remain available. The builder records
OpenSSL configuration, static dependency flags, and Ninja commands, then uses the
NDK's LLVM tools to check the executable's architecture, Android loader, runtime
dependencies, and TLS symbols before copying it into the app. Both CI workflows
upload these diagnostics on failure.

If Windows blocks the final copy, rerun with `-SkipInstall` to keep the build
separate from the Android project. Check the antivirus detection and confirm
`android/app/src/main/jniLibs/arm64-v8a/libxmrig.so` exists before bundling an APK.

XMRig is distributed under GPLv3.
