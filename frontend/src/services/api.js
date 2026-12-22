import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  return {
    message: data?.message || error?.message || fallback,
    code: data?.code || 'REQUEST_ERROR',
    status: error?.response?.status || 0,
    errors: data?.errors || [],
    fallbackToManual: Boolean(data?.fallbackToManual),
  };
}

export async function checkHealth() {
  const response = await api.get('/health');
  return response.data;
}

export async function fetchCatalog() {
  const response = await api.get('/catalog');
  return response.data.data;
}

export async function extractWorkloadAI(description) {
  const response = await api.post('/ai/extract-workload', { description });
  return response.data.data;
}

export async function validateWorkloadsAPI(workloads) {
  const response = await api.post('/workloads/validate', { workloads });
  return response.data;
}

export async function analyzeWorkloadsAPI(workloads, options = { includeCommittedCapacity: true }) {
  const response = await api.post('/cost/analyze', { workloads, options });
  return response.data.data;
}

export async function saveReportAPI({ title, workloads, options }) {
  const response = await api.post('/reports', { title, workloads, options });
  return response.data.data;
}

export async function fetchPublicReport(publicId) {
  const response = await api.get(`/reports/public/${encodeURIComponent(publicId)}`);
  return response.data.data.report;
}

export async function submitLeadAPI(payload) {
  const response = await api.post('/leads', payload);
  return response.data;
}

export async function submitPriceAlertAPI(payload) {
  const response = await api.post('/price-alerts', payload);
  return response.data;
}

export default api;
