<script setup lang="ts">
import { HUM_THRESHOLD, TEMP_THRESHOLD } from '@/types/sensor'

interface OverviewSpec {
  label: string
  value: string
}

interface WorkflowStep {
  number: number
  title: string
  description: string
}

interface TeamMember {
  name: string
  role: string
  badgeClass: string
}

const overviewSpecs: OverviewSpec[] = [
  {
    label: 'Client',
    value: 'PetroChina International Jabung Ltd.',
  },
  {
    label: 'Period',
    value: 'Feb – Jun 2023',
  },
  {
    label: 'Hardware',
    value: 'ESP8266 + DHT11 + Flame Sensor',
  },
  {
    label: 'Pipeline',
    value: 'Node-RED & Web Dashboard',
  },
]

const workflowSteps: WorkflowStep[] = [
  {
    number: 1,
    title: 'Data Collection',
    description:
      'The DHT11 sensor measures server room temperature and humidity while the optical flame sensor continuously monitors for fire anomalies.',
  },
  {
    number: 2,
    title: 'Processing via Node-RED',
    description:
      'Readings are forwarded by the ESP8266 (NodeMCU) microcontroller to Node-RED for ingestion, formatting, and workflow orchestration.',
  },
  {
    number: 3,
    title: 'Threshold Evaluation & Alerting',
    description: `Node-RED checks each packet against safety thresholds (> ${TEMP_THRESHOLD}°C, > ${HUM_THRESHOLD}%, or fire detected) and immediately dispatches email alerts to the IT team.`,
  },
  {
    number: 4,
    title: 'Continuous Logging',
    description:
      'Regardless of whether an alert is triggered, every reading is stored in the database and streamed to the web dashboard for auditing and rapid response.',
  },
]

const teamMembers: TeamMember[] = [
  {
    name: 'M. Thoriq Al Fajri',
    role: 'Embedded Systems & Database',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200/80',
  },
  {
    name: 'Ahmad Al-Farizi',
    role: 'Backend Developer & Database',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  },
  {
    name: 'Muhammad Sultan Raisyah',
    role: 'UI/UX Designer & Frontend Developer',
    badgeClass: 'bg-rose-50 text-temp border-rose-200/80',
  },
]
</script>

<template>
  <div id="about" class="flex w-full flex-col gap-6">
    <!-- Section 1: What is Early Warning System? -->
    <section
      aria-labelledby="about-ews-heading"
      class="rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 shadow-2xs"
    >
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <!-- Left Column: Description & Threshold Mini-Cards -->
        <div class="lg:col-span-7 flex flex-col justify-between gap-6">
          <div>
            <span
              class="inline-flex items-center rounded-full bg-red-50 border border-red-200/80 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-temp"
            >
              Project Overview
            </span>
            <h2
              id="about-ews-heading"
              class="mt-2.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900"
            >
              What is Early Warning System?
            </h2>
            <p class="mt-3 text-sm leading-relaxed text-slate-600">
              From February to June 2023, our team participated in an internship program at
              PetroChina International Jabung Ltd. as Information Technology Developers. During this
              period, we developed the Early Warning System (EWS) to monitor temperature, humidity,
              and fire anomalies in the server room. This system was designed to detect abnormal
              conditions and send email notifications to the IT team whenever any threshold below is
              breached:
            </p>
          </div>

          <!-- 3 Threshold Status Mini-Cards -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <!-- Temperature Threshold -->
            <div
              class="flex items-center gap-3 rounded-xl border border-rose-200/80 bg-rose-50/70 px-3.5 py-3"
            >
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-rose-200 text-temp shadow-2xs"
              >
                <svg
                  class="h-4.5 w-4.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0Z"
                  />
                </svg>
              </span>
              <div class="min-w-0">
                <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Temperature
                </p>
                <p class="text-sm font-extrabold text-temp tabular-nums">
                  &gt; {{ TEMP_THRESHOLD }}°C
                </p>
              </div>
            </div>

            <!-- Humidity Threshold -->
            <div
              class="flex items-center gap-3 rounded-xl border border-sky-200/80 bg-sky-50/70 px-3.5 py-3"
            >
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-sky-200 text-hum shadow-2xs"
              >
                <svg
                  class="h-4.5 w-4.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"
                  />
                </svg>
              </span>
              <div class="min-w-0">
                <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Humidity
                </p>
                <p class="text-sm font-extrabold text-hum tabular-nums">
                  &gt; {{ HUM_THRESHOLD }}%
                </p>
              </div>
            </div>

            <!-- Fire Anomaly Threshold -->
            <div
              class="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-3"
            >
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white shadow-2xs"
              >
                <svg
                  class="h-4.5 w-4.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  aria-hidden="true"
                >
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
              <div class="min-w-0">
                <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Fire Anomaly
                </p>
                <p class="text-sm font-extrabold text-red-700">Detected</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column: System Overview Card -->
        <aside
          aria-label="System Overview Specifications"
          class="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-5"
        >
          <div>
            <div class="flex items-center justify-between gap-2 pb-3.5">
              <div class="flex items-center gap-2">
                <h3 class="text-sm font-bold text-slate-900">System Overview</h3>
              </div>
            </div>

            <dl class="mt-3.5 divide-y divide-slate-200/80">
              <div
                v-for="spec in overviewSpecs"
                :key="spec.label"
                class="py-3 first:pt-0 last:pb-0 flex flex-col gap-0.5"
              >
                <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {{ spec.label }}
                </dt>
                <dd class="text-sm font-semibold text-slate-900">
                  {{ spec.value }}
                </dd>
              </div>
            </dl>
          </div>

          <div
            class="mt-4 pt-3 flex items-center justify-between text-[11px] text-slate-500"
          >
            <span>Monitoring Mode</span>
            <span class="font-semibold text-emerald-700">24/7 Automated Telemetry</span>
          </div>
        </aside>
      </div>
    </section>

    <!-- Section 2: How the System Works? -->
    <section
      aria-labelledby="how-it-works-heading"
      class="rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 shadow-2xs"
    >
      <div class="mb-6">
        <span
          class="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-600"
        >
          Architecture &amp; Workflow
        </span>
        <h2
          id="how-it-works-heading"
          class="mt-2.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900"
        >
          How the System Works?
        </h2>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <!-- Flow Diagram Card -->
        <figure
          class="lg:col-span-6 flex flex-col items-center  bg-white p-5 sm:p-6"
        >
          <img
            src="/images/flow.jpeg"
            alt="EWS Sensor and Alerting Pipeline Flow Diagram"
            class="w-full h-auto max-h-[320px] object-contain rounded-lg"
          />
          <figcaption
            class="mt-4 w-full border-t border-slate-100 pt-3 text-center text-xs font-medium text-slate-500"
          >
            Figure 1. EWS Sensor &amp; Alerting Pipeline
          </figcaption>
        </figure>

        <!-- Numbered Steps -->
        <ol class="lg:col-span-6 flex flex-col gap-3.5">
          <li
            v-for="step in workflowSteps"
            :key="step.number"
            class="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 transition-colors hover:bg-slate-50"
          >
            <span
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white tabular-nums"
            >
              {{ step.number }}
            </span>
            <div class="min-w-0">
              <h3 class="text-sm font-bold text-slate-900">{{ step.title }}</h3>
              <p class="mt-1 text-xs sm:text-sm leading-relaxed text-slate-600">
                {{ step.description }}
              </p>
            </div>
          </li>
        </ol>
      </div>
    </section>

    <!-- Section 3: Team Members & Roles -->
    <section
      aria-labelledby="team-heading"
      class="rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 shadow-2xs"
    >
      <div class="mb-6">
        <span
          class="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-600"
        >
          Contributors
        </span>
        <h2
          id="team-heading"
          class="mt-2.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900"
        >
          Team Members &amp; Roles
        </h2>
        <p class="mt-1 text-xs sm:text-sm text-slate-500">
          Development team behind the Early Warning System implementation.
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <article
          v-for="member in teamMembers"
          :key="member.name"
          class="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
        >
          <h3 class="text-base font-bold tracking-tight text-slate-900">
            {{ member.name }}
          </h3>
          <div>
            <span
              class="inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold"
              :class="member.badgeClass"
            >
              {{ member.role }}
            </span>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped></style>
