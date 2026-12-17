"""Database extraction connector supporting SQLite, PostgreSQL, and MySQL using SQLAlchemy."""
from typing import Optional, List, Dict, Any
import pandas as pd
from sqlalchemy import create_engine, inspect, text


class DatabaseConnector:
    """Extracts tables or custom SQL queries directly into pandas DataFrames."""

    def __init__(self, connection_url: str):
        self.connection_url = connection_url
        self.engine = create_engine(connection_url)

    def test_connection(self) -> bool:
        """Tests if the database connection can be established."""
        try:
            with self.engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            return True
        except Exception:
            return False

    def list_tables(self) -> List[str]:
        """Returns list of accessible tables in the database."""
        inspector = inspect(self.engine)
        return inspector.get_table_names()

    def fetch_table(self, table_name: str, limit: Optional[int] = None) -> pd.DataFrame:
        """Pulls a table's records into a DataFrame."""
        query = f"SELECT * FROM {table_name}"
        if limit:
            query += f" LIMIT {limit}"
        return pd.read_sql(query, self.engine)

    def execute_query(self, sql_query: str) -> pd.DataFrame:
        """Executes custom analytical SQL queries."""
        return pd.read_sql(sql_query, self.engine)
