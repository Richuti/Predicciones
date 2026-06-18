"""
web.py — API Flask del rastreador de smart money de Polymarket.

Arrancar backend:   python web.py
Arrancar frontend:  cd frontend && npm run dev
Producción:         cd frontend && npm run build && python web.py
"""

import logging
import os
import threading
from datetime import datetime

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

import config
import db
from rastreador import correr_categoria

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s", datefmt="%H:%M:%S")
logger = logging.getLogger(__name__)

DIST_DIR = os.path.join(os.path.dirname(__file__), "frontend", "dist")
app = Flask(__name__, static_folder=DIST_DIR, static_url_path="/")
CORS(app)

_estado = {cat: {"corriendo": False, "error": None, "ultima_vez": None} for cat in config.CATEGORIAS}
_lock = threading.Lock()


def _lanzar_refresh(category):
    with _lock:
        if _estado[category]["corriendo"]: return
        _estado[category]["corriendo"] = True
        _estado[category]["error"] = None

    def _tarea():
        try:
            correr_categoria(category=category, verbose=False)
        except Exception as exc:
            _estado[category]["error"] = str(exc)
        finally:
            _estado[category]["corriendo"] = False
            _estado[category]["ultima_vez"] = datetime.utcnow().isoformat()

    threading.Thread(target=_tarea, daemon=True).start()


@app.route("/api/categorias")
def api_categorias():
    return jsonify([{"id": k, "nombre": v} for k, v in config.CATEGORIAS.items()])


@app.route("/api/categoria/<cat>")
def api_categoria(cat):
    if cat not in config.CATEGORIAS:
        return jsonify({"error": "Categoría inválida"}), 400
    min_cons = int(request.args.get("min_consenso", config.MIN_CONSENSUS))
    horas = int(request.args.get("horas", config.NUEVAS_HORAS))
    return jsonify({
        "categoria": cat, "nombre": config.CATEGORIAS[cat],
        "consenso": db.obtener_consenso(category=cat, min_traders=min_cons),
        "traders": db.obtener_traders(category=cat),
        "nuevas": db.obtener_nuevas_posiciones(category=cat, horas=horas),
        "ultima_corrida": db.obtener_ultima_corrida_por_categoria(cat),
        "corriendo": _estado[cat]["corriendo"],
        "error": _estado[cat]["error"],
    })


@app.route("/api/refresh/<cat>", methods=["POST"])
def api_refresh(cat):
    if cat not in config.CATEGORIAS:
        return jsonify({"error": "Categoría inválida"}), 400
    if _estado[cat]["corriendo"]:
        return jsonify({"status": "ya_corriendo"})
    _lanzar_refresh(cat)
    return jsonify({"status": "iniciado", "categoria": cat})


@app.route("/api/stats")
def api_stats():
    return jsonify(db.obtener_stats())


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_react(path):
    if not os.path.isdir(DIST_DIR):
        return jsonify({"error": "Frontend no compilado. Ejecuta: cd frontend && npm run build"}), 404
    target = os.path.join(DIST_DIR, path)
    if path and os.path.exists(target):
        return send_from_directory(DIST_DIR, path)
    return send_from_directory(DIST_DIR, "index.html")


if __name__ == "__main__":
    db.inicializar_db()
    logger.info("API en http://%s:%d/api/", config.WEB_HOST, config.WEB_PORT)
    app.run(host=config.WEB_HOST, port=config.WEB_PORT, debug=False)
