"""
api.py — Capa de comunicación con la API pública de Polymarket.
"""

import time
import logging
import requests

from config import PAUSA_ENTRE_LLAMADAS, BACKOFF_INICIAL, MAX_REINTENTOS, REQUEST_TIMEOUT

logger = logging.getLogger(__name__)

LEADERBOARD_URL = "https://data-api.polymarket.com/v1/leaderboard"
POSITIONS_URL   = "https://data-api.polymarket.com/positions"
HEADERS = {"Accept": "application/json", "User-Agent": "polymarket-smart-money-tracker/1.0"}


def _get(url, params):
    espera = BACKOFF_INICIAL
    for intento in range(1, MAX_REINTENTOS + 1):
        try:
            resp = requests.get(url, params=params, headers=HEADERS, timeout=REQUEST_TIMEOUT)
            if resp.status_code == 200:
                return resp.json()
            if resp.status_code == 429:
                time.sleep(espera); espera *= 2; continue
            logger.error("HTTP %d en %s", resp.status_code, url)
            return None
        except (requests.exceptions.Timeout, requests.exceptions.ConnectionError):
            time.sleep(espera); espera *= 2
        except Exception as e:
            logger.error("Error: %s", e); return None
    return None


def obtener_leaderboard(category="OVERALL", time_period="ALL", order_by="PNL", limit=20, offset=0):
    params = {"category": category, "timePeriod": time_period, "orderBy": order_by, "limit": min(limit, 50), "offset": offset}
    resultado = _get(LEADERBOARD_URL, params)
    if resultado is None: return []
    if isinstance(resultado, list): return resultado
    if isinstance(resultado, dict): return resultado.get("data", resultado.get("results", []))
    return []


def obtener_posiciones(wallet, size_threshold=0, limit=500, sort_by="CURRENT", sort_direction="DESC"):
    params = {"user": wallet, "sizeThreshold": size_threshold, "redeemable": "false", "limit": min(limit, 500), "sortBy": sort_by, "sortDirection": sort_direction}
    time.sleep(PAUSA_ENTRE_LLAMADAS)
    resultado = _get(POSITIONS_URL, params)
    if resultado is None: return []
    if isinstance(resultado, list): return resultado
    if isinstance(resultado, dict): return resultado.get("data", resultado.get("results", []))
    return []
