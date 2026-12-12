
const XLSX = require('xlsx')
const fs = require('fs')
const path = require('path')

const projectRoot = path.join(__dirname, '..')

const excelPath = path.join(
  __dirname,
  'Central_Government_Schemes_Stage1_Master.xlsx'
)

const outputPath = path.join(
  projectRoot,
  'frontend',
  'src',
  'data',
  'schemeDirectory.js'
)

const sheetName = 'Complete Scheme Master'

const columnMap = {
  'Unique Scheme ID': 'id',
  'Scheme Name': 'name',
  'Alternative Scheme Name': 'alternativeName',
  'Ministry': 'ministry',
  'Department': 'department',
  'Primary Category': 'primaryCategory',
  'Secondary Category': 'secondaryCategory',
  'Scheme Type': 'schemeType',
  'Short Description': 'description',
  'myScheme URL': 'mySchemeUrl',
  'Ministry URL': 'ministryUrl',
  'Official Application URL': 'applicationUrl',
  'National Portal URL': 'nationalPortalUrl',
  'Operational Status': 'operationalStatus',
  'Verification Status': 'verificationStatus',
  'Last Verified Date': 'lastVerifiedDate',
  'Source Reference': 'sourceReference',
  'Remarks': 'remarks',
}

function clean(value) {
  if (value === null || value === undefined) return null

  const result = String(value).trim()
  return result || null
}

function convertSchemes() {
  if (!fs.existsSync(excelPath)) {
    throw new Error(`Excel file not found: ${excelPath}`)
  }

  const workbook = XLSX.readFile(excelPath)

  const worksheet = workbook.Sheets[sheetName]

  if (!worksheet) {
    throw new Error(`Sheet not found: ${sheetName}`)
  }

  const rows = XLSX.utils.sheet_to_json(worksheet, {
    defval: null,
    raw: false,
  })

  const records = rows.map((row) => {
    const scheme = {}

    for (const [excelColumn, jsField] of Object.entries(columnMap)) {
      scheme[jsField] = clean(row[excelColumn])
    }

    return scheme
  })

  const validRecords = records.filter(
    (scheme) => scheme.id && scheme.name
  )

  const uniqueIds = new Set(
    validRecords.map((scheme) => scheme.id)
  )

  if (validRecords.length !== 765) {
    throw new Error(
      `Expected 765 valid schemes, found ${validRecords.length}`
    )
  }

  if (uniqueIds.size !== validRecords.length) {
    throw new Error('Duplicate scheme IDs detected. File not generated.')
  }

  const output = `// Automatically generated from the Excel master sheet.
// Do not edit individual records manually.
// Source: shared/Central_Government_Schemes_Stage1_Master.xlsx

export const schemeDirectory = ${JSON.stringify(
    validRecords,
    null,
    2
  )}
`

  fs.writeFileSync(outputPath, output, 'utf8')

  console.log('-----------------------------------')
  console.log('JANSAHAYAK Scheme Import Successful')
  console.log('-----------------------------------')
  console.log(`Total records: ${validRecords.length}`)
  console.log(`Unique IDs: ${uniqueIds.size}`)
  console.log(`Source sheet: ${sheetName}`)
  console.log(`Output file: ${outputPath}`)
  console.log('-----------------------------------')
}

try {
  convertSchemes()
} catch (error) {
  console.error('Scheme conversion failed:')
  console.error(error.message)
  process.exit(1)
}
