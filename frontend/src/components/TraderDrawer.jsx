import { useState, useEffect } from 'react'
import { api } from '../lib/api'
import { fmtUSD, fmtPct, fmtFecha, outcomeClass, precioColor } from '../lib/utils'

function nombreTrader(t) {
  return t.user_name || t.x_username || `${t.wallet?.slice(0, 8)}…`
}

export default function TraderDrawer({ wallet, onClose }) {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!wallet) return
    setLoading(true)
    setData(null)
    api.trader(wallet)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [wallet])

  if (!wallet) return null

  const trader     = data?.trader
  const posiciones = data?.posiciones ?? []
  const nombre     = trader ? nombreTrader(trader) : wallet.slice(0, 10) + '…'
  const pnlPos     = (trader?.pnl ?? 0) >= 0

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 animate-fade-in"
        style={{ background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(6px)' }}
        onClick={onClose}
      />

      {/* Drawer panel */}
      <aside
        className="fixed right-0 top-0 h-full w-full max-w-lg z-50
                   flex flex-col overflow-hidden animate-slide-right
                   border-l border-surface-border shadow-card-lg"
        style={{ background: '#08111e' }}
      >
        {/* ── Gradient header ── */}
        <div
          className="relative px-6 pt-6 pb-5 shrink-0"
          style={{
            background:
              'linear-gradient(160deg, rgba(99,102,241,0.14) 0%, rgba(168,85,247,0.06) 40%, transparent 70%)',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
          }}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 h-8 w-8 rounded-xl flex items-center justify-center
                       text-slate-500 hover:text-white hover:bg-surface-hover transition-all"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>

          {/* Identity */}
          <div className="flex items-center gap-4 pr-8">
            <div
              className="h-14 w-14 rounded-2xl flex items-center justify-center
                         text-xl font-black text-brand-light shrink-0"
              style={{
                background: 'linear-gradient(135deg,rgba(99,102,241,0.25),rgba(168,85,247,0.2))',
                border: '1px solid rgba(99,102,241,0.3)',
              }}
            >
              {nombre[0]?.toUpperCase() ?? '?'}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <h2 className="text-xl font-bold text-white truncate">{nombre}</h2>
                {trader?.verified_badge && (
                  <span className="text-sky-400 shrink-0" title="Verificado">✓</span>
                )}
              </div>
              {trader?.x_username
                ? <p className="text-sm text-slate-400">@{trader.x_username}</p>
                : <p className="text-xs font-mono text-slate-600 truncate">{wallet.slice(0, 22)}…</p>
              }
            </div>
          </div>

          {/* Key stats */}
          {trader && (
            <div className="grid grid-cols-3 gap-3 mt-4">
              <StatBox label="Rank" value={`#${trader.rank}`} />
              <StatBox
                label="PnL semanal"
                value={(pnlPos ? '+' : '') + fmtUSD(trader.pnl)}
                color={pnlPos ? 'text-win' : 'text-loss'}
              />
              <StatBox label="Volumen" value={fmtUSD(trader.vol)} />
            </div>
          )}
        </div>

        {/* Polymarket link */}
        <div className="px-6 py-3 border-b border-surface-border/50 shrink-0">
          <a
            href={`https://polymarket.com/profile/${wallet}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-brand-light hover:underline"
          >
            Ver perfil completo en Polymarket
            <ExternalIcon />
          </a>
        </div>

        {/* ── Positions ── */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">

          {loading && Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton h-[116px] rounded-2xl" />
          ))}

          {!loading && posiciones.length === 0 && (
            <div className="flex flex-col items-center py-20 text-slate-600">
              <span className="text-4xl mb-3 opacity-25">📂</span>
              <p className="text-sm">Sin posiciones abiertas</p>
            </div>
          )}

          {!loading && posiciones.length > 0 && (
            <p className="text-xs text-slate-500 font-medium -mb-1">
              {posiciones.length} posiciones abiertas
            </p>
          )}

          {!loading && posiciones.map((pos, i) => (
            <PositionCard key={pos.asset ?? i} pos={pos} />
          ))}
        </div>
      </aside>
    </>
  )
}

function PositionCard({ pos }) {
  const link = pos.event_slug
    ? `https://polymarket.com/event/${pos.event_slug}`
    : pos.slug
    ? `https://polymarket.com/market/${pos.slug}`
    : null

  const prob = pos.cur_price ?? 0
  const barGradient = prob >= 0.65
    ? 'from-emerald-500 to-emerald-400'
    : prob >= 0.40
    ? 'from-amber-500 to-amber-400'
    : 'from-red-500 to-red-400'

  return (
    <div
      className="rounded-2xl border border-surface-border hover:border-brand/25
                 transition-all duration-200 p-4"
      style={{ background: 'linear-gradient(155deg,#0d1117 0%,#0b1020 100%)' }}
    >
      {/* Title + outcome */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <p className="text-sm font-medium text-slate-200 leading-snug line-clamp-2 flex-1">
          {pos.title}
        </p>
        <span className={`${outcomeClass(pos.outcome)} shrink-0 mt-0.5`}>
          {pos.outcome}
        </span>
      </div>

      {/* Probability bar */}
      <div className="mb-3">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-slate-500">Precio</span>
          <span className={`font-bold tabular ${precioColor(pos.cur_price)}`}>
            {fmtPct(pos.cur_price)}
          </span>
        </div>
        <div className="h-1 rounded-full overflow-hidden bg-surface-elevated">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${barGradient}`}
            style={{ width: `${Math.round(prob * 100)}%` }}
          />
        </div>
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-3 gap-3 mb-3">
        <Mini label="Valor"  value={fmtUSD(pos.current_value)} />
        <Mini
          label="PnL"
          value={fmtUSD(pos.cash_pnl)}
          color={pos.cash_pnl >= 0 ? 'text-win' : 'text-loss'}
        />
        <Mini label="Cierra" value={fmtFecha(pos.end_date)} small />
      </div>

      {/* Bet link */}
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-bet w-full justify-center"
        >
          Apostar igual
          <ExternalIcon />
        </a>
      )}
    </div>
  )
}

function StatBox({ label, value, color = 'text-white' }) {
  return (
    <div
      className="rounded-xl p-3 text-center border border-surface-border/50"
      style={{ background: 'rgba(255,255,255,0.03)' }}
    >
      <p className="text-xs text-slate-500 mb-1 leading-none">{label}</p>
      <p className={`text-sm font-bold tabular leading-none ${color}`}>{value}</p>
    </div>
  )
}

function Mini({ label, value, color = 'text-slate-200', small }) {
  return (
    <div>
      <p className="text-xs text-slate-500 mb-0.5">{label}</p>
      <p className={`${small ? 'text-xs' : 'text-sm'} font-semibold ${color} tabular`}>
        {value}
      </p>
    </div>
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
