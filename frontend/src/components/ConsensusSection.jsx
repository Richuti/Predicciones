import { fmtUSD, fmtPct, fmtFecha, outcomeClass, precioColor } from '../lib/utils'

export default function ConsensusSection({ consenso, loading }) {
  if (loading) return <SkeletonGrid />
  if (!consenso || consenso.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <span className="text-4xl mb-3">🤝</span>
        <p className="text-sm">Sin consenso todavía. Actualiza los datos.</p>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {consenso.map((g, i) => <ConsensusCard key={`${g.title}-${g.outcome}-${i}`} grupo={g} />)}
    </div>
  )
}

function ConsensusCard({ grupo }) {
  const barWidth = Math.round((grupo.precio_promedio ?? 0) * 100)
  return (
    <div className="card flex flex-col gap-3 hover:border-brand/50 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-slate-200 leading-snug line-clamp-3 flex-1">{grupo.title}</p>
        <span className={`${outcomeClass(grupo.outcome)} shrink-0 mt-0.5`}>{grupo.outcome}</span>
      </div>
      <div>
        <div className="flex justify-between text-xs text-slate-500 mb-1">
          <span>Precio implícito</span>
          <span className={`font-semibold ${precioColor(grupo.precio_promedio)}`}>{fmtPct(grupo.precio_promedio)}</span>
        </div>
        <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-brand to-violet-400 transition-all" style={{ width: `${barWidth}%` }} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Metric icon="👥" label="Traders" value={grupo.num_traders} highlight />
        <Metric icon="💵" label="Valor total" value={fmtUSD(grupo.valor_total)} />
      </div>
      <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-surface-border">
        <span>Cierra</span>
        <span>{fmtFecha(grupo.end_date)}</span>
      </div>
    </div>
  )
}

function Metric({ icon, label, value, highlight }) {
  return (
    <div className="bg-surface rounded-lg p-2.5 flex flex-col gap-0.5">
      <span className="text-xs text-slate-500">{icon} {label}</span>
      <span className={`text-base font-bold ${highlight ? 'text-brand-light' : 'text-slate-200'}`}>{value}</span>
    </div>
  )
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card animate-pulse">
          <div className="h-4 bg-slate-700 rounded w-3/4 mb-2" />
          <div className="h-3 bg-slate-700 rounded w-1/2 mb-4" />
          <div className="h-1.5 bg-slate-700 rounded mb-4" />
          <div className="grid grid-cols-2 gap-2">
            <div className="h-12 bg-slate-700 rounded-lg" />
            <div className="h-12 bg-slate-700 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  )
}
