"""External REST/ERP API data fetcher."""
import requests

class APIFetcher:
    @staticmethod
    def fetch_endpoint(url: str, headers: dict = None) -> dict:
        response = requests.get(url, headers=headers)
        response.raise_for_status()
        return response.json()
