import { useState } from 'react'
import { fmtUSD, fmtPct, timeAgo, outcomeClass, precioColor } from '../lib/utils'

const PAGE_SIZE = 10

export default function NewPositionsTable({ nuevas, loading, onSelectTrader }) {
  const [limit, setLimit] = useState(PAGE_SIZE)

  // Reset pagination when new data arrives
  if (!loading && nuevas && nuevas.length > 0 && limit > nuevas.length + PAGE_SIZE) {
    setLimit(PAGE_SIZE)
  }

  if (loading) {
    return (
      <div className="card-p space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton h-12 rounded-xl" />
        ))}
      </div>
    )
  }

  if (!nuevas || nuevas.length === 0) {
    return (
      <div className="card-p flex flex-col items-center py-16 text-slate-600">
        <span className="text-4xl mb-3 opacity-25">📭</span>
        <p className="text-sm">Sin entradas nuevas en las últimas 24 horas</p>
      </div>
    )
  }

  const visible  = nuevas.slice(0, limit)
  const hasMore  = limit < nuevas.length
  const remaining = nuevas.length - limit

  return (
    <div className="flex flex-col gap-3">
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-border/60">
                {[
                  { label: 'Trader',   cls: 'pl-5 text-left'  },
                  { label: 'Mercado',  cls: 'pl-3 text-left'  },
                  { label: 'Posición', cls: 'pl-3 text-left'  },
                  { label: 'Valor',    cls: 'pr-4 text-right' },
                  { label: 'Precio',   cls: 'pr-4 text-right' },
                  { label: 'Hace',     cls: 'pr-4 text-right' },
                  { label: '',         cls: 'pr-5 text-right' },
                ].map(({ label, cls }) => (
                  <th key={label}
                    className={`py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider ${cls}`}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/30">
              {visible.map((p, i) => (
                <Row key={`${p.wallet}-${p.title}-${i}`} pos={p} onSelectTrader={onSelectTrader} />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Load more / summary row */}
      <div className="flex items-center justify-between px-1">
        <span className="text-xs text-slate-600">
          Mostrando {visible.length} de {nuevas.length}
        </span>

        {hasMore && (
          <button
            onClick={() => setLimit(l => l + PAGE_SIZE)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold
                       text-slate-300 border border-surface-border
                       hover:border-brand/50 hover:text-brand-light hover:bg-brand/5
                       transition-all duration-150"
          >
            Cargar {Math.min(PAGE_SIZE, remaining)} más
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}

function Row({ pos, onSelectTrader }) {
  const nombre = pos.user_name || pos.x_username || (pos.wallet?.slice(0, 7) + '…')
  const link = pos.event_slug
    ? `https://polymarket.com/event/${pos.event_slug}`
    : pos.slug
    ? `https://polymarket.com/market/${pos.slug}`
    : null

  return (
    <tr className="hover:bg-surface-hover/50 transition-colors group">
      {/* Trader */}
      <td className="py-3 pl-5 pr-3 whitespace-nowrap">
        <button
          onClick={() => onSelectTrader?.(pos.wallet)}
          className="text-sm font-semibold text-slate-300 hover:text-brand-light
                     transition-colors text-left flex items-center gap-1 group/btn"
        >
          {nombre}
          <svg className="h-3 w-3 opacity-0 group-hover/btn:opacity-100 transition-opacity text-brand-light"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </td>

      {/* Market title */}
      <td className="py-3 pr-3 max-w-[200px]">
        <span className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{pos.title}</span>
      </td>

      {/* Outcome */}
      <td className="py-3 pr-3 whitespace-nowrap">
        <span className={outcomeClass(pos.outcome)}>{pos.outcome}</span>
      </td>

      {/* Value */}
      <td className="py-3 pr-4 text-right whitespace-nowrap">
        <span className="text-sm font-bold text-slate-200 tabular">{fmtUSD(pos.current_value)}</span>
      </td>

      {/* Price */}
      <td className="py-3 pr-4 text-right whitespace-nowrap">
        <span className={`text-sm font-bold tabular ${precioColor(pos.cur_price)}`}>
          {fmtPct(pos.cur_price)}
        </span>
      </td>

      {/* Time */}
      <td className="py-3 pr-4 text-right whitespace-nowrap">
        <span className="text-xs text-slate-500">{timeAgo(pos.first_seen)}</span>
      </td>

      {/* Polymarket link */}
      <td className="py-3 pr-5 text-right whitespace-nowrap">
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" className="btn-bet">
            Apostar
            <ExternalIcon />
          </a>
        )}
      </td>
    </tr>
  )
}

function ExternalIcon() {
  return (
    <svg className="h-3 w-3 shrink-0" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  )
}
