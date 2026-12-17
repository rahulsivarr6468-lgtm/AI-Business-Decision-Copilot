"""Multi-criteria decision analysis (MCDA) scoring matrix."""
class ScoringMatrix:
    @staticmethod
    def score_option(roi: float, risk_score: float, feasibility: float) -> float:
        # Weighted score out of 100
        return (roi * 0.4) + ((10 - risk_score) * 3) + (feasibility * 0.3)
