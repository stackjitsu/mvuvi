"""Check the actual firmware's JSON output after running firmware-test."""
import datetime
import json
from pathlib import Path

path = Path(__file__).resolve().parents[1] / "firmware-test-log.txt"
packets = [json.loads(line) for line in path.read_text().splitlines() if line.startswith("{")]
for packet in packets:
    event = packet.get("event", packet)
    assert event["simulated"] and event["clockSource"] == "synthetic"
    assert event["kind"] in ["position", "sos", "sos_cancelled"]
    assert event["batteryPercent"] is None
    datetime.datetime.fromisoformat(event["capturedAt"])
    position = event["lastPosition"]
    if position:
        assert -90 <= position["latitude"] <= 90
        assert -180 <= position["longitude"] <= 180
        if "event" in packet:
            age = packet["positionAgeAtReceiptMs"]
            assert packet["positionFreshAtReceipt"] == (event["currentFix"] and age < 10000)
    elif "event" in packet:
        assert not packet["positionFreshAtReceipt"]
        assert packet["positionAgeAtReceiptMs"] is None

received = [packet for packet in packets if "event" in packet]
assert any(packet["event"]["kind"] == "sos" for packet in received)
assert any(packet["event"]["kind"] == "sos_cancelled" for packet in received)
assert any(packet["event"]["lastPosition"] and not packet["positionFreshAtReceipt"] for packet in received)
assert len({packet["event"]["eventId"] for packet in received}) == len(received)
print(f"PASS: {len(packets)} JSON packets, {len(received)} receiver updates, deduplication, delayed-fix freshness and null positions")
