
const educationRank = {
  'No formal education': 0,
  'Class 10': 1,
  'Class 12': 2,
  Diploma: 3,
  Graduate: 4,
  Postgraduate: 5,
  Doctorate: 6,
  Other: 0,
}

function isProvided(value) {
  return value !== undefined && value !== null && String(value).trim() !== ''
}

function incomeToNumber(income) {
  if (!isProvided(income)) return null
  if (typeof income === 'number') return income

  const value = String(income).toLowerCase().replace(/,/g, '').trim()

  if (value.includes('below') && value.includes('1 lakh')) return 100000
  if (value.includes('1 lakh') && value.includes('2.5')) return 250000
  if (value.includes('2.5 lakh') && value.includes('5 lakh')) return 500000
  if (value.includes('5 lakh') && value.includes('8 lakh')) return 800000
  if (value.includes('8 lakh') && value.includes('10 lakh')) return 1000000
  if (value.includes('above 10 lakh')) return 1000001

  const lakhMatch = value.match(/^([\d.]+)\s*lakh$/)
  if (lakhMatch) return Number(lakhMatch[1]) * 100000

  const number = Number(value.replace(/[₹,\s]/g, ''))
  return Number.isFinite(number) ? number : null
}

function getConditions(scheme) {
  // Supports both structured conditions and the fields in schemes.js.
  return {
    ...(scheme.conditions || {}),
    maxIncome: scheme.conditions?.maxIncome ?? scheme.maxIncome,
    category: scheme.conditions?.category ?? scheme.categories,
    education: scheme.conditions?.education ?? scheme.minEducation,
  }
}

export function checkEligibility(scheme, profile = {}) {
  if (!scheme) {
    return {
      eligible: null,
      status: 'Unknown',
      checks: [{
        label: 'Scheme information',
        known: false,
        passed: false,
        detail: 'Scheme information is unavailable.',
      }],
      passedCount: 0,
      unknownCount: 1,
      reasons: ['Scheme information is unavailable.'],
      disclaimer: 'Please verify eligibility using the official scheme guidelines.',
    }
  }

  const conditions = getConditions(scheme)
  const checks = []

  function addCheck(label, known, passed, detail) {
    checks.push({ label, known, passed, detail })
  }

  // Minimum age
  if (conditions.minAge != null) {
    if (!isProvided(profile.age)) {
      addCheck('Minimum age', false, false, 'Your age is required to check this condition.')
    } else {
      const passed = Number(profile.age) >= Number(conditions.minAge)
      addCheck(
        'Minimum age',
        true,
        passed,
        passed
          ? `Your age meets the minimum requirement of ${conditions.minAge}.`
          : `Minimum age required: ${conditions.minAge}.`
      )
    }
  }

  // Maximum age
  if (conditions.maxAge != null) {
    if (!isProvided(profile.age)) {
      addCheck('Maximum age', false, false, 'Your age is required to check this condition.')
    } else {
      const passed = Number(profile.age) <= Number(conditions.maxAge)
      addCheck(
        'Maximum age',
        true,
        passed,
        passed
          ? `Your age is within the maximum limit of ${conditions.maxAge}.`
          : `Maximum age allowed: ${conditions.maxAge}.`
      )
    }
  }

  // Family income
  if (conditions.maxIncome != null) {
    const income = incomeToNumber(profile.income)

    if (income === null) {
      addCheck('Family income', false, false, 'Family income needs to be provided or verified.')
    } else {
      const passed = income <= Number(conditions.maxIncome)
      addCheck(
        'Family income',
        true,
        passed,
        passed
          ? 'Your stated income is within the listed limit.'
          : 'Your stated income exceeds the listed limit.'
      )
    }
  }

  // Education
  if (conditions.education) {
    if (!isProvided(profile.education)) {
      addCheck('Education', false, false, 'Your education level is required.')
    } else {
      const required = educationRank[conditions.education]
      const actual = educationRank[profile.education]

      if (required === undefined || actual === undefined) {
        addCheck('Education', false, false, 'The education requirement could not be compared.')
      } else {
        const passed = actual >= required
        addCheck(
          'Education',
          true,
          passed,
          passed
            ? 'Your education level meets the listed requirement.'
            : `Required qualification: ${conditions.education}.`
        )
      }
    }
  }

  // Category
  if (conditions.category) {
    if (!isProvided(profile.category)) {
      addCheck('Category', false, false, 'Your category is required to check this condition.')
    } else {
      const allowed = Array.isArray(conditions.category)
        ? conditions.category
        : [conditions.category]

      const passed = allowed.some(
        item => String(item).toLowerCase() === String(profile.category).toLowerCase()
      )

      addCheck(
        'Category',
        true,
        passed,
        passed
          ? 'Your category matches the listed requirement.'
          : 'Your category does not match the listed requirement.'
      )
    }
  }

  // Gender
  if (conditions.gender) {
    if (!isProvided(profile.gender)) {
      addCheck('Gender', false, false, 'Your gender is required to check this condition.')
    } else {
      const passed = String(conditions.gender).toLowerCase() === String(profile.gender).toLowerCase()
      addCheck(
        'Gender',
        true,
        passed,
        passed ? 'Gender requirement matched.' : 'Gender requirement does not match.'
      )
    }
  }

  // State
  if (conditions.states) {
    if (!isProvided(profile.state)) {
      addCheck('State', false, false, 'Your state is required to check availability.')
    } else {
      const allowedStates = conditions.states.map(state => String(state).toLowerCase())
      const passed = allowedStates.includes(String(profile.state).toLowerCase())

      addCheck(
        'State',
        true,
        passed,
        passed
          ? 'Your state matches the listed availability.'
          : 'This scheme may not be available in your state.'
      )
    }
  }

  // Do not claim eligibility when no usable rules are available.
  if (checks.length === 0) {
    addCheck(
      'Scheme criteria',
      false,
      false,
      'No structured eligibility conditions are available for this scheme yet. Check the official guidelines.'
    )
  }

  const passedCount = checks.filter(check => check.known && check.passed).length
  const failedCount = checks.filter(check => check.known && !check.passed).length
  const unknownCount = checks.filter(check => !check.known).length

  const eligible = failedCount > 0
    ? false
    : unknownCount > 0
      ? null
      : true

  const status = eligible === false
    ? 'Not eligible'
    : eligible === true
      ? 'Potential match'
      : 'Needs verification'

  const reasons = checks
    .filter(check => !check.known || !check.passed)
    .map(check => check.detail)

  return {
    eligible,
    status,
    checks,
    passedCount,
    failedCount,
    unknownCount,
    reasons,
    disclaimer:
      'This is a preliminary prototype assessment based on the available scheme information. It is not a government decision. Confirm final eligibility using the official scheme guidelines.',
  }
}

export function findMatchingSchemes(schemes = [], profile = {}) {
  return schemes.map(scheme => {
    const result = checkEligibility(scheme, profile)

    return {
      scheme,
      result,
      eligibility: result,
    }
  })
}

export function calculateReadiness(profile = {}, scheme = {}) {
  // Compatibility with the current Document Assistant call:
  // calculateReadiness(documents, completedDocuments)
  if (Array.isArray(profile)) {
    const documents = profile
    const completed = Array.isArray(scheme) ? scheme : []

    if (documents.length === 0) return 0

    return Math.round(
      (documents.filter(document => completed.includes(document)).length / documents.length) * 100
    )
  }

  // Profile completeness calculation for other possible uses.
  const requiredFields = [
    'name',
    'age',
    'education',
    'income',
    'state',
    'district',
  ]

  const completed = requiredFields.filter(field => isProvided(profile[field]))
  const score = Math.round((completed.length / requiredFields.length) * 100)

  return {
    score,
    completed: completed.length,
    total: requiredFields.length,
    missingFields: requiredFields.filter(field => !completed.includes(field)),
    documents: scheme.documents || [],
    message: score === 100
      ? 'Your profile information is complete.'
      : 'Add the missing details to improve application readiness.',
  }
}

export function getWhatIfResult(scheme, profile = {}, changes = {}) {
  const updatedProfile = {
    ...profile,
    ...changes,
  }

  const original = checkEligibility(scheme, profile)
  const updated = checkEligibility(scheme, updatedProfile)

  return {
    original,
    updated,
    // Aliases used by the current Opportunity Radar UI.
    before: original,
    after: updated,
    changedProfile: updatedProfile,
  }
}
