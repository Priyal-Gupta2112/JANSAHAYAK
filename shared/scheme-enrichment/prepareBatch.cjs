
const XLSX = require('xlsx')
const fs = require('fs')
const path = require('path')

const sharedFolder = path.join(__dirname, '..')
const excelPath = path.join(
  sharedFolder,
  'Central_Government_Schemes_Stage1_Master.xlsx'
)

const sheetName = 'Complete Scheme Master'
const batchSize = 10
const batchNumber = 1

function clean(value) {
  if (value === null || value === undefined) return null
  const text = String(value).trim()
  return text || null
}

function prepareBatch() {
  if (!fs.existsSync(excelPath)) {
    throw new Error('Excel master file not found.')
  }

  const workbook = XLSX.readFile(excelPath)
  const sheet = workbook.Sheets[sheetName]

  if (!sheet) {
    throw new Error(`Sheet not found: ${sheetName}`)
  }

  const rows = XLSX.utils.sheet_to_json(sheet, {
    defval: null,
    raw: false,
  })

  const schemes = rows
    .map((row) => ({
      id: clean(row['Unique Scheme ID']),
      name: clean(row['Scheme Name']),
      ministry: clean(row['Ministry']),
      department: clean(row['Department']),
      category: clean(row['Primary Category']),
      description: clean(row['Short Description']),
      mySchemeUrl: clean(row['myScheme URL']),
      ministryUrl: clean(row['Ministry URL']),
      applicationUrl: clean(row['Official Application URL']),
      nationalPortalUrl: clean(row['National Portal URL']),
    }))
    .filter((scheme) => scheme.id && scheme.name)

  const start = (batchNumber - 1) * batchSize
  const batch = schemes.slice(start, start + batchSize)

  if (batch.length === 0) {
    throw new Error('No schemes found for this batch.')
  }

  const outputFolder = path.join(__dirname, 'batches')
  fs.mkdirSync(outputFolder, { recursive: true })

  const outputPath = path.join(
    outputFolder,
    `batch-${String(batchNumber).padStart(3, '0')}.json`
  )

  fs.writeFileSync(
    outputPath,
    JSON.stringify(batch, null, 2),
    'utf8'
  )

  console.log('JANSAHAYAK - Batch Prepared')
  console.log('---------------------------')
  console.log(`Total schemes in master: ${schemes.length}`)
  console.log(`Batch number: ${batchNumber}`)
  console.log(`Schemes in this batch: ${batch.length}`)
  console.log(`Output: ${outputPath}`)
}

try {
  prepareBatch()
} catch (error) {
  console.error('Batch preparation failed:', error.message)
  process.exit(1)
}
