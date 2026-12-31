export const TEMP_THRESHOLD = 30
export const HUM_THRESHOLD = 80

export interface SensorReading {
  id: number
  date: string
  time: string
  /** Suhu ruangan dalam derajat Celsius (°C) */
  temp: number
  /** Kelembapan ruangan dalam persen (%) */
  hum: number
  /** Status anomali api (true = terdeteksi api / DANGER, false = aman / SAFE) */
  fa: boolean
  /** Status perangkat / pencatatan sensor */
  status?: boolean
}

export type FireStatus = 'SAFE' | 'DANGER'
export type OverallStatus = 'SAFE' | 'WARNING' | 'DANGER'
export type DataSourceMode = 'live' | 'demo'

export interface LatestSensorSummary {
  temperature: number
  humidity: number
  date: string
  time: string
  fire: boolean
  fireStatus: FireStatus
  tempExceeded: boolean
  humExceeded: boolean
  overallStatus: OverallStatus
}

export function getOverallStatus(reading: SensorReading): OverallStatus {
  if (reading.fa) return 'DANGER'
  if (reading.temp > TEMP_THRESHOLD || reading.hum > HUM_THRESHOLD) return 'WARNING'
  return 'SAFE'
}
