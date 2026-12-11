# Engine patches

The only changes AndroMiner makes to engine source. `build-xmrig-android.sh` (and the `.ps1`
builder for XMRig) apply `patches/<engine>/*.patch` with `git apply` to a fresh clone of the pinned
upstream tag. A patch that no longer applies fails the build; nothing is skipped silently.

Each patch is a change to a GPL-3.0-or-later file and carries the same license as that file. The
patches target the pinned tags (XMRig v6.26.0, XMRigCC 3.4.9, XLArig v5.2.4). To bump a tag,
re-apply the change on the new tag and regenerate the patch with `git diff`.

| Patch                            | What it does                                                                                                                       |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `0001-android-cmake.patch`       | XMRig and XLArig: Android links only `dl`; skips Windows post-build and host strip steps. XMRigCC: skips the host strip step only. |
| `0002-openssl4-const-cast.patch` | Casts `X509_get_subject_name()` to a non-const pointer for OpenSSL 4.                                                              |
| `0003-donate-level-zero.patch`   | Default and minimum donate level 0 (XMRig and XMRigCC; XLArig already has 0).                                                      |

Every release's `androminer-engine-source-<tag>.tar.gz` includes this directory with hashes in
`MANIFEST.txt`. See [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md).
