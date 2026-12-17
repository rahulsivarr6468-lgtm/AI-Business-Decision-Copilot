# -*- coding: utf-8 -*-
import re

def update_fast_query():
    with open(r'c:\Users\RAHUL S\Documents\Project\backend\app\modules\copilot\fast_query.py', 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Add prediction extraction at the top of answer_query

    insertion_point = content.find('        # -------------------------------------------------------------\n        # 1. Training Status Query')
    if insertion_point == -1:
        print('Could not find insertion point')
        return

    new_logic = '''        # 0. Detect Prediction Intent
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

                if target_dates:
                    target_date = target_dates[0]
                    target_str = target_date.strftime("%Y-%m-%d")
                    match_f = next((f for f in forecast if f["date"] == target_str), None)
                    if match_f:
                        pred_val = match_f.get(f"predicted_{target_metric}", match_f.get("predicted_revenue", 0))
                        answer = (
                            f"\\u26A1 **Estimated {target_metric.capitalize()} for {target_date.strftime('%d-%m-%Y')}**\\n\\n"
                            f"Based on the trained ML model and historical business data:\\n\\n"
                            f"- **Estimated {target_metric.capitalize()}:** {fmt_inr(pred_val) if target_metric != 'units' else f'{int(pred_val):,} units'}\\n\\n"
                            f"\\U0001F4A1 *This is a model-based prediction, not an actual recorded transaction.*"
                        )
                    else:
                        answer = f"\\u26A0\\uFE0F Could not generate prediction for {target_date.strftime('%d-%m-%Y')}."

                elif target_month:
                    m_num = target_month["month"]
                    m_year = target_month["year"]
                    month_preds = [f for f in forecast if pd.to_datetime(f["date"]).month == m_num and pd.to_datetime(f["date"]).year == m_year]
                    if month_preds:
                        total_pred = sum(f.get(f"predicted_{target_metric}", f.get("predicted_revenue", 0)) for f in month_preds)
                        answer = (
                            f"\\u26A1 **Estimated {target_metric.capitalize()} for {target_month['name'].capitalize()} {m_year}**\\n\\n"
                            f"- **Projected {target_metric.capitalize()}:** {fmt_inr(total_pred) if target_metric != 'units' else f'{int(total_pred):,} units'}\\n\\n"
                            f"\\U0001F4A1 *This is a model-based prediction, not an actual recorded transaction.*"
                        )
                    else:
                        answer = f"\\u26A0\\uFE0F Could not generate prediction for {target_month['name'].capitalize()} {m_year}."

                else:
                    total_pred = sum(f.get(f"predicted_{target_metric}", f.get("predicted_revenue", 0)) for f in forecast[:30])
                    daily_avg = total_pred / 30.0 if forecast else 0
                    answer = (
                        f"\\U0001F4C8 **{target_metric.capitalize()} Forecast (Next 30 Days)**\\n\\n"
                        f"- **Projected 30-Day {target_metric.capitalize()}:** {fmt_inr(total_pred) if target_metric != 'units' else f'{int(total_pred):,} units'}\\n"
                        f"- **Estimated Daily Average:** {fmt_inr(daily_avg) if target_metric != 'units' else f'{int(daily_avg):,} units'}\\n"
                        f"- **Forecast Model:** XGBoost Trained on Historical & Lag Features\\n\\n"
                        f"\\U0001F4A1 *Forecast indicates sustained {target_metric} velocity based on your latest seasonal and lag patterns.*"
                    )
            except Exception as e:
                answer = f"Forecast computation error: {str(e)}"

        # -------------------------------------------------------------
        # 1b. Training Status Query
'''

    # We replace the start of block 1
    content = content[:insertion_point] + new_logic + content[insertion_point:].replace('if any(k in q for k in ["trained"', 'elif any(k in q for k in ["trained"')

    # Remove old block 4 (Prediction)
    old_pred_start = content.find('        # -------------------------------------------------------------\n        # 4. Prediction / Forecast / Future queries')
    if old_pred_start != -1:
        old_pred_end = content.find('        # -------------------------------------------------------------\n        # 5. General Revenue / Sales queries', old_pred_start)
        if old_pred_end != -1:
            content = content[:old_pred_start] + content[old_pred_end:]

    # Fix numbers in comments
    content = content.replace('# 5.', '# 4.')
    content = content.replace('# 6.', '# 5.')
    content = content.replace('# 7.', '# 6.')
    content = content.replace('# 8.', '# 7.')
    content = content.replace('# 9.', '# 8.')
    content = content.replace('# 10.', '# 9.')

    with open(r'c:\Users\RAHUL S\Documents\Project\backend\app\modules\copilot\fast_query.py', 'w', encoding='utf-8') as f:
        f.write(content)

    print('Updated fast_query.py successfully')

update_fast_query()
