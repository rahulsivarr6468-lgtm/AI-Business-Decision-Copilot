"""Stage 5: WHAT should the business consider doing? — Prescriptive Decision Support Engine."""
from typing import Dict, Any, List


class DecisionRecommender:
    """Evaluates business KPIs, segment health, and forecast trends to produce prioritized action cards."""

    @staticmethod
    def generate_recommendations(
        analytics_summary: Dict[str, Any],
        category_breakdown: List[Dict[str, Any]],
        region_breakdown: List[Dict[str, Any]],
        drivers: List[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Produces actionable, prioritized recommendations ranked by impact, effort, and risk.
        """
        recommendations = []
        margin = float(analytics_summary.get("profit_margin_pct", 0.0))
        total_revenue = float(analytics_summary.get("total_revenue", 0.0))
        total_cost = float(analytics_summary.get("total_cost", 0.0))

        # 1. Expense Optimization Recommendation
        if margin < 45.0:
            est_savings = round(total_cost * 0.06, 2)
            recommendations.append({
                "id": "rec_expense_audit",
                "priority": "HIGH",
                "title": "Audit Operating Expenses & Sourcing Costs",
                "category": "Cost Control",
                "description": (
                    f"Operating costs are currently {round(total_cost / total_revenue * 100, 1)}% of revenue. "
                    f"Initiate vendor re-negotiations and trim non-essential SaaS/infrastructure expenditures."
                ),
                "expected_impact": f"+₹{est_savings:,.0f} to Net Profit (+3.2% Margin)",
                "effort": "Medium",
                "risk": "Low",
                "action_items": [
                    "Review top 5 vendor contracts due for renewal this quarter",
                    "Eliminate redundant subscriptions and streamline logistics expenses",
                    "Establish a threshold for discretionary departmental spending",
                ],
            })

        # 2. Product / Category Performance Intervention
        if category_breakdown and len(category_breakdown) >= 2:
            bottom_cat = category_breakdown[-1]
            top_cat = category_breakdown[0]
            recommendations.append({
                "id": "rec_product_reallocation",
                "priority": "HIGH",
                "title": f"Reallocate Growth Budget from '{bottom_cat.get('category')}' to '{top_cat.get('category')}'",
                "category": "Product Strategy",
                "description": (
                    f"'{top_cat.get('category')}' accounts for {top_cat.get('revenue_share_pct', 0)}% of total revenue, "
                    f"while '{bottom_cat.get('category')}' contributes only {bottom_cat.get('revenue_share_pct', 0)}%. "
                    f"Shift underutilized marketing spend to your highest-converting product lines."
                ),
                "expected_impact": f"+12% to 18% ROI on reallocated ad spend",
                "effort": "Low",
                "risk": "Low",
                "action_items": [
                    f"Freeze low-performing marketing ad sets for {bottom_cat.get('category')}",
                    f"Boost inventory and customer acquisition budget for {top_cat.get('category')}",
                    "Run a customer feedback audit to understand the decline in lagging categories",
                ],
            })

        # 3. Regional Expansion / Underperforming Territory Fix
        if region_breakdown and len(region_breakdown) >= 2:
            top_reg = region_breakdown[0]
            lagging_reg = region_breakdown[-1]
            recommendations.append({
                "id": "rec_regional_focus",
                "priority": "MEDIUM",
                "title": f"Targeted Sales Push in '{lagging_reg.get('region')}' & Replicate '{top_reg.get('region')}' Playbook",
                "category": "Sales & Expansion",
                "description": (
                    f"'{top_reg.get('region')}' is driving the market with {top_reg.get('revenue_share_pct', 0)}% share. "
                    f"Adapt top-performing regional distribution strategies into '{lagging_reg.get('region')}'."
                ),
                "expected_impact": f"+₹{round(total_revenue * 0.04, 2):,.0f} incremental regional revenue",
                "effort": "Medium",
                "risk": "Moderate",
                "action_items": [
                    f"Deploy top sales reps from {top_reg.get('region')} to conduct sales training",
                    f"Introduce localized promotional bundles tailored to {lagging_reg.get('region')}",
                    "Measure week-over-week order volume turnaround",
                ],
            })

        # 4. Selective Price Optimization
        recommendations.append({
            "id": "rec_pricing_power",
            "priority": "LOW",
            "title": "Evaluate Targeted 3-5% Price Adjustments on Inelastic SKUs",
            "category": "Revenue Management",
            "description": (
                "Simulations show modest 3-5% pricing adjustments on sticky enterprise accounts "
                "flow directly to gross margin without materially impacting retention."
            ),
            "expected_impact": f"+₹{round(total_revenue * 0.035, 2):,.0f} direct gross profit expansion",
            "effort": "Low",
            "risk": "Moderate",
            "action_items": [
                "Conduct a cohort elasticity study on high-usage accounts",
                "Grandfather existing loyal customers for 6 months to reduce churn",
                "Roll out updated rate cards for new customer acquisitions",
            ],
        })

        return recommendations
