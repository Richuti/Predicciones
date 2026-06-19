import { useState, useMemo } from 'react'
import { api } from '../lib/api'
import { fmtUSD, fmtPct, fmtFecha, outcomeClass, precioColor } from '../lib/utils'

const MEDALS = ['🥇', '🥈', '🥉']

function nombreTrader(t) {
  return t.user_name || t.x_username || `${t.wallet.slice(0, 6)}…`
}

const SORT_OPTS = [
  { id: 'rank', label: 'Rank'    },
  { id: 'roi',  label: 'ROI %'   },
  { id: 'pnl',  label: 'PnL $'   },
  { id: 'vol',  label: 'Volumen'  },
]

function calcROI(trader) {
  if (!trader.vol || trader.vol === 0) return null
  return (trader.pnl / trader.vol) * 100
}

export default function TradersView({ traders, loading }) {
  const [sortBy,       setSortBy]       = useState('rank')
  const [soloVerif,    setSoloVerif]    = useState(false)
  const [expanded,     setExpanded]     = useState(null)

  const sorted = useMemo(() => {
    if (!traders) return []
    let list = soloVerif ? traders.filter(t => t.verified === 1) : [...traders]
    return list.sort((a, b) => {
      if (sortBy === 'roi') return (calcROI(b) ?? -Infinity) - (calcROI(a) ?? -Infinity)
      if (sortBy === 'pnl') return (b.pnl ?? 0) - (a.pnl ?? 0)
      if (sortBy === 'vol') return (b.vol ?? 0) - (a.vol ?? 0)
      return (a.rank ?? 999) - (b.rank ?? 999)
    })
  }, [traders, sortBy, soloVerif])

  if (loading) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="skeleton h-[68px] rounded-xl" />
        ))}
      </div>
    )
  }

  if (!traders?.length) {
    return (
      <div className="card-p flex flex-col items-center py-20 text-slate-600">
        <span className="text-4xl mb-3 opacity-25">👤</span>
        <p className="text-sm">Sin traders. Pulsa Actualizar.</p>
      </div>
    )
  }

  const verificados = traders.filter(t => t.verified === 1).length

  return (
    <div className="flex flex-col gap-4">

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Sort */}
        <div className="flex items-center gap-0.5 rounded-lg p-0.5"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
          {SORT_OPTS.map(({ id, label }) => (
            <button key={id} onClick={() => setSortBy(id)}
              className={`px-3 py-1.5 rounded text-[11px] font-semibold transition-all
                ${sortBy === id
                  ? 'bg-brand text-white shadow shadow-brand/40'
                  : 'text-slate-500 hover:text-slate-300'}`}>
              {label}
            </button>
          ))}
        </div>

        {/* Verified filter */}
        {verificados > 0 && (
          <button onClick={() => setSoloVerif(v => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold
              border transition-all
              ${soloVerif
                ? 'bg-sky-500/15 text-sky-400 border-sky-500/30'
                : 'text-slate-500 border-surface-border hover:text-slate-300'}`}>
            <span className="text-sky-400">✓</span>
            Solo verificados ({verificados})
          </button>
        )}

        <span className="text-xs text-slate-600 ml-auto">
          {sorted.length} traders
        </span>
      </div>

      {/* List */}
      <div className="flex flex-col gap-2">
        {sorted.map((t, i) => (
          <TraderCard
            key={t.wallet}
            trader={t}
            index={i}
            isExpanded={expanded === t.wallet}
            onToggle={() => setExpanded(prev => prev === t.wallet ? null : t.wallet)}
          />
        ))}
        {sorted.length === 0 && (
          <div className="card-p text-center text-slate-600 py-10 text-sm">
            Sin traders verificados disponibles
          </div>
        )}
      </div>
    </div>
  )
}

function TraderCard({ trader, index, isExpanded, onToggle }) {
  const [positions,  setPositions]  = useState(null)
  const [posLoading, setPosLoading] = useState(false)
  const nombre  = nombreTrader(trader)
  const pnlPos  = (trader.pnl ?? 0) >= 0
  const medal   = MEDALS[index]
  const roi     = calcROI(trader)

  function handleToggle() {
    onToggle()
    if (!positions && !posLoading) {
      setPosLoading(true)
      api.trader(trader.wallet)
        .then(d => setPositions(d.posiciones ?? []))
        .catch(() => setPositions([]))
        .finally(() => setPosLoading(false))
    }
  }

  // Portfolio total = sum of all position values
  const portfolioTotal = useMemo(() =>
    positions ? positions.reduce((s, p) => s + (p.current_value ?? 0), 0) : 0,
  [positions])

  return (
    <div className={`rounded-xl border overflow-hidden transition-all duration-200
      ${isExpanded
        ? 'border-brand/40 shadow-lg shadow-brand/10'
        : 'border-surface-border hover:border-surface-border/60'}`}
      style={{ background: isExpanded ? 'rgba(99,102,241,0.04)' : 'rgba(255,255,255,0.02)' }}>

      {/* Header row */}
      <button onClick={handleToggle}
        className="w-full flex items-center gap-4 px-5 py-4 group text-left">

        {/* Rank / medal */}
        <div className="w-8 text-center shrink-0">
          {medal
            ? <span className="text-xl leading-none">{medal}</span>
            : <span className="text-sm font-bold text-slate-500 tabular">#{index + 1}</span>}
        </div>

        {/* Avatar */}
        <div className="h-10 w-10 rounded-full flex items-center justify-center shrink-0
                        text-sm font-black text-brand-light"
          style={{
            background: 'linear-gradient(135deg,rgba(99,102,241,0.2),rgba(168,85,247,0.15))',
            border: '1px solid rgba(99,102,241,0.3)',
          }}>
          {nombre[0]?.toUpperCase() ?? '?'}
        </div>

        {/* Name + handle */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <p className="text-sm font-bold text-slate-200 truncate group-hover:text-white transition-colors">
              {nombre}
            </p>
            {trader.verified === 1 && (
              <span className="text-sky-400 text-[11px] shrink-0" title="Verificado">✓</span>
            )}
          </div>
          <p className="text-xs text-slate-500 truncate">
            {trader.x_username ? `@${trader.x_username}` : 'Polymarket trader'}
          </p>
        </div>

        {/* ROI % */}
        {roi !== null && (
          <div className="text-right shrink-0 hidden sm:block">
            <p className={`text-sm font-bold tabular leading-none mb-0.5
              ${roi >= 0 ? 'text-win' : 'text-loss'}`}>
              {roi >= 0 ? '+' : ''}{roi.toFixed(1)}%
            </p>
            <p className="text-2xs text-slate-600 leading-none">ROI</p>
          </div>
        )}

        {/* PnL $ */}
        <div className="text-right shrink-0 hidden md:block">
          <p className={`text-sm font-bold tabular leading-none mb-0.5
            ${pnlPos ? 'text-win' : 'text-loss'}`}>
            {pnlPos ? '+' : ''}{fmtUSD(trader.pnl)}
          </p>
          <p className="text-2xs text-slate-600 leading-none">PnL semana</p>
        </div>

        {/* Volume */}
        <div className="text-right shrink-0 hidden lg:block">
          <p className="text-sm font-bold text-slate-300 tabular leading-none mb-0.5">
            {fmtUSD(trader.vol)}
          </p>
          <p className="text-2xs text-slate-600 leading-none">volumen</p>
        </div>

        {/* Chevron */}
        <svg className={`h-4 w-4 transition-transform duration-200 shrink-0
          ${isExpanded ? 'rotate-90 text-brand-light' : 'text-slate-600 group-hover:text-slate-400'}`}
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>

      {/* Expanded: positions */}
      {isExpanded && (
        <div className="border-t border-surface-border/40 px-5 py-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Apuestas activas
              {positions && (
                <span className="ml-2 text-brand-light font-normal normal-case tracking-normal">
                  {positions.length} posiciones · {fmtUSD(portfolioTotal)} total
                </span>
              )}
            </p>
            <a href={`https://polymarket.com/profile/${trader.wallet}`}
              target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-brand-light hover:underline shrink-0">
              Ver perfil
              <ExternalIcon className="h-3 w-3" />
            </a>
          </div>

          {posLoading && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {[1, 2, 3].map(i => <div key={i} className="skeleton h-[160px] rounded-xl" />)}
            </div>
          )}

          {!posLoading && positions?.length === 0 && (
            <p className="text-center text-slate-600 py-8 text-sm">Sin posiciones activas</p>
          )}

          {!posLoading && positions?.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {positions.map((pos, i) => (
                <PositionCard key={pos.asset ?? i} pos={pos} portfolioTotal={portfolioTotal} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function PositionCard({ pos, portfolioTotal }) {
  const link = pos.event_slug
    ? `https://polymarket.com/event/${pos.event_slug}`
    : pos.slug
    ? `https://polymarket.com/market/${pos.slug}`
    : null

  const prob    = pos.cur_price ?? 0
  const portPct = portfolioTotal > 0
    ? ((pos.current_value / portfolioTotal) * 100).toFixed(0)
    : null

  const barGradient = prob >= 0.65
    ? 'from-emerald-500 to-emerald-400'
    : prob >= 0.40
    ? 'from-amber-500 to-amber-400'
    : 'from-red-500 to-red-400'

  // Portfolio weight badge color
  const portColor = portPct >= 30 ? 'text-amber-400 border-amber-500/30 bg-amber-500/10'
    : portPct >= 15 ? 'text-brand-light border-brand/30 bg-brand/10'
    : 'text-slate-500 border-surface-border bg-transparent'

  return (
    <div className="rounded-xl border border-surface-border flex flex-col gap-3 p-4
                    hover:border-brand/25 transition-all duration-150"
      style={{ background: 'rgba(255,255,255,0.025)' }}>

      {/* Title + outcome + portfolio % */}
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-200 leading-snug line-clamp-3 flex-1">
          {pos.title}
        </p>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={`${outcomeClass(pos.outcome)}`}>{pos.outcome}</span>
          {portPct !== null && (
            <span className={`text-[10px] font-bold tabular px-1.5 py-0.5 rounded border ${portColor}`}>
              {portPct}% portf.
            </span>
          )}
        </div>
      </div>

      {/* Price bar */}
      <div>
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-slate-500">Probabilidad</span>
          <span className={`font-bold tabular ${precioColor(prob)}`}>
            {fmtPct(prob)}
          </span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden bg-surface-elevated">
          <div className={`h-full rounded-full bg-gradient-to-r ${barGradient}`}
            style={{ width: `${Math.round(prob * 100)}%` }} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <p className="text-slate-500 mb-0.5">Valor</p>
          <p className="font-bold text-slate-200 tabular">{fmtUSD(pos.current_value)}</p>
        </div>
        <div>
          <p className="text-slate-500 mb-0.5">PnL</p>
          <p className={`font-bold tabular ${(pos.cash_pnl ?? 0) >= 0 ? 'text-win' : 'text-loss'}`}>
            {(pos.cash_pnl ?? 0) >= 0 ? '+' : ''}{fmtUSD(pos.cash_pnl)}
          </p>
        </div>
        <div>
          <p className="text-slate-500 mb-0.5">Cierra</p>
          <p className="font-semibold text-slate-400">{fmtFecha(pos.end_date)}</p>
        </div>
      </div>

      {/* Apostar button */}
      {link ? (
        <a href={link} target="_blank" rel="noopener noreferrer"
          className="btn-bet w-full justify-center">
          Apostar igual
          <ExternalIcon className="h-3 w-3" />
        </a>
      ) : (
        <div className="h-7" />
      )}
    </div>
  )
}

function ExternalIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  )
}
