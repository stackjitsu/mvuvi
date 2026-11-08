#pragma once
#include "Arduino.h"
class LiquidCrystal_I2C {
 public:
  std::string lines[4];
  uint8_t row;
  LiquidCrystal_I2C(int, int, int) : row(0) {}
  void init() {}
  void backlight() {}
  void setCursor(int, uint8_t target) { row = target; lines[row] = ""; }
  void print(const String &text) { lines[row] += text.value; }
  void print(char text) { lines[row] += text; }
};
