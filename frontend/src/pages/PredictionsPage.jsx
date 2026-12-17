import React, { useEffect, useState, useCallback } from 'react'
import { getForecast, getProductAnalytics } from '../services/api'
import KPICard from '../components/analytics/KPICard'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'

// Currency Formatter
const fmt = (v) => {
  if (v === undefined || v === null) return '₹0'
  const abs = Math.abs(v)
  if (abs >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`
  if (abs >= 1e5) return `₹${(v / 1e5).toFixed(2)} L`
  if (abs >= 1000) return `₹${(v / 1000).toFixed(1)}K`
  return `₹${Number(v).toLocaleString()}`
}

export default function PredictionsPage({ datasetId = 'sample_sales' }) {
  const activeDataset = datasetId || 'sample_sales'

  // Tab: 'forecast' | 'historical_products'
  const [activeSection, setActiveSection] = useState('forecast')

  // Forecast state
  const [forecast, setForecast] = useState(null)
  const [loadingForecast, setLoadingForecast] = useState(false)
  const [forecastError, setForecastError] = useState(null)
  const [horizon, setHorizon] = useState(30)
  const [selectedProduct, setSelectedProduct] = useState('all')

  // Historical Product Analytics state
  const [productData, setProductData] = useState(null)
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [productError, setProductError] = useState(null)
  const [inspectedProduct, setInspectedProduct] = useState(null)

  // 1. Fetch Forecast
  const loadForecast = useCallback(async (h, prod) => {
    setLoadingForecast(true)
    setForecastError(null)
    try {
      const prodParam = prod === 'all' ? null : prod
      const res = await getForecast(activeDataset, h, prodParam)
      setForecast(res.data)
    } catch (e) {
      console.error('Failed to load forecast:', e)
      setForecastError(e.response?.data?.detail || 'Failed to generate forecast.')
    } finally {
      setLoadingForecast(false)
    }
  }, [activeDataset])

  // 2. Fetch Historical Product Analytics
  const loadProductAnalytics = useCallback(async () => {
    setLoadingProducts(true)
    setProductError(null)
    try {
      const res = await getProductAnalytics(activeDataset)
      setProductData(res.data)
      if (res.data?.products?.length > 0 && !inspectedProduct) {
        setInspectedProduct(res.data.products[0])
      }
    } catch (e) {
      console.error('Failed to load product analytics:', e)
      setProductError(e.response?.data?.detail || 'Failed to load historical product analytics.')
    } finally {
      setLoadingProducts(false)
    }
  }, [activeDataset, inspectedProduct])

  useEffect(() => {
    loadForecast(horizon, selectedProduct)
  }, [loadForecast, horizon, selectedProduct])

  useEffect(() => {
    loadProductAnalytics()
  }, [loadProductAnalytics])

  const productsList = productData?.products || []
  const overall = productData?.overall || {}
  const currentInspected = inspectedProduct || (productsList.length > 0 ? productsList[0] : null)

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 22 }}>
        <h1 className="page-title">Predictions & Product Demand Forecast</h1>
        <p className="page-subtitle">
          Engineered time-series forecasting powered by XGBoost with lag features, cyclical calendar metrics, and historical actuals.
        </p>
      </div>

      {/* Navigation Sub-Tabs */}
      <div style={{
        display: 'inline-flex',
        background: 'var(--bg-card)',
        padding: 3,
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-subtle)',
        marginBottom: 22,
      }}>
        <button
          onClick={() => setActiveSection('forecast')}
          style={{
            padding: '7px 18px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: activeSection === 'forecast' ? 'var(--bg-active)' : 'transparent',
            color: activeSection === 'forecast' ? 'var(--text-primary)' : 'var(--text-muted)',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          Future Sales & Revenue Forecast
        </button>

        <button
          onClick={() => setActiveSection('historical_products')}
          style={{
            padding: '7px 18px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: activeSection === 'historical_products' ? 'var(--bg-active)' : 'transparent',
            color: activeSection === 'historical_products' ? 'var(--text-primary)' : 'var(--text-muted)',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          Historical Product Performance
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION A: FUTURE PRODUCT SALES PREDICTIONS
      ───────────────────────────────────────────────────────────── */}
      {activeSection === 'forecast' && (
        <div>
          {/* Controls Bar: Horizon Selector & Product Selector */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            padding: '14px 20px',
            marginBottom: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16
          }}>
            {/* Horizon Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Forecast Horizon:
              </span>
              <div style={{
                display: 'inline-flex',
                background: 'var(--bg-surface)',
                padding: 2,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-default)',
              }}>
                {[7, 14, 30, 60, 90].map(d => (
                  <button
                    key={d}
                    onClick={() => setHorizon(d)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: 'var(--radius-sm)',
                      border: 'none',
                      background: horizon === d ? 'var(--accent-primary)' : 'transparent',
                      color: horizon === d ? '#ffffff' : 'var(--text-secondary)',
                      fontWeight: 600,
                      fontSize: '12px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {d} Days
                  </button>
                ))}
              </div>
            </div>

            {/* Product Selector Filter */}
            {productsList.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Target Product:
                </span>
                <select
                  value={selectedProduct}
                  onChange={e => setSelectedProduct(e.target.value)}
                  className="select-input"
                  style={{ padding: '5px 12px', fontSize: '12.5px' }}
                >
                  <option value="all">All Products (Consolidated)</option>
                  {productsList.map((p, idx) => (
                    <option key={idx} value={p.product}>
                      {p.product} ({p.revenue_share_pct}% share)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Model Metadata Status Bar */}
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 16px',
            marginBottom: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span>Model: <strong style={{ color: 'var(--text-primary)' }}>{forecast?.model_version || 'v1.0 (XGBoost Regressor)'}</strong></span>
              <span>•</span>
              <span>Target: <strong style={{ color: 'var(--text-primary)' }}>{forecast?.selected_product || 'All Products Consolidated'}</strong></span>
              <span>•</span>
              <span>Active Corpus: <strong style={{ color: 'var(--text-secondary)' }}>{activeDataset}</strong></span>
            </div>
            <span className="badge badge-success" style={{ fontSize: '10px' }}>
              Engine Synced
            </span>
          </div>

          {loadingForecast && (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              Generating forecast curves with gradient-boosted time-series estimators...
            </div>
          )}

          {forecastError && (
            <div style={{ background: 'var(--bg-danger-subtle)', border: '1px solid var(--border-danger-subtle)', borderRadius: 'var(--radius-md)', padding: 16, color: 'var(--color-danger-text)', marginBottom: 20 }}>
              {forecastError}
            </div>
          )}

          {forecast && !loadingForecast && (
            <>
              {/* Projected KPI Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
                <KPICard
                  title={`Projected Revenue (${horizon} Days)`}
                  value={fmt(forecast.total_projected_revenue)}
                  color="var(--chart-blue)"
                  sub="Cumulative expected top-line"
                />
                <KPICard
                  title="Daily Expected Run-Rate"
                  value={fmt(forecast.daily_average_revenue)}
                  color="var(--color-success)"
                  sub="Projected revenue per day"
                />
                <KPICard
                  title="Projected Units Demand"
                  value={forecast.total_projected_units?.toLocaleString() || '—'}
                  color="var(--chart-amber)"
                  sub="Estimated delivery volume"
                />
                <KPICard
                  title="Uncertainty Confidence Band"
                  value="±12%"
                  color="var(--chart-violet)"
                  sub="Standard statistical interval"
                />
              </div>

              {/* Forecast Time Series Chart */}
              <div style={{
                background: 'var(--bg-card)',
                borderRadius: 'var(--radius-lg)',
                padding: '22px 24px',
                border: '1px solid var(--border-subtle)',
                marginBottom: 22
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)', fontWeight: 600 }}>
                    Daily Sales & Revenue Projection Curve — Next {horizon} Days
                  </h3>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Target: {forecast.selected_product}
                  </span>
                </div>

                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={forecast.forecast} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="foreRevGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#64748b" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#64748b" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" opacity={0.6} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                      interval={Math.max(1, Math.floor(forecast.forecast.length / 7))}
                      tickLine={false}
                    />
                    <YAxis tickFormatter={fmt} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', fontSize: 12 }}
                      formatter={(v, name) => [name.includes('Units') ? `${Number(v).toLocaleString()} units` : `₹${Number(v).toLocaleString()}`, name]}
                    />
                    <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)', paddingTop: 8 }} />
                    <Area
                      type="monotone"
                      dataKey="confidence_upper"
                      name="Confidence Upper"
                      stroke="#475569"
                      strokeDasharray="3 3"
                      fill="url(#confGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="predicted_revenue"
                      name="Projected Daily Revenue"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      fill="url(#foreRevGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="confidence_lower"
                      name="Confidence Lower"
                      stroke="#475569"
                      strokeDasharray="3 3"
                      fill="transparent"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Future Product Sales Breakdown Table */}
              {forecast.product_breakdown && forecast.product_breakdown.length > 0 && (
                <div style={{
                  background: 'var(--bg-card)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '20px 22px',
                  border: '1px solid var(--border-subtle)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <h3 style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)', fontWeight: 600 }}>
                      Future Product Sales & Demand Breakdown ({horizon} Days)
                    </h3>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      Weightings derived from historical momentum
                    </span>
                  </div>

                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Historical Share</th>
                          <th>Projected Revenue</th>
                          <th>Projected Units Demand</th>
                          <th>Daily Expected Run-Rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {forecast.product_breakdown.map((pb, idx) => (
                          <tr key={idx}>
                            <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                              {pb.product}
                            </td>
                            <td>
                              <span className="badge badge-neutral" style={{ fontFamily: 'var(--font-mono)' }}>
                                {pb.revenue_share_pct}%
                              </span>
                            </td>
                            <td style={{ fontWeight: 600, color: 'var(--color-success)', fontFamily: 'var(--font-mono)' }}>
                              {fmt(pb.projected_revenue)}
                            </td>
                            <td style={{ color: 'var(--chart-amber)', fontFamily: 'var(--font-mono)' }}>
                              {pb.projected_units.toLocaleString()} units
                            </td>
                            <td style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                              {fmt(pb.projected_revenue / horizon)}/day
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SECTION B: HISTORICAL PRODUCT SALES ANALYSIS
      ───────────────────────────────────────────────────────────── */}
      {activeSection === 'historical_products' && (
        <div>
          {loadingProducts && (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading historical product sales records...
            </div>
          )}

          {productError && (
            <div style={{ background: 'var(--bg-danger-subtle)', border: '1px solid var(--border-danger-subtle)', borderRadius: 'var(--radius-md)', padding: 16, color: 'var(--color-danger-text)', marginBottom: 20 }}>
              {productError}
            </div>
          )}

          {productData && !loadingProducts && (
            <>
              {/* Product Selector Dropdown */}
              <div style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                padding: '14px 20px',
                marginBottom: 18,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 14
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Select Product to Inspect:
                  </span>
                  <select
                    value={currentInspected?.product || ''}
                    onChange={(e) => {
                      const found = productsList.find(p => p.product === e.target.value)
                      if (found) setInspectedProduct(found)
                    }}
                    className="select-input"
                    style={{ padding: '6px 14px', fontSize: '13px' }}
                  >
                    {productsList.map((p, idx) => (
                      <option key={idx} value={p.product}>
                        {p.product} (Revenue: {fmt(p.revenue)})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Total Catalog Items: <strong style={{ color: 'var(--text-primary)' }}>{overall.product_count}</strong>
                </div>
              </div>

              {/* Inspected Product Detailed Cards */}
              {currentInspected && (
                <div style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '20px 24px',
                  marginBottom: 22
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <h2 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                        {currentInspected.product}
                      </h2>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 2 }}>
                        Historical Sales Profile & Financial Margin Health
                      </div>
                    </div>
                    <span className="badge badge-neutral" style={{ fontFamily: 'var(--font-mono)' }}>
                      {currentInspected.revenue_share_pct}% of Catalog Revenue
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                    <KPICard
                      title="Units Sold"
                      value={currentInspected.units?.toLocaleString()}
                      color="var(--chart-amber)"
                      sub="Historical volume"
                    />
                    <KPICard
                      title="Historical Revenue"
                      value={fmt(currentInspected.revenue)}
                      color="var(--chart-blue)"
                      sub="Gross revenue"
                    />
                    <KPICard
                      title="Gross Profit"
                      value={fmt(currentInspected.profit)}
                      color="var(--color-success)"
                      sub="Revenue minus cost"
                    />
                    <KPICard
                      title="Profit Margin"
                      value={`${currentInspected.margin_pct}%`}
                      color="var(--chart-violet)"
                      sub="Margin efficiency"
                    />
                    <KPICard
                      title="Current Inventory"
                      value={currentInspected.inventory !== null ? Number(currentInspected.inventory).toLocaleString() : 'Not Tracked'}
                      color="var(--text-secondary)"
                      sub="Warehouse stock level"
                    />
                  </div>
                </div>
              )}

              {/* Product Comparison BarChart */}
              <div style={{
                background: 'var(--bg-card)',
                borderRadius: 'var(--radius-lg)',
                padding: '22px 24px',
                border: '1px solid var(--border-subtle)',
                marginBottom: 22
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)', fontWeight: 600 }}>
                    Historical Revenue & Profit by Product Comparison
                  </h3>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Top Catalog Performers</span>
                </div>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={productsList.slice(0, 10)} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" opacity={0.6} />
                    <XAxis dataKey="product" tick={{ fill: 'var(--text-muted)', fontSize: 10.5 }} tickLine={false} />
                    <YAxis tickFormatter={fmt} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', fontSize: 12 }}
                      formatter={(v, name) => [`₹${Number(v).toLocaleString()}`, name]}
                    />
                    <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)', paddingTop: 6 }} />
                    <Bar dataKey="revenue" name="Historical Revenue" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="profit" name="Gross Profit" fill="#10b981" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Full Historical Product Table */}
              <div style={{
                background: 'var(--bg-card)',
                borderRadius: 'var(--radius-lg)',
                padding: '20px 22px',
                border: '1px solid var(--border-subtle)'
              }}>
                <h3 style={{ margin: '0 0 14px', fontSize: '13.5px', color: 'var(--text-primary)', fontWeight: 600 }}>
                  Catalog Historical Product Performance Table
                </h3>

                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Units Sold</th>
                        <th>Revenue</th>
                        <th>Gross Profit</th>
                        <th>Margin %</th>
                        <th>Current Stock</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productsList.map((p, idx) => (
                        <tr
                          key={idx}
                          style={{
                            background: currentInspected?.product === p.product ? 'var(--bg-subtle)' : 'transparent',
                          }}
                        >
                          <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {p.product}
                          </td>
                          <td style={{ color: 'var(--chart-amber)', fontFamily: 'var(--font-mono)' }}>
                            {p.units.toLocaleString()}
                          </td>
                          <td style={{ fontWeight: 600, color: 'var(--color-success)', fontFamily: 'var(--font-mono)' }}>
                            {fmt(p.revenue)}
                          </td>
                          <td style={{ color: 'var(--chart-blue)', fontFamily: 'var(--font-mono)' }}>
                            {fmt(p.profit)}
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                            <span style={{ color: p.margin_pct >= 20 ? 'var(--color-success)' : p.margin_pct >= 10 ? 'var(--color-warning)' : 'var(--color-danger)' }}>
                              {p.margin_pct}%
                            </span>
                          </td>
                          <td style={{ color: p.inventory !== null ? 'var(--text-secondary)' : 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            {p.inventory !== null ? Number(p.inventory).toLocaleString() : '—'}
                          </td>
                          <td>
                            <button
                              onClick={() => {
                                setInspectedProduct(p)
                                setSelectedProduct(p.product)
                                setActiveSection('forecast')
                              }}
                              className="btn btn-outline btn-sm"
                            >
                              Forecast Product
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
