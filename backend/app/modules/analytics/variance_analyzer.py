"""Variance analysis (Actual vs Target/Budget)."""
class VarianceAnalyzer:
    @staticmethod
    def compute_variance(actual: float, target: float) -> dict:
        diff = actual - target
        pct = (diff / target * 100) if target != 0 else 0.0
        return {"variance": diff, "variance_pct": pct, "favorable": diff >= 0}
