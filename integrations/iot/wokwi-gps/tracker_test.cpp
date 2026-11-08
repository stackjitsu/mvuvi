#include <assert.h>
#include <stdio.h>
#include "tracker.h"

int main() {
  Tracker tracker;
  assert(tracker.status(0) == FixStatus::Waiting);
  tracker.setSignalAvailable(false);
  assert(!tracker.accept({-4.06, 39.71}, 0));
  assert(tracker.status(50000) == FixStatus::Waiting);
  tracker.setSignalAvailable(true);
  assert(tracker.accept({-4.06, 39.71}, 100));
  assert(tracker.status(10099) == FixStatus::Current);
  assert(tracker.status(10100) == FixStatus::Stale);
  tracker.setSignalAvailable(false);
  assert(tracker.status(101) == FixStatus::NoFix);
  assert(!tracker.accept({0, 0}, 200));
  assert(tracker.position.latitude == -4.06);
  tracker.setSignalAvailable(true);
  assert(tracker.status(201) == FixStatus::NoFix);
  assert(tracker.status(10100) == FixStatus::Stale);
  assert(tracker.accept({-4.05, 39.72}, 10200));
  assert(tracker.status(10200) == FixStatus::Current);
  assert(!tracker.accept({NAN, 0}, 10300));
  assert(!tracker.accept({0, INFINITY}, 10300));
  assert(!tracker.accept({-91, 0}, 10300));
  assert(!tracker.accept({0, 181}, 10300));
  assert(tracker.fixUptimeMs == 10200);
  assert(tracker.accept({0, 0}, uint32_t(0xffffffffUL) - 100));
  assert(tracker.ageMs(99) == 200);
  assert(tracker.status(99) == FixStatus::Current);
  for (int lat = -200; lat <= 200; ++lat) {
    for (int lon = -300; lon <= 300; ++lon) {
      const bool expected = lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
      assert(tracker.accept({double(lat), double(lon)}, 500) == expected);
    }
  }
  HoldButton button;
  assert(!button.update(true, 100));
  assert(!button.update(true, 3099));
  assert(button.update(true, 3100));
  assert(!button.update(true, 9000));
  assert(!button.update(false, 9001));
  assert(!button.update(true, 9100));
  assert(!button.update(false, 9200)); // Short press is ignored.
  assert(!button.update(true, uint32_t(0xffffffffUL) - 1000));
  assert(button.update(true, 1999)); // Long press survives millis rollover.

  Emergency alert;
  SendSchedule schedule;
  assert(!schedule.due(14999, alert));
  assert(schedule.due(15000, alert));
  assert(!alert.acknowledgeHuman());
  assert(alert.activate());
  assert(!alert.activate()); // Repeated holds cannot overwrite an incident.
  assert(alert.intervalMs() == 5000);
  assert(!alert.acknowledgeHuman());
  alert.acknowledgeServer(false);
  assert(alert.serverReceived && !alert.humanAcknowledged);
  assert(alert.active && alert.acknowledgeHuman());
  assert(alert.active && alert.humanAcknowledged);
  schedule.lastQueuedAt = 30000;
  assert(!schedule.due(34999, alert));
  assert(schedule.due(35000, alert));
  assert(alert.cancel());
  assert(!alert.active && alert.cancellationPending);
  assert(!alert.activate());
  assert(!alert.acknowledgeHuman());
  alert.acknowledgeServer(false); // Old SOS receipt cannot clear pending cancellation.
  assert(alert.cancellationPending);
  alert.acknowledgeServer(true);
  assert(!alert.cancellationPending && !alert.serverReceived && !alert.humanAcknowledged);
  assert(alert.intervalMs() == 15000);
  assert(alert.activate());
  assert(!alert.humanAcknowledged && !alert.serverReceived);
  schedule.lastQueuedAt = uint32_t(0xffffffffUL) - 1000;
  assert(!schedule.due(3998, alert));
  assert(schedule.due(3999, alert));
  puts("PASS: GPS states, 241001 coordinates, long-press/rollover, 15s/5s timing, distinct acknowledgements and cancellation");
}
