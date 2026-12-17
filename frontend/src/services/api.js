import axios from 'axios'

const API = axios.create({ baseURL: '/api/v1' })

// Ingestion & Incremental Training
export const previewFile = (formData) => API.post('/ingestion/preview', formData)
export const uploadFile = (formData) => API.post('/ingestion/upload', formData)
export const listDatasets = () => API.get('/ingestion/datasets')
export const listDatasetsManagement = () => API.get('/ingestion/datasets-management')
export const getDatasetPreview = (datasetId, limit = 15) => API.get(`/ingestion/datasets/${datasetId}/preview?limit=${limit}`)
export const deleteDataset = (datasetId) => API.delete(`/ingestion/datasets/${datasetId}`)
export const downloadCleanedDataset = (datasetId) => API.get(`/ingestion/datasets/${datasetId}/download-cleaned`, { responseType: 'blob' })
export const exportMonthlyDataset = (datasetId, year, month) => API.get(`/ingestion/export/monthly?dataset_id=${datasetId}&year=${year}&month=${month}`, { responseType: 'blob' })
export const mergeAndTrainDataset = (datasetId) => API.post(`/ingestion/merge-and-train/${datasetId}`)

// Analytics
export const getAnalyticsSummary = (datasetId) => API.get(`/analytics/summary/${datasetId}`)
export const getMonthlyTrend = (datasetId) => API.get(`/analytics/trend/${datasetId}`)

// Prediction
export const getForecast = (datasetId, horizon = 30, product = null) => {
  const query = product ? `&product=${encodeURIComponent(product)}` : ''
  return API.post(`/prediction/forecast/${datasetId}?horizon_days=${horizon}${query}`)
}
export const getProductAnalytics = (datasetId) => API.get(`/prediction/product-analytics/${datasetId}`)

export const getProductSummary = (datasetId, metric = 'quantity', direction = 'top', limit = 5) =>
  API.get(`/analytics/product-summary/${datasetId}?metric=${metric}&direction=${direction}&limit=${limit}`)

export const getLatestTrainedProductSummary = (metric = 'quantity', direction = 'top', limit = 5) =>
  API.get(`/analytics/product-summary/latest-trained?metric=${metric}&direction=${direction}&limit=${limit}`)

// Explainability (SHAP)
export const getDrivers = (datasetId) => API.get(`/explainability/drivers/${datasetId}`)

// Decision Engine
export const getRecommendations = (datasetId) => API.get(`/decision/recommendations/${datasetId}`)
export const simulateScenario = (datasetId, params) => API.post(`/decision/simulate/${datasetId}`, params)

// 5-Stage Decision Flow
export const getDecisionStory = (datasetId) => API.get(`/decision-flow/story/${datasetId}`)

// Copilot (Dual Mode)
export const chatWithCopilot = (query, datasetId = 'sample_sales') =>
  API.post('/copilot/chat', { query, dataset_id: datasetId })

export const fastCopilotQuery = (query, datasetId = 'sample_sales') =>
  API.post('/copilot/fast-query', { query, dataset_id: datasetId })

export default API
