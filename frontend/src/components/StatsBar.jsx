import { timeAgo } from '../lib/utils'

export default function StatsBar({ stats }) {
  if (!stats) return <div className="h-8" />
  const uc = stats.ultima_corrida
  return (
    <div className="flex items-center gap-1 h-8 overflow-x-auto">
      <Chip icon={<UsersIcon />} label="Traders" value={stats.traders_total ?? '—'} />
      <Divider />
      <Chip
        icon={<BarChartIcon />}
        label="Posiciones"
        value={stats.positions_total?.toLocaleString('es') ?? '—'}
      />
      {uc && (
        <>
          <Divider />
          <Chip icon={<ClockIcon />} label="Actualizado" value={timeAgo(uc.timestamp)} />
        </>
      )}
    </div>
  )
}

function Divider() {
  return <div className="h-3 w-px bg-surface-border mx-2.5 shrink-0" />
}

function Chip({ icon, label, value }) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <span className="text-slate-600 flex-none">{icon}</span>
      <span className="text-[11px] text-slate-500">{label}:</span>
      <span className="text-[11px] font-semibold text-slate-300 tabular">{value}</span>
    </div>
  )
}

function UsersIcon() {
  return (
    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

function BarChartIcon() {
  return (
    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  )
}
