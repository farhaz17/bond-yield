import { useMemo, useState } from 'react'
import axios from 'axios'
import './App.css'

type BondInput = {
  faceValue: number
  annualCouponRate: number
  marketPrice: number
  yearsToMaturity: number
  couponFrequency: number
}

type CashFlowEntry = {
  period: number
  paymentDate: string
  couponPayment: number
  cumulativeInterest: number
  remainingPrincipal: number
}

type BondOutput = {
  currentYield: number
  yieldToMaturity: number
  totalInterest: number
  premiumOrDiscount: 'premium' | 'discount' | 'par'
  cashFlows: CashFlowEntry[]
}

function App() {
  const [faceValue, setFaceValue] = useState('1000')
  const [annualCouponRate, setAnnualCouponRate] = useState('5')
  const [marketPrice, setMarketPrice] = useState('980')
  const [yearsToMaturity, setYearsToMaturity] = useState('5')
  const [couponFrequency, setCouponFrequency] = useState('2')
  const [result, setResult] = useState<BondOutput | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const apiBaseUrl =
    import.meta.env.VITE_API_BASE_URL?.toString() || 'http://localhost:3000'

  const canSubmit = useMemo(() => {
    return (
      faceValue.trim() &&
      annualCouponRate.trim() &&
      marketPrice.trim() &&
      yearsToMaturity.trim() &&
      couponFrequency.trim()
    )
  }, [faceValue, annualCouponRate, marketPrice, yearsToMaturity, couponFrequency])

  const formatNumber = (value: number) =>
    Number.isFinite(value) ? value.toFixed(2) : '0.00'

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setLoading(true)

    const payload: BondInput = {
      faceValue: Number(faceValue),
      annualCouponRate: Number(annualCouponRate),
      marketPrice: Number(marketPrice),
      yearsToMaturity: Number(yearsToMaturity),
      couponFrequency: Number(couponFrequency),
    }

    try {
      const response = await axios.post<BondOutput>(
        `${apiBaseUrl}/bond/calculate`,
        payload,
      )
      setResult(response.data)
    } catch (requestError) {
      const message =
        axios.isAxiosError(requestError) && requestError.response?.data
          ? JSON.stringify(requestError.response.data)
          : 'Failed to calculate bond metrics. Please try again.'
      setError(message)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="app">
        <header className="app__header">
          <div>
            <p className="eyebrow">Bond Yield Calculator</p>
            <h1>Evaluate yields and cash flows instantly</h1>
            <p className="subtle">
              Powered by the NestJS backend at {apiBaseUrl}
            </p>
          </div>
        </header>

        <main className="app__main">
          <section className="panel">
            <h2>Inputs</h2>
            <form className="form" onSubmit={handleSubmit}>
              <label className="field">
                <span>Face value</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={faceValue}
                  onChange={(event) => setFaceValue(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Annual coupon rate (%)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={annualCouponRate}
                  onChange={(event) => setAnnualCouponRate(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Market price</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={marketPrice}
                  onChange={(event) => setMarketPrice(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Years to maturity</span>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={yearsToMaturity}
                  onChange={(event) => setYearsToMaturity(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Coupon frequency</span>
                <select
                  value={couponFrequency}
                  onChange={(event) => setCouponFrequency(event.target.value)}
                >
                  <option value="1">Annual</option>
                  <option value="2">Semi-annual</option>
                </select>
              </label>
              <button type="submit" disabled={!canSubmit || loading}>
                {loading ? 'Calculating…' : 'Calculate'}
              </button>
            </form>
            {error ? <p className="error">{error}</p> : null}
          </section>

          <section className="panel">
            <h2>Outputs</h2>
            {result ? (
              <div className="results">
                <div className="result-card">
                  <span>Current yield</span>
                  <strong>{formatNumber(result.currentYield)}%</strong>
                </div>
                <div className="result-card">
                  <span>Yield to maturity</span>
                  <strong>{formatNumber(result.yieldToMaturity)}%</strong>
                </div>
                <div className="result-card">
                  <span>Total interest</span>
                  <strong>{formatNumber(result.totalInterest)}</strong>
                </div>
                <div className="result-card">
                  <span>Premium/Discount</span>
                  <strong className={`badge badge--${result.premiumOrDiscount}`}>
                    {result.premiumOrDiscount}
                  </strong>
                </div>
              </div>
            ) : (
              <p className="subtle">Submit inputs to see bond metrics.</p>
            )}
          </section>
        </main>

        <section className="panel">
          <div className="panel__header">
            <h2>Cash Flow Schedule</h2>
            <p className="subtle">
              Period-by-period payments and remaining principal.
            </p>
          </div>
          {result && result.cashFlows.length > 0 ? (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Payment date</th>
                    <th>Coupon payment</th>
                    <th>Cumulative interest</th>
                    <th>Remaining principal</th>
                  </tr>
                </thead>
                <tbody>
                  {result.cashFlows.map((flow) => (
                    <tr key={`${flow.period}-${flow.paymentDate}`}>
                      <td>{flow.period}</td>
                      <td>{flow.paymentDate}</td>
                      <td>{formatNumber(flow.couponPayment)}</td>
                      <td>{formatNumber(flow.cumulativeInterest)}</td>
                      <td>{formatNumber(flow.remainingPrincipal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="subtle">No cash flow data yet.</p>
          )}
        </section>
      </div>
    </>
  )
}

export default App
