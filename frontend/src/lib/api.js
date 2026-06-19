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
  datos:           ()               => get('/datos'),
  stats:           ()               => get('/stats'),
  trader:          (wallet)         => get(`/trader/${wallet}`),
  consensoTraders: (title, outcome) =>
    get(`/consenso/traders?title=${encodeURIComponent(title)}&outcome=${encodeURIComponent(outcome)}`),
}
