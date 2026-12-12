import { useMemo, useState } from 'react'
import { Search, Globe2, ArrowRight, Check, Languages, X, ChevronDown } from 'lucide-react'

const languages = [
  { id: 'hi', name: 'Hindi', native: 'हिन्दी', greeting: 'नमस्ते', color: '#D97732', region: 'North India' },
  { id: 'en', name: 'English', native: 'English', greeting: 'Hello', color: '#5366B5', region: 'All India' },
  { id: 'mr', name: 'Marathi', native: 'मराठी', greeting: 'नमस्कार', color: '#9163B8', region: 'Maharashtra' },
  { id: 'bn', name: 'Bengali', native: 'বাংলা', greeting: 'নমস্কার', color: '#278B83', region: 'West Bengal' },
  { id: 'ta', name: 'Tamil', native: 'தமிழ்', greeting: 'வணக்கம்', color: '#BD6255', region: 'Tamil Nadu' },
  { id: 'te', name: 'Telugu', native: 'తెలుగు', greeting: 'నమస్కారం', color: '#B58B38', region: 'Andhra Pradesh' },
  { id: 'gu', name: 'Gujarati', native: 'ગુજરાતી', greeting: 'નમસ્તે', color: '#527E9A', region: 'Gujarat' },
  { id: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', greeting: 'ನಮಸ್ಕಾರ', color: '#9B684A', region: 'Karnataka' },
  { id: 'ml', name: 'Malayalam', native: 'മലയാളം', greeting: 'നമസ്കാരം', color: '#47866A', region: 'Kerala' },
  { id: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', greeting: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ', color: '#B47A35', region: 'Punjab' },
  { id: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', greeting: 'ନମସ୍କାର', color: '#B75E79', region: 'Odisha' },
  { id: 'as', name: 'Assamese', native: 'অসমীয়া', greeting: 'নমস্কাৰ', color: '#548D91', region: 'Assam' },
]

const translations = {
  en: {
    made: 'MADE FOR BHARAT', eyebrow: 'YOUR VOICE. YOUR LANGUAGE.',
    line1: 'India speaks', line2: 'many', line3: 'languages.',
    description: 'And we speak yours. Choose the language you are most comfortable with. Your journey to simpler government services starts here.',
    note: 'Simple. Accessible. For everyone.', kicker: 'GETTING STARTED',
    choose: 'Choose your language', subtitle: 'अपनी पसंद की भाषा चुनें',
    available: 'LANGUAGES AVAILABLE', search: 'Find your language...',
    searchAria: 'Search languages', scroll: 'SCROLL TO EXPLORE',
    selected: 'YOUR SELECTION', continue: 'Continue',
    change: 'You can change your language anytime.',
    notFound: "We couldn't find that language.", tryAgain: 'Try searching with another name.',
    clear: 'Clear search', footer: 'One nation. Many languages. Equal access.',
    badge: 'ONE INDIA, MANY VOICES',
  },
  hi: {
    made: 'भारत के लिए बनाया गया', eyebrow: 'आपकी आवाज़। आपकी भाषा।',
    line1: 'भारत बोलता है', line2: 'अनेक', line3: 'भाषाएँ।',
    description: 'और हम आपकी भाषा समझते हैं। वह भाषा चुनें जिसमें आप सबसे सहज महसूस करते हैं। सरल सरकारी सेवाओं की आपकी यात्रा यहीं से शुरू होती है।',
    note: 'सरल। सुलभ। सभी के लिए।', kicker: 'शुरुआत करें',
    choose: 'अपनी भाषा चुनें', subtitle: 'अपनी पसंद की भाषा चुनें',
    available: 'उपलब्ध भाषाएँ', search: 'अपनी भाषा खोजें...',
    searchAria: 'भाषा खोजें', scroll: 'देखने के लिए नीचे जाएँ',
    selected: 'आपकी चुनी हुई भाषा', continue: 'आगे बढ़ें',
    change: 'आप कभी भी अपनी भाषा बदल सकते हैं।',
    notFound: 'यह भाषा नहीं मिली।', tryAgain: 'किसी दूसरे नाम से खोजें।',
    clear: 'खोज हटाएँ', footer: 'एक राष्ट्र। अनेक भाषाएँ। सभी के लिए समान पहुँच।',
    badge: 'एक भारत, अनेक आवाज़ें',
  },
  mr: {
    made: 'भारतासाठी तयार केलेले', eyebrow: 'तुमचा आवाज. तुमची भाषा.',
    line1: 'भारत बोलतो', line2: 'अनेक', line3: 'भाषांमध्ये.',
    description: 'आणि आम्ही तुमची भाषा समजतो. तुम्हाला सर्वात सोयीची वाटणारी भाषा निवडा. सोप्या सरकारी सेवांकडे तुमचा प्रवास इथून सुरू होतो.',
    note: 'सोपी. सुलभ. सर्वांसाठी.', kicker: 'सुरुवात करा',
    choose: 'तुमची भाषा निवडा', subtitle: 'तुमच्या पसंतीची भाषा निवडा',
    available: 'उपलब्ध भाषा', search: 'तुमची भाषा शोधा...',
    searchAria: 'भाषा शोधा', scroll: 'पाहण्यासाठी खाली स्क्रोल करा',
    selected: 'तुमची निवड', continue: 'पुढे चला',
    change: 'तुम्ही कधीही भाषा बदलू शकता.',
    notFound: 'ही भाषा सापडली नाही.', tryAgain: 'दुसऱ्या नावाने शोधा.',
    clear: 'शोध पुसून टाका', footer: 'एक राष्ट्र. अनेक भाषा. सर्वांना समान संधी.',
    badge: 'एक भारत, अनेक आवाज',
  },
}

export default function LanguageSelection({ onContinue, selectedLanguage = 'en' }) {
  const [selected, setSelected] = useState(() =>
    languages.some((language) => language.id === selectedLanguage) ? selectedLanguage : 'en'
  )
  const [search, setSearch] = useState('')
  const t = translations[selected] || translations.en

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim()
    return languages.filter((language) =>
      language.name.toLowerCase().includes(term) ||
      language.native.toLowerCase().includes(term) ||
      language.region.toLowerCase().includes(term)
    )
  }, [search])

  function continueToSite() {
    onContinue?.(selected)
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }

  return (
    <main className="language-page">
      <div className="background-pattern" />
      <header className="topbar">
        <a href="#" className="brand" onClick={(event) => event.preventDefault()}>
          <img src="/jansahayak-logo.png" alt="JANSAHAYAK AI Logo" className="brand-logo" />
          <span className="brand-name">JANSAHAYAK<span> AI</span></span>
        </a>
        <div className="topbar-right">
          <span className="india-tag"><Globe2 size={15} /><span>{t.made}</span></span>
          <span className="version-tag">01 / 12</span>
        </div>
      </header>

      <section className="main-content">
        <div className="hero">
          <div className="hero-left">
            <div className="eyebrow"><span className="eyebrow-line" />{t.eyebrow}</div>
            <h1>
              {t.line1}<br />
              {selected === 'en' ? <>in <span className="highlight-word">{t.line2}</span></> : <span className="highlight-word">{t.line2}</span>}<br />
              {t.line3}
            </h1>
            <p className="hero-description">{t.description}</p>
            <div className="hero-bottom-note"><span className="note-dot" />{t.note}</div>
          </div>

          <div className="hero-art">
            <div className="art-circle">
              <svg className="orbit-illustration" viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <path id="topArc" d="M 34 160 A 126 105 0 0 1 286 160" />
                  <path id="rightArc" d="M 160 55 A 126 105 0 0 1 160 265" />
                  <path id="bottomArc" d="M 286 160 A 126 105 0 0 1 34 160" />
                  <path id="leftArc" d="M 160 265 A 126 105 0 0 1 160 55" />
                </defs>
                <ellipse cx="160" cy="160" rx="145" ry="125" fill="#EDE6D9" />
                <ellipse cx="160" cy="160" rx="135" ry="115" fill="none" stroke="#D9C9AF" strokeWidth="1" />
                <ellipse cx="160" cy="160" rx="124" ry="105" fill="none" stroke="#D9C9AF" strokeWidth="1" strokeDasharray="3 4" />
                <circle cx="160" cy="160" r="88" fill="#19263A" />
                <g fill="#B8793D" fontSize="13" fontWeight="700" letterSpacing="0.5">
                  <text><textPath href="#topArc" startOffset="50%" textAnchor="middle">नमस्ते</textPath></text>
                  <text><textPath href="#rightArc" startOffset="50%" textAnchor="middle">வணக்கம்</textPath></text>
                  <text><textPath href="#bottomArc" startOffset="50%" textAnchor="middle">নমস্কার</textPath></text>
                  <text><textPath href="#leftArc" startOffset="50%" textAnchor="middle">નમસ્તે</textPath></text>
                </g>
              </svg>
              <div className="art-center"><Globe2 size={38} strokeWidth={1.2} /></div>
            </div>
            <div className="art-caption"><span>01</span><span>{t.badge}</span></div>
          </div>
        </div>

        <div className="selection-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">{t.kicker}</p>
              <h2>{t.choose}<span>.</span></h2>
              <p className="section-subtitle">{t.subtitle}</p>
            </div>
            <div className="language-count">
              <strong>{filtered.length.toString().padStart(2, '0')}</strong>
              <span>{t.available}</span>
            </div>
          </div>

          <div className="search-row">
            <div className="search-box">
              <Search size={20} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.search} aria-label={t.searchAria} />
              {search && <button type="button" onClick={() => setSearch('')} aria-label={t.clear}><X size={18} /></button>}
              <kbd>SEARCH</kbd>
            </div>
            <span className="scroll-hint"><ChevronDown size={15} /> {t.scroll}</span>
          </div>

          <div className="language-grid">
            {filtered.map((language, index) => {
              const active = selected === language.id
              return (
                <button key={language.id} type="button" onClick={() => setSelected(language.id)} className={`language-card ${active ? 'active' : ''}`} style={{ '--accent': language.color }}>
                  <div className="card-top">
                    <span className="card-number">{String(index + 1).padStart(2, '0')}</span>
                    {active && <span className="selected-check"><Check size={15} /></span>}
                  </div>
                  <div className="native-name">{language.native}</div>
                  <div className="card-bottom">
                    <span className="language-name">{language.name}</span>
                    <span className="language-greeting">{language.greeting}</span>
                  </div>
                </button>
              )
            })}
          </div>

          {filtered.length === 0 && (
            <div className="empty-state">
              <Languages size={30} />
              <h3>{t.notFound}</h3>
              <p>{t.tryAgain}</p>
              <button type="button" onClick={() => setSearch('')}>{t.clear}</button>
            </div>
          )}

          <div className="continue-area">
            <div className="selected-info">
              <span className="selected-label">{t.selected}</span>
              <strong>{languages.find((language) => language.id === selected)?.native}</strong>
              <span>{languages.find((language) => language.id === selected)?.name}</span>
            </div>
            <button type="button" className="continue-button" onClick={continueToSite}>
              <span>{t.continue}</span><ArrowRight size={19} />
            </button>
            <div className="continue-note"><Check size={14} />{t.change}</div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-brand">JANSAHAYAK AI</div>
        <p>{t.footer}</p>
        <span>© 2026</span>
      </footer>
    </main>
  )
}
