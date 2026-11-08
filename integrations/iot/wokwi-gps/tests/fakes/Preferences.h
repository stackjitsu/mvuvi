#pragma once
#include "Arduino.h"
#include <map>
extern std::map<std::string, String> testFlash;
extern bool testStorageFailure;
class Preferences {
 public:
  bool begin(const char *, bool) { return true; }
  size_t putString(const char *key, const String &value) {
    if (testStorageFailure) return 0;
    testFlash[key] = value; return value.length();
  }
  String getString(const char *key, const char *fallback) {
    return testFlash.count(key) ? testFlash[key] : String(fallback);
  }
};
