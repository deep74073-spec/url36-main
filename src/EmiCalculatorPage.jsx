import { useState } from 'react'
import './emi.css'

export default function EmiCalculatorPage() {
  const [amount, setAmount] = useState('500000')
  const [rate, setRate] = useState('10')
  const [years, setYears] = useState('5')

  const principal = Math.max(0, Number(amount) || 0)
  const annualRate = Math.max(0, Number(rate) || 0)
  const duration = Math.max(0, Number(years) || 0)
  const months = duration * 12
  const monthlyRate = annualRate / 1200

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
    <main className="emi-page">
      <header className="emi-header">
        <a href="/" className="emi-brand">URL36</a>
        <a href="/#categories" className="emi-home-link">All categories</a>
      </header>

      <section className="emi-hero">
        <span className="emi-eyebrow">URL36 FINANCE TOOL</span>
        <h1>EMI Calculator</h1>
        <p>
          Calculate your monthly loan EMI, total interest and total repayment
          before choosing a loan.
        </p>
      </section>

      <section className="emi-calculator">
        <h2>Calculate Your Loan EMI</h2>
        <p>Enter your loan details to get an estimated monthly installment.</p>

        <label htmlFor="loan-amount">Loan Amount (₹)</label>
        <input
          id="loan-amount"
          type="number"
          min="0"
          value={amount}
          onChange={event => setAmount(event.target.value)}
        />

        <label htmlFor="interest-rate">Annual Interest Rate (%)</label>
        <input
          id="interest-rate"
          type="number"
          min="0"
          step="0.1"
          value={rate}
          onChange={event => setRate(event.target.value)}
        />

        <label htmlFor="loan-years">Loan Duration (Years)</label>
        <input
          id="loan-years"
          type="number"
          min="0"
          step="1"
          value={years}
          onChange={event => setYears(event.target.value)}
        />

        <div className="emi-results" aria-live="polite">
          <div>
            <span>Monthly EMI</span>
            <strong>{money(emi)}</strong>
          </div>
          <div>
            <span>Total Interest</span>
            <strong>{money(totalInterest)}</strong>
          </div>
          <div>
            <span>Total Payment</span>
            <strong>{money(totalPayment)}</strong>
          </div>
        </div>

        <small>
          This is an illustrative estimate. Actual loan repayments may vary
          due to lender fees, charges and loan conditions.
        </small>
      </section>

      <section className="emi-info">
        <h2>What is an EMI?</h2>
        <p>
          EMI means Equated Monthly Instalment. It is the fixed monthly amount
          a borrower pays towards a loan, including principal and interest.
        </p>

        <h2>How is EMI calculated?</h2>
        <p>
          The calculation uses the loan amount, monthly interest rate and
          total number of monthly instalments.
        </p>

        <h2>Frequently Asked Questions</h2>
        <h3>Does a higher interest rate increase EMI?</h3>
        <p>Yes. A higher interest rate generally increases your monthly EMI and total interest.</p>

        <h3>Does a longer loan duration reduce EMI?</h3>
        <p>A longer duration generally reduces monthly EMI but may increase the total interest paid.</p>

        <h3>Is this calculator free?</h3>
        <p>Yes. You can use this URL36 EMI calculator without registration.</p>
      </section>

      <div className="emi-ad-slot" aria-label="Advertisement area">
        Advertisement space
      </div>

      <footer className="emi-footer">
        <a href="/">URL36 Home</a>
        <p>© {new Date().getFullYear()} URL36. Find it. Understand it. Solve it.</p>
      </footer>
    </main>
  )
}
