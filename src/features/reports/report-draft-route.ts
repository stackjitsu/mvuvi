export function reportDraftRouteKey(draftId: string | undefined): string {
  return draftId === undefined ? "new" : `draft:${draftId}`;
}

export function isDraftLoadedForRoute(
  draftId: string | undefined,
  loadedRouteKey: string | null,
  loadedDraftIdForRoute: string | null,
  activeDraftId: string | null,
): boolean {
  return (
    loadedRouteKey === reportDraftRouteKey(draftId) &&
    loadedDraftIdForRoute !== null &&
    loadedDraftIdForRoute === activeDraftId &&
    (draftId === undefined || loadedDraftIdForRoute === draftId)
  );
}

export function canSaveLocalDraft({
  busy,
  draftReady,
  draftRouteReady,
  submittedSuccessfully,
}: {
  busy: boolean;
  draftReady: boolean;
  draftRouteReady: boolean;
  submittedSuccessfully: boolean;
}): boolean {
  return draftReady && draftRouteReady && !busy && !submittedSuccessfully;
}

export function nextDraftIdempotencyKey(
  currentKey: string | null,
  savedKey: string | null,
  createKey: () => string,
): string {
  return currentKey ?? savedKey ?? createKey();
}
