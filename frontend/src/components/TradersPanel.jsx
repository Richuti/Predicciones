import { useState, useMemo } from 'react'
import { fmtUSD } from '../lib/utils'

const MEDALS = ['🥇', '🥈', '🥉']

const SORT_OPTIONS = [
  { id: 'rank', label: 'Rank' },
  { id: 'pnl',  label: 'PnL'  },
  { id: 'vol',  label: 'Vol'  },
]

function nombreTrader(t) {
  return t.user_name || t.x_username || `${t.wallet.slice(0, 6)}…`
}

export default function TradersPanel({ traders, loading, onSelectTrader }) {
  const [sortBy, setSortBy] = useState('rank')

  const sorted = useMemo(() => {
    if (!traders) return []
    return [...traders].sort((a, b) => {
      if (sortBy === 'pnl') return (b.pnl ?? 0) - (a.pnl ?? 0)
      if (sortBy === 'vol') return (b.vol ?? 0) - (a.vol ?? 0)
      return (a.rank ?? 999) - (b.rank ?? 999)
    })
  }, [traders, sortBy])

  return (
    <div className="card-p flex flex-col xl:sticky xl:top-[calc(88px+1.75rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
          Top Traders
        </h3>
        {!loading && traders?.length > 0 && (
          <span
            className="text-xs font-bold tabular text-brand-light px-2 py-0.5 rounded-full"
            style={{
              background: 'rgba(99,102,241,0.1)',
              border: '1px solid rgba(99,102,241,0.2)',
            }}
          >
            {traders.length} activos
          </span>
        )}
      </div>

      {/* Sort controls */}
      {!loading && traders?.length > 0 && (
        <div className="flex items-center gap-0.5 rounded-lg p-0.5 mb-3"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
          {SORT_OPTIONS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setSortBy(id)}
              className={`flex-1 py-1 rounded text-[11px] font-semibold transition-all duration-150
                ${sortBy === id
                  ? 'bg-brand text-white shadow shadow-brand/40'
                  : 'text-slate-500 hover:text-slate-300'}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton h-14 rounded-xl" />
          ))}
        </div>
      )}

      {!loading && !traders?.length && (
        <p className="text-center text-slate-600 py-10 text-sm">Sin datos</p>
      )}

      {!loading && !!traders?.length && (
        <ul className="space-y-0.5 max-h-[70vh] overflow-y-auto -mx-2 px-2">
          {sorted.map((t, i) => (
            <TraderRow
              key={t.wallet}
              trader={t}
              index={i}
              sortBy={sortBy}
              onSelect={onSelectTrader}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

function TraderRow({ trader, index, sortBy, onSelect }) {
  const nombre = nombreTrader(trader)
  const pnlPos = (trader.pnl ?? 0) >= 0
  const medal  = MEDALS[index]

  return (
    <li>
      <button
        onClick={() => onSelect?.(trader.wallet)}
        className="w-full flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl
                   hover:bg-surface-hover transition-all duration-150 group text-left"
      >
        {/* Medal / rank */}
        <span className="w-6 text-center shrink-0">
          {medal
            ? <span className="text-base leading-none">{medal}</span>
            : <span className="text-xs font-medium text-slate-600 tabular">{index + 1}</span>
          }
        </span>

        {/* Avatar */}
        <div
          className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold text-brand-light"
          style={{
            background: 'rgba(99,102,241,0.1)',
            border: '1px solid rgba(99,102,241,0.2)',
          }}
        >
          {nombre[0]?.toUpperCase() ?? '?'}
        </div>

        {/* Name / handle */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-200 truncate leading-none mb-0.5
                        group-hover:text-white transition-colors">
            {nombre}
            {trader.verified_badge
              ? <span className="ml-1 text-sky-400 text-xs">✓</span>
              : null
            }
          </p>
          {trader.x_username
            ? <p className="text-xs text-slate-500 truncate leading-none">@{trader.x_username}</p>
            : <p className="text-xs text-slate-600 leading-none">
                {trader.vol > 0 ? `vol ${fmtUSD(trader.vol)}` : 'ver posiciones'}
              </p>
          }
        </div>

        {/* Metric on the right — changes based on sort */}
        <div className="text-right shrink-0">
          {sortBy === 'vol' ? (
            <>
              <p className="text-sm font-bold tabular text-slate-200 leading-none mb-0.5">
                {fmtUSD(trader.vol)}
              </p>
              <p className="text-2xs text-slate-600 leading-none">volumen</p>
            </>
          ) : (
            <>
              <p className={`text-sm font-bold tabular leading-none mb-0.5
                             ${pnlPos ? 'text-win' : 'text-loss'}`}>
                {pnlPos ? '+' : ''}{fmtUSD(trader.pnl)}
              </p>
              <p className="text-2xs text-slate-600 leading-none">esta semana</p>
            </>
          )}
        </div>

        {/* Chevron */}
        <svg
          className="h-3.5 w-3.5 text-slate-700 group-hover:text-slate-400 shrink-0
                     group-hover:translate-x-0.5 transition-all"
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>
    </li>
  )
}
