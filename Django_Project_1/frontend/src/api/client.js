import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const data = err.response?.data
    const message =
      (typeof data === 'string' ? data : null) ||
      data?.detail ||
      data?.error ||
      Object.values(data || {})[0]?.[0] ||
      err.message ||
      'An unexpected error occurred'
    return Promise.reject(new Error(message))
  },
)

export default client
