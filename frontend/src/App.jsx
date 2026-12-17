import React, { useState } from 'react'
import Sidebar from './components/layout/Sidebar'
import Dashboard from './pages/Dashboard'
import CopilotPage from './pages/CopilotPage'
import PredictionsPage from './pages/PredictionsPage'
import UploadPage from './pages/UploadPage'
import DatasetManagementPage from './pages/DatasetManagementPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [datasetId, setDatasetId] = useState(null)
  const [datasetMeta, setDatasetMeta] = useState(null)

  const handleDatasetReady = (newDatasetId, meta = null) => {
    setDatasetId(newDatasetId)
    if (meta) setDatasetMeta(meta)
    setActiveTab('dashboard')
  }

  const handleDatasetReset = () => {
    setDatasetId(null)
    setDatasetMeta(null)
  }

  const handleDatasetDeleted = (deletedId) => {
    if (datasetId === deletedId) {
      setDatasetId(null)
      setDatasetMeta(null)
    }
  }

  return (
    <div className="app-container">
      {/* Docked Enterprise Navigation Sidebar */}
      <Sidebar active={activeTab} onNavigate={setActiveTab} />

      {/* Main Content Area */}
      <main className="app-main">
        {activeTab === 'dashboard' && (
          <Dashboard
            datasetId={datasetId}
            datasetMeta={datasetMeta}
            onDatasetReady={handleDatasetReady}
            onDatasetReset={handleDatasetReset}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === 'copilot' && <CopilotPage datasetId={datasetId} />}
        {activeTab === 'predictions' && <PredictionsPage datasetId={datasetId} />}
        {activeTab === 'upload' && <UploadPage onDatasetReady={handleDatasetReady} onNavigate={setActiveTab} />}
        {activeTab === 'datasets' && (
          <DatasetManagementPage
            activeDatasetId={datasetId}
            onDatasetDeleted={handleDatasetDeleted}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsPage
            activeDatasetId={datasetId}
            onDatasetDeleted={handleDatasetDeleted}
          />
        )}
      </main>
    </div>
  )
}
