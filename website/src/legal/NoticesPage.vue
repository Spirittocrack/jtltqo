<script setup lang="ts">
import { computed, ref } from 'vue';
import notices from '../../../THIRD_PARTY_NOTICES.md?raw';
import { parseNotices } from './notices';

const repo = 'https://github.com/AnnoyTech/AndroMiner/blob/main';

/** Notes may end in one markdown link to a repo file; the page shows it as a real link. */
function noteParts(notes: string): { text: string; link?: { label: string; href: string } } {
  const m = notes.match(/^(.*?)\s*\[([^\]]+)\]\(([^)]+)\)\.?$/);
  return m ? { text: m[1]!, link: { label: m[2]!, href: m[3]! } } : { text: notes };
}
const groups = parseNotices(notices);
const all = groups.flatMap((g) => g.notices);

const query = ref('');
const license = ref('');

const customCount = all.filter((n) => n.terms === 'custom').length;
const licenseCounts = computed(() => {
  const counts = new Map<string, number>();
  for (const n of all.filter((x) => x.terms !== 'custom'))
    counts.set(n.license, (counts.get(n.license) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
});

const visible = computed(() => {
  const q = query.value.trim().toLowerCase();
  return groups
    .map((g) => ({
      title: g.title,
      notices: g.notices.filter(
        (n) =>
          (!license.value || n.license === license.value) &&
          (!q ||
            [n.name, n.detail, n.purpose, n.license, n.version].join(' ').toLowerCase().includes(q))
      )
    }))
    .filter((g) => g.notices.length > 0);
});
const shown = computed(() => visible.value.reduce((sum, g) => sum + g.notices.length, 0));
const slug = (title: string): string => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const host = (url: string): string => new URL(url).hostname.replace(/^www\./, '');
</script>

<template>
  <article class="max-w-5xl">
    <h1
      class="m-0 text-[clamp(2rem,1.4rem+2vw,2.75rem)] leading-[1.1] font-extrabold tracking-[-0.03em]"
    >
      Open-source licenses
    </h1>
    <p class="mt-4 max-w-[48rem] text-lead text-muted">
      AndroMiner is MIT-licensed and builds on open-source software. This page lists what the app,
      its mining engines and this website include, with the exact version, the SPDX license and a
      link to the upstream license file for that version.
    </p>
    <p class="max-w-[48rem] text-[.9375rem] leading-relaxed text-muted">
      These links are a directory, not a substitute for the license texts. The complete texts and
      copyright notices ship inside the app under Settings → About → Open source licenses, and the
      repository keeps them in
      <a class="notice-link" :href="`${repo}/THIRD_PARTY_NOTICES.md`">THIRD_PARTY_NOTICES.md</a>.
      The mining engines are GPL-3.0-or-later programs the app starts as separate processes; the
      source links below point at the exact version each build uses.
    </p>

    <dl class="mt-8 grid max-w-[48rem] grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-[.9375rem]">
      <dt class="text-muted">Components</dt>
      <dd class="m-0 font-semibold">{{ all.length }}</dd>
      <dt class="text-muted">Licenses</dt>
      <dd class="m-0">
        <span v-for="([id, count], i) in licenseCounts" :key="id"
          ><span v-if="i">, </span><span class="font-semibold">{{ count }}</span> {{ id }}</span
        ><template v-if="customCount"
          >; {{ customCount }} with no license granted to AndroMiner (see below)</template
        >
      </dd>
    </dl>

    <form class="mt-8 grid gap-4 sm:flex sm:flex-wrap sm:items-end" role="search" @submit.prevent>
      <label class="grid min-w-[14rem] flex-1 gap-1.5 font-semibold">
        <span class="text-[.875rem]">Search</span>
        <input
          v-model="query"
          type="search"
          class="w-full rounded-control border border-line bg-surface-2 px-4 py-3 text-base font-normal text-ink placeholder:text-muted"
          placeholder="Name, license or purpose"
          autocomplete="off"
        />
      </label>
      <label class="grid min-w-0 gap-1.5 font-semibold sm:max-w-[18rem]">
        <span class="text-[.875rem]">License</span>
        <select
          v-model="license"
          class="w-full min-w-0 rounded-control border border-line bg-surface-2 px-4 py-3 text-base font-normal text-ink"
        >
          <option value="">All licenses</option>
          <option v-for="[id, count] in licenseCounts" :key="id" :value="id">
            {{ id }} ({{ count }})
          </option>
        </select>
      </label>
    </form>
    <p class="mt-3 text-[.875rem] text-muted" aria-live="polite">
      {{ shown }} of {{ all.length }} components
    </p>

    <p v-if="!shown" class="mt-8 text-muted">No component matches. Clear the search or filter.</p>

    <section
      v-for="g in visible"
      :key="g.title"
      class="mt-10"
      :aria-labelledby="`g-${slug(g.title)}`"
    >
      <h2
        :id="`g-${slug(g.title)}`"
        class="m-0 mb-3 text-xl font-extrabold tracking-[-0.02em] scroll-mt-[calc(var(--header-h)+1rem)]"
      >
        {{ g.title }}
      </h2>
      <div class="notices-table">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col">Component</th>
              <th scope="col">License</th>
              <th scope="col">Links</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="n in g.notices" :key="n.name">
              <th scope="row" data-label="Component">
                <span class="font-bold text-ink">{{ n.name }}</span>
                <span
                  v-if="n.version !== 'n/a'"
                  class="ml-2 font-mono text-[.8125rem] font-normal text-muted"
                  ><span class="sr-only">version </span>{{ n.version }}</span
                >
                <span v-if="n.detail" class="block text-[.8125rem] font-normal text-muted">{{
                  n.detail
                }}</span>
                <span class="mt-0.5 block text-[.9375rem] font-normal text-muted">{{
                  n.purpose
                }}</span>
              </th>
              <td data-label="License">
                <div>
                  <span class="font-mono text-[.8125rem] [overflow-wrap:anywhere]">{{
                    n.license
                  }}</span>
                  <span v-if="n.terms === 'multiple'" class="block text-[.8125rem] text-muted"
                    >Includes an exception or more than one term: read the license file</span
                  >
                  <span v-else-if="n.terms === 'custom'" class="block text-[.8125rem] text-muted">
                    {{ noteParts(n.notes).text }}
                    <a
                      v-if="noteParts(n.notes).link"
                      class="notice-link"
                      :href="`${repo}/${noteParts(n.notes).link!.href}`"
                      rel="noopener"
                      >{{ noteParts(n.notes).link!.label }}</a
                    ></span
                  >
                </div>
              </td>
              <td data-label="Links" class="text-[.9375rem]">
                <div>
                  <a
                    v-if="n.licenseFile"
                    class="notice-link"
                    :href="n.licenseFile"
                    rel="noopener"
                    :aria-label="`View license: ${n.name}`"
                    >View license</a
                  >
                  <span v-else class="text-muted">No license file</span>
                  <a
                    v-if="n.source.startsWith('https://')"
                    class="notice-link ml-4"
                    :href="n.source"
                    rel="noopener"
                    :aria-label="`Source repository: ${n.name} (${host(n.source)})`"
                    >Source</a
                  >
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <p class="mt-10 max-w-[48rem] text-[.9375rem] leading-relaxed text-muted">
      Packages bundled into this website (highlight.js, marked) also keep their license texts in
      <a class="notice-link" href="/licenses/website-components.txt">website-components.txt</a>.
    </p>
  </article>
</template>

<style scoped>
.notice-link {
  color: var(--accent-text);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.notices-table {
  border-top: 1px solid var(--line);
}
@media (min-width: 48rem) {
  .notices-table :deep(table) {
    table-layout: fixed;
  }
  .notices-table :deep(th:nth-child(2)) {
    width: 11.5rem;
  }
  .notices-table :deep(th:nth-child(3)) {
    width: 11.5rem;
  }
  .notices-table :deep(td:nth-child(3)) {
    white-space: nowrap;
  }
}
.notices-table th[scope='row'] {
  font-weight: inherit;
}
.notices-table :deep(td),
.notices-table :deep(th) {
  vertical-align: top;
}
.notices-table :deep(thead th) {
  padding-left: 0;
}
@media (max-width: 47.99rem) {
  /* Narrow screens: one block per component instead of a horizontally scrolling table. */
  .notices-table :deep(thead) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .notices-table :deep(tr) {
    display: block;
    padding: 0.9rem 0;
    border-bottom: 1px solid var(--line);
  }
  .notices-table :deep(th),
  .notices-table :deep(td) {
    display: grid;
    grid-template-columns: 5.5rem minmax(0, 1fr);
    gap: 0 0.75rem;
    padding: 0.2rem 0;
    border: 0;
  }
  .notices-table :deep(td)::before {
    content: attr(data-label);
    color: var(--muted);
    font-size: 0.8125rem;
  }
  .notices-table th[scope='row'] {
    display: block;
    padding-bottom: 0.4rem;
  }
}
</style>
