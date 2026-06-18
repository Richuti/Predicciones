"""
telegram_bot.py — Alertas opcionales por Telegram.
"""

import logging
import requests
from config import TELEGRAM_TOKEN, TELEGRAM_CHAT_ID, REQUEST_TIMEOUT

logger = logging.getLogger(__name__)
_HABILITADO = bool(TELEGRAM_TOKEN and TELEGRAM_CHAT_ID)


def enviar_mensaje(texto):
    if not _HABILITADO: return
    try:
        resp = requests.post(f"https://api.telegram.org/bot{TELEGRAM_TOKEN}/sendMessage",
                             json={"chat_id": TELEGRAM_CHAT_ID, "text": texto, "parse_mode": "HTML"},
                             timeout=REQUEST_TIMEOUT)
        if resp.status_code != 200:
            logger.warning("Telegram respondió %d", resp.status_code)
    except Exception as e:
        logger.warning("No se pudo enviar a Telegram: %s", e)


def alerta_nueva_posicion(trader_name, wallet, titulo, outcome, valor, precio):
    enviar_mensaje(f"🚨 <b>Nueva posición smart money</b>\nTrader: <b>{trader_name}</b>\nMercado: {titulo}\nPosición: <b>{outcome}</b>\nValor: <b>${valor:,.2f}</b> | Precio: {precio:.3f}")


def alerta_consenso(titulo, outcome, num_traders, valor_total, precio_prom):
    enviar_mensaje(f"🤝 <b>Consenso smart money</b>\nMercado: {titulo}\nPosición: <b>{outcome}</b>\nTraders: <b>{num_traders}</b>\nValor: <b>${valor_total:,.2f}</b> | Precio prom: {precio_prom:.3f}")
