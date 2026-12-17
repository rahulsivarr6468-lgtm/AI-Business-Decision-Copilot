"""Layer 5: XGBoost Revenue Forecaster — trains on lag features and forecasts N days ahead."""
from pathlib import Path
from typing import Dict, Any, List, Optional
import pandas as pd
import numpy as np
import pickle


FEATURE_COLS = [
    "month", "quarter", "day_of_week", "is_weekend",
    "month_sin", "month_cos",
    "revenue_lag_1", "revenue_lag_7", "revenue_rolling_avg_7",
]


class XGBoostModelWrapper:
    """Lightweight wrapper around native xgb.Booster that requires no sklearn or scipy."""

    def __init__(self, booster, feature_names: List[str]):
        self.booster = booster
        self.feature_names = feature_names

    def predict(self, X: Any) -> np.ndarray:
        import xgboost as xgb
        if isinstance(X, pd.DataFrame):
            dmat = xgb.DMatrix(X[self.feature_names])
        else:
            dmat = xgb.DMatrix(X)
        return np.array(self.booster.predict(dmat))

    @property
    def feature_importances_(self) -> np.ndarray:
        score = self.booster.get_score(importance_type="gain")
        total = sum(score.values()) if score else 1.0
        return np.array([score.get(f, 0.0) / total for f in self.feature_names])


class PureDecisionStump:
    """Fast decision stump for pure numpy gradient boosting."""
    def __init__(self):
        self.feature_idx = 0
        self.threshold = 0.0
        self.left_val = 0.0
        self.right_val = 0.0

    def fit(self, X: np.ndarray, residuals: np.ndarray):
        n_samples, n_features = X.shape
        best_loss = float("inf")
        for f in range(n_features):
            vals = np.unique(X[:, f])
            if len(vals) > 10:
                thresholds = np.percentile(vals, np.linspace(10, 90, 9))
            else:
                thresholds = vals
            for t in thresholds:
                left_mask = X[:, f] <= t
                right_mask = ~left_mask
                if not np.any(left_mask) or not np.any(right_mask):
                    continue
                l_val = np.mean(residuals[left_mask])
                r_val = np.mean(residuals[right_mask])
                pred = np.where(left_mask, l_val, r_val)
                loss = np.sum((residuals - pred) ** 2)
                if loss < best_loss:
                    best_loss = loss
                    self.feature_idx = f
                    self.threshold = float(t)
                    self.left_val = float(l_val)
                    self.right_val = float(r_val)

    def predict(self, X: np.ndarray) -> np.ndarray:
        left_mask = X[:, self.feature_idx] <= self.threshold
        return np.where(left_mask, self.left_val, self.right_val)


class PureGradientBooster:
    """Pure numpy gradient boosted trees regressor — immune to Windows DLL policies."""
    def __init__(self, n_estimators: int = 50, learning_rate: float = 0.08, feature_names: Optional[List[str]] = None):
        self.n_estimators = n_estimators
        self.learning_rate = learning_rate
        self.feature_names = feature_names or []
        self.base_pred = 0.0
        self.stumps = []

    def fit(self, X: Any, y: Any):
        if isinstance(X, pd.DataFrame):
            X_mat = X[self.feature_names].to_numpy(dtype=float)
        else:
            X_mat = np.asarray(X, dtype=float)
        y_vec = np.asarray(y, dtype=float)
        self.base_pred = float(np.mean(y_vec)) if len(y_vec) > 0 else 0.0
        pred = np.full_like(y_vec, self.base_pred)
        for _ in range(self.n_estimators):
            res = y_vec - pred
            stump = PureDecisionStump()
            stump.fit(X_mat, res)
            update = stump.predict(X_mat)
            pred += self.learning_rate * update
            self.stumps.append(stump)
        return self

    def predict(self, X: Any) -> np.ndarray:
        if isinstance(X, pd.DataFrame):
            X_mat = X[self.feature_names].to_numpy(dtype=float)
        else:
            X_mat = np.asarray(X, dtype=float)
        pred = np.full(X_mat.shape[0], self.base_pred, dtype=float)
        for s in self.stumps:
            pred += self.learning_rate * s.predict(X_mat)
        return pred

    @property
    def feature_importances_(self) -> np.ndarray:
        counts = {i: 0 for i in range(len(self.feature_names))}
        for s in self.stumps:
            counts[s.feature_idx] = counts.get(s.feature_idx, 0) + 1
        total = sum(counts.values()) or 1.0
        return np.array([counts.get(i, 0) / total for i in range(len(self.feature_names))])


class XGBoostForecaster:
    """Trains a gradient boosted regression model on time-series features and generates forecasts."""

    def __init__(self):
        self.model = None
        self.feature_cols = []
        self.target_col = "revenue"

    def _prepare_lags(self, df: pd.DataFrame, target: str) -> pd.DataFrame:
        df = df.copy().sort_values("date").reset_index(drop=True)
        if target in df.columns:
            df[f"{target}_lag_1"] = df[target].shift(1).bfill()
            df[f"{target}_lag_7"] = df[target].shift(7).bfill()
            df[f"{target}_rolling_avg_7"] = df[target].rolling(window=7, min_periods=1).mean().bfill()

        # If targeting something else (like profit), also include revenue lag if available
        if target != "revenue" and "revenue" in df.columns:
            df["revenue_lag_1"] = df["revenue"].shift(1).bfill()
        return df

    def train(self, df: pd.DataFrame, target_col: str = "revenue") -> Dict[str, Any]:
        """Trains the model on a processed dataset that has lag features."""
        self.target_col = target_col

        # Derive profit if requested but missing
        if target_col == "profit" and "profit" not in df.columns:
            if "gross_profit" in df.columns:
                df["profit"] = df["gross_profit"]
            elif "revenue" in df.columns and "cost" in df.columns:
                df["profit"] = df["revenue"] - df["cost"]

        df = self._prepare_lags(df, target_col)

        self.feature_cols = [
            "month", "quarter", "day_of_week", "is_weekend",
            "month_sin", "month_cos",
            f"{target_col}_lag_1", f"{target_col}_lag_7", f"{target_col}_rolling_avg_7"
        ]
        if target_col != "revenue" and "revenue" in df.columns:
            self.feature_cols.append("revenue_lag_1")

        available_features = [f for f in self.feature_cols if f in df.columns]
        if target_col not in df.columns or len(available_features) < 3:
            raise ValueError(f"Dataset is missing required features for {target_col} model training.")

        X = df[available_features].fillna(0)
        y = df[target_col].fillna(0)

        # 1. Try XGBoost (native C++ booster or sklearn wrapper)
        model_trained = False
        try:
            import xgboost as xgb
            try:
                from xgboost import XGBRegressor
                reg = XGBRegressor(
                    n_estimators=150,
                    max_depth=4,
                    learning_rate=0.08,
                    subsample=0.8,
                    random_state=42,
                )
                reg.fit(X, y)
                self.model = reg
                model_trained = True
            except Exception:
                dtrain = xgb.DMatrix(X, label=y)
                params = {
                    "max_depth": 4,
                    "eta": 0.08,
                    "subsample": 0.8,
                    "seed": 42,
                    "objective": "reg:squarederror",
                }
                booster = xgb.train(params, dtrain, num_boost_round=150)
                self.model = XGBoostModelWrapper(booster, available_features)
                model_trained = True
        except (ImportError, Exception) as e:
            model_trained = False

        # 2. Fallback to resilient PureGradientBooster if native DLLs are restricted
        if not model_trained:
            booster = PureGradientBooster(n_estimators=50, learning_rate=0.08, feature_names=available_features)
            booster.fit(X, y)
            self.model = booster

        self.feature_cols = available_features
        return {"trained_on_rows": len(df), "features_used": available_features}

    def save(self, model_dir: str, name: str = "xgboost_revenue.pkl"):
        """Saves trained model to disk."""
        if self.model is None:
            raise ValueError("No trained model to save.")
        Path(model_dir).mkdir(parents=True, exist_ok=True)
        with open(Path(model_dir) / name, "wb") as f:
            pickle.dump({"model": self.model, "features": self.feature_cols, "target_col": self.target_col}, f)

    def load(self, model_dir: str, name: str = "xgboost_revenue.pkl") -> bool:
        """Loads a previously saved model."""
        model_path = Path(model_dir) / name
        if not model_path.exists():
            return False
        with open(model_path, "rb") as f:
            data = pickle.load(f)
        self.model = data["model"]
        self.feature_cols = data.get("features", [])
        self.target_col = data.get("target_col", "revenue")
        return True

    def forecast(self, df: pd.DataFrame, horizon_days: int = 30) -> List[Dict[str, Any]]:
        """Generates a rolling forecast for the next N days."""
        if self.model is None:
            raise ValueError("Model not trained or loaded yet.")

        # Ensure target col exists or derive it
        if self.target_col == "profit" and "profit" not in df.columns:
            if "gross_profit" in df.columns:
                df["profit"] = df["gross_profit"]
            elif "revenue" in df.columns and "cost" in df.columns:
                df["profit"] = df["revenue"] - df["cost"]

        df = df.copy().sort_values("date").reset_index(drop=True)
        df["date"] = pd.to_datetime(df["date"])
        last_date = df["date"].max()

        future_records = []
        recent_targets = list(df[self.target_col].tail(30)) if self.target_col in df.columns else []
        recent_revenues = list(df["revenue"].tail(30)) if "revenue" in df.columns else []

        for i in range(1, horizon_days + 1):
            future_date = last_date + pd.Timedelta(days=i)
            lag_1 = recent_targets[-1] if len(recent_targets) >= 1 else 0.0
            lag_7 = recent_targets[-7] if len(recent_targets) >= 7 else lag_1
            rolling_avg_7 = float(np.mean(recent_targets[-7:])) if len(recent_targets) >= 7 else lag_1

            row = {
                "date": future_date,
                "month": future_date.month,
                "quarter": (future_date.month - 1) // 3 + 1,
                "day_of_week": future_date.dayofweek,
                "is_weekend": int(future_date.dayofweek in [5, 6]),
                "month_sin": float(np.sin(2 * np.pi * future_date.month / 12)),
                "month_cos": float(np.cos(2 * np.pi * future_date.month / 12)),
                f"{self.target_col}_lag_1": lag_1,
                f"{self.target_col}_lag_7": lag_7,
                f"{self.target_col}_rolling_avg_7": rolling_avg_7,
            }
            if self.target_col != "revenue" and recent_revenues:
                row["revenue_lag_1"] = recent_revenues[-1]

            available = [f for f in self.feature_cols if f in row]
            X_pred = pd.DataFrame([[row.get(f, 0) for f in available]], columns=available)
            predicted = float(self.model.predict(X_pred)[0])

            # Enforce non-negativity on things that shouldn't be negative
            if self.target_col in ["revenue", "units"]:
                predicted = max(0.0, predicted)

            # Ensure backward compatibility for predicted_revenue and add target specifically
            future_records.append({
                "date": future_date.strftime("%Y-%m-%d"),
                f"predicted_{self.target_col}": round(predicted, 2),
                "predicted_revenue": round(predicted, 2) if self.target_col == "revenue" else 0.0,
            })

            recent_targets.append(predicted)
            if self.target_col != "revenue" and recent_revenues:
                recent_revenues.append(recent_revenues[-1])

        return future_records
