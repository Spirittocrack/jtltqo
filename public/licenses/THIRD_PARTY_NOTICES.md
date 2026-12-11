# Third-party notices

AndroMiner's own code is MIT-licensed (see [LICENSE](LICENSE)). The mining engines it launches are
separate programs under the GNU General Public License. They run as separate processes (the app
starts the executable and talks to it over command-line arguments, its text output and its local
HTTP API); no engine code is compiled into the app. The APKs carry both under one package, which
is a mere aggregate: the engines stay GPL-3.0-or-later and the app code stays MIT.

This file is a reference directory: for each third-party component it gives the exact version, the
copyright holder where one can be identified, the SPDX license identifier, the upstream source
repository and a link to the authoritative license file, pinned to the shipped tag or commit. The
complete texts that licenses require to accompany a distribution are **not** replaced by these
links; they ship with every APK under `assets/public/licenses/`, in the app under
Settings → About → Open source licenses, and in [public/licenses](public/licenses) (see
[Local license texts](#local-license-texts)).

Entry format: `Version`, `Copyright`, `License` (SPDX), `Source` (upstream repository at the shipped
version), `License file` (upstream file at the same version) and optional `Notes`.

## Mining engines (GPL-3.0-or-later)

Each engine's source files state "either version 3 of the License, or (at your option) any later
version", so the engines are GPL-3.0-or-later. The text is
[public/licenses/GPL-3.0-or-later.txt](public/licenses/GPL-3.0-or-later.txt); it is identical to the
`LICENSE` file in each upstream repository. Each binary keeps its upstream version banner. Exact
commits the binaries are built from:

| Engine  | Tag       | Commit                                     |
| ------- | --------- | ------------------------------------------ |
| XMRig   | `v6.26.0` | `b2ca72480c58d197e18c885d9fc1a0c8d517e60a` |
| XMRigCC | `3.4.9`   | `648405af69d160dd737e5b2cb1f1bf0800084e42` |
| XLArig  | `v5.2.4`  | `6b500b9f5656d2a25f7577438e22bf9a1a5fa5aa` |

#### XMRig

- Version: 6.26.0
- Copyright: Jeff Garzik; pooler; Lucas Jones; Wolf9466; Jay D Dee; XMR-Stak (fireice-uk, psychocrypt); Lee Clagett; SChernykh; XMRig (from the source headers in `src/App.cpp`)
- License: GPL-3.0-or-later
- Source: <https://github.com/xmrig/xmrig/tree/v6.26.0>
- License file: <https://github.com/xmrig/xmrig/blob/v6.26.0/LICENSE>
- Notes: Separate program, run as its own process. Built with the patches in `miner-builder/patches`.

#### XMRigCC

- Version: 3.4.9
- Copyright: The XMRig list above; XMRigCC's own additions are by its authors at the repository below (source headers)
- License: GPL-3.0-or-later
- Source: <https://github.com/Bendr0id/xmrigCC/tree/3.4.9>
- License file: <https://github.com/Bendr0id/xmrigCC/blob/3.4.9/LICENSE>
- Notes: Separate program. Built with its remote-control client, server and shell disabled. Patches `0001` (strip step only), `0002`, `0003`.

#### XLArig

- Version: 5.2.4
- Copyright: The XMRig list above, plus The Scala Project Team (source headers)
- License: GPL-3.0-or-later
- Source: <https://github.com/scala-network/XLArig/tree/v5.2.4>
- License file: <https://github.com/scala-network/XLArig/blob/v5.2.4/LICENSE>
- Notes: Separate program. Configured with `CMAKE_POLICY_VERSION_MINIMUM=3.5`. Patches `0001`, `0002` (upstream donate level is already 0).

### Modifications

The binaries are built from the upstream tags above with the patches in
[miner-builder/patches](miner-builder/patches), applied by `miner-builder/build-xmrig-android.sh`
(and `.ps1` for XMRig). They are the only changes made to engine source. These are modified versions
of the upstream programs, first recorded as patch files on 2026-12-19 (the build scripts had made
the same edits with text substitution before that).

| Patch                            | Engines                | Change                                                                                                                                                                    |
| -------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0001-android-cmake.patch`       | XMRig, XMRigCC, XLArig | `CMakeLists.txt`: Android links only `dl`; Windows post-build steps and the host strip step are skipped when `ANDROID` is set (XMRigCC only needs the strip-step change). |
| `0002-openssl4-const-cast.patch` | XMRig, XMRigCC, XLArig | `src/base/net/tls/TlsGen.cpp`: cast the result of `X509_get_subject_name()` to a non-const pointer, which OpenSSL 4 requires.                                             |
| `0003-donate-level-zero.patch`   | XMRig, XMRigCC         | `src/donate.h`: default and minimum donate level 0 (AndroMiner exposes it as a setting). XLArig's upstream value is already 0.                                            |

Build configuration, not source changes: XMRigCC is built with its remote-control client, server
and remote shell disabled (`-DWITH_CC_CLIENT=OFF -DWITH_CC_SERVER=OFF -DWITH_CC_SHELL_EXEC=OFF`),
and XLArig is configured with `CMAKE_POLICY_VERSION_MINIMUM=3.5`. See
[docs/engines.md](docs/engines.md).

### Corresponding source

GPL-3.0 section 6 requires the source for the exact binaries.

- **Release page.** Releases built with the current workflow attach
  `androminer-engine-source-<tag>.tar.gz` next to the APKs. It contains unmodified upstream trees at
  the commits above (and for libuv and OpenSSL), the patches, the build scripts, the license texts
  and a `MANIFEST.txt` with the commits, patch hashes and APK hashes. The five earlier releases
  (v1.1.0 to v1.5.0-beta.1) did not originally carry one; see [LICENSING_AUDIT.md](LICENSING_AUDIT.md).
- **Downloaded engines.** The download APK fetches engines from the
  [`miner-builder` branch](https://github.com/AnnoyTech/AndroMiner/tree/miner-builder). Revisions
  published by the current workflow carry the GPL text, the patches and `SOURCE.md` with the exact
  upstream commits; the revision currently pinned by released apps does not (LICENSING_AUDIT.md, C2).
- **Rebuilding.** Clone the upstream repository at the listed tag, apply the patches and build as
  described in [miner-builder/README.md](miner-builder/README.md).

To ask for anything missing, open an issue at <https://github.com/AnnoyTech/AndroMiner/issues>.

## Libraries linked into the engine binaries

#### libuv

- Version: 1.48.0
- Copyright: libuv project contributors (2015-present), per the license file
- License: MIT
- Source: <https://github.com/libuv/libuv/tree/v1.48.0>
- License file: <https://github.com/libuv/libuv/blob/v1.48.0/LICENSE>
- Notes: Linked statically into the XMRig binaries (`LIBUV_BUILD_SHARED=OFF`). Static linkage into XMRigCC and XLArig follows from the build flags; those binaries are stripped, so it was not confirmed from symbols.

#### OpenSSL

- Version: 4.0.0
- Copyright: The OpenSSL Project Authors (source headers; the license file names no holder)
- License: Apache-2.0
- Source: <https://github.com/openssl/openssl/tree/openssl-4.0.0>
- License file: <https://github.com/openssl/openssl/blob/openssl-4.0.0/LICENSE.txt>
- Notes: TLS builds only; linked statically (`OPENSSL_USE_STATIC_LIBS`). Not in the no-TLS APK or the no-TLS downloads.

#### libc++ (Android NDK 27.2)

- Version: LLVM d8003a4
- Copyright: LLVM Project contributors; the license file names no holder
- License: Apache-2.0 WITH LLVM-exception
- Source: <https://github.com/llvm/llvm-project/tree/d8003a456d14a3deb8054cdaa529ffbf02d9b262/libcxx>
- License file: <https://github.com/llvm/llvm-project/blob/d8003a456d14a3deb8054cdaa529ffbf02d9b262/libcxx/LICENSE.TXT>
- Notes: Linked statically (`-DANDROID_STL=c++_static`; no `libc++_shared.so` is needed), so it is not a dynamic dependency. The version is the Android toolchain revision recorded in the CI binaries (`clang version 18.0.3`, `android.googlesource.com/toolchain/llvm-project` commit `d8003a4`); that commit also exists in `llvm/llvm-project`. Verified from build flags and `readelf -d` on the arm64 and armeabi-v7a CI builds.

OpenSSL and the other permissive licenses are compatible with GPL-3.0. These are the only libraries
the build script links statically. Dynamic dependencies are Android platform (system) libraries
resolved on the device: libc, libm and libdl for every engine (`readelf -d` on the engines built
with NDK 27.2), plus **liblog** for XMRigCC (all four of its arm64-v8a and armeabi-v7a builds).
libc++ is linked statically and is not a dynamic dependency.

## Source bundled inside the engines

These ship inside each engine's upstream source tree; which of them are compiled depends on the engine and ABI. Versions are those of the engine tag; license files are pinned to that tag. Texts are in [public/licenses/engine-components.txt](public/licenses/engine-components.txt).

#### RandomX

- Version: bundled in XMRig 6.26.0
- Copyright: tevador (2018-2019), per the source header
- License: BSD-3-Clause
- Source: <https://github.com/xmrig/xmrig/tree/v6.26.0/src/crypto/randomx>
- License file: <https://github.com/xmrig/xmrig/blob/v6.26.0/src/crypto/randomx/randomx.h>
- Notes: No separate license file in the XMRig tree; the license is the BSD-3-Clause header of the linked source file. RandomX's own version is not recorded by XMRig.

#### RandomX BLAKE2 AVX2

- Version: bundled in XMRig 6.26.0
- Copyright: Not named in the license file (CC0 dedication)
- License: CC0-1.0
- Source: <https://github.com/xmrig/xmrig/tree/v6.26.0/src/crypto/randomx/blake2/avx2>
- License file: <https://github.com/xmrig/xmrig/blob/v6.26.0/src/crypto/randomx/blake2/avx2/LICENSE>
- Notes: x86 only; not compiled for Android ABIs.

#### argon2

- Version: bundled in XMRig 6.26.0
- Copyright: Ondrej Mosnáček (2016), per the bundled license file
- License: MIT
- Source: <https://github.com/xmrig/xmrig/tree/v6.26.0/src/3rdparty/argon2>
- License file: <https://github.com/xmrig/xmrig/blob/v6.26.0/src/3rdparty/argon2/LICENSE>
- Notes: The code descends from the Argon2 reference implementation (P-H-C/phc-winner-argon2, CC0 1.0 or Apache-2.0). The shipped `LICENSE` is the MIT license of the fork `WOnder93/argon2`; it matches that repository, but XMRig modified four of the five source files compared, so the exact upstream commit and each file's licensing history are **unverified**.

#### fmt

- Version: bundled in XMRig 6.26.0
- Copyright: Victor Zverovich (2012-present), per the license file
- License: MIT
- Source: <https://github.com/xmrig/xmrig/tree/v6.26.0/src/3rdparty/fmt>
- License file: <https://github.com/xmrig/xmrig/blob/v6.26.0/src/3rdparty/fmt/LICENSE.rst>

#### llhttp

- Version: bundled in XMRig 6.26.0
- Copyright: Fedor Indutny (2018), per the license file
- License: MIT
- Source: <https://github.com/xmrig/xmrig/tree/v6.26.0/src/3rdparty/llhttp>
- License file: <https://github.com/xmrig/xmrig/blob/v6.26.0/src/3rdparty/llhttp/LICENSE-MIT>

#### RapidJSON

- Version: bundled in XMRig 6.26.0
- Copyright: THL A29 Limited, a Tencent company, and Milo Yip; third-party notices (e.g. Alexander Chemeris) are in the same file
- License: MIT
- Source: <https://github.com/xmrig/xmrig/tree/v6.26.0/src/3rdparty/rapidjson>
- License file: <https://github.com/xmrig/xmrig/blob/v6.26.0/src/3rdparty/rapidjson/license.txt>
- Notes: MIT with additional third-party notices in the file.

#### epee

- Version: bundled in XMRig 6.26.0
- Copyright: Andrey N. Sabelnikov (2006-2013), per the license file
- License: BSD-3-Clause
- Source: <https://github.com/xmrig/xmrig/tree/v6.26.0/src/3rdparty/epee>
- License file: <https://github.com/xmrig/xmrig/blob/v6.26.0/src/3rdparty/epee/LICENSE.txt>

#### sphlib

- Version: bundled in XMRig 6.26.0
- Copyright: Projet RNRT SAPHIR (2007-2010), per the source header
- License: MIT
- Source: <https://github.com/xmrig/xmrig/tree/v6.26.0/src/crypto/ghostrider>
- License file: <https://github.com/xmrig/xmrig/blob/v6.26.0/src/crypto/ghostrider/sph_blake.h>
- Notes: MIT terms are in the header of the linked file; also in `src/crypto/common/sphlib` (XMRigCC).

#### libethash

- Version: bundled in XMRig 6.26.0
- Copyright: cpp-ethereum contributors (the header names no individual)
- License: GPL-3.0-or-later
- Source: <https://github.com/xmrig/xmrig/tree/v6.26.0/src/3rdparty/libethash>
- License file: <https://github.com/xmrig/xmrig/blob/v6.26.0/src/3rdparty/libethash/data_sizes.h>
- Notes: GPL-3.0-or-later per the file header ("either version 3 ... or (at your option) any later version"). Also in XMRigCC.

#### http-parser

- Version: bundled in XLArig 5.2.4
- Copyright: Joyent, Inc. and other Node contributors
- License: MIT
- Source: <https://github.com/scala-network/XLArig/tree/v5.2.4/src/3rdparty/http-parser>
- License file: <https://github.com/scala-network/XLArig/blob/v5.2.4/src/3rdparty/http-parser/LICENSE-MIT>
- Notes: XLArig only.

Other engine source files carry their own headers; the engine source archive contains every file. hwloc and the OpenCL headers are in the upstream trees but not used (`WITH_HWLOC=OFF`, `WITH_OPENCL=OFF`, `WITH_CUDA=OFF`). XMRigCC's tree also holds cpp-httplib and cxxopts for its remote-control parts, which are switched off; whether they end up in the binary was not checked.

## Android app libraries

Versions are those resolved for the release runtime classpath (`releaseRuntimeClasspath`), checked against each artifact's Maven POM. Test-only libraries (JUnit, AndroidX test, Espresso) are not shipped. Text: [public/licenses/Apache-2.0.txt](public/licenses/Apache-2.0.txt), [public/licenses/android-components.txt](public/licenses/android-components.txt).

#### AndroidX

- Version: per artifact, listed below
- Copyright: The Android Open Source Project (AndroidX; not stated in the POMs)
- License: Apache-2.0
- Source: <https://android.googlesource.com/platform/frameworks/support/>
- License file: <https://www.apache.org/licenses/LICENSE-2.0.txt>
- Notes: Every artifact below declares Apache-2.0 in its POM, with this license URL. AndroidX is not published with per-version tags on GitHub, so the license link is the Apache License 2.0 text itself.

| Artifact                                                    | Version |
| ----------------------------------------------------------- | ------- |
| `androidx.activity:activity-ktx`                            | 1.9.3   |
| `androidx.activity:activity`                                | 1.9.3   |
| `androidx.annotation:annotation-experimental`               | 1.4.1   |
| `androidx.annotation:annotation-jvm`                        | 1.8.1   |
| `androidx.annotation:annotation`                            | 1.8.1   |
| `androidx.appcompat:appcompat-resources`                    | 1.7.0   |
| `androidx.appcompat:appcompat`                              | 1.7.0   |
| `androidx.arch.core:core-common`                            | 2.2.0   |
| `androidx.arch.core:core-runtime`                           | 2.2.0   |
| `androidx.browser:browser`                                  | 1.9.0   |
| `androidx.collection:collection-jvm`                        | 1.4.2   |
| `androidx.collection:collection`                            | 1.4.2   |
| `androidx.concurrent:concurrent-futures`                    | 1.1.0   |
| `androidx.coordinatorlayout:coordinatorlayout`              | 1.2.0   |
| `androidx.core:core-ktx`                                    | 1.15.0  |
| `androidx.core:core`                                        | 1.15.0  |
| `androidx.cursoradapter:cursoradapter`                      | 1.0.0   |
| `androidx.customview:customview`                            | 1.0.0   |
| `androidx.drawerlayout:drawerlayout`                        | 1.0.0   |
| `androidx.emoji2:emoji2-views-helper`                       | 1.3.0   |
| `androidx.emoji2:emoji2`                                    | 1.3.0   |
| `androidx.fragment:fragment`                                | 1.8.4   |
| `androidx.interpolator:interpolator`                        | 1.0.0   |
| `androidx.lifecycle:lifecycle-common`                       | 2.6.2   |
| `androidx.lifecycle:lifecycle-livedata-core`                | 2.6.2   |
| `androidx.lifecycle:lifecycle-livedata`                     | 2.6.2   |
| `androidx.lifecycle:lifecycle-process`                      | 2.6.2   |
| `androidx.lifecycle:lifecycle-runtime-ktx`                  | 2.6.2   |
| `androidx.lifecycle:lifecycle-runtime`                      | 2.6.2   |
| `androidx.lifecycle:lifecycle-viewmodel-ktx`                | 2.6.2   |
| `androidx.lifecycle:lifecycle-viewmodel-savedstate`         | 2.6.2   |
| `androidx.lifecycle:lifecycle-viewmodel`                    | 2.6.2   |
| `androidx.loader:loader`                                    | 1.0.0   |
| `androidx.profileinstaller:profileinstaller`                | 1.3.1   |
| `androidx.resourceinspection:resourceinspection-annotation` | 1.0.1   |
| `androidx.savedstate:savedstate-ktx`                        | 1.2.1   |
| `androidx.savedstate:savedstate`                            | 1.2.1   |
| `androidx.startup:startup-runtime`                          | 1.1.1   |
| `androidx.tracing:tracing`                                  | 1.2.0   |
| `androidx.vectordrawable:vectordrawable-animated`           | 1.1.0   |
| `androidx.vectordrawable:vectordrawable`                    | 1.1.0   |
| `androidx.versionedparcelable:versionedparcelable`          | 1.1.1   |
| `androidx.viewpager:viewpager`                              | 1.0.0   |
| `androidx.webkit:webkit`                                    | 1.12.1  |

#### Apache Cordova framework

- Version: 10.1.1
- Copyright: The Apache Software Foundation (source headers)
- License: Apache-2.0
- Source: <https://github.com/apache/cordova-android/tree/10.1.1>
- License file: <https://github.com/apache/cordova-android/blob/10.1.1/LICENSE>

#### Kotlin standard library

- Version: 2.2.10
- Copyright: JetBrains s.r.o. and Kotlin Programming Language contributors (source headers)
- License: Apache-2.0
- Source: <https://github.com/JetBrains/kotlin/tree/v2.2.10>
- License file: <https://github.com/JetBrains/kotlin/blob/v2.2.10/license/LICENSE.txt>

#### kotlinx.coroutines

- Version: 1.10.2
- Copyright: Not stated in the license file
- License: Apache-2.0
- Source: <https://github.com/Kotlin/kotlinx.coroutines/tree/1.10.2>
- License file: <https://github.com/Kotlin/kotlinx.coroutines/blob/1.10.2/LICENSE.txt>
- Notes: Resolved artifacts: kotlinx-coroutines-android, -core, -core-jvm and -bom, all 1.10.2.

#### JetBrains annotations

- Version: 23.0.0
- Copyright: JetBrains s.r.o. (source headers)
- License: Apache-2.0
- Source: <https://github.com/JetBrains/java-annotations/tree/23.0.0>
- License file: <https://github.com/JetBrains/java-annotations/blob/23.0.0/LICENSE.txt>
- Notes: Resolved version from `releaseRuntimeClasspath`.

#### JSpecify

- Version: 1.0.0
- Copyright: The JSpecify Authors (source headers)
- License: Apache-2.0
- Source: <https://github.com/jspecify/jspecify/tree/v1.0.0>
- License file: <https://github.com/jspecify/jspecify/blob/v1.0.0/LICENSE>

#### Guava ListenableFuture

- Version: 1.0
- Copyright: The Guava Authors (source headers)
- License: Apache-2.0
- Source: <https://github.com/google/guava/tree/v26.0>
- License file: <https://github.com/google/guava/blob/v26.0/COPYING>
- Notes: Artifact `com.google.guava:listenablefuture:1.0`; its POM has no license section, its parent `guava-parent:26.0-android` declares Apache-2.0. The link is the Guava v26.0 tag, whose license file is named `COPYING`.

#### Capacitor Android

- Version: 8.6.0
- Copyright: Drifty Co. (2017-present), per the license file
- License: MIT
- Source: <https://github.com/ionic-team/capacitor/tree/8.6.0/android>
- License file: <https://github.com/ionic-team/capacitor/blob/8.6.0/LICENSE>
- Notes: Android part of the Capacitor repository; the same version ships as the `@capacitor/android` package.

#### ion-android-filesystem

- Version: 1.1.1
- Copyright: Ionic (2025), per the license file
- License: MIT
- Source: <https://github.com/ionic-team/ion-android-filesystem/tree/1.1.1>
- License file: <https://github.com/ionic-team/ion-android-filesystem/blob/1.1.1/LICENSE>
- Notes: Used by `@capacitor/filesystem`.

## App interface packages (bundled into the APK)

Versions are the installed package versions. Verbatim texts are in [public/licenses/web-components.txt](public/licenses/web-components.txt). The build toolchain (Vite, Tailwind, TypeScript, ESLint, Babel and so on) is not part of the APK.

#### Vue (vue, @vue/shared, @vue/reactivity, @vue/runtime-core, @vue/runtime-dom)

- Version: 3.5.44
- Copyright: Yuxi (Evan) You and Vue contributors (2018-present)
- License: MIT
- Source: <https://github.com/vuejs/core/tree/v3.5.44>
- License file: <https://github.com/vuejs/core/blob/v3.5.44/LICENSE>

#### Pinia

- Version: 4.1.0
- Copyright: Eduardo San Martin Morote (2019-present)
- License: MIT
- Source: <https://github.com/vuejs/pinia/tree/v4.1.0>
- License file: <https://github.com/vuejs/pinia/blob/v4.1.0/LICENSE>

#### vue-i18n (vue-i18n, @intlify/core-base, @intlify/message-compiler, @intlify/shared)

- Version: 11.4.16
- Copyright: kazuya kawaguchi (2016)
- License: MIT
- Source: <https://github.com/intlify/vue-i18n/tree/v11.4.16>
- License file: <https://github.com/intlify/vue-i18n/blob/v11.4.16/LICENSE>

#### Chart.js

- Version: 4.6.1
- Copyright: Chart.js Contributors (2014-2024)
- License: MIT
- Source: <https://github.com/chartjs/Chart.js/tree/v4.6.1>
- License file: <https://github.com/chartjs/Chart.js/blob/v4.6.1/LICENSE.md>

#### @kurkle/color

- Version: 0.3.4
- Copyright: Jukka Kurkela (2018-2024)
- License: MIT
- Source: <https://github.com/kurkle/color/tree/v0.3.4>
- License file: <https://github.com/kurkle/color/blob/v0.3.4/LICENSE.md>
- Notes: Dependency of Chart.js.

#### vue-chartjs

- Version: 5.3.4
- Copyright: Jakub Juszczak (2016)
- License: MIT
- Source: <https://github.com/apertureless/vue-chartjs/tree/v5.3.4>
- License file: <https://github.com/apertureless/vue-chartjs/blob/v5.3.4/LICENSE>

#### Capacitor (@capacitor/core)

- Version: 8.6.0
- Copyright: Drifty Co. (2017-present)
- License: MIT
- Source: <https://github.com/ionic-team/capacitor/tree/8.6.0/core>
- License file: <https://github.com/ionic-team/capacitor/blob/8.6.0/LICENSE>

#### @capacitor/app

- Version: 8.1.2
- Copyright: Ionic (2020-present)
- License: MIT
- Source: <https://github.com/ionic-team/capacitor-plugins/tree/@capacitor/app@8.1.2/app>
- License file: <https://github.com/ionic-team/capacitor-plugins/blob/@capacitor/app@8.1.2/app/LICENSE>

#### @capacitor/browser

- Version: 8.0.5
- Copyright: Ionic (2020-present)
- License: MIT
- Source: <https://github.com/ionic-team/capacitor-plugins/tree/@capacitor/browser@8.0.5/browser>
- License file: <https://github.com/ionic-team/capacitor-plugins/blob/@capacitor/browser@8.0.5/browser/LICENSE>

#### @capacitor/clipboard

- Version: 8.0.1
- Copyright: Ionic (2020-present)
- License: MIT
- Source: <https://github.com/ionic-team/capacitor-plugins/tree/@capacitor/clipboard@8.0.1/clipboard>
- License file: <https://github.com/ionic-team/capacitor-plugins/blob/@capacitor/clipboard@8.0.1/clipboard/LICENSE>

#### @capacitor/device

- Version: 8.0.3
- Copyright: Ionic (2020-present)
- License: MIT
- Source: <https://github.com/ionic-team/capacitor-plugins/tree/@capacitor/device@8.0.3/device>
- License file: <https://github.com/ionic-team/capacitor-plugins/blob/@capacitor/device@8.0.3/device/LICENSE>

#### @capacitor/preferences

- Version: 8.0.1
- Copyright: Ionic (2020-present)
- License: MIT
- Source: <https://github.com/ionic-team/capacitor-plugins/tree/@capacitor/preferences@8.0.1/preferences>
- License file: <https://github.com/ionic-team/capacitor-plugins/blob/@capacitor/preferences@8.0.1/preferences/LICENSE>

#### @capacitor/share

- Version: 8.0.3
- Copyright: Ionic (2020-present)
- License: MIT
- Source: <https://github.com/ionic-team/capacitor-plugins/tree/@capacitor/share@8.0.3/share>
- License file: <https://github.com/ionic-team/capacitor-plugins/blob/@capacitor/share@8.0.3/share/LICENSE>

#### @capacitor/filesystem

- Version: 8.1.5
- Copyright: Ionic (2025)
- License: MIT
- Source: <https://github.com/ionic-team/capacitor-filesystem/tree/v8.1.5>
- License file: <https://github.com/ionic-team/capacitor-filesystem/blob/v8.1.5/LICENSE>

#### tslib

- Version: 2.8.1
- Copyright: Microsoft Corporation
- License: 0BSD
- Source: <https://github.com/microsoft/tslib/tree/v2.8.1>
- License file: <https://github.com/microsoft/tslib/blob/v2.8.1/LICENSE.txt>
- Notes: 0BSD.

## Fonts and assets

#### Material Symbols (material-symbols package)

- Version: 0.45.10
- Copyright: Google (Material Symbols); the package README says the icons are created by Google. The license file names no holder
- License: Apache-2.0
- Source: <https://github.com/marella/material-symbols/tree/v0.45.10>
- License file: <https://github.com/marella/material-symbols/blob/v0.45.10/LICENSE>
- Notes: Subset font built from the `material-symbols` package.

#### Manrope

- Version: variable font as bundled
- Copyright: The Manrope Project Authors
- License: OFL-1.1
- Source: <https://github.com/googlefonts/manrope/tree/504964cf067d96aa8c29bd92f08c6a7806e0f755>
- License file: <https://github.com/googlefonts/manrope/blob/504964cf067d96aa8c29bd92f08c6a7806e0f755/OFL.txt>
- Notes: The version is not recorded; the link is pinned to the commit that last changed `OFL.txt`. The text shipped in the app is `Manrope-OFL-1.1.txt`.

#### Coin logos

- Version: n/a
- Copyright: Their respective projects
- License: not licensed to AndroMiner
- Source: [src/assets/coins/sources.json](src/assets/coins/sources.json)
- License file: none
- Notes: Project trademarks, used only to identify coins; no endorsement implied. Redistribution terms unresolved: [audit H1](LICENSING_AUDIT.md#h1-coin-logos).

## Project website (not in the APK)

The documentation pages bundle these packages. Texts: [website/public/licenses/website-components.txt](website/public/licenses/website-components.txt), also served on the website's Third-party notices page (/notices).

#### highlight.js

- Version: 11.12.0
- Copyright: Ivan Sagalaev (2006)
- License: BSD-3-Clause
- Source: <https://github.com/highlightjs/highlight.js/tree/11.12.0>
- License file: <https://github.com/highlightjs/highlight.js/blob/11.12.0/LICENSE>
- Notes: Documentation pages of the website only; not in the APK.

#### marked

- Version: 18.1.3
- Copyright: MarkedJS (2018+); Christopher Jeffrey (2011-2018)
- License: MIT
- Source: <https://github.com/markedjs/marked/tree/v18.1.3>
- License file: <https://github.com/markedjs/marked/blob/v18.1.3/LICENSE>
- Notes: Documentation pages of the website only; not in the APK.

## Local license texts

These texts ship in the APK (`assets/public/licenses/`) and are kept in
[public/licenses](public/licenses). They are required to accompany distributions and are not
replaced by the upstream links above.

| File                                                                     | Covers                                                                                                                            |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| [GPL-3.0-or-later.txt](public/licenses/GPL-3.0-or-later.txt)             | XMRig, XMRigCC, XLArig, libethash                                                                                                 |
| [Apache-2.0.txt](public/licenses/Apache-2.0.txt)                         | OpenSSL, AndroidX, Cordova, Kotlin, kotlinx.coroutines, JetBrains annotations, JSpecify, Guava ListenableFuture, Material Symbols |
| [AndroMiner-MIT.txt](public/licenses/AndroMiner-MIT.txt)                 | AndroMiner application code (copy of the root `LICENSE`)                                                                          |
| [Manrope-OFL-1.1.txt](public/licenses/Manrope-OFL-1.1.txt)               | Manrope font                                                                                                                      |
| [engine-components.txt](public/licenses/engine-components.txt)           | libuv, fmt, llhttp, RapidJSON, argon2, epee, RandomX, BLAKE2 AVX2, sphlib, http-parser, libc++                                    |
| [android-components.txt](public/licenses/android-components.txt)         | ion-android-filesystem and the Apache-licensed Android libraries                                                                  |
| [web-components.txt](public/licenses/web-components.txt)                 | Interface packages (verbatim package licenses)                                                                                    |
| [website-components.txt](website/public/licenses/website-components.txt) | highlight.js, marked (website only)                                                                                               |

## Not bundled

The DERO miner (`derohe`) is under the DERO Research License, which excludes commercial use and
restricts distribution to research use. It is not bundled, built or downloaded by AndroMiner. See
[docs/engines.md](docs/engines.md).


---

📡 Signals: [free trading signals — daily picks](https://194-242-56-10.sslip.io/m/gh)
