import { timeAgo } from '../lib/utils'

export default function StatsBar({ stats }) {
  if (!stats) return null
  const uc = stats.ultima_corrida
  return (
    <div className="flex flex-wrap items-center gap-6 px-6 py-3 bg-surface-card border-b border-surface-border text-sm text-slate-400">
      <Stat label="Traders monitoreados" value={stats.traders_total ?? '—'} />
      <Stat label="Posiciones abiertas"  value={stats.positions_total ?? '—'} />
      {uc && <Stat label="Última actualización" value={`${timeAgo(uc.timestamp)} · ${uc.category ?? ''}`} />}
      <span className="ml-auto flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-emerald-400 font-medium">En vivo</span>
      </span>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-slate-500">{label}:</span>
      <span className="text-slate-200 font-semibold">{value}</span>
    </div>
  )
}
