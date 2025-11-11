#!/usr/bin/env python3

import requests
import json

def test_translation():
    url = "http://127.0.0.1:8001/translate"
    payload = {
        "text": "Train 12627 Karnataka Express is ready to depart from Platform 6.",
        "targetLanguages": ["hi", "ta", "te", "bn"]
    }
    
    try:
        response = requests.post(url, json=payload, timeout=30)
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_translation()
