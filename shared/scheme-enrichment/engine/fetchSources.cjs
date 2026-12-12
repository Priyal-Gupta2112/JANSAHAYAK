
const fs = require('fs')
const path = require('path')

const batchPath = path.join(
  __dirname,
  '..',
  'batches',
  'batch-001.json'
)

const outputFolder = path.join(
  __dirname,
  '..',
  'source-data'
)

const DELAY_MS = 2000
const TIMEOUT_MS = 15000

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms))

async function fetchPage(url) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'JANSAHAYAK-SchemeResearch/1.0',
        'Accept': 'text/html',
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const contentType = response.headers.get('content-type') || ''

    if (!contentType.includes('text/html')) {
      throw new Error(`Unexpected content type: ${contentType}`)
    }

    return await response.text()
  } finally {
    clearTimeout(timeout)
  }
}

async function main() {
  if (!fs.existsSync(batchPath)) {
    throw new Error('Batch file not found.')
  }

  const schemes = JSON.parse(
    fs.readFileSync(batchPath, 'utf8')
  )

  fs.mkdirSync(outputFolder, { recursive: true })

  console.log(`Starting source collection for ${schemes.length} schemes.`)

  for (let i = 0; i < schemes.length; i++) {
    const scheme = schemes[i]

    console.log(`\n[${i + 1}/${schemes.length}] ${scheme.name}`)

    if (!scheme.mySchemeUrl) {
      console.log('Skipped: No source URL.')
      continue
    }

    try {
      const url = new URL(scheme.mySchemeUrl)

      if (url.hostname !== 'www.myscheme.gov.in') {
        throw new Error('Source domain not permitted.')
      }

      const html = await fetchPage(url.href)

      const outputPath = path.join(
        outputFolder,
        `${scheme.id}.html`
      )

      fs.writeFileSync(outputPath, html, 'utf8')

      console.log('Source page saved successfully.')
    } catch (error) {
      console.log(`Could not fetch source: ${error.message}`)
    }

    if (i < schemes.length - 1) {
      await sleep(DELAY_MS)
    }
  }

  console.log('\nSource collection completed.')
  console.log(`Output folder: ${outputFolder}`)
}

main().catch((error) => {
  console.error('Source collection failed:', error.message)
  process.exit(1)
})
