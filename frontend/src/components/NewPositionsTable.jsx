import { fmtUSD, fmtPct, timeAgo, outcomeClass, precioColor } from '../lib/utils'

export default function NewPositionsTable({ nuevas, loading }) {
  if (loading) {
    return (
      <div className="card animate-pulse space-y-2">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-10 bg-slate-700 rounded" />)}
      </div>
    )
  }
  if (!nuevas || nuevas.length === 0) {
    return <div className="card text-center py-6 text-slate-500 text-sm">Sin entradas nuevas en las últimas 24 horas</div>
  }
  return (
    <div className="card overflow-hidden">
      <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
        🚨 Nuevas entradas <span className="ml-2 text-amber-400 font-bold">{nuevas.length}</span>
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 border-b border-surface-border">
              {['Trader','Mercado','Posición','Valor','Precio','Hace'].map((h, i) => (
                <th key={h} className={`pb-2 font-medium ${i >= 3 ? 'text-right pr-2' : 'text-left pl-2'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {nuevas.map((p, i) => <Row key={`${p.wallet}-${i}`} pos={p} />)}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Row({ pos }) {
  const nombre = pos.user_name || pos.x_username || pos.wallet?.slice(0, 8) + '…'
  return (
    <tr className="hover:bg-surface-hover transition-colors">
      <td className="py-2.5 pl-2 pr-4"><span className="font-medium text-slate-300 whitespace-nowrap">{nombre}</span></td>
      <td className="py-2.5 pr-4 max-w-xs"><span className="line-clamp-2 text-slate-400 leading-snug">{pos.title}</span></td>
      <td className="py-2.5 pr-4 whitespace-nowrap"><span className={outcomeClass(pos.outcome)}>{pos.outcome}</span></td>
      <td className="py-2.5 pr-2 text-right font-semibold text-slate-200 whitespace-nowrap">{fmtUSD(pos.current_value)}</td>
      <td className={`py-2.5 pr-2 text-right font-semibold whitespace-nowrap ${precioColor(pos.cur_price)}`}>{fmtPct(pos.cur_price)}</td>
      <td className="py-2.5 pr-2 text-right text-slate-500 whitespace-nowrap">{timeAgo(pos.first_seen)}</td>
    </tr>
  )
}
