"""
db.py — Capa de acceso a la base de datos SQLite.
"""

import sqlite3
import logging
from datetime import datetime, timedelta
from config import DB_PATH

logger = logging.getLogger(__name__)


def conectar():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def inicializar_db():
    conn = conectar()
    with conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS traders (
                wallet      TEXT PRIMARY KEY,
                user_name   TEXT,
                x_username  TEXT,
                category    TEXT DEFAULT 'OVERALL',
                rank        INTEGER,
                pnl         REAL,
                vol         REAL,
                verified    INTEGER DEFAULT 0,
                primera_vez TEXT,
                ultima_vez  TEXT
            );
            CREATE TABLE IF NOT EXISTS positions (
                wallet        TEXT,
                asset         TEXT,
                condition_id  TEXT,
                title         TEXT,
                slug          TEXT,
                event_slug    TEXT,
                outcome       TEXT,
                size          REAL,
                avg_price     REAL,
                current_value REAL,
                cash_pnl      REAL,
                percent_pnl   REAL,
                cur_price     REAL,
                end_date      TEXT,
                first_seen    TEXT,
                last_seen     TEXT,
                PRIMARY KEY (wallet, asset)
            );
            CREATE TABLE IF NOT EXISTS runs (
                id           INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp    TEXT,
                category     TEXT,
                traders_ok   INTEGER,
                positions_ok INTEGER,
                nuevas       INTEGER
            );
            CREATE TABLE IF NOT EXISTS price_history (
                id        INTEGER PRIMARY KEY AUTOINCREMENT,
                title     TEXT NOT NULL,
                outcome   TEXT NOT NULL,
                price     REAL NOT NULL,
                timestamp TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_ph_title_outcome ON price_history(title, outcome, id);
        """)
    _migrar(conn)
    conn.close()


def _migrar(conn):
    cols = {r[1] for r in conn.execute("PRAGMA table_info(traders)")}
    if "category" not in cols:
        conn.execute("ALTER TABLE traders ADD COLUMN category TEXT DEFAULT 'OVERALL'")
    cols_r = {r[1] for r in conn.execute("PRAGMA table_info(runs)")}
    if "category" not in cols_r:
        conn.execute("ALTER TABLE runs ADD COLUMN category TEXT DEFAULT 'OVERALL'")


def es_primera_corrida():
    with conectar() as conn:
        return conn.execute("SELECT COUNT(*) AS n FROM positions").fetchone()["n"] == 0


def upsert_trader(trader):
    ahora = datetime.utcnow().isoformat()
    with conectar() as conn:
        conn.execute("""
            INSERT INTO traders (wallet,user_name,x_username,category,rank,pnl,vol,verified,primera_vez,ultima_vez)
            VALUES (:wallet,:user_name,:x_username,:category,:rank,:pnl,:vol,:verified,:ahora,:ahora)
            ON CONFLICT(wallet) DO UPDATE SET
                user_name=excluded.user_name, x_username=excluded.x_username,
                category=excluded.category, rank=excluded.rank, pnl=excluded.pnl,
                vol=excluded.vol, verified=excluded.verified, ultima_vez=excluded.ultima_vez
        """, {**trader, "ahora": ahora})


def obtener_posiciones_guardadas(wallet):
    """Devuelve {asset: size} para comparar acumulaciones."""
    with conectar() as conn:
        filas = conn.execute("SELECT asset, size FROM positions WHERE wallet=?", (wallet,)).fetchall()
    return {f["asset"]: f["size"] for f in filas}


def upsert_posicion(pos):
    ahora = datetime.utcnow().isoformat()
    with conectar() as conn:
        conn.execute("""
            INSERT INTO positions (wallet,asset,condition_id,title,slug,event_slug,outcome,
                size,avg_price,current_value,cash_pnl,percent_pnl,cur_price,end_date,first_seen,last_seen)
            VALUES (:wallet,:asset,:condition_id,:title,:slug,:event_slug,:outcome,
                :size,:avg_price,:current_value,:cash_pnl,:percent_pnl,:cur_price,:end_date,:ahora,:ahora)
            ON CONFLICT(wallet,asset) DO UPDATE SET
                size=excluded.size, avg_price=excluded.avg_price,
                current_value=excluded.current_value, cash_pnl=excluded.cash_pnl,
                percent_pnl=excluded.percent_pnl, cur_price=excluded.cur_price, last_seen=excluded.last_seen
        """, {**pos, "ahora": ahora})


def registrar_corrida(category, traders_ok, positions_ok, nuevas):
    ahora = datetime.utcnow().isoformat()
    with conectar() as conn:
        conn.execute("INSERT INTO runs (timestamp,category,traders_ok,positions_ok,nuevas) VALUES (?,?,?,?,?)",
                     (ahora, category, traders_ok, positions_ok, nuevas))


def registrar_precio_mercado(title, outcome, price):
    """Guarda el precio actual de un mercado en consenso para calcular deltas después."""
    ahora = datetime.utcnow().isoformat()
    with conectar() as conn:
        conn.execute(
            "INSERT INTO price_history (title, outcome, price, timestamp) VALUES (?,?,?,?)",
            (title, outcome, price, ahora)
        )


def obtener_consenso(category="OVERALL", min_traders=2):
    with conectar() as conn:
        base_select = """
            SELECT p.title, p.outcome,
                COUNT(DISTINCT p.wallet) AS num_traders,
                SUM(p.current_value)     AS valor_total,
                AVG(p.cur_price)         AS precio_promedio,
                MIN(p.end_date)          AS end_date,
                MIN(p.event_slug)        AS event_slug,
                MIN(p.slug)              AS slug,
                (SELECT ph.price FROM price_history ph
                 WHERE ph.title=p.title AND ph.outcome=p.outcome
                 ORDER BY ph.id DESC LIMIT 1 OFFSET 1) AS prev_precio
            FROM positions p
        """
        if category == "OVERALL":
            filas = conn.execute(
                base_select + """
                WHERE (p.end_date = '' OR p.end_date >= date('now'))
                GROUP BY p.title, p.outcome
                HAVING num_traders >= ? AND precio_promedio < 0.99
                ORDER BY num_traders DESC, valor_total DESC
                """, (min_traders,)
            ).fetchall()
        else:
            filas = conn.execute(
                base_select + """
                INNER JOIN traders t ON p.wallet=t.wallet
                WHERE t.category=? AND (p.end_date = '' OR p.end_date >= date('now'))
                GROUP BY p.title, p.outcome
                HAVING num_traders >= ? AND precio_promedio < 0.99
                ORDER BY num_traders DESC, valor_total DESC
                """, (category, min_traders)
            ).fetchall()
    items = [dict(f) for f in filas]
    for item in items:
        hist = conn.execute(
            "SELECT price FROM price_history WHERE title=? AND outcome=? ORDER BY id DESC LIMIT 10",
            (item["title"], item["outcome"])
        ).fetchall()
        item["historia"] = [h["price"] for h in reversed(hist)]
    return items


def limpiar_posiciones_antiguas(dias=30):
    """Borra posiciones de mercados cerrados hace más de N días y ya resueltos."""
    with conectar() as conn:
        result = conn.execute("""
            DELETE FROM positions
            WHERE end_date != ''
              AND end_date < date('now', ?)
        """, (f"-{dias} days",))
        return result.rowcount


def obtener_traders_de_consenso(title, outcome, category="OVERALL"):
    with conectar() as conn:
        if category == "OVERALL":
            filas = conn.execute("""
                SELECT t.wallet, t.user_name, t.x_username, t.rank, t.pnl,
                       p.current_value, p.avg_price, p.cur_price, p.size
                FROM positions p INNER JOIN traders t ON p.wallet = t.wallet
                WHERE p.title = ? AND p.outcome = ?
                ORDER BY p.current_value DESC
            """, (title, outcome)).fetchall()
        else:
            filas = conn.execute("""
                SELECT t.wallet, t.user_name, t.x_username, t.rank, t.pnl,
                       p.current_value, p.avg_price, p.cur_price, p.size
                FROM positions p INNER JOIN traders t ON p.wallet = t.wallet
                WHERE p.title = ? AND p.outcome = ? AND t.category = ?
                ORDER BY p.current_value DESC
            """, (title, outcome, category)).fetchall()
    return [dict(f) for f in filas]


def obtener_traders(category="OVERALL", limit=30):
    with conectar() as conn:
        if category == "OVERALL":
            filas = conn.execute("SELECT wallet,user_name,x_username,category,rank,pnl,vol,verified FROM traders ORDER BY rank ASC LIMIT ?", (limit,)).fetchall()
        else:
            filas = conn.execute("SELECT wallet,user_name,x_username,category,rank,pnl,vol,verified FROM traders WHERE category=? ORDER BY rank ASC LIMIT ?", (category, limit)).fetchall()
    return [dict(f) for f in filas]


def obtener_nuevas_posiciones(category="OVERALL", horas=24):
    desde = (datetime.utcnow() - timedelta(hours=horas)).isoformat()
    with conectar() as conn:
        if category == "OVERALL":
            filas = conn.execute("""
                SELECT p.wallet,p.title,p.outcome,p.current_value,p.cur_price,p.first_seen,p.end_date,
                       t.user_name,t.x_username,t.category,p.slug,p.event_slug
                FROM positions p INNER JOIN traders t ON p.wallet=t.wallet
                WHERE p.first_seen>=?
                  AND p.cur_price < 0.99
                  AND (p.end_date = '' OR p.end_date >= date('now'))
                ORDER BY p.first_seen DESC LIMIT 50
            """, (desde,)).fetchall()
        else:
            filas = conn.execute("""
                SELECT p.wallet,p.title,p.outcome,p.current_value,p.cur_price,p.first_seen,p.end_date,
                       t.user_name,t.x_username,t.category,p.slug,p.event_slug
                FROM positions p INNER JOIN traders t ON p.wallet=t.wallet
                WHERE t.category=?
                  AND p.first_seen>=?
                  AND p.cur_price < 0.99
                  AND (p.end_date = '' OR p.end_date >= date('now'))
                ORDER BY p.first_seen DESC LIMIT 50
            """, (category, desde)).fetchall()
    return [dict(f) for f in filas]


def obtener_stats():
    with conectar() as conn:
        traders_total = conn.execute("SELECT COUNT(*) AS n FROM traders").fetchone()["n"]
        positions_total = conn.execute("SELECT COUNT(*) AS n FROM positions").fetchone()["n"]
        ultima_corrida = conn.execute("SELECT timestamp,category FROM runs ORDER BY id DESC LIMIT 1").fetchone()
        por_categoria = conn.execute("SELECT category,COUNT(*) AS n FROM traders GROUP BY category ORDER BY n DESC").fetchall()
    return {
        "traders_total": traders_total, "positions_total": positions_total,
        "ultima_corrida": dict(ultima_corrida) if ultima_corrida else None,
        "por_categoria": [dict(r) for r in por_categoria],
    }


def obtener_ultima_corrida_por_categoria(category):
    with conectar() as conn:
        fila = conn.execute("SELECT timestamp,traders_ok,positions_ok,nuevas FROM runs WHERE category=? ORDER BY id DESC LIMIT 1", (category,)).fetchone()
    return dict(fila) if fila else None
