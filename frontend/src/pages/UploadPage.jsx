import React, { useState, useEffect, useRef } from 'react'
import {
  uploadFile,
  mergeAndTrainDataset,
  listDatasetsManagement,
  getAnalyticsSummary
} from '../services/api'
import KPICard from '../components/analytics/KPICard'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'

const fmt = (v) => {
  if (v === undefined || v === null) return '₹0'
  const abs = Math.abs(v)
  if (abs >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`
  if (abs >= 1e5) return `₹${(v / 1e5).toFixed(2)} L`
  if (abs >= 1000) return `₹${(v / 1000).toFixed(1)}K`
  return `₹${Number(v).toLocaleString()}`
}

export default function UploadPage({ onDatasetReady, onNavigate }) {
  const [uploadedDatasets, setUploadedDatasets] = useState([])
  const [selectedDatasetId, setSelectedDatasetId] = useState(null)
  const [selectedMeta, setSelectedMeta] = useState(null)
  const [datasetAnalytics, setDatasetAnalytics] = useState(null)
  const [loadingAnalytics, setLoadingAnalytics] = useState(false)

  // Upload state
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState(null)
  const [uploadError, setUploadError] = useState(null)

  // Training state
  const [training, setTraining] = useState(false)
  const [trainResult, setTrainResult] = useState(null)
  const [trainError, setTrainError] = useState(null)

  const inputRef = useRef()

  const loadDatasets = async () => {
    try {
      const res = await listDatasetsManagement()
      const list = res.data || []
      const userUploads = list.filter(d => !d.is_master && d.dataset_id !== 'sample_sales')
      setUploadedDatasets(userUploads)
      if (userUploads.length > 0 && !selectedDatasetId) {
        setSelectedDatasetId(userUploads[0].dataset_id)
        setSelectedMeta(userUploads[0])
      }
    } catch (e) {
      console.warn('Could not fetch dataset management list:', e)
    }
  }

  useEffect(() => {
    loadDatasets()
  }, [])

  useEffect(() => {
    if (!selectedDatasetId) {
      setDatasetAnalytics(null)
      return
    }

    setLoadingAnalytics(true)
    getAnalyticsSummary(selectedDatasetId)
      .then(res => {
        setDatasetAnalytics(res.data)
      })
      .catch(e => {
        console.warn('Failed to load summary for uploaded dataset:', e)
      })
      .finally(() => {
        setLoadingAnalytics(false)
      })
  }, [selectedDatasetId])

  const handleFile = async (file) => {
    if (!file) return
    setUploading(true)
    setUploadResult(null)
    setUploadError(null)
    setTrainResult(null)
    setTrainError(null)

    const formData = new FormData()
    formData.append('file', file)
    try {
      const res = await uploadFile(formData)
      const data = res.data
      setUploadResult(data)
      setSelectedDatasetId(data.dataset_id)
      setSelectedMeta({
        dataset_id: data.dataset_id,
        filename: file.name,
        row_count: data.processed_rows || data.raw_rows,
        date_range: data.date_range?.range_str,
        created_at: new Date().toISOString()
      })

      loadDatasets()

      if (onDatasetReady) {
        onDatasetReady(data.dataset_id, {
          filename: file.name,
          dateRange: data.date_range?.range_str,
          rows: data.processed_rows || data.raw_rows,
        })
      }
    } catch (e) {
      setUploadError(e.response?.data?.detail || 'Upload processing failed')
    }
    setUploading(false)
  }

  const handleTrain = async () => {
    const targetId = selectedDatasetId || uploadResult?.dataset_id
    if (!targetId || training) return
    setTraining(true)
    setTrainError(null)
    try {
      const res = await mergeAndTrainDataset(targetId)
      setTrainResult(res.data)
      loadDatasets()
      if (onDatasetReady) {
        onDatasetReady(res.data.master_dataset_id || 'sample_sales', {
          filename: 'Master Merged Dataset',
          dateRange: selectedMeta?.date_range,
          rows: res.data.total_trained_rows,
        })
      }
    } catch (e) {
      setTrainError(e.response?.data?.detail || 'Training and merge failed')
    }
    setTraining(false)
  }

  const currentFilename = selectedMeta?.filename || uploadResult?.filename || (selectedDatasetId ? `${selectedDatasetId}.csv` : 'Uploaded File')
  const currentRowCount = selectedMeta?.row_count || uploadResult?.processed_rows || uploadResult?.raw_rows || datasetAnalytics?.summary?.total_transactions || 0
  const currentDateRange = selectedMeta?.date_range || uploadResult?.date_range?.range_str || 'Period within dataset'

  const kpis = uploadResult?.kpis || datasetAnalytics?.summary || {}
  const categories = uploadResult?.categories || datasetAnalytics?.category_breakdown || []
  const monthlyTrend = datasetAnalytics?.monthly_trend || []

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Upload & Incremental Data Pipeline</h1>
        <p className="page-subtitle">
          Upload periodic business data to inspect validation quality, evaluate batch metrics in isolation, and incrementally train the Master decision models.
        </p>
      </div>

      {/* Dataset Selection Bar (if uploads exist) */}
      {uploadedDatasets.length > 0 && (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '12px 18px',
          marginBottom: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Inspect Uploaded Batch:
            </span>
            <select
              value={selectedDatasetId || ''}
              onChange={(e) => {
                const newId = e.target.value
                setSelectedDatasetId(newId)
                const found = uploadedDatasets.find(d => d.dataset_id === newId)
                setSelectedMeta(found)
                setUploadResult(null)
                setTrainResult(null)
              }}
              className="select-input"
              style={{ padding: '6px 12px', fontSize: '12.5px' }}
            >
              {uploadedDatasets.map(d => (
                <option key={d.dataset_id} value={d.dataset_id}>
                  {d.filename || d.name || d.dataset_id} ({d.row_count} rows{d.date_range ? ` · ${d.date_range}` : ''})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => inputRef.current?.click()}
            className="btn btn-outline btn-sm"
          >
            Upload New File
          </button>
        </div>
      )}

      {/* Upload Drop Zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]) }}
        onClick={() => inputRef.current?.click()}
        style={{
          border: `2px dashed ${dragging ? 'var(--border-focus)' : 'var(--border-default)'}`,
          borderRadius: 'var(--radius-lg)',
          padding: selectedDatasetId ? '24px 20px' : '40px 24px',
          textAlign: 'center',
          cursor: 'pointer',
          background: dragging ? 'var(--bg-subtle)' : 'var(--bg-card)',
          transition: 'all 0.15s ease',
          marginBottom: 24,
        }}
      >
        <input ref={inputRef} type="file" accept=".csv,.xlsx,.xls,.json" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-text)'
          }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
            {uploading ? 'Processing and validating dataset...' : 'Select or drop business data file here'}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Supports CSV, Excel (.xlsx, .xls), and JSON with transaction dates and financial metrics
          </div>
        </div>
      </div>

      {uploading && (
        <div style={{
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius-md)',
          padding: '14px 18px',
          color: 'var(--accent-text)',
          border: '1px solid var(--accent-border)',
          marginBottom: 20,
          fontSize: '13px',
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <span>Running ingestion pipeline: Validating schema → Normalizing outliers → Computing period KPIs</span>
        </div>
      )}

      {uploadError && (
        <div style={{
          background: 'var(--bg-danger-subtle)',
          border: '1px solid var(--border-danger-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: 16,
          color: 'var(--color-danger-text)',
          marginBottom: 20,
          fontSize: '13px'
        }}>
          {uploadError}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          ISOLATED UPLOADED DATASET ANALYTICS
      ───────────────────────────────────────────────────────────── */}
      {selectedDatasetId && (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '24px 26px',
          marginBottom: 24
        }}>
          {/* Header Banner */}
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 18px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="badge badge-info">
                  Data Source: Uploaded Dataset — {currentFilename}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 4, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <span>Cleaned Rows: <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{currentRowCount.toLocaleString()}</strong></span>
                <span>•</span>
                <span>Coverage: <strong style={{ color: 'var(--text-secondary)' }}>{currentDateRange}</strong></span>
                <span>•</span>
                <span>ID: <code style={{ fontFamily: 'var(--font-mono)' }}>{selectedDatasetId}</code></span>
              </div>
            </div>

            <span className="badge badge-success">
              Validated & Isolated
            </span>
          </div>

          {/* Quick Isolated KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 22 }}>
            <KPICard
              title="Uploaded Revenue"
              value={fmt(kpis.total_revenue)}
              color="var(--chart-blue)"
              sub="Transactions in this file"
            />
            <KPICard
              title="Uploaded Gross Profit"
              value={fmt(kpis.gross_profit)}
              color="var(--color-success)"
              sub="Net revenue minus COGS"
            />
            <KPICard
              title="Batch Profit Margin"
              value={`${kpis.profit_margin_pct ?? 0}%`}
              color="var(--chart-violet)"
              sub="Profit ÷ Revenue"
            />
            <KPICard
              title="Units / Transactions"
              value={(kpis.total_units_sold !== undefined && kpis.total_units_sold !== null ? kpis.total_units_sold : (kpis.total_transactions || currentRowCount)).toLocaleString()}
              color="var(--chart-amber)"
              sub="Volume recorded in batch"
            />
            <KPICard
              title="Operating Cost (COGS)"
              value={fmt(kpis.total_cost)}
              color="var(--text-secondary)"
              sub="Direct expenses recorded"
            />
          </div>

          {/* Time Series Dynamics */}
          {monthlyTrend.length > 0 && (
            <div style={{
              background: 'var(--bg-surface)',
              borderRadius: 'var(--radius-md)',
              padding: '18px 20px',
              border: '1px solid var(--border-subtle)',
              marginBottom: 20
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontSize: '13px', color: 'var(--text-primary)', fontWeight: 600 }}>
                  Revenue & Gross Profit Dynamics for this Upload
                </h3>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Chronological Trace</span>
              </div>
              <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={monthlyTrend} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="upRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="upProfGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" opacity={0.6} />
                  <XAxis dataKey="period" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} />
                  <YAxis tickFormatter={fmt} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', fontSize: 12 }}
                    formatter={(v, name) => [`₹${Number(v).toLocaleString()}`, name]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)' }} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#3b82f6" strokeWidth={2} fill="url(#upRevGrad)" />
                  <Area type="monotone" dataKey="profit" name="Gross Profit" stroke="#10b981" strokeWidth={2} fill="url(#upProfGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Categories in this batch */}
          {categories && categories.length > 0 && (
            <div style={{
              background: 'var(--bg-surface)',
              borderRadius: 'var(--radius-md)',
              padding: '16px 18px',
              marginBottom: 22,
              border: '1px solid var(--border-subtle)'
            }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Product Categories in this Batch
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {categories.map((c, idx) => (
                  <div key={idx} style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '12px'
                  }}>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{c.category}</span>:{' '}
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{fmt(c.revenue)}</span>{' '}
                    <span style={{ color: 'var(--text-muted)' }}>({c.revenue_share_pct}%)</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Merge & Train Action Bar */}
          <div style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 14
          }}>
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Step 2: Train & Merge into Master Business Model
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 2 }}>
                Appends this batch into historical memory and retrains XGBoost for predictions.
              </div>
            </div>

            <button
              onClick={handleTrain}
              disabled={training || trainResult}
              className={`btn ${trainResult ? 'btn-secondary' : 'btn-primary'}`}
            >
              {training ? 'Retraining Models...' : trainResult ? 'Merged & Retrained' : 'Train & Merge Data'}
            </button>
          </div>
        </div>
      )}

      {trainError && (
        <div style={{
          background: 'var(--bg-danger-subtle)',
          border: '1px solid var(--border-danger-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: 16,
          color: 'var(--color-danger-text)',
          marginBottom: 20,
          fontSize: '13px'
        }}>
          {trainError}
        </div>
      )}

      {/* Retraining Success Report */}
      {trainResult && (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-success-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: 24,
          marginBottom: 24
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--color-success-text)' }}>
                XGBoost Model Retrained & Dataset Merged
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
                {trainResult.message}
              </div>
            </div>
            <span className="badge badge-success">Production Ready</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, margin: '16px 0' }}>
            <div style={{ background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', padding: '12px 16px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>New Rows Merged</div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                +{trainResult.new_uploaded_rows}
              </div>
            </div>
            <div style={{ background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', padding: '12px 16px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Master Corpus</div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                {trainResult.total_trained_rows.toLocaleString()} rows
              </div>
            </div>
            <div style={{ background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', padding: '12px 16px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Training Duration</div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                {trainResult.training_time_seconds}s
              </div>
            </div>
          </div>

          {onNavigate && (
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button
                onClick={() => onNavigate('dashboard')}
                className="btn btn-secondary btn-sm"
              >
                View in Master Dashboard
              </button>
              <button
                onClick={() => onNavigate('predictions')}
                className="btn btn-outline btn-sm"
              >
                View Predictions
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
