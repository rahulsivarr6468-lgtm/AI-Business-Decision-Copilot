import React from 'react'
import CopilotChat from '../components/copilot/CopilotChat'

export default function CopilotPage({ datasetId }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ marginBottom: 18 }}>
        <h1 className="page-title">Decision Copilot Workspace</h1>
        <p className="page-subtitle">
          Query business performance, evaluate margins, and forecast run-rates using dual-mode analytics.
        </p>
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <CopilotChat datasetId={datasetId} />
      </div>
    </div>
  )
}
