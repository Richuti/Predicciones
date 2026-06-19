import { useState, useEffect, useCallback, useRef } from 'react'
import { api } from './lib/api'
import { timeAgo } from './lib/utils'
import StatsBar          from './components/StatsBar'
import TradersView       from './components/TradersView'
import ConsensusSection  from './components/ConsensusSection'
import NewPositionsTable from './components/NewPositionsTable'
import TraderDrawer      from './components/TraderDrawer'

const INTERVALOS = [
  { ms: 15_000,  label: '15s' },
  { ms: 60_000,  label: '1m'  },
  { ms: 300_000, label: '5m'  },
]

function loadWatchlist() {
  try { return new Set(JSON.parse(localStorage.getItem('sharps_watchlist') ?? '[]')) }
  catch { return new Set() }
}

export default function App() {
  const [viewActiva,     setViewActiva]     = useState('traders')
  const [datos,          setDatos]          = useState(null)
  const [stats,          setStats]          = useState(null)
  const [loading,        setLoading]        = useState(true)
  const [refreshing,     setRefreshing]     = useState(false)
  const [scraping,       setScraping]       = useState(false)
  const [error,          setError]          = useState(null)
  const [selectedTrader, setSelectedTrader] = useState(null)
  const [pollInterval,   setPollInterval]   = useState(15_000)
  const [notifEnabled,   setNotifEnabled]   = useState(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted'
  )
  const [watchlist, setWatchlist] = useState(loadWatchlist)

  const pollRef       = useRef(null)
  const prevNuevasRef = useRef(0)

  useEffect(() => {
    localStorage.setItem('sharps_watchlist', JSON.stringify([...watchlist]))
  }, [watchlist])

  function toggleWatchlist(title, outcome) {
    const key = `${title}|${outcome}`
    setWatchlist(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  const cargarDatos = useCallback(async (silencioso = false) => {
    if (!silencioso) setLoading(true)
    setError(null)
    try {
      const [d, s] = await Promise.all([api.datos(), api.stats()])
      setDatos(d)
      setStats(s)
      setScraping(d.corriendo)

      if (notifEnabled && d.nuevas?.length > prevNuevasRef.current && prevNuevasRef.current > 0) {
        const n = d.nuevas.length - prevNuevasRef.current
        new Notification('Sharps — Smart Money', {
          body: `${n} nueva${n > 1 ? 's' : ''} posicion detectada`,
          icon: '/favicon.ico',
        })
      }
      prevNuevasRef.current = d.nuevas?.length ?? 0
    } catch {
      setError('No se puede conectar al servidor. Esta corriendo python web.py?')
    } finally {
      if (!silencioso) setLoading(false)
    }
  }, [notifEnabled])

  useEffect(() => {
    cargarDatos()
    clearInterval(pollRef.current)
    pollRef.current = setInterval(() => cargarDatos(true), pollInterval)
    return () => clearInterval(pollRef.current)
  }, [cargarDatos, pollInterval])

  async function handleRefresh() {
    setRefreshing(true)
    try {
      const [d, s] = await Promise.all([api.datos(), api.stats()])
      setDatos(d)
      setStats(s)
    } catch {
      setError('No se puede conectar al servidor. Esta corriendo python web.py?')
    } finally {
      setRefreshing(false)
    }
  }

  async function handleNotifToggle() {
    if (notifEnabled) { setNotifEnabled(false); return }
    if (typeof Notification === 'undefined') return
    const perm = await Notification.requestPermission()
    setNotifEnabled(perm === 'granted')
  }

  const nuevasCount   = datos?.nuevas?.length ?? 0
  const consensoCount = datos?.consenso?.length ?? 0

  return (
    <div className="min-h-screen flex flex-col">
      {selectedTrader && (
        <TraderDrawer wallet={selectedTrader} onClose={() => setSelectedTrader(null)} />
      )}

      {/* Header */}
      <header className="sticky top-0 z-30"
        style={{ background: 'rgba(3,7,18,0.97)', backdropFilter: 'blur(24px)' }}>
        <div className="max-w-screen-2xl mx-auto px-5 sm:px-8">

          <div className="flex items-center justify-between h-[58px] gap-4">
            <div className="flex items-center gap-3 shrink-0">
              <div className="h-8 w-8 rounded-[10px] flex items-center justify-center shrink-0"
                style={{ background: 'linear-gradient(135deg,#6366f1 0%,#a855f7 100%)', boxShadow: '0 0 16px rgba(99,102,241,0.35)' }}>
                <SharpsLogoIcon />
              </div>
              <div>
                <h1 className="text-[13px] font-bold text-white leading-none tracking-tight">Sharps</h1>
                <div className="flex items-center gap-1 mt-[4px]">
                  <span className="text-[10px] text-slate-500 uppercase tracking-[0.11em] font-medium">Smart Money</span>
                  <span className="text-slate-700 text-[9px]">·</span>
                  <span className="text-[10px] text-slate-500 uppercase tracking-[0.11em] font-medium">Polymarket</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-[5px] rounded-md bg-emerald-500/5 border border-emerald-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-live-pulse shrink-0" />
                <span className="text-[11px] font-semibold text-emerald-400 hidden sm:inline tracking-wide">Live</span>
              </div>

              {datos?.ultima_corrida && (
                <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-slate-500">
                  <ClockIcon className="h-3 w-3 shrink-0" />
                  <span>{timeAgo(datos.ultima_corrida.timestamp)}</span>
                </div>
              )}

              <div className="hidden sm:flex items-center gap-0.5 rounded-lg p-0.5"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                {INTERVALOS.map(({ ms, label }) => (
                  <button key={ms} onClick={() => setPollInterval(ms)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold transition-all
                      ${pollInterval === ms ? 'bg-brand text-white shadow shadow-brand/40' : 'text-slate-500 hover:text-slate-300'}`}>
                    {label}
                  </button>
                ))}
              </div>

              {typeof Notification !== 'undefined' && (
                <button onClick={handleNotifToggle}
                  title={notifEnabled ? 'Desactivar notificaciones' : 'Activar notificaciones'}
                  className={`h-8 w-8 rounded-lg flex items-center justify-center transition-all
                    ${notifEnabled
                      ? 'text-amber-400 bg-amber-400/10 border border-amber-400/20'
                      : 'text-slate-600 hover:text-slate-300 border border-transparent hover:border-surface-border'}`}>
                  <BellIcon active={notifEnabled} />
                </button>
              )}

              {scraping && (
                <div title="Obteniendo datos frescos de Polymarket…"
                  className="flex items-center gap-1.5 px-2 py-1 rounded-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand animate-live-pulse shrink-0" />
                  <span className="text-[10px] text-slate-500 hidden sm:inline">Sync</span>
                </div>
              )}

              <button onClick={handleRefresh} disabled={refreshing}
                className={refreshing ? 'btn-ghost' : 'btn-primary'}>
                <RefreshIcon spinning={refreshing} />
                <span className="hidden sm:inline text-xs">
                  {refreshing ? 'Cargando…' : 'Actualizar'}
                </span>
              </button>
            </div>
          </div>

          <StatsBar stats={stats} />
        </div>

        <div className="h-px"
          style={{ background: 'linear-gradient(90deg,transparent 0%,rgba(99,102,241,0.4) 30%,rgba(168,85,247,0.3) 70%,transparent 100%)' }} />
      </header>

      {/* Main */}
      <main className="flex-1 max-w-screen-2xl mx-auto w-full px-5 sm:px-8 py-7">
        {error ? (
          <ErrorBanner mensaje={error} />
        ) : (
          <div className="flex flex-col gap-6">

            {/* View tabs */}
            <div className="flex items-center gap-1 border-b border-surface-border/50">
              <ViewTabBtn
                active={viewActiva === 'traders'}
                onClick={() => setViewActiva('traders')}
                badge={!loading && datos?.traders?.length > 0 ? datos.traders.length : null}
              >
                Traders
              </ViewTabBtn>
              <ViewTabBtn
                active={viewActiva === 'consenso'}
                onClick={() => setViewActiva('consenso')}
                badge={!loading && consensoCount > 0 ? consensoCount : null}
              >
                Consenso
              </ViewTabBtn>
              <ViewTabBtn
                active={viewActiva === 'entradas'}
                onClick={() => setViewActiva('entradas')}
                badge={!loading && nuevasCount > 0 ? nuevasCount : null}
                badgeColor="text-hot"
              >
                Entradas nuevas
              </ViewTabBtn>
            </div>

            {viewActiva === 'traders' && (
              <TradersView
                traders={datos?.traders}
                loading={loading}
              />
            )}

            {viewActiva === 'consenso' && (
              <ConsensusSection
                consenso={datos?.consenso}
                loading={loading}
                onSelectTrader={setSelectedTrader}
                watchlist={watchlist}
                onToggleWatchlist={toggleWatchlist}
              />
            )}

            {viewActiva === 'entradas' && (
              <NewPositionsTable
                nuevas={datos?.nuevas}
                loading={loading}
                onSelectTrader={setSelectedTrader}
              />
            )}
          </div>
        )}
      </main>

      <footer className="text-center text-2xs text-slate-700 py-5 border-t border-surface-border/30">
        Sharps · Solo lectura · Sin apuestas · Herramienta de investigacion · Datos de Polymarket
      </footer>
    </div>
  )
}

function ViewTabBtn({ active, onClick, badge, badgeColor = 'text-brand-light', children }) {
  return (
    <button
      onClick={onClick}
      className={`relative flex items-center gap-2 px-4 py-2.5 text-sm font-semibold
        transition-all duration-150 border-b-2 -mb-px
        ${active
          ? 'text-white border-brand'
          : 'text-slate-500 border-transparent hover:text-slate-300 hover:border-surface-border'}`}
    >
      {children}
      {badge != null && (
        <span className={`text-xs font-bold tabular ${badgeColor}`}>{badge}</span>
      )}
    </button>
  )
}

function SharpsLogoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8.5" y1="3" x2="8" y2="21" />
      <line x1="16.5" y1="3" x2="16" y2="21" />
      <line x1="4" y1="9" x2="21" y2="8.5" />
      <polyline points="4,16 9.5,16 13,12.5 21,12.5" fill="none" />
    </svg>
  )
}

function RefreshIcon({ spinning }) {
  return (
    <svg className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`}
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </svg>
  )
}

function BellIcon({ active }) {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24"
      fill={active ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  )
}

function ClockIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  )
}

function ErrorBanner({ mensaje }) {
  return (
    <div className="card-p border-red-900/40 animate-fade-up flex items-start gap-4"
      style={{ background: 'rgba(127,29,29,0.15)' }}>
      <div className="h-10 w-10 rounded-xl bg-red-500/10 border border-red-500/20
                      flex items-center justify-center shrink-0 text-xl">!</div>
      <div>
        <p className="font-semibold text-red-300 mb-1">Error de conexion</p>
        <p className="text-sm text-red-400/80">{mensaje}</p>
        <p className="text-xs text-red-500/60 mt-2">
          Ejecuta: <code className="bg-red-900/30 px-1.5 py-0.5 rounded font-mono">python web.py</code>
        </p>
      </div>
    </div>
  )
}
