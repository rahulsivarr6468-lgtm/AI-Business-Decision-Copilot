"""Stage 4: WHAT IF Simulator — Scenario simulation engine for decision intelligence."""
from typing import Dict, Any, List
import pandas as pd
import numpy as np


class WhatIfSimulator:
    """Simulates changes in business levers (Expenses, Pricing, Volume) on Revenue, Profit, and Margins."""

    @staticmethod
    def simulate_scenario(
        baseline_summary: Dict[str, Any],
        expense_change_pct: float = 0.0,
        price_change_pct: float = 0.0,
        volume_change_pct: float = 0.0,
    ) -> Dict[str, Any]:
        """
        Calculates impact of scenario levers on baseline metrics.
        Levers:
          - expense_change_pct: e.g. +10.0 for 10% increase in expenses/COGS
          - price_change_pct: e.g. +5.0 for 5% increase in pricing
          - volume_change_pct: e.g. -3.0 for 3% drop in sales volume
        """
        base_revenue = float(baseline_summary.get("total_revenue", 0.0))
        base_cost = float(baseline_summary.get("total_cost", 0.0))
        base_profit = float(baseline_summary.get("gross_profit", base_revenue - base_cost))
        base_margin = float(baseline_summary.get("profit_margin_pct", 0.0))

        # 1. Volume multiplier affects both baseline revenue and direct baseline variable cost
        vol_mult = 1.0 + (volume_change_pct / 100.0)

        # 2. Price change affects revenue directly on the adjusted volume
        price_mult = 1.0 + (price_change_pct / 100.0)

        simulated_revenue = base_revenue * vol_mult * price_mult

        # 3. Expense change multiplier affects cost
        cost_mult = 1.0 + (expense_change_pct / 100.0)
        simulated_cost = base_cost * vol_mult * cost_mult

        simulated_profit = simulated_revenue - simulated_cost
        simulated_margin = round((simulated_profit / simulated_revenue * 100.0), 2) if simulated_revenue > 0 else 0.0

        revenue_delta = simulated_revenue - base_revenue
        profit_delta = simulated_profit - base_profit
        margin_delta_pp = simulated_margin - base_margin

        return {
            "baseline": {
                "revenue": round(base_revenue, 2),
                "cost": round(base_cost, 2),
                "profit": round(base_profit, 2),
                "margin_pct": round(base_margin, 2),
            },
            "simulated": {
                "revenue": round(simulated_revenue, 2),
                "cost": round(simulated_cost, 2),
                "profit": round(simulated_profit, 2),
                "margin_pct": simulated_margin,
            },
            "delta": {
                "revenue_delta": round(revenue_delta, 2),
                "revenue_delta_pct": round((revenue_delta / base_revenue * 100.0), 2) if base_revenue > 0 else 0.0,
                "profit_delta": round(profit_delta, 2),
                "profit_delta_pct": round((profit_delta / abs(base_profit) * 100.0), 2) if base_profit != 0 else 0.0,
                "margin_delta_pp": round(margin_delta_pp, 2),
            },
            "parameters": {
                "expense_change_pct": expense_change_pct,
                "price_change_pct": price_change_pct,
                "volume_change_pct": volume_change_pct,
            },
            "executive_summary": (
                f"Under this scenario, expenses shift by {expense_change_pct:+.1f}%, prices by {price_change_pct:+.1f}%, "
                f"and volume by {volume_change_pct:+.1f}%. Result: Revenue shifts by ₹{revenue_delta:,.0f} "
                f"and Gross Profit shifts by ₹{profit_delta:,.0f} (Margin: {simulated_margin:.1f}%)."
            ),
        }
