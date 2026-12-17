import React, { useEffect, useState, useMemo } from 'react'
import {
  listDatasetsManagement,
  getDatasetPreview,
  deleteDataset
} from '../services/api'

const fmtNum = (n) => {
  if (n === undefined || n === null) return '0'
  return Number(n).toLocaleString()
}

export default function SettingsPage({ activeDatasetId = null, onDatasetDeleted }) {
  const [activeTab, setActiveTab] = useState('datasets') // 'datasets' | 'general'
  const [datasets, setDatasets] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('date_desc')
  const [page, setPage] = useState(1)
  const pageSize = 8

  // Preview Modal State
  const [previewDataset, setPreviewDataset] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState(null)
  const [previewData, setPreviewData] = useState(null)

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  const loadDatasets = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await listDatasetsManagement()
      setDatasets(res.data || [])
    } catch (err) {
      console.error('Error fetching datasets for management:', err)
      setError(err.response?.data?.detail || err.message || 'Failed to load datasets.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDatasets()
  }, [])

  const filteredDatasets = useMemo(() => {
    let list = [...datasets]

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      list = list.filter(
        (d) =>
          d.dataset_id?.toLowerCase().includes(q) ||
          d.name?.toLowerCase().includes(q) ||
          d.filename?.toLowerCase().includes(q)
      )
    }

    list.sort((a, b) => {
      if (sortBy === 'date_desc') {
        return new Date(b.created_at || 0) - new Date(a.created_at || 0)
      }
      if (sortBy === 'date_asc') {
        return new Date(a.created_at || 0) - new Date(b.created_at || 0)
      }
      if (sortBy === 'rows_desc') {
        return (b.row_count || 0) - (a.row_count || 0)
      }
      if (sortBy === 'rows_asc') {
        return (a.row_count || 0) - (b.row_count || 0)
      }
      if (sortBy === 'name_asc') {
        return (a.name || a.filename || '').localeCompare(b.name || b.filename || '')
      }
      return 0
    })

    return list
  }, [datasets, searchQuery, sortBy])

  const totalPages = Math.ceil(filteredDatasets.length / pageSize) || 1
  const paginatedDatasets = useMemo(() => {
    const start = (page - 1) * pageSize
    return filteredDatasets.slice(start, start + pageSize)
  }, [filteredDatasets, page])

  const handleOpenPreview = async (dataset) => {
    setPreviewDataset(dataset)
    setPreviewLoading(true)
    setPreviewError(null)
    setPreviewData(null)
    try {
      const res = await getDatasetPreview(dataset.dataset_id, 15)
      setPreviewData(res.data)
    } catch (err) {
      setPreviewError(err.response?.data?.detail || 'Failed to load dataset preview.')
    } finally {
      setPreviewLoading(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError(null)
    try {
      const res = await deleteDataset(deleteTarget.dataset_id)
      setSuccessMsg(res.data?.message || `Dataset '${deleteTarget.name}' was successfully deleted.`)
      setDeleteTarget(null)
      await loadDatasets()
      if (onDatasetDeleted) {
        onDatasetDeleted(deleteTarget.dataset_id)
      }
    } catch (err) {
      console.error('Delete dataset failed:', err)
      setDeleteError(err.response?.data?.detail || err.message || 'Failed to delete dataset.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 22 }}>
        <h1 className="page-title">Platform Settings</h1>
        <p className="page-subtitle">
          Configure analytical models, audit uploaded business data sources, and manage training corpora.
        </p>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'inline-flex',
        background: 'var(--bg-card)',
        padding: 3,
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-subtle)',
        marginBottom: 20,
      }}>
        <button
          onClick={() => setActiveTab('datasets')}
          style={{
            padding: '7px 18px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: activeTab === 'datasets' ? 'var(--bg-active)' : 'transparent',
            color: activeTab === 'datasets' ? 'var(--text-primary)' : 'var(--text-muted)',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          Dataset Management
        </button>
        <button
          onClick={() => setActiveTab('general')}
          style={{
            padding: '7px 18px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: activeTab === 'general' ? 'var(--bg-active)' : 'transparent',
            color: activeTab === 'general' ? 'var(--text-primary)' : 'var(--text-muted)',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          System Configuration
        </button>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div style={{ marginBottom: 16, padding: '12px 18px', background: 'var(--bg-success-subtle)', border: '1px solid var(--border-success-subtle)', borderRadius: 'var(--radius-md)', color: 'var(--color-success-text)', fontSize: '13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} style={{ background: 'transparent', border: 'none', color: 'var(--color-success-text)', cursor: 'pointer', fontSize: '14px' }}>✕</button>
        </div>
      )}

      {error && (
        <div style={{ marginBottom: 16, padding: '12px 18px', background: 'var(--bg-danger-subtle)', border: '1px solid var(--border-danger-subtle)', borderRadius: 'var(--radius-md)', color: 'var(--color-danger-text)', fontSize: '13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{error}</span>
          <button onClick={() => setError(null)} style={{ background: 'transparent', border: 'none', color: 'var(--color-danger-text)', cursor: 'pointer', fontSize: '14px' }}>✕</button>
        </div>
      )}

      {activeTab === 'datasets' && (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '20px 24px',
          marginBottom: 24
        }}>
          {/* Controls Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div style={{ flex: 1, minWidth: 240, maxWidth: 360 }}>
              <input
                type="text"
                placeholder="Search by filename or ID..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setPage(1)
                }}
                className="input-text"
                style={{ width: '100%' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="select-input"
                style={{ fontSize: '12.5px' }}
              >
                <option value="date_desc">Upload Date (Newest)</option>
                <option value="date_asc">Upload Date (Oldest)</option>
                <option value="rows_desc">Row Count (Highest)</option>
                <option value="rows_asc">Row Count (Lowest)</option>
                <option value="name_asc">Filename (A-Z)</option>
              </select>

              <button
                onClick={loadDatasets}
                disabled={loading}
                className="btn btn-outline btn-sm"
              >
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>

          {/* Table */}
          {loading && datasets.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading datasets...
            </div>
          ) : filteredDatasets.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              No datasets found matching your search.
            </div>
          ) : (
            <>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Filename / Corpus</th>
                      <th>Dataset ID</th>
                      <th>Rows</th>
                      <th>Date Span</th>
                      <th>Type</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedDatasets.map((d) => (
                      <tr key={d.dataset_id}>
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {d.filename || d.name}
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          {d.dataset_id}
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                          {fmtNum(d.row_count)}
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                          {d.date_range || 'Span in file'}
                        </td>
                        <td>
                          {d.is_master || d.dataset_id === 'sample_sales' ? (
                            <span className="badge badge-info">Master Consolidated</span>
                          ) : (
                            <span className="badge badge-neutral">Uploaded Batch</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              onClick={() => handleOpenPreview(d)}
                              className="btn btn-outline btn-sm"
                            >
                              Preview
                            </button>
                            {d.can_delete && (
                              <button
                                onClick={() => {
                                  setDeleteTarget(d)
                                  setDeleteError(null)
                                }}
                                className="btn btn-danger-outline btn-sm"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Page {page} of {totalPages} ({filteredDatasets.length} total)
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="btn btn-outline btn-sm"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="btn btn-outline btn-sm"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'general' && (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '24px 26px',
        }}>
          <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 16px' }}>
            System & Engine Configuration
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            <div style={{ background: 'var(--bg-surface)', padding: '16px 18px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Forecasting Model</div>
              <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginTop: 4 }}>XGBoost Regressor / PureGradientBooster</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>Time series lag features (lag-1, lag-7, rolling-7, calendar waves)</div>
            </div>

            <div style={{ background: 'var(--bg-surface)', padding: '16px 18px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Decision Copilot Mode</div>
              <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginTop: 4 }}>Dual Mode (Fast + Smart Gemini)</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>Sub-second local keyword & KPI engine + deep LLM reasoning</div>
            </div>

            <div style={{ background: 'var(--bg-surface)', padding: '16px 18px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Storage Repository</div>
              <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginTop: 4 }}>PostgreSQL + Disk Artifact Cache</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>Consolidated transactions with model artifacts directory</div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewDataset && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 200,
          padding: 20,
        }}>
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-lg)',
            width: '100%',
            maxWidth: 900,
            maxHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: 'var(--shadow-lg)',
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', color: 'var(--text-primary)', fontWeight: 600 }}>
                  Preview: {previewDataset.filename || previewDataset.name}
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 2 }}>
                  Showing first 15 records · ID: {previewDataset.dataset_id}
                </div>
              </div>
              <button
                onClick={() => setPreviewDataset(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '18px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
              {previewLoading && <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 30 }}>Loading preview records...</div>}
              {previewError && <div style={{ color: 'var(--color-danger-text)', padding: 20 }}>{previewError}</div>}

              {previewData && (
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        {previewData.columns?.map((col, idx) => (
                          <th key={idx}>{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.rows?.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {previewData.columns?.map((col, cIdx) => (
                            <td key={cIdx} style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                              {String(row[col] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => setPreviewDataset(null)}
                className="btn btn-secondary"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.45)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 200,
          padding: 20,
        }}>
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-danger-subtle)',
            borderRadius: 'var(--radius-lg)',
            width: '100%',
            maxWidth: 480,
            padding: 24,
            boxShadow: 'var(--shadow-lg)',
          }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '16px', color: 'var(--color-danger-text)', fontWeight: 600 }}>
              Delete Dataset
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 16px' }}>
              Are you sure you want to delete <strong>{deleteTarget.filename || deleteTarget.name}</strong> ({deleteTarget.dataset_id})? This will permanently remove its associated records.
            </p>

            {deleteError && (
              <div style={{ padding: '10px 14px', background: 'var(--bg-danger-subtle)', border: '1px solid var(--border-danger-subtle)', borderRadius: 'var(--radius-sm)', color: 'var(--color-danger-text)', fontSize: '12px', marginBottom: 14 }}>
                {deleteError}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="btn btn-danger"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
