import React, { useEffect, useState, useRef } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts'
import {
  getProductSummary,
  getLatestTrainedProductSummary,
  listDatasets
} from '../services/api'

// Currency & Number Formatters
const fmtCur = (n) => {
  if (n === undefined || n === null) return '₹0'
  const abs = Math.abs(n)
  if (abs >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`
  if (abs >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`
  if (abs >= 1000) return `₹${(n / 1000).toFixed(1)}K`
  return `₹${Math.round(n).toLocaleString()}`
}

const fmtNum = (n) => {
  if (n === undefined || n === null) return '0'
  return Number(n).toLocaleString()
}

export default function ProductPerformance({ datasetId: propDatasetId = null }) {
  // Source Selection: 'trained' | 'uploaded'
  const [sourceType, setSourceType] = useState('trained')
  const [availableDatasets, setAvailableDatasets] = useState([])
  const [selectedUploadedId, setSelectedUploadedId] = useState('')
  const [loadingDatasets, setLoadingDatasets] = useState(false)

  // Analytics State
  const [metric, setMetric] = useState('quantity') // 'quantity' | 'revenue' | 'profit'
  const [topData, setTopData] = useState([])
  const [bottomData, setBottomData] = useState([])
  const [metaInfo, setMetaInfo] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const currentRequestId = useRef(0)

  // 1. Fetch available uploaded datasets for dropdown
  useEffect(() => {
    let isMounted = true
    setLoadingDatasets(true)
    listDatasets()
      .then((res) => {
        if (!isMounted) return
        const list = res.data || []
        const userDatasets = list.filter((d) => !d.is_master)
        setAvailableDatasets(userDatasets.length > 0 ? userDatasets : list)

        if (propDatasetId && propDatasetId !== 'sample_sales') {
          setSelectedUploadedId(propDatasetId)
        } else if (userDatasets.length > 0) {
          setSelectedUploadedId(userDatasets[0].dataset_id)
        } else if (list.length > 0) {
          setSelectedUploadedId(list[0].dataset_id)
        }
      })
      .catch((err) => {
        console.warn('Could not load uploaded datasets list:', err)
      })
      .finally(() => {
        if (isMounted) setLoadingDatasets(false)
      })

    return () => {
      isMounted = false
    }
  }, [propDatasetId])

  useEffect(() => {
    if (propDatasetId && propDatasetId !== 'sample_sales') {
      setSelectedUploadedId(propDatasetId)
    }
  }, [propDatasetId])

  // 2. Fetch product analytics
  useEffect(() => {
    const requestId = ++currentRequestId.current
    setError(null)

    if (sourceType === 'uploaded' && !selectedUploadedId) {
      setTopData([])
      setBottomData([])
      setMetaInfo(null)
      return
    }

    setLoading(true)

    const fetchPromises =
      sourceType === 'trained'
        ? [
            getLatestTrainedProductSummary(metric, 'top', 5),
            getLatestTrainedProductSummary(metric, 'bottom', 5),
          ]
        : [
            getProductSummary(selectedUploadedId, metric, 'top', 5),
            getProductSummary(selectedUploadedId, metric, 'bottom', 5),
          ]

    Promise.all(fetchPromises)
      .then(([topRes, bottomRes]) => {
        if (requestId !== currentRequestId.current) return
        const topProducts = topRes.data?.products || []
        const bottomProducts = bottomRes.data?.products || []
        setTopData(topProducts)
        setBottomData(bottomProducts)
        setMetaInfo(topRes.data || null)
        setError(null)
      })
      .catch((err) => {
        if (requestId !== currentRequestId.current) return
        console.error('Failed to load product performance:', err)
        setTopData([])
        setBottomData([])
        setMetaInfo(null)
        setError(err.response?.data?.detail || err.message || 'Failed to load product performance analytics.')
      })
      .finally(() => {
        if (requestId === currentRequestId.current) {
          setLoading(false)
        }
      })
  }, [sourceType, selectedUploadedId, metric])

  const metricLabel = {
    quantity: 'Units Sold',
    revenue: 'Revenue',
    profit: 'Gross Profit',
  }[metric]

  const activeDataKey = {
    quantity: 'qty',
    revenue: 'rev',
    profit: 'profit',
  }[metric]

  const customTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const row = payload[0].payload
      return (
        <div style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-md)',
          padding: '10px 14px',
          color: 'var(--text-primary)',
          fontSize: '12px',
          boxShadow: 'var(--shadow-md)',
        }}>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 4 }}>
            {row.product}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: 'var(--text-muted)' }}>Units Sold:</span>
              <strong style={{ fontFamily: 'var(--font-mono)' }}>{fmtNum(row.qty)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: 'var(--text-muted)' }}>Revenue:</span>
              <strong style={{ color: 'var(--accent-text)', fontFamily: 'var(--font-mono)' }}>{fmtCur(row.rev)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: 'var(--text-muted)' }}>Gross Profit:</span>
              <strong style={{ color: row.profit >= 0 ? 'var(--color-success)' : 'var(--color-danger)', fontFamily: 'var(--font-mono)' }}>
                {fmtCur(row.profit)}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: 'var(--text-muted)' }}>Profit Margin:</span>
              <strong style={{ fontFamily: 'var(--font-mono)' }}>
                {row.margin !== null && row.margin !== undefined ? `${row.margin.toFixed(1)}%` : 'N/A'}
              </strong>
            </div>
            {row.latest_inventory !== undefined && row.latest_inventory !== null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ color: 'var(--text-muted)' }}>Current Stock:</span>
                <strong style={{ fontFamily: 'var(--font-mono)' }}>{fmtNum(row.latest_inventory)} units</strong>
              </div>
            )}
          </div>
        </div>
      )
    }
    return null
  }

  const renderSection = (data, title, badgeText, barColor) => (
    <div style={{
      background: 'var(--bg-card)',
      borderRadius: 'var(--radius-lg)',
      padding: '20px 22px',
      border: '1px solid var(--border-subtle)',
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)', fontWeight: 600 }}>
            {title}
          </h3>
          <span className="badge badge-neutral" style={{ fontSize: '10px' }}>
            {badgeText}
          </span>
        </div>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          Ranked by {metricLabel}
        </span>
      </div>

      {data.length === 0 ? (
        <div style={{
          color: 'var(--text-muted)',
          fontSize: '13px',
          textAlign: 'center',
          padding: '40px 0',
        }}>
          No product records available in this selection.
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart
              layout="vertical"
              data={data}
              margin={{ top: 4, right: 14, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border-subtle)"
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                tickFormatter={metric === 'quantity' ? fmtNum : fmtCur}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="category"
                dataKey="product"
                tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={125}
              />
              <Tooltip content={customTooltip} />
              <Bar
                dataKey={activeDataKey}
                fill={barColor}
                radius={[0, 4, 4, 0]}
                name={metricLabel}
              />
            </BarChart>
          </ResponsiveContainer>

          {/* Micro table for margin & inventory */}
          <div style={{
            marginTop: 14,
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 10,
          }}>
            {data.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '12px',
                  padding: '5px 0',
                  borderBottom: idx < data.length - 1 ? '1px dashed var(--border-subtle)' : 'none',
                }}
              >
                <span
                  style={{
                    color: 'var(--text-secondary)',
                    fontWeight: 500,
                    maxWidth: '40%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={item.product}
                >
                  {item.product}
                </span>
                <div style={{ display: 'flex', gap: 14, color: 'var(--text-muted)', fontSize: '11.5px' }}>
                  <span>
                    Profit:{' '}
                    <strong style={{ color: item.profit >= 0 ? 'var(--color-success)' : 'var(--color-danger)', fontFamily: 'var(--font-mono)' }}>
                      {fmtCur(item.profit)}
                    </strong>
                  </span>
                  <span>
                    Margin:{' '}
                    <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {item.margin !== null && item.margin !== undefined ? `${item.margin.toFixed(1)}%` : 'N/A'}
                    </strong>
                  </span>
                  {item.latest_inventory !== undefined && item.latest_inventory !== null && (
                    <span>
                      Stock:{' '}
                      <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                        {fmtNum(item.latest_inventory)}
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )

  return (
    <div style={{ marginBottom: 28 }}>
      {/* Top Header Card */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        padding: '16px 20px',
        marginBottom: 16,
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}>
          <div>
            <h2 style={{
              fontSize: '15px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              margin: 0,
            }}>
              Product Sales & Volume Analytics
            </h2>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>
              High and low-performing product distribution by volume, revenue, and margin
            </div>
          </div>

          {/* Data Source Selector */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}>
            <span style={{
              fontSize: '11px',
              fontWeight: 600,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}>
              Source:
            </span>

            {/* Segmented Control */}
            <div style={{
              display: 'inline-flex',
              background: 'var(--bg-surface)',
              padding: 2,
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-default)',
            }}>
              <button
                type="button"
                onClick={() => setSourceType('trained')}
                style={{
                  padding: '5px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none',
                  background: sourceType === 'trained' ? 'var(--accent-primary)' : 'transparent',
                  color: sourceType === 'trained' ? '#ffffff' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Latest Trained Model
              </button>

              <button
                type="button"
                onClick={() => setSourceType('uploaded')}
                style={{
                  padding: '5px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none',
                  background: sourceType === 'uploaded' ? 'var(--accent-primary)' : 'transparent',
                  color: sourceType === 'uploaded' ? '#ffffff' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Uploaded Dataset
              </button>
            </div>

            {sourceType === 'uploaded' && (
              <select
                value={selectedUploadedId}
                onChange={(e) => setSelectedUploadedId(e.target.value)}
                disabled={loadingDatasets || availableDatasets.length === 0}
                className="select-input"
                style={{ padding: '5px 10px', fontSize: '12px' }}
              >
                {availableDatasets.length === 0 ? (
                  <option value="">No Uploaded Datasets Found</option>
                ) : (
                  availableDatasets.map((ds) => (
                    <option key={ds.dataset_id} value={ds.dataset_id}>
                      {ds.name || ds.filename || ds.dataset_id} ({ds.row_count || 0} rows)
                    </option>
                  ))
                )}
              </select>
            )}
          </div>
        </div>

        {metaInfo && !error && (
          <div style={{
            marginTop: 12,
            paddingTop: 10,
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            fontSize: '12px',
            color: 'var(--text-muted)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span>
                Active Corpus: <strong style={{ color: 'var(--text-primary)' }}>
                  {metaInfo.source_type === 'latest_trained' ? `Trained Model (${metaInfo.model_version || 'Production'})` : metaInfo.dataset_id}
                </strong>
              </span>
              <span>•</span>
              <span>Records Evaluated: <strong style={{ color: 'var(--text-primary)' }}>{fmtNum(metaInfo.records_analyzed)}</strong></span>
              {metaInfo.date_range && (
                <>
                  <span>•</span>
                  <span>Span: <strong style={{ color: 'var(--text-secondary)' }}>{metaInfo.date_range}</strong></span>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Metric Selector Toolbar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 16,
      }}>
        <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
          Rankings metric: <strong style={{ color: 'var(--text-primary)' }}>{metricLabel}</strong>
        </div>

        <div style={{
          display: 'inline-flex',
          background: 'var(--bg-surface)',
          padding: 2,
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-default)',
        }}>
          {[
            { id: 'quantity', label: 'Units Sold' },
            { id: 'revenue', label: 'Revenue' },
            { id: 'profit', label: 'Gross Profit' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setMetric(btn.id)}
              disabled={loading}
              style={{
                padding: '5px 12px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: metric === btn.id ? 'var(--bg-active)' : 'transparent',
                color: metric === btn.id ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: loading ? 'default' : 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Top 5 vs Bottom 5 */}
      {loading && (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading product performance analytics...
        </div>
      )}

      {error && !loading && (
        <div style={{
          background: 'var(--bg-danger-subtle)',
          border: '1px solid var(--border-danger-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: 16,
          color: 'var(--color-danger-text)',
          fontSize: '13px',
        }}>
          {error}
        </div>
      )}

      {!loading && !error && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18 }}>
          {renderSection(topData, 'Top Performing Products', 'Leading', 'var(--chart-blue)')}
          {renderSection(bottomData, 'Low Selling Products', 'Attention Required', 'var(--color-danger)')}
        </div>
      )}
    </div>
  )
}
