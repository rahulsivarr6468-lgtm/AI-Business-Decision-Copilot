"""Database Viewer Utility for AI Business Decision Copilot.
Usage:
    python view_db.py                         # View summary of all tables & datasets
    python view_db.py datasets                # View all datasets
    python view_db.py business_records        # View business records (sample)
    python view_db.py model_registry          # View trained models
    python view_db.py forecast_records        # View forecasts
    python view_db.py "SELECT * FROM datasets WHERE is_master = 1"  # Custom SQL
"""
import sys
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "backend" / "data" / "copilot.db"

def main():
    if not DB_PATH.exists():
        print(f"Database not found at {DB_PATH}")
        sys.exit(1)

    con = sqlite3.connect(str(DB_PATH))
    try:
        import pandas as pd
        has_pandas = True
    except ImportError:
        has_pandas = False

    args = sys.argv[1:]

    if not args:
        print("\n" + "=" * 60)
        print("  DATABASE SUMMARY: backend/data/copilot.db")
        print("=" * 60)

        # List tables
        cur = con.cursor()
        tables = cur.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;").fetchall()

        print("\n[TABLES & ROW COUNTS]")
        for (t,) in tables:
            cnt = cur.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
            print(f"  - {t:<22} : {cnt:>6} rows")

        print("\n[DATASETS]")
        query = "SELECT id, name, filename, row_count, min_date, max_date, is_master FROM datasets"
        if has_pandas:
            df = pd.read_sql_query(query, con)
            print(df.to_string(index=False))
        else:
            rows = cur.execute(query).fetchall()
            for r in rows:
                print("  ", r)

        print("\n" + "-" * 60)
        print("Commands to view specific data:")
        print("  python view_db.py datasets")
        print("  python view_db.py business_records")
        print("  python view_db.py model_registry")
        print("  python view_db.py forecast_records")
        print("  python view_db.py \"SELECT date, revenue, units, category FROM business_records LIMIT 10\"")
        print("=" * 60 + "\n")
        return

    first_arg = args[0]
    limit = 15

    # Check if first arg is an explicit SQL query
    if first_arg.strip().upper().startswith(("SELECT", "PRAGMA", "EXPLAIN")):
        sql = " ".join(args)
    else:
        # Table name passed
        table_name = first_arg
        # Check if optional limit was passed
        if len(args) > 1 and args[1].isdigit():
            limit = int(args[1])
        sql = f"SELECT * FROM {table_name} LIMIT {limit}"

    print(f"\n[QUERY] {sql}\n")
    if has_pandas:
        df = pd.read_sql_query(sql, con)
        if df.empty:
            print("No records found.")
        else:
            print(df.to_string(index=False))
    else:
        cur = con.cursor()
        cur.execute(sql)
        cols = [d[0] for d in cur.description] if cur.description else []
        print(" | ".join(cols))
        print("-" * 60)
        for row in cur.fetchall():
            print(" | ".join(str(c) for c in row))
    print()

if __name__ == "__main__":
    main()
