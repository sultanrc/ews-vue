<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

interface PageMeta {
  heading: string
  description: string
}

type RouteName = 'dashboard' | 'table' | 'about'

const route = useRoute()

const pageData: Record<RouteName, PageMeta> = {
  dashboard: {
    heading: 'Monitoring Dashboard',
    description: 'Real-time server room temperature, humidity, and fire anomaly telemetry.',
  },
  table: {
    heading: 'Telemetry Log & Reports',
    description: 'Inspect historical sensor readings, filter anomalies, and export PDF audit logs.',
  },
  about: {
    heading: 'About EWS',
    description: 'System architecture, sensor pipeline, and development team information.',
  },
}

const currentPage = computed<PageMeta>(() => {
  const name =
    typeof route.name === 'string' && route.name in pageData
      ? (route.name as RouteName)
      : 'dashboard'
  return pageData[name]
})

const heading = computed<string>(() => currentPage.value.heading)
const description = computed<string>(() => currentPage.value.description)
</script>

<template>
  <div class="flex items-center justify-between gap-4">
    <div class="min-w-0">
      <h1 id="heading" class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
        {{ heading }}
      </h1>
      <p id="description" class="mt-0.5 text-xs sm:text-sm text-slate-500">
        {{ description }}
      </p>
    </div>

    <div class="flex items-center gap-3 shrink-0 rounded-xl bg-slate-50 border border-slate-200 px-3 py-1.5">
      <img src="/images/petrochina.png" alt="PetroChina" class="w-8 h-8 object-contain" />
      <div class="h-6 w-px bg-slate-200" aria-hidden="true"></div>
      <img src="/images/skkmigas.png" alt="SKK Migas" class="w-11 h-8 object-contain" />
    </div>
  </div>
</template>

<style scoped></style>
