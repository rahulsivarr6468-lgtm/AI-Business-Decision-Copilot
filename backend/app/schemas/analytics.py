"""Analytics response schemas."""
from pydantic import BaseModel

class KPISummary(BaseModel):
    total_revenue: float
    total_cost: float
    net_profit: float
    profit_margin_pct: float
