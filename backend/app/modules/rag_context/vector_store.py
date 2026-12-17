"""Chroma / Vector database retriever interface."""
class ContextRetriever:
    def retrieve_relevant_policies(self, query: str, top_k: int = 3) -> list[str]:
        return ["Policy rule: Margins must exceed 15% before approving discounts."]
