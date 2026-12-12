const MYSCHEME_URL = 'https://www.myscheme.gov.in/'

function cleanQuery(value = '') {
  return String(value).trim().slice(0, 150)
}

async function searchSchemes(query) {
  const searchQuery = cleanQuery(query)

  if (!searchQuery) {
    throw new Error('Please enter a scheme name or search keyword.')
  }

  return {
    query: searchQuery,
    results: [],
    source: {
      name: 'myScheme – Government of India',
      url: MYSCHEME_URL,
    },
    status: 'awaiting_api_access',
    message:
      'Official API access is pending. Open myScheme to search government schemes directly.',
  }
}

module.exports = { searchSchemes }
