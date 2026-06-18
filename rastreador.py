#!/usr/bin/env python3
"""
rastreador.py — Rastreador de smart money de Polymarket.

Uso:
    python rastreador.py
    python rastreador.py --category POLITICS
    python rastreador.py --all-categories
    python rastreador.py --loop --interval 30
"""

import argparse
import logging
import sys
import time
from datetime import datetime

import api
import db
import telegram_bot
import config


def configurar_logging(debug):
    logging.basicConfig(
        level=logging.DEBUG if debug else logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        datefmt="%H:%M:%S",
    )


def nombre_trader(trader):
    return trader.get("user_name") or trader.get("x_username") or trader.get("wallet", "?")[:12] + "…"


def correr_categoria(category, top_n=config.TOP_N, time_period=config.TIME_PERIOD,
                     order_by=config.ORDER_BY, min_val=config.MIN_POSITION_VALUE,
                     min_cons=config.MIN_CONSENSUS, verbose=True):
    def log(msg):
        if verbose: print(msg)

    primera_corrida = db.es_primera_corrida()
    log(f"\n  Descargando top {top_n} traders ({category} / {time_period} / {order_by})…")

    traders_raw = api.obtener_leaderboard(category=category, time_period=time_period, order_by=order_by, limit=top_n)
    if not traders_raw:
        log("  ✗ No se pudo descargar el leaderboard.")
        return {"ok": False, "error": "No se pudo descargar el leaderboard"}

    log(f"  ✓ {len(traders_raw)} traders descargados.")
    traders = []
    for t in traders_raw:
        wallet = t.get("proxyWallet") or t.get("wallet") or ""
        if not wallet: continue
        trader = {
            "wallet": wallet, "user_name": t.get("userName", ""),
            "x_username": t.get("xUsername", ""), "category": category,
            "rank": t.get("rank", 0), "pnl": float(t.get("pnl", 0) or 0),
            "vol": float(t.get("vol", 0) or 0), "verified": 1 if t.get("verifiedBadge") else 0,
        }
        traders.append(trader)
        db.upsert_trader(trader)

    log(f"\n  Descargando posiciones…")
    nuevas_posiciones = []
    total_posiciones_ok = 0

    for i, trader in enumerate(traders, 1):
        wallet = trader["wallet"]
        nombre = nombre_trader(trader)
        assets_guardados = db.obtener_posiciones_guardadas(wallet)
        posiciones_raw = api.obtener_posiciones(wallet) or []

        if verbose:
            print(f"  [{i:2d}/{len(traders)}] {nombre:<25} → {len(posiciones_raw)} posiciones", end="")

        guardadas = 0
        for pos_raw in posiciones_raw:
            if pos_raw.get("redeemable"): continue
            valor = float(pos_raw.get("currentValue") or 0)
            if valor < min_val: continue
            asset = pos_raw.get("asset") or pos_raw.get("conditionId") or ""
            if not asset: continue

            pos = {
                "wallet": wallet, "asset": asset,
                "condition_id": pos_raw.get("conditionId", ""),
                "title": pos_raw.get("title", "Sin título"),
                "slug": pos_raw.get("slug", ""), "event_slug": pos_raw.get("eventSlug", ""),
                "outcome": pos_raw.get("outcome", ""), "size": float(pos_raw.get("size") or 0),
                "avg_price": float(pos_raw.get("avgPrice") or 0), "current_value": valor,
                "cash_pnl": float(pos_raw.get("cashPnl") or 0),
                "percent_pnl": float(pos_raw.get("percentPnl") or 0),
                "cur_price": float(pos_raw.get("curPrice") or 0),
                "end_date": pos_raw.get("endDate", ""),
            }
            es_nueva = asset not in assets_guardados
            db.upsert_posicion(pos)
            guardadas += 1
            if es_nueva and not primera_corrida:
                nuevas_posiciones.append({**pos, "trader_name": nombre})
                telegram_bot.alerta_nueva_posicion(nombre, wallet, pos["title"], pos["outcome"], valor, pos["cur_price"])

        total_posiciones_ok += guardadas
        if verbose: print(f"  (guardadas: {guardadas})")

    consenso = db.obtener_consenso(category=category, min_traders=min_cons)
    if verbose:
        print(f"\n{'─'*70}")
        print(f"  🚨 NUEVAS: {len(nuevas_posiciones)}   🤝 CONSENSO: {len(consenso)}")
        for g in consenso:
            print(f"  [{g['num_traders']} traders] {g['title']} — {g['outcome']} — ${g['valor_total']:,.0f}")

    for g in consenso:
        telegram_bot.alerta_consenso(g["title"], g["outcome"], g["num_traders"], g["valor_total"], g["precio_promedio"])

    db.registrar_corrida(category, len(traders), total_posiciones_ok, len(nuevas_posiciones))
    return {"ok": True, "category": category, "traders": len(traders),
            "positions": total_posiciones_ok, "nuevas": len(nuevas_posiciones), "primera": primera_corrida}


def ejecutar_corrida(args):
    print(f"\n{'═'*70}\n  RASTREADOR DE SMART MONEY — POLYMARKET\n  {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC\n{'═'*70}")
    if db.es_primera_corrida():
        print("\n  ℹ  Primera corrida: guardando foto base. No habrá alertas ahora.")
    categorias = list(config.CATEGORIAS.keys()) if args.all_categories else [args.category]
    for cat in categorias:
        print(f"\n{'─'*70}\n  Categoría: {config.CATEGORIAS.get(cat, cat)}\n{'─'*70}")
        r = correr_categoria(category=cat, top_n=args.top, time_period=args.period, order_by=args.order, min_val=args.min_value)
        if r["ok"]:
            print(f"\n  ✓ {r['traders']} traders, {r['positions']} posiciones, {r['nuevas']} nuevas.")
    print(f"\n{'─'*70}\n  Corrida completada.\n{'─'*70}")


def main():
    p = argparse.ArgumentParser(description="Rastreador de smart money de Polymarket.")
    p.add_argument("--top", type=int, default=config.TOP_N)
    p.add_argument("--category", default=config.CATEGORY, choices=list(config.CATEGORIAS.keys()))
    p.add_argument("--all-categories", action="store_true")
    p.add_argument("--period", default=config.TIME_PERIOD, choices=["DAY","WEEK","MONTH","ALL"])
    p.add_argument("--order", default=config.ORDER_BY, choices=["PNL","VOL"])
    p.add_argument("--min-value", type=float, default=config.MIN_POSITION_VALUE)
    p.add_argument("--loop", action="store_true")
    p.add_argument("--interval", type=int, default=30)
    p.add_argument("--debug", action="store_true")
    args = p.parse_args()
    configurar_logging(args.debug)
    db.inicializar_db()
    if args.loop:
        try:
            while True:
                ejecutar_corrida(args)
                print(f"\n  Próxima corrida en {args.interval} min…")
                time.sleep(args.interval * 60)
        except KeyboardInterrupt:
            print("\n  Detenido."); sys.exit(0)
    else:
        ejecutar_corrida(args)


if __name__ == "__main__":
    main()
