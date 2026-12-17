import sys
sys.path.append(r'c:\Users\RAHUL S\Documents\Project\backend')
import pandas as pd
from datetime import datetime

# mock
max_d = pd.to_datetime('2026-11-17')
target_date = pd.to_datetime('2026-10-08')

print("target:", target_date)
print("max_d:", max_d)
if target_date <= max_d:
    print("inside historical range")
