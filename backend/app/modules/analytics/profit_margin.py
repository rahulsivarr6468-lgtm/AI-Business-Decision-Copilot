"""Deep profit margin and unit economics analysis."""
class UnitEconomicsAnalyzer:
    @staticmethod
    def calculate_roi(gain: float, cost: float) -> float:
        if cost == 0:
            return 0.0
        return ((gain - cost) / cost) * 100
