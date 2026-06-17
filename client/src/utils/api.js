import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    }
    return Promise.reject(error)
  }
)

export const authAPI = {
  registerVolunteer: data => api.post('/auth/volunteer/register', data),
  volunteerLogin: data => api.post('/auth/volunteer/login', data),
  adminLogin: data => api.post('/auth/admin/login', data),
  forgotPassword: data => api.post('/auth/forgot-password', data),
  resetPassword: data => api.post('/auth/reset-password', data),
  getMe: () => api.get('/auth/me')
}

export const volunteerAPI = {
  getAll: params => api.get('/volunteers', { params }),
  getStats: () => api.get('/volunteers/stats'),
  getById: id => api.get(`/volunteers/${id}`),
  update: (id, data) => api.put(`/volunteers/${id}`, data),
  updateStatus: (id, status) => api.patch(`/volunteers/${id}/status`, { status }),
  delete: id => api.delete(`/volunteers/${id}`),
  getEvents: id => api.get(`/volunteers/${id}/events`)
}

export const eventAPI = {
  getAll: params => api.get('/events', { params }),
  getUpcoming: () => api.get('/events/upcoming'),
  getById: id => api.get(`/events/${id}`),
  create: data => api.post('/events', data),
  update: (id, data) => api.put(`/events/${id}`, data),
  delete: id => api.delete(`/events/${id}`),
  assign: (id, volunteer_ids) => api.post(`/events/${id}/assign`, { volunteer_ids }),
  updateParticipation: (eventId, volunteerId, status) =>
    api.patch(`/events/${eventId}/participants/${volunteerId}`, { status }),
  submitCompletion: (eventId, formData) =>
    api.post(`/events/${eventId}/submit-completion`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  approveCompletion: (eventId, volunteerId, action) =>
    api.patch(`/events/${eventId}/approve-completion/${volunteerId}`, { action })
}

export const reportAPI = {
  getMonthly: () => api.get('/reports/monthly'),
  volunteersPDF: params => `/api/reports/volunteers/pdf?${new URLSearchParams(params)}`,
  volunteersExcel: params => `/api/reports/volunteers/excel?${new URLSearchParams(params)}`,
  eventsPDF: () => '/api/reports/events/pdf',
  eventsExcel: () => '/api/reports/events/excel'
}

export default api
