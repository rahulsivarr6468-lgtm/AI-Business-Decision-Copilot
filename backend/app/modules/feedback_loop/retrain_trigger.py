"""Triggers automated model re-training when drift exceeds limits."""
class RetrainTrigger:
    def evaluate_retraining_need(self, drift_score: float) -> bool:
        return drift_score > 0.15
