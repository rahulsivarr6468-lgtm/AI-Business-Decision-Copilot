"""Layer 7: Gemini AI Copilot — Conversational business intelligence powered by Gemini API."""
from typing import Dict, Any, Optional, List
import os


SYSTEM_PROMPT = """You are a Business Decision Copilot — an expert AI assistant that helps
executives, founders, and managers make smarter, data-driven business decisions.

You have access to the company's real business data including:
- Revenue, profit margins, cost breakdowns
- Product category and regional performance
- Month-over-month trends
- Revenue forecasts for the next 30-90 days

Your job is to:
1. Answer business questions clearly using the provided data context.
2. Identify problems, opportunities, and risks in the data.
3. Suggest actionable, prioritized recommendations.
4. Be concise and use business language (not technical jargon).

Always ground your answers in the actual numbers provided in the context.
Format key numbers clearly (e.g. ₹1.25M or ₹1.25Cr, +12.4%, -3 pp margin).
"""


class DecisionCopilotAgent:
    """Gemini-powered conversational business intelligence agent."""

    def __init__(self, api_key: Optional[str] = None):
        self._custom_api_key = api_key
        self._client = None

    def _get_client(self):
        from app.core.config import settings
        key = self._custom_api_key or settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")
        if not key or key == "YOUR_GEMINI_API_KEY_HERE":
            raise ValueError("GEMINI_API_KEY is not configured or is set to placeholder. Please set your actual key in .env.")

        if self._client is None or getattr(self, "_active_key", None) != key:
            try:
                from google import genai
                self._client = genai.Client(api_key=key)
                self._active_key = key
            except ImportError:
                raise ImportError("google-genai is required. Install with: pip install google-genai")
        return self._client

    def _build_context_prompt(self, business_context: Dict[str, Any]) -> str:
        """Converts business context dict into a rich readable prompt section."""
        lines = ["### Current Business Data Context\n"]
        summary = business_context.get("summary", {})
        if summary:
            lines.append(f"**Revenue:** ₹{summary.get('total_revenue', 0):,.0f}")
            lines.append(f"**Gross Profit:** ₹{summary.get('gross_profit', 0):,.0f}")
            lines.append(f"**Profit Margin:** {summary.get('profit_margin_pct', 0):.1f}%")
            lines.append(f"**Units Sold:** {summary.get('total_units_sold', 0):,}")
            lines.append(f"**Transactions:** {summary.get('total_transactions', 0):,}")

        categories = business_context.get("category_breakdown", [])
        if categories:
            lines.append("\n**Revenue by Category:**")
            for cat in categories[:5]:
                name = cat.get("category", "?")
                rev = cat.get("revenue", 0)
                share = cat.get("revenue_share_pct", 0)
                lines.append(f"  - {name}: ₹{rev:,.0f} ({share:.1f}% share)")

        regions = business_context.get("region_breakdown", [])
        if regions:
            lines.append("\n**Revenue by Region:**")
            for reg in regions[:5]:
                name = reg.get("region", "?")
                rev = reg.get("revenue", 0)
                share = reg.get("revenue_share_pct", 0)
                lines.append(f"  - {name}: ₹{rev:,.0f} ({share:.1f}% share)")

        forecast = business_context.get("forecast", [])
        if forecast:
            total_forecast = sum(f.get("predicted_revenue", 0) for f in forecast)
            lines.append(f"\n**30-Day Revenue Forecast:** ₹{total_forecast:,.0f}")

        trend = business_context.get("monthly_trend", [])
        if len(trend) >= 2:
            latest = trend[-1]
            prev = trend[-2]
            mom = latest.get("mom_growth_pct", 0)
            lines.append(f"\n**Last Month Revenue:** ₹{latest.get('revenue', 0):,.0f} (MoM: {mom:+.1f}%)")

        return "\n".join(lines)

    def chat(
        self,
        user_query: str,
        business_context: Optional[Dict[str, Any]] = None,
        history: Optional[List[Dict[str, str]]] = None,
    ) -> Dict[str, Any]:
        """Sends a business question to Gemini with full data context and returns a grounded response."""
        client = self._get_client()

        context_section = ""
        if business_context:
            context_section = self._build_context_prompt(business_context)

        full_prompt = f"""{SYSTEM_PROMPT}

{context_section}

### User Question
{user_query}

### Your Response (be concise, data-grounded, and actionable):"""

        import time
        from app.core.config import settings
        models_to_try = [
            settings.GEMINI_MODEL,
            "gemini-2.5-flash",
            "gemini-3.6-flash",
            "gemini-2.5-flash-lite",
            "gemini-1.5-flash",
            "gemini-1.5-pro",
        ]
        # Remove duplicates preserving order
        candidate_models = list(dict.fromkeys([m for m in models_to_try if m]))

        last_error = None
        answer = None
        for model_name in candidate_models:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=full_prompt,
                )
                if response and response.text:
                    answer = response.text.strip()
                    break
            except Exception as e:
                err_str = str(e)
                last_error = e
                # Fallback to next model if model not found, busy, high demand, or rate limited
                is_recoverable = any(code in err_str for code in ["404", "NOT_FOUND", "503", "UNAVAILABLE", "high demand", "429", "RESOURCE_EXHAUSTED"])
                if is_recoverable:
                    time.sleep(0.5)
                    continue
                else:
                    answer = f"Copilot error: {err_str}"
                    break

        if answer is None and last_error:
            answer = f"Copilot error: {str(last_error)}"

        return {
            "query": user_query,
            "answer": answer,
            "context_used": bool(business_context),
        }
