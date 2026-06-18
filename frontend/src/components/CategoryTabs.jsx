const ICONOS = {
  OVERALL: '🌐', POLITICS: '🏛️', SPORTS: '⚽', CRYPTO: '₿',
  CULTURE: '🎭', ECONOMICS: '📊', TECH: '💻', FINANCE: '💰',
}

export default function CategoryTabs({ categorias, activa, onChange }) {
  return (
    <div className="flex gap-1 overflow-x-auto px-6 py-3">
      {categorias.map(({ id, nombre }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={['flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-150',
            id === activa ? 'bg-brand text-white shadow-lg shadow-brand/30' : 'text-slate-400 hover:text-slate-200 hover:bg-surface-hover'].join(' ')}
        >
          <span>{ICONOS[id] ?? '📌'}</span>
          <span>{nombre}</span>
        </button>
      ))}
    </div>
  )
}
