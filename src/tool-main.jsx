import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import catalog from './toolCatalog.json'
import './tool-page.css'
import ToolEngine from './tool-engine.jsx'


function PercentageCalculator() {
  const [amount, setAmount] = useState('')
  const [percent, setPercent] = useState('')
  const [part, setPart] = useState('')
  const [whole, setWhole] = useState('')
  const [base, setBase] = useState('')
  const [change, setChange] = useState('')

  const valid = (a, b) => a !== '' && b !== '' && Number.isFinite(Number(a)) && Number.isFinite(Number(b))
  const money = value => Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })

  return (
    <div className="pct-tool">
      <h2>Free Percentage Calculator</h2>
      <p>Calculate percentages, compare values and find percentage increases or decreases.</p>

      <div className="pct-card">
        <h3>1. What is X% of a number?</h3>
        <label>Number</label>
        <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Enter number" />
        <label>Percentage (%)</label>
        <input type="number" value={percent} onChange={e => setPercent(e.target.value)} placeholder="Enter percentage" />
        <p className="pct-result">
          Result: {valid(amount, percent) ? money(Number(amount) * Number(percent) / 100) : 'Enter both values'}
        </p>
      </div>

      <div className="pct-card">
        <h3>2. A number is what percentage of another?</h3>
        <label>Part</label>
        <input type="number" value={part} onChange={e => setPart(e.target.value)} placeholder="Enter part" />
        <label>Total</label>
        <input type="number" min="0.000001" value={whole} onChange={e => setWhole(e.target.value)} placeholder="Enter total" />
        <p className="pct-result">
          Result: {valid(part, whole) && Number(whole) !== 0 ? money(Number(part) / Number(whole) * 100) + '%' : 'Enter a non-zero total'}
        </p>
      </div>

      <div className="pct-card">
        <h3>3. Increase or decrease a number by percentage</h3>
        <label>Original number</label>
        <input type="number" value={base} onChange={e => setBase(e.target.value)} placeholder="Enter original number" />
        <label>Percentage (%)</label>
        <input type="number" value={change} onChange={e => setChange(e.target.value)} placeholder="Enter percentage" />
        <p className="pct-result">
          Increase: {valid(base, change) ? money(Number(base) * (1 + Number(change) / 100)) : 'Enter both values'}
        </p>
        <p className="pct-result">
          Decrease: {valid(base, change) ? money(Number(base) * (1 - Number(change) / 100)) : 'Enter both values'}
        </p>
      </div>
    </div>
  )
}


function PasswordGenerator() {
  const [length, setLength] = useState(16)
  const [upper, setUpper] = useState(true)
  const [lower, setLower] = useState(true)
  const [numbers, setNumbers] = useState(true)
  const [symbols, setSymbols] = useState(true)
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  function generatePassword() {
    let chars = ''
    if (upper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    if (lower) chars += 'abcdefghijklmnopqrstuvwxyz'
    if (numbers) chars += '0123456789'
    if (symbols) chars += '!@#$%^&*()-_=+[]{}?'

    if (!chars) {
      setMessage('Select at least one character type.')
      setPassword('')
      return
    }

    const random = new Uint32Array(length)
    crypto.getRandomValues(random)

    const result = Array.from(random, value => chars[value % chars.length]).join('')
    setPassword(result)
    setMessage('New password generated.')
  }

  async function copyPassword() {
    if (!password) return
    try {
      await navigator.clipboard.writeText(password)
      setMessage('Password copied. Store it safely.')
    } catch {
      setMessage('Copy unavailable. Select and copy the password manually.')
    }
  }

  return (
    <div className="pct-tool">
      <h2>Secure Password Generator</h2>
      <p>Generate a random password in your browser. Your password is not sent to URL36.</p>

      <div className="pct-card">
        <label>Password length: {length}</label>
        <input type="range" min="8" max="64" value={length}
          onChange={e => setLength(Number(e.target.value))} />

        <label><input type="checkbox" checked={upper} onChange={e => setUpper(e.target.checked)} /> Uppercase letters (A-Z)</label>
        <label><input type="checkbox" checked={lower} onChange={e => setLower(e.target.checked)} /> Lowercase letters (a-z)</label>
        <label><input type="checkbox" checked={numbers} onChange={e => setNumbers(e.target.checked)} /> Numbers (0-9)</label>
        <label><input type="checkbox" checked={symbols} onChange={e => setSymbols(e.target.checked)} /> Symbols (!@#$)</label>

        <button type="button" className="pct-button" onClick={generatePassword}>
          Generate Password
        </button>

        {password && (
          <>
            <label>Generated password</label>
            <input className="password-output" type="text" readOnly value={password} />
            <button type="button" className="pct-button" onClick={copyPassword}>
              Copy Password
            </button>
          </>
        )}
        <p className="pct-result" aria-live="polite">{message}</p>
      </div>

      <p>Security tip: Use a different password for every account and save it in a trusted password manager. Never share passwords or OTPs.</p>
    </div>
  )
}

function ToolPage() {
  const path = window.location.pathname.replace(/\/+$/, '')
  const item = catalog.find(entry => entry.url.replace(/\/+$/, '') === path)

  if (!item) {
    return <main className="tool-page"><h1>Page not found</h1><a href="/">Back to URL36</a></main>
  }

  const steps = [
    `Clearly identify the exact issue related to ${item.title.toLowerCase()}. Note any error message, device, app or service involved.`,
    'Check the official settings, help centre and current requirements before changing anything.',
    'Follow one change at a time. Save important files and settings before troubleshooting.',
    'Test the result. If the problem remains, record what you tried and contact the official support team.'
  ]

  return (
    <main className="tool-page">
      <header className="tool-top">
        <a className="tool-logo" href="/">URL36</a>
        <a href="/">Home</a>
      </header>

      <nav className="tool-breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a> / <span>{item.category}</span>
      </nav>

      <article>
        <p className="tool-label">{item.category}</p>
        <h1>{item.title}</h1>
        <p className="tool-intro">
          This URL36 guide explains a practical way to approach {item.title.toLowerCase()}.
          Review the checks below, use official resources and choose steps that match your situation.
        </p>

        <ToolEngine slug={item.slug} />

        <section>
          <h2>What to check first</h2>
          <ul>
            <li>Understand what you want to achieve and identify the exact problem.</li>
            <li>Check whether your device, account or service meets the required conditions.</li>
            <li>Use official websites and trusted documentation for current instructions.</li>
            <li>Avoid unknown downloads, suspicious links and services asking for unnecessary payments.</li>
          </ul>
        </section>

        <section>
          <h2>Step-by-step approach</h2>
          <ol>{steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
        </section>

        <section>
          <h2>Common mistakes to avoid</h2>
          <ul>
            <li>Changing several settings at once without checking the result.</li>
            <li>Sharing passwords, OTPs, banking details or private documents with unknown people.</li>
            <li>Trusting guaranteed results or unrealistic claims without verification.</li>
            <li>Ignoring backups, official instructions or important warnings.</li>
          </ul>
        </section>

        <section>
          <h2>Frequently asked questions</h2>
          <h3>Where should I start?</h3>
          <p>Start by identifying the exact requirement and checking the official documentation for the device or service you use.</p>
          <h3>Is it safe to use third-party websites?</h3>
          <p>Prefer official sources. Check a third-party service's reputation, privacy policy and charges before sharing information.</p>
          <h3>What if the issue is not solved?</h3>
          <p>Keep a note of the steps you tried and contact the relevant official support team.</p>
        </section>
      </article>

      <section className="tool-related">
        <h2>Explore more URL36 guides</h2>
        <ul>
          {catalog.filter(entry => entry.category === item.category && entry.slug !== item.slug).map(entry => (
            <li key={entry.slug}><a href={entry.url}>{entry.title}</a></li>
          ))}
        </ul>
      </section>

      <footer className="tool-footer">
        <a href="/">URL36 Home</a>
        <p>Check official sources before making important changes or payments.</p>
      </footer>
    </main>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode><ToolPage /></StrictMode>
)
