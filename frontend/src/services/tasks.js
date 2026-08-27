import { api } from './api'

export function fetchTasks(params = {}) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) query.set(key, value)
  })
  const qs = query.toString()
  return api.get(`/api/tasks${qs ? `?${qs}` : ''}`)
}

export const fetchTask = (id) => api.get(`/api/tasks/${id}`)
export const createTask = (data) => api.post('/api/tasks', data)
export const updateTask = (id, data) => api.put(`/api/tasks/${id}`, data)
export const updateTaskStatus = (id, status) => api.patch(`/api/tasks/${id}/status`, { status })
export const deleteTask = (id) => api.delete(`/api/tasks/${id}`)

export const fetchComments = (taskId) => api.get(`/api/tasks/${taskId}/comments`)
export const addComment = (taskId, comment) => api.post(`/api/tasks/${taskId}/comments`, { comment })
export const fetchActivity = (taskId) => api.get(`/api/tasks/${taskId}/activity`)

export const fetchAttachments = (taskId) => api.get(`/api/tasks/${taskId}/attachments`)
export const deleteAttachment = (id) => api.delete(`/api/attachments/${id}`)
export function uploadAttachment(taskId, file) {
  const form = new FormData()
  form.append('file', file)
  return api.upload(`/api/tasks/${taskId}/attachments`, form)
}

export const fetchDashboard = () => api.get('/api/dashboard')
