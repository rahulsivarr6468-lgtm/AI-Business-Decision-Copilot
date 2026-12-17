"""Fast Mode Query Engine — Sub-millisecond local analytics and ML query matcher without external API calls."""
import time
import re
from pathlib import Path
from typing import Dict, Any, Optional, List
import pandas as pd

from app.modules.analytics.kpi_calculator import AnalyticsEngine
from app.modules.prediction.forecaster_xgboost import XGBoostForecaster
from app.modules.decision.recommender import DecisionRecommender
from app.core.config import settings

_forecaster = XGBoostForecaster()

MONTH_MAP = {
    "january": 1, "jan": 1,
    "february": 2, "feb": 2,
    "march": 3, "mar": 3,
    "april": 4, "apr": 4,
    "may": 5,
    "june": 6, "jun": 6,
    "july": 7, "jul": 7,
    "august": 8, "aug": 8,
    "september": 9, "sep": 9, "sept": 9,
    "october": 10, "oct": 10,
    "november": 11, "nov": 11,
    "december": 12, "dec": 12,
}


def fmt_inr(n: float) -> str:
    """Formats numbers into Indian numbering format (Crores, Lakhs, Thousands)."""
    if abs(n) >= 1e7:
        return f"₹{(n / 1e7):.2f} Cr"
    elif abs(n) >= 1e5:
        return f"₹{(n / 1e5):.2f} Lakhs"
    elif abs(n) >= 1000:
        return f"₹{(n / 1000):.1f}K"
    else:
        return f"₹{n:,.2f}"


class FastQueryEngine:
    """Answers business questions locally and instantaneously from pre-computed metrics and models."""

    @classmethod
    def _extract_dates(cls, query: str) -> List[pd.Timestamp]:
        """Extracts standard numeric dates like 17-08-2026, 17/08/2026, 2026-08-17 from text."""
        raw_matches = re.findall(r'\b(\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{1,2}[-./]\d{1,2}[-./]\d{2,4})\b', query)
        parsed = []
        for m in raw_matches:
            try:
                dt = pd.to_datetime(m, dayfirst=True)
                parsed.append(dt)
            except Exception:
                try:
                    dt = pd.to_datetime(m)
                    parsed.append(dt)
                except Exception:
                    pass
        return parsed

    @classmethod
    def _extract_named_month(cls, query: str, default_year: int = 2026) -> Optional[Dict[str, int]]:
        """Matches 'august 2026', 'revenue in sep', etc."""
        month_names_regex = "|".join(MONTH_MAP.keys())
        match = re.search(rf'\b({month_names_regex})\s*(\d{{4}})?\b', query)
        if match:
            m_str = match.group(1).lower()
            m_num = MONTH_MAP.get(m_str)
            y_str = match.group(2)
            year = int(y_str) if y_str else default_year
            return {"month": m_num, "year": year, "name": m_str.capitalize()}
        return None

    @classmethod
    def answer_query(cls, query: str, dataset_id: str = "sample_sales") -> Dict[str, Any]:
        start_time = time.perf_counter()
        q = query.lower().strip()

        try:
            df = AnalyticsEngine.load_dataset_df(dataset_id)
        except FileNotFoundError:
            return {
                "query": query,
                "mode": "fast",
                "engine": "Local Fast Engine (Offline)",
                "response_time_ms": round((time.perf_counter() - start_time) * 1000, 2),
                "answer": f"⚠️ Dataset '{dataset_id}' not found. Please upload data first.",
            }

        report = AnalyticsEngine.full_analytics_report(df)
        summary = report.get("summary", {})
        categories = report.get("category_breakdown", [])
        regions = report.get("region_breakdown", [])
        trends = report.get("monthly_trend", [])
        latest_trend = trends[-1] if trends else {}

        # Date range of entire dataset
        date_range_str = ""
        min_d = None
        max_d = None
        if "date" in df.columns and not df["date"].empty:
            df["date"] = pd.to_datetime(df["date"])
            min_d = df["date"].min()
            max_d = df["date"].max()
            date_range_str = f" ({min_d.strftime('%d.%m.%Y')} to {max_d.strftime('%d.%m.%Y')})"

        # 0. Detect Prediction Intent
        prediction_keywords = ["approx", "approximate", "estimate", "estimated", "predict", "prediction", "expected", "forecast", "future", "likely"]
        is_prediction = any(k in q for k in prediction_keywords)

        target_metric = "revenue"
        if any(k in q for k in ["profit", "margin", "gross profit"]):
            target_metric = "profit"
        elif any(k in q for k in ["units", "quantity", "volume"]):
            target_metric = "units"

        # -------------------------------------------------------------
        # 1. Prediction / Forecast queries (explicitly requested)
        # -------------------------------------------------------------
        if is_prediction:
            target_dates = cls._extract_dates(q)
            target_month = cls._extract_named_month(q, default_year=max_d.year if max_d else 2026)

            try:
                model_name = f"xgboost_{target_metric}.pkl"
                _forecaster.target_col = target_metric
                loaded = _forecaster.load(settings.MODEL_ARTIFACTS_DIR, name=model_name)
                if not loaded:
                    _forecaster.train(df, target_col=target_metric)
                    _forecaster.save(settings.MODEL_ARTIFACTS_DIR, name=model_name)

                horizon = 30
                if target_dates:
                    target_date = target_dates[0]
                    if max_d and target_date > max_d:
                        horizon = max(30, (target_date - max_d).days + 5)
                        forecast = _forecaster.forecast(df, horizon_days=horizon)
                    elif max_d and target_date <= max_d:
                        # Predicting a past date where no exact record was found
                        df_past = df[df["date"] < target_date]
                        if not df_past.empty:
                            last_d = df_past["date"].max()
                            horizon = (target_date - last_d).days
                            forecast = _forecaster.forecast(df_past, horizon_days=horizon)
                        else:
                            forecast = []
                else:
                    forecast = _forecaster.forecast(df, horizon_days=horizon)

                if target_dates:
                    target_date = target_dates[0]
                    target_str = target_date.strftime("%Y-%m-%d")
                    match_f = next((f for f in forecast if f["date"] == target_str), None)
                    if match_f:
                        pred_val = match_f.get(f"predicted_{target_metric}", match_f.get("predicted_revenue", 0))
                        answer = (
                            f"\u26A1 **Estimated {target_metric.capitalize()} for {target_date.strftime('%d-%m-%Y')}**\n\n"
                            f"Based on the trained ML model and historical business data:\n\n"
                            f"- **Estimated {target_metric.capitalize()}:** {fmt_inr(pred_val) if target_metric != 'units' else f'{int(pred_val):,} units'}\n\n"
                            f"\U0001F4A1 *This is a model-based prediction, not an actual recorded transaction.*"
                        )
                    else:
                        answer = f"\u26A0\uFE0F Could not generate prediction for {target_date.strftime('%d-%m-%Y')}."

                elif target_month:
                    m_num = target_month["month"]
                    m_year = target_month["year"]
                    month_preds = [f for f in forecast if pd.to_datetime(f["date"]).month == m_num and pd.to_datetime(f["date"]).year == m_year]
                    if month_preds:
                        total_pred = sum(f.get(f"predicted_{target_metric}", f.get("predicted_revenue", 0)) for f in month_preds)
                        answer = (
                            f"\u26A1 **Estimated {target_metric.capitalize()} for {target_month['name'].capitalize()} {m_year}**\n\n"
                            f"- **Projected {target_metric.capitalize()}:** {fmt_inr(total_pred) if target_metric != 'units' else f'{int(total_pred):,} units'}\n\n"
                            f"\U0001F4A1 *This is a model-based prediction, not an actual recorded transaction.*"
                        )
                    else:
                        answer = f"\u26A0\uFE0F Could not generate prediction for {target_month['name'].capitalize()} {m_year}."

                else:
                    total_pred = sum(f.get(f"predicted_{target_metric}", f.get("predicted_revenue", 0)) for f in forecast[:30])
                    daily_avg = total_pred / 30.0 if forecast else 0
                    answer = (
                        f"\U0001F4C8 **{target_metric.capitalize()} Forecast (Next 30 Days)**\n\n"
                        f"- **Projected 30-Day {target_metric.capitalize()}:** {fmt_inr(total_pred) if target_metric != 'units' else f'{int(total_pred):,} units'}\n"
                        f"- **Estimated Daily Average:** {fmt_inr(daily_avg) if target_metric != 'units' else f'{int(daily_avg):,} units'}\n"
                        f"- **Forecast Model:** XGBoost Trained on Historical & Lag Features\n\n"
                        f"\U0001F4A1 *Forecast indicates sustained {target_metric} velocity based on your latest seasonal and lag patterns.*"
                    )
            except Exception as e:
                answer = f"Forecast computation error: {str(e)}"

        # -------------------------------------------------------------
        # -------------------------------------------------------------
# 1b. Restock Recommendation queries
elif any(k in q for k in ["restock", "reorder", "replenish", "stock", "inventory"]):
    if "product" not in df.columns:
        answer = "Unable to compute restock: 'product' column missing in dataset."
    else:
        # latest inventory per product (if inventory_level column exists)
        if "inventory_level" in df.columns:
            inv_df = df.loc[df.groupby('product')['date'].idxmax()][['product', 'inventory_level']]
        else:
            inv_df = pd.DataFrame(columns=['product', 'inventory_level'])
        # total units sold per product (assumes 'units' column)
        total_units = df.groupby('product')['units'].sum()
        days = (df['date'].max() - df['date'].min()).days + 1
        daily_avg = total_units / days
        forecast_30d = daily_avg * 30
        safety_stock = forecast_30d * 0.1  # 10% safety
        restock_df = pd.DataFrame({
            'product': total_units.index,
            'current_stock': inv_df.set_index('product')['inventory_level'].reindex(total_units.index).fillna(0),
            'forecast': forecast_30d,
            'safety': safety_stock,
        })
        restock_df['recommended'] = (restock_df['forecast'] + restock_df['safety'] - restock_df['current_stock']).clip(lower=0).round()
        table = "**Next‑Month Restock Recommendations**\n| Product | Current Stock | Forecasted Demand | Safety Stock | Recommended Restock |\n|---|---|---|---|---|\n"
        for _, row in restock_df.iterrows():
            table += f"| {row['product']} | {int(row['current_stock'])} | {int(row['forecast'])} | {int(row['safety'])} | {int(row['recommended'])} |\n"
        answer = table + "\n*Forecast assumes average daily sales over the historic period and a 10% safety buffer.*"
# -------------------------------------------------------------
restock_keywords = ["restock", "reorder", "replenish", "stock", "inventory"]
if any(k in q for k in restock_keywords):
    if "product" not in df.columns:
        answer = "Unable to compute restock: 'product' column missing in dataset."
    else:
        # latest inventory per product (assumes inventory_level column exists)
        if "inventory_level" in df.columns:
            inv_df = df.loc[df.groupby('product')['date'].idxmax()][['product', 'inventory_level']]
        else:
            inv_df = pd.DataFrame(columns=['product', 'inventory_level'])
        # total units sold per product
        total_units = df.groupby('product')['units'].sum()
        # compute daily average demand
        days = (df['date'].max() - df['date'].min()).days + 1
        daily_avg = total_units / days
        forecast_30d = daily_avg * 30
        safety_stock = forecast_30d * 0.1  # 10% safety
        # merge inventory
        restock_df = pd.DataFrame({
            'product': total_units.index,
            'current_stock': inv_df.set_index('product')['inventory_level'].reindex(total_units.index).fillna(0),
            'forecast': forecast_30d,
            'safety': safety_stock,
        })
        restock_df['recommended'] = (restock_df['forecast'] + restock_df['safety'] - restock_df['current_stock']).clip(lower=0).round()
        # build markdown table
        table = "**Next‑Month Restock Recommendations**\n| Product | Current Stock | Forecasted Demand | Safety Stock | Recommended Restock |\n|---|---|---|---|---|\n"
        for _, row in restock_df.iterrows():
            table += f"| {row['product']} | {int(row['current_stock'])} | {int(row['forecast'])} | {int(row['safety'])} | {int(row['recommended'])} |\n"
        answer = table + "\n*Forecast assumes average daily sales over the historic period and a 10% safety buffer.*"
# 1b. Training Status Query
        # -------------------------------------------------------------
        # 1. Training Status Query
        # "how can i know the data are trained or not", "is data trained"
        # -------------------------------------------------------------
        elif any(k in q for k in ["trained", "is data trained", "model trained", "training status", "how to know"]):
            model_loaded = _forecaster.load(settings.MODEL_ARTIFACTS_DIR)
            status_badge = "✅ **TRAINED & ACTIVE**" if model_loaded else "⏳ Ready to Train"
            answer = (
                f"🤖 **Model & Training Status**\n\n"
                f"• **Status:** {status_badge}\n"
                f"• **Active Master Dataset:** `{dataset_id}` ({len(df):,} verified records)\n"
                f"• **Trained Date Range:** {min_d.strftime('%d.%m.%Y') if min_d else 'N/A'} to {max_d.strftime('%d.%m.%Y') if max_d else 'N/A'}\n"
                f"• **Model Architecture:** XGBoost Regression Engine with 9 lag and cyclical features\n"
                f"• **Artifact Location:** `backend/data/models/xgboost_revenue.pkl`\n\n"
                f"💡 *When you upload a new batch (like 17.08.2026 to 17.09.2026) and click 'Train & Merge Data', "
                f"the new records merge into this dataset and retrain the model immediately.*"
            )

        # -------------------------------------------------------------
        # 2. Specific Single Date or Date-Range Queries
        # e.g. "give me the revenue of 17-08-2026", "revenue on 17/08/2026", "17.08.2026"
        # -------------------------------------------------------------
        elif len(cls._extract_dates(q)) > 0:
            extracted_dates = cls._extract_dates(q)

            # Case A: Date range query (2 dates provided)
            if len(extracted_dates) >= 2:
                d_start = min(extracted_dates[0], extracted_dates[1])
                d_end = max(extracted_dates[0], extracted_dates[1])
                mask = (df["date"] >= d_start) & (df["date"] <= d_end)
                df_slice = df[mask]

                if df_slice.empty:
                    answer = (
                        f"⚠️ **No records found between {d_start.strftime('%d.%m.%Y')} and {d_end.strftime('%d.%m.%Y')}**.\n"
                        f"The trained dataset covers {min_d.strftime('%d.%m.%Y')} to {max_d.strftime('%d.%m.%Y')}."
                    )
                else:
                    range_rev = float(df_slice["revenue"].sum()) if "revenue" in df_slice.columns else 0.0
                    range_cost = float(df_slice["cost"].sum()) if "cost" in df_slice.columns else 0.0
                    range_profit = range_rev - range_cost
                    range_margin = round((range_profit / range_rev * 100), 2) if range_rev > 0 else 0.0
                    answer = (
                        f"📅 **Revenue for Period: {d_start.strftime('%d.%m.%Y')} to {d_end.strftime('%d.%m.%Y')}**\n\n"
                        f"• **Total Period Revenue:** {fmt_inr(range_rev)}\n"
                        f"• **Gross Profit:** {fmt_inr(range_profit)} ({range_margin}% Margin)\n"
                        f"• **Total Orders in Period:** {len(df_slice):,} transactions\n"
                        f"• **Daily Average Revenue:** {fmt_inr(range_rev / max(1, (d_end - d_start).days + 1))}\n\n"
                        f"💡 *Extracted from your trained dataset.*"
                    )

            # Case B: Single specific date query (e.g. 17-08-2026)
            else:
                target_date = extracted_dates[0]
                target_str = target_date.strftime("%Y-%m-%d")
                mask = df["date"].dt.strftime("%Y-%m-%d") == target_str
                df_day = df[mask]

                if not df_day.empty:
                    day_rev = float(df_day["revenue"].sum()) if "revenue" in df_day.columns else 0.0
                    day_cost = float(df_day["cost"].sum()) if "cost" in df_day.columns else 0.0
                    day_profit = day_rev - day_cost
                    day_margin = round((day_profit / day_rev * 100), 1) if day_rev > 0 else 0.0
                    day_orders = len(df_day)
                    day_units = int(df_day["units"].sum()) if "units" in df_day.columns else 0

                    reg_detail = ""
                    if "region" in df_day.columns and "revenue" in df_day.columns:
                        by_reg = df_day.groupby("region")["revenue"].sum().reset_index()
                        reg_detail = "• **Regional Breakdown:** " + ", ".join(f"{r['region']}: {fmt_inr(r['revenue'])}" for _, r in by_reg.iterrows()) + "\n"

                    answer = (
                        f"📅 **Revenue on {target_date.strftime('%d-%m-%Y')} ({target_date.strftime('%A')})**\n\n"
                        f"• **Day Revenue:** {fmt_inr(day_rev)}\n"
                        f"• **Gross Profit:** {fmt_inr(day_profit)} ({day_margin}% Margin)\n"
                        f"• **Transactions / Orders:** {day_orders:,} orders\n"
                        f"• **Units Sold:** {day_units:,} units\n"
                        f"{reg_detail}\n"
                        f"💡 *Data verified from trained dataset records.*"
                    )
                else:
                    # Check if target date is in the future (check forecast)
                    if max_d and target_date > max_d:
                        try:
                            _forecaster.load(settings.MODEL_ARTIFACTS_DIR)
                            days_diff = (target_date - max_d).days
                            forecast = _forecaster.forecast(df, horizon_days=max(30, days_diff + 5))
                            match_f = next((f for f in forecast if f["date"] == target_str), None)
                            if match_f:
                                answer = (
                                    f"🔮 **Predicted Future Revenue for {target_date.strftime('%d-%m-%Y')}**\n\n"
                                    f"• **Forecasted Revenue:** {fmt_inr(match_f['predicted_revenue'])}\n"
                                    f"• **Model:** XGBoost Forecast Engine\n"
                                    f"• **Status:** Future projection beyond historical data"
                                )
                            else:
                                answer = (
                                    f"⚠️ Date **{target_date.strftime('%d-%m-%Y')}** is beyond the current 90-day forecast horizon. "
                                    f"Historical data ends at {max_d.strftime('%d.%m.%Y')}."
                                )
                        except Exception:
                            answer = f"⚠️ No records found for date {target_date.strftime('%d-%m-%Y')}."
                    else:
                        answer = (
                            f"⚠️ **No transactions recorded on {target_date.strftime('%d-%m-%Y')}**.\n\n"
                            f"The current trained dataset has records between **{min_d.strftime('%d.%m.%Y')}** and **{max_d.strftime('%d.%m.%Y')}**."
                        )

        # -------------------------------------------------------------
        # 3. Named Month Queries
        # e.g. "revenue in august 2026", "september revenue"
        # -------------------------------------------------------------
        elif cls._extract_named_month(q, default_year=max_d.year if max_d else 2026) is not None:
            m_info = cls._extract_named_month(q, default_year=max_d.year if max_d else 2026)
            m_num = m_info["month"]
            m_year = m_info["year"]
            m_name = m_info["name"]

            mask = (df["date"].dt.month == m_num) & (df["date"].dt.year == m_year)
            df_month = df[mask]

            if not df_month.empty:
                m_rev = float(df_month["revenue"].sum()) if "revenue" in df_month.columns else 0.0
                m_cost = float(df_month["cost"].sum()) if "cost" in df_month.columns else 0.0
                m_profit = m_rev - m_cost
                m_margin = round((m_profit / m_rev * 100), 1) if m_rev > 0 else 0.0
                answer = (
                    f"📅 **Revenue for {m_name} {m_year}**\n\n"
                    f"• **Month Revenue:** {fmt_inr(m_rev)}\n"
                    f"• **Gross Profit:** {fmt_inr(m_profit)} ({m_margin}% Margin)\n"
                    f"• **Total Transactions:** {len(df_month):,} orders\n"
                    f"• **Daily Average:** {fmt_inr(m_rev / max(1, len(df_month['date'].dt.date.unique())))}\n\n"
                    f"💡 *Extracted from trained data.*"
                )
            else:
                answer = f"⚠️ No records found for {m_name} {m_year} in the trained dataset."

        # -------------------------------------------------------------
        # 4. General Revenue / Sales queries
        # -------------------------------------------------------------
        elif any(k in q for k in ["revenue", "sales", "turnover", "income", "how much made"]):
            tot_rev = summary.get("total_revenue", 0)
            orders = summary.get("total_transactions", 0)
            recent_rev = latest_trend.get("revenue", 0)
            mom_growth = latest_trend.get("mom_growth_pct", 0)
            answer = (
                f"💰 **Revenue Analysis{date_range_str}**\n\n"
                f"• **Total Lifetime Revenue:** {fmt_inr(tot_rev)}\n"
                f"• **Recent Month Revenue:** {fmt_inr(recent_rev)} ({mom_growth:+.1f}% MoM)\n"
                f"• **Total Transactions:** {orders:,} orders\n"
                f"• **Average Order Value:** {fmt_inr(tot_rev / orders) if orders else 'N/A'}\n\n"
                f"💡 *Revenue is tracked directly from your verified uploaded data records.*"
            )

        # -------------------------------------------------------------
        # 5. Profit / Margin queries
        # -------------------------------------------------------------
        elif any(k in q for k in ["profit", "margin", "gross profit", "net profit", "earnings"]):
            profit = summary.get("gross_profit", 0)
            margin = summary.get("profit_margin_pct", 0)
            cost = summary.get("total_cost", 0)
            answer = (
                f"📊 **Profitability Overview{date_range_str}**\n\n"
                f"• **Gross Profit:** {fmt_inr(profit)}\n"
                f"• **Profit Margin:** {margin}%\n"
                f"• **Operating Expenses / COGS:** {fmt_inr(cost)}\n"
                f"• **Cost-to-Revenue Ratio:** {round(cost / summary.get('total_revenue', 1) * 100, 1)}%\n\n"
                f"💡 *Healthy benchmark margins typically range between 35% and 50%.*"
            )

        # -------------------------------------------------------------
        # 6. Category / Product queries
        # -------------------------------------------------------------
        elif any(k in q for k in ["category", "product", "best selling", "top item", "offerings"]):
            if categories:
                top_cat = categories[0]
                answer = (
                    f"📦 **Product Category Performance**\n\n"
                    f"• **Top Category:** {top_cat.get('category')} with {fmt_inr(top_cat.get('revenue', 0))} "
                    f"({top_cat.get('revenue_share_pct', 0)}% of total sales)\n\n"
                    f"**Breakdown by Product Line:**\n"
                )
                for cat in categories[:4]:
                    answer += f"  - **{cat.get('category')}**: {fmt_inr(cat.get('revenue', 0))} ({cat.get('revenue_share_pct', 0)}% share)\n"
            else:
                answer = "No category data found in the processed dataset."

        # -------------------------------------------------------------
        # 7. Region / Geography queries
        # -------------------------------------------------------------
        elif any(k in q for k in ["region", "location", "territory", "geography", "country", "area"]):
            if regions:
                top_reg = regions[0]
                answer = (
                    f"🌍 **Regional Distribution**\n\n"
                    f"• **Leading Territory:** {top_reg.get('region')} ({fmt_inr(top_reg.get('revenue', 0))}, "
                    f"{top_reg.get('revenue_share_pct', 0)}% share)\n\n"
                    f"**Territory Breakdown:**\n"
                )
                for reg in regions[:4]:
                    answer += f"  - **{reg.get('region')}**: {fmt_inr(reg.get('revenue', 0))} ({reg.get('revenue_share_pct', 0)}% share)\n"
            else:
                answer = "No regional data found in the processed dataset."

        # -------------------------------------------------------------
        # 8. Recommendation / Strategy queries
        # -------------------------------------------------------------
        elif any(k in q for k in ["recommend", "what should", "action", "do next", "strategy"]):
            recs = DecisionRecommender.generate_recommendations(summary, categories, regions)
            answer = "🎯 **Priority Decision Recommendations:**\n\n"
            for idx, r in enumerate(recs[:3], 1):
                answer += f"{idx}. **{r['title']}** [{r['priority']} Priority]\n   Impact: {r['expected_impact']}\n\n"

        # -------------------------------------------------------------
        # 9. Fallback General Snapshot
        # -------------------------------------------------------------
        else:
            tot_rev = summary.get("total_revenue", 0)
            profit = summary.get("gross_profit", 0)
            margin = summary.get("profit_margin_pct", 0)
            top_cat_name = categories[0].get("category", "N/A") if categories else "N/A"
            answer = (
                f"⚡ **Business Snapshot{date_range_str}**\n\n"
                f"• **Revenue:** {fmt_inr(tot_rev)}\n"
                f"• **Gross Profit:** {fmt_inr(profit)} ({margin}% Margin)\n"
                f"• **Top Category:** {top_cat_name}\n"
                f"• **Total Transactions:** {summary.get('total_transactions', 0):,} orders\n\n"
                f"Ask me specific questions like: *'Give me the revenue of 17-08-2026'*, *'Is the data trained?'*, *'Revenue in August'*, or *'What is the forecast?'*."
            )

        elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)
        return {
            "query": query,
            "mode": "fast",
            "engine": "Local Fast Analytics & ML Engine (Offline)",
            "response_time_ms": elapsed_ms,
            "answer": answer,
            "summary": summary,
        }
