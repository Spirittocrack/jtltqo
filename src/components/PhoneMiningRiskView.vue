<script setup lang="ts">
import MaterialIcon from './MaterialIcon.vue';

const emit = defineEmits<{
  continue: [];
}>();

const summaryItems = [
  { label: 'risk.factReturn', value: 'risk.factReturnValue' },
  { label: 'risk.factHeat', value: 'risk.factHeatValue' },
  { label: 'risk.factDevice', value: 'risk.factDeviceValue' }
];

type RiskLevel = 'high' | 'medium' | 'note';
const levelLabel: Record<RiskLevel, string> = {
  high: 'risk.levelHigh',
  medium: 'risk.levelMedium',
  note: 'risk.levelNote'
};

// Ordered by severity: heat and battery can cause permanent damage, the rest degrade the experience.
const risks: Array<{ icon: string; title: string; body: string; level: RiskLevel }> = [
  {
    icon: 'device_thermostat',
    title: 'risk.thermalTitle',
    body: 'risk.thermalBody',
    level: 'high'
  },
  { icon: 'battery_alert', title: 'risk.batteryTitle', body: 'risk.batteryBody', level: 'high' },
  { icon: 'schedule', title: 'risk.longTitle', body: 'risk.longBody', level: 'medium' },
  {
    icon: 'phonelink_erase',
    title: 'risk.unsupportedTitle',
    body: 'risk.unsupportedBody',
    level: 'medium'
  },
  { icon: 'trending_down', title: 'risk.returnTitle', body: 'risk.returnBody', level: 'medium' },
  { icon: 'bedtime', title: 'risk.backgroundTitle', body: 'risk.backgroundBody', level: 'note' }
];

const safeguards = [
  {
    icon: 'phonelink_erase',
    title: 'risk.oldPhoneTitle',
    body: 'risk.oldPhoneBody'
  },
  {
    icon: 'air',
    title: 'risk.airflowTitle',
    body: 'risk.airflowBody'
  },
  {
    icon: 'speed',
    title: 'risk.lowTitle',
    body: 'risk.lowBody'
  }
];
</script>

<template>
  <main class="onboarding-page">
    <header class="screen-heading">
      <h1>{{ $t('risk.title') }}</h1>
      <p>{{ $t('risk.intro') }}</p>
    </header>
    <section class="risk-banner">
      <MaterialIcon name="warning" :size="28" />
      <h3>{{ $t('risk.bannerTitle') }}</h3>
      <p>{{ $t('risk.bannerBody') }}</p>
      <div class="risk-facts">
        <span v-for="item in summaryItems" :key="item.label"
          ><small>{{ $t(item.label) }}</small
          ><strong>{{ $t(item.value) }}</strong></span
        >
      </div>
    </section>
    <section class="surface">
      <article v-for="risk in risks" :key="risk.title" class="risk-row" :data-level="risk.level">
        <MaterialIcon :name="risk.icon" :size="23" />
        <div>
          <strong>{{ $t(risk.title) }}</strong
          ><span class="risk-level">{{ $t(levelLabel[risk.level]) }}</span>
          <p>{{ $t(risk.body) }}</p>
        </div>
      </article>
    </section>
    <section>
      <h3 class="section-title">{{ $t('risk.safeTitle') }}</h3>
      <article v-for="item in safeguards" :key="item.title" class="risk-row">
        <MaterialIcon :name="item.icon" :size="21" />
        <div>
          <strong>{{ $t(item.title) }}</strong>
          <p>{{ $t(item.body) }}</p>
        </div>
      </article>
    </section>
    <button class="primary-button" @click="emit('continue')">
      {{ $t('risk.continue') }}<MaterialIcon name="arrow_forward" :size="20" />
    </button>
  </main>
</template>
