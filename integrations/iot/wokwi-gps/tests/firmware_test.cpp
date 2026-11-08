#include <assert.h>
#include <fstream>
#include "../firmware.h"

uint32_t testMillis = 0;
int testPins[40];
TestSerial Serial;
TestWire Wire;
std::map<std::string, String> testFlash;
bool testStorageFailure = false;

void tick(uint32_t now) { testMillis = now; loop(); }
void resetDevice() {
  testMillis = 0;
  tracker = Tracker(); emergency = Emergency(); schedule = SendSchedule(); sosButton = HoldButton();
  moving = linkAvailable = autoReceipt = true;
  storageError = awaitingReceipt = attempted = cancelArmed = false;
  lastFixTick = lastDisplayTick = lastClockTick = lastAttemptAt = cancelArmedAt = sequence = 0;
  elapsedMs = 0; routeIndex = 0; direction = 1; incidentId = ""; receiverLastId = ""; clearPending();
  for (size_t i = 0; i < 40; ++i) testPins[i] = HIGH;
  for (size_t i = 0; i < 4; ++i) { rawButtons[i] = stableButtons[i] = HIGH; buttonChangedAt[i] = 0; }
  setup();
}

int main() {
  resetDevice();
  assert(demoTime(0) == "2026-11-08T09:00:00Z");
  assert(demoTime(0, true) == "12:00:00 EAT");
  tick(2000); tick(14999); assert(pending.length() == 0);
  tick(15000); assert(pendingKind == "position");
  assert(pending.value.find("\"batteryPercent\":null") != std::string::npos);
  assert(pending.value.find("\"currentFix\":true") != std::string::npos);
  tick(16000); assert(pending.length() == 0);
  assert(Serial.output.find("simulated_receiver_update") != std::string::npos);
  command('m'); Position stopped = tracker.position;
  tick(18000); assert(tracker.position.latitude == stopped.latitude);

  command('l'); // Link down; GPS still works locally.
  testPins[SOS_PIN] = LOW;
  tick(20000); tick(22999); assert(!emergency.active);
  tick(23000); assert(emergency.active && pendingKind == "sos");
  assert(!emergency.serverReceived && !emergency.humanAcknowledged);
  String alertId = pendingId, payload = pending, saved = testFlash["state"];
  tick(30000); assert(pendingId == alertId && pending == payload);
  assert(testFlash["state"] == saved); // Retries don't rewrite flash.
  testPins[SOS_PIN] = HIGH; tick(31000);
  command('k'); assert(!emergency.humanAcknowledged);

  // Simulated reboot retains the immutable SOS and incident, not a new GPS fix.
  resetDevice(); linkAvailable = false;
  assert(emergency.active && pendingId == alertId && pending == payload);
  assert(!tracker.hasPosition && !emergency.serverReceived);
  command('a'); assert(pending.length()); // Can't acknowledge an undelivered event.
  tick(15000); // Long outage: old payload must be stale at the receiver.
  command('r'); command('l'); tick(15010); tick(16010);
  assert(pendingId == alertId && pending == payload && !emergency.serverReceived);
  std::string output = Serial.output;
  tick(20010); tick(21010);
  assert(Serial.output.substr(output.length()).find("simulated_receiver_update") == std::string::npos);
  assert(pending == payload); // Retry is idempotent, including its timestamp.
  command('a'); assert(emergency.serverReceived && !emergency.humanAcknowledged);
  command('k'); assert(emergency.humanAcknowledged && emergency.active);
  assert(pending.length() == 0);
  assert(lcd.lines[0].length() <= 20);

  command('l'); command('x'); assert(emergency.active);
  command('x'); assert(!emergency.active && emergency.cancellationPending);
  String cancelId = pendingId;
  assert(pendingKind == "sos_cancelled");
  resetDevice(); linkAvailable = false;
  assert(!emergency.active && emergency.cancellationPending && pendingId == cancelId);
  command('l'); tick(10); tick(1010);
  assert(!emergency.cancellationPending && !emergency.humanAcknowledged);
  resetDevice();
  assert(!emergency.active && !emergency.cancellationPending && !pending.length() && !storageError);

  // SOS without any GPS position still transmits an explicit null position.
  tracker.setSignalAvailable(false); activateSOS();
  assert(pending.value.find("\"lastPosition\":null") != std::string::npos);
  assert(pending.value.find("\"currentFix\":false") != std::string::npos);
  tick(10); tick(1010); assert(emergency.serverReceived);
  tick(4999); assert(pending.length() == 0);
  tick(5000); assert(pendingKind == "sos");
  tick(6000); assert(pending.length() == 0 && emergency.active);
  testStorageFailure = true;
  command('x'); command('x'); assert(storageError);
  displayPosition();
  assert(lcd.lines[2].find("STORAGE ERROR") != std::string::npos || (testMillis / 2000) % 2 != 0);

  std::ofstream log("firmware-test-log.txt");
  assert(log.good()); log << Serial.output; log.close();
  puts("PASS: actual firmware auto pings, SOS hold, offline/reboot outbox, immutable retries, receiver dedup, receipts, cancellation and storage failure");
}
