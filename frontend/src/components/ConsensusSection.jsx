import { useState, useEffect, useMemo } from 'react'
import { fmtUSD, fmtFecha, outcomeClass, precioColor } from '../lib/utils'
import { api } from '../lib/api'

const SORT_OPTIONS = [
  { id: 'traders',    label: 'Traders'     },
  { id: 'conviction', label: 'Convicción'  },
  { id: 'value',      label: 'Valor'       },
  { id: 'prob',       label: 'Probabilidad'},
]

export default function ConsensusSection({ consenso, loading, onSelectTrader, watchlist, onToggleWatchlist }) {
  const [modalGrupo, setModalGrupo] = useState(null)
  const [minProb,    setMinProb]    = useState(0)
  const [minValue,   setMinValue]   = useState(0)
  const [sortBy,     setSortBy]     = useState('traders')
  const [onlyWL,     setOnlyWL]     = useState(false)
  const [busqueda,   setBusqueda]   = useState('')

  const isWatched = (g) => watchlist?.has(`${g.title}|${g.outcome}`) ?? false

  const displayed = useMemo(() => {
    if (!consenso) return []
    return consenso
      .map(g => ({
        ...g,
        conviction: g.num_traders * (g.valor_total ?? 0) * (g.precio_promedio ?? 0),
      }))
      .filter(g => (g.precio_promedio ?? 0) >= minProb / 100)
      .filter(g => (g.valor_total ?? 0) >= minValue)
      .filter(g => !onlyWL || isWatched(g))
      .filter(g => !busqueda || g.title.toLowerCase().includes(busqueda.toLowerCase()))
      .sort((a, b) => {
        // Starred always first
        const wa = isWatched(a) ? 1 : 0
        const wb = isWatched(b) ? 1 : 0
        if (wa !== wb) return wb - wa
        if (sortBy === 'conviction') return b.conviction - a.conviction
        if (sortBy === 'value')      return (b.valor_total ?? 0) - (a.valor_total ?? 0)
        if (sortBy === 'prob')       return (b.precio_promedio ?? 0) - (a.precio_promedio ?? 0)
        return b.num_traders - a.num_traders
      })
  }, [consenso, minProb, minValue, sortBy, onlyWL, watchlist, busqueda])

  function handleShowTraders(grupo) { setModalGrupo(grupo) }
  function handleSelectFromModal(wallet) { setModalGrupo(null); onSelectTrader?.(wallet) }

  if (loading) return <SkeletonGrid />

  if (!consenso || consenso.length === 0) {
    return (
      <div className="card-p flex flex-col items-center justify-center py-20 text-slate-600">
        <div className="text-5xl mb-4 opacity-30">🤝</div>
        <p className="text-sm font-medium text-slate-500">Sin consenso todavía</p>
        <p className="text-xs mt-1 text-slate-600">Pulsa Actualizar para cargar datos</p>
      </div>
    )
  }

  return (
    <>
      {modalGrupo && (
        <TradersModal
          grupo={modalGrupo}
          onClose={() => setModalGrupo(null)}
          onSelectTrader={handleSelectFromModal}
        />
      )}

      {/* Search bar */}
      <div className="relative -mt-3 mb-1">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none"
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text"
          placeholder="Buscar mercado…"
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
          className="w-full pl-8 pr-4 py-2 rounded-xl text-sm text-slate-200 placeholder-slate-600
                     border border-surface-border focus:border-brand/50 focus:outline-none
                     transition-colors"
          style={{ background: 'rgba(255,255,255,0.03)' }}
        />
        {busqueda && (
          <button onClick={() => setBusqueda('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Filter / sort bar */}
      <div className="flex flex-wrap items-center gap-3 mb-1">
        {/* Sort by */}
        <div className="flex items-center gap-0.5 rounded-lg p-0.5"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
          {SORT_OPTIONS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setSortBy(id)}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all duration-150
                ${sortBy === id
                  ? 'bg-brand text-white shadow shadow-brand/40'
                  : 'text-slate-500 hover:text-slate-300'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Min probability */}
        <label className="flex items-center gap-2 text-[11px] text-slate-500 select-none">
          <span className="whitespace-nowrap">Prob ≥</span>
          <input
            type="range" min="0" max="90" step="5" value={minProb}
            onChange={e => setMinProb(+e.target.value)}
            className="w-20 accent-indigo-500 cursor-pointer"
          />
          <span className="tabular text-slate-300 font-semibold w-7">{minProb}%</span>
        </label>

        {/* Watchlist only */}
        {watchlist?.size > 0 && (
          <button
            onClick={() => setOnlyWL(v => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold
              transition-all border
              ${onlyWL
                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                : 'text-slate-500 border-surface-border hover:text-slate-300'}`}
          >
            <StarIcon filled={onlyWL} className="h-3 w-3" />
            Watchlist ({watchlist.size})
          </button>
        )}

        {/* Results count */}
        <span className="text-[11px] text-slate-600 ml-auto">
          {displayed.length} de {consenso.length}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {displayed.map((g, i) => (
          <ConsensusCard
            key={`${g.title}-${g.outcome}-${i}`}
            grupo={g}
            index={i}
            watched={isWatched(g)}
            onShowTraders={handleShowTraders}
            onToggleWatch={() => onToggleWatchlist?.(g.title, g.outcome)}
          />
        ))}
        {displayed.length === 0 && (
          <div className="col-span-3 card-p flex flex-col items-center py-14 text-slate-600">
            <span className="text-3xl mb-3 opacity-25">🔍</span>
            <p className="text-sm">Sin resultados con estos filtros</p>
          </div>
        )}
      </div>
    </>
  )
}

function ConsensusCard({ grupo, index, watched, onShowTraders, onToggleWatch }) {
  const prob = grupo.precio_promedio ?? 0
  const barGradient = prob >= 0.65
    ? 'from-emerald-500 to-emerald-400'
    : prob >= 0.40
    ? 'from-amber-500 to-amber-400'
    : 'from-red-500 to-red-400'

  const delta = grupo.prev_precio != null
    ? grupo.precio_promedio - grupo.prev_precio
    : null

  const link = grupo.event_slug
    ? `https://polymarket.com/event/${grupo.event_slug}`
    : grupo.slug
    ? `https://polymarket.com/market/${grupo.slug}`
    : null

  return (
    <div
      className={`card-p group flex flex-col gap-4 animate-fade-up relative
        ${watched ? 'border-amber-500/30' : ''}`}
      style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
    >
      {/* Star / watchlist button */}
      <button
        onClick={onToggleWatch}
        title={watched ? 'Quitar de watchlist' : 'Añadir a watchlist'}
        className={`absolute top-3 right-3 p-1 rounded-lg transition-all
          ${watched
            ? 'text-amber-400 opacity-100'
            : 'text-slate-700 opacity-0 group-hover:opacity-100 hover:text-amber-400'}`}
      >
        <StarIcon filled={watched} className="h-3.5 w-3.5" />
      </button>

      {/* Top: trader count badge + title + outcome */}
      <div className="flex items-start gap-3 pr-6">

        {/* Trader count — clickable */}
        <button
          onClick={() => onShowTraders(grupo)}
          title="Ver traders"
          className="flex flex-col items-center justify-center h-12 w-12
                     rounded-xl shrink-0 border cursor-pointer
                     hover:bg-brand/20 hover:border-brand/50
                     hover:scale-105 active:scale-95
                     transition-all duration-150"
          style={{
            background: 'rgba(99,102,241,0.08)',
            borderColor: 'rgba(99,102,241,0.2)',
          }}
        >
          <span className="text-lg font-extrabold text-brand-light leading-none tabular">
            {grupo.num_traders}
          </span>
          <span className="text-2xs text-slate-500 mt-0.5">traders</span>
        </button>

        {/* Title + outcome */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-200 leading-snug line-clamp-3 mb-1.5">
            {grupo.title}
          </p>
          <span className={outcomeClass(grupo.outcome)}>{grupo.outcome}</span>
        </div>
      </div>

      {/* Probability bar + sparkline */}
      <div>
        <div className="flex justify-between items-center mb-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Precio implícito</span>
            <Sparkline data={grupo.historia} />
          </div>
          <div className="flex items-center gap-2">
            {delta != null && Math.abs(delta) > 0.005 && (
              <span className={`text-[11px] font-semibold tabular
                ${delta > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {delta > 0 ? '▲' : '▼'} {Math.abs(delta * 100).toFixed(1)}%
              </span>
            )}
            <span className={`text-sm font-bold tabular ${precioColor(prob)}`}>
              {Math.round(prob * 100)}%
            </span>
          </div>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden bg-surface-elevated">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${barGradient} transition-all duration-700`}
            style={{ width: `${Math.round(prob * 100)}%` }}
          />
        </div>
      </div>

      {/* Footer: value + date + polymarket link */}
      <div className="flex items-center justify-between pt-1 border-t border-surface-border/50">
        <div className="flex items-center gap-1.5">
          <span className="text-base">💵</span>
          <span className="text-sm font-bold text-slate-200 tabular">
            {fmtUSD(grupo.valor_total)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">
            Cierra {fmtFecha(grupo.end_date)}
          </span>
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              title="Ver en Polymarket"
              className="text-slate-600 hover:text-brand-light transition-colors"
              onClick={e => e.stopPropagation()}
            >
              <ExternalIcon className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

function TradersModal({ grupo, onClose, onSelectTrader }) {
  const [traders, setTraders] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(false)

  useEffect(() => {
    api.consensoTraders(grupo.title, grupo.outcome)
      .then(data => { setTraders(data); setLoading(false) })
      .catch(() => { setError(true); setTraders([]); setLoading(false) })
  }, [grupo.title, grupo.outcome])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" />

      <div
        className="relative z-10 w-full max-w-md flex flex-col animate-fade-up"
        style={{
          background: 'linear-gradient(155deg,#0d1117 0%,#0b1020 100%)',
          border: '1px solid #21262d',
          borderRadius: '1rem',
          boxShadow: '0 8px 48px rgba(0,0,0,0.8)',
          maxHeight: '80vh',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 p-5 border-b border-surface-border/60">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-brand-light uppercase tracking-widest">
                {grupo.num_traders} traders
              </span>
              <span className="text-slate-700 text-xs">·</span>
              <span className={outcomeClass(grupo.outcome)}>{grupo.outcome}</span>
            </div>
            <p className="text-sm font-semibold text-white leading-snug line-clamp-2">
              {grupo.title}
            </p>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 p-1.5 rounded-lg hover:bg-surface-hover
                       text-slate-500 hover:text-white transition-colors"
          >
            <XIcon />
          </button>
        </div>

        <div className="overflow-y-auto p-3">
          {loading && (
            <div className="space-y-2 p-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton h-14 rounded-xl" />
              ))}
            </div>
          )}
          {!loading && error && (
            <p className="text-center text-red-500/70 py-8 text-sm">
              Error al cargar
            </p>
          )}
          {!loading && !error && traders?.length === 0 && (
            <p className="text-center text-slate-600 py-8 text-sm">Sin datos</p>
          )}
          {!loading && !error && traders?.length > 0 && (
            <ul className="space-y-0.5">
              {traders.map((t, i) => (
                <TraderModalRow key={t.wallet} trader={t} rank={i + 1} onSelect={onSelectTrader} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

function TraderModalRow({ trader, rank, onSelect }) {
  const nombre = trader.user_name || trader.x_username || `${trader.wallet.slice(0, 6)}…`

  return (
    <li>
      <button
        onClick={() => onSelect?.(trader.wallet)}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
                   hover:bg-surface-hover transition-all duration-150 group text-left"
      >
        <span className="text-xs font-medium text-slate-600 tabular w-5 text-center shrink-0">
          {rank}
        </span>
        <div
          className="h-8 w-8 rounded-full flex items-center justify-center shrink-0
                     text-xs font-bold text-brand-light"
          style={{
            background: 'rgba(99,102,241,0.1)',
            border: '1px solid rgba(99,102,241,0.2)',
          }}
        >
          {nombre[0]?.toUpperCase() ?? '?'}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-200 truncate leading-none mb-0.5
                        group-hover:text-white transition-colors">
            {nombre}
          </p>
          {trader.x_username
            ? <p className="text-xs text-slate-500 leading-none">@{trader.x_username}</p>
            : <p className="text-xs text-slate-600 leading-none">ver perfil →</p>
          }
        </div>
        <div className="text-right shrink-0">
          <p className="text-sm font-bold text-slate-200 tabular leading-none mb-0.5">
            {fmtUSD(trader.current_value)}
          </p>
          <p className="text-2xs text-slate-500 leading-none tabular">
            avg {Math.round((trader.avg_price ?? 0) * 100)}¢
          </p>
        </div>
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

function Sparkline({ data }) {
  if (!data || data.length < 2) return null
  const W = 56, H = 20
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 0.001
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * W
    const y = H - ((v - min) / range) * (H - 2) - 1
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
  const trending = data[data.length - 1] >= data[0]
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="overflow-visible shrink-0">
      <polyline points={pts} fill="none"
        stroke={trending ? '#34d399' : '#f87171'}
        strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function StarIcon({ filled, className }) {
  return (
    <svg className={className} viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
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

function XIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card-p flex flex-col gap-4">
          <div className="flex gap-3">
            <div className="skeleton h-12 w-12 rounded-xl shrink-0" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="skeleton h-3 w-full rounded" />
              <div className="skeleton h-3 w-4/5 rounded" />
              <div className="skeleton h-3 w-2/3 rounded" />
            </div>
          </div>
          <div className="skeleton h-1.5 w-full rounded" />
          <div className="flex justify-between pt-1">
            <div className="skeleton h-3 w-14 rounded" />
            <div className="skeleton h-3 w-20 rounded" />
          </div>
        </div>
      ))}
    </div>
  )
}
