import { api } from './api'

export const fetchUsers = () => api.get('/api/users')
export const createUser = (data) => api.post('/api/users', data)
export const fetchExternalUsers = () => api.get('/api/external/users')
export const fetchAuditLogs = (page = 1, limit = 20) =>
  api.get(`/api/audit-logs?page=${page}&limit=${limit}`)
