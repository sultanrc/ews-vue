<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import {
  HUM_THRESHOLD,
  TEMP_THRESHOLD,
  getOverallStatus,
  type OverallStatus,
  type SensorReading,
} from '@/types/sensor'

type StatusFilter = 'ALL' | OverallStatus

const API_BASE_URL = 'http://localhost:3000/api'
const pageSize = 10

const allData = ref<SensorReading[]>([])
const loading = ref<boolean>(true)
const error = ref<string | null>(null)
const selectedDate = ref<string>('')
const statusFilter = ref<StatusFilter>('ALL')
const searchQuery = ref<string>('')
const currentPage = ref<number>(1)

watch([searchQuery, selectedDate, statusFilter], () => {
  currentPage.value = 1
})

const fetchData = async (): Promise<void> => {
  loading.value = true
  error.value = null

  try {
    const response = await fetch(`${API_BASE_URL}/sensor-data`)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} — Network response was not ok`)
    }

    const data: SensorReading[] = await response.json()
    allData.value = data
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    error.value = 'Failed to fetch data: ' + message
    console.error('Error fetching data:', err)
  } finally {
    loading.value = false
  }
}

const filteredData = computed<SensorReading[]>(() => {
  const query = searchQuery.value.trim().toLowerCase()
  const dateFilter = selectedDate.value
  const activeStatus = statusFilter.value

  return allData.value
    .filter((item) => {
      const itemStatus = getOverallStatus(item)
      const dateMatch = !dateFilter || item.date === dateFilter
      const statusMatch = activeStatus === 'ALL' || itemStatus === activeStatus

      const searchableText = [
        item.date,
        item.time,
        String(item.temp),
        String(item.hum),
        item.fa ? 'danger yes fire' : 'safe no',
        itemStatus.toLowerCase(),
      ].join(' ')

      const queryMatch = !query || searchableText.includes(query)

      return dateMatch && statusMatch && queryMatch
    })
    .slice()
    .reverse() // Most recent data first
})

const summaryStats = computed(() => {
  const rows = filteredData.value
  const total = rows.length
  const dangerCount = rows.filter((r) => r.fa).length
  const highTempCount = rows.filter((r) => r.temp > TEMP_THRESHOLD).length
  const highHumCount = rows.filter((r) => r.hum > HUM_THRESHOLD).length
  const warningCount = rows.filter((r) => getOverallStatus(r) === 'WARNING').length
  const safeCount = rows.filter((r) => getOverallStatus(r) === 'SAFE').length

  const maxTemp = total > 0 ? Math.max(...rows.map((r) => r.temp)) : 0
  const maxHum = total > 0 ? Math.max(...rows.map((r) => r.hum)) : 0

  return {
    total,
    dangerCount,
    highTempCount,
    highHumCount,
    warningCount,
    safeCount,
    maxTemp,
    maxHum,
  }
})

const hasActiveFilters = computed<boolean>(
  () =>
    searchQuery.value.trim() !== '' ||
    selectedDate.value !== '' ||
    statusFilter.value !== 'ALL',
)

const resetFilters = (): void => {
  searchQuery.value = ''
  selectedDate.value = ''
  statusFilter.value = 'ALL'
}

const totalPages = computed<number>(() =>
  Math.max(1, Math.ceil(filteredData.value.length / pageSize)),
)
const startIndex = computed<number>(() => (currentPage.value - 1) * pageSize)
const endIndex = computed<number>(() => startIndex.value + pageSize)
const paginatedData = computed<SensorReading[]>(() =>
  filteredData.value.slice(startIndex.value, endIndex.value),
)

const visiblePages = computed<(number | '...')[]>(() => {
  const total = totalPages.value
  const current = currentPage.value
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1)
  }

  const pages: (number | '...')[] = [1]
  if (current > 3) pages.push('...')

  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let p = start; p <= end; p++) {
    pages.push(p)
  }

  if (current < total - 2) pages.push('...')
  pages.push(total)
  return pages
})

const formatPrintTimestamp = (date: Date): string => {
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

const generatePDF = (): void => {
  if (filteredData.value.length === 0) return

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const marginX = 14
  const now = new Date()
  const printedAt = formatPrintTimestamp(now)
  const stats = summaryStats.value

  // Top Header Banner
  doc.setFillColor(15, 23, 42) // slate-900
  doc.rect(0, 0, pageWidth, 30, 'F')

  // Crimson Left Accent Bar
  doc.setFillColor(181, 7, 19) // #b50713
  doc.rect(0, 0, 4, 30, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text('EARLY WARNING SYSTEM (EWS) — MONITORING REPORT', marginX, 13)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(203, 213, 225) // slate-300
  doc.text(
    'PetroChina International Jabung Ltd. | Server Room Temperature, Humidity & Fire Anomaly Audit Log',
    marginX,
    19.5,
  )

  doc.setFontSize(8)
  doc.setTextColor(248, 250, 252)
  const scopeLabel = selectedDate.value ? `Date Filter: ${selectedDate.value}` : 'Scope: All Dates'
  const statusLabel = statusFilter.value !== 'ALL' ? ` | Status: ${statusFilter.value}` : ''
  doc.text(`Printed at: ${printedAt}   |   ${scopeLabel}${statusLabel}`, marginX, 25.5)

  // Incident Summary Cards Section
  const summaryTop = 36
  const cardGap = 4
  const cardWidth = (pageWidth - marginX * 2 - cardGap * 3) / 4
  const cardHeight = 19

  interface PdfKpiCard {
    label: string
    value: string
    sub: string
    fill: [number, number, number]
    border: [number, number, number]
    valueColor: [number, number, number]
  }

  const kpiCards: PdfKpiCard[] = [
    {
      label: 'TOTAL RECORDS',
      value: String(stats.total),
      sub: `SAFE: ${stats.safeCount} | WARN: ${stats.warningCount}`,
      fill: [248, 250, 252],
      border: [203, 213, 225],
      valueColor: [15, 23, 42],
    },
    {
      label: 'DANGER INCIDENTS',
      value: String(stats.dangerCount),
      sub: stats.dangerCount > 0 ? 'Fire anomaly detected' : 'Zero fire anomalies',
      fill: stats.dangerCount > 0 ? [254, 226, 226] : [236, 253, 245],
      border: stats.dangerCount > 0 ? [220, 38, 38] : [16, 185, 129],
      valueColor: stats.dangerCount > 0 ? [185, 28, 28] : [4, 120, 87],
    },
    {
      label: `TEMP > ${TEMP_THRESHOLD}°C`,
      value: String(stats.highTempCount),
      sub: `Peak: ${stats.maxTemp}°C`,
      fill: stats.highTempCount > 0 ? [255, 241, 242] : [248, 250, 252],
      border: stats.highTempCount > 0 ? [244, 63, 94] : [203, 213, 225],
      valueColor: stats.highTempCount > 0 ? [181, 7, 19] : [15, 23, 42],
    },
    {
      label: `HUMIDITY > ${HUM_THRESHOLD}%`,
      value: String(stats.highHumCount),
      sub: `Peak: ${stats.maxHum}%`,
      fill: stats.highHumCount > 0 ? [255, 251, 235] : [248, 250, 252],
      border: stats.highHumCount > 0 ? [217, 119, 6] : [203, 213, 225],
      valueColor: stats.highHumCount > 0 ? [180, 83, 9] : [15, 23, 42],
    },
  ]

  kpiCards.forEach((card, index) => {
    const x = marginX + index * (cardWidth + cardGap)
    doc.setFillColor(...card.fill)
    doc.setDrawColor(...card.border)
    doc.setLineWidth(0.3)
    doc.roundedRect(x, summaryTop, cardWidth, cardHeight, 2, 2, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6.8)
    doc.setTextColor(100, 116, 139)
    doc.text(card.label, x + 3, summaryTop + 5.2)

    doc.setFontSize(13)
    doc.setTextColor(...card.valueColor)
    doc.text(card.value, x + 3, summaryTop + 12.2)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.8)
    doc.setTextColor(71, 85, 105)
    doc.text(card.sub, x + 3, summaryTop + 16.5)
  })

  // Telemetry Data Table
  autoTable(doc, {
    startY: summaryTop + cardHeight + 6,
    margin: { left: marginX, right: marginX, bottom: 18 },
    theme: 'grid',
    head: [['No', 'Date', 'Time', 'Temp (°C)', 'Humidity (%)', 'Fire Anomaly', 'Status']],
    body: filteredData.value.map((item, index) => {
      const overall = getOverallStatus(item)
      return [
        String(index + 1),
        item.date,
        item.time,
        `${item.temp} °C`,
        `${item.hum} %`,
        item.fa ? 'DANGER (YES)' : 'SAFE (NO)',
        overall,
      ]
    }),
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.6,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 11 },
      1: { halign: 'center', cellWidth: 26 },
      2: { halign: 'center', cellWidth: 23 },
      3: { halign: 'right', cellWidth: 26 },
      4: { halign: 'right', cellWidth: 28 },
      5: { halign: 'center', cellWidth: 36 },
      6: { halign: 'center', cellWidth: 32 },
    },
    didParseCell: (data) => {
      if (data.section !== 'body') return
      const rowItem = filteredData.value[data.row.index]
      if (!rowItem) return

      // Temperature threshold highlight
      if (data.column.index === 3 && rowItem.temp > TEMP_THRESHOLD) {
        data.cell.styles.textColor = [181, 7, 19]
        data.cell.styles.fontStyle = 'bold'
      }

      // Humidity threshold highlight
      if (data.column.index === 4 && rowItem.hum > HUM_THRESHOLD) {
        data.cell.styles.textColor = [180, 83, 9]
        data.cell.styles.fontStyle = 'bold'
      }

      // Fire Anomaly column styling
      if (data.column.index === 5) {
        if (rowItem.fa) {
          data.cell.styles.fillColor = [254, 226, 226]
          data.cell.styles.textColor = [185, 28, 28]
          data.cell.styles.fontStyle = 'bold'
        } else {
          data.cell.styles.textColor = [4, 120, 87]
        }
      }

      // Overall Status column styling
      if (data.column.index === 6) {
        const overall = getOverallStatus(rowItem)
        data.cell.styles.fontStyle = 'bold'
        if (overall === 'DANGER') {
          data.cell.styles.fillColor = [220, 38, 38]
          data.cell.styles.textColor = [255, 255, 255]
        } else if (overall === 'WARNING') {
          data.cell.styles.fillColor = [254, 243, 199]
          data.cell.styles.textColor = [180, 83, 9]
        } else {
          data.cell.styles.fillColor = [209, 250, 229]
          data.cell.styles.textColor = [4, 120, 87]
        }
      }
    },
  })

  // Draw accurate footer ("Page X of Y") across all generated pages
  const totalPagesCount = doc.getNumberOfPages()
  for (let page = 1; page <= totalPagesCount; page++) {
    doc.setPage(page)
    doc.setDrawColor(226, 232, 240)
    doc.setLineWidth(0.2)
    doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(100, 116, 139)
    doc.text(
      `Early Warning System (EWS) Audit Report • Printed ${printedAt}`,
      marginX,
      pageHeight - 7.5,
    )
    doc.text(`Page ${page} of ${totalPagesCount}`, pageWidth - marginX, pageHeight - 7.5, {
      align: 'right',
    })
  }

  const fileSuffix = selectedDate.value || 'all-dates'
  doc.save(`ews-telemetry-report-${fileSuffix}.pdf`)
}

onMounted(() => {
  fetchData()
})
</script>

<template>
  <section id="table" class="flex w-full flex-col gap-5">
    <!-- Incident & Telemetry Summary Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div class="rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Filtered Records
        </p>
        <p class="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
          {{ summaryStats.total }}
        </p>
        <p class="mt-1 text-xs text-slate-500 tabular-nums">
          SAFE: <strong class="text-emerald-700">{{ summaryStats.safeCount }}</strong> • WARN:
          <strong class="text-amber-700">{{ summaryStats.warningCount }}</strong>
        </p>
      </div>

      <div
        class="rounded-2xl border p-4 shadow-2xs"
        :class="
          summaryStats.dangerCount > 0
            ? 'bg-red-50 border-red-300'
            : 'bg-emerald-50/70 border-emerald-200'
        "
      >
        <p
          class="text-[11px] font-semibold uppercase tracking-wider"
          :class="summaryStats.dangerCount > 0 ? 'text-red-700' : 'text-emerald-800'"
        >
          DANGER Incidents
        </p>
        <p
          class="mt-1.5 text-2xl font-extrabold tabular-nums"
          :class="summaryStats.dangerCount > 0 ? 'text-red-700' : 'text-emerald-700'"
        >
          {{ summaryStats.dangerCount }}
        </p>
        <p
          class="mt-1 text-xs font-medium"
          :class="summaryStats.dangerCount > 0 ? 'text-red-600' : 'text-emerald-700'"
        >
          {{ summaryStats.dangerCount > 0 ? 'Fire anomaly detected' : 'No fire anomalies' }}
        </p>
      </div>

      <div class="rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Temp &gt; {{ TEMP_THRESHOLD }}°C
        </p>
        <p
          class="mt-1.5 text-2xl font-extrabold tabular-nums"
          :class="summaryStats.highTempCount > 0 ? 'text-temp' : 'text-slate-900'"
        >
          {{ summaryStats.highTempCount }}
        </p>
        <p class="mt-1 text-xs text-slate-500 tabular-nums">
          Peak: <strong class="text-slate-700">{{ summaryStats.maxTemp }}°C</strong>
        </p>
      </div>

      <div class="rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Humidity &gt; {{ HUM_THRESHOLD }}%
        </p>
        <p
          class="mt-1.5 text-2xl font-extrabold tabular-nums"
          :class="summaryStats.highHumCount > 0 ? 'text-amber-700' : 'text-slate-900'"
        >
          {{ summaryStats.highHumCount }}
        </p>
        <p class="mt-1 text-xs text-slate-500 tabular-nums">
          Peak: <strong class="text-slate-700">{{ summaryStats.maxHum }}%</strong>
        </p>
      </div>
    </div>

    <!-- Main Table Card -->
    <div class="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
      <!-- Filter & Export Toolbar -->
      <div
        class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4"
      >
        <div class="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 flex-1">
          <!-- Search -->
          <div class="relative flex-1 min-w-[200px] sm:max-w-xs">
            <svg
              class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z"
              />
            </svg>
            <input
              id="search"
              v-model="searchQuery"
              type="text"
              placeholder="Search time, temp, status..."
              class="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
            />
          </div>

          <!-- Date Filter -->
          <div class="flex items-center gap-1.5">
            <input
              type="date"
              id="dateInput"
              v-model="selectedDate"
              aria-label="Filter by date"
              class="w-full sm:w-auto rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
            />
          </div>

          <!-- Status Filter -->
          <select
            v-model="statusFilter"
            aria-label="Filter by status"
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
          >
            <option value="ALL">All Statuses</option>
            <option value="DANGER">DANGER Only</option>
            <option value="WARNING">WARNING Only</option>
            <option value="SAFE">SAFE Only</option>
          </select>

          <button
            v-if="hasActiveFilters"
            type="button"
            @click="resetFilters"
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>

        <!-- Action Buttons -->
        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            @click="fetchData"
            class="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <svg
              class="h-3.5 w-3.5"
              :class="{ 'animate-spin': loading }"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>Refresh</span>
          </button>

          <button
            type="button"
            @click="generatePDF"
            :disabled="filteredData.length === 0"
            class="inline-flex items-center gap-2 rounded-xl bg-temp px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-red-800 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
              />
            </svg>
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col items-center justify-center gap-2 py-14 text-slate-500">
        <div
          class="h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-temp"
        ></div>
        <span class="text-sm font-medium">Loading telemetry records...</span>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="flex flex-col items-center justify-center gap-3 py-12 px-4 text-center">
        <p class="text-sm font-semibold text-red-700">{{ error }}</p>
        <button
          type="button"
          @click="fetchData"
          class="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
        >
          Try Again
        </button>
      </div>

      <!-- Responsive Data Table -->
      <div v-else class="overflow-x-auto">
        <table id="table-container" class="min-w-full divide-y divide-slate-200 text-sm">
          <thead class="bg-slate-50">
            <tr>
              <th
                scope="col"
                class="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                #
              </th>
              <th
                scope="col"
                class="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Date
              </th>
              <th
                scope="col"
                class="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Time
              </th>
              <th
                scope="col"
                class="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Temperature
              </th>
              <th
                scope="col"
                class="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Humidity
              </th>
              <th
                scope="col"
                class="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Fire Anomaly
              </th>
              <th
                scope="col"
                class="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Status
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100 bg-white">
            <template v-if="paginatedData.length > 0">
              <tr
                v-for="(item, index) in paginatedData"
                :key="item.id ?? `${item.date}-${item.time}-${index}`"
                class="transition-colors"
                :class="item.fa ? 'bg-red-50/70 hover:bg-red-50' : 'hover:bg-slate-50/90'"
              >
                <td class="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-400 tabular-nums">
                  {{ startIndex + index + 1 }}
                </td>
                <td class="whitespace-nowrap px-4 py-3 font-medium text-slate-900 tabular-nums">
                  {{ item.date }}
                </td>
                <td class="whitespace-nowrap px-4 py-3 text-slate-600 tabular-nums">
                  {{ item.time }}
                </td>
                <td class="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                  <span
                    class="inline-flex items-center rounded-md px-2 py-0.5 font-semibold"
                    :class="
                      item.temp > TEMP_THRESHOLD
                        ? 'bg-red-100 text-red-800'
                        : 'text-slate-800'
                    "
                  >
                    {{ item.temp }} °C
                  </span>
                </td>
                <td class="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                  <span
                    class="inline-flex items-center rounded-md px-2 py-0.5 font-semibold"
                    :class="
                      item.hum > HUM_THRESHOLD
                        ? 'bg-amber-100 text-amber-800'
                        : 'text-slate-800'
                    "
                  >
                    {{ item.hum }} %
                  </span>
                </td>
                <td class="whitespace-nowrap px-4 py-3 text-center">
                  <span
                    class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold"
                    :class="
                      item.fa
                        ? 'bg-red-600 text-white'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    "
                  >
                    <span
                      class="h-1.5 w-1.5 rounded-full"
                      :class="item.fa ? 'bg-white' : 'bg-emerald-600'"
                    ></span>
                    {{ item.fa ? 'DANGER' : 'SAFE' }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-4 py-3 text-center">
                  <span
                    class="inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide"
                    :class="{
                      'bg-red-600 text-white': getOverallStatus(item) === 'DANGER',
                      'bg-amber-100 text-amber-900 border border-amber-300':
                        getOverallStatus(item) === 'WARNING',
                      'bg-emerald-100 text-emerald-900 border border-emerald-200':
                        getOverallStatus(item) === 'SAFE',
                    }"
                  >
                    {{ getOverallStatus(item) }}
                  </span>
                </td>
              </tr>
            </template>

            <tr v-else>
              <td colspan="7" class="px-4 py-12 text-center text-sm text-slate-400">
                No matching telemetry records found.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Footer -->
      <div
        v-if="!loading && !error"
        class="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3"
      >
        <div class="text-xs font-medium text-slate-600 tabular-nums">
          <template v-if="filteredData.length > 0">
            Showing <strong class="text-slate-900">{{ startIndex + 1 }}</strong> to
            <strong class="text-slate-900">{{ Math.min(endIndex, filteredData.length) }}</strong>
            of <strong class="text-slate-900">{{ filteredData.length }}</strong> entries
          </template>
          <template v-else>Showing 0 entries</template>
        </div>

        <nav aria-label="Pagination" class="flex items-center gap-1">
          <button
            type="button"
            @click="currentPage--"
            :disabled="currentPage === 1"
            class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            Previous
          </button>

          <template v-for="(page, idx) in visiblePages" :key="`${page}-${idx}`">
            <span v-if="page === '...'" class="px-2 text-xs text-slate-400">...</span>
            <button
              v-else
              type="button"
              @click="currentPage = page"
              class="min-w-[32px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums"
              :class="
                currentPage === page
                  ? 'border-temp bg-temp text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              "
            >
              {{ page }}
            </button>
          </template>

          <button
            type="button"
            @click="currentPage++"
            :disabled="currentPage === totalPages"
            class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            Next
          </button>
        </nav>
      </div>
    </div>
  </section>
</template>

<style scoped></style>
