<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useSensorData } from '@/composables/useSensorData'

interface PageMeta {
  heading: string
  description: string
}

type RouteName = 'dashboard' | 'table' | 'about'

const route = useRoute()
const { dataSource, dataSourceTooltip, initialized, fetchSensorData } = useSensorData()

const pageData: Record<RouteName, PageMeta> = {
  dashboard: {
    heading: 'Monitoring Dashboard',
    description: 'Real-time server room temperature, humidity, and fire anomaly telemetry.',
  },
  table: {
    heading: 'Log & Reports',
    description: 'Inspect historical sensor readings, filter anomalies, and export PDF audit logs.',
  },
  about: {
    heading: 'About',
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

onMounted(() => {
  if (!initialized.value) {
    void fetchSensorData()
  }
})
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
    <div class="min-w-0 flex-1">
      <h1 id="heading" class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
        {{ heading }}
      </h1>
      <p id="description" class="mt-0.5 text-xs sm:text-sm text-slate-500">
        {{ description }}
      </p>
    </div>

    <div class="flex items-center gap-2.5 sm:gap-3 shrink-0">
      <!-- Data Source Status Badge (Live DB vs Demo Mode) -->
      <div class="relative group">
        <div
          role="status"
          :title="dataSourceTooltip"
          class="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-default select-none"
          :class="
            dataSource === 'live'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          "
        >
          <span class="relative flex h-2 w-2 shrink-0">
            <span
              v-if="dataSource === 'live'"
              class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"
            ></span>
            <span
              class="relative inline-flex h-2 w-2 rounded-full"
              :class="dataSource === 'live' ? 'bg-emerald-500' : 'bg-amber-500'"
            ></span>
          </span>
          <span class="whitespace-nowrap">
            {{ dataSource === 'live' ? 'Live DB' : 'Demo Mode (Local)' }}
          </span>
        </div>

        <!-- Hover Tooltip -->
        <div
          role="tooltip"
          class="pointer-events-none absolute right-0 top-full mt-2 z-40 w-64 rounded-xl bg-slate-900 px-3 py-2 text-[11px] font-medium leading-relaxed text-slate-100 shadow-lg opacity-0 translate-y-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-y-0"
        >
          {{ dataSourceTooltip }}
        </div>
      </div>

      <!-- Organization Logos -->
      <div
        class="hidden sm:flex items-center gap-3 shrink-0 rounded-xl bg-slate-50 border border-slate-200 px-3 py-1.5"
      >
        <img src="/images/petrochina.png" alt="PetroChina" class="w-8 h-8 object-contain" />
        <div class="h-6 w-px bg-slate-200" aria-hidden="true"></div>
        <img src="/images/skkmigas.png" alt="SKK Migas" class="w-11 h-8 object-contain" />
      </div>
    </div>
  </div>
</template>

<style scoped></style>
