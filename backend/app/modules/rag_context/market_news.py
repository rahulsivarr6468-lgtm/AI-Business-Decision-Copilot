"""Fetches external news sentiment & industry macro signals."""
class MarketSignalsFetcher:
    def get_market_sentiment(self, industry: str) -> dict:
        return {"industry": industry, "sentiment": "positive", "inflation_trend": "stable"}
