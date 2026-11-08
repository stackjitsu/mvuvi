#pragma once
#include <stdint.h>
#include <stdlib.h>
#include <stdio.h>
#include <stdarg.h>
#include <string.h>
#include <time.h>
#include <string>
#include <sstream>
#include <iomanip>

#define HIGH 1
#define LOW 0
#define INPUT_PULLUP 2
extern uint32_t testMillis;
extern int testPins[40];
inline uint32_t millis() { return testMillis; }
inline int digitalRead(uint8_t pin) { return testPins[pin]; }
inline void pinMode(uint8_t, int) {}
inline void delay(int) {}
inline struct tm *gmtime_r(const time_t *seconds, struct tm *out) {
  *out = *gmtime(seconds); return out;
}

class String {
 public:
  std::string value;
  String() {}
  String(const char *text) : value(text) {}
  String(const std::string &text) : value(text) {}
  String(int number) { std::ostringstream out; out << number; value = out.str(); }
  String(unsigned int number) { std::ostringstream out; out << number; value = out.str(); }
  String(unsigned long number) { std::ostringstream out; out << number; value = out.str(); }
  String(double number, int digits) {
    std::ostringstream out; out << std::fixed << std::setprecision(digits) << number; value = out.str();
  }
  size_t length() const { return value.length(); }
  const char *c_str() const { return value.c_str(); }
  char operator[](size_t index) const { return value[index]; }
  String substring(size_t from, size_t to = std::string::npos) const {
    return value.substr(from, to == std::string::npos ? to : to - from);
  }
  int indexOf(char needle, size_t from = 0) const {
    size_t index = value.find(needle, from);
    return index == std::string::npos ? -1 : int(index);
  }
  int indexOf(const char *needle) const {
    size_t index = value.find(needle);
    return index == std::string::npos ? -1 : int(index);
  }
  String &operator+=(const String &other) { value += other.value; return *this; }
};
inline String operator+(const String &a, const String &b) { return a.value + b.value; }
inline bool operator==(const String &a, const String &b) { return a.value == b.value; }
inline bool operator!=(const String &a, const String &b) { return !(a == b); }

struct TestSerial {
  std::string output;
  void begin(int) {}
  int available() { return 0; }
  int read() { return -1; }
  void println(const String &line) { output += line.value + "\n"; }
  void printf(const char *format, ...) {
    char line[4096]; va_list args; va_start(args, format);
    vsnprintf(line, sizeof(line), format, args); va_end(args); output += line;
  }
};
extern TestSerial Serial;
