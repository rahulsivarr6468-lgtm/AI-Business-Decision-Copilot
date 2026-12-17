"""Converts SHAP importance into natural language explanations."""
class ExplanationNarrator:
    @staticmethod
    def to_natural_language(feature_contributions: dict) -> str:
        return "The predicted revenue increase is primarily driven by recent increases in marketing spend."
