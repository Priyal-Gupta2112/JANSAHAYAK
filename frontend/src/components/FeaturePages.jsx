import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  CheckCircle2,
  BriefcaseBusiness,
  Mic,
  History,
  CalendarClock,
  Users,
  Lightbulb,
  Trash2,
  Download,
  ArrowUpRight,
  WifiOff,
} from 'lucide-react'

import { schemes as importedSchemes } from '../data/schemes'
import { schemeDirectory } from '../data/schemeDirectory'

import {
  checkEligibility,
  findMatchingSchemes,
  calculateReadiness,
  getWhatIfResult,
} from '../services/eligibilityEngine'

// Keep the scheme catalogue safe if the data file is empty or malformed.
const schemes = Array.isArray(importedSchemes)
  ? importedSchemes.filter(Boolean)
  : []

function readJSON(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function recordActivity(action) {
  const history = readJSON('jansahayak-activity', [])

  history.unshift({
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()),
    action,
    date: new Date().toISOString(),
  })

  localStorage.setItem(
    'jansahayak-activity',
    JSON.stringify(history.slice(0, 100))
  )
}

// ----------------------------------------------------
// SCHEME CARD
// ----------------------------------------------------

function SchemeCard({ scheme, profile, onTrack }) {
  const result = checkEligibility(scheme, profile || {}) || {}

  return (
    <article className="service-card scheme-result-card">
      <div className="service-icon green">
        <CheckCircle2 size={23} />
      </div>

      <span className="service-number">
        {scheme.category || 'General'}
      </span>

      <h3>{scheme.name || 'Unnamed scheme'}</h3>

      <p>{scheme.description || 'No description available.'}</p>

      <p>
        <strong>Benefit:</strong> {scheme.benefit || 'Refer to official portal'}
      </p>

      <div className="scheme-match-status">
        <strong>{result.status || 'Assessment unavailable'}</strong>
        <span>
          {result.passedCount ?? 0} conditions matched ·{' '}
          {result.unknownCount ?? 0} need details
        </span>
      </div>

      <details>
        <summary>View eligibility explanation</summary>

        <ul>
          {(Array.isArray(result.checks) ? result.checks : []).map(
            (check, index) => (
              <li key={check.label || index}>
                <strong>{check.label || 'Condition'}:</strong>{' '}
                {check.detail || 'No details available.'}
              </li>
            )
          )}
        </ul>

        <p className="privacy-note">
          {result.disclaimer || 'Please verify eligibility on the official portal.'}
        </p>
      </details>

      <div className="scheme-actions">
        {scheme.officialUrl && (
          <a
            href={scheme.officialUrl}
            target="_blank"
            rel="noreferrer"
          >
            Official portal <ArrowUpRight size={15} />
          </a>
        )}

        <button
          type="button"
          onClick={() => onTrack?.(scheme)}
        >
          Save to tracker
        </button>
      </div>

      <small>
        Source: {scheme.sourceName || 'Not specified'} · Prototype catalogue;
        verify current rules.
      </small>
    </article>
  )
}

// ----------------------------------------------------
// SCHEME FINDER
// ----------------------------------------------------



function SchemesPage({ profile, onTrack }) {
  const [query, setQuery] = useState('')
  const [selectedScheme, setSelectedScheme] = useState(null)
  const [category, setCategory] = useState('All')
  const [ministry, setMinistry] = useState('All')
  const [visibleCount, setVisibleCount] = useState(24)
  const [apiStatus, setApiStatus] = useState('idle')
  const [apiMessage, setApiMessage] = useState('')

  const categories = useMemo(() => {
    const values = schemeDirectory
      .map((scheme) => scheme.primaryCategory)
      .filter(Boolean)

    return ['All', ...new Set(values)].sort((a, b) =>
      a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b)
    )
  }, [])

  const ministries = useMemo(() => {
    const values = schemeDirectory
      .map((scheme) => scheme.ministry)
      .filter(Boolean)

    return ['All', ...new Set(values)].sort((a, b) =>
      a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b)
    )
  }, [])

  const matches = useMemo(() => {
    const search = query.trim().toLowerCase()

    return schemeDirectory.filter((scheme) => {
      const searchText = [
        scheme.name,
        scheme.alternativeName,
        scheme.ministry,
        scheme.department,
        scheme.primaryCategory,
        scheme.secondaryCategory,
        scheme.description,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      const textMatch = !search || searchText.includes(search)

      const categoryMatch =
        category === 'All' ||
        scheme.primaryCategory === category

      const ministryMatch =
        ministry === 'All' ||
        scheme.ministry === ministry

      return textMatch && categoryMatch && ministryMatch
    })
  }, [query, category, ministry])

  useEffect(() => {
    setVisibleCount(24)
  }, [query, category, ministry])

  useEffect(() => {
    const search = query.trim()

    if (!search) {
      setApiStatus('idle')
      setApiMessage('')
      return
    }

    const controller = new AbortController()

    async function searchGovernmentAPI() {
      setApiStatus('loading')
      setApiMessage('Checking the government scheme API...')

      try {
        const baseURL = import.meta.env.DEV
          ? 'http://localhost:3001'
          : ''

        const response = await fetch(
          `${baseURL}/api/schemes/search?q=${encodeURIComponent(search)}`,
          { signal: controller.signal }
        )

        if (!response.ok) {
          throw new Error(`API returned status ${response.status}`)
        }

        const data = await response.json()

        if (data.success) {
          setApiStatus('success')
          setApiMessage(
            data.results?.length
              ? `${data.results.length} results received from the API.`
              : data.message ||
                data.source?.message ||
                'API connected, but no additional results are available.'
          )
        } else {
          setApiStatus('error')
          setApiMessage(data.message || 'API search was unsuccessful.')
        }
      } catch (error) {
        if (error.name === 'AbortError') return

        setApiStatus('error')
        setApiMessage(
          'Could not connect to the government scheme API. Local catalogue results are still available.'
        )
      }
    }

    const timer = setTimeout(searchGovernmentAPI, 400)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const visibleSchemes = matches.slice(0, visibleCount)

  return (
    <section className="services-section feature-page">
      <div className="services-heading">
        <div>
          <span className="section-kicker">SCHEME INTELLIGENCE</span>
          <h2>Find benefits that matter<span>.</span></h2>
          <p>
            Explore central government schemes by name, ministry and category.
            Check the official source for current eligibility and application details.
          </p>
        </div>
      </div>

    <div className="scheme-directory-info">
  <strong>{schemeDirectory.length} Government Schemes</strong>
  <span>
    Browse the directory. Eligibility and application availability
    must be verified from official sources.
  </span>
</div>

      
<div className="feature-toolbar">
  <div className="scheme-search-field">
    <label>Search Schemes</label>
    <label className="search-box">
      <Search size={19} />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Enter scheme name, ministry or keyword..."
      />
    </label>
  </div>

  <div className="scheme-filter-field">
    <label htmlFor="scheme-category-filter">Filter by Category</label>
    <select
      id="scheme-category-filter"
      value={category}
      onChange={(event) => setCategory(event.target.value)}
    >
      {categories.map((item) => (
        <option key={item} value={item}>
          {item === 'All' ? 'All Categories' : item}
        </option>
      ))}
    </select>
  </div>

  <div className="scheme-filter-field">
    <label htmlFor="scheme-ministry-filter">Filter by Ministry</label>
    <select
      id="scheme-ministry-filter"
      value={ministry}
      onChange={(event) => setMinistry(event.target.value)}
    >
      {ministries.map((item) => (
        <option key={item} value={item}>
          {item === 'All' ? 'All Ministries' : item}
        </option>
      ))}
    </select>
  </div>
</div>


      {query.trim() && (
        <div className="privacy-note">
          {apiStatus === 'loading' && 'Checking government API...'}
          {apiStatus === 'success' && `API connected: ${apiMessage}`}
          {apiStatus === 'error' && apiMessage}
        </div>
      )}

      <p className="privacy-note">
        Showing {visibleSchemes.length} of {matches.length} matching schemes.
      </p>

      <div className="service-grid">
        {visibleSchemes.map((scheme) => (
          

<article className="service-card scheme-result-card" key={scheme.id}>
  <div className="scheme-card-top">
    <span className="scheme-category">
      {scheme.primaryCategory || 'General'}
    </span>

    <span className="scheme-verification">
      {scheme.verificationStatus || 'Verification pending'}
    </span>
  </div>

  <h3>{scheme.name}</h3>

  <p className="scheme-ministry">
    {scheme.ministry || 'Ministry not specified'}
  </p>

  <p className="scheme-summary">
    {scheme.description || 'Scheme description not available.'}
  </p>

  <div className="scheme-card-footer">
    <span>Central Government</span>

    <button
      type="button"
      onClick={() => setSelectedScheme(scheme)}
    >
      View Details <ArrowUpRight size={15} />
    </button>
  </div>
</article>


        ))}
      </div>

      {matches.length === 0 && (
        <p>No schemes match your search. Try another keyword or filter.</p>
      )}

      {visibleCount < matches.length && (
        <div className="scheme-actions">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + 24)}
          >
            Load more schemes
          </button>
        </div>
      )}

{selectedScheme && (
  <div className="scheme-detail-overlay" onClick={() => setSelectedScheme(null)}>
    <div
      className="scheme-detail-modal"
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className="scheme-detail-close"
        onClick={() => setSelectedScheme(null)}
        aria-label="Close details"
      >
        ×
      </button>

      <span className="scheme-category">
        {selectedScheme.primaryCategory || 'General'}
      </span>

      <h2>{selectedScheme.name}</h2>

      <p>{selectedScheme.description || 'Description not available.'}</p>

      
<div className="scheme-detail-info">
  <p>
    <strong>Ministry:</strong>{' '}
    {selectedScheme.ministry || 'Not specified'}
  </p>

  {selectedScheme.department && (
    <p>
      <strong>Department:</strong> {selectedScheme.department}
    </p>
  )}

  {selectedScheme.schemeType &&
    !selectedScheme.schemeType.toLowerCase().includes('requires verification') && (
      <p>
        <strong>Scheme type:</strong> {selectedScheme.schemeType}
      </p>
    )}

  <p>
    <strong>Verification:</strong>{' '}
    {selectedScheme.verificationStatus || 'Pending'}
  </p>

  <p>
    <strong>Operational status:</strong>{' '}
    {selectedScheme.operationalStatus || 'Not verified'}
  </p>

  {selectedScheme.lastVerifiedDate && (
    <p>
      <strong>Last verified:</strong> {selectedScheme.lastVerifiedDate}
    </p>
  )}
</div>


      {selectedScheme.mySchemeUrl && (
        <a href={selectedScheme.mySchemeUrl} target="_blank" rel="noreferrer">
          View on myScheme
        </a>
      )}
      {selectedScheme.nationalPortalUrl && (
  <a href={selectedScheme.nationalPortalUrl} target="_blank" rel="noreferrer">
    National Portal
  </a>
)}

      {selectedScheme.ministryUrl && (
        <a href={selectedScheme.ministryUrl} target="_blank" rel="noreferrer">
          Visit Ministry Website
        </a>
      )}

      {selectedScheme.applicationUrl && (
        <a href={selectedScheme.applicationUrl} target="_blank" rel="noreferrer">
          Official Application Portal
        </a>
      )}
    </div>
  </div>
)}

    </section>
  )
}



// ----------------------------------------------------
// ELIGIBILITY CHECKER
// ----------------------------------------------------

function EligibilityPage({ profile = {} }) {
  const [selectedId, setSelectedId] = useState(
    schemes[0]?.id || ''
  )

  const [answers, setAnswers] = useState({})
  const [completedDocs, setCompletedDocs] = useState(
    () => readJSON('jansahayak-documents', {})
  )

  const selectedScheme = schemes.find(
    (scheme) => scheme.id === selectedId
  )

  const schemeAnswers = answers[selectedId] || {}
  const documents = Array.isArray(selectedScheme?.documents)
    ? selectedScheme.documents
    : []
  const done = completedDocs[selectedId] || []

  // These questions collect declarations only. They do not replace
  // official database checks or scheme-specific government verification.
  const questionSets = {
    'post-matric-scholarship': [
      {
        key: 'currentlyStudying',
        label: 'Are you currently enrolled in a recognised post-matric course?',
        options: ['Yes', 'No', 'Not sure'],
      },
      {
        key: 'institutionRecognition',
        label: 'Has your institution confirmed that it is eligible under this scholarship?',
        options: ['Yes', 'No', 'Not sure'],
      },
    ],
    'pm-kisan': [
      {
        key: 'landRecords',
        label: 'Are you recorded as a landholding farmer in the relevant land records?',
        options: ['Yes', 'No', 'Not sure'],
      },
      {
        key: 'pmKisanExclusion',
        label: 'Does any exclusion condition listed in the official PM-KISAN guidelines apply to you?',
        options: ['Yes', 'No', 'Not sure'],
      },
    ],
    'ayushman-bharat': [
      {
        key: 'pmjayBeneficiary',
        label: 'Have you checked your family’s beneficiary status through an authorised PM-JAY channel?',
        options: ['Yes, found in database', 'No, not found', 'Not checked'],
      },
    ],
    'pmay-urban': [
      {
        key: 'urbanHousehold',
        label: 'Does your household currently live in an urban area?',
        options: ['Yes', 'No', 'Not sure'],
      },
      {
        key: 'puccaHouse',
        label: 'Does any family member own a pucca house anywhere in India?',
        options: ['Yes', 'No', 'Not sure'],
      },
    ],
    'nsp-merit-scholarship': [
      {
        key: 'specificScholarship',
        label: 'Have you selected a specific scholarship from the National Scholarship Portal?',
        options: ['Yes', 'No'],
      },
    ],
  }

  const questions = questionSets[selectedId] || []

  function updateAnswer(key, value) {
    setAnswers((previous) => ({
      ...previous,
      [selectedId]: {
        ...(previous[selectedId] || {}),
        [key]: value,
      },
    }))
  }

  function toggleDocument(document) {
    const next = done.includes(document)
      ? done.filter((item) => item !== document)
      : [...done, document]

    const updated = {
      ...completedDocs,
      [selectedId]: next,
    }

    setCompletedDocs(updated)
    localStorage.setItem(
      'jansahayak-documents',
      JSON.stringify(updated)
    )
    recordActivity(`Eligibility document checklist updated for ${selectedScheme?.name || 'scheme'}`)
  }

  function incomeToAmount(value) {
    if (!value || String(value).toLowerCase().includes('prefer not')) {
      return null
    }

    const text = String(value).toLowerCase()
    if (text.includes('below')) return 100000
    if (text.includes('1 lakh')) return 250000
    if (text.includes('2.5 lakh')) return 500000
    if (text.includes('5 lakh')) return 800000
    if (text.includes('8 lakh')) return 1000000
    if (text.includes('above')) return 1000001
    return null
  }

  function buildAssessment() {
    if (!selectedScheme) return []

    const checks = []
    const add = (label, state, detail) => {
      checks.push({ label, state, detail })
    }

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

    // Profile-based checks for the Post-Matric sample record.
    if (selectedId === 'post-matric-scholarship') {
      if (!profile.education) {
        add('Education', 'unknown', 'Add your highest qualification to your profile.')
      } else if (educationRank[profile.education] >= educationRank['Class 10']) {
        add('Education', 'pass', `Your recorded qualification is ${profile.education}.`)
      } else {
        add('Education', 'fail', 'The sample catalogue lists education after Class 10.')
      }

      const income = incomeToAmount(profile.income)
      if (income === null) {
        add('Family income', 'unknown', 'Add your annual family income to your profile.')
      } else if (income <= 250000) {
        add('Family income', 'pass', 'Your selected income band is within the sample catalogue limit of ₹2.5 lakh.')
      } else {
        add('Family income', 'fail', 'Your selected income band is above the sample catalogue limit of ₹2.5 lakh.')
      }

      if (!profile.category || profile.category === 'Prefer not to say') {
        add('Social category', 'unknown', 'Add your social category to your profile or choose not to disclose it.')
      } else if (['SC', 'ST', 'OBC'].includes(profile.category)) {
        add('Social category', 'pass', `Your recorded category is ${profile.category}.`)
      } else {
        add('Social category', 'fail', 'The current sample record lists SC, ST and OBC categories. Check the specific scholarship notification.')
      }

      const studying = schemeAnswers.currentlyStudying
      add(
        'Current enrolment',
        !studying || studying === 'Not sure' ? 'unknown' : studying === 'Yes' ? 'pass' : 'fail',
        !studying || studying === 'Not sure'
          ? 'Please confirm whether you are currently enrolled in a post-matric course.'
          : studying === 'Yes'
            ? 'You have declared that you are currently enrolled. Course and institution rules still need verification.'
            : 'You have declared that you are not currently enrolled.'
      )

      const recognition = schemeAnswers.institutionRecognition
      add(
        'Institution eligibility',
        !recognition || recognition === 'Not sure' ? 'unknown' : recognition === 'Yes' ? 'unknown' : 'fail',
        !recognition || recognition === 'Not sure'
          ? 'Confirm whether your institution is covered by the specific scholarship.'
          : recognition === 'Yes'
            ? 'You report that the institution is eligible; this declaration needs official verification.'
            : 'You report that the institution is not eligible under this scholarship.'
      )
    }

    if (selectedId === 'pm-kisan') {
      if (profile.occupation === 'Farmer') {
        add('Occupation', 'pass', 'Your profile lists your occupation as Farmer.')
      } else if (profile.occupation) {
        add('Occupation', 'unknown', `Your profile lists ${profile.occupation}; family landholding eligibility needs review.`)
      } else {
        add('Occupation', 'unknown', 'Add your occupation to your profile.')
      }

      const land = schemeAnswers.landRecords
      add(
        'Landholding record',
        !land || land === 'Not sure' ? 'unknown' : land === 'Yes' ? 'unknown' : 'fail',
        !land || land === 'Not sure'
          ? 'Confirm the landholding details against the relevant land records.'
          : land === 'Yes'
            ? 'You declare that land records exist. Official land-record verification is required.'
            : 'You declare that you are not recorded as a landholding farmer.'
      )

      const exclusion = schemeAnswers.pmKisanExclusion
      add(
        'Exclusion conditions',
        !exclusion || exclusion === 'Not sure' ? 'unknown' : exclusion === 'Yes' ? 'fail' : 'unknown',
        !exclusion || exclusion === 'Not sure'
          ? 'Review all exclusion categories in the current PM-KISAN guidelines.'
          : exclusion === 'Yes'
            ? 'You declare that an exclusion condition applies.'
            : 'You declare that no exclusion applies; official checks are still required.'
      )
    }

    if (selectedId === 'ayushman-bharat') {
      const beneficiary = schemeAnswers.pmjayBeneficiary
      add(
        'PM-JAY beneficiary status',
        beneficiary === 'No, not found' ? 'unknown' : 'unknown',
        beneficiary === 'Yes, found in database'
          ? 'You report finding a beneficiary record. Confirm identity and entitlement through the authorised PM-JAY channel.'
          : beneficiary === 'No, not found'
            ? 'No beneficiary record was found in your check. Seek assistance through an authorised channel if you believe this is incorrect.'
            : 'Check the beneficiary database through an authorised PM-JAY channel. Profile income alone cannot establish eligibility.'
      )
    }

    if (selectedId === 'pmay-urban') {
      const urban = schemeAnswers.urbanHousehold
      add(
        'Urban household',
        !urban || urban === 'Not sure' ? 'unknown' : urban === 'Yes' ? 'pass' : 'fail',
        !urban || urban === 'Not sure'
          ? 'Confirm whether your household resides in an urban area.'
          : urban === 'Yes'
            ? 'You declare that your household resides in an urban area.'
            : 'You declare that your household does not reside in an urban area.'
      )

      const house = schemeAnswers.puccaHouse
      add(
        'Existing pucca house',
        !house || house === 'Not sure' ? 'unknown' : 'unknown',
        !house || house === 'Not sure'
          ? 'Provide household ownership details. The exact rule depends on the PMAY-U component.'
          : `You declared: ${house}. Verify household ownership against the applicable PMAY-U component rules.`
      )
    }

    if (selectedId === 'nsp-merit-scholarship') {
      const specific = schemeAnswers.specificScholarship
      add(
        'Specific scholarship selected',
        specific === 'Yes' ? 'unknown' : 'unknown',
        specific === 'Yes'
          ? 'A specific scholarship must be assessed using its own notification and criteria. This catalogue entry is only a discovery category.'
          : 'Select a specific scholarship on the National Scholarship Portal. This broad category has no single eligibility rule.'
      )
    }

    return checks
  }

  const checks = buildAssessment()
  const assessmentComplete = questions.every(
    (question) => Boolean(schemeAnswers[question.key])
  )
  const hasFailure = checks.some((check) => check.state === 'fail')
  const hasUnknown = checks.some((check) => check.state === 'unknown')

  const finalStatus = hasFailure
    ? 'Not eligible against the listed criteria'
    : hasUnknown
      ? 'Needs official verification'
      : 'Potentially eligible'

  const completedCount = done.length
  const documentCount = documents.length

  return (
    <section className="feature-page">
      <span className="section-kicker">RULE-BASED ASSESSMENT</span>
      <h2>Eligibility checker<span>.</span></h2>
      <p>
        We use your saved citizen profile first. Answer only the additional
        questions shown for the selected scheme. The result is preliminary
        and does not replace an official decision.
      </p>

      {schemes.length > 0 ? (
        <label className="profile-field">
          <span>Select scheme</span>
          <select
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            {schemes.map((scheme) => (
              <option key={scheme.id} value={scheme.id}>
                {scheme.name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>No schemes are available in the catalogue.</p>
      )}

      {selectedScheme && (
        <>
          <div className="profile-card">
            <h3>Your saved profile</h3>
            <p><strong>Name:</strong> {profile.name || 'Not provided'}</p>
            <p><strong>Age:</strong> {profile.age || 'Not provided'}</p>
            <p><strong>Gender:</strong> {profile.gender || 'Not provided'}</p>
            <p><strong>Occupation:</strong> {profile.occupation || 'Not provided'}</p>
            <p><strong>Education:</strong> {profile.education || 'Not provided'}</p>
            <p><strong>Annual family income:</strong> {profile.income || 'Not provided'}</p>
            <p><strong>BPL card:</strong> {profile.bpl || 'Not provided'}</p>
            <p><strong>Family members:</strong> {profile.familySize || 'Not provided'}</p>
            <p><strong>Category:</strong> {profile.category || 'Not provided'}</p>
            <p><strong>State / District:</strong> {[profile.state, profile.district].filter(Boolean).join(' / ') || 'Not provided'}</p>
            <p><strong>Area:</strong> {profile.area || 'Not provided'}</p>
            <p><strong>Disability:</strong> {profile.disability || 'Not provided'}</p>
            <p><strong>Minority benefit relevant:</strong> {profile.minority || 'Not provided'}</p>
            <p className="privacy-note">
              If any profile information is missing or outdated, update it
              using the profile control in the website header.
            </p>
          </div>

          {questions.length > 0 && (
            <div className="profile-card">
              <h3>Additional scheme questions</h3>
              <p>
                These are preliminary self-declarations. A response does
                not replace document checks or official verification.
              </p>

              {questions.map((question) => (
                <label className="profile-field" key={question.key}>
                  <span>{question.label}</span>
                  <select
                    value={schemeAnswers[question.key] || ''}
                    onChange={(event) =>
                      updateAnswer(question.key, event.target.value)
                    }
                  >
                    <option value="">Select an answer</option>
                    {question.options.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}

          <div className="profile-card">
            <h3>Eligibility condition assessment</h3>
            <p>
              Each condition is compared with your saved profile or your
              answers above.
            </p>

            {checks.map((check) => (
              <div className="eligibility-check" key={check.label}>
                <strong>{check.label}</strong>
                <span>
                  {check.state === 'pass'
                    ? 'Matched'
                    : check.state === 'fail'
                      ? 'Not matched'
                      : 'Needs verification'}
                </span>
                <p>{check.detail}</p>
              </div>
            ))}
          </div>

          {assessmentComplete && (
            <div
              className={`eligibility-final-result ${
                hasFailure
                  ? 'not-eligible'
                  : hasUnknown
                    ? 'needs-verification'
                    : 'eligible'
              }`}
              aria-live="polite"
            >
              <span>FINAL PRELIMINARY RESULT</span>
              <h2>{finalStatus}</h2>
              <p>
                {hasFailure
                  ? 'At least one listed condition does not match the information provided. Review the failed condition and the official scheme rules.'
                  : hasUnknown
                    ? 'You have completed the additional questions, but one or more conditions still require official records, documents or authority verification.'
                    : 'You appear to meet the conditions available in this prototype catalogue. This is not an approval or guarantee of benefit.'}
              </p>
              <p>
                Documents marked ready: {completedCount} of {documentCount}.
                Document checkboxes track preparation only; they do not
                determine eligibility.
              </p>
            </div>
          )}

          <div className="profile-card">
            <h3>Required documents</h3>
            <p>
              Tick the documents you have prepared. The official scheme
              notification may require additional or different documents.
            </p>

            {documents.length > 0 ? (
              documents.map((document) => (
                <label className="document-check" key={document}>
                  <input
                    type="checkbox"
                    checked={done.includes(document)}
                    onChange={() => toggleDocument(document)}
                  />
                  <span>{document}</span>
                </label>
              ))
            ) : (
              <p>No document list is available in the current catalogue.</p>
            )}

            <p className="privacy-note">
              {completedCount} of {documentCount} documents marked ready.
            </p>
          </div>

          <div className="profile-card">
            <h3>Scheme information</h3>
            <p>{selectedScheme.description}</p>
            <p><strong>Potential benefit:</strong> {selectedScheme.benefit}</p>
            <p><strong>Catalogue note:</strong> {selectedScheme.sample
              ? 'This is a sample catalogue entry. Verify the specific scheme component and current notification.'
              : 'Verify current eligibility conditions with the issuing authority.'}</p>

            {Array.isArray(selectedScheme.rules) && (
              <>
                <h4>Rules to verify</h4>
                <ul>
                  {selectedScheme.rules.map((rule, index) => (
                    <li key={index}>{rule}</li>
                  ))}
                </ul>
              </>
            )}

            {selectedScheme.officialUrl && (
              <h4>
                Official source:{' '}
                <a
                  href={selectedScheme.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {selectedScheme.sourceName || 'Open official portal'}
                </a>
              </h4>
            )}
          </div>
        </>
      )}
    </section>
  )
}

// ----------------------------------------------------
// DOCUMENT CHECKLIST
// ----------------------------------------------------

function DocumentsPage() {
  const [selectedId, setSelectedId] = useState(schemes[0]?.id || '')
  const [completed, setCompleted] = useState(
    () => readJSON('jansahayak-documents', {})
  )
  const [extractedText, setExtractedText] = useState('')
  const [storedFiles, setStoredFiles] = useState([])
  const [consentGiven, setConsentGiven] = useState(
    () => localStorage.getItem('jansahayak-document-consent') === 'yes'
  )
  const [consentChecked, setConsentChecked] = useState(false)
  const [pendingUpload, setPendingUpload] = useState(null)
  const [storageError, setStorageError] = useState('')
  const [busy, setBusy] = useState(false)

  const scheme = schemes.find(item => item.id === selectedId)
  const documents = Array.isArray(scheme?.documents) ? scheme.documents : []
  const done = completed[selectedId] || []
  const score = calculateReadiness(documents, done)

  const DB_NAME = 'jansahayak-document-vault'
  const STORE_NAME = 'documents'

  function openDocumentDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('This browser does not support local document storage.'))
        return
      }

      const request = indexedDB.open(DB_NAME, 1)

      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        }
      }

      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error || new Error('Could not open document storage.'))
    })
  }

  async function refreshStoredFiles() {
    try {
      const db = await openDocumentDB()
      const files = await new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readonly')
        const request = transaction.objectStore(STORE_NAME).getAll()
        request.onsuccess = () => resolve(request.result || [])
        request.onerror = () => reject(request.error)
      })
      db.close()
      setStoredFiles(files.sort((a, b) => b.savedAt - a.savedAt))
      setStorageError('')
    } catch (error) {
      setStorageError(error.message || 'Unable to read saved documents.')
    }
  }

  useEffect(() => {
    refreshStoredFiles()
  }, [])

  function normaliseDocumentName(value) {
    return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')
  }

  function filesForDocument(document) {
    const key = normaliseDocumentName(document)
    return storedFiles.filter(file =>
      file.documentKey === key || file.documentLabel === document
    )
  }

  function toggleDocument(document) {
    const next = done.includes(document)
      ? done.filter(item => item !== document)
      : [...done, document]

    const updated = { ...completed, [selectedId]: next }
    setCompleted(updated)
    localStorage.setItem('jansahayak-documents', JSON.stringify(updated))
    recordActivity(`Document checklist updated for ${scheme?.name || 'scheme'}`)
  }

  function requestUpload(document, event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const allowed = ['application/pdf', 'image/jpeg', 'image/png']
    const extensionAllowed = /\.(pdf|jpe?g|png)$/i.test(file.name)

    if (!allowed.includes(file.type) && !extensionAllowed) {
      setStorageError('Please upload a PDF, JPG, JPEG or PNG file.')
      return
    }

    if (file.size > 15 * 1024 * 1024) {
      setStorageError('The maximum file size is 15 MB per document.')
      return
    }

    setStorageError('')
    setPendingUpload({ document, file })

    if (!consentGiven) {
      setConsentChecked(false)
    } else {
      savePendingUpload({ document, file })
    }
  }

  async function savePendingUpload(upload) {
    if (!upload?.file || !scheme) return

    setBusy(true)
    setStorageError('')

    try {
      const db = await openDocumentDB()
      const record = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        documentLabel: upload.document,
        documentKey: normaliseDocumentName(upload.document),
        schemeId: selectedId,
        schemeName: scheme.name,
        fileName: upload.file.name,
        fileType: upload.file.type || 'application/octet-stream',
        fileSize: upload.file.size,
        savedAt: Date.now(),
        blob: upload.file,
      }

      await new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readwrite')
        transaction.objectStore(STORE_NAME).put(record)
        transaction.oncomplete = resolve
        transaction.onerror = () => reject(transaction.error)
        transaction.onabort = () => reject(transaction.error || new Error('Upload could not be saved.'))
      })

      db.close()

      if (!consentGiven) {
        localStorage.setItem('jansahayak-document-consent', 'yes')
        setConsentGiven(true)
      }

      const updated = {
        ...completed,
        [selectedId]: [...new Set([...(completed[selectedId] || []), upload.document])],
      }
      setCompleted(updated)
      localStorage.setItem('jansahayak-documents', JSON.stringify(updated))

      recordActivity(`Saved ${upload.document} in the document vault`)
      setPendingUpload(null)
      await refreshStoredFiles()
    } catch (error) {
      setStorageError(error.message || 'Unable to save this document. Check available browser storage.')
    } finally {
      setBusy(false)
    }
  }

  async function downloadStoredFile(file) {
    try {
      const url = URL.createObjectURL(file.blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = file.fileName
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
      recordActivity(`Downloaded ${file.fileName} from the document vault`)
    } catch {
      setStorageError('Unable to download this saved file.')
    }
  }

  async function deleteStoredFile(file) {
    try {
      const db = await openDocumentDB()
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readwrite')
        transaction.objectStore(STORE_NAME).delete(file.id)
        transaction.oncomplete = resolve
        transaction.onerror = () => reject(transaction.error)
      })
      db.close()
      await refreshStoredFiles()
      recordActivity(`Deleted ${file.fileName} from the document vault`)
    } catch {
      setStorageError('Unable to delete this saved file.')
    }
  }

  const guidance = {
  'aadhaar or accepted identity proof': 'Use an accepted identity document listed in the scheme notification. For Aadhaar services, use the official UIDAI portal or an authorised Aadhaar Seva Kendra. Do not upload Aadhaar unless the scheme requires it.',
  'income certificate': 'Usually issued by the state revenue department through its e-District / Aaple Sarkar / state service portal, or the competent Tehsildar / revenue authority. Exact issuing authority varies by state.',
  'caste certificate, where applicable': 'Apply through your state revenue department, e-District portal or authorised citizen service centre. Check whether a validity certificate is separately required.',
  'previous examination marksheet': 'Obtain it from your school, college, university or the relevant examination board portal.',
  'bank account details': 'Use a bank passbook first page, cancelled cheque or another proof specifically accepted by the scheme. Avoid storing full account details unless necessary.',
  'admission proof': 'Obtain an admission receipt, bonafide certificate or enrolment confirmation from your school, college or institution.',
  'identity proof': 'Use an identity document accepted by the relevant scheme. Check the official notification for permitted alternatives.',
  'landholding records': 'Obtain the relevant Record of Rights / 7-12 extract / land record from your state land records portal or revenue office.',
  'mobile number': 'Use the mobile number required for scheme registration and ensure it is accessible for official verification.',
  'beneficiary identification details': 'Check beneficiary status through the official PM-JAY portal, helpline or an authorised Ayushman Mitra at an empanelled hospital.',
  'any additional documents requested by the empanelled hospital': 'Ask the Ayushman Mitra or empanelled hospital for the exact documents required for the beneficiary and treatment.',
  'address proof': 'Use a proof accepted by the applicable PMAY-U component and listed in its current official guidelines.',
  'income documentation': 'Check the component-specific income proof requirements. The issuing authority may be the state revenue department or another authority named in the guidelines.',
  'household details': 'Prepare the household member details and identity information requested in the official application.',
  'property or land documents, where applicable': 'Obtain property or land records from the relevant municipal, registration or revenue authority, depending on the document requested.',
  'income certificate if required': 'Obtain it from the state revenue department or competent local authority if the specific scholarship asks for it.',
}
  function getGuidance(document) {
    const key = normaliseDocumentName(document)
    return guidance[key] || 'Check the selected scheme’s official notification for the accepted format, issuing authority and whether this document is mandatory.'
  }

  return (
    <section className="feature-page">
      <span className="section-kicker">DOCUMENT ASSISTANT</span>
      <h2>Get application-ready<span>.</span></h2>
      <p>
        Keep your scheme documents in one place. Files are stored in this
        browser on this device and can be downloaded again whenever needed.
      </p>

      {storageError && (
        <div className="document-storage-alert" role="alert">
          {storageError}
        </div>
      )}

      <div className="profile-card">
        <h3>Your document consent</h3>
        <p>
          Consent is requested once before the first upload. Your consent
          applies to future uploads on this browser until you clear this
          website’s browser data.
        </p>
        <p>
          Uploaded files are stored locally in this browser using IndexedDB.
          They are not uploaded to JANSAHAYAK servers and will not automatically
          appear on another device or browser. Anyone with access to this
          browser profile may be able to access them. Avoid uploading passwords,
          OTPs or documents that are not required.
        </p>
        <strong>
          {consentGiven ? 'Consent recorded on this browser.' : 'Consent not yet given.'}
        </strong>
      </div>

      {schemes.length > 0 && (
        <label className="profile-field">
          <span>Select scheme</span>
          <select
            value={selectedId}
            onChange={event => setSelectedId(event.target.value)}
          >
            {schemes.map(item => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
      )}

      {scheme && (
        <>
          <div className="profile-card">
            <h3>{scheme.name}</h3>

            <div className="readiness-meter">
              <strong>{score}%</strong>
              <span>Application readiness</span>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${score}%` }} />
              </div>
              <p>{done.length} of {documents.length} checklist items marked ready.</p>
            </div>

            <h3>Required documents</h3>
            {documents.length > 0 ? documents.map(document => {
              const linkedFiles = filesForDocument(document)
              return (
                <div className="document-assistant-item" key={document}>
                  <label className="document-check">
                    <input
                      type="checkbox"
                      checked={done.includes(document)}
                      onChange={() => toggleDocument(document)}
                    />
                    <span>{document}</span>
                  </label>

                  <details className="document-guidance">
                    <summary>Where to obtain this document</summary>
                    <p>{getGuidance(document)}</p>
                  </details>

                  <div className="document-upload-row">
                    <label className="document-upload-label">
                      <span>{linkedFiles.length ? 'Upload another copy' : 'Upload PDF / JPG'}</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        onChange={event => requestUpload(document, event)}
                      />
                    </label>
                    {linkedFiles.length > 0 && (
                      <span className="document-file-count">
                        {linkedFiles.length} saved file{linkedFiles.length === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>

                  {linkedFiles.map(file => (
                    <div className="stored-document-row" key={file.id}>
                      <div>
                        <strong>{file.fileName}</strong>
                        <small>
                          {(file.fileSize / 1024).toFixed(0)} KB · Saved {new Date(file.savedAt).toLocaleDateString()}
                        </small>
                      </div>
                      <button type="button" onClick={() => downloadStoredFile(file)}>
                        Download
                      </button>
                      <button type="button" onClick={() => deleteStoredFile(file)}>
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )
            }) : (
              <p>No document checklist is available for this scheme.</p>
            )}
          </div>
        </>
      )}

      <div className="profile-card">
        <h3>My document vault</h3>
        <p>Previously uploaded files remain available here, even when you change the selected scheme.</p>
        {storedFiles.length === 0 ? (
          <p>No files have been uploaded yet.</p>
        ) : (
          storedFiles.map(file => (
            <div className="stored-document-row" key={file.id}>
              <div>
                <strong>{file.fileName}</strong>
                <small>{file.documentLabel} · {file.schemeName}</small>
                <small>{(file.fileSize / 1024).toFixed(0)} KB</small>
              </div>
              <button type="button" onClick={() => downloadStoredFile(file)}>Download</button>
              <button type="button" onClick={() => deleteStoredFile(file)}>Delete</button>
            </div>
          ))
        )}
      </div>

      <div className="profile-card">
        <h3>Document text reader</h3>
        <p>
          Paste text extracted using a document scanner or OCR tool. Review
          it and copy it when needed. Avoid pasting Aadhaar numbers, bank
          account numbers, passwords or OTPs.
        </p>
        <textarea
          rows="5"
          value={extractedText}
          onChange={event => setExtractedText(event.target.value)}
          placeholder="Paste non-sensitive extracted document text here..."
        />
        <p><strong>Text length:</strong> {extractedText.length} characters</p>
        <button
          type="button"
          disabled={!extractedText.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(extractedText)
              recordActivity('Copied reviewed document text')
            } catch {
              setStorageError('Clipboard access was blocked by the browser. Select and copy the text manually.')
            }
          }}
        >
          Copy reviewed text
        </button>
      </div>

      {pendingUpload && !consentGiven && (
        <div className="document-consent-backdrop" role="presentation">
          <div className="document-consent-dialog" role="dialog" aria-modal="true" aria-labelledby="document-consent-title">
            <h3 id="document-consent-title">Consent for document storage</h3>
            <p>
              JANSAHAYAK will save <strong>{pendingUpload.file.name}</strong> in
              this browser on this device. The file is not sent to a server.
              You can download or delete it from your document vault. Browser
              data clearing, device loss or browser storage cleanup may remove it.
            </p>
            <label className="document-consent-check">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={event => setConsentChecked(event.target.checked)}
              />
              <span>I understand and consent to storing my selected documents in this browser.</span>
            </label>
            <div className="document-consent-actions">
              <button type="button" onClick={() => setPendingUpload(null)}>Cancel</button>
              <button
                type="button"
                disabled={!consentChecked || busy}
                onClick={() => savePendingUpload(pendingUpload)}
              >
                {busy ? 'Saving…' : 'Give consent and save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

// ----------------------------------------------------
// APPLICATION TRACKER
// ----------------------------------------------------

const TRACKER_STATUSES = [
  'Interested',
  'Preparing documents',
  'Ready to apply',
  'Submitted',
  'Under review',
  'Awaiting response',
  'Approved',
  'Rejected',
  'On hold',
]

function TrackerPage({
  applications = [],
  updateApplications,
}) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const emptyForm = {
    name: '',
    authority: '',
    referenceNumber: '',
    submittedDate: '',
    expectedResponseDate: '',
    applicationUrl: '',
    followUpDate: '',
    notes: '',
  }

  const [form, setForm] = useState(emptyForm)
  const [editForm, setEditForm] = useState(emptyForm)

  const safeApplications = Array.isArray(applications)
    ? applications.map((item) => ({
        ...item,
        name: item.name || item.schemeName || 'Untitled application',
        createdAt: item.createdAt || item.dateAdded || '',
        url: item.url || item.applicationUrl || '',
        history: Array.isArray(item.history) ? item.history : [],
      }))
    : []

  function saveApplications(next) {
    updateApplications?.(next)
  }

  function addManualApplication(event) {
    event.preventDefault()

    if (!form.name.trim()) return

    const now = new Date().toISOString()

    const newApplication = {
      id: crypto.randomUUID?.() || String(Date.now()),
      type: 'manual',
      name: form.name.trim(),
      schemeName: form.name.trim(),
      status: 'Interested',
      createdAt: now,
      dateAdded: now,
      authority: form.authority.trim(),
      referenceNumber: form.referenceNumber.trim(),
      submittedDate: form.submittedDate,
      expectedResponseDate: form.expectedResponseDate,
      applicationUrl: form.applicationUrl.trim(),
      url: form.applicationUrl.trim(),
      followUpDate: form.followUpDate,
      notes: form.notes.trim(),
      history: [
        {
          status: 'Interested',
          date: now,
          note: 'Application manually added',
        },
      ],
    }

    saveApplications([newApplication, ...safeApplications])
    setForm(emptyForm)
    setShowAddForm(false)
    recordActivity('Manual application added')
  }

  function updateStatus(id, status) {
    const now = new Date().toISOString()

    const next = safeApplications.map((item) => {
      if (item.id !== id) return item

      const previousStatus = item.status || 'Interested'

      if (previousStatus === status) return item

      return {
        ...item,
        status,
        history: [
          {
            status,
            date: now,
            note: `Status changed from ${previousStatus} to ${status}`,
          },
          ...item.history,
        ],
      }
    })

    saveApplications(next)
    recordActivity('Application tracker status updated')
  }

  function startEditing(item) {
    setEditingId(item.id)

    setEditForm({
      name: item.name || '',
      authority: item.authority || '',
      referenceNumber: item.referenceNumber || '',
      submittedDate: item.submittedDate || '',
      expectedResponseDate: item.expectedResponseDate || '',
      applicationUrl: item.applicationUrl || item.url || '',
      followUpDate: item.followUpDate || '',
      notes: item.notes || '',
    })
  }

  function saveDetails(event, id) {
    event.preventDefault()

    const next = safeApplications.map((item) =>
      item.id === id
        ? {
            ...item,
            name: editForm.name.trim(),
            schemeName: editForm.name.trim(),
            authority: editForm.authority.trim(),
            referenceNumber: editForm.referenceNumber.trim(),
            submittedDate: editForm.submittedDate,
            expectedResponseDate: editForm.expectedResponseDate,
            applicationUrl: editForm.applicationUrl.trim(),
            url: editForm.applicationUrl.trim(),
            followUpDate: editForm.followUpDate,
            notes: editForm.notes.trim(),
          }
        : item
    )

    saveApplications(next)
    setEditingId(null)
    recordActivity('Application details updated')
  }

  function deleteApplication(id) {
    if (!window.confirm('Remove this application from your tracker?')) {
      return
    }

    saveApplications(
      safeApplications.filter((item) => item.id !== id)
    )

    recordActivity('Application removed from tracker')
  }

  const total = safeApplications.length
  const submitted = safeApplications.filter(
    (item) => ['Submitted', 'Under review', 'Awaiting response'].includes(item.status)
  ).length
  const approved = safeApplications.filter(
    (item) => item.status === 'Approved'
  ).length
  const inProgress = safeApplications.filter(
    (item) =>
      ['Preparing documents', 'Ready to apply', 'On hold'].includes(item.status)
  ).length

  const filteredApplications = safeApplications.filter((item) => {
    const matchesSearch = [
      item.name,
      item.authority,
      item.referenceNumber,
    ]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesStatus =
      statusFilter === 'All' || item.status === statusFilter

    return matchesSearch && matchesStatus
  })

  return (
    <section className="feature-page tracker-page">
      <span className="section-kicker">YOUR APPLICATIONS</span>

      <h2>Application tracker<span>.</span></h2>

      <p>
        Keep all your government scheme applications organised,
        monitor progress and remember important follow-up dates.
      </p>

      <div className="tracker-summary">
        <div className="tracker-stat">
          <span>Total applications</span>
          <strong>{total}</strong>
        </div>

        <div className="tracker-stat">
          <span>In progress</span>
          <strong>{inProgress}</strong>
        </div>

        <div className="tracker-stat">
          <span>Submitted / awaiting</span>
          <strong>{submitted}</strong>
        </div>

        <div className="tracker-stat">
          <span>Approved</span>
          <strong>{approved}</strong>
        </div>
      </div>

      <div className="tracker-toolbar">
        <div>
          <h3>My applications</h3>
          <p>Applications saved from Scheme Finder and added manually.</p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((value) => !value)}
        >
          {showAddForm ? 'Close form' : '+ Add application'}
        </button>
      </div>

      {showAddForm && (
        <form className="profile-card tracker-form" onSubmit={addManualApplication}>
          <h3>Add an application manually</h3>

          <p>
            Use this for applications submitted through another portal,
            a government office or an offline process.
          </p>

          <label className="profile-field">
            <span>Scheme / application name *</span>
            <input
              required
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              placeholder="Enter scheme or application name"
            />
          </label>

          <label className="profile-field">
            <span>Department / authority</span>
            <input
              value={form.authority}
              onChange={(event) =>
                setForm({ ...form, authority: event.target.value })
              }
              placeholder="Department or government office"
            />
          </label>

          <label className="profile-field">
            <span>Application reference number</span>
            <input
              value={form.referenceNumber}
              onChange={(event) =>
                setForm({ ...form, referenceNumber: event.target.value })
              }
              placeholder="Reference / acknowledgement number"
            />
          </label>

          <div className="tracker-form-grid">
            <label className="profile-field">
              <span>Submission date</span>
              <input
                type="date"
                value={form.submittedDate}
                onChange={(event) =>
                  setForm({ ...form, submittedDate: event.target.value })
                }
              />
            </label>

            <label className="profile-field">
              <span>Expected response date</span>
              <input
                type="date"
                value={form.expectedResponseDate}
                onChange={(event) =>
                  setForm({ ...form, expectedResponseDate: event.target.value })
                }
              />
            </label>

            <label className="profile-field">
              <span>Follow-up date</span>
              <input
                type="date"
                value={form.followUpDate}
                onChange={(event) =>
                  setForm({ ...form, followUpDate: event.target.value })
                }
              />
            </label>
          </div>

          <label className="profile-field">
            <span>Application portal link</span>
            <input
              type="url"
              value={form.applicationUrl}
              onChange={(event) =>
                setForm({ ...form, applicationUrl: event.target.value })
              }
              placeholder="https://..."
            />
          </label>

          <label className="profile-field">
            <span>Notes / pending actions</span>
            <textarea
              rows="3"
              value={form.notes}
              onChange={(event) =>
                setForm({ ...form, notes: event.target.value })
              }
              placeholder="Add any important details or next steps..."
            />
          </label>

          <button type="submit">Save application</button>
        </form>
      )}

      {total > 0 && (
        <div className="tracker-filters">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search applications, department or reference number"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            {TRACKER_STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      )}

      {total === 0 && (
        <div className="profile-card tracker-empty">
          <BriefcaseBusiness size={30} />
          <h3>No applications yet</h3>
          <p>
            Save a scheme from Scheme Finder or use “Add application”
            to enter an application you have already submitted.
          </p>
        </div>
      )}

      {total > 0 && filteredApplications.length === 0 && (
        <div className="profile-card">
          <p>No applications match your search or selected status.</p>
        </div>
      )}

      <div className="tracker-list">
        {filteredApplications.map((item) => (
          <article className="profile-card tracker-item" key={item.id}>
            <div className="tracker-item-heading">
              <div>
                <span className="tracker-type">
                  {item.type === 'manual' ? 'MANUALLY ADDED' : 'SAVED SCHEME'}
                </span>
                <h3>{item.name}</h3>
                <p>
                  Added {item.createdAt
                    ? new Date(item.createdAt).toLocaleDateString()
                    : 'Date unavailable'}
                </p>
              </div>

              <button
                type="button"
                className="tracker-delete"
                onClick={() => deleteApplication(item.id)}
              >
                Remove
              </button>
            </div>

            <label className="profile-field">
              <span>Application status</span>
              <select
                value={item.status || 'Interested'}
                onChange={(event) =>
                  updateStatus(item.id, event.target.value)
                }
              >
                {TRACKER_STATUSES.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>

            {editingId === item.id ? (
              <form onSubmit={(event) => saveDetails(event, item.id)}>
                <label className="profile-field">
                  <span>Application name</span>
                  <input
                    required
                    value={editForm.name}
                    onChange={(event) =>
                      setEditForm({ ...editForm, name: event.target.value })
                    }
                  />
                </label>

                <label className="profile-field">
                  <span>Department / authority</span>
                  <input
                    value={editForm.authority}
                    onChange={(event) =>
                      setEditForm({ ...editForm, authority: event.target.value })
                    }
                  />
                </label>

                <label className="profile-field">
                  <span>Reference number</span>
                  <input
                    value={editForm.referenceNumber}
                    onChange={(event) =>
                      setEditForm({ ...editForm, referenceNumber: event.target.value })
                    }
                  />
                </label>

                <div className="tracker-form-grid">
                  <label className="profile-field">
                    <span>Submission date</span>
                    <input
                      type="date"
                      value={editForm.submittedDate}
                      onChange={(event) =>
                        setEditForm({ ...editForm, submittedDate: event.target.value })
                      }
                    />
                  </label>

                  <label className="profile-field">
                    <span>Expected response date</span>
                    <input
                      type="date"
                      value={editForm.expectedResponseDate}
                      onChange={(event) =>
                        setEditForm({ ...editForm, expectedResponseDate: event.target.value })
                      }
                    />
                  </label>

                  <label className="profile-field">
                    <span>Follow-up date</span>
                    <input
                      type="date"
                      value={editForm.followUpDate}
                      onChange={(event) =>
                        setEditForm({ ...editForm, followUpDate: event.target.value })
                      }
                    />
                  </label>
                </div>

                <label className="profile-field">
                  <span>Application portal link</span>
                  <input
                    type="url"
                    value={editForm.applicationUrl}
                    onChange={(event) =>
                      setEditForm({ ...editForm, applicationUrl: event.target.value })
                    }
                  />
                </label>

                <label className="profile-field">
                  <span>Notes / pending actions</span>
                  <textarea
                    rows="3"
                    value={editForm.notes}
                    onChange={(event) =>
                      setEditForm({ ...editForm, notes: event.target.value })
                    }
                  />
                </label>

                <div className="tracker-actions">
                  <button type="submit">Save details</button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="tracker-details">
                  {item.authority && (
                    <p><strong>Department:</strong> {item.authority}</p>
                  )}
                  {item.referenceNumber && (
                    <p><strong>Reference number:</strong> {item.referenceNumber}</p>
                  )}
                  {item.submittedDate && (
                    <p><strong>Submitted:</strong> {item.submittedDate}</p>
                  )}
                  {item.expectedResponseDate && (
                    <p><strong>Expected response:</strong> {item.expectedResponseDate}</p>
                  )}
                  {item.followUpDate && (
                    <p><strong>Follow-up date:</strong> {item.followUpDate}</p>
                  )}
                  {item.notes && (
                    <p><strong>Notes:</strong> {item.notes}</p>
                  )}
                </div>

                <div className="tracker-actions">
                  <button
                    type="button"
                    onClick={() => startEditing(item)}
                  >
                    Edit details
                  </button>

                  {(item.applicationUrl || item.url) && (
                    <a
                      href={item.applicationUrl || item.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open application portal <ArrowUpRight size={15} />
                    </a>
                  )}
                </div>
              </>
            )}

            <details className="tracker-history">
              <summary>Application history ({item.history.length})</summary>

              {item.history.length > 0 ? (
                <ol>
                  {item.history.map((entry, index) => (
                    <li key={`${entry.date}-${index}`}>
                      <strong>{entry.status}</strong>
                      <span>
                        {entry.date
                          ? new Date(entry.date).toLocaleString()
                          : 'Date unavailable'}
                      </span>
                      {entry.note && <p>{entry.note}</p>}
                    </li>
                  ))}
                </ol>
              ) : (
                <p>No status history recorded yet.</p>
              )}
            </details>
          </article>
        ))}
      </div>

      <p className="privacy-note">
        Your tracker entries are saved in this browser using local storage.
        They are not submitted to government departments by JANSAHAYAK.
      </p>
    </section>
  )
}

// ----------------------------------------------------
// JANSAHAYAK ASSISTANT
// ----------------------------------------------------



function AssistantPage({ profile = {} }) {
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [streaming, setStreaming] = useState(false)

  const [messages, setMessages] = useState([
    {
      from: 'assistant',
      text: 'Namaste! I am JANSAHAYAK SAATHI. Ask me about government schemes, eligibility, benefits or application documents.',
    },
  ])

  async function answerQuestion(value) {
    const text = String(value || '').trim()

    if (!text || loading) return

    const previousMessages = messages

    setQuestion('')
    setLoading(true)
    setStreaming(false)

    setMessages((previous) => [
      ...previous,
      { from: 'user', text },
    ])

    let assistantMessageStarted = false

    function startAssistantMessage() {
      if (assistantMessageStarted) return
      assistantMessageStarted = true
      setMessages((previous) => [
        ...previous,
        { from: 'assistant', text: '' },
      ])
    }

    function appendAssistantText(chunk) {
      if (!chunk) return
      startAssistantMessage()

      setMessages((previous) => {
        const next = [...previous]
        const lastIndex = next.length - 1

        if (lastIndex >= 0 && next[lastIndex].from === 'assistant') {
          next[lastIndex] = {
            ...next[lastIndex],
            text: next[lastIndex].text + chunk,
          }
        }

        return next
      })
    }

    function replaceLastAssistantText(message) {
      setMessages((previous) => {
        const next = [...previous]
        const lastIndex = next.length - 1

        if (lastIndex >= 0 && next[lastIndex].from === 'assistant') {
          next[lastIndex] = {
            ...next[lastIndex],
            text: message,
          }
          return next
        }

        return [...next, { from: 'assistant', text: message }]
      })
    }

    try {
      const baseURL = import.meta.env.DEV
        ? 'http://localhost:3001'
        : ''

      const response = await fetch(
        `${baseURL}/api/assistant/chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream, application/json',
          },
          body: JSON.stringify({
            message: text,
            profile,
            history: previousMessages
              .filter(
                (item) =>
                  item.from === 'user' ||
                  item.from === 'assistant'
              )
              .slice(-10)
              .map((item) => ({
                role: item.from === 'assistant' ? 'model' : 'user',
                text: item.text,
              })),
            schemes,
          }),
        }
      )

      if (!response.ok) {
        const errorText = await response.text()
        let errorMessage = `Request failed with status ${response.status}.`

        try {
          const errorData = JSON.parse(errorText)
          errorMessage = errorData.message || errorMessage
        } catch {
          if (errorText.trim()) errorMessage = errorText.slice(0, 500)
        }

        throw new Error(errorMessage)
      }

      const contentType = response.headers.get('content-type') || ''

      // Backward compatibility: accept a normal JSON response too.
      if (contentType.includes('application/json')) {
        const data = await response.json()

        if (!data.success || !data.reply) {
          throw new Error(data.message || 'The AI service returned no answer.')
        }

        replaceLastAssistantText(data.reply)
      } else {
        if (!response.body) {
          throw new Error('Streaming is not supported by this browser response.')
        }

        setStreaming(true)

        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let receivedDoneEvent = false
        let streamError = ''

        function processSSEBlock(block) {
          const dataLines = block
            .split(/\r?\n/)
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim())

          if (!dataLines.length) return

          const payloadText = dataLines.join('\n').trim()
          if (!payloadText) return

          let eventData
          try {
            eventData = JSON.parse(payloadText)
          } catch {
            throw new Error('The server sent an invalid streaming event.')
          }

          if (eventData.type === 'chunk') {
            appendAssistantText(eventData.text || '')
          } else if (eventData.type === 'done') {
            receivedDoneEvent = true
          } else if (eventData.type === 'error') {
            streamError = eventData.message || 'The AI assistant encountered an error.'
          }
        }

        while (true) {
          const { value: chunk, done } = await reader.read()

          if (done) break

          buffer += decoder.decode(chunk, { stream: true })

          const blocks = buffer.split(/\r?\n\r?\n/)
          buffer = blocks.pop() || ''

          for (const block of blocks) {
            processSSEBlock(block)
          }
        }

        buffer += decoder.decode()

        if (buffer.trim()) {
          processSSEBlock(buffer)
        }

        if (streamError) {
          throw new Error(streamError)
        }

        if (!receivedDoneEvent) {
          throw new Error('The AI stream ended before completion. Please try again.')
        }

        if (!assistantMessageStarted) {
          replaceLastAssistantText(
            'The server completed the request but did not send any answer text. Please check the backend streaming service.'
          )
        }
      }

      recordActivity('Used the Gemini-powered scheme assistant')
    } catch (error) {
      const message = `Sorry, I could not connect to JANSAHAYAK AI. ${error.message || 'Please try again.'}`

      if (assistantMessageStarted) {
        replaceLastAssistantText(message)
      } else {
        setMessages((previous) => [
          ...previous,
          { from: 'assistant', text: message },
        ])
      }
    } finally {
      setStreaming(false)
      setLoading(false)
    }
  }

  function startVoice() {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      window.alert(
        'Speech recognition is not supported in this browser. Try Chrome.'
      )
      return
    }

    const recognition = new SpeechRecognition()

    recognition.lang =
      localStorage.getItem('jansahayak-language') ||
      'hi-IN'

    recognition.onresult = (event) => {
      setQuestion(event.results[0][0].transcript)
    }

    recognition.start()
  }

  function speakLastAnswer() {
    const last = [...messages]
      .reverse()
      .find((item) => item.from === 'assistant' && item.text)

    if (!last || !window.speechSynthesis) return

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(last.text)

    utterance.lang =
      localStorage.getItem('jansahayak-language') ||
      'en-IN'

    window.speechSynthesis.speak(utterance)
  }

  return (
    <section className="feature-page">
      <span className="section-kicker">
        JANSAHAYAK SAATHI
      </span>

      <h2>
        Ask in simple language<span>.</span>
      </h2>

      <p>
        Your AI-powered citizen assistant for government
        schemes, eligibility, benefits and application guidance.
      </p>

      <div className="chat-panel profile-card">
        <div className="chat-messages">
          {messages.map((message, index) => (
            <div
              className={`chat-message ${message.from}`}
              key={index}
            >
              <strong>
                {message.from === 'assistant'
                  ? 'JANSAHAYAK'
                  : 'You'}
              </strong>

              <div className="chat-markdown">
  <ReactMarkdown remarkPlugins={[remarkGfm]}>
    {message.text || (streaming && index === messages.length - 1 ? '…' : '')}
  </ReactMarkdown>
</div>
            </div>
          ))}

          {loading && !streaming && (
            <div className="chat-message assistant">
              <strong>JANSAHAYAK</strong>
              <p>Connecting to JANSAHAYAK AI...</p>
            </div>
          )}
        </div>

        <div className="chat-input-row">
          <input
            value={question}
            onChange={(event) =>
              setQuestion(event.target.value)
            }
            onKeyDown={(event) =>
              event.key === 'Enter' &&
              answerQuestion(question)
            }
            placeholder="Ask about a government scheme..."
            disabled={loading}
          />

          <button
            type="button"
            onClick={startVoice}
            aria-label="Speak question"
            disabled={loading}
          >
            <Mic size={18} />
          </button>

          <button
            type="button"
            onClick={() => answerQuestion(question)}
            disabled={loading || !question.trim()}
          >
            {loading ? 'Please wait...' : 'Send'}
          </button>

          <button
            type="button"
            onClick={speakLastAnswer}
            disabled={!messages.some((item) => item.from === 'assistant' && item.text)}
          >
            Read aloud
          </button>
        </div>
      </div>

      <p className="privacy-note">
        {profile.name
          ? `Profile name: ${profile.name}`
          : 'You are using guest mode.'}
        {' '}Your assistant uses relevant profile information
        to provide guidance. Do not share Aadhaar numbers,
        OTPs or passwords.
      </p>
    </section>
  )
}


// ----------------------------------------------------
// OPPORTUNITIES AND WHAT-IF SIMULATOR
// ----------------------------------------------------

function OpportunityPage({ profile = {} }) {
  const [schemeId, setSchemeId] = useState(
    schemes[0]?.id || ''
  )

  const [income, setIncome] = useState(
    profile.income || 'Below ₹1 lakh'
  )

  const [education, setEducation] = useState(
    profile.education || 'Class 12'
  )

  const scheme = schemes.find(
    (item) => item.id === schemeId
  )

  const simulation = scheme
    ? getWhatIfResult(scheme, profile, { income, education })
    : null

  const [familyMembers, setFamilyMembers] = useState(
    () => readJSON('jansahayak-family', [])
  )

  function addFamilyMember() {
    const name = window.prompt(
      'Enter a family member name or label (avoid sensitive details):'
    )

    if (!name?.trim()) return

    const next = [
      ...familyMembers,
      {
        id: crypto.randomUUID
          ? crypto.randomUUID()
          : String(Date.now()),
        name: name.trim(),
      },
    ]

    setFamilyMembers(next)

    localStorage.setItem(
      'jansahayak-family',
      JSON.stringify(next)
    )

    recordActivity('Family member label added')

    window.alert('Family member label saved in this browser.')
  }

  const matchingResults = findMatchingSchemes(
    schemes,
    profile
  )

  const potentialMatches = (
    Array.isArray(matchingResults) ? matchingResults : []
  ).filter(
    (item) => item?.result?.status === 'Potential match'
  ).length

  return (
    <section className="feature-page">
      <span className="section-kicker">
        OPPORTUNITY INTELLIGENCE
      </span>

      <h2>
        Discover your next opportunity<span>.</span>
      </h2>

      <p>
        These are prototype insights based on the sample catalogue
        and details you choose to provide.
      </p>

      <div className="service-grid">
        <article className="service-card">
          <CalendarClock size={25} />

          <h3>Deadline radar</h3>

          <p>
            No verified live deadlines are configured yet. Always check
            the official portal for current dates.
          </p>
        </article>

        <article className="service-card">
          <Lightbulb size={25} />

          <h3>Future opportunity detection</h3>

          <p>
            Keep your education, age and occupation updated to discover
            schemes when your circumstances change.
          </p>
        </article>

        <article className="service-card">
          <Users size={25} />

          <h3>Family benefit mapping</h3>

          <p>
            Family members may qualify for different schemes. Add each
            person's details separately before making a match.
          </p>

          <button type="button" onClick={addFamilyMember}>
            Add family member
          </button>

          <small>
            {familyMembers.length} family member labels saved
          </small>
        </article>
      </div>

      <div className="profile-card">
        <h3>What-if simulator</h3>

        <p>
          Change hypothetical details and compare the preliminary result.
        </p>

        {schemes.length > 0 && (
          <>
            <label className="profile-field">
              <span>Scheme</span>

              <select
                value={schemeId}
                onChange={(event) => setSchemeId(event.target.value)}
              >
                {schemes.map((item, index) => (
                  <option
                    key={item.id || index}
                    value={item.id}
                  >
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="profile-field">
              <span>Simulated family income</span>

              <select
                value={income}
                onChange={(event) => setIncome(event.target.value)}
              >
                {[
                  'Below ₹1 lakh',
                  '₹1 lakh – ₹2.5 lakh',
                  '₹2.5 lakh – ₹5 lakh',
                  '₹5 lakh – ₹8 lakh',
                  '₹8 lakh – ₹10 lakh',
                  'Above ₹10 lakh',
                ].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label className="profile-field">
              <span>Simulated education</span>

              <select
                value={education}
                onChange={(event) => setEducation(event.target.value)}
              >
                {[
                  'No formal education',
                  'Class 10',
                  'Class 12',
                  'Diploma',
                  'Graduate',
                  'Postgraduate',
                  'Doctorate',
                ].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </>
        )}

        {simulation && (
          <div className="what-if-results">
            <p>
              <strong>Current profile:</strong>{' '}
              {simulation.before.status}
            </p>

            <p>
              <strong>Simulated profile:</strong>{' '}
              {simulation.after.status}
            </p>

            <p>
              This is a hypothetical comparison, not a government
              eligibility decision.
            </p>
          </div>
        )}
      </div>

      <div className="profile-card">
        <h3>Reverse eligibility engine</h3>

        <p>
          Instead of searching for a scheme by name, start with your
          profile. The Scheme Finder ranks the sample catalogue by
          potential match and highlights missing information.
        </p>

        <strong>
          {potentialMatches} potential matches in the current sample catalogue
        </strong>
      </div>

      <div className="profile-card">
        <h3>Hidden benefits discovery</h3>

        <p>
          We will surface related benefits when verified scheme
          relationships and family rules are added. This prototype does
          not assume that one scheme automatically grants another benefit.
        </p>
      </div>
    </section>
  )
}

// ----------------------------------------------------
// PRIVACY DASHBOARD
// ----------------------------------------------------

function PrivacyPage() {
  const [consents, setConsents] = useState(
    () =>
      readJSON('jansahayak-consent', {
        profile: true,
        activity: true,
        voice: false,
      })
  )

  const [history, setHistory] = useState(
    () => readJSON('jansahayak-activity', [])
  )

  function updateConsent(key, value) {
    const next = {
      ...consents,
      [key]: value,
    }

    setConsents(next)

    localStorage.setItem(
      'jansahayak-consent',
      JSON.stringify(next)
    )

    recordActivity(`Privacy consent changed: ${key}`)

    setHistory(readJSON('jansahayak-activity', []))
  }

  function exportData() {
    const data = {
      profile: readJSON('jansahayak-profile', {}),
      applications: readJSON('jansahayak-applications', []),
      documents: readJSON('jansahayak-documents', {}),
      activity: readJSON('jansahayak-activity', []),
      consent: consents,
    }

    const blob = new Blob(
      [JSON.stringify(data, null, 2)],
      { type: 'application/json' }
    )

    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download = 'jansahayak-my-data.json'
    anchor.click()

    URL.revokeObjectURL(url)
  }

  function clearData() {
    if (
      !window.confirm(
        'Clear your JANSAHAYAK prototype data from this browser?'
      )
    ) {
      return
    }

    [
      'jansahayak-profile',
      'jansahayak-applications',
      'jansahayak-documents',
      'jansahayak-activity',
      'jansahayak-family',
      'jansahayak-human-help',
      'jansahayak-consent',
    ].forEach((key) => localStorage.removeItem(key))

    window.location.reload()
  }

  return (
    <section className="feature-page">
      <span className="section-kicker">
        YOUR DATA, YOUR CHOICE
      </span>

      <h2>
        Privacy dashboard<span>.</span>
      </h2>

      <p>
        Review local prototype preferences and the activity recorded
        in this browser.
      </p>

      <div className="profile-card">
        <h3>Consent settings</h3>

        {[
          ['profile', 'Save profile details in this browser'],
          ['activity', 'Keep local activity history'],
          ['voice', 'Allow voice features when supported'],
        ].map(([key, label]) => (
          <label className="document-check" key={key}>
            <input
              type="checkbox"
              checked={Boolean(consents[key])}
              onChange={(event) =>
                updateConsent(key, event.target.checked)
              }
            />

            <span>{label}</span>
          </label>
        ))}
      </div>

      <div className="profile-card">
        <h3>Data controls</h3>

        <button type="button" onClick={exportData}>
          <Download size={17} /> Export my data
        </button>

        <button type="button" onClick={clearData}>
          <Trash2 size={17} /> Clear prototype data
        </button>
      </div>

      <div className="profile-card">
        <h3>Activity history</h3>

        {history.length === 0 ? (
          <p>No activity recorded yet.</p>
        ) : (
          history.map((item, index) => (
            <div
              className="activity-row"
              key={item.id || index}
            >
              <History size={17} />

              <span>{item.action}</span>

              <small>
                {item.date
                  ? new Date(item.date).toLocaleString()
                  : ''}
              </small>
            </div>
          ))
        )}
      </div>

      <p className="privacy-note">
        These settings control local prototype storage only. They are
        not a substitute for server-side access controls, encrypted
        storage or a production consent-management system.
      </p>
    </section>
  )
}

// ----------------------------------------------------
// HUMAN ASSISTANCE
// ----------------------------------------------------


function HumanHelpPage() {
  const [form, setForm] = useState({
    name: '',
    contact: '',
    topic: '',
    details: '',
  })

  const [submitted, setSubmitted] = useState(false)
  const [submittedRequestId, setSubmittedRequestId] = useState('')
  const [trackingId, setTrackingId] = useState('')
  const [trackingResult, setTrackingResult] = useState(null)
  const [speechLanguage, setSpeechLanguage] = useState('en-IN')
  const [listeningField, setListeningField] = useState(null)
  const [speechError, setSpeechError] = useState('')

  const recognitionRef = useRef(null)

  function stopSpeech() {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setListeningField(null)
  }

  function startSpeech(field) {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setSpeechError(
        'Speech recognition is not supported in this browser. Please use Google Chrome.'
      )
      return
    }

    if (listeningField === field) {
      stopSpeech()
      return
    }

    stopSpeech()
    setSpeechError('')

    const recognition = new SpeechRecognition()

    recognition.lang = speechLanguage
    recognition.continuous = true
    recognition.interimResults = false

    recognition.onstart = () => {
      setListeningField(field)
    }

    recognition.onresult = (event) => {
      let transcript = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript
        }
      }

      if (transcript.trim()) {
        setForm((previous) => ({
          ...previous,
          [field]: previous[field]
            ? `${previous[field]} ${transcript.trim()}`
            : transcript.trim(),
        }))
      }
    }

    recognition.onerror = (event) => {
      setSpeechError(
        event.error === 'not-allowed'
          ? 'Microphone permission denied. Please allow microphone access.'
          : `Speech recognition error: ${event.error}`
      )
      setListeningField(null)
      recognitionRef.current = null
    }

    recognition.onend = () => {
      setListeningField(null)
      recognitionRef.current = null
    }

    recognitionRef.current = recognition
    recognition.start()
  }

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
        recognitionRef.current = null
      }
    }
  }, [])

  function submit(event) {
    event.preventDefault()
    stopSpeech()

    const requests = readJSON('jansahayak-human-help', [])
    const requestId = `JS-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
    const newRequest = {
      ...form,
      id: requestId,
      createdAt: new Date().toISOString(),
      status: 'Submitted locally - awaiting review',
    }

    requests.unshift(newRequest)
    localStorage.setItem('jansahayak-human-help', JSON.stringify(requests))

    setSubmittedRequestId(requestId)
    setTrackingResult(newRequest)
    recordActivity('Human assistance request saved locally')
    setSubmitted(true)
  }

  function renderVoiceButton(field) {
    const isListening = listeningField === field

    return (
      <button
        type="button"
        className={`voice-input-button ${isListening ? 'is-listening' : ''}`}
        onClick={() => startSpeech(field)}
      >
        <Mic size={17} />
        {isListening ? 'Stop speaking' : 'Speak'}
      </button>
    )
  }

  return (
    <section className="feature-page">
      <span className="section-kicker">HUMAN SUPPORT</span>

      <h2>
        Talk to a person<span>.</span>
      </h2>

      <p>
        Save a request for assistance. This prototype does not yet send
        it to a support team.
      </p>

      {submitted ? (
        <div className="profile-card">
          <CheckCircle2 size={30} />

          <h3>Your request ID</h3>

          <p className="request-reference-id"><strong>{submittedRequestId}</strong></p>
          <p>Save this ID to check the request status on this device.</p>
          <p>
            <strong>Status:</strong> Submitted locally - awaiting review.
            This prototype stores requests in this browser; it does not send
            them to a government office or human support team.
          </p>
          <button type="button" onClick={() => navigator.clipboard?.writeText(submittedRequestId)}>
            Copy request ID
          </button>

          <button
            type="button"
            onClick={() => {
              setSubmitted(false)
              setForm({
                name: '',
                contact: '',
                topic: '',
                details: '',
              })
            }}
          >
            Create another request
          </button>
        </div>
      ) : (
        <form className="profile-card" onSubmit={submit}>
          <label className="profile-field">
            <span>Speech language</span>
            <select
              value={speechLanguage}
              onChange={(event) => setSpeechLanguage(event.target.value)}
              disabled={listeningField !== null}
            >
              <option value="en-IN">English</option>
              <option value="hi-IN">हिन्दी (Hindi)</option>
              <option value="mr-IN">मराठी (Marathi)</option>
            </select>
          </label>

          {[
            ['name', 'Name'],
            ['contact', 'Contact detail (optional)'],
            ['topic', 'What do you need help with?'],
          ].map(([key, label]) => (
            <label className="profile-field" key={key}>
              <span>{label}</span>
              <input
                required={key !== 'contact'}
                type="text"
                value={form[key]}
                onChange={(event) =>
                  setForm({
                    ...form,
                    [key]: event.target.value,
                  })
                }
              />

              {key === 'topic' && renderVoiceButton('topic')}
            </label>
          ))}

          <label className="profile-field">
            <span>Explain your question</span>
            <textarea
              rows="4"
              required
              value={form.details}
              onChange={(event) =>
                setForm({
                  ...form,
                  details: event.target.value,
                })
              }
            />

            {renderVoiceButton('details')}
          </label>

          {speechError && (
            <p role="alert" className="speech-error">
              {speechError}
            </p>
          )}

          {listeningField && (
            <p className="speech-listening">
              <span className="recording-dot" />
              Listening... Speak clearly, then press Stop speaking.
            </p>
          )}

          <button type="submit">
            Save assistance request
          </button>
        </form>
      )}

      <div className="profile-card request-tracking-card" style={{ marginTop: 24 }}>
        <h3>Track an assistance request</h3>
        <p>Enter the request ID you received. Tracking is available on the same browser where the request was submitted.</p>
        <label className="profile-field">
          <span>Request ID</span>
          <input value={trackingId} onChange={(event) => { setTrackingId(event.target.value); setTrackingResult(null) }} placeholder="e.g. JS-123456789-ABCDE" />
        </label>
        <button type="button" onClick={() => {
          const found = readJSON('jansahayak-human-help', []).find((item) => item.id.toLowerCase() === trackingId.trim().toLowerCase())
          setTrackingResult(found || { notFound: true })
        }}>Check status</button>
        {trackingResult && (trackingResult.notFound ? (
          <p role="status">No matching request was found in this browser.</p>
        ) : (
          <div role="status" style={{ marginTop: 12 }}>
            <p><strong>Request ID:</strong> {trackingResult.id}</p>
            <p><strong>Status:</strong> {trackingResult.status}</p>
            <p><strong>Submitted:</strong> {new Date(trackingResult.createdAt).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </section>
  )
}


// ----------------------------------------------------
// MAIN FEATURE PAGE ROUTER
// ----------------------------------------------------

export default function FeaturePages({
  page,
  profile = {},
  applications = [],
  updateApplications,
  onTrack,
  onTrackScheme,
}) {
  const trackScheme = onTrack || onTrackScheme

  const [online, setOnline] = useState(
    () => navigator.onLine
  )

  // Correctly register and clean up online/offline listeners.
  useEffect(() => {
    const onlineHandler = () => setOnline(true)
    const offlineHandler = () => setOnline(false)

    window.addEventListener('online', onlineHandler)
    window.addEventListener('offline', offlineHandler)

    return () => {
      window.removeEventListener('online', onlineHandler)
      window.removeEventListener('offline', offlineHandler)
    }
  }, [])

  const pages = {
    schemes: (
      <SchemesPage
        profile={profile}
        onTrack={onTrack}
      />
    ),

    eligibility: (
      <EligibilityPage profile={profile} />
    ),

    documents: <DocumentsPage />,

    tracker: (
      <TrackerPage
        applications={applications}
        updateApplications={updateApplications}
      />
    ),

    assistant: (
      <AssistantPage profile={profile} />
    ),

    opportunities: (
      <OpportunityPage profile={profile} />
    ),

    privacy: <PrivacyPage />,

    human: <HumanHelpPage />,
  }

  return (
    <>
      <div className="offline-status">
        {online ? (
          <CheckCircle2 size={16} />
        ) : (
          <WifiOff size={16} />
        )}

        {online
          ? 'You are online. Saved prototype data remains in this browser.'
          : 'Offline mode: local prototype features remain available.'}
      </div>

      {pages[page] || (
        <SchemesPage
          profile={profile}
          onTrack={onTrack}
        />
      )}
    </>
  )
}
