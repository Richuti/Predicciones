export function fmtUSD(n) {
  if (n == null) return '—'
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  if (Math.abs(n) >= 1_000)     return `$${(n / 1_000).toFixed(1)}K`
  return `$${n.toFixed(0)}`
}

export function fmtPct(n) {
  if (n == null) return '—'
  return `${Math.round(n * 100)}%`
}

export function timeAgo(iso) {
  if (!iso) return '—'
  const diff  = Date.now() - new Date(iso + 'Z').getTime()
  const mins  = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days  = Math.floor(diff / 86_400_000)
  if (mins  < 1)  return 'ahora'
  if (mins  < 60) return `hace ${mins}m`
  if (hours < 24) return `hace ${hours}h`
  return `hace ${days}d`
}

export function fmtFecha(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function nombreTrader(t) {
  return t.user_name || t.x_username || t.wallet?.slice(0, 10) + '…'
}

export function outcomeClass(outcome) {
  const o = (outcome || '').toLowerCase()
  if (o === 'yes' || o === 'sí') return 'badge-yes'
  if (o === 'no')                return 'badge-no'
  return 'badge-neutral'
}

export function precioColor(p) {
  if (p == null) return 'text-slate-400'
  if (p >= 0.65) return 'text-emerald-400'
  if (p >= 0.40) return 'text-amber-400'
  return 'text-red-400'
}
