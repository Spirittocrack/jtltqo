#!/usr/bin/env bash
# 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
# Controlled arm64-v8a benchmark campaign on one attached phone. Every row lands in results/results.csv.
#
#   0. environment      core max frequencies, cpusets, THP, memory, busiest processes -> results/env.txt
#   1. thread scaling   1,2,3,4,6,8 threads, Android scheduler, ROUNDS interleaved rounds
#   2. core placement   big-only and little-only via taskset (how the app applies affinity), big-only
#                       and big+2 little via xmrig per-thread pinning (--cpu-affinity)
#   3. priority         best thread count with --cpu-priority=0, the app's default "low" (SCHED_IDLE)
#   4. builds           every build at the best thread count
#   5. sustained        10-minute windows: best thread count vs 4 threads on the scheduler
#
# usage: ADB=/path/to/adb [PHASES="1 2"] [ROUNDS=3] bash bench/campaign.sh
# Before starting: unplug the charger (use adb over Wi-Fi), close other apps, force-stop AndroMiner.
# The run stops, keeping every finished row, when the phone disconnects, is plugged in or charging
# (unless ALLOW_CHARGING=1), drops below MIN_BATT percent, or the battery reaches MAX_TEMP (0.1 C
# units, default 44.0 C, the app's highest preset). bench.sh enforces the same limits during each run.
# Only rows with quality "ok" are used to pick a thread count, and a count needs at least two of them.
# Without that the later phases stop instead of guessing; BEST_THREADS=N overrides deliberately.
set -uo pipefail
export MSYS_NO_PATHCONV=1
DIR="$(cd "$(dirname "$0")" && pwd)"
ADB="${ADB:-adb}"
MIN_BATT="${MIN_BATT:-30}"
MAX_TEMP="${MAX_TEMP:-440}"
export MIN_BATT MAX_TEMP
ROUNDS="${ROUNDS:-3}"
PHASES="${PHASES:-0 1 2 3 4 5}"
export COOL_MAX="${COOL_MAX:-400}"
BUILDS="$DIR/../variants"
RELEASE="$BUILDS/release/libxmrig.so"
ORIGINAL="$DIR/../baseline/libxmrig-original.so"
OUT="$DIR/results"; mkdir -p "$OUT"
CSV="$OUT/results.csv"

guard() {
  local state level temp status plugged
  state="$("$ADB" get-state 2>/dev/null | tr -d '\r')"
  [[ "$state" == device ]] || { echo "STOP: device not connected" >&2; return 1; }
  read -r level temp status plugged < <("$ADB" shell dumpsys battery | tr -d '\r' |
    awk '/^  level:/ {l=$2} /^  temperature:/ {t=$2} /^  status:/ {s=$2} /powered: true/ {p=1}
      END {print (l==""?"-":l), (t==""?"-":t), (s==""?"-":s), (p?1:0)}')
  [[ "$level" =~ ^[0-9]+$ && "$temp" =~ ^-?[0-9]+$ ]] || { echo "STOP: battery level or temperature unreadable" >&2; return 1; }
  (( level >= MIN_BATT )) || { echo "STOP: battery ${level}% < ${MIN_BATT}%" >&2; return 1; }
  (( temp <= MAX_TEMP )) || { echo "STOP: battery temperature $temp > $MAX_TEMP" >&2; return 1; }
  [[ "${ALLOW_CHARGING:-0}" == 1 || ( "$plugged" == 0 && "$status" != 2 && "$status" != 5 ) ]] ||
    { echo "STOP: phone is plugged in or charging; power numbers would be meaningless (ALLOW_CHARGING=1 overrides)" >&2; return 1; }
}

run() { guard || exit 3; bash "$DIR/bench.sh" "$@" || echo "run failed: $*" >&2; }
want() { [[ " $PHASES " == *" $1 "* ]]; }

# Highest mean median among thread counts with at least two "ok" rows whose label starts with $1.
best_threads() {
  [[ -f "$CSV" ]] || return 0
  awk -F, -v p="$1" 'index($1, p) == 1 && $9 == "ok" {s[$2]+=$7; n[$2]++}
    END {for (t in s) if (n[t] >= 2 && s[t]/n[t] > m) {m=s[t]/n[t]; b=t}; print b}' "$CSV"
}

guard || exit 3
# Clusters from cpuinfo_max_freq: little = slowest cluster, big = every faster core (same rule as
# the app's CpuTopology). Masks are hex without 0x, as taskset takes them.
# One line per CPU directory ("x" for an offline core, which then joins neither mask).
MAXF="$("$ADB" shell 'for c in /sys/devices/system/cpu/cpu[0-9]*; do cat $c/cpufreq/cpuinfo_max_freq 2>/dev/null || echo x; done' | tr -d '\r')"
grep -q x <<<"$MAXF" && echo "WARNING: a core was offline or unreadable; rerun when all cores are online" >&2
read -r BIG LITTLE MIXED NBIG NLITTLE <<<"$(echo "$MAXF" | awk '{f[NR-1]=$1} $1 ~ /^[0-9]+$/ {if (min=="" || $1+0<min) min=$1+0; if ($1+0>max) max=$1+0}
  END {for (i=0; i<NR; i++) if (f[i] !~ /^[0-9]+$/) continue; else if (f[i]==min && max>min) {l+=2^i; nl++; if (nl<=2) l2+=2^i} else {b+=2^i; nb++}
       printf "%x %x %x %d %d", b, l, b+l2, nb, nl}')"
echo "== topology: big mask $BIG ($NBIG cores), little mask $LITTLE ($NLITTLE cores), mixed $MIXED"

if want 0; then
  {
    echo "# max frequency per core (kHz)"; echo "$MAXF"
    echo "# cpusets (an app's miner inherits its app's set; taskset cannot widen it)"
    "$ADB" shell 'for d in /dev/cpuset/*/; do [ -f $d/cpus ] && echo "$d $(cat $d/cpus)"; done' | tr -d '\r'
    echo "# transparent huge pages"; "$ADB" shell cat /sys/kernel/mm/transparent_hugepage/enabled 2>&1 | tr -d '\r'
    echo "# memory"; "$ADB" shell grep -E 'MemTotal|MemAvailable|HugePages_Total' /proc/meminfo | tr -d '\r'
    echo "# busiest processes before the campaign"; "$ADB" shell top -b -n 1 -m 10 | tr -d '\r'
  } >"$OUT/env.txt"
  echo "== environment written to $OUT/env.txt"
fi

if want 1; then
  echo "== phase 1: thread scaling, $ROUNDS rounds"
  for round in $(seq 1 "$ROUNDS"); do
    for t in 1 2 3 4 6 8; do run "scale-r$round" "$RELEASE" "$t" 120 40; done
  done
fi

if want 2; then
  echo "== phase 2: core placement, $ROUNDS rounds"
  for round in $(seq 1 "$ROUNDS"); do
    TASKSET="$BIG" run "set-big-r$round" "$RELEASE" "$NBIG" 120 40
    TASKSET="$BIG" run "set-big-r$round" "$RELEASE" 2 120 40
    if (( NLITTLE > 0 )); then
      TASKSET="$LITTLE" run "set-little-r$round" "$RELEASE" "$NLITTLE" 120 40
      TASKSET="$LITTLE" run "set-little-r$round" "$RELEASE" 2 120 40
      run "pin-mixed-r$round" "$RELEASE" $(( NBIG + 2 )) 120 40 -- --cpu-affinity=0x$MIXED
    fi
    run "pin-big-r$round" "$RELEASE" "$NBIG" 120 40 -- --cpu-affinity=0x$BIG
  done
fi

N="${BEST_THREADS:-$(best_threads scale-)}"
if [[ -z "$N" ]]; then
  if want 3 || want 4 || want 5; then
    echo "STOP: no thread count has two stable phase-1 rows yet; run phase 1 first (or set BEST_THREADS)" >&2
    exit 4
  fi
else
  echo "== best scheduler thread count: $N"
fi

if want 3; then
  echo "== phase 3: priority at $N threads, $ROUNDS rounds"
  for round in $(seq 1 "$ROUNDS"); do
    run "prio-default-r$round" "$RELEASE" "$N" 120 40
    run "prio-idle-r$round" "$RELEASE" "$N" 120 40 -- --cpu-priority=0
  done
fi

if want 4; then
  echo "== phase 4: builds at $N threads, $ROUNDS rounds"
  for round in $(seq 1 "$ROUNDS"); do
    run "cmp-original-r$round" "$ORIGINAL" "$N" 120 40
    for v in release O2 thinlto thinlto-O2 tune-a76; do
      run "cmp-$v-r$round" "$BUILDS/$v/libxmrig.so" "$N" 120 40
    done
  done
fi

if want 5; then
  echo "== phase 5: sustained 10-minute windows"
  for round in 1 2; do
    run "sustain-best-r$round" "$RELEASE" "$N" 600 60
    run "sustain-t4-r$round" "$RELEASE" 4 600 60
  done
fi
echo "== campaign finished"
