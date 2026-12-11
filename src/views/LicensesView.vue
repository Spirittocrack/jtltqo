<script setup lang="ts">
import { reactive } from 'vue';
import { Browser } from '@capacitor/browser';
import MaterialIcon from '../components/MaterialIcon.vue';
import { licenseGroups, licenseTexts, type LicenseTextId } from '../data/openSourceLicenses';

const emit = defineEmits<{ close: [] }>();

// Same pattern as UsageStatisticsCard: the in-app browser on Android, a new tab on the web.
const open = async (url: string): Promise<void> => {
  try {
    await Browser.open({ url });
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
};

// Complete texts are plain files in the APK (assets/public/licenses), readable offline.
type TextState = { status: 'loading' | 'failed' } | { status: 'ready'; text: string };
const texts = reactive<Partial<Record<LicenseTextId, TextState>>>({});

const loadText = async (id: LicenseTextId, file: string): Promise<void> => {
  if (texts[id]) return;
  texts[id] = { status: 'loading' };
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}licenses/${file}`);
    if (!response.ok) throw new Error(String(response.status));
    texts[id] = { status: 'ready', text: await response.text() };
  } catch {
    texts[id] = { status: 'failed' };
  }
};

const onToggle = (event: Event, id: LicenseTextId, file: string): void => {
  if ((event.target as HTMLDetailsElement).open) void loadText(id, file);
};
</script>
<template>
  <div class="app-page phone-page about-page licenses-page">
    <header class="screen-heading">
      <button class="text-button" @click="emit('close')">
        <MaterialIcon name="arrow_back" :size="18" />{{ $t('licenses.back') }}
      </button>
      <h1>{{ $t('licenses.title') }}</h1>
      <p>{{ $t('licenses.intro') }}</p>
    </header>

    <section v-for="group in licenseGroups" :key="group.id" class="dv-group">
      <h2 class="eyebrow">{{ $t(`licenses.group.${group.id}`) }}</h2>
      <ul class="license-list">
        <li v-for="item in group.components" :key="item.name">
          <div class="license-main">
            <span class="license-name">{{ item.name }}</span>
            <span v-if="item.version" class="license-version">{{ item.version }}</span>
            <code>{{ item.license }}</code>
          </div>
          <p v-if="item.note" class="license-note">{{ $t(`licenses.note.${item.note}`) }}</p>
          <button
            class="license-link"
            :aria-label="$t('licenses.viewNamed', { name: item.name })"
            @click="open(item.url)"
          >
            {{ $t('licenses.view') }}<MaterialIcon name="open_in_new" :size="14" />
          </button>
        </li>
      </ul>
    </section>

    <section class="dv-group">
      <h2 class="eyebrow">{{ $t('licenses.offline') }}</h2>
      <p class="section-copy">{{ $t('licenses.offlineBody') }}</p>
      <details
        v-for="file in licenseTexts"
        :key="file.id"
        class="help-item license-item"
        @toggle="onToggle($event, file.id, file.file)"
      >
        <summary>{{ file.title }}</summary>
        <p v-if="texts[file.id]?.status === 'loading'" class="section-copy">
          {{ $t('licenses.loading') }}
        </p>
        <p v-else-if="texts[file.id]?.status === 'failed'" class="section-copy">
          {{ $t('licenses.loadFailed') }}
        </p>
        <pre v-else-if="texts[file.id]?.status === 'ready'" class="license-text">{{
          (texts[file.id] as { text: string }).text
        }}</pre>
      </details>
    </section>

    <section class="dv-group">
      <p class="section-copy">{{ $t('licenses.sourceBody') }}</p>
      <button
        class="license-link"
        @click="open('https://github.com/AnnoyTech/AndroMiner/releases')"
      >
        {{ $t('licenses.sourceLink') }}<MaterialIcon name="open_in_new" :size="14" />
      </button>
    </section>
  </div>
</template>
