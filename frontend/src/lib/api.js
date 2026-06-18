const BASE = '/api'

async function get(path) {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

async function post(path) {
  const res = await fetch(`${BASE}${path}`, { method: 'POST' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export const api = {
  categorias: ()    => get('/categorias'),
  categoria:  (cat) => get(`/categoria/${cat}`),
  stats:      ()    => get('/stats'),
  refresh:    (cat) => post(`/refresh/${cat}`),
}
