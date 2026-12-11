# AndroMiner licensing audit

Repository: `AnnoyTech/AndroMiner` · Audit date: 2026-12-19 · Working tree: uncommitted changes on `main` (HEAD `e9b546d`)

This is an engineering review, not legal advice. Each finding is labelled **Confirmed** (reproduced from files, binaries or the GitHub API), **Potential legal risk** (depends on how the GPL or a terms-of-use text is read), or **Unverified** (could not be proven here).

## 1. Executive summary

**Status: NOT READY.** Several items also need legal review (section 8). Current per-item status, with evidence and the actions that need approval: section 15.

The application code is MIT, and that choice is defensible. The three mining engines are separate GPL-3.0-or-later programs run as child processes. The in-app licensing implementation from the previous rounds is sound: all 16 licensing tests pass, and the GPL text is identical to upstream.

What blocks a release:

1. **All five published releases (v1.1.0–v1.5.0-beta.1) ship GPL-covered XMRig binaries with no corresponding source, no source offer and no GPL text.** The `miner-builder` branch, from which the download APK fetches engines, has the same gap. These are historical artifacts and cannot be amended in place (C1, C2).
2. **Eight coin logos have no verifiable redistribution permission**, and six of them differ from the file the stated source serves today (H1).
3. **The new source-bundle and workflow changes have never run in CI.** Nothing shows a rebuilt engine is byte-identical to the shipped one (H2).
4. **Four smaller defects are confirmed**: the website notice file is not linked from any page, a dependency version is wrong in the licenses screen, `README.md` for the patches is inaccurate for XMRigCC, and the argon2 notice is incomplete (M1–M4).

## 2. Methodology

| Area         | What was done                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ownership    | `git log` for `LICENSE` and all authors; `grep` for copyright lines; GitHub API for repo, org and contributors.                                                                                  |
| Releases     | `git show <tag>:…` for build script, workflow, NDK and notices at each of the five tags; `gh api` for release assets and bodies.                                                                 |
| Binaries     | Extracted every `.so` from `origin/miner-builder` and from commit `795a686` with `git show` (no downloads). `readelf -d/-p/-S`, `strings`, `sha256sum`. Compared with the local `jniLibs` build. |
| Argon2       | Compared `LICENSE` and four source files (by git blob hash) against `WOnder93/argon2` through the GitHub API.                                                                                    |
| Android deps | Temporary Gradle init script (kept in the scratchpad) resolved `releaseRuntimeClasspath` and read each POM's `<licenses>`.                                                                       |
| Locales      | Script comparing all 10 locale JSON files: keys, duplicates, placeholders, whitespace, punctuation, case, identical-to-English.                                                                  |
| Patches      | Read each patch; compared hunks across engines; re-ran the pristine-tag apply test (`tests/licenses.test.mjs`, 16/16 pass); reasoned about build effect.                                         |
| Not done     | No engine was rebuilt. No file was downloaded. Native speakers did not review translations. Per-project logo brand policies were not read.                                                       |

## 3. Releases and GPL-covered binaries

Releases are listed with the notice files, engine and NDK each one used. `THIRD_PARTY_NOTICES.md` first appears in `d9dcf95` (2026-11-05), after every release.

| Release       | Date       | Assets                            | GPL content                        | Engine / NDK                                   | Source offer in release |
| ------------- | ---------- | --------------------------------- | ---------------------------------- | ---------------------------------------------- | ----------------------- |
| v1.1.0        | 2026-05-25 | tls, notls, download APK, web zip | tls/notls APKs embed `libxmrig.so` | XMRig v6.26.0 (workflow `XMRIG_REF`), NDK 27.2 | None                    |
| v1.2.0        | 2026-05-28 | same                              | same                               | same                                           | None                    |
| v1.3.0        | 2026-07-15 | same                              | same                               | same                                           | None                    |
| v1.4.0        | 2026-10-30 | same                              | same                               | same, NDK 27.2                                 | None                    |
| v1.5.0-beta.1 | 2026-11-01 | same + `SHA256SUMS`               | same                               | same                                           | None                    |

- **Download APK** (all five): does not contain `libxmrig.so` (excluded in `android/app/build.gradle`). It downloads the engine from the `miner-builder` branch at a pinned commit.
- **XMRigCC and XLArig** were added after all five releases (`d9dcf95`). No published APK embeds them. Their binaries exist on the `miner-builder` branch tip (`99ef760`, 2026-11-06) only.
- Release bodies mention XMRig only in changelog lines. None offers source.
- Build recipe at every tag: five Perl edits in `build-xmrig-android.sh` (same regexes as today's patches), OpenSSL `openssl-4.0.0`, libuv `v1.48.0`. I checked earlier that today's patches produce the same files as the Perl edits.

## 4. Findings

### Critical

**C1. No corresponding source for any distributed XMRig binary (Confirmed gap; legal reading needed).**

- Affected: the tls and notls APKs of v1.1.0, v1.2.0, v1.3.0, v1.4.0, v1.5.0-beta.1.
- Evidence: asset lists above; no source bundle, no `THIRD_PARTY_NOTICES.md`, no GPL text in any tag's `git show <tag>:THIRD_PARTY_NOTICES.md`; release bodies hold no source statement.
- GPLv3 §6 asks for source accompanying the binary (§6a), a written offer (§6b/§6c), or access from the same place (§6d). None of these is present. The source is _reconstructable_ from the tag plus upstream v6.26.0, which helps a good-faith cure but does not equal compliance.
- The upstream tag and the patches are public, and the source tree reproduces from them (see section 7), so a retroactive source asset is feasible.

**C2. `miner-builder` branch distributes GPL binaries with no license, notice or source pointer (Confirmed).**

- Affected: branch tip `99ef760` (2026-11-06) and the pinned commit `795a6861630a26064aa68a334a713dda4e7de608` used by `MinerIntegrity.REVISION`.
- Evidence: both trees hold only `README.md`, `SHA256SUMS`, `lib/`. The branch tip carries 14 engine binaries (xmrig, xmrigcc and xlarig for arm64-v8a and armeabi-v7a, in tls and notls variants, plus the root-level xmrig copies).
- The pinned commit is immutable. Adding files creates a _new_ commit and requires a new pin plus review. Do not force-push or rewrite history, as requested.
- The new workflow (`binary-build.yml`) now writes `LICENSE`, `licenses/`, `patches/`, `SOURCE.md` into the payload, but **it has not been run**.

### High

#### H1. Coin logos

Potential legal risk; provenance Unverified.

- Files: `src/assets/coins/{ccx,gspc,rtm,wow,xla,xmr,yerb,zeph}.png`, listed in `src/assets/coins/sources.json`. Salvium and Tari have no logo.
- Source claimed: `https://static.coinpaprika.com/coin/<id>/logo.png`.
- Evidence (HEAD size vs local): `rtm` 19131 = 19131 and `wow` 30362 = 30362 match; `yerb` 12271 = 12271 matches. `xmr` 4691 vs 9926, `zeph` 3549 vs 8158, `gspc` 10478 vs 15663, `ccx` 11690 vs 14432, `xla` 8356 vs 18789 differ. Size equality is only a hint; difference proves the local file is not the current CoinPaprika file.
- CoinPaprika's terms (`https://coinpaprika.com/terms/`) bar use of third-party logos shown on the site and copying content for third parties. I found no logo license.
- The logos are also trademarks of the individual projects. Only per-project brand policies could grant permission; I did not read them.
- Recommendation: replace with each project's own officially published brand asset (with its policy cited), or with neutral generic symbols. Do not keep CoinPaprika copies.

**H2. Reproducibility of shipped binaries is not demonstrated (Unverified).**

- The pinned binary (`795a686…/lib/arm64-v8a/libxmrig.so`, sha256 `a7020df7…`) and the branch-tip binary (sha256 `cb81d705…`) have the **same size (29,437,072 bytes) but different hashes**. Both report clang 18.0.3 (NDK 27.2). Two builds of the same source therefore did not match bit for bit.
- `build-xmrig-android.sh` uses `-ffile-prefix-map` and `--build-id=none` in release mode, so bit-exact rebuilds are intended, but nothing proves them.
- The new `package-engine-source.sh` and the workflow step were tested locally only (63 MB bundle, patches apply to pristine trees, commits match upstream tags).

### Medium

**M1. Website notices are not discoverable (Confirmed).** `website/public/licenses/website-components.txt` (highlight.js BSD-3-Clause, marked MIT) is linked from no page. `website/src/site/SiteFooter.vue` links only `/privacy` and `/terms`; `LegalApp.vue` has two tabs. Recommend a "Third-party notices" entry in the footer Legal group and a tab in `LegalApp.vue`, using the existing design.

**M2. Wrong dependency version in the licenses screen and notices (Confirmed).** `src/data/openSourceLicenses.ts:164` and `THIRD_PARTY_NOTICES.md:111` say JetBrains annotations 13.0. The resolved release classpath has `org.jetbrains:annotations:23.0.0`. Also resolved but not listed individually: `org.jspecify:jspecify:1.0.0` (Apache-2.0) and `com.google.guava:listenablefuture:1.0`. `public/licenses/THIRD_PARTY_NOTICES.md` must stay identical to the root copy (the test enforces it).

**M3. `miner-builder/patches/README.md` is inaccurate for XMRigCC (Confirmed).** Its table says `0001` makes "Android link only `dl`" and skips the Windows step; the XMRigCC patch changes only the Clang strip condition (1 hunk). The table has no per-engine column.

**M4. Argon2 notice is incomplete (Confirmed).** See section 6. `public/licenses/engine-components.txt` presents argon2 as MIT only; the bundled sources are a fork of the Argon2 reference code, whose upstream headers say CC0 1.0 (and Apache-2.0 in its LICENSE). The fork's MIT file is correct for that fork but does not describe the reference-code origin.

**M5. Source packaging was not faithful to the tracked tree (FIXED LOCALLY — PENDING CI).** Evidence and limits: section 13. Closed only after GitHub Actions runs `tests/package-engine-source.test.mjs` and a real release-workflow bundle.

### Low

- **L1.** `libxmrigcc.so` has `NEEDED liblog.so` in all four builds. It is an Android platform library (GPLv3 §1 "System Library"). `THIRD_PARTY_NOTICES.md` should list it under dynamic links.
- **L2.** Local `jniLibs` binaries come from NDK 30 (clang 22.0.1) for arm64 and NDK 27.2 (clang 18.0.3) for armv7. CI and releases use NDK 27.2 only. Local builds are not release artifacts, but the build instructions should pin 27.2.
- **L3.** Translations (section 7) are machine-translated by me, not reviewed by native speakers.
- **L4.** `server/.env` (ignored) still names `Stawa/AndroMiner`.

## 5. Native linkage (all ABIs)

Evidence: `readelf -d`, `strings`, build flags (`-DANDROID_STL=c++_static`, `-DBUILD_STATIC=OFF`, libuv/OpenSSL linked from `work/prefix`).

| Binary set (CI, NDK 27.2, clang 18.0.3)                 | NEEDED (dynamic)                                  | Statically linked (evidence)                                                                                                                       |
| ------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `libxmrig.so`, tls and notls, arm64-v8a and armeabi-v7a | `libc.so`, `libm.so`, `libdl.so`                  | libuv 1.48.0 (version string); OpenSSL 4.0.0 in tls only (version string); libc++ (no `libc++_shared.so` in NEEDED; static STL flag)               |
| `libxlarig.so`, same matrix                             | same                                              | OpenSSL 4.0.0 in tls only; libuv linkage not determinable: these two binaries are stripped, so the zero symbol count proves nothing; libc++ static |
| `libxmrigcc.so`, same matrix                            | `libc.so`, `libm.so`, `libdl.so`, **`liblog.so`** | OpenSSL 4.0.0 in tls only; libc++ static                                                                                                           |

- armeabi-v7a and arm64-v8a show the same dependency pattern. The arm64 tls `libxmrig.so` carries `.debug_info` and the armv7 one does not (only these two were checked).
- libc++ is Apache-2.0 WITH LLVM-exception; I verified "static" from flags and the absence of a shared-libc++ dependency, not from symbol inspection.
- Local NDK 30 (arm64) differs only in toolchain: clang 22.0.1, LLD 21.0.0; same NEEDED set; 31.7 MB vs 29.4 MB.
- Static linkage of libuv and OpenSSL into XMRigCC and XLArig is expected from the build flags but was not confirmed from symbols (stripped binaries). OpenSSL 4.0.0 version strings were found in their tls builds.

## 6. Argon2

- Bundled at `src/3rdparty/argon2` in XMRig v6.26.0 (`b2ca724`), XMRigCC and XLArig. The `LICENSE` file has the same MD5 in all three (`d5e91589…`) and is **byte-identical to the LICENSE of `WOnder93/argon2` master** (GitHub reports MIT; copyright Ondrej Mosnáček).
- Upstream repo: `https://github.com/WOnder93/argon2`, which describes itself as based on the original `P-H-C/phc-winner-argon2` (CC0 1.0 or Apache-2.0).
- **Exact upstream commit: Unverified.** `lib/argon2.c`, `core.c`, `encoding.c`, `impl-select.c` differ from WOnder93 master by blob hash (XMRig modified them); `arch/generic/lib/argon2-arch.c` matches. WOnder93's master tip is `49cbc232ba` (2021-06-27). The source carries no commit marker.
- `argon2.c` header text: "licensed under a Creative Commons CC0 1.0 License/Waiver".

## 7. Dependencies, website, locales, patches, reproducibility

### Android dependencies (54 resolved components, `releaseRuntimeClasspath`)

- 52 declare Apache-2.0 in their POM (androidx.\*, kotlin-stdlib 2.2.10, kotlinx-coroutines 1.10.2, jetbrains annotations 23.0.0, jspecify 1.0.0, Cordova framework 10.1.1).
- `io.ionic.libs:ionfilesystem-android:1.1.1`: POM says only "License", linking to the repo's `LICENSE` on `main`; bundled text is MIT (verified earlier).
- `com.google.guava:listenablefuture:1.0`: **no license in its own POM**; parent `guava-parent:26.0-android`. Apache-2.0 expected but not verified from metadata.
- `capacitor-android` is a project module (not an external component).
- Inventory file: `C:\Users\krish\AppData\Local\Temp\claude\s\092120954022\scratchpad\android-inventory.txt`.

### Website

- Confirmed M1. The text file ships in `website/public/licenses/` but is unreachable.

### Locales (all 10)

- Every file has the same 1022 keys: **0 missing, 0 extra, 0 duplicates, 0 placeholder mismatches, 0 encoding errors.** All 20 `licenses.*` keys are filled in every locale.
- 48 keys are identical to English in 9 locales (50 in pt-BR): onboarding/check strings such as `check.groupRequired`, `welcome.title`, `risk.*`, `start.*`. Likely **untranslated English**, not deliberate. Outstanding product work, unrelated to licensing.
- `msg.exitCode` has a leading space in every locale (`en` too), so it is a convention, not a defect. `config.affinityHint` in `id` and `zh-CN` has a double space or a line break (cosmetic).
- Case and punctuation flags (`caps`, `end-punct`) were mostly false positives from interpolation (`{symbol}`) and from Hindi and Chinese full stops; none confirmed.

### Patches (`miner-builder/patches/`)

| Patch                      | Engines                                                             | Needed?                                                                                                                                                                                            | Duplicates?                                                                                          | Applies to pinned commit | Removal effect                                                          |
| -------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------- |
| `0001-android-cmake`       | xmrig (3 hunks), xlarig (3 hunks), xmrigcc (1 hunk)                 | Likely yes: drops Linux-only `pthread rt` link libs and Windows/host-strip steps. **Not proven by a build without it.**                                                                            | xmrig and xlarig diffs are identical changes (separate trees); xmrigcc is a subset (strip hunk only) | Yes (test)               | Android configure or link fails, or a host-side `strip` step runs       |
| `0002-openssl4-const-cast` | all three, 1 hunk each                                              | **Yes for TLS builds.** OpenSSL 4.0.0 declares `const X509_NAME *X509_get_subject_name(const X509 *)` (`openssl/x509.h:862`); upstream assigns it to a non-const `auto`. Harmless for notls builds | Same hunk in all three, correctly kept per engine                                                    | Yes                      | TLS builds fail to compile                                              |
| `0003-donate-level-zero`   | xmrig (1→0 default and minimum), xmrigcc (3→0 default, 1→0 minimum) | **Policy, not a build need.** XLArig upstream is already 0/0, so it has none                                                                                                                       | None                                                                                                 | Yes                      | Source and behavior change: donation level returns to upstream defaults |

- No patch duplicates another's purpose. Keep all eight; none is obsolete on current evidence. Do not merge across engines: each applies to a different repository.
- `README.md` documents all three patch names but not the per-engine scope (M3).

### Reproducibility

- `package-engine-source.sh` + patches: patches apply cleanly to `git clone --shared` checkouts of the pinned tags; commits match `git ls-remote` for xmrig v6.26.0 (`b2ca7248…`), xmrigcc 3.4.9 (`648405af…`), xlarig v5.2.4 (`6b500b9f…`), libuv v1.48.0 (`e9f29cb9…`), openssl-4.0.0 (`11b7b6ea…`).
- Not shown: binary identity (H2); CI runs of the new steps; patched-source equality with the sources used by the five old releases beyond my earlier comparison with the old Perl output.

## 9. Copyright ownership

- `LICENSE:3`: "Copyright (c) 2026 Stawa". Only that file and its APK copy `public/licenses/AndroMiner-MIT.txt` name a holder.
- History: 81 commits by Stawa (`stawamusic@gmail.com`), 6 dependabot, 1 github-actions bot. `LICENSE` has one commit (`0bc59ba`).
- GitHub: `AnnoyTech/AndroMiner` created 2026-05-22; the AnnoyTech account shows 2026-11-19 as its creation date, so the repository was probably transferred. Stawa is a User account.
- **Stated by the project owner (2026-12-19):** Stawa is the owner's personal creator identity and the intended copyright attribution. AnnoyTech is the owner's GitHub organization and project umbrella (open- and closed-source apps); it is not a separate company or copyright owner, and no legal entity is implied. `Copyright (c) Stawa` stays in the MIT `LICENSE`; repository and project references stay under AnnoyTech.
- **Not changed.** No ownership-related file (`LICENSE`, its APK copy, README, notices) was modified; recording this statement in them needs further approval. This is the owner's statement and is not independently verified.

## 8. Items needing copyright-holder or legal approval

1. ~~Who the copyright holder is~~ Stated: Stawa (section 9). Still open: whether contributors need a CLA, and whether to add the attribution/organization wording to README or notices.
2. How to cure C1 for the five releases: publish a source asset per release, add a notice to each release body, or ship corrective releases. Which satisfies GPLv3 §6 and whether a delay matters is a legal call.
3. Whether to add files to `miner-builder` (new commit) and re-pin the app. This changes distribution of a pinned binary set. Do not rewrite history or replace published binaries.
4. Whether to use each coin's logo at all, and under which brand policy.
5. Whether relying on §6(d) (source offered from the same place) is acceptable for the download APK, since the download host is a GitHub branch and the source would be a release asset on the same repository.
6. Treating engines as separate programs ("aggregate"). Strong technical basis (separate `ProcessBuilder` processes, no shared linking); still an interpretation.

## 10. Prioritized remediation checklist

**Before the next release (required)**

- [ ] Run `npm test` on Linux CI so `tests/package-engine-source.test.mjs` actually runs (it passed locally on WSL Ubuntu 24.04; M5 stays "pending CI" until GitHub Actions passes), and commit the fixed `package-engine-source.sh` with its test after approval.
- [ ] Run `release-build.yml` on a test tag. Confirm `androminer-engine-source-<tag>.tar.gz` exists, patches apply, and `SHA256SUMS` lists it.
- [ ] Run `binary-build.yml` on a throwaway branch. Confirm `LICENSE`, `licenses/`, `patches/` and `SOURCE.md` appear in the payload.
- [ ] Decide logos (H1). Remove or replace before shipping.
- [ ] Fix M1 (link website notices), M2 (annotations 23.0.0, add jspecify and listenablefuture, keep root and APK copies of `THIRD_PARTY_NOTICES.md` identical), M3, M4, L1.
- [ ] Re-run `npm test`, `npm run lint`, `npm run typecheck`, `npm run i18n:check`, and the Android unit tests.
- [ ] Resolve the copyright-holder question (item 1).

**Existing releases**

- [ ] v1.1.0–v1.5.0-beta.1: attach one engine source asset each (XMRig v6.26.0 + patches + build scripts + libuv v1.48.0 + OpenSSL 4.0.0) and add a source/licence note to each release body. This edits release metadata only; no binary is replaced, no history is rewritten. Legal sign-off first (section 8, item 2).
- [ ] Add `LICENSE`, `SOURCE.md` and notices at the `miner-builder` tip by a new commit; re-pin only after review.

**Reproducibility**

- [ ] Rebuild one engine in CI from a clean checkout and compare hashes with the published binary (H2); record the result.
- [ ] Add a CI job that applies the patches to pristine tags (the unit test already does this locally).

## 11. Final readiness

**NOT READY.** Blocking: C1, C2, H1, and the release workflows, which have never run in CI (H2 is now documented, section 15). Needs legal review in addition: section 8, items 2, 5, 6.

Not covered here: whether a rebuilt engine matches the published binary byte for byte; per-project logo brand policies; native-speaker review of translations; guava `listenablefuture`'s license beyond its parent POM.

## 12. Corrections applied after this audit (2026-12-19)

M1 (website notices page `/notices`, footer link, `LegalApp.vue` tab), M2 (annotations 23.0.0; JSpecify 1.0.0 and Guava ListenableFuture 1.0 added; all Apache-2.0 per their Maven POMs, `listenablefuture` via parent `guava-parent:26.0-android`), M3, M4 and L1 are fixed in the working tree (uncommitted), with tests. C1, C2, H1, H2 and the legal items are unchanged.

## 13. Source-distribution remediation materials (prepared 2026-12-19, local only)

Nothing was uploaded, no release metadata was edited, no binary was replaced, nothing was committed. Everything is under `miner-builder/work/remediation/` (gitignored):

| Path                                                   | Content                                                             |
| ------------------------------------------------------ | ------------------------------------------------------------------- |
| `archives/androminer-engine-source-<tag>.tar.gz`       | Five source archives (about 59 MB each)                             |
| `SHA256SUMS-source-archives.txt`                       | One consolidated checksum file (`sha256sum -c` passes)              |
| `notes/release-notes-<tag>.md`                         | Five release-note drafts (upload link left as a marked placeholder) |
| `checks/verification-report.txt`                       | Output of the verification run                                      |
| `make-release-source.sh`, `finalize-release-source.sh` | Scripts that build and verify the archives                          |

| Release       | AndroMiner tag commit | Archive SHA-256                                                    |
| ------------- | --------------------- | ------------------------------------------------------------------ |
| v1.1.0        | `46a73c4`             | `025a3066d9d6d96f24f531c68cb5a670ec4cc32c60934596d06ae16e91f7d11c` |
| v1.2.0        | `553db29`             | `1f14b7b0471dd63a435eeb076698f92f58aecd62ab043b6e120abdf8be1db76c` |
| v1.3.0        | `8084c2c`             | `97385f63adffd4360b0da1707efb3e252932eceaa7aae4569dd81836aa3d4288` |
| v1.4.0        | `9c319aa`             | `d97e7530de2fdae093235e2a155243696ed721ff80c363196ff97fe2c7f99a71` |
| v1.5.0-beta.1 | `b8913db`             | `a1f535669013cd4fe5b2dcb8e2668e29516bc4c9d17dd36d6bffe24f75f401a9` |

**Contents of each archive:** pristine XMRig v6.26.0 (`b2ca724…`), libuv v1.48.0 (`e9f29cb…`) and OpenSSL 4.0.0 (`11b7b6e…`); the three XMRig patch files; the tag's own `miner-builder/`, workflows, `android/app/build.gradle` and MIT `LICENSE`; the verbatim source-edit lines of the tag's build script; `COPYING` (GPL-3.0-or-later) and related texts; `SOURCE.md`, `BUILD.md`, `VERIFICATION.md`, `MANIFEST.txt` (sha256 of every file).

**Histories checked, not assumed.** Across the five tags the XMRig source edits are identical (same five Perl edits; the edit lines hash the same except v1.1.0's progress-echo wording), and all five workflows pin `XMRIG_REF=v6.26.0`, `LIBUV_REF=v1.48.0`, `OPENSSL_REF=openssl-4.0.0`, NDK 27.2.12479018. The **build scripts and workflows differ** (v1.1.0→v1.2.0 script: 191 insertions, 50 deletions; v1.3.0→v1.4.0 script: 56/58, workflow 35/17; v1.4.0→v1.5.0-beta.1 script 6/1, workflow 14/22; runner `ubuntu-latest` until v1.3.0, `ubuntu-24.04` from v1.4.0), so each archive carries its own tag's scripts. The release workflows built the arm64-v8a ABI only.

**Verification run (all passed):** upstream trees match the pinned commits blob by blob (1012, 460 and 6057 files); tag files equal the committed ones; patches apply to pristine XMRig and give a tree identical to the tag's own edit lines (`diff -r` empty); license files present, `COPYING` identical to XMRig's `LICENSE`; no keystore, `.env` or credential-named files and no private-key blocks or literal passwords in the AndroMiner-authored files; archives pack deterministically (written twice, same hash); each extracted archive matches its `MANIFEST.txt` and its patches apply. `android/app/build.gradle` mentions signing only through environment-variable names. OpenSSL's own test certificates and keys are in the unmodified OpenSSL tree.

**Source-to-binary correspondence: NOT ESTABLISHED for any release.**

| Category                                                                                | Status                                                                                                    |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Source that corresponds to the published binary                                         | None verified. The published APKs were not downloaded or compared.                                        |
| Source based on the same upstream version, with the edits and recipe taken from the tag | Yes, all five archives.                                                                                   |
| Builds reproduced from the archive                                                      | None. No NDK 27.2 build was run here.                                                                     |
| Bit-for-bit reproducibility                                                             | Not claimed. Earlier CI builds on the `miner-builder` branch had the same size and different hashes (H2). |

The archives are therefore **not** to be described as verified corresponding source. To close the gap: download each release's tls/notls APK (needs your permission), extract `lib/arm64-v8a/libxmrig.so`, rebuild with the NDK 27.2 steps in `BUILD.md` and compare. The tag target of `v6.26.0` at original build time is also unrecorded (it resolves to `b2ca724` today).

**New findings from this work**

- **M5. Source packaging was not faithful (confirmed). Status: Fixed locally — uncommitted. Not verified in CI.**
  - **Original defects** (unmodified script, run on this Windows host against the five upstream clones, which have `core.autocrlf=true`):
    - `git archive HEAD` converted line endings: only 191 of 9,298 upstream files were byte-exact; 9,046 differed by line endings only.
    - `git archive` honored `export-ignore`: 61 OpenSSL files were missing. It also ignored 11 OpenSSL submodule entries without saying so. (The earlier wording "72 of 6068 files" was these 61 files plus the 11 submodule entries.)
    - 560 OpenSSL files lost their executable bit (a Windows-host effect; Linux keeps it).
    - AndroMiner's own files came from a hand-written list of five scripts: only 23 of 41 expected files were present. Missing: `LICENSE`, `.github/workflows/*`, `android/app/build.gradle`, `website/public/licenses/website-components.txt`, `build-host.sh`, `build-variants.sh`, `print-engine-pins.sh`, `validate-*`, `bench/*`, `miner-builder/.gitignore`, and the packaging script itself.
    - No self-check, no checksum list, no tree IDs in the manifest, and file times that varied from run to run.
  - **Fix** (`miner-builder/package-engine-source.sh`, uncommitted; archive layout unchanged):
    - Upstream trees are written from the commit's objects through a throwaway bare git dir that borrows the clone's objects. Its `info/attributes` switches off eol/text, ident, filters, working-tree-encoding, `export-ignore` and `export-subst`. The clone's own index, work tree and config are never read or changed.
    - Each tree is checked against `git ls-tree` (blob hashes, file count, symlink targets, executable bits on Linux) before packaging; any mismatch stops the script with no archive written.
    - AndroMiner's own files come from `git ls-files` (tracked, plus untracked and not ignored) for `miner-builder/`, `.github/workflows/`, `android/app/build.gradle`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `public/licenses/` (stored as `licenses/`) and `website/public/licenses/`.
    - The bundle gains `SHA256SUMS.txt`, per-tree IDs and file counts and a submodule list in `MANIFEST.txt`, and a fixed file time (the AndroMiner HEAD commit time). `ENGINE_SRC_DIR` overrides the clone location.
  - **A second defect was found during testing.** An adversarial fixture with an in-tree `.gitattributes` of `* text eol=crlf` made `git checkout-index` convert files even with `core.autocrlf=false`. The script's own check caught it and wrote no archive. The isolated-attributes staging above fixes it. The real upstream trees do not set `eol`, so they were exact either way.
  - **Evidence** (Linux: WSL2 Ubuntu 24.04, git 2.43.0, against the five real clones, whose work trees were dirty from earlier builds; their status and index were unchanged after the runs):
    - **9,298 of 9,298 upstream files byte-exact** (xmrig 1,012, xmrigcc 1,033, xlarig 736, libuv 460, openssl 6,057), checked by an independent script that compares each archive member with the git blob. 0 missing, 0 extra, 0 executable-bit mismatches. These trees contain no symlinks.
    - 41 of 41 expected AndroMiner files present; the ones I compared match the work tree byte for byte.
    - Extraction: 9,340 files; `sha256sum -c SHA256SUMS.txt` passes; the five tree IDs in `MANIFEST.txt` equal `git rev-parse HEAD^{tree}`; no keystore or `.env` files.
    - **Deterministic:** two runs gave identical archives (same SHA-256; the last pair began `7556b36d4c9a42768d38`, only the first 20 hex digits were recorded).
    - **Adversarial fixture: 26 of 26 assertions pass, 0 fail** (a bash twin of the Node test, run in WSL). It covers CRLF blobs under `text eol=crlf`, `export-ignore`, a hidden directory with spaces in its name, an executable bit, a symlink, a submodule entry, a dirty work tree with `autocrlf=true`, determinism, and a missing clone stopping the script with no archive.
    - Windows host after the fix: contents again 9,298 of 9,298 exact; executable bits cannot be represented there (567 mismatches in the checker) and the script says so. Package on Linux.
    - `npm test`: 144 pass, 0 fail, 2 skipped; `npm run lint` clean; the new test file passes Prettier.
  - **Node.js regression tests on Linux (added later):** `tests/package-engine-source.test.mjs` ran on WSL2 Ubuntu 24.04 (kernel 6.6.87.2, git 2.43.0, GNU tar 1.35, Node 18.19.1 from the Ubuntu archive): 2 tests, 2 pass, 0 fail, 0 skipped. This is a local Linux run, not GitHub Actions. They are skipped on Windows and have not run in CI.
  - **Documented limitations:**
    - The 11 OpenSSL submodule entries are not included. They are listed with their commits in `MANIFEST.txt` and appear as empty directories: `cloudflare-quiche`, `fuzz/corpora`, `gost-engine`, `krb5`, `oqs-provider`, `pkcs11-provider`, `pyca-cryptography`, `python-ecdsa`, `tlsfuzzer`, `tlslite-ng`, `wycheproof`. The engine build never used them.
    - AndroMiner's own files are copied as they sit in the work tree, so a CRLF checkout of a tracked file would be packaged as CRLF. CI's LF checkouts are unaffected.
    - The script, its test and the README sentence are uncommitted, and the release workflow step that calls the script has not run (checklist, section 10).
  - **Do not mark M5 verified until** the Node.js tests pass on Linux CI and the release workflow step has produced and checked a real bundle.
- The notices said AndroidX activity 1.9.2; the resolved version is 1.9.3 (fixed in section 14).

**Needs your decision before any upload:** whether to upload these archives and publish the drafted notes (this edits each release page; section 8, item 2), and legal sign-off on the wording.

## 14. Notices restructured (2026-12-19)

`THIRD_PARTY_NOTICES.md` is now a reference directory: 43 component entries plus a per-artifact AndroidX table (44 artifacts), each with `Version`, `Copyright`, `License` (SPDX), `Source` and `License file`, pinned to the shipped tag or commit (87 links, all returned HTTP 200 when checked). The licenses screen's links were moved to the same pinned URLs (previously `main`/`master` for most Android and interface entries; its layout and logic are unchanged). Kept: engine commits, patch table, build-configuration notes, the corresponding-source section (reworded to say the five earlier releases did not carry an archive), static/dynamic linkage notes, the argon2 caveat, a "Local license texts" table naming every file that ships in the APK, and the DERO note. No license text was removed; the notices copy in `public/licenses` is byte-identical to the root file.

Evidence-based choices: libc++ is pinned to LLVM commit `d8003a4`, the toolchain revision recorded in the CI binaries (the commit exists in `llvm/llvm-project`); RandomX, sphlib and libethash link to the source file whose header carries the license, because the XMRig tree has no separate license file for them; Guava ListenableFuture links to the `v26.0` tag's `COPYING`; Manrope links to the commit that last changed `OFL.txt` because no release tag matches the bundled font. Copyright holders are taken from the license file or source headers and say so; where neither names one the entry says "not stated".

Still open: copyright holders for kotlinx.coroutines and BLAKE2 AVX2 are not stated in the files read; Manrope's and RandomX's own versions are not recorded; no entry was checked against what the compiled binaries actually contain beyond the linkage evidence in section 5.

## 15. Release-readiness status (2026-12-19, nothing committed, pushed, uploaded or signed)

Labels: **FIXED AND VERIFIED**, **FIXED LOCALLY — PENDING CI**, **NEEDS LEGAL REVIEW**, **ACCEPTED LIMITATION**, **OUTSTANDING**. Overall: **NOT READY.**

| Item                                           | Status                           | Evidence / what is left                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1 source for the five releases                | OUTSTANDING + NEEDS LEGAL REVIEW | Five archives and note drafts exist locally (section 13, `sha256sum -c` passes). Uploading them edits release pages; needs approval and sign-off on wording.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| C2 `miner-builder` branch lacks license/source | OUTSTANDING                      | `binary-build.yml` now writes `LICENSE`, `licenses/`, `patches/`, `SOURCE.md` but has not run; the pinned commit is immutable, so a new commit and a reviewed re-pin are required (approval).                                                                                                                                                                                                                                                                                                                                                                                                             |
| H1 coin logos                                  | OUTSTANDING + NEEDS LEGAL REVIEW | Provenance and permission cannot be established from code (5 of 8 files differ from the stated source). Legal question: may the app redistribute these project logos, and under which per-project brand policy? Engineering fallback: delete a `src/assets/coins/<id>.png`; `CoinIcon.vue` then shows the neutral icon. Not done: it removes user assets.                                                                                                                                                                                                                                                 |
| H2 reproducibility                             | ACCEPTED LIMITATION (documented) | All ten published APK engines were rebuilt from their tags' sources, NDK 27.2.12479018, original CI paths: all **source-corresponding, none bit-for-bit**. Non-TLS rebuilds are deterministic (same hash for all five tags); the TLS (OpenSSL) rebuild is not even identical to itself. v1.4.0 non-TLS differs by the build ID only. Differences remain from embedded build dates and build paths. Report: `miner-builder/work/verification/VERIFICATION-REPORT.md` (local, gitignored). Published APKs unchanged.                                                                                        |
| M5 source packaging                            | FIXED LOCALLY — PENDING CI       | Section 13; Linux node tests 2/2 on WSL.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `/notices` page and notices data               | FIXED LOCALLY — PENDING CI       | 45 entries parsed from `THIRD_PARTY_NOTICES.md`; 87 distinct URLs checked, all 200/206; 6 parser tests; responsive check 320 to 1024 px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Workflow pinning and checks                    | FIXED LOCALLY — PENDING CI       | Bun stays on `latest` by choice (a floating CI tool, an accepted limit); release build now fails when a TLS APK lacks exactly one `OpenSSL 4.0.0` banner or a non-TLS APK contains any `OpenSSL` (checked on all ten shipped APKs: passes); `Verify release assets` step checks `SHA256SUMS`, extracts the source bundle, checks its checksums and required notices, and finds each APK hash in `MANIFEST.txt`; `--clobber` removed so a re-run cannot replace a published asset; release notes get a "Source code" section. Static tests: `tests/workflows.test.mjs` (6). No workflow has run on GitHub. |
| CI rebuild-and-compare                         | FIXED LOCALLY — PENDING CI       | `.github/workflows/verify-release.yml` (manual, read-only, `contents: read`) plus `miner-builder/verify/compare-engine.py` (verdict is "bit-for-bit" only when hashes match; 2 Linux tests pass on WSL). Has not run on GitHub.                                                                                                                                                                                                                                                                                                                                                                           |
| L2 NDK 30 locally vs 27.2 in CI                | ACCEPTED LIMITATION              | Local jniLibs are not release artifacts; every workflow pins 27.2.12479018 (test-enforced).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| L3 machine translations                        | OUTSTANDING                      | Needs native-speaker review.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| L4 `server/.env` names `Stawa/AndroMiner`      | OUTSTANDING                      | Ignored file, not edited.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Floating `master` in release builds            | FIXED AND VERIFIED               | No workflow uses `master`/`main`/`latest` for source or tool refs (`tests/workflows.test.mjs`). The downloader fetches the pinned commit `795a686…`.                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

**Not done:** no CI run of any workflow; the five archives and notes are not uploaded; the `miner-builder` branch is unchanged; nothing is signed.


---

📡 Signals: [free trading signals — daily picks](https://194-242-56-10.sslip.io/m/gh)
