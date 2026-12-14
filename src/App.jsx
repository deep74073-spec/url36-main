import { useState } from 'react'
import './App.css'
import catalog from './toolCatalog.json'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const categories = [
  { icon: '📱', name: 'Mobile & Smartphones', desc: 'Phones, settings and mobile help' },
  { icon: '🧩', name: 'Apps & Software', desc: 'Apps, programs and software help' },
  { icon: '💻', name: 'Computers & Laptops', desc: 'PC, laptop and operating systems' },
  { icon: '🌐', name: 'Internet & Networks', desc: 'Wi-Fi, connectivity and networking' },
  { icon: '🖥️', name: 'Websites & Hosting', desc: 'Websites, domains and hosting' },
  { icon: '📁', name: 'Files & Documents', desc: 'PDF, documents and file formats' },
  { icon: '📸', name: 'Photos & Images', desc: 'Image editing and conversion' },
  { icon: '🎬', name: 'Video & Audio', desc: 'Video, sound and media tools' },
  { icon: '🔐', name: 'Accounts & Login', desc: 'Sign-in and account assistance' },
  { icon: '🛡️', name: 'Privacy & Security', desc: 'Online safety and privacy' },
  { icon: '🤖', name: 'AI & Automation', desc: 'AI tools and automation' },
  { icon: '⌨️', name: 'Programming & Development', desc: 'Code, websites and development' },
  { icon: '🎓', name: 'Education & Learning', desc: 'Study, learning and productivity' },
  { icon: '💼', name: 'Career & Employment', desc: 'Jobs, CVs and career skills' },
  { icon: '🏢', name: 'Business & Freelancing', desc: 'Business and independent work' },
  { icon: '📣', name: 'Marketing & Social Media', desc: 'Social platforms and promotion' },
  { icon: '🎨', name: 'Design & Creativity', desc: 'Graphics and creative projects' },
  { icon: '💳', name: 'Finance & Payments', desc: 'Money, payments and calculations' },
  { icon: '🏠', name: 'Home & Everyday Life', desc: 'Practical daily-life help' },
  { icon: '✈️', name: 'Travel & Transportation', desc: 'Travel planning and transport' },
  { icon: '❤️', name: 'Health & Fitness', desc: 'General wellness and fitness tools' },
  { icon: '🛍️', name: 'Shopping & Products', desc: 'Shopping help and product research' },
]


const categoryTools = {
  'Mobile & Smartphones': ['Check phone storage', 'Troubleshoot battery drain', 'Fix mobile internet', 'Find phone settings'],
  'Apps & Software': ['Fix an app that keeps crashing', 'Find software alternatives', 'Understand app permissions', 'Update software safely'],
  'Computers & Laptops': ['Troubleshoot a slow computer', 'Check computer storage', 'Fix keyboard or mouse issues', 'Find PC maintenance steps'],
  'Internet & Networks': ['Troubleshoot Wi-Fi connection', 'Check internet speed', 'Understand DNS settings', 'Fix network problems'],
  'Websites & Hosting': ['Plan a new website', 'Compare domain and hosting options', 'Troubleshoot website errors', 'Learn website SEO basics'],
  'Files & Documents': ['Convert PDF to Word', 'Merge PDF files', 'Compress a PDF', 'Convert images to PDF'],
  'Photos & Images': ['Resize an image', 'Compress an image', 'Remove an image background', 'Convert image formats'],
  'Video & Audio': ['Compress a video', 'Convert audio formats', 'Extract audio from video', 'Troubleshoot media playback'],
  'Accounts & Login': ['Troubleshoot login problems', 'Find account recovery steps', 'Secure an account', 'Manage app sign-in'],
  'Privacy & Security': ['Check privacy settings', 'Create a strong password', 'Recognize online scams', 'Improve account security'],
  'AI & Automation': ['Find an AI writing tool', 'Explore AI image tools', 'Automate repetitive tasks', 'Learn how to use AI safely'],
  'Programming & Development': ['Format code', 'Debug a programming error', 'Learn HTML and CSS', 'Plan an application'],
  'Education & Learning': ['Make a study timetable', 'Create revision notes', 'Solve a maths problem', 'Find learning resources'],
  'Career & Employment': ['Create a resume', 'Write a cover letter', 'Prepare for an interview', 'Find work-from-home guidance'],
  'Business & Freelancing': ['Create an invoice', 'Calculate business profit', 'Plan freelance services', 'Build a business website'],
  'Marketing & Social Media': ['Generate social media captions', 'Plan content ideas', 'Understand hashtags', 'Improve a social profile'],
  'Design & Creativity': ['Choose a colour palette', 'Plan a logo design', 'Find design resources', 'Create design briefs'],
  'Finance & Payments': ['Calculate an EMI', 'Calculate percentages', 'Understand payment issues', 'Convert currencies'],
  'Home & Everyday Life': ['Make a household budget', 'Plan daily tasks', 'Compare everyday options', 'Find practical how-to guides'],
  'Travel & Transportation': ['Plan a trip checklist', 'Estimate travel expenses', 'Understand booking issues', 'Prepare travel documents'],
  'Health & Fitness': ['Create a basic fitness plan', 'Track daily activity', 'Plan healthy routines', 'Find general wellness information'],
  'Shopping & Products': ['Compare product features', 'Find buying guides', 'Choose a useful gift', 'Check product buying considerations'],
}


function getToolIcon(tool) {
  const name = tool.toLowerCase()
  const rules = [
    [/pdf|\bword\b|document|file/, '📄'],
    [/image|photo|picture|colour|color|logo|design/, '🎨'],
    [/video|audio|media/, '🎬'],
    [/password|security|privacy|scam|login|account|permission/, '🔐'],
    [/wifi|internet|network|dns/, '🌐'],
    [/phone|mobile|battery/, '📱'],
    [/computer|keyboard|pc|laptop|code|program|debug|html/, '💻'],
    [/study|revision|math|learning|timetable/, '📚'],
    [/resume|cover letter|interview|work from home|job/, '💼'],
    [/invoice|profit|business|freelance|website|domain|hosting/, '📊'],
    [/caption|content|hashtag|social|profile|marketing/, '📣'],
    [/emi|percentage|currency|payment|budget|expense|travel cost/, '💰'],
    [/trip|travel|booking|transport|holiday/, '✈️'],
    [/fitness|activity|health|wellness|routine/, '❤️'],
    [/shopping|product|buying|gift/, '🛍️'],
    [/task|daily|household|home/, '🏠'],
    [/\bai\b|automate/, '🤖']
  ]

  const match = rules.find(([pattern]) => pattern.test(name))
  return match ? match[1] : '🧰'
}

function EmiCalculator() {
  const [amount, setAmount] = useState('500000')
  const [rate, setRate] = useState('10')
  const [years, setYears] = useState('5')

  const principal = Math.max(0, Number(amount) || 0)
  const monthlyRate = Math.max(0, Number(rate) || 0) / 1200
  const months = Math.max(0, Number(years) || 0) * 12

  const emi = months === 0
    ? 0
    : monthlyRate === 0
      ? principal / months
      : principal * monthlyRate * Math.pow(1 + monthlyRate, months) /
        (Math.pow(1 + monthlyRate, months) - 1)

  const totalPayment = emi * months
  const totalInterest = totalPayment - principal
  const money = value => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number.isFinite(value) ? value : 0)

  return (
    <div className="emi-calculator">
      <h3>EMI Calculator</h3>
      <p>Calculate your monthly loan installment and total interest.</p>

      <label>Loan Amount (₹)</label>
      <input type="number" min="0" value={amount}
        onChange={e => setAmount(e.target.value)} />

      <label>Annual Interest Rate (%)</label>
      <input type="number" min="0" step="0.1" value={rate}
        onChange={e => setRate(e.target.value)} />

      <label>Loan Duration (Years)</label>
      <input type="number" min="0" step="1" value={years}
        onChange={e => setYears(e.target.value)} />

      <div className="emi-results">
        <div><span>Monthly EMI</span><strong>{money(emi)}</strong></div>
        <div><span>Total Interest</span><strong>{money(totalInterest)}</strong></div>
        <div><span>Total Payment</span><strong>{money(totalPayment)}</strong></div>
      </div>
      <small>Illustrative estimate. Actual EMI may vary with lender fees and loan terms.</small>
    </div>
  )
}

function App() {
  const [query, setQuery] = useState('')
  const [language, setLanguage] = useState('English')
  const [results, setResults] = useState([])
  const [affiliateSearch, setAffiliateSearch] = useState(null)
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [activeTool, setActiveTool] = useState(null)

  async function handleSearch(event) {
    event.preventDefault()
    const term = query.trim()
    if (!term || loading) return

    setLoading(true)
    setError('')
    setSearched(true)
    setResults([])
    setAffiliateSearch(null)

    try {
      const lang = language === 'हिंदी' ? 'hi' : 'en'
      const response = await fetch(
        `${API_URL}/api/search?q=${encodeURIComponent(term)}&lang=${lang}`
      )
      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Search failed. Please try again.')
      }

      setResults(data.results || [])
      setAffiliateSearch(data.automatic_product_search || null)
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Search server is not running. Please start the URL36 API server.'
          : err.message
      )
    } finally {
      setLoading(false)
    }
  }

  function chooseCategory(name) {
    setQuery(name)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetSearch() {
    setSearched(false)
    setSelectedCategory(null)
    setResults([])
    setAffiliateSearch(null)
    setError('')
    setQuery('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="site">
      <header className="header">
        <a className="brand" href="/" onClick={resetSearch} aria-label="URL36 Home">
          <span className="brand-mark">36</span>
          <span>URL<span className="brand-light">36</span></span>
        </a>

        <nav className="nav">
          <a href="#categories">Explore</a>
          <a href="#how-it-works">How it works</a>
          <a href="#about">About</a>
        </nav>

        <button
          className="language-button"
          onClick={() => setLanguage(language === 'English' ? 'हिंदी' : 'English')}
        >
          🌐 {language}
        </button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-badge">
            <span className="live-dot"></span>
            ONE PLATFORM. ENDLESS SOLUTIONS.
          </div>

          <h1>
            Every problem has<br />
            a <span>solution.</span>
          </h1>

          <p className="hero-description">
            Find answers, discover useful tools and solve everyday problems.
            Whatever you need, start your search here.
          </p>

          <form className="search-box" onSubmit={handleSearch}>
            <span className="search-icon">⌕</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Describe your problem or what you want to do..."
              aria-label="Describe your problem"
            />
            <button type="submit" disabled={loading}>
              {loading ? 'Searching...' : 'Search'} <span>→</span>
            </button>
          </form>

          <div className="search-hints">
            <span>Try:</span>
            {['Convert PDF to Word', 'Fix Wi-Fi problem', 'Create a website'].map((item) => (
              <button key={item} onClick={() => chooseCategory(item)}>{item}</button>
            ))}
          </div>

          <div className="hero-note">
            <span>🌍</span> For everyone, everywhere, in every language.
          </div>
        </section>

        {searched && (
          <section className="results-section section" id="search-results">
            <div className="section-heading">
              <div>
                <span className="eyebrow">URL36 SEARCH</span>
                <h2>Search results</h2>
                <p>Results for: <strong>{query}</strong></p>
              </div>
              <button className="back-button" onClick={resetSearch}>← New search</button>
            </div>

            {loading && <p className="search-message">Searching for solutions...</p>}

            {error && <p className="search-error">{error}</p>}

            {!loading && !error && results.length === 0 && (
              <div className="no-results">
                <h3>No matching solution found yet.</h3>
                <p>Try another phrase or different keywords. URL36 is growing its solution library.</p>
              </div>
            )}

            {!loading && !error && results.length === 0 && affiliateSearch && (
              <div className="affiliate-card">
                <div className="affiliate-icon">🛒</div>
                <div className="affiliate-content">
                  <span className="eyebrow">RELATED PRODUCT SEARCH</span>
                  <h4>Products related to your search</h4>
                  <p>
                    Explore {affiliateSearch.search_query} on Amazon India.
                  </p>
                  <a
                    className="affiliate-button"
                    href={affiliateSearch.affiliate_url}
                    target="_blank"
                    rel="sponsored nofollow noopener noreferrer"
                  >
                    View products on Amazon <span>↗</span>
                  </a>
                </div>
              </div>
            )}

            <div className="results-list">
              {results.map((problem) => (
                <article className="result-card" key={problem.id}>
                  <span className="result-category">{problem.category || 'General'}</span>
                  <h3>{problem.title}</h3>
                  <p className="result-summary">{problem.summary}</p>

                  {problem.solutions?.length > 0 && (
                    <div className="solution-area">
                      <h4>Solution</h4>
                      {problem.solutions.map((solution, index) => (
                        <div className="solution-item" key={index}>
                          <h5>{solution.title}</h5>
                          <p>{solution.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {problem.automatic_product_search && (
                    <div className="affiliate-card">
                      <div className="affiliate-icon">🛒</div>
                      <div className="affiliate-content">
                        <span className="eyebrow">RELATED PRODUCT SEARCH</span>
                        <h4>Products that may help</h4>
                        <p>
                          Explore {problem.automatic_product_search.search_query}
                          {' '}on Amazon India.
                        </p>
                        <a
                          className="affiliate-button"
                          href={problem.automatic_product_search.affiliate_url}
                          target="_blank"
                          rel="sponsored nofollow noopener noreferrer"
                        >
                          View products on Amazon <span>↗</span>
                        </a>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>

            <p className="affiliate-disclosure">
              Disclosure: URL36 may earn a commission from qualifying purchases made through affiliate links.
            </p>
          </section>
        )}

        {selectedCategory && (
          <section className="category-detail section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">URL36 CATEGORY</span>
                <h2>{selectedCategory}</h2>
                <p>{categories.find(item => item.name === selectedCategory)?.desc}</p>
              </div>
              <button className="back-button" onClick={() => { setSelectedCategory(null); setActiveTool(null) }}>← All categories</button>
            </div>
            {activeTool === 'Calculate an EMI' && (
              <div>
                <button className="back-button" onClick={() => setActiveTool(null)}>← All Finance Tools</button>
                <EmiCalculator />
              </div>
            )}
            <h3>Tools, Services & Helpful Searches</h3>
            <div className="category-grid">
              {(categoryTools[selectedCategory] || []).map((tool) => (
                <button
                  className="category-card"
                  key={tool}
                  onClick={() => {
                    if (tool === 'Calculate an EMI') {
                      window.location.href = '/tools/emi-calculator/'
                    } else {
                      const page = catalog.find(item => item.title === tool)
                      if (page) {
                        window.location.href = page.url
                      } else {
                        setQuery(tool)
                        setSelectedCategory(null)
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }
                    }
                  }}
                >
                  <span className="category-icon tool-visual-icon" aria-hidden="true">{getToolIcon(tool)}</span>
                  <span className="category-name">{tool}</span>
                  <span className="category-description">Find help and available solutions</span>
                  <span className="category-arrow">↗</span>
                </button>
              ))}
            </div>
            <p className="category-footnote">
              Choose an item to open its dedicated URL36 guide and follow the practical steps.
            </p>
          </section>
        )}

        {!selectedCategory && <section className="categories section" id="categories">
          <div className="section-heading">
            <div>
              <span className="eyebrow">EXPLORE POSSIBILITIES</span>
              <h2>What do you need help with?</h2>
              <p>Explore different areas and find the right direction.</p>
            </div>
            <span className="category-count">{categories.length} starting areas</span>
          </div>

          <div className="category-grid">
            {categories.map((category) => (
              <button
                className="category-card"
                key={category.name}
                onClick={() => setSelectedCategory(category.name)}
              >
                <span className="category-icon">{category.icon}</span>
                <span className="category-name">{category.name}</span>
                <span className="category-description">{category.desc}</span>
                <span className="category-arrow">↗</span>
              </button>
            ))}
          </div>
          <p className="category-footnote">
            These are starting areas, not limits. URL36 is designed to grow across topics and countries.
          </p>
        </section>}

        <section className="how-section section" id="how-it-works">
          <span className="eyebrow">SIMPLE BY DESIGN</span>
          <h2>From problem to solution</h2>
          <div className="steps">
            <article className="step">
              <span>01</span>
              <h3>Describe</h3>
              <p>Tell us what you need, in your own words.</p>
            </article>
            <article className="step">
              <span>02</span>
              <h3>Discover</h3>
              <p>Find relevant tools, guides and possible solutions.</p>
            </article>
            <article className="step">
              <span>03</span>
              <h3>Solve</h3>
              <p>Follow practical steps to move forward.</p>
            </article>
          </div>
        </section>

        <section className="about-section section" id="about">
          <div>
            <span className="eyebrow">THE URL36 VISION</span>
            <h2>A world of solutions, in one place.</h2>
          </div>
          <p>
            URL36 aims to make useful knowledge, practical tools and clear
            solutions easier to discover—across languages, devices and
            everyday challenges.
          </p>
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="/" onClick={resetSearch}>
          <span className="brand-mark">36</span>
          <span>URL<span className="brand-light">36</span></span>
        </a>
        <p>Find it. Understand it. Solve it.</p>
        <span>© {new Date().getFullYear()} URL36</span>
      </footer>
    </div>
  )
}

export default App
