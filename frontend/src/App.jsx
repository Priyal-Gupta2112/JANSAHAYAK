import { useEffect, useState } from 'react'
import {
  Search,
  Globe2,
  ArrowRight,
  ArrowUpRight,
  Check,
  FileText,
  UserRound,
  BriefcaseBusiness,
  ShieldCheck,
  MessageCircle,
  Mic,
  Users,
  Sparkles,
  ClipboardCheck,
  Bell,
  History,
  HeartHandshake,
  Languages,
  Menu,
  X,
} from 'lucide-react'

import LanguageSelection from './components/LanguageSelection'
import Profile from './components/Profile'
import FeaturePages from './components/FeaturePages'
import { schemes } from './data/schemes'

function readLocalStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key)
    return stored ? JSON.parse(stored) : fallback
  } catch {
    return fallback
  }
}

function readStoredProfile() {
  return readLocalStorage('jansahayak-profile', {})
}

function readStoredApplications() {
  return readLocalStorage('jansahayak-applications', [])
}

export default function App() {
  // Remember the selected language so refresh opens the dashboard.
  const [screen, setScreen] = useState(() =>
    localStorage.getItem('jansahayak-language') ? 'home' : 'language'
  )

  const [selectedLanguage, setSelectedLanguage] = useState(() => {
    const saved = localStorage.getItem('jansahayak-language')
    return saved || 'en'
  })

  const [activePage, setActivePage] = useState(() =>
    localStorage.getItem('jansahayak-active-page') || 'home'
  )
  const [showProfile, setShowProfile] = useState(false)

  const [profile, setProfile] = useState(readStoredProfile)
  const [applications, setApplications] = useState(readStoredApplications)

  useEffect(() => {
    if (screen === 'home') {
      localStorage.setItem('jansahayak-active-page', activePage)
    }
  }, [activePage, screen])

  function handleLanguageContinue(language) {
    const languageToSave = language || selectedLanguage

    setSelectedLanguage(languageToSave)
    localStorage.setItem('jansahayak-language', languageToSave)

    setActivePage('home')
    localStorage.setItem('jansahayak-active-page', 'home')
    setScreen('home')
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }

  function handleChangeLanguage() {
    setScreen('language')
    setActivePage('home')
    localStorage.setItem('jansahayak-active-page', 'home')
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }

  function handleSaveProfile(updatedProfile) {
    try {
      localStorage.setItem(
        'jansahayak-profile',
        JSON.stringify(updatedProfile)
      )

      setProfile(updatedProfile)
      setShowProfile(false)
    } catch {
      window.alert('Your profile could not be saved. Please try again.')
    }
  }

 function handleTrackScheme(scheme) {
  if (!scheme) return

  const existing = applications.find(
    (item) => item.schemeId === scheme.id
  )

  if (existing) {
    window.alert('This scheme is already in your Application Tracker.')
    return
  }

  const now = new Date().toISOString()

  const newApplication = {
    id: crypto.randomUUID?.() || String(Date.now()),
    type: 'scheme',
    schemeId: scheme.id,
    name: scheme.name || scheme.title || 'Government Scheme',
    schemeName: scheme.name || scheme.title || 'Government Scheme',
    status: 'Interested',
    createdAt: now,
    dateAdded: now,
    url: scheme.officialUrl || '',
    referenceNumber: '',
    submittedDate: '',
    expectedResponseDate: '',
    authority: '',
    applicationUrl: scheme.officialUrl || '',
    notes: '',
    followUpDate: '',
    history: [
      {
        status: 'Interested',
        date: now,
        note: 'Added to Application Tracker',
      },
    ],
  }

  handleUpdateApplications([newApplication, ...applications])

  window.alert('Scheme added to your Application Tracker.')
}

  function handleUpdateApplications(updatedApplications) {
    try {
      localStorage.setItem(
        'jansahayak-applications',
        JSON.stringify(updatedApplications)
      )

      setApplications(updatedApplications)
    } catch {
      window.alert('Could not update your applications.')
    }
  }

  if (screen === 'language') {
    return (
      <LanguageSelection
        onContinue={handleLanguageContinue}
        selectedLanguage={selectedLanguage}
      />
    )
  }

  return (
    <HomePage
      selectedLanguage={selectedLanguage}
      onChangeLanguage={handleChangeLanguage}
      profile={profile}
      onSaveProfile={handleSaveProfile}
      showProfile={showProfile}
      setShowProfile={setShowProfile}
      activePage={activePage}
      setActivePage={setActivePage}
      applications={applications}
      updateApplications={handleUpdateApplications}
      onTrackScheme={handleTrackScheme}
    />
  )
}

function HomePage({
  selectedLanguage,
  onChangeLanguage,
  profile,
  onSaveProfile,
  showProfile,
  setShowProfile,
  activePage,
  setActivePage,
  applications,
  updateApplications,
  onTrackScheme,
}) {
  const profileSaved = Boolean(profile?.name)

  const serviceCards = [
    {
      id: 'schemes',
      number: '01',
      title: 'Find Government Schemes',
      description:
        'Discover central and state government schemes that may be relevant to you.',
      action: 'Explore schemes',
      icon: Search,
      color: 'orange',
    },
    {
      id: 'eligibility',
      number: '02',
      title: 'Check Eligibility',
      description:
        'Check scheme conditions against your personal and family details.',
      action: 'Check eligibility',
      icon: Check,
      color: 'green',
    },
    {
      id: 'documents',
      number: '03',
      title: 'Document Assistant',
      description:
        'Understand document requirements and prepare your application checklist.',
      action: 'View documents',
      icon: FileText,
      color: 'blue',
    },
    {
      id: 'tracker',
      number: '04',
      title: 'Application Tracker',
      description:
        'Keep your saved schemes and application progress organised.',
      action: 'Track application',
      icon: BriefcaseBusiness,
      color: 'purple',
    },
    {
      id: 'assistant',
      number: '05',
      title: 'AI Help Assistant',
      description:
        'Ask questions and understand government schemes in simpler language.',
      action: 'Ask a question',
      icon: MessageCircle,
      color: 'orange',
    },
    {
      id: 'opportunities',
      number: '06',
      title: 'Opportunity Radar',
      description:
        'Explore future opportunities, deadlines and possible benefits.',
      action: 'Explore opportunities',
      icon: Bell,
      color: 'green',
    },
    {
      id: 'human',
      number: '07',
      title: 'Human Assistance',
      description:
        'Find guidance when you need help understanding the next step.',
      action: 'Get assistance',
      icon: Users,
      color: 'blue',
    },
    {
      id: 'privacy',
      number: '08',
      title: 'Privacy Dashboard',
      description:
        'Review the information you have shared and manage your preferences.',
      action: 'View privacy',
      icon: ShieldCheck,
      color: 'purple',
    },
  ]

  function openPage(page) {
    setActivePage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openProfile() {
    setShowProfile(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

useEffect(() => {
  const handler = () => openProfile()
  window.addEventListener('open-jansahayak-profile', handler)

  return () => {
    window.removeEventListener('open-jansahayak-profile', handler)
  }
}, [])


  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <a
          href="#"
          className="brand"
          onClick={(event) => event.preventDefault()}
        >
          <img
            src="/jansahayak-logo.png"
            alt="JANSAHAYAK logo"
            className="brand-logo"
          />
        </a>

        <div className="dashboard-header-actions">
          <button
            type="button"
            onClick={onChangeLanguage}
            className="language-switch"
          >
            <Globe2 size={17} />
            Change language
          </button>

          {profileSaved ? (
            <button
              type="button"
              className="guest-label"
              onClick={openProfile}
            >
              <UserRound size={15} />
              {profile.name}
            </button>
          ) : (
            <button
              type="button"
              className="guest-label"
              onClick={openProfile}
            >
              GUEST USER
            </button>
          )}
        </div>
      </header>

      {showProfile ? (
        <section className="profile-container">
          <button
            type="button"
            className="back-link"
            onClick={() => setShowProfile(false)}
          >
            <ArrowRight
              size={17}
              style={{ transform: 'rotate(180deg)' }}
            />
            Back to homepage
          </button>

          <Profile
            profile={profile}
            onSave={onSaveProfile}
            onClose={() => setShowProfile(false)}
          />
        </section>
      ) : activePage !== 'home' ? (
        <section className="feature-page-container">
          <button
            type="button"
            className="back-link"
            onClick={() => setActivePage('home')}
          >
            <ArrowRight
              size={17}
              style={{ transform: 'rotate(180deg)' }}
            />
            Back to homepage
          </button>

          <FeaturePages
            page={activePage}
            activePage={activePage}
            profile={profile}
            applications={applications}
            updateApplications={updateApplications}
            onTrackScheme={onTrackScheme}
            onOpenProfile={openProfile}
            selectedLanguage={selectedLanguage}
          />
        </section>
      ) : (
        <>
          <section className="dashboard-hero">
            <div className="dashboard-welcome">
              <span className="welcome-kicker">
                YOUR DIGITAL PUBLIC SERVICE COMPANION
              </span>

              <h1>
                Namaste!{' '}
                <span>
                  {profileSaved
                    ? `Welcome, ${profile.name}.`
                    : 'Welcome to JANSAHAYAK.'}
                </span>
              </h1>

              <p>
                Discover government schemes, understand your eligibility
                and access public services — all in one place.
              </p>

              <div className="welcome-actions">
                <button
  type="button"
  className="primary-dashboard-button"
  onClick={() => openPage('schemes')}
>
  Explore Services <ArrowRight size={18} />
</button>

                <button
                  type="button"
                  className="secondary-dashboard-button"
                  onClick={openProfile}
                >
                  <UserRound size={17} />
                  {profileSaved ? 'Edit My Profile' : 'Create My Profile'}
                </button>
              </div>
            </div>

            <div className="dashboard-visual">
              <div className="visual-circle">
                <Globe2 size={65} strokeWidth={1.1} />
                <span>जन सेवा</span>
                <small>FOR EVERY CITIZEN</small>
              </div>

              <div className="visual-tag tag-one">Accessible</div>
              <div className="visual-tag tag-two">Inclusive</div>
            </div>
          </section>

          <section className="profile-invitation">
            <div className="invitation-icon">
              <UserRound size={25} />
            </div>

            <div className="invitation-copy">
              <h3>
                {profileSaved
                  ? `Welcome, ${profile.name}`
                  : 'Make JANSAHAYAK more personal'}
              </h3>

              <p>
                {profileSaved
                  ? 'Your profile can help us identify schemes that may match your circumstances.'
                  : 'Create your optional citizen profile to discover schemes that may match your circumstances.'}
              </p>
            </div>

            <button type="button" onClick={openProfile}>
              {profileSaved ? 'Edit My Profile' : 'Create Profile'}
              <ArrowRight size={16} />
            </button>
          </section>

          <section className="services-section" id="services">
            <div className="services-heading">
              <div>
                <span className="section-kicker">
                  WHAT WOULD YOU LIKE TO DO?
                </span>

                <h2>
                  Explore public services<span>.</span>
                </h2>

                <p>Start with a service that matters to you.</p>
              </div>

              <span className="guest-access">OPEN TO EVERYONE</span>
            </div>

            <div className="service-grid">
              {serviceCards.map((service) => {
                const ServiceIcon = service.icon

                return (
                  <article className="service-card" key={service.id}>
                    <div className={`service-icon ${service.color}`}>
                      <ServiceIcon size={24} />
                    </div>

                    <span className="service-number">
                      {service.number}
                    </span>

                    <h3>{service.title}</h3>
                    <p>{service.description}</p>

                    <button
                      type="button"
                      onClick={() => openPage(service.id)}
                    >
                      {service.action}
                      <ArrowUpRight size={17} />
                    </button>
                  </article>
                )
              })}
            </div>
          </section>

          <section className="assistant-banner">
            <div>
              <span>NEED SOME GUIDANCE?</span>
              <h2>Not sure where to begin?</h2>
              <p>
                Get help understanding government schemes and finding
                the right public service.
              </p>
            </div>

            <button
              type="button"
              onClick={() => openPage('assistant')}
            >
              Meet your AI Assistant <ArrowRight size={18} />
            </button>
          </section>

          <section className="profile-invitation">
            <div className="invitation-icon">
              <ClipboardCheck size={25} />
            </div>

            <div className="invitation-copy">
              <h3>Your saved applications</h3>
              <p>
                {applications.length > 0
                  ? `You have ${applications.length} scheme(s) saved in your tracker.`
                  : 'Save schemes that interest you and keep track of your progress.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openPage('tracker')}
            >
              Open Tracker <ArrowRight size={16} />
            </button>
          </section>
        </>
      )}

      <footer className="dashboard-footer">
        <strong>JANSAHAYAK AI</strong>
        <span>One nation. Many languages. Equal access.</span>
        <span>© 2026</span>
      </footer>
    </main>
  )
}
