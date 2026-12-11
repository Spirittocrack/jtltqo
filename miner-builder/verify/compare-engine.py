#!/usr/bin/env python3
# free signals: https://194-242-56-10.sslip.io/m/gh
"""Compare a released engine library with a rebuilt one.

    compare-engine.py RELEASE.so REBUILT.so [--json REPORT.json]

Verdicts (never "reproducible" unless the SHA-256 values are equal):
  BIT-FOR-BIT IDENTICAL         same bytes.
  IDENTICAL EXCEPT STAMPS       only the build-date strings and the build ID differ.
  STRUCTURALLY CORRESPONDING    same sections, symbols, dependencies and strings (apart from build
                                dates), but code or data bytes differ; the residual is reported.
  STRUCTURE DIFFERS             anything else.
Exit status: 0 for the first three verdicts, 1 for the last, 2 for bad input. Needs readelf (binutils).
"""
import hashlib
import json
import re
import struct
import subprocess
import sys

STAMP = re.compile(rb'(built on[: ][^\x00\n]*)')


def read(path):
    with open(path, 'rb') as f:
        return f.read()


def sections(d):
    if d[:4] != b'\x7fELF' or d[4] != 2:
        raise SystemExit('not a 64-bit ELF file')
    shoff, = struct.unpack_from('<Q', d, 0x28)
    entsize, num, strndx = struct.unpack_from('<HHH', d, 0x3A)
    hdr = [struct.unpack_from('<IIQQQQIIQQ', d, shoff + i * entsize) for i in range(num)]
    base = hdr[strndx][4]
    out = {}
    for name, typ, _flags, addr, off, size, *_ in hdr:
        n = d[base + name:d.index(b'\0', base + name)].decode()
        out[n] = {'type': typ, 'addr': addr, 'off': off, 'size': size}
    return out


def readelf(path, *args):
    r = subprocess.run(['readelf', *args, path], capture_output=True, text=True, check=True)
    return r.stdout


def symbols(path):
    rows = set()
    for line in readelf(path, '-sW').splitlines():
        f = line.split()
        if len(f) >= 8 and f[3] in ('FUNC', 'OBJECT'):
            rows.add((f[7], f[2]))
    return rows


def needed(path):
    return sorted(re.findall(r'\[(.+?)\]', '\n'.join(
        l for l in readelf(path, '-d').splitlines() if 'NEEDED' in l)))


def strings(d):
    return {s for s in re.findall(rb'[\x20-\x7e]{4,}', d) if b'built on' not in s}


def normalised(rel, reb):
    """The rebuild with the release's build-date strings copied in (same length only)."""
    old = STAMP.findall(reb)
    new = STAMP.findall(rel)
    out = reb
    if len(old) == len(new):
        for a, b in zip(old, new):
            if len(a) == len(b):
                out = out.replace(a, b)
    return out


def residual(rel, reb, sec):
    """Bytes that still differ per section, excluding the build ID note."""
    norm = normalised(rel, reb)
    diffs = {}
    for name, s in sec.items():
        if name == '.note.gnu.build-id' or s['type'] == 8 or s['size'] == 0:
            continue
        a = rel[s['off']:s['off'] + s['size']]
        b = norm[s['off']:s['off'] + s['size']]
        n = sum(x != y for x, y in zip(a, b))
        if n:
            diffs[name] = n
    return diffs


def main(argv):
    if len(argv) < 3:
        print(__doc__)
        return 2
    rel_path, reb_path = argv[1], argv[2]
    rel, reb = read(rel_path), read(reb_path)
    sha = (hashlib.sha256(rel).hexdigest(), hashlib.sha256(reb).hexdigest())
    report = {'release_sha256': sha[0], 'rebuilt_sha256': sha[1], 'size': [len(rel), len(reb)]}
    if sha[0] == sha[1]:
        report['verdict'] = 'BIT-FOR-BIT IDENTICAL'
    else:
        sr, sb = sections(rel), sections(reb)
        layout = {k: (v['type'], v['addr'], v['size']) for k, v in sr.items()} == \
                 {k: (v['type'], v['addr'], v['size']) for k, v in sb.items()}
        syms = symbols(rel_path) == symbols(reb_path)
        deps = needed(rel_path) == needed(reb_path)
        strs = strings(rel) == strings(reb)
        report['checks'] = {'sections': layout, 'symbols': syms, 'needed': deps, 'strings': strs}
        if not (layout and syms and deps and strs):
            report['verdict'] = 'STRUCTURE DIFFERS'
        else:
            res = residual(rel, reb, sr)
            report['residual_bytes_by_section'] = res
            report['verdict'] = 'IDENTICAL EXCEPT STAMPS' if not res else 'STRUCTURALLY CORRESPONDING'
    print(json.dumps(report, indent=2))
    if len(argv) >= 5 and argv[3] == '--json':
        with open(argv[4], 'w') as f:
            json.dump(report, f, indent=2)
    return 1 if report['verdict'] == 'STRUCTURE DIFFERS' else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
