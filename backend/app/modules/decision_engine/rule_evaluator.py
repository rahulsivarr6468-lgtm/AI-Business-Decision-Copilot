"""Deterministic business rule checks (guardrails)."""
class RuleEvaluator:
    @staticmethod
    def check_guardrails(option: dict) -> list[str]:
        violations = []
        if option.get("projected_margin", 1.0) < 0.15:
            violations.append("Violation: Projected margin below mandatory 15% threshold.")
        return violations
