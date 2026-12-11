#!/usr/bin/env bash
# 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
# Reproducible on-device RandomX benchmark for an XMRig Android executable.
#
# usage: bench.sh LABEL LOCAL_BINARY THREADS [WINDOW_S=120] [WARM_S=40] [-- extra xmrig args]
#
# Works for arm64-v8a and armeabi-v7a binaries (the device ABI must match the binary). The 32-bit app
# runs RandomX in light mode, so benchmark armeabi-v7a with `-- --randomx-mode=light`; init_ms is then
# 0 because there is no dataset to build.
#
# Every invocation appends exactly one row to results/results.csv, failures included (quality
# "failed" plus a note). A value that could not be read is left blank, never written as 0. The
# miner runs offline (`--bench`, fixed seed, no pool); RandomX mode, huge pages and every other
# setting are XMRig defaults unless passed after `--`, and those extra arguments are recorded.
#
# Safety: the miner runs outside the app, so the app's protections do not apply to it. This script
# stops it, and marks the row, when the battery passes MAX_TEMP (0.1 C), Android reports severe
# thermal status (>= 3, the same rule as MiningSafety), the battery drops below MIN_BATT percent, or
# the script exits for any reason. It only reads sysfs; it never changes governors or limits.
#
# Columns that need explaining:
#   quality        ok | unstable (10 s samples vary > 10%) | short (fewer samples than the window
#                  holds) | contended (other load > IDLE_MAX cores) | warm (cooldown timed out) |
#                  charging (plugged in or charging at start or end) | thermal_stop | battery_stop |
#                  failed. Only "ok" rows may be compared.
#   cpu_cores      busy cores used by the miner = (utime+stime delta) / window
#   idle_busy_cores    busy cores in the 5 s before launch
#   other_load_cores   busy cores in the window minus the miner's own (includes this script's sampling)
#   allowed_cpus   Cpus_allowed_list of the miner: what the kernel lets it use (cpuset AND taskset)
#   thread_cpu_samples  where the miner's running threads were, "cpu:count", sampled every 5 s
#   freqs_*_khz    per core; avg and min of scaling_cur_freq over the window, max is cpuinfo_max_freq
#   charge_uah / watts_coarse   battery charge-counter delta (uAh) and power from it. The counter moves
#                  in coarse steps (~27 mAh on SM7635), so only windows >= 10 min are trustworthy.
#   watts_sampled  mean |current_now| (uA) x voltage_now (uV) / 1e12, sampled every 5 s
#   power_ratio    watts_sampled / watts_coarse. Near 1 on long windows when the units are right;
#                  ~0.001 means current_now is in mA (multiply watts_sampled by 1000), ~1000 means nA.
#
# TASKSET=<hex mask> launches the miner under `taskset`, the way the app applies core affinity
# (xmrig's own --cpu-affinity instead pins each thread to one core).
set -euo pipefail
export MSYS_NO_PATHCONV=1

LABEL="${1:?label}"; BIN="${2:?local binary}"; THREADS="${3:?threads}"
WINDOW="${4:-120}"; WARM="${5:-40}"
shift $(( $# < 5 ? $# : 5 )) || true
[[ "${1:-}" == "--" ]] && shift
EXTRA=("$@")

ADB="${ADB:-adb}"
COOL_MAX="${COOL_MAX:-340}"   # battery temperature in 0.1 C before a run may start
COOL_WAIT="${COOL_WAIT:-900}" # seconds to wait for COOL_MAX before marking the row "warm"
MAX_TEMP="${MAX_TEMP:-440}"   # 44.0 C: the app's highest preset limit (performance profile)
MIN_BATT="${MIN_BATT:-30}"
IDLE_MAX="${IDLE_MAX:-0.30}"  # busy cores tolerated from other processes
TASKSET="${TASKSET:-}"
# Hashes before XMRig ends the bench by itself; large so no window ends early.
BENCH_SIZE="${BENCH_SIZE:-10M}"
DIR="$(cd "$(dirname "$0")" && pwd)"
OUT="$DIR/results"; mkdir -p "$OUT"
CSV="$OUT/results.csv"
REMOTE=/data/local/tmp
NAME="xmrig_$LABEL"
BASE="$OUT/$LABEL-t$THREADS"
HEADER="label,threads,window_s,init_ms,hashrate_avg,hashrate_sd,hashrate_median,cv_pct,quality,note,samples,rss_mb,cpu_cores,idle_busy_cores,other_load_cores,per_core_util_pct,freqs_avg_khz,freqs_min_khz,freqs_max_khz,allowed_cpus,thread_cpu_samples,taskset,extra_args,temp_launch,temp_start,temp_end,temp_peak,thermal_status_max,batt_level_start,batt_level_end,plugged,charging_status,charge_uah,watts_coarse,h_per_w_coarse,watts_sampled,h_per_w_sampled,power_ratio,device_abi,soc,binary_sha12"
if [[ -f "$CSV" && "$(head -n 1 "$CSV")" != "$HEADER" ]]; then
  echo "$CSV has a different column layout; move it aside before benchmarking" >&2; exit 2
fi

# Every column starts blank; a value is only filled in once it was actually read.
ELAPSED=""; INIT_MS=""; H_MEAN=""; H_SD=""; H_MED=""; H_CV=""; QUALITY=""; NOTE=""; NSAMP=""
RSS_MB=""; CORES=""; IDLE_BUSY=""; OTHER_LOAD=""; UTIL=""; FREQS=""; FMIN=""; MAXF=""; ALLOWED=""
PLACE=""; T0=""; T1=""; T2=""; TPEAK=""; THMAX=""; L0=""; L2=""; PLUGGED=""; STATUS=""; DQ=""
WATTS=""; HPJ=""; WATTS_S=""; HPW_S=""; RATIO=""; DEV_ABI=""; DEV_SOC=""; PID=""; EMITTED=""
EXTRA_TXT="$(echo "${EXTRA[*]:-}" | tr ',' ' ')"
BIN_SHA="$(sha256sum "$BIN" | cut -c1-12)"

emit() {
  [[ -n "$EMITTED" ]] && return; EMITTED=1
  [[ -f "$CSV" ]] || echo "$HEADER" >"$CSV"
  echo "$LABEL,$THREADS,$ELAPSED,$INIT_MS,$H_MEAN,$H_SD,$H_MED,$H_CV,$QUALITY,$NOTE,$NSAMP,$RSS_MB,$CORES,$IDLE_BUSY,$OTHER_LOAD,$UTIL,$FREQS,$FMIN,$MAXF,$ALLOWED,$PLACE,$TASKSET,$EXTRA_TXT,$T0,$T1,$T2,$TPEAK,$THMAX,$L0,$L2,$PLUGGED,$STATUS,$DQ,$WATTS,$HPJ,$WATTS_S,$HPW_S,$RATIO,$DEV_ABI,$DEV_SOC,$BIN_SHA" | tee -a "$CSV"
}
# Any exit, planned or not: stop the miner and record the attempt.
on_exit() {
  local code=$?
  "$ADB" shell "killall $NAME" >/dev/null 2>&1 || true
  if [[ -z "$EMITTED" ]]; then
    QUALITY=failed; NOTE="${NOTE:-script exited with status $code}"; emit >/dev/null
  fi
}
trap on_exit EXIT
fail() { QUALITY=failed; NOTE="$1"; echo "$1" >&2; exit 1; }
num() { [[ "$1" =~ ^-?[0-9]+(\.[0-9]+)?$ ]]; }

# Charge counter (uAh), voltage (mV), temperature (0.1 C), level (%), status, plugged (any source).
batt() { "$ADB" shell dumpsys battery | tr -d '\r' | awk '
  /Charge counter:/ {c=$3} /^  voltage:/ {v=$2} /^  temperature:/ {t=$2} /^  level:/ {l=$2} /^  status:/ {s=$2}
  /powered: true/ {p=1}
  END {print (c==""?"-":c), (v==""?"-":v), (t==""?"-":t), (l==""?"-":l), (s==""?"-":s), (p?1:0)}'; }
blank() { [[ "$1" == "-" ]] && echo "" || echo "$1"; }
cpustat() { "$ADB" shell "grep '^cpu[0-9]' /proc/stat" | tr -d '\r'; }
# Busy cores between two /proc/stat snapshots (10 counters per line): busy delta / total delta x cores.
busy_cores() { paste -d' ' <(echo "$1") <(echo "$2") | awk '{
  b+=($13+$14+$15+$18+$19)-($2+$3+$4+$7+$8); t+=($13+$14+$15+$16+$17+$18+$19)-($2+$3+$4+$5+$6+$7+$8); n++}
  END {if (t>0) printf "%.2f", n*b/t}'; }
# One value per CPU directory, "x" when a core is offline or unreadable, so columns never shift.
percpu() { "$ADB" shell "for c in /sys/devices/system/cpu/cpu[0-9]*; do cat \$c/cpufreq/$1 2>/dev/null || echo x; done" | tr -d '\r' | paste -sd ';'; }

# Windows adb needs native paths (MSYS_NO_PATHCONV stops Git Bash converting them).
NATIVE_BIN="$BIN"; command -v cygpath >/dev/null 2>&1 && NATIVE_BIN="$(cygpath -m "$BIN")"
"$ADB" push "$NATIVE_BIN" "$REMOTE/$NAME" >/dev/null || fail "adb push failed"
"$ADB" shell "chmod 755 $REMOTE/$NAME"

# Cool down so every run starts from a comparable thermal state. An unreadable temperature never
# counts as cool.
COOLED=""
for _ in $(seq 1 $(( COOL_WAIT / 5 ))); do
  read -r _ _ T _ _ _ <<<"$(batt)"
  if num "$T" && (( T <= COOL_MAX )); then COOLED=1; break; fi
  sleep 5
done
read -r C0 V0 T0 L0 STATUS P0 <<<"$(batt)"
T0="$(blank "$T0")"; L0="$(blank "$L0")"; STATUS="$(blank "$STATUS")"
num "$L0" && (( L0 < MIN_BATT )) && { QUALITY=battery_stop; NOTE="battery ${L0}% below MIN_BATT before launch"; emit; exit 3; }
S0="$(cpustat)"; sleep 5; IDLE_BUSY="$(busy_cores "$S0" "$(cpustat)")"
MAXF="$(percpu cpuinfo_max_freq)"
LAUNCH="./$NAME"; [[ -n "$TASKSET" ]] && LAUNCH="taskset $TASKSET ./$NAME"

"$ADB" shell "cd $REMOTE && rm -f $NAME.log && (nohup $LAUNCH --bench=$BENCH_SIZE --threads=$THREADS \
  --print-time=10 --no-color --donate-level=0 --log-file=$REMOTE/$NAME.log ${EXTRA[*]:-} </dev/null >/dev/null 2>&1 &)"

for _ in $(seq 1 120); do
  INIT_MS="$("$ADB" shell "sed -n 's/.*dataset ready (\([0-9]*\) ms).*/\1/p' $REMOTE/$NAME.log" | tr -d '\r')"
  [[ -n "$INIT_MS" ]] && break
  # Light mode never builds a dataset; the CPU backend's READY line marks the threads as running.
  if [[ "${EXTRA[*]:-}" == *--randomx-mode=light* ]] &&
     "$ADB" shell "grep -q 'READY threads' $REMOTE/$NAME.log" 2>/dev/null; then INIT_MS=0; break; fi
  "$ADB" shell "pidof $NAME" >/dev/null 2>&1 || fail "miner exited before it became ready"
  sleep 3
done
[[ -n "$INIT_MS" ]] || fail "miner never became ready"

PID="$("$ADB" shell "pidof $NAME" | tr -d '\r' | awk '{print $1}')"
[[ -n "$PID" ]] || fail "miner process not found after start"
sleep "$WARM"
read -r C1 V1 T1 _ _ _ <<<"$(batt)"; T1="$(blank "$T1")"
TICKS1="$("$ADB" shell "awk '{print \$14+\$15}' /proc/$PID/stat" | tr -d '\r')"
ALLOWED="$("$ADB" shell "sed -n 's/^Cpus_allowed_list:[[:space:]]*//p' /proc/$PID/status" | tr -d '\r' | tr ',' ' ')"
STAT1="$(cpustat)"
START="$(date +%s)"
SAMPLES_FILE="$BASE.samples"; : >"$SAMPLES_FILE"
TOP_DONE=""; STOP=""
# One line per 5 s, key=value pairs: per-core frequencies, battery current/voltage/temperature/level,
# Android thermal status, whether the miner is alive, and the CPU each running miner thread is on
# (field 39 of /proc/PID/task/TID/stat, counted from field 3 once "pid (comm) " is stripped).
SNIP='P=/sys/class/power_supply/battery
f=; for c in /sys/devices/system/cpu/cpu[0-9]*; do v=$(cat $c/cpufreq/scaling_cur_freq 2>/dev/null); f="$f${f:+;}${v:-x}"; done
r=; for t in /proc/@PID@/task/*/stat; do s=$(cat $t 2>/dev/null) || continue; s=${s##*") "}; set -- $s; [ "$1" = R ] && r="$r${r:+ }${37}"; done
th=$(dumpsys thermalservice 2>/dev/null | sed -n "s/^Thermal Status: \([0-9]*\).*/\1/p" | head -n 1)
a=0; [ -d /proc/@PID@ ] && a=1
tp=$(cat $P/temp 2>/dev/null) || tp=$(dumpsys battery | sed -n "s/^  temperature: //p")
echo "freqs=$f,cur=$(cat $P/current_now 2>/dev/null || echo x),volt=$(cat $P/voltage_now 2>/dev/null || echo x),temp=${tp:-x},level=$(cat $P/capacity 2>/dev/null || echo x),thermal=${th:-x},alive=$a,run=$r"'
SNIP="${SNIP//@PID@/$PID}"; SNIP="${SNIP//$'\n'/; }"
while (( $(date +%s) - START < WINDOW )); do
  LINE="$("$ADB" shell "$SNIP" | tr -d '\r')"; echo "$LINE" >>"$SAMPLES_FILE"
  read -r A TS LS THS <<<"$(echo "$LINE" | awk -F, '{for (i=1; i<=NF; i++) {split($i, kv, "="); v[kv[1]]=kv[2]}}
    END {print v["alive"], v["temp"], v["level"], v["thermal"]}')"
  if [[ "$A" != 1 ]]; then STOP=died; break; fi
  # Same rule as MiningSafety: no temperature reading means no mining.
  if ! num "$TS"; then STOP=thermal_stop; NOTE="battery temperature unreadable during the run"; break; fi
  if (( TS > MAX_TEMP )); then STOP=thermal_stop; NOTE="battery ${TS} > MAX_TEMP ${MAX_TEMP}"; break; fi
  if num "$THS" && (( THS >= 3 )); then STOP=thermal_stop; NOTE="Android thermal status $THS (severe)"; break; fi
  if num "$LS" && (( LS < MIN_BATT )); then STOP=battery_stop; NOTE="battery ${LS}% below MIN_BATT"; break; fi
  if [[ -z "$TOP_DONE" ]] && (( $(date +%s) - START >= WINDOW / 2 )); then
    "$ADB" shell top -b -n 1 -m 8 | tr -d '\r' >"$BASE.top"; TOP_DONE=1
  fi
  sleep 5
done
read -r C2 V2 T2 L2 STATUS2 P2 <<<"$(batt)"; T2="$(blank "$T2")"; L2="$(blank "$L2")"
TICKS2="$("$ADB" shell "awk '{print \$14+\$15}' /proc/$PID/stat 2>/dev/null" | tr -d '\r' || true)"
STAT2="$(cpustat)"
ELAPSED=$(( $(date +%s) - START ))
RSS_KB="$("$ADB" shell "awk '/VmHWM/ {print \$2}' /proc/$PID/status 2>/dev/null" | tr -d '\r' || true)"
"$ADB" shell "killall $NAME" >/dev/null 2>&1 || true
# Windows adb needs a native path (MSYS_NO_PATHCONV stops Git Bash converting it).
NATIVE_OUT="$OUT"; command -v cygpath >/dev/null 2>&1 && NATIVE_OUT="$(cygpath -m "$OUT")"
"$ADB" pull "$REMOTE/$NAME.log" "$NATIVE_OUT/$LABEL-t$THREADS.log" >/dev/null || NOTE="${NOTE:+$NOTE; }miner log not pulled"

# Per-core avg and min frequency, peak temperature, worst thermal status, thread placement and mean
# sampled power. Non-numeric readings are skipped; a quantity with no readings stays blank.
read -r FREQS FMIN TPEAK THMAX PLACE_RAW WATTS_S <<<"$(awk -F, '{
  for (i=1; i<=NF; i++) {split($i, kv, "="); v[kv[1]]=kv[2]}
  nc=split(v["freqs"], f, ";")
  for (c=1; c<=nc; c++) if (f[c] ~ /^[0-9]+$/) {s[c]+=f[c]; n[c]++; if (!(c in lo) || f[c]<lo[c]) lo[c]=f[c]}
  if (v["temp"] ~ /^-?[0-9]+$/ && (tp=="" || v["temp"]>tp)) tp=v["temp"]
  if (v["thermal"] ~ /^[0-9]+$/ && (th=="" || v["thermal"]>th)) th=v["thermal"]
  m=split(v["run"], r, " "); for (j=1; j<=m; j++) if (r[j] ~ /^[0-9]+$/) place[r[j]]++
  i=v["cur"]; if (i ~ /^-?[0-9]+$/ && v["volt"] ~ /^[0-9]+$/) {if (i<0) i=-i; w+=i*v["volt"]/1e12; wn++}}
  END {
    for (c=1; c<=nc; c++) {a=a (c>1?";":"") (n[c] ? sprintf("%.0f", s[c]/n[c]) : "x"); b=b (c>1?";":"") (n[c] ? lo[c] : "x")}
    for (p in place) pl=pl (pl==""?"":"|") p ":" place[p]
    printf "%s %s %s %s %s %s\n", (a==""?"-":a), (b==""?"-":b), (tp==""?"-":tp), (th==""?"-":th), (pl==""?"-":pl), (wn ? sprintf("%.2f", w/wn) : "-")}' "$SAMPLES_FILE")"
FREQS="$(blank "$FREQS")"; FMIN="$(blank "$FMIN")"; TPEAK="$(blank "$TPEAK")"; THMAX="$(blank "$THMAX")"
WATTS_S="$(blank "$WATTS_S")"; PLACE="$(blank "$PLACE_RAW" | tr '|' ' ')"
TOTAL_BUSY="$(busy_cores "$STAT1" "$STAT2")"
# Per-core busy % over the window: (user+nice+system+irq+softirq) delta / total delta.
UTIL="$(paste -d' ' <(echo "$STAT1") <(echo "$STAT2") | awk '{
  b1=$2+$3+$4+$7+$8; t1=b1+$5+$6; b2=$13+$14+$15+$18+$19; t2=b2+$16+$17;
  printf "%s%s", (NR>1 ? ";" : ""), (t2>t1 ? sprintf("%.0f", 100*(b2-b1)/(t2-t1)) : "x")}')"
num "${RSS_KB:-}" && RSS_MB=$(( RSS_KB / 1024 ))
if num "$TICKS1" && num "${TICKS2:-}" && (( ELAPSED > 0 )); then
  CORES="$(awk -v a="$TICKS1" -v b="$TICKS2" -v w="$ELAPSED" 'BEGIN {printf "%.2f", (b-a)/100/w}')"
fi
num "${TOTAL_BUSY:-}" && num "$CORES" &&
  OTHER_LOAD="$(awk -v t="$TOTAL_BUSY" -v m="$CORES" 'BEGIN {o=t-m; printf "%.2f", (o>0 ? o : 0)}')"

# Mean, standard deviation, median and coefficient of variation of the 10 s samples in the window.
EXPECTED=$(( WINDOW / 10 ))
HASH="$(sed -n 's/.*speed 10s\/60s\/15m \([0-9.]*\) .*/\1/p' "$BASE.log" 2>/dev/null | tail -n "$EXPECTED" | sort -n |
  awk '{v[NR]=$1; s+=$1; ss+=$1*$1} END {n=NR; if (!n) {print "- - - - 0"; exit}
    m=s/n; sd=sqrt(ss/n-m*m); med=(n%2 ? v[(n+1)/2] : (v[n/2]+v[n/2+1])/2)
    printf "%.2f %.2f %.2f %.1f %d", m, sd, med, (m>0 ? 100*sd/m : 0), n}')"
read -r H_MEAN H_SD H_MED H_CV NSAMP <<<"$HASH"
H_MEAN="$(blank "$H_MEAN")"; H_SD="$(blank "$H_SD")"; H_MED="$(blank "$H_MED")"; H_CV="$(blank "$H_CV")"

# Coarse power from the charge counter (uAh) and dumpsys voltage (mV); blank when the counter is
# unreadable or did not move.
C1="$(blank "$C1")"; C2="$(blank "$C2")"; V1="$(blank "$V1")"; V2="$(blank "$V2")"
if num "$C1" && num "$C2" && num "$V1" && num "$V2" && (( ELAPSED > 0 )); then
  DQ=$(( C1 - C2 ))
  if (( DQ > 0 )); then
    read -r WATTS HPJ <<<"$(awk -v dq="$DQ" -v v1="$V1" -v v2="$V2" -v w="$ELAPSED" -v h="${H_MEAN:-0}" '
      BEGIN {v=(v1+v2)/2/1000; p=dq*3.6e-3*v/w; printf "%.2f %s", p, (h>0 ? sprintf("%.2f", h/p) : "-")}')"
    HPJ="$(blank "$HPJ")"
  else
    NOTE="${NOTE:+$NOTE; }charge counter did not drop (dQ=$DQ uAh)"
  fi
fi
num "${WATTS_S:-}" && num "${H_MEAN:-}" && HPW_S="$(awk -v h="$H_MEAN" -v w="$WATTS_S" 'BEGIN {if (w>0) printf "%.2f", h/w}')"
num "${WATTS_S:-}" && num "${WATTS:-}" && RATIO="$(awk -v s="$WATTS_S" -v c="$WATTS" 'BEGIN {if (c>0) printf "%.3f", s/c}')"

PLUGGED=$(( P0 || P2 ))
DEV_ABI="$("$ADB" shell getprop ro.product.cpu.abi | tr -d '\r')"
DEV_SOC="$("$ADB" shell 'getprop ro.soc.model; getprop ro.board.platform' | tr -d '\r' | paste -sd/ | tr ',' ' ')"

# Quality, worst condition first. Only "ok" rows may be compared or used to pick a winner.
if [[ "$STOP" == died ]]; then QUALITY=failed; NOTE="${NOTE:+$NOTE; }miner exited during the window"
elif [[ -n "$STOP" ]]; then QUALITY="$STOP"
elif [[ "$PLUGGED" == 1 || "$STATUS" == 2 || "$STATUS" == 5 || "${STATUS2:-}" == 2 || "${STATUS2:-}" == 5 ]]; then QUALITY=charging
elif [[ -z "$COOLED" ]]; then QUALITY=warm; NOTE="did not reach COOL_MAX $COOL_MAX within ${COOL_WAIT}s"
elif ! num "${IDLE_BUSY:-}" || ! num "${OTHER_LOAD:-}"; then QUALITY=contended; NOTE="CPU load unreadable"
elif awk -v i="$IDLE_BUSY" -v o="$OTHER_LOAD" -v m="$IDLE_MAX" 'BEGIN {exit !(i>m || o>m)}'; then QUALITY=contended
elif (( NSAMP < EXPECTED - 1 )); then QUALITY=short; NOTE="$NSAMP of $EXPECTED hashrate samples"
elif awk -v cv="$H_CV" 'BEGIN {exit !(cv>10)}'; then QUALITY=unstable
else QUALITY=ok; fi
emit
