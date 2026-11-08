// When a checker marks a sale as received, the date is set once. It is kept
// while the status stays "received" and cleared when the status moves away.
// A checker at the BMU station sets it (see saleStatusSetById); it records
// when money was marked received, not proof of a verified payment.
export function resolveSaleReceivedAt(
  previous: { saleStatus: string; saleReceivedAt: Date | null },
  nextStatus: string,
  now: Date,
): Date | null {
  if (nextStatus !== "received") return null;
  if (previous.saleStatus === "received" && previous.saleReceivedAt)
    return previous.saleReceivedAt;
  return now;
}
