"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  emptyLandingFilters,
  landingFilterParams,
  type LandingFilterValues,
} from "./landing-filters";
import type { LookupStatus } from "./record-lookup";
import type { Landing } from "./landing-types";

const RECORDS_PAGE_SIZE = 25;

export type RecordsState = "idle" | "loading" | "more" | "error";

// Records tab: filtered, cursor-paged list, separate from the default list
// that feeds the approvals queue, plus lookup by landing number.
export function useLandingRecords(siteId: string) {
  const [filters, setFilters] =
    useState<LandingFilterValues>(emptyLandingFilters);
  const [records, setRecords] = useState<Landing[]>([]);
  const [recordsCursor, setRecordsCursor] = useState<string | null>(null);
  const [recordsState, setRecordsState] = useState<RecordsState>("idle");
  const recordsRequest = useRef(0);
  const [lookupStatus, setLookupStatus] = useState<LookupStatus>("idle");
  const [lookupNumber, setLookupNumber] = useState("");
  const [lookupLanding, setLookupLanding] = useState<Landing | null>(null);
  const lookupRequest = useRef(0);

  const loadRecords = useCallback(
    async (
      selectedSiteId: string,
      applied: LandingFilterValues,
      cursor: string | null,
    ) => {
      const request = ++recordsRequest.current;
      setRecordsState(cursor ? "more" : "loading");
      try {
        const params = landingFilterParams(applied);
        params.set("limit", String(RECORDS_PAGE_SIZE));
        if (cursor) params.set("cursor", cursor);
        const response = await fetch(
          `/api/v1/ops/sites/${encodeURIComponent(selectedSiteId)}/landings?${params}`,
          { credentials: "same-origin", cache: "no-store" },
        );
        if (!response.ok) throw new Error("Records unavailable");
        const result = (await response.json()) as {
          items: Landing[];
          nextCursor?: string | null;
        };
        if (request !== recordsRequest.current) return;
        setRecords((current) =>
          cursor
            ? [
                ...current,
                ...result.items.filter(
                  (item) => !current.some((known) => known.id === item.id),
                ),
              ]
            : result.items,
        );
        setRecordsCursor(result.nextCursor ?? null);
        setRecordsState("idle");
      } catch {
        if (request === recordsRequest.current) setRecordsState("error");
      }
    },
    [],
  );

  const runLookup = useCallback(
    async (selectedSiteId: string, value: string) => {
      const request = ++lookupRequest.current;
      setLookupNumber(value);
      setLookupStatus("searching");
      try {
        const response = await fetch(
          `/api/v1/ops/sites/${encodeURIComponent(selectedSiteId)}/landings?${new URLSearchParams({ number: value })}`,
          { credentials: "same-origin", cache: "no-store" },
        );
        if (!response.ok) throw new Error("Lookup unavailable");
        const result = (await response.json()) as { items: Landing[] };
        if (request !== lookupRequest.current) return;
        setLookupLanding(result.items[0] ?? null);
        setLookupStatus(result.items[0] ? "found" : "not_found");
      } catch {
        if (request === lookupRequest.current) {
          setLookupLanding(null);
          setLookupStatus("error");
        }
      }
    },
    [],
  );

  function clearLookup() {
    lookupRequest.current++;
    setLookupNumber("");
    setLookupLanding(null);
    setLookupStatus("idle");
  }

  useEffect(() => {
    if (!siteId) return;
    const timer = window.setTimeout(
      () => void loadRecords(siteId, filters, null),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [siteId, filters, loadRecords]);

  // Reload the list and any open lookup after a review or capture.
  function refresh() {
    if (!siteId) return;
    void loadRecords(siteId, filters, null);
    if (lookupNumber) void runLookup(siteId, lookupNumber);
  }

  // Forget everything when the attendant switches site.
  function reset() {
    clearLookup();
    setRecords([]);
    setRecordsCursor(null);
  }

  return {
    filters,
    setFilters,
    records,
    recordsCursor,
    recordsState,
    loadMore: () => {
      if (siteId && recordsCursor)
        void loadRecords(siteId, filters, recordsCursor);
    },
    lookupStatus,
    lookupNumber,
    lookupLanding,
    search: (value: string) => void runLookup(siteId, value),
    clearLookup,
    refresh,
    reset,
  };
}

export type LandingRecords = ReturnType<typeof useLandingRecords>;
