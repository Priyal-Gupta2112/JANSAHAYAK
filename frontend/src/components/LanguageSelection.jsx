import { useMemo, useState } from 'react'
import { Search, Globe2, ArrowRight, Check, X } from 'lucide-react'
import { languages, continueLabels } from '../data/languages'

export default function LanguageSelection({ onContinue }) {
  const savedLanguage = localStorage.getItem('jansahayak-language')

  const [selected, setSelected] = useState(
    languages.some((language) => language.id === savedLanguage)
      ? savedLanguage
      : 'en'
  )
  const [search, setSearch] = useState('')

  const filteredLanguages = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return languages

    return languages.filter((language) =>
      [
        language.name,
        language.native,
        language.region,
      ].some((value) => value.toLowerCase().includes(term))
    )
  }, [search])

  const selectedLanguage = languages.find(
    (language) => language.id === selected
  )

  function continueToSite() {
    localStorage.setItem('jansahayak-language', selected)
    onContinue(selected)
  }

  return (
    <main className="language-page">
      <div className="background-pattern" />

      <header className="topbar">
        <a
          href="#"
          className="brand"
          onClick={(event) => event.preventDefault()}
        >
          <img
            src="/jansahayak-logo.png"
            alt="JANSAHAYAK AI"
            className="brand-logo"
          />
        </a>

        <div className="topbar-right">
          <span className="india-tag">
            <Globe2 size={15} />
            <span>MADE FOR BHARAT</span>
          </span>
          <span className="version-tag">
            {String(filteredLanguages.length).padStart(2, '0')} / 23
          </span>
        </div>
      </header>

      <section className="main-content">
        <div className="hero">
          <div className="hero-left">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              YOUR VOICE. YOUR LANGUAGE.
            </div>

            <h1>
              India speaks<br />
              in <span className="highlight-word">many</span><br />
              languages.
            </h1>

            <p className="hero-description">
              And we speak yours. Choose the language you're most comfortable
              with. Your journey to simpler government services starts here.
            </p>

            <div className="hero-bottom-note">
              <span className="note-dot" />
              Simple. Accessible. For everyone.
            </div>
          </div>

          <div className="hero-art">
            <div className="art-circle">
              <div className="art-center">
                <Globe2 size={42} strokeWidth={1.2} />
              </div>
            </div>
            <div className="art-caption">
              <span>01</span>
              <span>ONE INDIA, MANY VOICES</span>
            </div>
          </div>
        </div>

        <div className="selection-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">GETTING STARTED</p>
              <h2>Choose your language<span>.</span></h2>
              <p className="section-subtitle">
                अपनी पसंद की भाषा चुनें
              </p>
            </div>

            <div className="language-count">
              <strong>{filteredLanguages.length.toString().padStart(2, '0')}</strong>
              <span>LANGUAGES<br />AVAILABLE</span>
            </div>
          </div>

          <div className="search-row">
            <div className="search-box">
              <Search size={20} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by language, script or region..."
                aria-label="Search languages"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                >
                  <X size={18} />
                </button>
              )}

              <kbd>SEARCH</kbd>
            </div>
          </div>

          <div className="language-grid">
            {filteredLanguages.map((language, index) => {
              const active = selected === language.id

              return (
                <button
                  key={language.id}
                  type="button"
                  onClick={() => setSelected(language.id)}
                  className={`language-card ${active ? 'active' : ''}`}
                  style={{
                    '--accent': [
                      '#D97732', '#5366B5', '#9163B8',
                      '#278B83', '#BD6255', '#B58B38',
                    ][index % 6],
                  }}
                  aria-pressed={active}
                >
                  <div className="card-top">
                    <span className="card-number">
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    {active && (
                      <span className="selected-check">
                        <Check size={15} />
                      </span>
                    )}
                  </div>

                  <div className="native-name">{language.native}</div>

                  <div className="card-bottom">
                    <span className="language-name">{language.name}</span>
                    <span className="language-greeting">{language.region}</span>
                  </div>
                </button>
              )
            })}
          </div>

          {filteredLanguages.length === 0 && (
            <div className="empty-state">
              <h3>No language found</h3>
              <p>Try searching with another name or region.</p>
              <button type="button" onClick={() => setSearch('')}>
                Clear search
              </button>
            </div>
          )}

          <div className="continue-area">
            <div className="selected-info">
              <span className="selected-label">YOUR SELECTION</span>
              <strong>{selectedLanguage?.native}</strong>
              <span>{selectedLanguage?.name}</span>
            </div>

            <button
              className="continue-button"
              onClick={continueToSite}
              disabled={!selectedLanguage}
            >
              <span>{continueLabels[selected] || 'Continue'}</span>
              <ArrowRight size={19} />
            </button>

            <div className="continue-note">
              <Check size={14} />
              You can change your language anytime.
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-brand">JANSAHAYAK AI</div>
        <p>One nation. Many languages. Equal access.</p>
        <span>© 2026</span>
      </footer>
    </main>
  )
}