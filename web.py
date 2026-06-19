"""
web.py — API Flask del rastreador de smart money de Polymarket.

Arrancar backend:   python web.py
Arrancar frontend:  cd frontend && pnpm dev
"""

import logging
import os
import threading
import time
from datetime import datetime

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

import config
import db
from rastreador import correr_categoria

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s", datefmt="%H:%M:%S")
logger = logging.getLogger(__name__)

DIST_DIR = os.path.join(os.path.dirname(__file__), "frontend", "dist")
app = Flask(__name__, static_folder=None)
CORS(app)

_estado = {"corriendo": False, "error": None, "ultima_vez": None}
_lock = threading.Lock()


def _lanzar_refresh():
    with _lock:
        if _estado["corriendo"]: return
        _estado["corriendo"] = True
        _estado["error"] = None

    def _tarea():
        try:
            correr_categoria(category=config.CATEGORIA_ACTIVA, verbose=False)
        except Exception as exc:
            _estado["error"] = str(exc)
        finally:
            _estado["corriendo"] = False
            _estado["ultima_vez"] = datetime.utcnow().isoformat()

    threading.Thread(target=_tarea, daemon=True).start()


@app.route("/api/datos")
def api_datos():
    min_cons = int(request.args.get("min_consenso", config.MIN_CONSENSUS))
    horas    = int(request.args.get("horas", config.NUEVAS_HORAS))
    return jsonify({
        "consenso":       db.obtener_consenso(category=config.CATEGORIA_ACTIVA, min_traders=min_cons),
        "traders":        db.obtener_traders(category=config.CATEGORIA_ACTIVA),
        "nuevas":         db.obtener_nuevas_posiciones(category=config.CATEGORIA_ACTIVA, horas=horas),
        "ultima_corrida": db.obtener_ultima_corrida_por_categoria(config.CATEGORIA_ACTIVA),
        "corriendo":      _estado["corriendo"],
        "error":          _estado["error"],
    })


@app.route("/api/refresh", methods=["POST"])
def api_refresh():
    if _estado["corriendo"]:
        return jsonify({"status": "ya_corriendo"})
    _lanzar_refresh()
    return jsonify({"status": "iniciado"})


@app.route("/api/consenso/traders")
def api_consenso_traders():
    title   = request.args.get("title", "")
    outcome = request.args.get("outcome", "")
    if not title or not outcome:
        return jsonify({"error": "Faltan parametros"}), 400
    return jsonify(db.obtener_traders_de_consenso(title, outcome, config.CATEGORIA_ACTIVA))


@app.route("/api/trader/<wallet>")
def api_trader(wallet):
    with db.conectar() as conn:
        trader = conn.execute(
            "SELECT wallet,user_name,x_username,category,rank,pnl,vol,verified FROM traders WHERE wallet=?",
            (wallet,)
        ).fetchone()
        if not trader:
            return jsonify({"error": "Trader no encontrado"}), 404
        posiciones = conn.execute(
            """SELECT asset,title,slug,event_slug,outcome,size,avg_price,current_value,
               cash_pnl,percent_pnl,cur_price,end_date,first_seen
               FROM positions
               WHERE wallet=?
                 AND cur_price < 0.99
                 AND (end_date = '' OR end_date >= date('now'))
               ORDER BY current_value DESC""",
            (wallet,)
        ).fetchall()
    return jsonify({
        "trader":     dict(trader),
        "posiciones": [dict(p) for p in posiciones],
    })


@app.route("/api/stats")
def api_stats():
    return jsonify(db.obtener_stats())


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_react(path):
    if not os.path.isdir(DIST_DIR):
        return jsonify({"error": "Frontend no compilado. Ejecuta: cd frontend && pnpm run build"}), 404
    target = os.path.join(DIST_DIR, path)
    if path and os.path.exists(target):
        return send_from_directory(DIST_DIR, path)
    return send_from_directory(DIST_DIR, "index.html")


INTERVALO_SCRAPE = 30 * 60  # segundos entre scrapes automáticos


def _ciclo_scrape():
    """Corre el rastreador al arrancar y luego cada INTERVALO_SCRAPE segundos."""
    ciclo = 0
    while True:
        logger.info("Scrape automático iniciado (ciclo %d)…", ciclo)
        _lanzar_refresh()
        if ciclo % 48 == 0:  # limpiar cada ~24h (48 × 30min)
            borradas = db.limpiar_posiciones_antiguas(dias=30)
            if borradas:
                logger.info("Limpieza: %d posiciones antiguas eliminadas", borradas)
        ciclo += 1
        time.sleep(INTERVALO_SCRAPE)


if __name__ == "__main__":
    db.inicializar_db()
    logger.info("API en http://%s:%d/api/", config.WEB_HOST, config.WEB_PORT)
    threading.Thread(target=_ciclo_scrape, daemon=True).start()
    app.run(host=config.WEB_HOST, port=config.WEB_PORT, debug=False)
