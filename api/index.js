const express = require('express')
const { searchSchemes } = require('../shared/schemeService')
const { askJansahayak } = require('../shared/assistantService')

const app = express()
app.use(express.json({ limit: '1mb' }))

app.get('/', (_req, res) => res.json({ status: 'ok', message: 'JANSAHAYAK API is live' }))
app.get('/health', (_req, res) => res.json({ status: 'ok' }))
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))

app.get('/api/schemes/search', async (req, res) => {
  try {
    const query = req.query.q
    if (!query || !String(query).trim()) {
      return res.status(400).json({ success: false, message: 'Please enter a search keyword.' })
    }
    const data = await searchSchemes(query)
    return res.json({ success: true, ...data })
  } catch (error) {
    console.error('Scheme search error:', error)
    return res.status(500).json({ success: false, message: 'Unable to search schemes.' })
  }
})

app.post('/api/assistant/chat', async (req, res) => {
  try {
    const result = await askJansahayak(req.body || {})
    return res.json({ success: true, ...result })
  } catch (error) {
    console.error('JANSAHAYAK AI error:', error.message)
    return res.status(error.status || 502).json({
      success: false,
      message: [400, 413, 503].includes(error.status)
        ? error.message
        : 'The AI assistant is temporarily unavailable. Please try again.',
    })
  }
})

module.exports = app
