// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
// What the Open source licenses screen lists. Keep in step with THIRD_PARTY_NOTICES.md.
// `url` is the upstream license file (pinned to the tag we ship where the project has one).
// The complete texts are bundled in the APK under assets/public/licenses (see `licenseTexts`), so
// every obligation is met offline; tests/licenses.test.mjs checks identifiers, URLs and files.
export type LicenseNote = 'engine' | 'tlsOnly' | 'xlarigOnly';

export interface LicenseComponent {
  name: string;
  version?: string;
  /** SPDX license expression. */
  license: string;
  url: string;
  note?: LicenseNote;
}

export interface LicenseGroup {
  id: 'app' | 'engines' | 'linked' | 'bundled' | 'android' | 'ui';
  components: LicenseComponent[];
}

export type LicenseTextId =
  | 'GPL-3.0-or-later'
  | 'Apache-2.0'
  | 'AndroMiner-MIT'
  | 'Manrope-OFL-1.1'
  | 'engine-components'
  | 'android-components'
  | 'web-components';

/** Complete texts shipped in the APK; the first one is always reachable offline. */
export const licenseTexts: { id: LicenseTextId; file: string; title: string }[] = [
  { id: 'GPL-3.0-or-later', file: 'GPL-3.0-or-later.txt', title: 'GNU GPL v3 (mining engines)' },
  { id: 'Apache-2.0', file: 'Apache-2.0.txt', title: 'Apache License 2.0' },
  { id: 'AndroMiner-MIT', file: 'AndroMiner-MIT.txt', title: 'AndroMiner (MIT)' },
  { id: 'Manrope-OFL-1.1', file: 'Manrope-OFL-1.1.txt', title: 'Manrope (OFL 1.1)' },
  { id: 'engine-components', file: 'engine-components.txt', title: 'Engine components' },
  { id: 'android-components', file: 'android-components.txt', title: 'Android libraries' },
  { id: 'web-components', file: 'web-components.txt', title: 'Interface packages' }
];

const gh = (path: string): string => `https://github.com/${path}`;
const xmrig = (path: string): string => gh(`xmrig/xmrig/blob/v6.26.0/${path}`);

export const licenseGroups: LicenseGroup[] = [
  {
    id: 'app',
    components: [
      {
        name: 'AndroMiner',
        license: 'MIT',
        url: gh('AnnoyTech/AndroMiner/blob/main/LICENSE')
      }
    ]
  },
  {
    id: 'engines',
    components: [
      {
        name: 'XMRig',
        version: '6.26.0',
        license: 'GPL-3.0-or-later',
        url: xmrig('LICENSE'),
        note: 'engine'
      },
      {
        name: 'XMRigCC',
        version: '3.4.9',
        license: 'GPL-3.0-or-later',
        url: gh('Bendr0id/xmrigCC/blob/3.4.9/LICENSE'),
        note: 'engine'
      },
      {
        name: 'XLArig',
        version: '5.2.4',
        license: 'GPL-3.0-or-later',
        url: gh('scala-network/XLArig/blob/v5.2.4/LICENSE'),
        note: 'engine'
      }
    ]
  },
  {
    id: 'linked',
    components: [
      {
        name: 'libuv',
        version: '1.48.0',
        license: 'MIT',
        url: gh('libuv/libuv/blob/v1.48.0/LICENSE')
      },
      {
        name: 'OpenSSL',
        version: '4.0.0',
        license: 'Apache-2.0',
        url: gh('openssl/openssl/blob/openssl-4.0.0/LICENSE.txt'),
        note: 'tlsOnly'
      },
      {
        name: 'libc++',
        license: 'Apache-2.0 WITH LLVM-exception',
        url: gh(
          'llvm/llvm-project/blob/d8003a456d14a3deb8054cdaa529ffbf02d9b262/libcxx/LICENSE.TXT'
        )
      }
    ]
  },
  {
    id: 'bundled',
    components: [
      {
        name: 'RandomX',
        license: 'BSD-3-Clause',
        url: xmrig('src/crypto/randomx/randomx.h')
      },
      {
        name: 'RandomX BLAKE2 AVX2',
        license: 'CC0-1.0',
        url: xmrig('src/crypto/randomx/blake2/avx2/LICENSE')
      },
      { name: 'argon2', license: 'MIT', url: xmrig('src/3rdparty/argon2/LICENSE') },
      { name: 'fmt', license: 'MIT', url: xmrig('src/3rdparty/fmt/LICENSE.rst') },
      { name: 'llhttp', license: 'MIT', url: xmrig('src/3rdparty/llhttp/LICENSE-MIT') },
      { name: 'RapidJSON', license: 'MIT', url: xmrig('src/3rdparty/rapidjson/license.txt') },
      { name: 'epee', license: 'BSD-3-Clause', url: xmrig('src/3rdparty/epee/LICENSE.txt') },
      { name: 'sphlib', license: 'MIT', url: xmrig('src/crypto/ghostrider/sph_blake.h') },
      {
        name: 'libethash',
        license: 'GPL-3.0-or-later',
        url: xmrig('src/3rdparty/libethash/data_sizes.h')
      },
      {
        name: 'http-parser',
        license: 'MIT',
        url: gh('scala-network/XLArig/blob/v5.2.4/src/3rdparty/http-parser/LICENSE-MIT'),
        note: 'xlarigOnly'
      }
    ]
  },
  {
    id: 'android',
    components: [
      {
        name: 'AndroidX',
        license: 'Apache-2.0',
        url: 'https://www.apache.org/licenses/LICENSE-2.0.txt'
      },
      {
        name: 'Apache Cordova',
        version: '10.1.1',
        license: 'Apache-2.0',
        url: gh('apache/cordova-android/blob/10.1.1/LICENSE')
      },
      {
        name: 'Kotlin standard library',
        version: '2.2.10',
        license: 'Apache-2.0',
        url: gh('JetBrains/kotlin/blob/v2.2.10/license/LICENSE.txt')
      },
      {
        name: 'kotlinx.coroutines',
        version: '1.10.2',
        license: 'Apache-2.0',
        url: gh('Kotlin/kotlinx.coroutines/blob/1.10.2/LICENSE.txt')
      },
      {
        name: 'JetBrains annotations',
        version: '23.0.0',
        license: 'Apache-2.0',
        url: gh('JetBrains/java-annotations/blob/23.0.0/LICENSE.txt')
      },
      {
        name: 'JSpecify',
        version: '1.0.0',
        license: 'Apache-2.0',
        url: gh('jspecify/jspecify/blob/v1.0.0/LICENSE')
      },
      {
        name: 'Guava ListenableFuture',
        version: '1.0',
        license: 'Apache-2.0',
        url: gh('google/guava/blob/v26.0/COPYING')
      },
      {
        name: 'Capacitor Android',
        version: '8.6.0',
        license: 'MIT',
        url: gh('ionic-team/capacitor/blob/8.6.0/LICENSE')
      },
      {
        name: 'ion-android-filesystem',
        version: '1.1.1',
        license: 'MIT',
        url: gh('ionic-team/ion-android-filesystem/blob/1.1.1/LICENSE')
      }
    ]
  },
  {
    id: 'ui',
    components: [
      {
        name: 'Vue',
        version: '3.5.44',
        license: 'MIT',
        url: gh('vuejs/core/blob/v3.5.44/LICENSE')
      },
      {
        name: 'Pinia',
        version: '4.1.0',
        license: 'MIT',
        url: gh('vuejs/pinia/blob/v4.1.0/LICENSE')
      },
      {
        name: 'vue-i18n',
        version: '11.4.16',
        license: 'MIT',
        url: gh('intlify/vue-i18n/blob/v11.4.16/LICENSE')
      },
      {
        name: 'Chart.js',
        version: '4.6.1',
        license: 'MIT',
        url: gh('chartjs/Chart.js/blob/v4.6.1/LICENSE.md')
      },
      {
        name: 'vue-chartjs',
        version: '5.3.4',
        license: 'MIT',
        url: gh('apertureless/vue-chartjs/blob/v5.3.4/LICENSE')
      },
      {
        name: 'Capacitor',
        version: '8.6.0',
        license: 'MIT',
        url: gh('ionic-team/capacitor/blob/8.6.0/LICENSE')
      },
      {
        name: 'tslib',
        version: '2.8.1',
        license: '0BSD',
        url: gh('microsoft/tslib/blob/v2.8.1/LICENSE.txt')
      },
      {
        name: 'Material Symbols',
        version: '0.45.10',
        license: 'Apache-2.0',
        url: gh('marella/material-symbols/blob/v0.45.10/LICENSE')
      },
      {
        name: 'Manrope',
        license: 'OFL-1.1',
        url: gh('googlefonts/manrope/blob/504964cf067d96aa8c29bd92f08c6a7806e0f755/OFL.txt')
      }
    ]
  }
];
