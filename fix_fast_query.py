# -*- coding: utf-8 -*-
import sys

def fix_fast_query():
    file_path = r'c:\Users\RAHUL S\Documents\Project\backend\app\modules\copilot\fast_query.py'
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # We need to find this block:
    '''
                horizon = 30
                if target_dates:
                    target_date = target_dates[0]
                    if max_d and target_date > max_d:
                        horizon = max(30, (target_date - max_d).days + 5)

                forecast = _forecaster.forecast(df, horizon_days=horizon)
    '''
    search_str = '''                horizon = 30
                if target_dates:
                    target_date = target_dates[0]
                    if max_d and target_date > max_d:
                        horizon = max(30, (target_date - max_d).days + 5)

                forecast = _forecaster.forecast(df, horizon_days=horizon)'''

    replace_str = '''                horizon = 30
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
                    forecast = _forecaster.forecast(df, horizon_days=horizon)'''

    if search_str in content:
        content = content.replace(search_str, replace_str)
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)
        print("Fixed fast_query.py successfully.")
    else:
        print("Could not find the search string.")

fix_fast_query()
