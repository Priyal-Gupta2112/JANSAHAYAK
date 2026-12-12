
require('dotenv').config()

const express = require('express')
const cors = require('cors')

const { searchSchemes } = require('../shared/schemeService')
const { askJansahayak } = require('../shared/assistantService')

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json({ limit: '1mb' }))

// Health checks
app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'JANSAHAYAK API is live',
  })
})

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'JANSAHAYAK local server is running',
  })
})

// Scheme search
app.get('/api/schemes/search', async (req, res) => {
  try {
    const query = req.query.q

    if (!query || !String(query).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a search keyword.',
      })
    }

    const data = await searchSchemes(query)

    return res.json({
      success: true,
      ...data,
    })
  } catch (error) {
    console.error('Scheme search error:', error)

    return res.status(500).json({
      success: false,
      message: 'Unable to search schemes.',
    })
  }
})

// JANSAHAYAK AI assistant
app.post('/api/assistant/chat', async (req, res) => {
  try {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
    res.setHeader('Cache-Control', 'no-cache, no-transform')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no')

    res.flushHeaders()

    const result = await askJansahayak({
      ...(req.body || {}),

      onChunk: (chunk) => {
        if (res.writableEnded || res.destroyed) return

        res.write(
          `data: ${JSON.stringify({
            type: 'chunk',
            text: chunk,
          })}\n\n`
        )
      },
    })

    if (!res.writableEnded && !res.destroyed) {
      res.write(
        `data: ${JSON.stringify({
          type: 'done',
          model: result.model,
        })}\n\n`
      )

      res.end()
    }
  } catch (error) {
    console.error('JANSAHAYAK AI error:', error.message)

    if (res.headersSent) {
      if (!res.writableEnded && !res.destroyed) {
        res.write(
          `data: ${JSON.stringify({
            type: 'error',
            message:
              error.message ||
              'The AI assistant is temporarily unavailable.',
          })}\n\n`
        )

        res.end()
      }
    } else {
      res.status(error.status || 502).json({
        success: false,
        message:
          error.message ||
          'The AI assistant is temporarily unavailable.',
      })
    }
  }
})

app.listen(PORT, () => {
  console.log(`API server running at http://localhost:${PORT}`)
})
