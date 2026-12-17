"""Generates realistic mock business sales data for testing the Business Decision Copilot pipeline."""
import random
from datetime import datetime, timedelta
from pathlib import Path
import pandas as pd
import numpy as np


def generate_business_dataset(num_records: int = 1000, output_path: str = "backend/data/raw/sales_data_sample.csv"):
    start_date = datetime(2025, 1, 1)
    categories = ["Enterprise Software", "Cloud Storage", "Consulting", "Hardware", "Support Subscriptions"]
    regions = ["North America", "Europe", "Asia-Pacific", "Latin America"]

    records = []
    for i in range(num_records):
        day_offset = random.randint(0, 365)
        dt = start_date + timedelta(days=day_offset)
        category = random.choice(categories)
        region = random.choice(regions)

        # Base prices per category
        base_prices = {
            "Enterprise Software": 1500,
            "Cloud Storage": 600,
            "Consulting": 2500,
            "Hardware": 1200,
            "Support Subscriptions": 300,
        }

        units = random.randint(1, 20)
        unit_price = base_prices[category] * random.uniform(0.9, 1.1)
        revenue = round(units * unit_price, 2)
        # Cost is between 40% and 75% of revenue
        cost_ratio = random.uniform(0.45, 0.75)
        cost = round(revenue * cost_ratio, 2)
        discount = round(random.choice([0.0, 0.05, 0.1, 0.15, 0.2]), 2)

        records.append({
            "order_date": dt.strftime("%Y-%m-%d"),
            "sales_amount": revenue,
            "cogs": cost,
            "units_sold": units,
            "product_category": category,
            "sales_region": region,
            "discount_rate": discount,
        })

    df = pd.DataFrame(records)

    # Inject intentional duplicates and missing values for cleaning validation
    df = pd.concat([df, df.iloc[:15]], ignore_index=True)  # 15 duplicates
    df.loc[random.sample(range(len(df)), 10), "cogs"] = np.nan  # missing costs
    df.loc[random.sample(range(len(df)), 5), "sales_region"] = None  # missing region

    # Inject a few extreme outliers
    df.loc[5, "sales_amount"] = 999999.0

    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(out_file, index=False)
    print(f"Generated sample business dataset with {len(df)} rows saved to: {out_file}")
    return out_file


if __name__ == "__main__":
    generate_business_dataset()
