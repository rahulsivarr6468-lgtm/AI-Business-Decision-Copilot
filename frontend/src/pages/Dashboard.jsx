import React, { useEffect, useState, useCallback } from 'react'
import KPICard from '../components/analytics/KPICard'
import ProductPerformance from '../components/ProductPerformance'
import {
  getAnalyticsSummary,
  listDatasetsManagement
} from '../services/api'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'

// Currency Formatter
const fmt = (n) => {
  if (n === undefined || n === null) return '₹0'
  const abs = Math.abs(n)
  if (abs >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`
  if (abs >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`
  if (abs >= 1000) return `₹${(n / 1000).toFixed(1)}K`
  return `₹${Number(n).toLocaleString()}`
}

export default function Dashboard({ onNavigate }) {
  const [analytics, setAnalytics] = useState(null)
  const [masterMeta, setMasterMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  const loadMasterData = useCallback(async () => {
    try {
      setError(null)
      const [analyticsRes, datasetsRes] = await Promise.all([
        getAnalyticsSummary('sample_sales'),
        listDatasetsManagement().catch(() => ({ data: [] }))
      ])

      setAnalytics(analyticsRes.data)

      const datasets = datasetsRes.data || []
      const master = datasets.find(d => d.is_master || d.dataset_id === 'sample_sales') || {
        dataset_id: 'sample_sales',
        filename: 'Master Merged Dataset – Consolidated',
        row_count: analyticsRes.data?.summary?.total_transactions || 0,
        date_range: 'Historical Time Span',
        created_at: new Date().toISOString()
      }
      setMasterMeta(master)
    } catch (e) {
      console.error('Failed to load master analytics:', e)
      setError(e.response?.data?.detail || 'Failed to load Master Merged Dataset analytics.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadMasterData()
  }, [loadMasterData])

  const handleRefresh = () => {
    setRefreshing(true)
    loadMasterData()
  }

  if (loading && !analytics) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--text-muted)' }}>
        <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>Loading Business Analytics...</div>
        <div style={{ fontSize: '13px' }}>Aggregating master transactions, financial KPIs, and trend history</div>
      </div>
    )
  }

  if (error && !analytics) {
    return (
      <div style={{ maxWidth: 720, margin: '40px auto', background: 'var(--bg-danger-subtle)', border: '1px solid var(--border-danger-subtle)', borderRadius: 'var(--radius-lg)', padding: 24, color: 'var(--color-danger-text)' }}>
        <h3 style={{ margin: '0 0 8px', fontSize: '16px', color: 'var(--color-danger-text)' }}>Could not load Master Analytics</h3>
        <p style={{ fontSize: '13px', lineHeight: 1.5, marginBottom: 16 }}>{error}</p>
        <button onClick={handleRefresh} className="btn btn-secondary">
          Retry Connection
        </button>
      </div>
    )
  }

  const { summary = {}, monthly_trend = [], category_breakdown = [], region_breakdown = [] } = analytics || {}
  const latestTrend = monthly_trend.length > 0 ? monthly_trend[monthly_trend.length - 1] : {}
  const hasMonthlyTrend = Array.isArray(monthly_trend) && monthly_trend.length > 0
  const hasCategories = Array.isArray(category_breakdown) && category_breakdown.length > 0
  const hasRegions = Array.isArray(region_breakdown) && region_breakdown.length > 0

  const lastUpdatedStr = masterMeta?.created_at
    ? new Date(masterMeta.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : 'Active'

  const recordCount = masterMeta?.row_count || summary.total_transactions || 0
  const dateRangeDisplay = masterMeta?.date_range || 'Consolidated Historical Range'

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER & DATA SOURCE BAR
      ───────────────────────────────────────────────────────────── */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        padding: '20px 24px',
        marginBottom: 24,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span className="badge badge-neutral" style={{ color: 'var(--text-primary)', background: 'var(--bg-subtle)' }}>
                Data Source: Master Merged Dataset – Consolidated
              </span>
            </div>

            <h1 className="page-title">Executive Business Dashboard</h1>
            <div className="page-subtitle" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span>Verified Records: <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{recordCount.toLocaleString()}</strong></span>
              <span>•</span>
              <span>Coverage: <strong style={{ color: 'var(--text-primary)' }}>{dateRangeDisplay}</strong></span>
              <span>•</span>
              <span>Last Synced: <strong style={{ color: 'var(--text-secondary)' }}>{lastUpdatedStr}</strong></span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="btn btn-secondary btn-sm"
            >
              {refreshing ? 'Syncing...' : 'Refresh Data'}
            </button>

            {onNavigate && (
              <button
                onClick={() => onNavigate('upload')}
                className="btn btn-primary btn-sm"
              >
                Upload & Train Data
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. EXECUTIVE KPIS
      ───────────────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
        <KPICard
          title="Total Revenue"
          value={fmt(summary.total_revenue)}
          color="var(--chart-blue)"
          sub={summary.total_transactions ? `${summary.total_transactions.toLocaleString()} total orders` : 'Consolidated master'}
        />
        <KPICard
          title="Gross Profit"
          value={fmt(summary.gross_profit)}
          color="var(--color-success)"
          sub={`Margin: ${summary.profit_margin_pct ?? 0}%`}
        />
        <KPICard
          title="Profit Margin"
          value={`${summary.profit_margin_pct ?? 0}%`}
          color="var(--chart-violet)"
          sub="Aggregate Profit ÷ Revenue"
        />
        <KPICard
          title="Total Units Sold"
          value={summary.total_units_sold !== undefined && summary.total_units_sold !== null ? summary.total_units_sold.toLocaleString() : `${summary.total_transactions ?? 0}`}
          color="var(--chart-amber)"
          sub={summary.total_units_sold ? 'Product volume delivered' : 'Recorded transactions'}
        />
        <KPICard
          title="Operating Cost (COGS)"
          value={fmt(summary.total_cost)}
          color="var(--text-secondary)"
          sub="Direct & product expenses"
        />
        {latestTrend.mom_growth_pct !== undefined && latestTrend.mom_growth_pct !== null && (
          <KPICard
            title="MoM Growth"
            value={`${latestTrend.mom_growth_pct > 0 ? '+' : ''}${latestTrend.mom_growth_pct}%`}
            trend={latestTrend.mom_growth_pct}
            sub="Most recent period delta"
          />
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. REVENUE & PROFIT VISUALIZATIONS
      ───────────────────────────────────────────────────────────── */}
      {hasMonthlyTrend && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 18, marginBottom: 24 }}>
          {/* Revenue Trend Area Chart */}
          <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', padding: '20px 22px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)', fontWeight: 600 }}>
                Monthly Revenue & Profit Dynamics
              </h3>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Historical Chronology</span>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={monthly_trend} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="masterRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="masterProfGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" opacity={0.6} />
                <XAxis dataKey="period" tick={{ fill: 'var(--text-muted)', fontSize: 10.5 }} tickLine={false} />
                <YAxis tickFormatter={fmt} tick={{ fill: 'var(--text-muted)', fontSize: 10.5 }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', fontSize: 12 }}
                  formatter={(v, name) => [`₹${Number(v).toLocaleString()}`, name]}
                />
                <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)', paddingTop: 6 }} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#3b82f6" strokeWidth={2} fill="url(#masterRevGrad)" />
                <Area type="monotone" dataKey="profit" name="Gross Profit" stroke="#10b981" strokeWidth={2} fill="url(#masterProfGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Revenue vs Cost Bar Chart */}
          <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', padding: '20px 22px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)', fontWeight: 600 }}>
                Revenue vs Operating Cost (COGS)
              </h3>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Cost Efficiency</span>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={monthly_trend} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" opacity={0.6} />
                <XAxis dataKey="period" tick={{ fill: 'var(--text-muted)', fontSize: 10.5 }} tickLine={false} />
                <YAxis tickFormatter={fmt} tick={{ fill: 'var(--text-muted)', fontSize: 10.5 }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', fontSize: 12 }}
                  formatter={(v, name) => [`₹${Number(v).toLocaleString()}`, name]}
                />
                <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)', paddingTop: 6 }} />
                <Bar dataKey="revenue" name="Revenue" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="cost" name="Cost" fill="#64748b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          4. PRODUCT PERFORMANCE
      ───────────────────────────────────────────────────────────── */}
      <ProductPerformance datasetId="sample_sales" />

      {/* ─────────────────────────────────────────────────────────────
          5. CATEGORY & REGIONAL BREAKDOWNS
      ───────────────────────────────────────────────────────────── */}
      {(hasCategories || hasRegions) && (
        <div style={{ display: 'grid', gridTemplateColumns: hasCategories && hasRegions ? 'repeat(auto-fit, minmax(360px, 1fr))' : '1fr', gap: 18, marginBottom: 28 }}>
          {/* Category Performance */}
          {hasCategories && (
            <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', padding: '20px 22px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: '13.5px', color: 'var(--text-primary)', margin: 0, fontWeight: 600 }}>
                  Revenue by Product Category
                </h3>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Category Mix</span>
              </div>
              {category_breakdown.slice(0, 5).map((cat, i) => (
                <div key={i} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: '12.5px' }}>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{cat.category}</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                      {fmt(cat.revenue)}{' '}
                      <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({cat.revenue_share_pct}%)</span>
                    </span>
                  </div>
                  <div style={{ height: 5, background: 'var(--bg-surface)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{
                      width: `${Math.min(100, Math.max(0, cat.revenue_share_pct))}%`,
                      height: '100%',
                      background: i === 0 ? 'var(--chart-blue)' : i === 1 ? 'var(--chart-violet)' : 'var(--chart-emerald)',
                      borderRadius: 3
                    }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Region Performance */}
          {hasRegions && (
            <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', padding: '20px 22px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: '13.5px', color: 'var(--text-primary)', margin: 0, fontWeight: 600 }}>
                  Revenue by Geographic Region
                </h3>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Regional Distribution</span>
              </div>
              {region_breakdown.slice(0, 5).map((reg, i) => (
                <div key={i} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: '12.5px' }}>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{reg.region}</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                      {fmt(reg.revenue)}{' '}
                      <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({reg.revenue_share_pct}%)</span>
                    </span>
                  </div>
                  <div style={{ height: 5, background: 'var(--bg-surface)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{
                      width: `${Math.min(100, Math.max(0, reg.revenue_share_pct))}%`,
                      height: '100%',
                      background: i === 0 ? 'var(--chart-emerald)' : i === 1 ? 'var(--chart-cyan)' : 'var(--chart-blue)',
                      borderRadius: 3
                    }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
