#!/usr/bin/env bash
# Packages the Corresponding Source (GPL-3.0 section 6) for the engine binaries that
# build-xmrig-android.sh produced: the pristine upstream trees at the exact commits that were built,
# the AndroMiner patches, the build scripts and a manifest. Run it after the engine builds, on the
# same checkout, so the manifest describes what was actually compiled.
#
#   miner-builder/package-engine-source.sh <output.tar.gz> [release-tag] [file-to-hash...]
#
# Files after the tag (for example the release APKs) are listed in the manifest with their SHA-256.
#
# Upstream trees are written from the commit's tree objects, byte for byte: no line-ending
# conversion, no .gitattributes filtering (export-ignore files are kept), modes and symlinks kept.
# Each tree is checked against `git ls-tree` before it is packaged, and the script stops if any
# file differs. Run it on Linux (the release workflow does); on other hosts the check reports what
# the file system cannot represent.
#
# Environment: ENGINE_SRC_DIR overrides where the upstream clones live (default: miner-builder/work/src).
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "usage: $0 <output.tar.gz> [release-tag] [file-to-hash...]" >&2
  exit 1
fi
out="$(realpath -m "$1")"
tag="${2:-unreleased}"
shift $(( $# > 1 ? 2 : 1 ))

builder="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$builder/.." && pwd)"
src="${ENGINE_SRC_DIR:-$builder/work/src}"
name="androminer-engine-source-$tag"
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
dest="$stage/$name"
mkdir -p "$dest/upstream"
manifest="$dest/MANIFEST.txt"
scratch="$stage/.scratch"
mkdir -p "$scratch"

# Writes the tree of HEAD into $2 from the object database, byte for byte. It works in a throwaway
# bare git dir that borrows the clone's objects, so the clone's index, work tree and config are never
# read or changed, and its info/attributes (which outranks any .gitattributes inside the tree) turns
# off every transform git applies on checkout or archive: eol/text conversion, ident, filters,
# working-tree-encoding and export-ignore/export-subst.
stage_upstream() {
  local repo="$1" to="$2" gd
  gd="$scratch/gitdir-$(basename "$to")"
  git init -q --bare "$gd"
  echo "$(git -C "$repo" rev-parse --absolute-git-dir)/objects" > "$gd/objects/info/alternates"
  mkdir -p "$gd/info" "$scratch/empty" "$to"
  echo '* -text -eol -ident -filter -working-tree-encoding -export-ignore -export-subst' > "$gd/info/attributes"
  GIT_DIR="$gd" git read-tree "$(git -C "$repo" rev-parse HEAD)"
  GIT_DIR="$gd" GIT_WORK_TREE="$scratch/empty" git -c core.autocrlf=false -c core.eol=lf \
    checkout-index --all --prefix="$to/"
}

# Fails unless $2 holds exactly the regular files, symlinks and executable bits of HEAD in $1.
verify_upstream() {
  local dep="$1" repo="$2" dir="$3" listing="$scratch/ls" expected found
  git -C "$repo" ls-tree -r -z HEAD | tr '\0' '\n' > "$listing"
  awk -F'\t' '{ split($1, a, " "); if (a[2] == "blob" && a[1] != "120000") print $2 }' "$listing" > "$scratch/paths"
  awk -F'\t' '{ split($1, a, " "); if (a[2] == "blob" && a[1] != "120000") print a[3] }' "$listing" > "$scratch/want"
  (cd "$dir" && git hash-object --no-filters --stdin-paths) < "$scratch/paths" > "$scratch/have"
  if ! cmp -s "$scratch/want" "$scratch/have"; then
    echo "$dep: staged files differ from the commit; first differences (want vs have):" >&2
    paste "$scratch/paths" "$scratch/want" "$scratch/have" | awk -F'\t' '$2 != $3' | head -5 >&2
    exit 1
  fi
  expected="$(awk -F'\t' '{ split($1, a, " "); if (a[2] == "blob") n++ } END { print n + 0 }' "$listing")"
  found="$(find "$dir" \( -type f -o -type l \) | wc -l)"
  if [[ "$expected" != "$found" ]]; then
    echo "$dep: $found files staged, commit has $expected" >&2
    exit 1
  fi
  local mode path sha
  while IFS=$'\t' read -r meta path; do
    read -r mode _ sha <<< "$meta"
    if [[ "$mode" == 120000 ]]; then
      if [[ ! -L "$dir/$path" || "$(readlink "$dir/$path")" != "$(git -C "$repo" cat-file blob "$sha")" ]]; then
        echo "$dep: symlink not preserved: $path" >&2
        exit 1
      fi
    elif [[ "$mode" == 100755 && "$(uname -s)" == Linux && ! -x "$dir/$path" ]]; then
      echo "$dep: executable bit lost: $path" >&2
      exit 1
    fi
  done < <(awk -F'\t' '{ split($1, a, " "); if (a[2] == "blob" && (a[1] == "120000" || a[1] == "100755")) print }' "$listing")
  if [[ "$(uname -s)" != Linux ]]; then
    echo "note: $dep executable bits and symlinks cannot be checked on $(uname -s); package on Linux." >&2
  fi
}

{
  echo "AndroMiner engine source bundle"
  echo "Release: $tag"
  echo "AndroMiner commit: $(git -C "$root" rev-parse HEAD)"
  echo
  echo "Upstream trees (unmodified, at the commit that was built, written byte for byte):"
} > "$manifest"

gitlinks=""
for dep in xmrig xmrigcc xlarig libuv openssl; do
  if [[ ! -d "$src/$dep/.git" ]]; then
    echo "$dep source is missing from $src; run the engine builds first." >&2
    exit 1
  fi
  stage_upstream "$src/$dep" "$dest/upstream/$dep"
  verify_upstream "$dep" "$src/$dep" "$dest/upstream/$dep"
  printf '  %-8s %s  tree %s  %s files  %s\n' "$dep" "$(git -C "$src/$dep" rev-parse HEAD)" \
    "$(git -C "$src/$dep" rev-parse 'HEAD^{tree}')" \
    "$(git -C "$src/$dep" ls-tree -r HEAD | grep -c ' blob ')" \
    "$(git -C "$src/$dep" remote get-url origin 2>/dev/null || echo unknown-origin)" >> "$manifest"
  gitlinks+="$(git -C "$src/$dep" ls-tree -r HEAD | awk -v d="$dep" '$2 == "commit" { printf "  %s/%s %s\n", d, substr($0, index($0, "\t") + 1), $3 }')"$'\n'
done
gitlinks="$(printf '%s\n' "$gitlinks" | sed '/^$/d')"
if [[ -n "$gitlinks" ]]; then
  {
    echo
    echo "Submodule entries recorded by upstream but not part of the built source (empty directories here):"
    printf '%s\n' "$gitlinks"
  } >> "$manifest"
fi

# AndroMiner's own files: everything tracked or not yet committed (and not ignored) in these paths.
# public/licenses is stored as licenses/ in the bundle.
(cd "$root" && git ls-files -z --cached --others --exclude-standard -- \
    miner-builder .github/workflows android/app/build.gradle LICENSE THIRD_PARTY_NOTICES.md \
    public/licenses website/public/licenses) \
  | tar -C "$root" --null -T - --transform='s,^public/licenses/,licenses/,' -cf - \
  | tar -x -C "$dest"

{
  echo
  echo "Patches (apply with: git -C upstream/<engine> apply miner-builder/patches/<engine>/*.patch):"
  (cd "$dest/miner-builder/patches" && find . -name '*.patch' | sort | xargs sha256sum | sed 's/^/  /')
  if [[ $# -gt 0 ]]; then
    echo
    echo "Release files built from this source:"
    sha256sum "$@" | sed 's/^/  /'
  fi
  echo
  echo "SHA256SUMS.txt lists every other file in this bundle."
  echo "To rebuild: see miner-builder/README.md. build-xmrig-android.sh clones each upstream tree at"
  echo "the pinned tag, applies miner-builder/patches/<engine>/*.patch and builds with the Android NDK."
} >> "$manifest"

(cd "$dest" && find . -type f ! -name SHA256SUMS.txt -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > SHA256SUMS.txt)

mkdir -p "$(dirname "$out")"
tar -C "$stage" --sort=name --owner=0 --group=0 --numeric-owner \
  --mtime="@$(git -C "$root" log -1 --format=%ct)" -cf - "$name" | gzip -n > "$out"
echo "Wrote $out"
