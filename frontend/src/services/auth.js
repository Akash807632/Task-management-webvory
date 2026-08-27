import { api, setToken } from './api'

export async function login(email, password) {
  const data = await api.post('/api/auth/login', { email, password })
  setToken(data.access_token)
  return data.user
}

export async function register(name, email, password) {
  const data = await api.post('/api/auth/register', { name, email, password })
  setToken(data.access_token)
  return data.user
}

export function logout() {
  setToken(null)
}

export function fetchMe() {
  return api.get('/api/auth/me')
}
