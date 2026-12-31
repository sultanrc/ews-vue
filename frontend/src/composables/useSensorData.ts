import { computed, ref } from 'vue'
import localFallbackData from '@/data/data.json'
import type { DataSourceMode, SensorReading } from '@/types/sensor'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/sensor-data'
const FETCH_TIMEOUT_MS = 3500

const LIVE_TOOLTIP = 'Connected to live Supabase cloud database.'
const DEMO_TOOLTIP = 'Cloud database unreachable. Running with local fallback data.'

// Shared singleton reactive state across Dashboard, TableView, Header, and Simulator
const baseReadings = ref<SensorReading[]>([])
const simulatedReadings = ref<SensorReading[]>([])
const dataSource = ref<DataSourceMode>('demo')
const loading = ref<boolean>(true)
const refreshing = ref<boolean>(false)
const initialized = ref<boolean>(false)
const lastSyncTime = ref<string>('')
const dataSourceTooltip = ref<string>(DEMO_TOOLTIP)

let activeRequest: Promise<void> | null = null
let pollIntervalId: ReturnType<typeof setInterval> | null = null
let pollSubscribers = 0

function formatSyncTime(date: Date): string {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function isValidSensorArray(payload: unknown): payload is SensorReading[] {
  if (!Array.isArray(payload) || payload.length === 0) return false
  const first = payload[0] as Record<string, unknown>
  return (
    typeof first === 'object' &&
    first !== null &&
    typeof first.date === 'string' &&
    typeof first.time === 'string' &&
    typeof first.temp === 'number' &&
    typeof first.hum === 'number' &&
    typeof first.fa === 'boolean'
  )
}

function activateLocalFallback(): void {
  dataSource.value = 'demo'
  dataSourceTooltip.value = DEMO_TOOLTIP
  if (baseReadings.value.length === 0) {
    baseReadings.value = (localFallbackData as SensorReading[]).map((item) => ({ ...item }))
  }
}

async function fetchSensorData(options: { manual?: boolean } = {}): Promise<void> {
  if (activeRequest && !options.manual) {
    return activeRequest
  }

  if (options.manual) {
    refreshing.value = true
  } else if (!initialized.value) {
    loading.value = true
  }

  const runFetch = async (): Promise<void> => {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

    try {
      const response = await fetch(API_URL, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      })

      if (!response.ok) {
        activateLocalFallback()
        return
      }

      const payload: unknown = await response.json()
      if (!isValidSensorArray(payload)) {
        activateLocalFallback()
        return
      }

      baseReadings.value = payload

      const sourceHeader = response.headers.get('X-Data-Source')?.toLowerCase()
      if (sourceHeader === 'demo') {
        dataSource.value = 'demo'
        dataSourceTooltip.value = DEMO_TOOLTIP
      } else {
        dataSource.value = 'live'
        dataSourceTooltip.value = LIVE_TOOLTIP
      }
    } catch {
      // Graceful fallback on network error, timeout (AbortError), backend offline, or paused DB
      activateLocalFallback()
    } finally {
      clearTimeout(timeoutId)
      lastSyncTime.value = formatSyncTime(new Date())
      loading.value = false
      refreshing.value = false
      initialized.value = true
      activeRequest = null
    }
  }

  activeRequest = runFetch()
  return activeRequest
}

const sensorReadings = computed<SensorReading[]>(() => [
  ...baseReadings.value,
  ...simulatedReadings.value,
])

function addSimulatedReading(reading: Omit<SensorReading, 'id'>): SensorReading {
  const currentMaxId = sensorReadings.value.reduce((max, item) => Math.max(max, item.id ?? 0), 0)
  const newEntry: SensorReading = {
    ...reading,
    id: currentMaxId + 1,
  }
  simulatedReadings.value = [...simulatedReadings.value, newEntry]
  lastSyncTime.value = formatSyncTime(new Date())
  return newEntry
}

function clearSimulatedReadings(): void {
  simulatedReadings.value = []
}

function startPolling(intervalMs = 5000): void {
  pollSubscribers += 1
  if (pollIntervalId !== null) return

  pollIntervalId = setInterval(() => {
    void fetchSensorData()
  }, intervalMs)
}

function stopPolling(): void {
  pollSubscribers = Math.max(0, pollSubscribers - 1)
  if (pollSubscribers === 0 && pollIntervalId !== null) {
    clearInterval(pollIntervalId)
    pollIntervalId = null
  }
}

export function useSensorData() {
  return {
    sensorReadings,
    simulatedReadings,
    dataSource,
    dataSourceTooltip,
    loading,
    refreshing,
    initialized,
    lastSyncTime,
    fetchSensorData,
    addSimulatedReading,
    clearSimulatedReadings,
    startPolling,
    stopPolling,
  }
}
