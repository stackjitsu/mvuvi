#include "station.h"
#include <assert.h>
#include <stdio.h>

static void settle(Station &s, float kg) {
  for (int i = 0; i < 8; ++i) s.sample(kg);
}
int main() {
  Station s;
  assert(!s.stable() && !s.captureAllowed());
  settle(s, 2.0f);
  assert(s.setTare());
  assert(!s.captureAllowed()); // tray alone is not a fish capture
  s.sample(26.0f);
  assert(!s.stable()); // a changed load must settle
  settle(s, 26.0f);
  assert(s.captureAllowed() && fabsf((s.gross - s.tare) - 24.0f) < 0.001f);
  settle(s, 1.0f);
  assert(!s.captureAllowed()); // gross below container tare
  settle(s, 51.0f);
  assert(!s.stable() && !s.captureAllowed());
  settle(s, NAN);
  assert(!s.stable());
  settle(s, 26.0f);
  s.nextBatch();
  assert(s.batch == 2 && !s.tareSet && s.count == 0 && !s.captureAllowed());
  settle(s, 0.0f);
  assert(s.setTare());
  settle(s, 5.0f);
  assert(s.captureAllowed());
  puts("Station state checks passed: settling, tare, capture, invalid input and batch isolation.");
}
