#pragma once
#include <Arduino.h>
#include <LiquidCrystal_I2C.h>
#include <Preferences.h>
#include <Wire.h>
#include <esp_system.h>
#include <time.h>
#include "tracker.h"

// Change these together for a person-carried rather than vessel-carried demo.
const char TRACKED_LABEL[] = "DHOW-001";  // At most 12 LCD characters.
const char TRACKED_KIND[] = "vessel";    // "vessel" or "person".
const char TRACKED_ID[] = "demo-vessel-001";
const Position ROUTE[] = {
  {-4.06000, 39.71000}, {-4.05992, 39.71006},
  {-4.05984, 39.71012}, {-4.05976, 39.71018},
  {-4.05968, 39.71024}, {-4.05960, 39.71030}
};
const size_t ROUTE_SIZE = sizeof(ROUTE) / sizeof(ROUTE[0]);
const uint8_t BUTTON_PINS[] = {25, 26, 27, 33};
const char COMMANDS[] = {'m', 'g', 'p', 'l'};
const uint8_t SOS_PIN = 32;
// Synthetic clock: 8 Nov 2026 09:00 UTC / 12:00 EAT, never wall-clock time.
const time_t DEMO_EPOCH = 1794128400;
LiquidCrystal_I2C lcd(0x27, 20, 4);
Preferences storage;
Tracker tracker;
Emergency emergency;
SendSchedule schedule;
HoldButton sosButton;
bool moving = true;
bool linkAvailable = true;
bool autoReceipt = true;
bool storageReady = false;
bool storageError = false;
bool awaitingReceipt = false;
bool attempted = false;
bool cancelArmed = false;
size_t routeIndex = 0;
int direction = 1;
uint32_t lastFixTick = 0;
uint32_t lastDisplayTick = 0;
uint32_t lastClockTick = 0;
uint32_t lastAttemptAt = 0;
uint32_t cancelArmedAt = 0;
uint32_t sequence = 0;
uint64_t elapsedMs = 0;
char bootId[9];
String incidentId;
String pending;
String pendingKind;
String pendingId;
String receiverLastId;
bool rawButtons[] = {HIGH, HIGH, HIGH, HIGH};
bool stableButtons[] = {HIGH, HIGH, HIGH, HIGH};
uint32_t buttonChangedAt[] = {0, 0, 0, 0};

String demoTime(uint64_t uptime, bool local = false) {
  time_t seconds = DEMO_EPOCH + uptime / 1000 + (local ? 10800 : 0);
  struct tm value;
  gmtime_r(&seconds, &value);
  char result[24];
  strftime(result, sizeof(result), local ? "%H:%M:%S EAT" : "%Y-%m-%dT%H:%M:%SZ", &value);
  return String(result);
}

void persistState() {
  if (!storageReady) { storageError = true; return; }
  char clock[24];
  snprintf(clock, sizeof(clock), "%llu", (unsigned long long)elapsedMs);
  String record = String(emergency.active ? "1" : "0") +
    (emergency.cancellationPending ? "1" : "0") +
    (emergency.serverReceived ? "1" : "0") +
    (emergency.humanAcknowledged ? "1" : "0") + ":" + incidentId + "\n" + clock + "\n";
  // One atomic record retains emergency state and its immutable pending payload.
  // Routine positions are not a durable journey-history queue in this demo.
  if (pending.length() && pendingKind != "position")
    record += pendingKind + "\n" + pendingId + "\n" + pending;
  if (storage.putString("state", record) == 0) storageError = true;
}

void clearPending() {
  pending = ""; pendingId = ""; pendingKind = "";
  awaitingReceipt = false; attempted = false;
}

void queueMessage() {
  if (pending.length()) return;
  const uint32_t now = millis();
  const FixStatus status = tracker.status(now);
  schedule.lastQueuedAt = now;
  pendingKind = emergency.cancellationPending ? "sos_cancelled" :
    emergency.active ? "sos" : "position";
  pendingId = String("gps-") + bootId + "-" + String(++sequence);
  pending = String("{\"schemaVersion\":\"tracker-demo-v2\",\"simulated\":true,") +
    "\"source\":\"synthetic_route\",\"clockSource\":\"synthetic\"," +
    "\"deviceId\":\"wokwi-gps-001\",\"trackedId\":\"" + TRACKED_ID +
    "\",\"trackedKind\":\"" + TRACKED_KIND + "\",\"label\":\"" + TRACKED_LABEL +
    "\",\"eventId\":\"" + pendingId + "\",\"kind\":\"" + pendingKind +
    "\",\"incidentId\":" + (incidentId.length() ? String("\"") + incidentId + "\"" : "null") +
    ",\"capturedAt\":\"" + demoTime(elapsedMs) + "\",\"uptimeMs\":" + String(now) +
    ",\"status\":\"" + statusName(status) + "\",\"currentFix\":" +
    (status == FixStatus::Current ? "true" : "false") +
    ",\"sosActive\":" + (emergency.active ? "true" : "false") +
    ",\"serverReceived\":" + (emergency.serverReceived ? "true" : "false") +
    ",\"humanAcknowledged\":" + (emergency.humanAcknowledged ? "true" : "false") +
    ",\"batteryPercent\":null,\"lastPosition\":";
  if (tracker.hasPosition) {
    char fixClock[24];
    snprintf(fixClock, sizeof(fixClock), "%llu",
      (unsigned long long)(elapsedMs - tracker.ageMs(now)));
    pending += String("{\"latitude\":") + String(tracker.position.latitude, 6) +
      ",\"longitude\":" + String(tracker.position.longitude, 6) +
      ",\"fixCapturedAt\":\"" + demoTime(elapsedMs - tracker.ageMs(now)) +
      "\",\"fixClockMs\":" + fixClock + ",\"ageMs\":" + String(tracker.ageMs(now)) + "}}";
  } else pending += "null}";
  attempted = false;
  if (pendingKind != "position") persistState();
}

void receiveServerAck() {
  if (!pending.length() || !linkAvailable || receiverLastId != pendingId) {
    Serial.println("# No delivered event to acknowledge.");
    return;
  }
  const bool wasEmergency = pendingKind != "position";
  const bool wasCancellation = pendingKind == "sos_cancelled";
  emergency.acknowledgeServer(wasCancellation);
  Serial.printf("# SIM SERVER RECEIVED %s; not a human acknowledgement.\n", pendingId.c_str());
  clearPending();
  if (wasCancellation) incidentId = "";
  if (wasEmergency) persistState();
}

void deliverToSimulatedReceiver() {
  const uint32_t now = millis();
  if (!pending.length() || !linkAvailable) return;
  if (!awaitingReceipt && (!attempted || now - lastAttemptAt >= SOS_INTERVAL_MS)) {
    Serial.println("# SIM TRANSMIT (no real network):");
    Serial.println(pending);
    attempted = true; awaitingReceipt = true; lastAttemptAt = now;
  }
  if (awaitingReceipt && now - lastAttemptAt >= 1000) {
    if (receiverLastId != pendingId) {
      receiverLastId = pendingId;
      const int marker = pending.indexOf("\"fixClockMs\":");
      const bool hasPosition = marker >= 0;
      const uint64_t fixClock = hasPosition ? strtoull(pending.c_str() + marker + 13, NULL, 10) : 0;
      const uint64_t age = elapsedMs >= fixClock ? elapsedMs - fixClock : uint64_t(-1);
      char ageText[24];
      snprintf(ageText, sizeof(ageText), "%llu", (unsigned long long)age);
      const bool fresh = hasPosition && age < STALE_AFTER_MS &&
        pending.indexOf("\"currentFix\":true") >= 0;
      // Receiving-map seam: duplicate retries keep the same event ID.
      Serial.println(String("{\"type\":\"simulated_receiver_update\",\"simulated\":true,") +
        "\"receivedAt\":\"" + demoTime(elapsedMs) + "\",\"positionFreshAtReceipt\":" +
        (fresh ? "true" : "false") + ",\"positionAgeAtReceiptMs\":" +
        (hasPosition ? String(ageText) : String("null")) + ",\"event\":" + pending + "}");
    }
    if (autoReceipt) receiveServerAck();
    else awaitingReceipt = false;
  }
}

void activateSOS() {
  if (!emergency.activate()) return;
  incidentId = String("sos-") + bootId + "-" + String(millis());
  clearPending(); // Preempt a routine position, never another active incident.
  queueMessage();
  cancelArmed = false;
  Serial.println("# SOS ACTIVE. Pending simulated delivery; no rescue service contacted.");
}

void printMapLink() {
  if (!tracker.hasPosition) { Serial.println("# No position yet."); return; }
  Serial.printf("# SYNTHETIC %s position, age %lus. Manual map link:\n",
    statusName(tracker.status(millis())), (unsigned long)(tracker.ageMs(millis()) / 1000));
  Serial.printf("https://www.openstreetmap.org/?mlat=%.6f&mlon=%.6f#map=16/%.6f/%.6f\n",
    tracker.position.latitude, tracker.position.longitude,
    tracker.position.latitude, tracker.position.longitude);
}

void command(char value) {
  if (value == 'm') moving = !moving;
  else if (value == 'g') tracker.setSignalAvailable(!tracker.signalAvailable);
  else if (value == 'p') printMapLink();
  else if (value == 'l') {
    linkAvailable = !linkAvailable;
    awaitingReceipt = false; attempted = false;
    Serial.println(linkAvailable ? "# SIM link restored." : "# SIM link down; alerts retained.");
  } else if (value == 'r') {
    autoReceipt = !autoReceipt;
    Serial.println(autoReceipt ? "# Automatic SIM server receipts on." : "# SIM receipts suppressed; retries continue.");
  } else if (value == 'a') receiveServerAck();
  else if (value == 'k') {
    if (linkAvailable && emergency.acknowledgeHuman()) {
      persistState();
      Serial.println("# SIM HUMAN ACKNOWLEDGED. No rescue dispatch is claimed.");
    } else Serial.println("# Human ACK unavailable: require active, server-received SOS and working link.");
  } else if (value == 'x') {
    if (!emergency.active) return;
    if (!cancelArmed || millis() - cancelArmedAt > 5000) {
      cancelArmed = true; cancelArmedAt = millis();
      Serial.println("# Confirm cancellation: type x again within 5 seconds.");
    } else {
      cancelArmed = false;
      emergency.cancel(); clearPending(); queueMessage();
      Serial.println("# Cancellation queued; receiver may still show SOS until delivered.");
    }
  } else if (value == 'h') {
    Serial.println("# Hold SOS 3s. m move | g GPS | l link | p map | r auto receipt | a server ACK | k human ACK | x twice cancel | h help");
  }
}

void lcdLine(uint8_t row, const String &text) {
  lcd.setCursor(0, row); lcd.print(text.substring(0, 20));
  for (size_t i = text.length(); i < 20; ++i) lcd.print(' ');
}

void displayPosition() {
  const uint32_t now = millis();
  lcdLine(0, String("SIM ") + TRACKED_LABEL);
  lcdLine(1, String("SIM ") + demoTime(elapsedMs, true));
  if ((now / 2000) % 2 == 0) {
    if (storageError) lcdLine(2, "STORAGE ERROR");
    else if (emergency.cancellationPending) lcdLine(2, "SOS CANCEL PENDING");
    else if (emergency.active) lcdLine(2, emergency.humanAcknowledged ? "SOS HUMAN ACK" :
      emergency.serverReceived ? "SOS SERVER RECEIVED" : "SOS SEND PENDING");
    else lcdLine(2, moving ? "Tracking / moving" : "Tracking / stopped");
  } else if (tracker.hasPosition) {
    lcdLine(2, String(tracker.position.latitude, 5) + "," + String(tracker.position.longitude, 5));
  } else lcdLine(2, "Position unavailable");
  const FixStatus status = tracker.status(now);
  const char *fix = status == FixStatus::Current ? "FIX" : status == FixStatus::Waiting ? "WAIT" :
    status == FixStatus::NoFix ? "NOFIX" : "STALE";
  lcdLine(3, String(fix) + (tracker.hasPosition ? " " + String(tracker.ageMs(now) / 1000) + "s" : "") +
    (linkAvailable ? " LINK OK" : " LINK DOWN"));
}

void restoreState() {
  String record = storage.getString("state", "");
  if (!record.length()) return;
  int first = record.indexOf('\n');
  int second = record.indexOf('\n', first + 1);
  if (first < 5 || second < first || record[4] != ':') { storageError = true; return; }
  emergency.active = record[0] == '1';
  emergency.cancellationPending = record[1] == '1';
  emergency.serverReceived = record[2] == '1';
  emergency.humanAcknowledged = record[3] == '1';
  incidentId = record.substring(5, first);
  if ((emergency.active || emergency.cancellationPending) && !incidentId.length()) {
    storageError = true; return;
  }
  elapsedMs = strtoull(record.substring(first + 1, second).c_str(), NULL, 10);
  int third = record.indexOf('\n', second + 1);
  int fourth = record.indexOf('\n', third + 1);
  if (third > second && fourth > third) {
    pendingKind = record.substring(second + 1, third);
    pendingId = record.substring(third + 1, fourth);
    pending = record.substring(fourth + 1);
    // A restored event's coordinates remain historical; never install them as a new GPS fix.
  }
}

void setup() {
  Serial.begin(115200);
  snprintf(bootId, sizeof(bootId), "%08lx", (unsigned long)esp_random());
  Wire.begin(21, 22); lcd.init(); lcd.backlight();
  for (size_t i = 0; i < 4; ++i) pinMode(BUTTON_PINS[i], INPUT_PULLUP);
  pinMode(SOS_PIN, INPUT_PULLUP);
  storageReady = storage.begin("mvuvi-gps", false);
  storageError = !storageReady;
  if (storageReady) restoreState();
  Serial.println("# MVUVI TRACKER / SOS SIMULATOR. Synthetic clock, GPS, link and receiver. No real emergency contact.");
  command('h');
  if (!pending.length() && (emergency.active || emergency.cancellationPending)) queueMessage();
  displayPosition();
}

void loop() {
  const uint32_t now = millis();
  elapsedMs += uint32_t(now - lastClockTick); lastClockTick = now;
  while (Serial.available()) command(static_cast<char>(Serial.read()));
  for (size_t i = 0; i < 4; ++i) {
    const bool raw = digitalRead(BUTTON_PINS[i]);
    if (raw != rawButtons[i]) { rawButtons[i] = raw; buttonChangedAt[i] = now; }
    if (now - buttonChangedAt[i] >= 40 && raw != stableButtons[i]) {
      stableButtons[i] = raw;
      if (raw == LOW) command(COMMANDS[i]);
    }
  }
  if (sosButton.update(digitalRead(SOS_PIN) == LOW, now)) activateSOS();
  if (now - lastFixTick >= 2000) {
    lastFixTick = now;
    if (tracker.signalAvailable) {
      if (moving && tracker.hasPosition) {
        if (routeIndex == ROUTE_SIZE - 1) direction = -1;
        if (routeIndex == 0) direction = 1;
        routeIndex = static_cast<size_t>(static_cast<int>(routeIndex) + direction);
      }
      tracker.accept(ROUTE[routeIndex], now);
    }
  }
  if (schedule.due(now, emergency)) queueMessage();
  deliverToSimulatedReceiver();
  if (now - lastDisplayTick >= 250) { lastDisplayTick = now; displayPosition(); }
  delay(5);
}
