"""
config.py — Configuración central del rastreador de smart money de Polymarket.
"""

TOP_N = 15           # Traders a mostrar en la app
FETCH_N = 30         # Cuántos descargamos del leaderboard (filtramos después)
CATEGORY = "SPORTS"
TIME_PERIOD = "WEEK" # Solo ganadores recientes, no golpes de suerte de hace meses
ORDER_BY = "PNL"
MIN_POSITION_VALUE = 10.0   # Valor mínimo de una posición para contarla
MIN_ACTIVAS = 5      # Mínimo de apuestas abiertas para ser considerado "activo"
MIN_CONSENSUS = 2
PAUSA_ENTRE_LLAMADAS = 0.5
BACKOFF_INICIAL = 2
MAX_REINTENTOS = 5
REQUEST_TIMEOUT = 15
DB_PATH = "polymarket_smart_money.db"
TELEGRAM_TOKEN   = "8913783964:AAEKW7bXnayzKZgNU55ONiLVtlbptsm2tEM"
TELEGRAM_CHAT_ID = "6274076110"
WEB_HOST = "127.0.0.1"
WEB_PORT = 5000
NUEVAS_HORAS = 24

CATEGORIA_ACTIVA = "SPORTS"
