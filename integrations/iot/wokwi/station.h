#pragma once
#include <math.h>
#include <stdint.h>

// Pure simulator state; no hardware accuracy or application verification.
struct Station {
  float samples[8] = {};
  unsigned count = 0, cursor = 0, batch = 1;
  float gross = 0, tare = 0;
  bool tareSet = false;
  void sample(float kg) {
    gross = kg;
    samples[cursor] = kg;
    cursor = (cursor + 1) % 8;
    if (count < 8) ++count;
  }
  bool stable() const {
    if (count < 8) return false;
    float low = samples[0], high = samples[0];
    for (unsigned i = 0; i < 8; ++i) {
      if (!isfinite(samples[i]) || samples[i] < 0 || samples[i] > 50) return false;
      if (samples[i] < low) low = samples[i];
      if (samples[i] > high) high = samples[i];
    }
    return high - low <= 0.02f;
  }
  bool setTare() {
    if (!stable()) return false;
    tare = gross; tareSet = true; return true;
  }
  bool captureAllowed() const {
    return stable() && tareSet && gross >= tare && gross - tare > 0.005f;
  }
  void nextBatch() {
    ++batch; tare = 0; tareSet = false; count = cursor = 0;
  }
};

