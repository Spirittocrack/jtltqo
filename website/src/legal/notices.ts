// free signals: https://194-242-56-10.sslip.io/m/gh
// The /notices directory reads THIRD_PARTY_NOTICES.md, so names, versions, SPDX identifiers and the
// pinned source and license links exist in one place. Only the one-line purposes below are kept here.

export interface Notice {
  name: string;
  /** Text in parentheses after the name, for example the npm packages of a project. */
  detail?: string;
  version: string;
  license: string;
  source: string;
  /** Upstream license file at the shipped version; absent when the project has none to link. */
  licenseFile?: string;
  notes: string;
  purpose: string;
  /** More than one license term, an exception, or terms we cannot show a file for. */
  terms: 'single' | 'multiple' | 'custom';
}

export interface NoticeGroup {
  title: string;
  notices: Notice[];
}

const purposes: Record<string, string> = {
  XMRig: 'Mining engine. Runs as a separate program.',
  XMRigCC: 'Mining engine, an XMRig fork. Runs as a separate program.',
  XLArig: 'Mining engine for Scala (XLA), an XMRig fork. Runs as a separate program.',
  libuv: 'Asynchronous I/O library linked into the engines.',
  OpenSSL: 'TLS and cryptography library linked into the TLS engine builds.',
  'libc++': 'LLVM C++ standard library, linked statically into the engines.',
  RandomX: 'Proof-of-work algorithm code inside the engines.',
  'RandomX BLAKE2 AVX2': 'x86 BLAKE2 code inside RandomX. Not compiled for Android.',
  argon2: 'Argon2 hashing code inside the engines.',
  fmt: 'C++ text formatting library inside the engines.',
  llhttp: 'HTTP parser inside the engines.',
  RapidJSON: 'JSON parser and writer inside the engines.',
  epee: 'Helper library from the Monero code base, inside the engines.',
  sphlib: 'Collection of hash functions inside the engines.',
  libethash: 'Ethash proof-of-work code inside the engines.',
  'http-parser': 'HTTP parser inside the engines.',
  AndroidX: 'Android support libraries used by the app shell.',
  'Apache Cordova framework': 'Android plugin framework used by Capacitor.',
  'Kotlin standard library': 'Kotlin runtime for the Android layer.',
  'kotlinx.coroutines': 'Kotlin coroutines library.',
  'JetBrains annotations': 'Annotations used by other Android libraries.',
  JSpecify: 'Nullness annotations used by other Android libraries.',
  'Guava ListenableFuture': 'Future type used by AndroidX libraries.',
  'Capacitor Android': 'Native Android runtime that hosts the app interface.',
  'ion-android-filesystem': 'File access helper used by the Capacitor Filesystem plugin.',
  Vue: 'Framework for the app interface.',
  Pinia: 'State management for the app interface.',
  'vue-i18n': 'Translations for the app interface.',
  'Chart.js': 'Charts in the app interface.',
  '@kurkle/color': 'Color utilities used by Chart.js.',
  'vue-chartjs': 'Vue wrapper for Chart.js.',
  Capacitor: 'Bridge between the app interface and Android.',
  '@capacitor/app': 'App lifecycle events.',
  '@capacitor/browser': 'Opens links in the system browser.',
  '@capacitor/clipboard': 'Copies text to the clipboard.',
  '@capacitor/device': 'Reads device information.',
  '@capacitor/preferences': 'Stores small settings on the device.',
  '@capacitor/share': 'Opens the system share sheet.',
  '@capacitor/filesystem': 'Reads and writes files on the device.',
  tslib: 'TypeScript runtime helpers.',
  'Material Symbols': 'Icon font in the app interface.',
  Manrope: 'Typeface used by the app and this website.',
  'Coin logos': 'Coin images shown in the app.',
  'highlight.js': 'Syntax highlighting in this website’s documentation.',
  marked: 'Markdown rendering in this website’s documentation.'
};

export function purposeOf(name: string): string | undefined {
  return purposes[name];
}

/** Display names that have a purpose entry, so a test can see which entries lack one. */
export const purposeNames = Object.keys(purposes);

function termsOf(license: string): Notice['terms'] {
  if (license === 'not licensed to AndroMiner') return 'custom';
  return / (WITH|AND|OR) /.test(license) ? 'multiple' : 'single';
}

function url(value: string | undefined): string | undefined {
  const m = value?.match(/https:\/\/[^\s>)]+/);
  return m?.[0];
}

/** Parses the `## group` / `#### entry` layout of THIRD_PARTY_NOTICES.md. */
export function parseNotices(markdown: string): NoticeGroup[] {
  const groups: NoticeGroup[] = [];
  let group: NoticeGroup | undefined;
  let fields: Record<string, string> | undefined;
  let heading = '';

  const finish = (): void => {
    if (!group || !fields) return;
    const full = heading;
    const m = full.match(/^(.*?)\s*\((.*)\)$/);
    const name = m ? m[1]! : full;
    const license = fields.License ?? '';
    group.notices.push({
      name,
      detail: m ? m[2] : undefined,
      version: fields.Version ?? '',
      license,
      source: url(fields.Source) ?? '',
      licenseFile: url(fields['License file']),
      notes: fields.Notes ?? '',
      purpose: purposes[name] ?? '',
      terms: termsOf(license)
    });
    fields = undefined;
  };

  for (const line of markdown.replace(/\r\n/g, '\n').split('\n')) {
    if (line.startsWith('## ')) {
      finish();
      const title = line.slice(3).trim();
      // "Local license texts" and "Not bundled" describe files, not components.
      group = { title, notices: [] };
      groups.push(group);
    } else if (line.startsWith('#### ')) {
      finish();
      heading = line.slice(5).trim();
      fields = {};
    } else if (fields) {
      const f = line.match(/^- ([A-Za-z ]+): (.*)$/);
      if (f) fields[f[1]!] = f[2]!;
    }
  }
  finish();
  return groups.filter((g) => g.notices.length > 0);
}
