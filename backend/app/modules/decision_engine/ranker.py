"""Ranks candidate decisions from best to worst."""
class DecisionRanker:
    def rank_options(self, options: list[dict]) -> list[dict]:
        return sorted(options, key=lambda x: x.get("final_score", 0), reverse=True)
