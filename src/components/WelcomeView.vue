<script setup lang="ts">
import BrandLogo from './BrandLogo.vue';
import MaterialIcon from './MaterialIcon.vue';

const emit = defineEmits<{
  continue: [];
}>();

const points = [
  { icon: 'memory', title: 'welcome.cpuTitle', body: 'welcome.cpuBody' },
  { icon: 'shield', title: 'welcome.safeTitle', body: 'welcome.safeBody' },
  { icon: 'bedtime', title: 'welcome.afkTitle', body: 'welcome.afkBody' },
  { icon: 'lock', title: 'welcome.privateTitle', body: 'welcome.privateBody' }
];
</script>

<template>
  <main class="onboarding-page welcome-page">
    <header class="welcome-hero">
      <span class="welcome-logo"><BrandLogo /></span>
      <h1>{{ $t('welcome.title') }}</h1>
      <p>{{ $t('welcome.intro') }}</p>
    </header>
    <section class="surface">
      <article v-for="point in points" :key="point.title" class="risk-row">
        <MaterialIcon :name="point.icon" :size="23" />
        <div>
          <strong>{{ $t(point.title) }}</strong>
          <p>{{ $t(point.body) }}</p>
        </div>
      </article>
    </section>
    <p class="section-copy">{{ $t('welcome.stats') }}</p>
    <button class="primary-button" @click="emit('continue')">
      {{ $t('welcome.start') }}<MaterialIcon name="arrow_forward" :size="20" />
    </button>
  </main>
</template>

<style scoped>
.welcome-hero {
  display: grid;
  justify-items: center;
  gap: 10px;
  text-align: center;
  padding-top: 8px;
}
.welcome-logo {
  width: 88px;
  height: 88px;
  animation: welcome-in 480ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.welcome-hero h1 {
  font-size: 1.75rem;
  font-weight: 650;
  letter-spacing: -0.03em;
}
.welcome-hero p {
  color: rgb(var(--color-app-muted));
  font-size: 0.9375rem;
  max-width: 28rem;
}
@keyframes welcome-in {
  from {
    opacity: 0;
    transform: scale(0.88);
  }
}
@media (max-height: 700px) {
  .welcome-logo {
    width: 64px;
    height: 64px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .welcome-logo {
    animation: none;
  }
}
</style>
