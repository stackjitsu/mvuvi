#pragma once

#include <math.h>
#include <stdint.h>

const uint32_t STALE_AFTER_MS = 10000;

struct Position {
  double latitude;
  double longitude;
};

enum class FixStatus { Waiting, Current, NoFix, Stale };

struct Tracker {
  Position position;
  uint32_t fixUptimeMs;
  bool hasPosition;
  bool signalAvailable;
  bool fixAvailable;

  Tracker() : fixUptimeMs(0), hasPosition(false), signalAvailable(true),
              fixAvailable(false) { position.latitude = 0; position.longitude = 0; }

  void setSignalAvailable(bool available) {
    signalAvailable = available;
    if (!available) fixAvailable = false;
  }

  bool accept(Position candidate, uint32_t now) {
    if (!signalAvailable || !isfinite(candidate.latitude) ||
        !isfinite(candidate.longitude) || candidate.latitude < -90 ||
        candidate.latitude > 90 || candidate.longitude < -180 ||
        candidate.longitude > 180) return false;
    position = candidate;
    fixUptimeMs = now;
    hasPosition = true;
    fixAvailable = true;
    return true;
  }

  uint32_t ageMs(uint32_t now) const { return now - fixUptimeMs; }

  FixStatus status(uint32_t now) const {
    if (!hasPosition) return FixStatus::Waiting;
    if (ageMs(now) >= STALE_AFTER_MS) return FixStatus::Stale;
    if (!signalAvailable || !fixAvailable) return FixStatus::NoFix;
    return FixStatus::Current;
  }
};

inline const char *statusName(FixStatus status) {
  switch (status) {
    case FixStatus::Current: return "current";
    case FixStatus::NoFix: return "no_fix";
    case FixStatus::Stale: return "stale";
    default: return "waiting_for_fix";
  }
}

const uint32_t POSITION_INTERVAL_MS = 15000;
const uint32_t SOS_INTERVAL_MS = 5000;
const uint32_t SOS_HOLD_MS = 3000;

struct HoldButton {
  bool down;
  bool fired;
  uint32_t pressedAt;
  HoldButton() : down(false), fired(false), pressedAt(0) {}
  bool update(bool pressed, uint32_t now) {
    if (!pressed) { down = false; fired = false; return false; }
    if (!down) { down = true; pressedAt = now; }
    if (!fired && uint32_t(now - pressedAt) >= SOS_HOLD_MS) {
      fired = true;
      return true;
    }
    return false;
  }
};

struct Emergency {
  bool active;
  bool cancellationPending;
  bool serverReceived;
  bool humanAcknowledged;
  Emergency() : active(false), cancellationPending(false),
                serverReceived(false), humanAcknowledged(false) {}
  bool activate() {
    if (active || cancellationPending) return false;
    active = true;
    serverReceived = false;
    humanAcknowledged = false;
    return true;
  }
  bool acknowledgeHuman() {
    if (!active || !serverReceived) return false;
    humanAcknowledged = true;
    return true;
  }
  bool cancel() {
    if (!active) return false;
    active = false;
    cancellationPending = true;
    return true;
  }
  void acknowledgeServer(bool cancellation) {
    if (cancellation && cancellationPending) {
      cancellationPending = false;
      serverReceived = false;
      humanAcknowledged = false;
    } else if (!cancellation && active) serverReceived = true;
  }
  uint32_t intervalMs() const {
    return active || cancellationPending ? SOS_INTERVAL_MS : POSITION_INTERVAL_MS;
  }
};

struct SendSchedule {
  uint32_t lastQueuedAt;
  SendSchedule() : lastQueuedAt(0) {}
  bool due(uint32_t now, const Emergency &emergency) const {
    return uint32_t(now - lastQueuedAt) >= emergency.intervalMs();
  }
};
