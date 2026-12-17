"""Loads company policy, SOP, and market documents."""
class DocumentLoader:
    def load_text(self, file_path: str) -> str:
        with open(file_path, "r", encoding="utf-8") as f:
            return f.read()
