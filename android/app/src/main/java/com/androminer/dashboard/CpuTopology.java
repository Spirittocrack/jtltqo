package com.androminer.dashboard;

import java.util.ArrayList;
import java.util.List;

/** Splits CPUs into efficiency and performance cores from their maximum frequencies. */
final class CpuTopology {
    private CpuTopology() {}

    /**
     * "little" is the slowest cluster, "big" every faster core (prime and mid cores alike). A ratio
     * of the fastest core would leave only the prime core on 1+3+4 SoCs whose prime is clocked well
     * above its siblings. maxKhz entries of 0 or less are unknown; when none are known the CPU list
     * is split in half by index.
     */
    static List<Integer> select(String affinity, long[] maxKhz) {
        long slowest = Long.MAX_VALUE;
        long fastest = 0;
        for (long khz : maxKhz) {
            if (khz <= 0) continue;
            slowest = Math.min(slowest, khz);
            fastest = Math.max(fastest, khz);
        }
        boolean wantLittle = "little".equals(affinity);
        List<Integer> selected = new ArrayList<>();
        // Same speed everywhere: every known core counts as big; little falls back to the index split.
        if (fastest > slowest || (fastest > 0 && !wantLittle)) {
            for (int cpu = 0; cpu < maxKhz.length; cpu += 1) {
                if (maxKhz[cpu] <= 0) continue;
                boolean little = fastest > slowest && maxKhz[cpu] == slowest;
                if (little == wantLittle) selected.add(cpu);
            }
            return selected;
        }
        int split = Math.max(1, maxKhz.length / 2);
        for (int cpu = 0; cpu < maxKhz.length; cpu += 1)
            if ((cpu < split) == "little".equals(affinity)) selected.add(cpu);
        return selected;
    }

    /** The "Cpus_allowed_list" value of a /proc/PID/status text, or null when absent. */
    static String allowedCpus(String procStatus) {
        if (procStatus == null) return null;
        for (String line : procStatus.split("\n"))
            if (line.startsWith("Cpus_allowed_list:"))
                return line.substring("Cpus_allowed_list:".length()).trim();
        return null;
    }
}
