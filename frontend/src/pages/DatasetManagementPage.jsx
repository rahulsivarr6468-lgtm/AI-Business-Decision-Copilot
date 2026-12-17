import React, { useEffect, useState, useMemo } from 'react'
import {
  listDatasetsManagement,
  getDatasetPreview,
  deleteDataset,
  downloadCleanedDataset,
  exportMonthlyDataset
} from '../services/api'

const fmtNum = (n) => {
  if (n === undefined || n === null) return '0'
  return Number(n).toLocaleString()
}

const triggerBlobDownload = (blob, filename) => {
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.style.display = 'none'
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  window.URL.revokeObjectURL(url)
  document.body.removeChild(a)
}

export default function DatasetManagementPage({ activeDatasetId = null, onDatasetDeleted }) {
  const [datasets, setDatasets] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  // Search & Sorting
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

  // Download States
  const [downloadingCleanedId, setDownloadingCleanedId] = useState(null)

  // Monthly Export Section State
  const [exportSourceId, setExportSourceId] = useState('sample_sales')
  const [exportYear, setExportYear] = useState(2026)
  const [exportMonth, setExportMonth] = useState(10)
  const [exportingMonthly, setExportingMonthly] = useState(false)
  const [exportError, setExportError] = useState(null)
  const [exportSuccess, setExportSuccess] = useState(null)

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

  const masterDataset = useMemo(() => {
    return datasets.find((d) => d.is_master || d.dataset_id === 'sample_sales')
  }, [datasets])

  const uploadedDatasets = useMemo(() => {
    return datasets.filter((d) => !d.is_master && d.dataset_id !== 'sample_sales')
  }, [datasets])

  const filteredUploaded = useMemo(() => {
    let list = [...uploadedDatasets]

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
  }, [uploadedDatasets, searchQuery, sortBy])

  const totalPages = Math.ceil(filteredUploaded.length / pageSize) || 1
  const paginatedUploaded = useMemo(() => {
    const start = (page - 1) * pageSize
    return filteredUploaded.slice(start, start + pageSize)
  }, [filteredUploaded, page])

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

  const handleDownloadCleaned = async (datasetId, filename) => {
    setDownloadingCleanedId(datasetId)
    setError(null)
    try {
      const res = await downloadCleanedDataset(datasetId)
      const downloadName = datasetId === 'sample_sales'
        ? 'master_dataset_cleaned.csv'
        : `cleaned_${filename || datasetId}.csv`
      triggerBlobDownload(res.data, downloadName)
      setSuccessMsg(`Cleaned CSV downloaded for ${filename || datasetId}`)
    } catch (err) {
      console.error('Download cleaned CSV failed:', err)
      setError(err.response?.data?.detail || 'Failed to download cleaned CSV.')
    } finally {
      setDownloadingCleanedId(null)
    }
  }

  const handleMonthlyExport = async (e) => {
    e.preventDefault()
    setExportingMonthly(true)
    setExportError(null)
    setExportSuccess(null)
    try {
      const res = await exportMonthlyDataset(exportSourceId, exportYear, exportMonth)
      const prefix = exportSourceId === 'sample_sales' ? 'master_dataset' : `cleaned_${exportSourceId}`
      const downloadName = `${prefix}_${exportYear}_${String(exportMonth).padStart(2, '0')}.csv`
      triggerBlobDownload(res.data, downloadName)
      setExportSuccess(`Successfully exported ${downloadName}`)
    } catch (err) {
      console.error('Monthly export failed:', err)
      if (err.response && err.response.data instanceof Blob) {
        const text = await err.response.data.text()
        try {
          const parsed = JSON.parse(text)
          setExportError(parsed.detail || 'Export failed: No records found for selected month.')
        } catch {
          setExportError(text || 'Failed to export monthly CSV.')
        }
      } else {
        setExportError(err.response?.data?.detail || err.message || 'No records found for selected month.')
      }
    } finally {
      setExportingMonthly(false)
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
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Dataset Management & Data Export</h1>
        <p className="page-subtitle">
          Manage system training corpora, review cleaned historical datasets, download isolated batch records, and perform monthly reporting exports.
        </p>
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

      {/* ─────────────────────────────────────────────────────────────
          SECTION 1: MASTER MERGED DATASET
      ───────────────────────────────────────────────────────────── */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--accent-border)',
        borderRadius: 'var(--radius-lg)',
        padding: '22px 24px',
        marginBottom: 24,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <h2 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                Master Merged Dataset
              </h2>
              <span className="badge badge-info">Core Training Corpus</span>
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              Consolidated enterprise baseline utilized by XGBoost forecasting, fast query engine, and primary dashboard.
            </div>

            <div style={{ display: 'flex', gap: 20, marginTop: 14, flexWrap: 'wrap', fontSize: '12.5px' }}>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Total Records:</span>{' '}
                <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{fmtNum(masterDataset?.row_count || 1259)} rows</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Coverage Span:</span>{' '}
                <strong style={{ color: 'var(--text-secondary)' }}>{masterDataset?.date_range || 'Consolidated Historical Span'}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Status:</span>{' '}
                <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>Active & Retrained</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {masterDataset && (
              <button
                onClick={() => handleOpenPreview(masterDataset)}
                className="btn btn-secondary btn-sm"
              >
                Preview Records
              </button>
            )}

            <button
              onClick={() => handleDownloadCleaned('sample_sales', 'master_dataset')}
              disabled={downloadingCleanedId === 'sample_sales'}
              className="btn btn-secondary btn-sm"
            >
              {downloadingCleanedId === 'sample_sales' ? 'Downloading...' : 'Download Cleaned CSV'}
            </button>

            {masterDataset && (
              <button
                onClick={() => {
                  setDeleteTarget(masterDataset)
                  setDeleteError(null)
                }}
                className="btn btn-danger-outline btn-sm"
                title="Delete sample_sales.csv Master Dataset"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18"></path>
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                  <line x1="10" y1="11" x2="10" y2="17"></line>
                  <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
                Delete
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 2: MONTHLY DATA EXPORT
      ───────────────────────────────────────────────────────────── */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        padding: '20px 24px',
        marginBottom: 24
      }}>
        <div style={{ marginBottom: 14 }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 2px' }}>
            Monthly Data Export
          </h2>
          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Filter and export cleaned records for a specific calendar month from either Master records or uploaded files.
          </div>
        </div>

        {exportSuccess && (
          <div style={{ marginBottom: 12, padding: '8px 14px', background: 'var(--bg-success-subtle)', border: '1px solid var(--border-success-subtle)', borderRadius: 'var(--radius-sm)', color: 'var(--color-success-text)', fontSize: '12px' }}>
            {exportSuccess}
          </div>
        )}

        {exportError && (
          <div style={{ marginBottom: 12, padding: '8px 14px', background: 'var(--bg-danger-subtle)', border: '1px solid var(--border-danger-subtle)', borderRadius: 'var(--radius-sm)', color: 'var(--color-danger-text)', fontSize: '12px' }}>
            {exportError}
          </div>
        )}

        <form onSubmit={handleMonthlyExport} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, alignItems: 'flex-end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 5 }}>
              Data Source
            </label>
            <select
              value={exportSourceId}
              onChange={(e) => setExportSourceId(e.target.value)}
              className="select-input"
              style={{ width: '100%' }}
            >
              <option value="sample_sales">Master Merged Dataset</option>
              {uploadedDatasets.map((ds) => (
                <option key={ds.dataset_id} value={ds.dataset_id}>
                  {ds.name || ds.filename} ({ds.dataset_id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 5 }}>
              Year
            </label>
            <select
              value={exportYear}
              onChange={(e) => setExportYear(Number(e.target.value))}
              className="select-input"
              style={{ width: '100%' }}
            >
              {[2025, 2026, 2027].map((yr) => (
                <option key={yr} value={yr}>{yr}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 5 }}>
              Month
            </label>
            <select
              value={exportMonth}
              onChange={(e) => setExportMonth(Number(e.target.value))}
              className="select-input"
              style={{ width: '100%' }}
            >
              {[
                { m: 1, name: 'January' },
                { m: 2, name: 'February' },
                { m: 3, name: 'March' },
                { m: 4, name: 'April' },
                { m: 5, name: 'May' },
                { m: 6, name: 'June' },
                { m: 7, name: 'July' },
                { m: 8, name: 'August' },
                { m: 9, name: 'September' },
                { m: 10, name: 'October' },
                { m: 11, name: 'November' },
                { m: 12, name: 'December' },
              ].map((mObj) => (
                <option key={mObj.m} value={mObj.m}>
                  {mObj.name} ({String(mObj.m).padStart(2, '0')})
                </option>
              ))}
            </select>
          </div>

          <div>
            <button
              type="submit"
              disabled={exportingMonthly}
              className="btn btn-secondary"
              style={{ width: '100%' }}
            >
              {exportingMonthly ? 'Exporting...' : 'Export Monthly CSV'}
            </button>
          </div>
        </form>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 3: UPLOADED DATASETS TABLE
      ───────────────────────────────────────────────────────────── */}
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
              placeholder="Filter by filename or ID..."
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

        {/* Uploaded Datasets Table */}
        {loading && datasets.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading datasets...
          </div>
        ) : filteredUploaded.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            {searchQuery ? 'No datasets match the filter criteria.' : 'No uploaded datasets yet. Upload monthly CSVs in the Upload & Train section.'}
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Filename</th>
                    <th>Dataset ID</th>
                    <th>Rows</th>
                    <th>Date Span</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedUploaded.map((d) => (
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
                        <span className="badge badge-success">Cleaned</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            onClick={() => handleOpenPreview(d)}
                            className="btn btn-outline btn-sm"
                          >
                            Preview
                          </button>
                          <button
                            onClick={() => handleDownloadCleaned(d.dataset_id, d.filename)}
                            disabled={downloadingCleanedId === d.dataset_id}
                            className="btn btn-outline btn-sm"
                          >
                            Clean CSV
                          </button>
                          <button
                            onClick={() => {
                              setDeleteTarget(d)
                              setDeleteError(null)
                            }}
                            className="btn btn-danger-outline btn-sm"
                            title="Delete dataset"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 6h18"></path>
                              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                              <line x1="10" y1="11" x2="10" y2="17"></line>
                              <line x1="14" y1="11" x2="14" y2="17"></line>
                            </svg>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Page {page} of {totalPages} ({filteredUploaded.length} uploads)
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

      {/* ─────────────────────────────────────────────────────────────
          PREVIEW MODAL
      ───────────────────────────────────────────────────────────── */}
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
                  Dataset Preview: {previewDataset.filename || previewDataset.name}
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 2 }}>
                  Showing first 15 cleaned records · ID: {previewDataset.dataset_id}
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
                <>
                  <div style={{ display: 'flex', gap: 16, marginBottom: 16, fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <span>Columns: <strong style={{ color: 'var(--text-primary)' }}>{previewData.columns?.length || 0}</strong></span>
                    <span>•</span>
                    <span>Total Rows: <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{previewData.total_rows?.toLocaleString() || previewDataset.row_count}</strong></span>
                  </div>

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
                </>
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

      {/* ─────────────────────────────────────────────────────────────
          DELETE CONFIRMATION MODAL
      ───────────────────────────────────────────────────────────── */}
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
            maxWidth: 520,
            padding: 24,
            boxShadow: 'var(--shadow-lg)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'var(--bg-danger-subtle)',
                color: 'var(--color-danger-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18"></path>
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                  <line x1="10" y1="11" x2="10" y2="17"></line>
                  <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
              </div>
              <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--color-danger-text)', fontWeight: 600 }}>
                {deleteTarget.is_master || deleteTarget.dataset_id === 'sample_sales'
                  ? 'Delete Master Merged Dataset'
                  : 'Delete Uploaded Dataset'}
              </h3>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 14px' }}>
              Are you sure you want to delete <strong>{deleteTarget.filename || deleteTarget.name}</strong> (ID:{' '}
              <span style={{ fontFamily: 'var(--font-mono)' }}>{deleteTarget.dataset_id}</span>)?
            </p>

            {deleteTarget.is_master || deleteTarget.dataset_id === 'sample_sales' ? (
              <div style={{
                padding: '12px 14px',
                background: 'var(--bg-warning-subtle, #fef3c7)',
                border: '1px solid var(--border-warning-subtle, #fde68a)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--color-warning-text, #92400e)',
                fontSize: '12.5px',
                lineHeight: 1.45,
                marginBottom: 16
              }}>
                <strong>Master Dataset Warning:</strong> Deleting <code>sample_sales.csv</code> will remove its {fmtNum(deleteTarget.row_count || 1259)} records and associated forecasts. Any active machine learning model will be flagged as requiring retraining. Unrelated uploaded batches will remain intact.
              </div>
            ) : (
              <div style={{
                padding: '10px 14px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-secondary)',
                fontSize: '12px',
                lineHeight: 1.4,
                marginBottom: 16
              }}>
                This will delete the uploaded CSV file and its {fmtNum(deleteTarget.row_count)} isolated records. If these records were already merged into Master, the master consolidated timeline will remain protected.
              </div>
            )}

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
