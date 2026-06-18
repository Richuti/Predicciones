"""
config.py — Configuración central del rastreador de smart money de Polymarket.
"""

TOP_N = 20
CATEGORY = "OVERALL"
TIME_PERIOD = "ALL"
ORDER_BY = "PNL"
MIN_POSITION_VALUE = 10.0
MIN_CONSENSUS = 2
PAUSA_ENTRE_LLAMADAS = 0.5
BACKOFF_INICIAL = 2
MAX_REINTENTOS = 5
REQUEST_TIMEOUT = 15
DB_PATH = "polymarket_smart_money.db"
TELEGRAM_TOKEN = ""
TELEGRAM_CHAT_ID = ""
WEB_HOST = "127.0.0.1"
WEB_PORT = 5000
NUEVAS_HORAS = 24

CATEGORIAS = {
    "OVERALL":   "General",
    "POLITICS":  "Política",
    "SPORTS":    "Deportes",
    "CRYPTO":    "Cripto",
    "CULTURE":   "Cultura",
    "ECONOMICS": "Economía",
    "TECH":      "Tecnología",
    "FINANCE":   "Finanzas",
}
