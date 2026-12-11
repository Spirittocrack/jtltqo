<script setup lang="ts">
import { formatSensor } from '../utils/miningTelemetry';
import { computed } from 'vue';
import MaterialIcon from '../components/MaterialIcon.vue';
import type { DeviceTelemetry } from '../types/mining';
import { useNativeMinerInfo } from '../composables/useNativeMinerInfo';
import { t } from '../i18n';

interface SystemCheckViewProps {
  device: DeviceTelemetry;
}

interface CheckItem {
  label: string;
  value: string;
  status: 'pass' | 'warn' | 'fail' | 'unknown';
  detail: string;
  icon: string;
}

const props = defineProps<SystemCheckViewProps>();

const emit = defineEmits<{
  continue: [];
}>();

const isAndroidLike = computed(() =>
  ['android', 'web'].includes(props.device.platform.toLowerCase())
);

const memoryLabel = computed(() =>
  props.device.deviceMemoryGb === null ? t('common.unknown') : `${props.device.deviceMemoryGb} GB`
);

const thermalLabel = computed(() =>
  props.device.temperatureC === null
    ? t(`thermalStatus.${props.device.thermalStatus}`)
    : `${Math.round(props.device.temperatureC)} °C`
);

const checkItems = computed<CheckItem[]>(() => [
  {
    label: t('check.platform'),
    value:
      props.device.platform === 'web'
        ? t('check.browserPreview')
        : `${props.device.operatingSystem || props.device.platform} ${props.device.osVersion}`,
    status: isAndroidLike.value ? (props.device.platform === 'web' ? 'warn' : 'pass') : 'fail',
    detail:
      props.device.platform === 'web'
        ? t('check.platformWeb')
        : isAndroidLike.value
          ? t('check.platformOk')
          : t('check.platformBad'),
    icon: 'android'
  },
  {
    label: t('check.threads'),
    value: t('check.threadsDetected', { count: props.device.cpuThreads }),
    status:
      props.device.cpuThreads >= 6
        ? 'pass'
        : props.device.cpuThreads >= 4
          ? 'warn'
          : props.device.cpuThreads >= 2
            ? 'warn'
            : 'fail',
    detail:
      props.device.cpuThreads >= 6
        ? t('check.threadsGood')
        : props.device.cpuThreads >= 2
          ? t('check.threadsLow')
          : t('check.threadsBad'),
    icon: 'memory'
  },
  {
    label: t('check.memory'),
    value: memoryLabel.value,
    status:
      props.device.deviceMemoryGb === null
        ? 'unknown'
        : props.device.deviceMemoryGb >= 4
          ? 'pass'
          : props.device.deviceMemoryGb >= 2
            ? 'warn'
            : 'fail',
    detail:
      props.device.deviceMemoryGb === null
        ? t('check.memoryUnknown')
        : props.device.deviceMemoryGb >= 4
          ? t('check.memoryGood')
          : props.device.deviceMemoryGb >= 2
            ? t('check.memoryLow')
            : t('check.memoryBad'),
    icon: 'developer_board'
  },
  {
    label: t('check.thermals'),
    value: thermalLabel.value,
    status:
      props.device.thermalStatus === 'hot'
        ? 'fail'
        : props.device.thermalStatus === 'warm'
          ? 'warn'
          : ['unavailable', 'unknown'].includes(props.device.thermalStatus)
            ? 'unknown'
            : 'pass',
    detail:
      props.device.thermalStatus === 'hot'
        ? t('check.thermalHot')
        : props.device.thermalStatus === 'warm'
          ? t('check.thermalWarm')
          : props.device.thermalStatus === 'unavailable'
            ? t('check.thermalUnavailable')
            : props.device.thermalStatus === 'unknown'
              ? t('check.thermalWaiting')
              : t('check.thermalOk'),
    icon: 'device_thermostat'
  },
  {
    label: t('check.battery'),
    value: formatSensor(props.device.batteryLevel, '%'),
    status:
      props.device.batteryLevel === null
        ? 'unknown'
        : props.device.isCharging ||
            (props.device.batteryLevel !== null && props.device.batteryLevel >= 50)
          ? 'pass'
          : props.device.batteryLevel !== null && props.device.batteryLevel >= 25
            ? 'warn'
            : 'fail',
    detail:
      props.device.batteryLevel === null
        ? t('check.batteryUnknown')
        : props.device.isCharging
          ? t('check.batteryCharging')
          : props.device.batteryLevel !== null && props.device.batteryLevel >= 50
            ? t('check.batteryOk')
            : props.device.batteryLevel !== null && props.device.batteryLevel >= 25
              ? t('check.batteryLow')
              : t('check.batteryBad'),
    icon: props.device.isCharging ? 'battery_charging_full' : 'battery_5_bar'
  }
]);

// The first three checks decide whether this phone can mine at all; the rest reflect current conditions.
const requiredItems = computed(() => checkItems.value.slice(0, 3));
const nowItems = computed(() => checkItems.value.slice(3));

const { engines, minerInfo } = useNativeMinerInfo();
const engineStatusLabel = (status: string): string =>
  status === 'supported'
    ? t('check.engineStatus_supported')
    : status === 'experimental'
      ? t('check.engineStatus_experimental')
      : t('check.engineStatus_unsupported');
const engineItems = computed<CheckItem[]>(() =>
  engines.value.map((engine) => ({
    label: engine.name,
    value: engineStatusLabel(engine.status),
    status: !engine.abiSupported || engine.status === 'unsupported' ? 'warn' : 'pass',
    detail: !engine.abiSupported
      ? t('check.engineNoAbi')
      : engine.installed
        ? t('check.engineInstalled')
        : t('check.engineNotInstalled'),
    icon: 'developer_board'
  }))
);
const statusLabel = (status: CheckItem['status']): string =>
  ({
    pass: t('check.statusPass'),
    warn: t('check.statusWarn'),
    fail: t('check.statusFail'),
    unknown: t('check.statusUnknown')
  })[status];
const statusIcon = (status: CheckItem['status']): string =>
  status === 'pass'
    ? 'check_circle'
    : status === 'fail'
      ? 'error'
      : status === 'unknown'
        ? 'help'
        : 'info';
const background = [
  { icon: 'battery_android_full', title: 'check.bgBatteryTitle', body: 'check.bgBatteryBody' },
  { icon: 'notifications', title: 'check.bgNotifyTitle', body: 'check.bgNotifyBody' }
];

const warnings = computed(() =>
  checkItems.value.filter((item) => item.status === 'warn' || item.status === 'unknown')
);

const failures = computed(() => checkItems.value.filter((item) => item.status === 'fail'));
</script>
<template>
  <main class="onboarding-page">
    <header class="screen-heading">
      <h1>{{ $t('check.title') }}</h1>
      <p>{{ $t('check.intro') }}</p>
    </header>
    <div class="notice">
      <MaterialIcon name="info" :size="20" />
      <div>
        <strong>{{
          failures.length
            ? $t('check.attention')
            : warnings.length
              ? $t('check.review')
              : $t('check.available')
        }}</strong>
        <p>
          {{ $t('check.note') }}
        </p>
      </div>
    </div>
    <section class="surface" aria-labelledby="check-required">
      <div class="section-heading">
        <h3 id="check-required">{{ $t('check.groupRequired') }}</h3>
        <span class="supporting-label">{{ device.model }}</span>
      </div>
      <article
        v-for="item in requiredItems"
        :key="item.label"
        class="check-row"
        :data-status="item.status"
      >
        <MaterialIcon :name="item.icon" :size="21" />
        <div>
          <div class="check-label">
            <strong>{{ item.label }}</strong
            ><span>{{ item.value }}</span>
          </div>
          <p>{{ item.detail }}</p>
        </div>
        <span class="check-status" :class="{ 'danger-text': item.status === 'fail' }">
          <MaterialIcon :name="statusIcon(item.status)" :size="18" />{{ statusLabel(item.status) }}
        </span>
      </article>
    </section>
    <section class="surface" aria-labelledby="check-now">
      <div class="section-heading">
        <h3 id="check-now">{{ $t('check.groupNow') }}</h3>
      </div>
      <p class="section-copy">{{ $t('check.groupNowHint') }}</p>
      <article
        v-for="item in nowItems"
        :key="item.label"
        class="check-row"
        :data-status="item.status"
      >
        <MaterialIcon :name="item.icon" :size="21" />
        <div>
          <div class="check-label">
            <strong>{{ item.label }}</strong
            ><span>{{ item.value }}</span>
          </div>
          <p>{{ item.detail }}</p>
        </div>
        <span class="check-status" :class="{ 'danger-text': item.status === 'fail' }">
          <MaterialIcon :name="statusIcon(item.status)" :size="18" />{{ statusLabel(item.status) }}
        </span>
      </article>
    </section>
    <section class="surface" aria-labelledby="check-engine">
      <div class="section-heading">
        <h3 id="check-engine">{{ $t('check.groupEngine') }}</h3>
        <span v-if="engineItems.length" class="supporting-label">{{
          $t('check.architecture', { abi: minerInfo.abi })
        }}</span>
      </div>
      <p v-if="!engineItems.length" class="section-copy">{{ $t('check.engineWeb') }}</p>
      <article
        v-for="item in engineItems"
        :key="item.label"
        class="check-row"
        :data-status="item.status"
      >
        <MaterialIcon :name="item.icon" :size="21" />
        <div>
          <div class="check-label">
            <strong>{{ item.label }}</strong
            ><span>{{ item.value }}</span>
          </div>
          <p>{{ item.detail }}</p>
        </div>
        <span class="check-status" :class="{ 'danger-text': item.status === 'fail' }">
          <MaterialIcon :name="statusIcon(item.status)" :size="18" />{{ statusLabel(item.status) }}
        </span>
      </article>
    </section>
    <section class="surface" aria-labelledby="check-background">
      <div class="section-heading">
        <h3 id="check-background">{{ $t('check.groupBackground') }}</h3>
      </div>
      <p class="section-copy">{{ $t('check.bgIntro') }}</p>
      <article v-for="item in background" :key="item.title" class="check-row">
        <MaterialIcon :name="item.icon" :size="21" />
        <div>
          <strong>{{ $t(item.title) }}</strong>
          <p>{{ $t(item.body) }}</p>
        </div>
      </article>
      <p class="section-copy">{{ $t('check.bgLimits') }}</p>
    </section>
    <p class="section-copy">
      {{ $t('check.privacy') }}
    </p>
    <button class="primary-button" :disabled="failures.length > 0" @click="emit('continue')">
      {{ failures.length ? $t('check.resolve') : $t('check.continue')
      }}<MaterialIcon name="arrow_forward" :size="20" />
    </button>
  </main>
</template>
