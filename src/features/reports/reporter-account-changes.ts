const REPORTER_ACCOUNT_CHANNEL = "mvuvi-reporter-account-changes";
const REPORTER_ACCOUNT_CHANGED = "reporter-account-changed";

export function subscribeToReporterAccountChanges(
  callback: () => void,
): () => void {
  if (
    typeof window === "undefined" ||
    typeof BroadcastChannel === "undefined"
  ) {
    return () => undefined;
  }

  const channel = new BroadcastChannel(REPORTER_ACCOUNT_CHANNEL);
  const handleMessage = (event: MessageEvent<unknown>) => {
    if (
      typeof event.data === "object" &&
      event.data !== null &&
      "type" in event.data &&
      event.data.type === REPORTER_ACCOUNT_CHANGED
    ) {
      callback();
    }
  };
  channel.addEventListener("message", handleMessage);

  return () => {
    channel.removeEventListener("message", handleMessage);
    channel.close();
  };
}

export function notifyReporterAccountChanged(): void {
  if (
    typeof window === "undefined" ||
    typeof BroadcastChannel === "undefined"
  ) {
    return;
  }

  const channel = new BroadcastChannel(REPORTER_ACCOUNT_CHANNEL);
  channel.postMessage({ type: REPORTER_ACCOUNT_CHANGED });
  channel.close();
}
