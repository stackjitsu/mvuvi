#include "bin_level.h"
#include <assert.h>
#include <math.h>
#include <stdio.h>

int main() {
  const BinCalibration calibration = {90.0f, 10.0f};
  float fill = -1.0f;
  assert(distanceToFillPercent(90.0f, calibration, fill) && fill == 0.0f);
  assert(distanceToFillPercent(10.0f, calibration, fill) && fill == 100.0f);
  assert(distanceToFillPercent(50.0f, calibration, fill) && fill == 50.0f);
  assert(distanceToFillPercent(120.0f, calibration, fill) && fill == 0.0f);
  assert(distanceToFillPercent(2.0f, calibration, fill) && fill == 100.0f);
  assert(!distanceToFillPercent(0.0f, calibration, fill));
  assert(!distanceToFillPercent(NAN, calibration, fill));
  const BinCalibration invalidCalibration = {10.0f, 90.0f};
  assert(!distanceToFillPercent(30.0f, invalidCalibration, fill));

  const float nanValue = nanf("");
  const float samples[] = {42.0f, 41.0f, nanValue, 43.0f, 1000.0f};
  float median = -1.0f;
  size_t validCount = 0;
  assert(medianValidDistance(samples, 5, median, validCount));
  assert(validCount == 3 && fabsf(median - 42.0f) < 0.001f);

  const float tooFew[] = {42.0f, nanValue, 1000.0f, nanValue, 43.0f};
  assert(!medianValidDistance(tooFew, 5, median, validCount));
  assert(validCount == 2);
  assert(!medianValidDistance(samples, 6, median, validCount));

  puts("Bin-level checks passed: calibration, clamping, invalid values and median filtering.");
  return 0;
}
