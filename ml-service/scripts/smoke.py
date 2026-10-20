"""Smoke-test a running Mvuvi ML service with a real image.

Usage:
    python scripts/smoke.py path/to/photo.jpg [--url http://127.0.0.1:8000]

The bearer token is read from ML_SERVICE_TOKEN.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import uuid

import httpx


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("image")
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    parser.add_argument("--model", default=None)
    args = parser.parse_args()

    token = os.getenv("ML_SERVICE_TOKEN")
    data = {
        "requestId": str(uuid.uuid4()),
        "reportId": str(uuid.uuid4()),
        "contractVersion": "1",
    }
    if args.model:
        data["modelId"] = args.model

    with open(args.image, "rb") as handle:
        files = {"image": (os.path.basename(args.image), handle, "image/jpeg")}
        response = httpx.post(
            f"{args.url.rstrip('/')}/v1/classify",
            data=data,
            files=files,
            headers={"Authorization": f"Bearer {token}"} if token else {},
            timeout=60.0,
        )

    print(f"HTTP {response.status_code}")
    try:
        print(json.dumps(response.json(), indent=2))
    except ValueError:
        print(response.text)
    return 0 if response.status_code == 200 else 1


if __name__ == "__main__":
    sys.exit(main())
