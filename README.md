# Rastreador de Smart Money — Polymarket

Herramienta de investigación que sigue a los traders más rentables de Polymarket,
detecta cuándo entran en nuevos mercados y muestra en qué coinciden varios de ellos.
**Solo lee datos públicos. No ejecuta apuestas. No requiere cuenta ni API key.**

---

## Estructura

```
Predicciones/
├── rastreador.py        # CLI principal
├── api.py              # Llamadas HTTP a Polymarket
├── db.py               # SQLite
├── telegram_bot.py     # Alertas opcionales
├── config.py           # ← edita aquí
├── web.py              # Servidor Flask
├── requirements.txt
└── frontend/           # React + Vite + Tailwind
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── lib/
        │   ├── api.js
        │   └── utils.js
        └── components/
            ├── StatsBar.jsx
            ├── CategoryTabs.jsx
            ├── ConsensusSection.jsx
            ├── TradersPanel.jsx
            └── NewPositionsTable.jsx
```

---

## Instalación

```bash
# Backend
pip install -r requirements.txt

# Frontend
cd frontend && npm install
```

---

## Desarrollo

**Terminal 1 — Backend:**
```bash
python web.py
```

**Terminal 2 — Frontend:**
```bash
cd frontend && npm run dev
```

Abre `http://localhost:3000`.

---

## Producción

```bash
cd frontend && npm run build && cd ..
python web.py
```

Abre `http://localhost:5000`.

---

## CLI

```bash
python rastreador.py                        # una corrida (OVERALL)
python rastreador.py --category POLITICS    # solo política
python rastreador.py --all-categories       # todas las categorías
python rastreador.py --loop --interval 30   # bucle cada 30 min
```

---

## Telegram (opcional)

Edita `config.py`:
```python
TELEGRAM_TOKEN   = "123456:ABC-DEF..."
TELEGRAM_CHAT_ID = "987654321"
```

---

## ⚠️ Limitaciones

- Cuando ves una posición, el precio ya se movió (latencia).
- Copiar traders no garantiza los mismos resultados.
- La API pública puede cambiar sin aviso.
- Verifica la legislación de tu país antes de usar Polymarket.
