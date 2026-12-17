import React, { useEffect, useState } from 'react'
import { getDecisionStory, simulateScenario } from '../services/api'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

const fmt = (v) => v >= 1e7 ? `₹${(v / 1e7).toFixed(2)}Cr` : v >= 1e5 ? `₹${(v / 1e5).toFixed(2)}L` : `₹${(v / 1000).toFixed(1)}K`

export default function DecisionFlowPage({ datasetId = 'sample_sales' }) {
  const [story, setStory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // What-If scenario slider state
  const [expenseDelta, setExpenseDelta] = useState(10)
  const [priceDelta, setPriceDelta] = useState(0)
  const [volumeDelta, setVolumeDelta] = useState(0)
  const [simulation, setSimulation] = useState(null)
  const [simLoading, setSimLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    getDecisionStory(datasetId)
      .then(res => {
        setStory(res.data)
        setSimulation(res.data.step_4_what_if.sample_scenario)
        setLoading(false)
      })
      .catch(err => {
        setError(err.response?.data?.detail || 'Failed to load Decision Story')
        setLoading(false)
      })
  }, [datasetId])

  const runSimulation = async (exp, prc, vol) => {
    setSimLoading(true)
    try {
      const res = await simulateScenario(datasetId, {
        expense_change_pct: Number(exp),
        price_change_pct: Number(prc),
        volume_change_pct: Number(vol),
      })
      setSimulation(res.data)
    } catch (e) {
      console.error(e)
    }
    setSimLoading(false)
  }

  const handleExpenseChange = (v) => { setExpenseDelta(v); runSimulation(v, priceDelta, volumeDelta); }
  const handlePriceChange = (v) => { setPriceDelta(v); runSimulation(expenseDelta, v, volumeDelta); }
  const handleVolumeChange = (v) => { setVolumeDelta(v); runSimulation(expenseDelta, priceDelta, v); }

  if (loading) return <div style={{ color: '#64748b', padding: 40 }}>Loading 5-Stage Decision Story...</div>
  if (error) return (
    <div style={{ background: '#450a0a', border: '1px solid #7f1d1d', borderRadius: 10, padding: 20, color: '#fca5a5' }}>
      ⚠️ {error}. Please ensure data is uploaded and processed.
    </div>
  )

  const {
    step_1_what_happened,
    step_2_why_did_it_happen,
    step_3_what_will_happen,
    step_4_what_if,
    step_5_what_should_we_do,
  } = story

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', paddingBottom: 60 }}>
      {/* Title Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 20, background: '#1e3a5f', color: '#38bdf8', fontSize: 12, fontWeight: 600, marginBottom: 8 }}>
          DECISION INTELLIGENCE COPILOT
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: '#f8fafc', margin: 0, letterSpacing: '-0.5px' }}>
          5-Stage Business Decision Flow
        </h1>
        <p style={{ color: '#64748b', fontSize: 14, marginTop: 6 }}>
          End-to-end diagnosis, projection, simulation, and strategic guidance grounded in your business data.
        </p>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          STAGE 1: WHAT HAPPENED?
      ───────────────────────────────────────────────────────────── */}
      <section style={{ background: '#111827', borderRadius: 16, padding: 28, border: '1px solid #1f2937', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <span style={{ fontSize: 22 }}>📊</span>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#38bdf8', margin: 0 }}>
            {step_1_what_happened.title}
          </h2>
          <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af', background: '#1f2937', padding: '3px 10px', borderRadius: 12 }}>
            Descriptive Analytics
          </span>
        </div>
        <div style={{ fontSize: 15, color: '#e2e8f0', marginBottom: 20, fontWeight: 500, lineHeight: 1.5 }}>
          {step_1_what_happened.headline}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          {[
            { label: 'Total Revenue', val: fmt(step_1_what_happened.summary.total_revenue), color: '#10b981', sub: `${step_1_what_happened.summary.total_transactions} orders` },
            { label: 'Gross Profit', val: fmt(step_1_what_happened.summary.gross_profit), color: '#38bdf8', sub: `Margin: ${step_1_what_happened.summary.profit_margin_pct}%` },
            { label: 'Total Expenses', val: fmt(step_1_what_happened.summary.total_cost), color: '#f59e0b', sub: 'Operating / COGS' },
            { label: 'MoM Growth', val: `${step_1_what_happened.mom_growth_pct > 0 ? '+' : ''}${step_1_what_happened.mom_growth_pct}%`, color: step_1_what_happened.mom_growth_pct >= 0 ? '#10b981' : '#ef4444', sub: 'Recent monthly delta' },
          ].map((c, i) => (
            <div key={i} style={{ background: '#1e293b', borderRadius: 12, padding: '16px 18px', border: '1px solid #334155' }}>
              <div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 }}>{c.label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: c.color, marginTop: 4 }}>{c.val}</div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>{c.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          STAGE 2: WHY DID IT HAPPEN? (SHAP)
      ───────────────────────────────────────────────────────────── */}
      <section style={{ background: '#111827', borderRadius: 16, padding: 28, border: '1px solid #1f2937', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <span style={{ fontSize: 22 }}>🔍</span>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#a78bfa', margin: 0 }}>
            {step_2_why_did_it_happen.title}
          </h2>
          <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af', background: '#1f2937', padding: '3px 10px', borderRadius: 12 }}>
            SHAP Diagnostic AI
          </span>
        </div>
        <div style={{ fontSize: 14, color: '#cbd5e1', marginBottom: 20, lineHeight: 1.6 }}>
          {step_2_why_did_it_happen.headline}
        </div>

        {/* Top drivers list */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div style={{ background: '#1e293b', borderRadius: 12, padding: '18px 20px', border: '1px solid #334155' }}>
            <h3 style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 14px', textTransform: 'uppercase' }}>
              Model Feature Importance (SHAP)
            </h3>
            {step_2_why_did_it_happen.top_drivers.map((d, i) => (
              <div key={i} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ color: '#e2e8f0', fontWeight: 500 }}>{d.readable_name}</span>
                  <span style={{ color: d.direction.includes('Positive') ? '#34d399' : '#f87171', fontSize: 12 }}>
                    {d.importance_pct}% imp
                  </span>
                </div>
                <div style={{ height: 6, background: '#0f172a', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{
                    width: `${d.importance_pct}%`, height: '100%',
                    background: d.direction.includes('Positive') ? '#10b981' : '#ef4444',
                  }} />
                </div>
              </div>
            ))}
          </div>

          {/* Segment level insights */}
          <div style={{ background: '#1e293b', borderRadius: 12, padding: '18px 20px', border: '1px solid #334155' }}>
            <h3 style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 14px', textTransform: 'uppercase' }}>
              Specific Contributing Factors
            </h3>
            {step_2_why_did_it_happen.segment_insights.map((s, i) => (
              <div key={i} style={{
                background: '#0f172a', borderRadius: 8, padding: '12px 14px', marginBottom: 10,
                borderLeft: `4px solid ${s.status === 'positive' ? '#10b981' : '#ef4444'}`
              }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: s.status === 'positive' ? '#4ade80' : '#f87171' }}>
                  {s.factor}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                  {s.impact}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          STAGE 3: WHAT WILL HAPPEN? (FORECAST)
      ───────────────────────────────────────────────────────────── */}
      <section style={{ background: '#111827', borderRadius: 16, padding: 28, border: '1px solid #1f2937', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <span style={{ fontSize: 22 }}>📈</span>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#38bdf8', margin: 0 }}>
            {step_3_what_will_happen.title}
          </h2>
          <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af', background: '#1f2937', padding: '3px 10px', borderRadius: 12 }}>
            XGBoost 30-Day Outlook
          </span>
        </div>
        <div style={{ fontSize: 15, color: '#e2e8f0', marginBottom: 20, fontWeight: 500 }}>
          {step_3_what_will_happen.headline}
        </div>

        <div style={{ background: '#1e293b', borderRadius: 12, padding: '20px 22px', border: '1px solid #334155' }}>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={step_3_what_will_happen.forecast_sample} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="foreGradStory" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" tick={{ fill: '#475569', fontSize: 10 }} interval={5} tickLine={false} />
              <YAxis tickFormatter={fmt} tick={{ fill: '#475569', fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8 }}
                formatter={(v) => [`₹${v.toLocaleString()}`, 'Projected Daily Revenue']}
              />
              <Area type="monotone" dataKey="predicted_revenue" stroke="#38bdf8" strokeWidth={2} fill="url(#foreGradStory)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          STAGE 4: WHAT IF SOMETHING CHANGES? (SIMULATION)
      ───────────────────────────────────────────────────────────── */}
      <section style={{ background: '#111827', borderRadius: 16, padding: 28, border: '1px solid #1f2937', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <span style={{ fontSize: 22 }}>⚡</span>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#f59e0b', margin: 0 }}>
            {step_4_what_if.title}
          </h2>
          <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af', background: '#1f2937', padding: '3px 10px', borderRadius: 12 }}>
            Interactive Scenario Engine
          </span>
        </div>
        <div style={{ fontSize: 14, color: '#cbd5e1', marginBottom: 20 }}>
          Simulate changes to operating expenses, price adjustments, and customer demand to evaluate margin resilience.
        </div>

        {/* Sliders Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18, marginBottom: 22 }}>
          <div style={{ background: '#1e293b', borderRadius: 10, padding: 16, border: '1px solid #334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
              <span style={{ color: '#94a3b8' }}>Expenses (COGS)</span>
              <span style={{ color: expenseDelta > 0 ? '#ef4444' : '#10b981', fontWeight: 700 }}>
                {expenseDelta > 0 ? `+${expenseDelta}%` : `${expenseDelta}%`}
              </span>
            </div>
            <input
              type="range" min="-20" max="30" step="1"
              value={expenseDelta}
              onChange={e => handleExpenseChange(e.target.value)}
              style={{ width: '100%', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#64748b', marginTop: 4 }}>
              <span>-20% cut</span><span>0%</span><span>+30% inflation</span>
            </div>
          </div>

          <div style={{ background: '#1e293b', borderRadius: 10, padding: 16, border: '1px solid #334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
              <span style={{ color: '#94a3b8' }}>Pricing Level</span>
              <span style={{ color: priceDelta >= 0 ? '#10b981' : '#ef4444', fontWeight: 700 }}>
                {priceDelta > 0 ? `+${priceDelta}%` : `${priceDelta}%`}
              </span>
            </div>
            <input
              type="range" min="-15" max="25" step="1"
              value={priceDelta}
              onChange={e => handlePriceChange(e.target.value)}
              style={{ width: '100%', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#64748b', marginTop: 4 }}>
              <span>-15% discount</span><span>0%</span><span>+25% hike</span>
            </div>
          </div>

          <div style={{ background: '#1e293b', borderRadius: 10, padding: 16, border: '1px solid #334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
              <span style={{ color: '#94a3b8' }}>Sales Volume</span>
              <span style={{ color: volumeDelta >= 0 ? '#10b981' : '#ef4444', fontWeight: 700 }}>
                {volumeDelta > 0 ? `+${volumeDelta}%` : `${volumeDelta}%`}
              </span>
            </div>
            <input
              type="range" min="-25" max="25" step="1"
              value={volumeDelta}
              onChange={e => handleVolumeChange(e.target.value)}
              style={{ width: '100%', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#64748b', marginTop: 4 }}>
              <span>-25% slump</span><span>0%</span><span>+25% surge</span>
            </div>
          </div>
        </div>

        {/* Live Simulation Delta Card */}
        {simulation && (
          <div style={{ background: '#0f291e', borderRadius: 12, padding: 20, border: '1px solid #14532d' }}>
            <div style={{ fontSize: 12, color: '#4ade80', fontWeight: 600, textTransform: 'uppercase', marginBottom: 8 }}>
              Simulated Scenario Outcome
            </div>
            <div style={{ fontSize: 14, color: '#e2e8f0', marginBottom: 14, lineHeight: 1.5 }}>
              {simulation.executive_summary}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              <div style={{ background: '#091e14', borderRadius: 8, padding: '10px 14px' }}>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>Simulated Revenue</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#f8fafc', marginTop: 2 }}>
                  {fmt(simulation.simulated.revenue)}
                </div>
                <div style={{ fontSize: 11, color: simulation.delta.revenue_delta >= 0 ? '#4ade80' : '#f87171' }}>
                  {simulation.delta.revenue_delta >= 0 ? '+' : ''}{fmt(simulation.delta.revenue_delta)} ({simulation.delta.revenue_delta_pct}%)
                </div>
              </div>

              <div style={{ background: '#091e14', borderRadius: 8, padding: '10px 14px' }}>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>Simulated Gross Profit</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#f8fafc', marginTop: 2 }}>
                  {fmt(simulation.simulated.profit)}
                </div>
                <div style={{ fontSize: 11, color: simulation.delta.profit_delta >= 0 ? '#4ade80' : '#f87171' }}>
                  {simulation.delta.profit_delta >= 0 ? '+' : ''}{fmt(simulation.delta.profit_delta)} ({simulation.delta.profit_delta_pct}%)
                </div>
              </div>

              <div style={{ background: '#091e14', borderRadius: 8, padding: '10px 14px' }}>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>Simulated Margin %</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#f8fafc', marginTop: 2 }}>
                  {simulation.simulated.margin_pct}%
                </div>
                <div style={{ fontSize: 11, color: simulation.delta.margin_delta_pp >= 0 ? '#4ade80' : '#f87171' }}>
                  {simulation.delta.margin_delta_pp >= 0 ? '+' : ''}{simulation.delta.margin_delta_pp} pp shift
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ─────────────────────────────────────────────────────────────
          STAGE 5: WHAT SHOULD WE DO? (RECOMMENDATIONS)
      ───────────────────────────────────────────────────────────── */}
      <section style={{ background: '#111827', borderRadius: 16, padding: 28, border: '1px solid #1f2937' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <span style={{ fontSize: 22 }}>🎯</span>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#10b981', margin: 0 }}>
            {step_5_what_should_we_do.title}
          </h2>
          <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af', background: '#1f2937', padding: '3px 10px', borderRadius: 12 }}>
            Prescriptive Guidance
          </span>
        </div>
        <div style={{ fontSize: 14, color: '#cbd5e1', marginBottom: 20 }}>
          {step_5_what_should_we_do.headline}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {step_5_what_should_we_do.recommendations.map((rec, i) => (
            <div key={i} style={{ background: '#1e293b', borderRadius: 12, padding: 20, border: '1px solid #334155' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span style={{
                  padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700,
                  background: rec.priority === 'HIGH' ? '#7f1d1d' : rec.priority === 'MEDIUM' ? '#78350f' : '#14532d',
                  color: rec.priority === 'HIGH' ? '#fca5a5' : rec.priority === 'MEDIUM' ? '#fde68a' : '#86efac',
                }}>
                  {rec.priority} PRIORITY
                </span>
                <span style={{ fontSize: 12, color: '#64748b' }}>{rec.category}</span>
                <span style={{ marginLeft: 'auto', fontSize: 12, color: '#38bdf8', fontWeight: 600 }}>
                  Impact: {rec.expected_impact}
                </span>
              </div>

              <div style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', marginBottom: 6 }}>
                {rec.title}
              </div>
              <div style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.5, marginBottom: 14 }}>
                {rec.description}
              </div>

              <div style={{ background: '#0f172a', borderRadius: 8, padding: '12px 16px' }}>
                <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', marginBottom: 6 }}>
                  Action Checklist
                </div>
                {rec.action_items.map((act, j) => (
                  <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#cbd5e1', marginBottom: 4 }}>
                    <span style={{ color: '#10b981' }}>✔</span> {act}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
