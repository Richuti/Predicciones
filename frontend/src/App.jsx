import { useState, useEffect, useCallback, useRef } from 'react'
import { api } from './lib/api'
import { timeAgo } from './lib/utils'
import StatsBar          from './components/StatsBar'
import CategoryTabs      from './components/CategoryTabs'
import ConsensusSection  from './components/ConsensusSection'
import TradersPanel      from './components/TradersPanel'
import NewPositionsTable from './components/NewPositionsTable'

const POLL_INTERVAL_MS = 15_000

export default function App() {
  const [categorias,  setCategorias]  = useState([])
  const [categoriaId, setCategoriaId] = useState('OVERALL')
  const [datos,       setDatos]       = useState(null)
  const [stats,       setStats]       = useState(null)
  const [loading,     setLoading]     = useState(true)
  const [refreshing,  setRefreshing]  = useState(false)
  const [error,       setError]       = useState(null)
  const pollRef = useRef(null)

  useEffect(() => {
    api.categorias()
      .then(setCategorias)
      .catch(() => setError('No se pudo conectar con el servidor Flask.'))
  }, [])

  const cargarCategoria = useCallback(async (cat, silencioso = false) => {
    if (!silencioso) setLoading(true)
    setError(null)
    try {
      const [d, s] = await Promise.all([api.categoria(cat), api.stats()])
      setDatos(d)
      setStats(s)
      setRefreshing(d.corriendo)
    } catch {
      setError('Error al cargar datos. ¿Está corriendo el servidor Flask?')
    } finally {
      if (!silencioso) setLoading(false)
    }
  }, [])

  useEffect(() => {
    cargarCategoria(categoriaId)
    clearInterval(pollRef.current)
    pollRef.current = setInterval(() => cargarCategoria(categoriaId, true), POLL_INTERVAL_MS)
    return () => clearInterval(pollRef.current)
  }, [categoriaId, cargarCategoria])

  async function handleRefresh() {
    setRefreshing(true)
    try {
      await api.refresh(categoriaId)
      const intervalo = setInterval(async () => {
        const d = await api.categoria(categoriaId).catch(() => null)
        if (d) {
          setDatos(d)
          if (!d.corriendo) {
            setRefreshing(false)
            clearInterval(intervalo)
            const s = await api.stats().catch(() => null)
            if (s) setStats(s)
          }
        }
      }, 2000)
    } catch {
      setRefreshing(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-surface-card border-b border-surface-border">
        <div className="flex items-center justify-between px-6 h-14">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-brand flex items-center justify-center">
              <span className="text-white font-bold text-sm">SM</span>
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-none">Smart Money</h1>
              <p className="text-xs text-slate-500 leading-none mt-0.5">Polymarket tracker</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {datos?.ultima_corrida && (
              <span className="text-xs text-slate-500 hidden sm:block">
                Última corrida: {timeAgo(datos.ultima_corrida.timestamp)}
              </span>
            )}
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className={['flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium border transition-all duration-150',
                refreshing ? 'border-brand/30 text-brand/60 cursor-not-allowed' : 'border-brand text-brand hover:bg-brand hover:text-white'].join(' ')}
            >
              <RefreshIcon spinning={refreshing} />
              {refreshing ? 'Actualizando…' : 'Actualizar'}
            </button>
          </div>
        </div>
        <StatsBar stats={stats} />
        <CategoryTabs categorias={categorias} activa={categoriaId} onChange={setCategoriaId} />
      </header>

      <main className="flex-1 p-6">
        {error ? <ErrorBanner mensaje={error} /> : (
          <>
            <div className="flex items-center gap-2 mb-5">
              <h2 className="text-lg font-bold text-white">{datos?.nombre ?? categoriaId}</h2>
              <span className="text-slate-500 text-sm">— Consenso de smart money</span>
            </div>
            <div className="flex flex-col xl:flex-row gap-6">
              <div className="flex-1 min-w-0 flex flex-col gap-6">
                <ConsensusSection consenso={datos?.consenso} loading={loading} />
                <div>
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
                    Entradas nuevas (últimas 24h)
                  </h3>
                  <NewPositionsTable nuevas={datos?.nuevas} loading={loading} />
                </div>
              </div>
              <div className="xl:w-72 shrink-0">
                <TradersPanel traders={datos?.traders} loading={loading} />
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="text-center text-xs text-slate-600 py-4 border-t border-surface-border">
        Solo lectura · Sin apuestas · Herramienta de investigación
      </footer>
    </div>
  )
}

function RefreshIcon({ spinning }) {
  return (
    <svg className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </svg>
  )
}

function ErrorBanner({ mensaje }) {
  return (
    <div className="card border-red-800 bg-red-900/20 text-red-300 text-sm p-5">
      <p className="font-semibold mb-1">⚠ Error de conexión</p>
      <p>{mensaje}</p>
      <p className="mt-2 text-red-400/70">Asegúrate de que el servidor Flask está corriendo: <code className="bg-red-900/40 px-1 rounded">python web.py</code></p>
    </div>
  )
}
