# MVUVI-NEXT-CONTRACTS-01 — proposed contract fixtures

**Fixture status: PROPOSED for review. None is accepted implementation or field-acceptance evidence.** IDs, actor IDs, media hashes, and coordinates below are synthetic; no credentials or personal data are present. `status` is the proposed HTTP outcome, and `code` is the proposed stable application code.

## 1. Valid landing with two species batches

```json
{
  "fixture": "valid_landing_two_species",
  "status": "PROPOSED",
  "request": {
    "method": "POST",
    "path": "/api/v1/ops/sites/site_test_001/landings",
    "headers": { "Idempotency-Key": "idem_landing_001" },
    "actor": "user_test_attendant",
    "capability": "landing_attendant",
    "body": {
      "participantId": "participant_test_001",
      "occurredAt": "2026-11-09T06:30:00+03:00",
      "tripContext": {
        "vesselType": { "value": "canoe", "state": "known" },
        "lengthM": { "value": 7.25, "unit": "m", "state": "known" },
        "registrationReference": { "value": "reg_test_001", "state": "known" },
        "ownershipReference": { "value": null, "state": "unknown" },
        "crewCount": { "value": 4, "unit": "persons", "state": "known" },
        "fishingGround": {
          "reference": "ground_test_001",
          "restrictedDescription": null,
          "state": "known",
          "disclosure": "restricted"
        },
        "gear": {
          "type": "gillnet",
          "count": 2,
          "countUnit": "items",
          "state": "known"
        },
        "duration": { "value": 6.5, "unit": "h", "state": "known" }
      },
      "batches": [
        {
          "batchId": "batch_test_001",
          "speciesName": "species_alpha",
          "measurement": {
            "source": "manual",
            "readingBasis": "gross_with_separate_tare",
            "grossKg": 26,
            "tareKg": 2
          }
        },
        {
          "batchId": "batch_test_002",
          "speciesName": "species_beta",
          "measurement": {
            "source": "manual",
            "readingBasis": "gross_with_separate_tare",
            "grossKg": 14,
            "tareKg": 1.5
          }
        }
      ]
    }
  },
  "expected": {
    "status": 201,
    "code": "LANDING_CREATED",
    "state": "pending",
    "netKg": [24, 12.5],
    "slip": "nonfinancial"
  }
}
```

## 2. Valid landing with explicit missing-value states

```json
{
  "fixture": "missing_value_trip_context",
  "status": "PROPOSED",
  "request": {
    "method": "POST",
    "path": "/api/v1/ops/sites/site_test_001/landings",
    "headers": { "Idempotency-Key": "idem_landing_002" },
    "actor": "user_test_attendant",
    "body": {
      "participantId": "participant_test_002",
      "occurredAt": "2026-11-09T07:00:00+03:00",
      "tripContext": {
        "vesselType": { "value": null, "state": "not_collected" },
        "lengthM": { "value": null, "unit": "m", "state": "unknown" },
        "registrationReference": { "value": null, "state": "not_applicable" },
        "ownershipReference": { "value": null, "state": "unknown" },
        "crewCount": {
          "value": null,
          "unit": "persons",
          "state": "not_collected"
        },
        "fishingGround": {
          "reference": null,
          "restrictedDescription": null,
          "state": "unknown",
          "disclosure": "restricted"
        },
        "gear": {
          "type": null,
          "count": null,
          "countUnit": "items",
          "state": "not_collected"
        },
        "duration": { "value": null, "unit": "h", "state": "not_collected" }
      },
      "batches": [
        {
          "batchId": "batch_test_003",
          "speciesName": "species_alpha",
          "measurement": {
            "source": "reported_later",
            "readingBasis": "net_only",
            "netKg": 8.25
          }
        }
      ]
    }
  },
  "expected": {
    "status": 201,
    "code": "LANDING_CREATED",
    "state": "pending",
    "reportedLater": true,
    "deviceCapture": false
  }
}
```

## 3. Valid manual measurement

```json
{
  "fixture": "valid_manual_measurement",
  "status": "PROPOSED",
  "request": {
    "method": "POST",
    "path": "/api/v1/ops/sites/site_test_001/batches/batch_test_004/measurements/manual",
    "headers": { "Idempotency-Key": "idem_measurement_manual_001" },
    "actor": "user_test_attendant",
    "body": {
      "source": "manual",
      "capturedAt": "2026-11-09T08:01:00+03:00",
      "readingBasis": "gross_with_separate_tare",
      "grossKg": 26,
      "tareKg": 2
    }
  },
  "expected": {
    "status": 201,
    "code": "MEASUREMENT_ACCEPTED",
    "source": "manual",
    "grossKg": 26,
    "tareKg": 2,
    "netKg": 24,
    "unit": "kg",
    "weigher": "user_test_attendant"
  }
}
```

## 4. Valid simulated measurement

```json
{
  "fixture": "valid_simulated_measurement",
  "status": "PROPOSED",
  "request": {
    "method": "POST",
    "path": "/api/v1/ops/measurement-ingress/v1/events",
    "actor": "connector_test_simulator",
    "authContext": "approved_synthetic_connector_context",
    "body": {
      "eventId": "event_test_001",
      "connectorId": "connector_test_001",
      "deviceId": "device_test_sim_001",
      "stationContextId": "station_test_001",
      "stationBindingRevision": 3,
      "batchRef": "batch_test_005",
      "capturedAt": "2026-11-09T08:10:00+03:00",
      "sequence": 7,
      "unit": "kg",
      "stable": true,
      "readingBasis": "gross_with_separate_tare",
      "grossKg": 26,
      "tareKg": 2
    }
  },
  "expected": {
    "status": 201,
    "code": "MEASUREMENT_ACCEPTED",
    "source": "simulated",
    "netKg": 24,
    "receivedAt": "server_assigned",
    "deviceIdAloneTrust": false
  }
}
```

## 5. Duplicate replay

```json
{
  "fixture": "duplicate_replay",
  "status": "PROPOSED",
  "request": {
    "method": "POST",
    "path": "/api/v1/ops/measurement-ingress/v1/events",
    "authContext": "approved_synthetic_connector_context",
    "body": {
      "eventId": "event_test_001",
      "connectorId": "connector_test_001",
      "deviceId": "device_test_sim_001",
      "stationContextId": "station_test_001",
      "stationBindingRevision": 3,
      "batchRef": "batch_test_005",
      "capturedAt": "2026-11-09T08:10:00+03:00",
      "sequence": 7,
      "unit": "kg",
      "stable": true,
      "readingBasis": "gross_with_separate_tare",
      "grossKg": 26,
      "tareKg": 2
    }
  },
  "expected": {
    "status": 200,
    "code": "MEASUREMENT_REPLAY",
    "replay": true,
    "newBatchRows": 0
  }
}
```

## 6. Changed-payload conflict

```json
{
  "fixture": "changed_payload_conflict",
  "status": "PROPOSED",
  "request": {
    "method": "POST",
    "path": "/api/v1/ops/measurement-ingress/v1/events",
    "authContext": "approved_synthetic_connector_context",
    "body": {
      "eventId": "event_test_001",
      "connectorId": "connector_test_001",
      "deviceId": "device_test_sim_001",
      "stationContextId": "station_test_001",
      "stationBindingRevision": 3,
      "batchRef": "batch_test_005",
      "capturedAt": "2026-11-09T08:10:00+03:00",
      "sequence": 7,
      "unit": "kg",
      "stable": true,
      "readingBasis": "gross_with_separate_tare",
      "grossKg": 27,
      "tareKg": 2
    }
  },
  "expected": {
    "status": 409,
    "code": "MEASUREMENT_CONFLICT",
    "replay": false,
    "newBatchRows": 0
  }
}
```

## 7. Invalid tare

```json
{
  "fixture": "invalid_tare",
  "status": "PROPOSED",
  "request": {
    "method": "POST",
    "path": "/api/v1/ops/sites/site_test_001/batches/batch_test_006/measurements/manual",
    "headers": { "Idempotency-Key": "idem_measurement_invalid_001" },
    "actor": "user_test_attendant",
    "body": {
      "source": "manual",
      "readingBasis": "gross_with_separate_tare",
      "grossKg": 2,
      "tareKg": 2.5
    }
  },
  "expected": {
    "status": 422,
    "code": "TARE_EXCEEDS_GROSS",
    "batchChanged": false
  }
}
```

## 8. Stale station binding

```json
{
  "fixture": "stale_station_binding",
  "status": "PROPOSED",
  "request": {
    "method": "POST",
    "path": "/api/v1/ops/measurement-ingress/v1/events",
    "authContext": "approved_synthetic_connector_context",
    "body": {
      "eventId": "event_test_002",
      "connectorId": "connector_test_001",
      "deviceId": "device_test_sim_001",
      "stationContextId": "station_test_001",
      "stationBindingRevision": 2,
      "batchRef": "batch_test_005",
      "capturedAt": "2026-11-09T08:20:00+03:00",
      "unit": "kg",
      "stable": true,
      "readingBasis": "gross_with_separate_tare",
      "grossKg": 10,
      "tareKg": 1
    }
  },
  "expected": {
    "status": 409,
    "code": "STATION_BINDING_STALE",
    "batchChanged": false
  }
}
```

## 9. Denied checker self-verification

```json
{
  "fixture": "denied_checker_self_verification",
  "status": "PROPOSED",
  "request": {
    "method": "POST",
    "path": "/api/v1/ops/sites/site_test_001/landings/landing_test_001/verify",
    "actor": "user_test_attendant",
    "capability": "landing_checker",
    "body": { "expectedRevision": 0, "decision": "verified" },
    "record": {
      "collector": "user_test_attendant",
      "weigher": "user_test_attendant",
      "checker": null,
      "fixtureMarker": null
    }
  },
  "expected": {
    "status": 403,
    "code": "SEPARATION_REQUIRED",
    "stateUnchanged": true
  }
}
```

## 10. Environmental survey with unknown GPS

```json
{
  "fixture": "environmental_survey_unknown_gps",
  "status": "PROPOSED",
  "request": {
    "method": "POST",
    "path": "/api/v1/ops/sites/site_test_001/surveys",
    "actor": "user_test_environment_operator",
    "capability": "environment_operator",
    "multipart": {
      "media": {
        "mediaType": "image/jpeg",
        "sha256": "sha256_test_image_001",
        "bytes": "synthetic_fixture_bytes"
      },
      "metadata": {
        "surveyReference": "survey_test_001",
        "sourceType": "imported_media",
        "capturedAt": null,
        "cameraPosition": null,
        "observationPosition": null,
        "positionStatus": "unknown",
        "accuracyMeters": null,
        "provenance": {
          "importMethod": "test_card_export",
          "originalPreserved": true
        }
      }
    }
  },
  "expected": {
    "status": 201,
    "code": "SURVEY_ACCEPTED",
    "cameraPosition": null,
    "observationPosition": null,
    "positionStatus": "unknown",
    "aiSuggestion": null,
    "reviewState": "pending"
  }
}
```

## 11. Reviewed referral export

```json
{
  "fixture": "reviewed_referral_export",
  "status": "PROPOSED",
  "request": {
    "method": "GET",
    "path": "/api/v1/ops/sites/site_test_001/surveys/survey_test_001/referral",
    "actor": "user_test_environment_reviewer",
    "capability": "environment_reviewer",
    "record": {
      "reviewStatus": "reviewed",
      "reviewedBy": "user_test_environment_reviewer_2",
      "reviewedAt": "2026-11-09T09:00:00+03:00",
      "referralStatus": "prepared"
    }
  },
  "expected": {
    "status": 200,
    "code": "REFERRAL_EXPORT_READY",
    "contentDisposition": "private_download",
    "dispatch": "none",
    "externalState": "not_submitted",
    "includesPrivateCatchIncome": false
  }
}
```

## 12. Attributed external-event records

```json
{
  "fixture": "external_event_records",
  "status": "PROPOSED",
  "request": {
    "method": "POST",
    "path": "/api/v1/ops/sites/site_test_001/referrals/referral_test_001/external-events",
    "actor": "user_test_environment_reviewer",
    "capability": "environment_reviewer",
    "events": [
      {
        "eventType": "sent_manual",
        "recordedAt": "2026-11-09T10:00:00+03:00",
        "externalAt": "2026-11-09T09:55:00+03:00",
        "channel": "approved_manual_channel",
        "contactReference": "contact_ref_test_001",
        "evidenceIds": ["evidence_test_001"]
      },
      {
        "eventType": "acknowledged_external",
        "recordedAt": "2026-11-09T11:00:00+03:00",
        "externalAt": "2026-11-09T10:45:00+03:00",
        "channel": "approved_manual_channel",
        "contactReference": "contact_ref_test_001",
        "evidenceIds": ["evidence_test_002"]
      },
      {
        "eventType": "action_reported",
        "recordedAt": "2026-11-10T12:00:00+03:00",
        "externalAt": null,
        "channel": "approved_manual_channel",
        "contactReference": "contact_ref_test_001",
        "evidenceIds": ["evidence_test_003"]
      },
      {
        "eventType": "resolution_evidence_recorded",
        "recordedAt": "2026-11-11T12:00:00+03:00",
        "externalAt": null,
        "channel": "approved_manual_channel",
        "contactReference": "contact_ref_test_001",
        "evidenceIds": ["evidence_test_004"]
      }
    ]
  },
  "expected": {
    "status": 201,
    "code": "EXTERNAL_EVENT_RECORDED",
    "automaticDispatch": false,
    "automaticAcknowledgement": false,
    "automaticResolution": false,
    "eachEventAttributed": true
  }
}
```

## Fixture acceptance rule

The examples become acceptance fixtures only after D1–D12 in `README.md` are resolved and the orchestrator records the owner decision/evidence. A successful local synthetic replay is software evidence only; it is not physical scale accuracy, hosted media readiness, legal/field compliance, or field acceptance.
