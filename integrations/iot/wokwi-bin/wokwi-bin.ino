#include <Arduino.h>
#include <esp_system.h>
#include "bin_level.h"

// The simulated HC-SR04 ECHO uses a 1k/2k divider for the ESP32 input;
// real hardware needs a divider or a sensor with a 3.3V-safe ECHO output.

const uint8_t TRIGGER_PIN = 16;
const uint8_t ECHO_PIN = 17;
const uint8_t CAPTURE_PIN = 25;
const size_t SAMPLE_COUNT = 5;
const BinCalibration CALIBRATION = {90.0f, 10.0f};
const char DEVICE_ID[] = "wokwi-bin-001";
const char SITE_REF[] = "demo-site-001";
const char ASSET_REF[] = "demo-bin-001";

char bootId[9];
uint32_t sequenceNumber = 0;
String lastEvent;
bool previousButtonState = HIGH;
uint32_t lastButtonChangeMs = 0;

float readDistanceCm() {
  digitalWrite(TRIGGER_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIGGER_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIGGER_PIN, LOW);
  const unsigned long durationUs = pulseIn(ECHO_PIN, HIGH, 30000UL);
  if (durationUs == 0) return NAN;
  return static_cast<float>(durationUs) * 0.0343f / 2.0f;
}

bool readMedianDistance(float &distanceCm, size_t &validCount) {
  float samples[SAMPLE_COUNT];
  for (size_t i = 0; i < SAMPLE_COUNT; ++i) {
    samples[i] = readDistanceCm();
    if (i + 1 < SAMPLE_COUNT) delay(60);
  }
  return medianValidDistance(samples, SAMPLE_COUNT, distanceCm, validCount);
}

void captureEvent() {
  float distanceCm = NAN;
  size_t validCount = 0;
  const bool hasMeasurement = readMedianDistance(distanceCm, validCount);
  float fillPercent = NAN;
  const bool hasFill = hasMeasurement &&
                       distanceToFillPercent(distanceCm, CALIBRATION, fillPercent);
  const uint32_t eventSequence = ++sequenceNumber;

  String distanceValue = hasMeasurement ? String(distanceCm, 1) : "null";
  String fillValue = hasFill ? String(fillPercent, 1) : "null";
  const char *quality = hasFill ? "valid" : "insufficient_valid_samples";

  lastEvent = String("{\"schemaVersion\":\"bin-telemetry-draft-v1\"") +
      ",\"simulated\":true,\"provenance\":\"wokwi_simulated\"" +
      ",\"transport\":\"wokwi_serial\"" +
      ",\"deviceId\":\"" + DEVICE_ID + "\"" +
      ",\"siteRef\":\"" + SITE_REF + "\"" +
      ",\"assetRef\":\"" + ASSET_REF + "\"" +
      ",\"eventId\":\"bin-" + bootId + "-" + String(eventSequence) + "\"" +
      ",\"sequence\":" + String(eventSequence) +
      ",\"capturedAt\":null" +
      ",\"uptimeMs\":" + String(millis()) +
      ",\"measurement\":{" +
          "\"sensorType\":\"generic_ultrasonic_distance_proxy\"," +
          "\"distanceCm\":" + distanceValue +
          ",\"fillPercent\":" + fillValue +
          ",\"validSamples\":" + String(validCount) +
          ",\"requestedSamples\":" + String(SAMPLE_COUNT) +
          ",\"quality\":\"" + quality + "\"}" +
      ",\"calibration\":{" +
          "\"emptyDistanceCm\":" + String(CALIBRATION.emptyDistanceCm, 1) +
          ",\"fullDistanceCm\":" + String(CALIBRATION.fullDistanceCm, 1) + "}}";

  Serial.println(lastEvent);
}

void replayLastEvent() {
  if (lastEvent.length() == 0) {
    Serial.println("# No event to replay");
    return;
  }
  Serial.println(lastEvent);
}

void printHelp() {
  Serial.println("# c or CAPTURE button: sample and emit one synthetic event");
  Serial.println("# r: replay the exact last event (same eventId and payload)");
  Serial.println("# Change the HC-SR04 distance control before capturing");
  Serial.println("# Fill estimate assumes empty=90cm and full=10cm; illustrative only");
  Serial.println("# No Milesight device, LoRaWAN, backend, flight data, or real bin is connected");
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIGGER_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(CAPTURE_PIN, INPUT_PULLUP);
  digitalWrite(TRIGGER_PIN, LOW);
  snprintf(bootId, sizeof(bootId), "%08lx", static_cast<unsigned long>(esp_random()));

  Serial.println("# MVUVI WASTE-BIN SIMULATOR / SYNTHETIC ONLY");
  printHelp();
}

void loop() {
  while (Serial.available() > 0) {
    const char command = static_cast<char>(Serial.read());
    if (command == 'c' || command == 'C') captureEvent();
    if (command == 'r' || command == 'R') replayLastEvent();
    if (command == 'h' || command == 'H') printHelp();
  }

  const bool buttonState = digitalRead(CAPTURE_PIN);
  if (buttonState != previousButtonState) {
    previousButtonState = buttonState;
    lastButtonChangeMs = millis();
  }
  if (buttonState == LOW && millis() - lastButtonChangeMs >= 40) {
    captureEvent();
    while (digitalRead(CAPTURE_PIN) == LOW) delay(5);
    previousButtonState = HIGH;
    lastButtonChangeMs = millis();
  }
}
