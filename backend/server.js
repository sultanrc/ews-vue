require('dotenv').config()
const express = require('express')
const cors = require('cors')
const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_KEY
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null

const app = express()
const PORT = process.env.PORT || 3000
const SUPABASE_TIMEOUT_MS = 3500

// Middleware (expose X-Data-Source header so frontend knows live vs demo fallback)
app.use(
  cors({
    exposedHeaders: ['X-Data-Source'],
  }),
)
app.use(express.json())

// Path ke file JSON lokal
const dataPath = path.join(__dirname, 'sensorData.json')

function readLocalSensorData() {
  return JSON.parse(fs.readFileSync(dataPath, 'utf8'))
}

async function querySupabaseWithTimeout(queryBuilder) {
  if (!supabase) {
    return { data: null, error: new Error('Supabase credentials not configured') }
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), SUPABASE_TIMEOUT_MS)

  try {
    const result = await queryBuilder.abortSignal(controller.signal)
    return result
  } catch (err) {
    return { data: null, error: err }
  } finally {
    clearTimeout(timeoutId)
  }
}

// Endpoint untuk mengambil semua data sensor
app.get('/api/sensor-data', async (req, res) => {
  try {
    const { data: supabaseData, error } = await querySupabaseWithTimeout(
      supabase ? supabase.from('ews_table').select('*') : null,
    )

    // Jika Supabase error, timeout, atau kosong, fallback ke JSON lokal
    if (error || !Array.isArray(supabaseData) || supabaseData.length === 0) {
      const jsonData = readLocalSensorData()
      res.setHeader('X-Data-Source', 'demo')
      return res.json(jsonData)
    }

    res.setHeader('X-Data-Source', 'live')
    return res.json(supabaseData)
  } catch {
    try {
      const jsonData = readLocalSensorData()
      res.setHeader('X-Data-Source', 'demo')
      return res.json(jsonData)
    } catch {
      return res.status(500).json({ error: 'Failed to retrieve sensor data' })
    }
  }
})

// Endpoint untuk mengambil data sensor berdasarkan tanggal
app.get('/api/sensor-data/:date', async (req, res) => {
  const { date } = req.params

  try {
    const { data: supabaseData, error } = await querySupabaseWithTimeout(
      supabase ? supabase.from('ews_table').select('*').eq('date', date) : null,
    )

    if (error || !Array.isArray(supabaseData)) {
      const jsonData = readLocalSensorData()
      const filteredData = jsonData.filter((item) => item.date === date)
      res.setHeader('X-Data-Source', 'demo')

      if (filteredData.length === 0) {
        return res.status(404).json({ message: 'No data found for the specified date' })
      }

      return res.json(filteredData)
    }

    res.setHeader('X-Data-Source', 'live')
    return res.json(supabaseData)
  } catch {
    try {
      const jsonData = readLocalSensorData()
      const filteredData = jsonData.filter((item) => item.date === date)
      res.setHeader('X-Data-Source', 'demo')

      if (filteredData.length === 0) {
        return res.status(404).json({ message: 'No data found for the specified date' })
      }

      return res.json(filteredData)
    } catch {
      return res.status(500).json({ error: 'Failed to retrieve sensor data' })
    }
  }
})

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
