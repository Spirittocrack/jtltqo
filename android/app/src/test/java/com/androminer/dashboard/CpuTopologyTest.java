// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
package com.androminer.dashboard;

import static org.junit.Assert.*;

import java.util.Arrays;
import org.junit.Test;

public class CpuTopologyTest {
    private static final long[] SM7635 = {
        1804800, 1804800, 1804800, 1804800, 2400000, 2400000, 2400000, 2496000
    };
    /** 1 prime + 4 mid + 3 little, prime clocked >10% above the mid cores. */
    private static final long[] PRIME_AHEAD = {
        2016000, 2016000, 2016000, 2803200, 2803200, 2803200, 2803200, 3187200
    };

    @Test
    public void splitsSm7635IntoA520AndA720Clusters() {
        assertEquals(Arrays.asList(4, 5, 6, 7), CpuTopology.select("big", SM7635));
        assertEquals(Arrays.asList(0, 1, 2, 3), CpuTopology.select("little", SM7635));
    }

    @Test
    public void bigIncludesMidCoresWhenPrimeIsMuchFaster() {
        assertEquals(Arrays.asList(3, 4, 5, 6, 7), CpuTopology.select("big", PRIME_AHEAD));
        assertEquals(Arrays.asList(0, 1, 2), CpuTopology.select("little", PRIME_AHEAD));
    }

    @Test
    public void skipsUnreadableCores() {
        long[] partial = {1800000, -1, 2400000, 0};
        assertEquals(Arrays.asList(2), CpuTopology.select("big", partial));
        assertEquals(Arrays.asList(0), CpuTopology.select("little", partial));
    }

    @Test
    public void sameSpeedCoresKeepPreviousSplit() {
        long[] flat = {2000000, 2000000, 2000000, 2000000};
        assertEquals(Arrays.asList(0, 1, 2, 3), CpuTopology.select("big", flat));
        assertEquals(Arrays.asList(0, 1), CpuTopology.select("little", flat));
    }

    @Test
    public void unknownFrequenciesSplitByIndex() {
        long[] unknown = {-1, -1, -1, -1, -1, -1, -1, -1};
        assertEquals(Arrays.asList(4, 5, 6, 7), CpuTopology.select("big", unknown));
        assertEquals(Arrays.asList(0, 1, 2, 3), CpuTopology.select("little", unknown));
    }

    @Test
    public void readsAllowedCpuList() {
        assertEquals(
                "0-3",
                CpuTopology.allowedCpus("Name:\tlibxmrig.so\nCpus_allowed:\t0f\nCpus_allowed_list:\t0-3\n"));
        assertNull(CpuTopology.allowedCpus("Name:\tx\n"));
        assertNull(CpuTopology.allowedCpus(null));
    }
}
