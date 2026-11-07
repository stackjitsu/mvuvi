#pragma once
#include <math.h>
#include <stddef.h>

struct BinCalibration {
  float emptyDistanceCm;
  float fullDistanceCm;
};

inline bool isPlausibleDistance(float distanceCm) {
  return isfinite(distanceCm) && distanceCm >= 2.0f && distanceCm <= 400.0f;
}

inline bool distanceToFillPercent(float distanceCm,
                                  BinCalibration calibration,
                                  float &fillPercent) {
  if (!isPlausibleDistance(distanceCm) ||
      !isPlausibleDistance(calibration.emptyDistanceCm) ||
      !isPlausibleDistance(calibration.fullDistanceCm) ||
      calibration.fullDistanceCm >= calibration.emptyDistanceCm) {
    return false;
  }

  float ratio = (calibration.emptyDistanceCm - distanceCm) /
                (calibration.emptyDistanceCm - calibration.fullDistanceCm);
  if (ratio < 0.0f) ratio = 0.0f;
  if (ratio > 1.0f) ratio = 1.0f;
  fillPercent = roundf(ratio * 1000.0f) / 10.0f;
  return true;
}

inline bool medianValidDistance(const float *samples, size_t count,
                                float &medianCm, size_t &validCount) {
  if (samples == NULL || count == 0 || count > 5) return false;

  float sorted[5];
  validCount = 0;
  for (size_t i = 0; i < count; ++i) {
    if (!isPlausibleDistance(samples[i])) continue;
    size_t position = validCount;
    while (position > 0 && sorted[position - 1] > samples[i]) {
      sorted[position] = sorted[position - 1];
      --position;
    }
    sorted[position] = samples[i];
    ++validCount;
  }
  if (validCount < 3) return false;

  if (validCount % 2 == 1) {
    medianCm = sorted[validCount / 2];
  } else {
    medianCm = (sorted[validCount / 2 - 1] + sorted[validCount / 2]) / 2.0f;
  }
  return true;
}
