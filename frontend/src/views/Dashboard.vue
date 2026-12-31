<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { Chart, registerables, type ChartData, type ChartOptions } from 'chart.js'
import { Line } from 'vue-chartjs'
import { useSensorData } from '@/composables/useSensorData'
import {
  HUM_THRESHOLD,
  TEMP_THRESHOLD,
  getOverallStatus,
  type LatestSensorSummary,
  type SensorReading,
} from '@/types/sensor'

Chart.register(...registerables)

const {
  sensorReadings,
  simulatedReadings,
  dataSource,
  loading,
  refreshing,
  lastSyncTime,
  fetchSensorData,
  addSimulatedReading,
  clearSimulatedReadings,
  startPolling,
  stopPolling,
} = useSensorData()

const sensorData = computed<SensorReading[]>(() => sensorReadings.value.slice(-10))

// Interactive Sensor Simulator Controls
const simTemp = ref<number>(27)
const simHum = ref<number>(65)
const simFire = ref<boolean>(false)

const injectSimulatedReading = (): void => {
  const now = new Date()
  const pad = (n: number): string => String(n).padStart(2, '0')
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`

  addSimulatedReading({
    date,
    time,
    temp: Number(simTemp.value),
    hum: Number(simHum.value),
    fa: simFire.value,
    status: true,
  })
}

const applyPreset = (preset: 'safe' | 'warning' | 'danger'): void => {
  if (preset === 'safe') {
    simTemp.value = 24
    simHum.value = 60
    simFire.value = false
  } else if (preset === 'warning') {
    simTemp.value = 34
    simHum.value = 88
    simFire.value = false
  } else {
    simTemp.value = 42
    simHum.value = 85
    simFire.value = true
  }
  injectSimulatedReading()
}

const latestData = computed<LatestSensorSummary | null>(() => {
  if (sensorData.value.length === 0) return null
  const lastData = sensorData.value[sensorData.value.length - 1]
  return {
    temperature: lastData.temp,
    humidity: lastData.hum,
    date: lastData.date,
    time: lastData.time,
    fire: lastData.fa,
    fireStatus: lastData.fa ? 'DANGER' : 'SAFE',
    tempExceeded: lastData.temp > TEMP_THRESHOLD,
    humExceeded: lastData.hum > HUM_THRESHOLD,
    overallStatus: getOverallStatus(lastData),
  }
})

const tempStats = computed(() => {
  if (sensorData.value.length === 0) return null
  const values = sensorData.value.map((d) => d.temp)
  const sum = values.reduce((acc, v) => acc + v, 0)
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    avg: Number((sum / values.length).toFixed(1)),
  }
})

const humStats = computed(() => {
  if (sensorData.value.length === 0) return null
  const values = sensorData.value.map((d) => d.hum)
  const sum = values.reduce((acc, v) => acc + v, 0)
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    avg: Number((sum / values.length).toFixed(1)),
  }
})

const tempProgressPercent = computed<number>(() => {
  if (!latestData.value) return 0
  return Math.max(0, Math.min((latestData.value.temperature / TEMP_THRESHOLD) * 100, 100))
})

const humProgressPercent = computed<number>(() => {
  if (!latestData.value) return 0
  return Math.max(0, Math.min((latestData.value.humidity / HUM_THRESHOLD) * 100, 100))
})

const tempGaugeOffset = computed<number>(() => 100 - tempProgressPercent.value)
const humGaugeOffset = computed<number>(() => 100 - humProgressPercent.value)

const activeAlertReasons = computed<string[]>(() => {
  if (!latestData.value) return []
  const reasons: string[] = []
  if (latestData.value.fire) reasons.push('Fire anomaly detected')
  if (latestData.value.tempExceeded) {
    reasons.push(`Temperature ${latestData.value.temperature}°C exceeds ${TEMP_THRESHOLD}°C limit`)
  }
  if (latestData.value.humExceeded) {
    reasons.push(`Humidity ${latestData.value.humidity}% exceeds ${HUM_THRESHOLD}% limit`)
  }
  return reasons
})

const temperatureChartData = computed<ChartData<'line'>>(() => ({
  labels: sensorData.value.map((item) => item.time),
  datasets: [
    {
      label: 'Temperature (°C)',
      data: sensorData.value.map((item) => item.temp),
      borderColor: '#b50713',
      backgroundColor: 'rgba(181, 7, 19, 0.10)',
      fill: true,
      borderWidth: 2.5,
      pointStyle: 'circle',
      pointBorderColor: '#b50713',
      pointBackgroundColor: '#ffffff',
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6,
      tension: 0.35,
    },
    {
      label: `Threshold (${TEMP_THRESHOLD}°C)`,
      data: sensorData.value.map(() => TEMP_THRESHOLD),
      borderColor: 'rgba(220, 38, 38, 0.45)',
      borderDash: [6, 6],
      borderWidth: 1.5,
      pointRadius: 0,
      pointHoverRadius: 0,
      fill: false,
    },
  ],
}))

const temperatureChartOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    mode: 'index',
    intersect: false,
  },
  plugins: {
    legend: {
      display: true,
      position: 'top',
      align: 'end',
      labels: {
        usePointStyle: true,
        boxWidth: 8,
        color: '#475569',
        font: { size: 11, weight: 600 },
      },
    },
    tooltip: {
      backgroundColor: '#0f172a',
      titleColor: '#f8fafc',
      bodyColor: '#e2e8f0',
      padding: 10,
      cornerRadius: 8,
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: '#64748b', font: { size: 11 }, maxRotation: 0, autoSkip: true },
    },
    y: {
      beginAtZero: false,
      suggestedMin: 18,
      suggestedMax: 42,
      grid: { color: '#e2e8f0' },
      ticks: { color: '#64748b', font: { size: 11 } },
      title: {
        display: true,
        text: '°C',
        color: '#64748b',
        font: { size: 11, weight: 600 },
      },
    },
  },
}

const humidityChartData = computed<ChartData<'line'>>(() => ({
  labels: sensorData.value.map((item) => item.time),
  datasets: [
    {
      label: 'Humidity (%)',
      data: sensorData.value.map((item) => item.hum),
      borderColor: '#0284c7',
      backgroundColor: 'rgba(2, 132, 199, 0.10)',
      fill: true,
      borderWidth: 2.5,
      pointStyle: 'circle',
      pointBorderColor: '#0284c7',
      pointBackgroundColor: '#ffffff',
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6,
      tension: 0.35,
    },
    {
      label: `Threshold (${HUM_THRESHOLD}%)`,
      data: sensorData.value.map(() => HUM_THRESHOLD),
      borderColor: 'rgba(217, 119, 6, 0.55)',
      borderDash: [6, 6],
      borderWidth: 1.5,
      pointRadius: 0,
      pointHoverRadius: 0,
      fill: false,
    },
  ],
}))

const humidityChartOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    mode: 'index',
    intersect: false,
  },
  plugins: {
    legend: {
      display: true,
      position: 'top',
      align: 'end',
      labels: {
        usePointStyle: true,
        boxWidth: 8,
        color: '#475569',
        font: { size: 11, weight: 600 },
      },
    },
    tooltip: {
      backgroundColor: '#0f172a',
      titleColor: '#f8fafc',
      bodyColor: '#e2e8f0',
      padding: 10,
      cornerRadius: 8,
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: '#64748b', font: { size: 11 }, maxRotation: 0, autoSkip: true },
    },
    y: {
      beginAtZero: false,
      suggestedMin: 40,
      suggestedMax: 120,
      grid: { color: '#e2e8f0' },
      ticks: { color: '#64748b', font: { size: 11 } },
      title: {
        display: true,
        text: '% RH',
        color: '#64748b',
        font: { size: 11, weight: 600 },
      },
    },
  },
}

onMounted(() => {
  void fetchSensorData()
  startPolling(5000)
})

onUnmounted(() => {
  stopPolling()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- System Status Banner -->
    <section
      aria-label="System status summary"
      class="rounded-2xl border px-5 py-4 shadow-2xs transition-colors"
      :class="{
        'bg-red-600 border-red-700 text-white': latestData?.overallStatus === 'DANGER',
        'bg-amber-50 border-amber-300 text-amber-950': latestData?.overallStatus === 'WARNING',
        'bg-emerald-50 border-emerald-200 text-emerald-950': latestData?.overallStatus === 'SAFE',
        'bg-white border-slate-200 text-slate-800': !latestData,
      }"
    >
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="flex items-start sm:items-center gap-3.5">
          <!-- Pulsing Beacon -->
          <span class="relative flex h-3.5 w-3.5 shrink-0 mt-1 sm:mt-0">
            <span
              class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
              :class="{
                'bg-white': latestData?.overallStatus === 'DANGER',
                'bg-amber-500': latestData?.overallStatus === 'WARNING',
                'bg-emerald-500': latestData?.overallStatus === 'SAFE',
                'bg-slate-400': !latestData,
              }"
            ></span>
            <span
              class="relative inline-flex rounded-full h-3.5 w-3.5"
              :class="{
                'bg-white': latestData?.overallStatus === 'DANGER',
                'bg-amber-600': latestData?.overallStatus === 'WARNING',
                'bg-emerald-600': latestData?.overallStatus === 'SAFE',
                'bg-slate-400': !latestData,
              }"
            ></span>
          </span>

          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                :class="{
                  'bg-white text-red-700': latestData?.overallStatus === 'DANGER',
                  'bg-amber-600 text-white': latestData?.overallStatus === 'WARNING',
                  'bg-emerald-600 text-white': latestData?.overallStatus === 'SAFE',
                  'bg-slate-200 text-slate-700': !latestData,
                }"
              >
                {{
                  latestData?.overallStatus === 'DANGER'
                    ? 'CRITICAL / DANGER'
                    : latestData?.overallStatus === 'WARNING'
                      ? 'THRESHOLD WARNING'
                      : latestData?.overallStatus === 'SAFE'
                        ? 'NORMAL / SAFE'
                        : 'CONNECTING'
                }}
              </span>
              <h2 class="text-sm sm:text-base font-bold">
                {{
                  latestData?.overallStatus === 'DANGER'
                    ? 'Fire Anomaly Detected in Server Room!'
                    : latestData?.overallStatus === 'WARNING'
                      ? 'Environmental Threshold Exceeded'
                      : latestData?.overallStatus === 'SAFE'
                        ? 'All Server Room Parameters Within Safe Limits'
                        : 'Initializing Live Telemetry Feed...'
                }}
              </h2>
            </div>

            <p
              v-if="activeAlertReasons.length > 0"
              class="mt-1 text-xs font-medium"
              :class="
                latestData?.overallStatus === 'DANGER' ? 'text-red-100' : 'text-amber-800'
              "
            >
              {{ activeAlertReasons.join(' • ') }}
            </p>
            <p v-else-if="latestData" class="mt-1 text-xs text-emerald-800">
              Latest sensor packet recorded on
              <span class="font-semibold tabular-nums"
                >{{ latestData.date }} at {{ latestData.time }}</span
              >
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium tabular-nums"
            :class="
              latestData?.overallStatus === 'DANGER'
                ? 'bg-red-700/70 text-red-50 border border-red-500/50'
                : 'bg-white/80 text-slate-700 border border-slate-200/80'
            "
          >
            <span>{{ dataSource === 'live' ? 'Auto-sync 5s' : 'Fallback Active' }}</span>
            <span v-if="lastSyncTime" class="opacity-60">•</span>
            <span v-if="lastSyncTime">{{ lastSyncTime }}</span>
          </div>

          <button
            type="button"
            @click="fetchSensorData({ manual: true })"
            :disabled="refreshing"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            :class="
              latestData?.overallStatus === 'DANGER'
                ? 'bg-white text-red-700 hover:bg-red-50'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            "
          >
            <svg
              class="h-3.5 w-3.5"
              :class="{ 'animate-spin': refreshing }"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2.2"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>Refresh</span>
          </button>
        </div>
      </div>
    </section>

    <!-- Primary KPI Cards -->
    <section
      id="current"
      aria-label="Current sensor metrics"
      class="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6"
    >
      <!-- Temperature Card -->
      <article
        class="flex flex-col justify-between rounded-2xl bg-white border p-5 shadow-2xs transition-all"
        :class="
          latestData?.tempExceeded ? 'border-red-300 ring-1 ring-red-200' : 'border-slate-200'
        "
      >
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span
              class="flex h-10 w-10 items-center justify-center rounded-xl border"
              :class="
                latestData?.tempExceeded
                  ? 'bg-red-50 border-red-200 text-red-600'
                  : 'bg-rose-50 border-rose-100 text-temp'
              "
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0Z"
                />
              </svg>
            </span>
            <div>
              <h3 class="text-sm font-semibold text-slate-900">Temperature</h3>
              <p class="text-xs text-slate-500">Limit ≤ {{ TEMP_THRESHOLD }}°C</p>
            </div>
          </div>

          <span
            v-if="latestData"
            class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide"
            :class="
              latestData.tempExceeded
                ? 'bg-red-100 text-red-700 border border-red-200'
                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
            "
          >
            {{ latestData.tempExceeded ? 'HIGH' : 'NORMAL' }}
          </span>
        </div>

        <div class="my-5 flex items-center justify-between gap-4">
          <div>
            <div v-if="latestData" class="flex items-baseline gap-1">
              <span
                class="text-4xl font-extrabold tracking-tight tabular-nums"
                :class="latestData.tempExceeded ? 'text-red-600' : 'text-slate-900'"
              >
                {{ latestData.temperature }}
              </span>
              <span class="text-lg font-semibold text-slate-500">°C</span>
            </div>
            <div v-else class="h-10 w-24 animate-pulse rounded-lg bg-slate-200"></div>

            <div
              v-if="tempStats"
              class="mt-2.5 flex items-center gap-3 text-[11px] font-medium text-slate-500 tabular-nums"
            >
              <span>Min <strong class="text-slate-700">{{ tempStats.min }}°</strong></span>
              <span>Avg <strong class="text-slate-700">{{ tempStats.avg }}°</strong></span>
              <span>Max <strong class="text-slate-700">{{ tempStats.max }}°</strong></span>
            </div>
          </div>

          <div class="relative h-20 w-20 shrink-0">
            <svg class="h-full w-full -rotate-90" viewBox="0 0 36 36">
              <circle
                class="text-slate-100 stroke-current"
                stroke-width="3.5"
                cx="18"
                cy="18"
                r="15.9155"
                fill="none"
              />
              <circle
                class="stroke-current transition-all duration-500"
                :class="latestData?.tempExceeded ? 'text-red-600' : 'text-temp'"
                stroke-width="3.5"
                stroke-linecap="round"
                stroke-dasharray="100"
                :stroke-dashoffset="tempGaugeOffset"
                cx="18"
                cy="18"
                r="15.9155"
                fill="none"
              />
            </svg>
            <div class="absolute inset-0 flex items-center justify-center">
              <span class="text-xs font-bold text-slate-700 tabular-nums">
                {{ latestData ? `${Math.round(tempProgressPercent)}%` : '—' }}
              </span>
            </div>
          </div>
        </div>

        <p class="border-t border-slate-100 pt-3 text-xs text-slate-500">
          Keep server room temperature strictly below {{ TEMP_THRESHOLD }}°C to prevent thermal
          throttling.
        </p>
      </article>

      <!-- Humidity Card -->
      <article
        class="flex flex-col justify-between rounded-2xl bg-white border p-5 shadow-2xs transition-all"
        :class="
          latestData?.humExceeded ? 'border-amber-300 ring-1 ring-amber-200' : 'border-slate-200'
        "
      >
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span
              class="flex h-10 w-10 items-center justify-center rounded-xl border"
              :class="
                latestData?.humExceeded
                  ? 'bg-amber-50 border-amber-200 text-amber-600'
                  : 'bg-sky-50 border-sky-100 text-hum'
              "
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"
                />
              </svg>
            </span>
            <div>
              <h3 class="text-sm font-semibold text-slate-900">Relative Humidity</h3>
              <p class="text-xs text-slate-500">Limit ≤ {{ HUM_THRESHOLD }}%</p>
            </div>
          </div>

          <span
            v-if="latestData"
            class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide"
            :class="
              latestData.humExceeded
                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
            "
          >
            {{ latestData.humExceeded ? 'HIGH' : 'NORMAL' }}
          </span>
        </div>

        <div class="my-5 flex items-center justify-between gap-4">
          <div>
            <div v-if="latestData" class="flex items-baseline gap-1">
              <span
                class="text-4xl font-extrabold tracking-tight tabular-nums"
                :class="latestData.humExceeded ? 'text-amber-700' : 'text-slate-900'"
              >
                {{ latestData.humidity }}
              </span>
              <span class="text-lg font-semibold text-slate-500">%</span>
            </div>
            <div v-else class="h-10 w-24 animate-pulse rounded-lg bg-slate-200"></div>

            <div
              v-if="humStats"
              class="mt-2.5 flex items-center gap-3 text-[11px] font-medium text-slate-500 tabular-nums"
            >
              <span>Min <strong class="text-slate-700">{{ humStats.min }}%</strong></span>
              <span>Avg <strong class="text-slate-700">{{ humStats.avg }}%</strong></span>
              <span>Max <strong class="text-slate-700">{{ humStats.max }}%</strong></span>
            </div>
          </div>

          <div class="relative h-20 w-20 shrink-0">
            <svg class="h-full w-full -rotate-90" viewBox="0 0 36 36">
              <circle
                class="text-slate-100 stroke-current"
                stroke-width="3.5"
                cx="18"
                cy="18"
                r="15.9155"
                fill="none"
              />
              <circle
                class="stroke-current transition-all duration-500"
                :class="latestData?.humExceeded ? 'text-amber-500' : 'text-hum'"
                stroke-width="3.5"
                stroke-linecap="round"
                stroke-dasharray="100"
                :stroke-dashoffset="humGaugeOffset"
                cx="18"
                cy="18"
                r="15.9155"
                fill="none"
              />
            </svg>
            <div class="absolute inset-0 flex items-center justify-center">
              <span class="text-xs font-bold text-slate-700 tabular-nums">
                {{ latestData ? `${Math.round(humProgressPercent)}%` : '—' }}
              </span>
            </div>
          </div>
        </div>

        <p class="border-t border-slate-100 pt-3 text-xs text-slate-500">
          Keep humidity below {{ HUM_THRESHOLD }}% to prevent condensation and hardware corrosion.
        </p>
      </article>

      <!-- Fire Anomaly Status Card -->
      <article
        class="flex flex-col justify-between rounded-2xl border p-5 shadow-2xs transition-all"
        :class="
          latestData?.fire
            ? 'bg-red-50 border-red-400 ring-2 ring-red-200'
            : 'bg-white border-slate-200'
        "
      >
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span
              class="flex h-10 w-10 items-center justify-center rounded-xl border"
              :class="
                latestData?.fire
                  ? 'bg-red-600 border-red-700 text-white'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-600'
              "
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M12 2c.5 4-2 6.5-2 9.5a4 4 0 0 0 8 0c0-3.5-2.5-6-6-9.5Z"
                />
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M8.5 14.5A3.5 3.5 0 0 0 12 18"
                />
              </svg>
            </span>
            <div>
              <h3 class="text-sm font-semibold text-slate-900">Fire Anomaly</h3>
              <p class="text-xs text-slate-500">IR Flame Sensor</p>
            </div>
          </div>

          <span
            v-if="latestData"
            class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide"
            :class="
              latestData.fire
                ? 'bg-red-600 text-white'
                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
            "
          >
            <span
              class="h-1.5 w-1.5 rounded-full"
              :class="latestData.fire ? 'bg-white animate-pulse' : 'bg-emerald-600'"
            ></span>
            {{ latestData.fire ? 'ALERT' : 'CLEAR' }}
          </span>
        </div>

        <div class="my-5 flex items-center justify-between gap-4">
          <div v-if="latestData" class="flex flex-col gap-2">
            <div
              class="inline-flex items-center gap-2.5 rounded-xl px-4 py-2.5 font-extrabold tracking-wider text-2xl shadow-xs"
              :class="
                latestData.fire
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-emerald-600 text-white'
              "
            >
              <svg
                v-if="!latestData.fire"
                class="h-6 w-6 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <svg
                v-else
                class="h-6 w-6 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"
                />
              </svg>
              <span>{{ latestData.fireStatus }}</span>
            </div>
            <span
              class="text-xs font-medium"
              :class="latestData.fire ? 'text-red-700' : 'text-slate-600'"
            >
              {{
                latestData.fire
                  ? 'Immediate response required — fire detected!'
                  : 'No flame or fire anomaly detected.'
              }}
            </span>
          </div>
          <div v-else class="h-14 w-36 animate-pulse rounded-xl bg-slate-200"></div>
        </div>

        <p class="border-t border-slate-100 pt-3 text-xs text-slate-500">
          Real-time optical flame detection triggers immediate visual &amp; email alerts on anomaly.
        </p>
      </article>
    </section>

    <!-- Real-Time Charts -->
    <section
      id="chart"
      aria-label="Sensor trend charts"
      class="grid grid-cols-1 xl:grid-cols-2 gap-6"
    >
      <!-- Temperature Chart Card -->
      <div class="flex flex-col rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs">
        <div class="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 class="text-sm sm:text-base font-bold text-slate-900">Temperature Trend</h3>
            <p class="text-xs text-slate-500">Last 10 readings (°C) vs threshold</p>
          </div>
          <span
            v-if="latestData"
            class="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 tabular-nums"
          >
            Now: {{ latestData.temperature }}°C
          </span>
        </div>

        <div class="relative h-[260px] sm:h-[300px] w-full">
          <Line
            v-if="sensorData.length > 0"
            :data="temperatureChartData"
            :options="temperatureChartOptions"
          />
          <div
            v-else-if="loading"
            class="flex h-full items-center justify-center text-sm text-slate-400"
          >
            Loading temperature telemetry...
          </div>
          <div v-else class="flex h-full items-center justify-center text-sm text-slate-400">
            No temperature data available.
          </div>
        </div>
      </div>

      <!-- Humidity Chart Card -->
      <div class="flex flex-col rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs">
        <div class="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 class="text-sm sm:text-base font-bold text-slate-900">Humidity Trend</h3>
            <p class="text-xs text-slate-500">Last 10 readings (% RH) vs threshold</p>
          </div>
          <span
            v-if="latestData"
            class="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 tabular-nums"
          >
            Now: {{ latestData.humidity }}%
          </span>
        </div>

        <div class="relative h-[260px] sm:h-[300px] w-full">
          <Line
            v-if="sensorData.length > 0"
            :data="humidityChartData"
            :options="humidityChartOptions"
          />
          <div
            v-else-if="loading"
            class="flex h-full items-center justify-center text-sm text-slate-400"
          >
            Loading humidity telemetry...
          </div>
          <div v-else class="flex h-full items-center justify-center text-sm text-slate-400">
            No humidity data available.
          </div>
        </div>
      </div>
    </section>

    <!-- Interactive Sensor Simulator -->
    <section
      aria-label="Interactive Sensor Simulator"
      class="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs"
    >
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div class="flex items-center gap-2">
            <h3 class="text-sm sm:text-base font-bold text-slate-900">
              Interactive Sensor Simulator
            </h3>
            <span
              v-if="simulatedReadings.length > 0"
              class="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 tabular-nums"
            >
              +{{ simulatedReadings.length }} injected
            </span>
          </div>
          <p class="mt-0.5 text-xs text-slate-500">
            Test alerts, charts, Table View filters, and PDF incident reports in both Live DB and
            Demo Mode.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            @click="applyPreset('safe')"
            class="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            Preset: SAFE
          </button>
          <button
            type="button"
            @click="applyPreset('warning')"
            class="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
          >
            Preset: WARNING
          </button>
          <button
            type="button"
            @click="applyPreset('danger')"
            class="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
          >
            Preset: Fire DANGER
          </button>
        </div>
      </div>

      <div class="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <!-- Temp Control -->
        <div class="md:col-span-4 flex flex-col gap-1.5">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-700">
            <label for="sim-temp">Temperature (°C)</label>
            <span
              class="tabular-nums font-bold"
              :class="simTemp > TEMP_THRESHOLD ? 'text-red-600' : 'text-slate-900'"
              >{{ simTemp }}°C</span
            >
          </div>
          <input
            id="sim-temp"
            v-model.number="simTemp"
            type="range"
            min="15"
            max="55"
            step="1"
            class="w-full accent-temp cursor-pointer"
          />
        </div>

        <!-- Humidity Control -->
        <div class="md:col-span-4 flex flex-col gap-1.5">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-700">
            <label for="sim-hum">Humidity (%)</label>
            <span
              class="tabular-nums font-bold"
              :class="simHum > HUM_THRESHOLD ? 'text-amber-700' : 'text-slate-900'"
              >{{ simHum }}%</span
            >
          </div>
          <input
            id="sim-hum"
            v-model.number="simHum"
            type="range"
            min="20"
            max="120"
            step="1"
            class="w-full accent-hum cursor-pointer"
          />
        </div>

        <!-- Fire Toggle + Action Buttons -->
        <div class="md:col-span-4 flex flex-wrap items-center justify-between md:justify-end gap-2.5">
          <label
            class="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer select-none transition-colors"
            :class="
              simFire
                ? 'border-red-300 bg-red-50 text-red-800'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            "
          >
            <input
              v-model="simFire"
              type="checkbox"
              class="h-4 w-4 rounded accent-red-600 cursor-pointer"
            />
            <span>Fire Anomaly</span>
          </label>

          <button
            type="button"
            @click="injectSimulatedReading"
            class="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Inject Reading
          </button>

          <button
            v-if="simulatedReadings.length > 0"
            type="button"
            @click="clearSimulatedReadings"
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped></style>
