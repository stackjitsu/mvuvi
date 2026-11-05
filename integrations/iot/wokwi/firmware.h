#include <Arduino.h>
#include <Wire.h>
#include <HX711.h>
#include <LiquidCrystal_I2C.h>
#include "station.h"

constexpr int HX_DATA = 18, HX_CLOCK = 19;
constexpr int TARE_PIN = 25, CAPTURE_PIN = 26, BATCH_PIN = 27;
HX711 scale;
LiquidCrystal_I2C lcd(0x27, 16, 2);
Station station;
String lastEvent;
char bootId[9];
unsigned sequence = 0;
unsigned long lastSample = 0, lastDisplay = 0, messageUntil = 0;
String message;
struct Button {
  int pin; bool raw = HIGH, settled = HIGH; unsigned long changed = 0;
  bool pressed() {
    bool value = digitalRead(pin);
    if (value != raw) { raw = value; changed = millis(); }
    if (millis() - changed >= 35 && settled != raw) {
      settled = raw; return settled == LOW;
    }
    return false;
  }
};
Button tareButton{TARE_PIN}, captureButton{CAPTURE_PIN}, batchButton{BATCH_PIN};

void notice(const String &text) {
  message = text; messageUntil = millis() + 1500;
  Serial.println(String("# ") + text);
}
void tareNow() {
  if (!station.setTare()) { notice("Wait for stable"); return; }
  lastEvent = ""; // a changed weighing context must not replay another capture
  notice("Tare saved");
}
void captureNow() {
  if (!station.tareSet) { notice("Set tray TARE"); return; }
  if (!station.captureAllowed()) { notice("Need stable fish"); return; }
  ++sequence;
  char gross[20], tare[20];
  dtostrf(station.gross, 0, 3, gross);
  dtostrf(station.tare, 0, 3, tare);
  lastEvent = String("{\"schemaVersion\":\"draft-1\",\"eventId\":\"sim-") + bootId + "-" + sequence +
    "\",\"provenance\":\"simulated\",\"deviceId\":\"demo-scale-001\",\"siteRef\":\"demo-site-001\",\"batchRef\":\"demo-batch-" +
    station.batch + "\",\"sequence\":" + sequence + ",\"capturedAt\":null,\"uptimeMs\":" + millis() +
    ",\"readingBasis\":\"gross_with_separate_tare\",\"unit\":\"kg\",\"gross\":\"" + gross +
    "\",\"tare\":\"" + tare + "\",\"stable\":true}";
  Serial.println(lastEvent);
  notice("Captured SERIAL");
}
void nextBatch() {
  station.nextBatch(); lastEvent = ""; notice("New demo batch");
}
void setup() {
  Serial.begin(115200);
  snprintf(bootId, sizeof(bootId), "%08lx", (unsigned long)esp_random());
  pinMode(TARE_PIN, INPUT_PULLUP); pinMode(CAPTURE_PIN, INPUT_PULLUP); pinMode(BATCH_PIN, INPUT_PULLUP);
  Wire.begin(21, 22);
  lcd.init(); lcd.backlight();
  scale.begin(HX_DATA, HX_CLOCK);
  Serial.println("# MVUVI NET / SIMULATION ONLY / SERIAL OUTPUT");
  Serial.println("# No backend, real participant, network or legal calibration.");
  Serial.println("# Set load to tray kg; TARE; set gross kg; CAPTURE.");
  Serial.println("# Keys: t=tare, c=capture, b=next batch, r=replay last event.");
  Serial.println("# Demo 2kg tray + 24kg fish: tare at 2, then gross 26.");
}
void loop() {
  if (millis() - lastSample >= 125 && scale.is_ready()) {
    lastSample = millis();
    // Wokwi 50kg component maps 50kg to 21000 raw units.
    // Read un-tared gross; subtract the saved tray exactly once downstream.
    station.sample(scale.read() / 420.0f);
  }
  if (tareButton.pressed()) tareNow();
  if (captureButton.pressed()) captureNow();
  if (batchButton.pressed()) nextBatch();
  while (Serial.available()) {
    char key = Serial.read();
    if (key == 't') tareNow();
    if (key == 'c') captureNow();
    if (key == 'b') nextBatch();
    if (key == 'r') {
      if (lastEvent.length()) Serial.println(lastEvent);
      else notice("No event to replay");
    }
  }
  if (millis() - lastDisplay >= 250) {
    lastDisplay = millis();
    char line[17];
    snprintf(line, sizeof(line), "SIM B%02u %s", station.batch % 100, station.stable() ? "STABLE" : "WAIT");
    lcd.setCursor(0, 0); lcd.print("                "); lcd.setCursor(0, 0); lcd.print(line);
    lcd.setCursor(0, 1); lcd.print("                "); lcd.setCursor(0, 1);
    if ((long)(messageUntil - millis()) > 0) lcd.print(message.substring(0,16));
    else if (!station.tareSet) lcd.print("Tray -> TARE");
    else { lcd.print("Net "); lcd.print(station.gross - station.tare, 2); lcd.print(" kg"); }
  }
}

