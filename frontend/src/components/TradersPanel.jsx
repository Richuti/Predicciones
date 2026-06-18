import { fmtUSD, nombreTrader } from '../lib/utils'

export default function TradersPanel({ traders, loading }) {
  if (loading) {
    return (
      <div className="card animate-pulse space-y-3">
        {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-10 bg-slate-700 rounded-lg" />)}
      </div>
    )
  }
  if (!traders || traders.length === 0) {
    return <div className="card text-center py-8 text-slate-500 text-sm">Sin traders todavía</div>
  }
  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
        Traders monitoreados <span className="ml-2 text-brand-light font-bold">{traders.length}</span>
      </h3>
      <ul className="space-y-1 max-h-[560px] overflow-y-auto pr-1">
        {traders.map((t) => <TraderRow key={t.wallet} trader={t} />)}
      </ul>
    </div>
  )
}

function TraderRow({ trader }) {
  const nombre = nombreTrader(trader)
  const pnlPos = (trader.pnl ?? 0) >= 0
  return (
    <li className="flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-surface-hover transition-colors">
      <span className="w-5 text-xs text-slate-600 text-right shrink-0">#{trader.rank}</span>
      <div className="h-7 w-7 rounded-full bg-brand/20 border border-brand/30 flex items-center justify-center shrink-0">
        <span className="text-xs font-bold text-brand-light">{nombre[0]?.toUpperCase() ?? '?'}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-200 truncate">
          {nombre}{trader.verified ? <span className="ml-1 text-sky-400" title="Verificado">✓</span> : null}
        </p>
        {trader.x_username && <p className="text-xs text-slate-500 truncate">@{trader.x_username}</p>}
      </div>
      <span className={`text-xs font-semibold shrink-0 ${pnlPos ? 'text-emerald-400' : 'text-red-400'}`}>
        {pnlPos ? '+' : ''}{fmtUSD(trader.pnl)}
      </span>
    </li>
  )
}
