// Handoff states for an environmental referral. The app records what an
// operator reports; it never dispatches a referral itself.
export const referralActions = [
  "sent_by_operator",
  "acknowledged",
  "actioned",
  "returned",
] as const;

export type ReferralAction = (typeof referralActions)[number];
export type ReferralStatus = "prepared" | ReferralAction;

const allowedFrom: Record<ReferralStatus, readonly ReferralAction[]> = {
  prepared: ["sent_by_operator"],
  sent_by_operator: ["acknowledged", "returned"],
  acknowledged: ["actioned", "returned"],
  actioned: [],
  returned: ["sent_by_operator"],
};

export function isReferralAction(value: unknown): value is ReferralAction {
  return (referralActions as readonly unknown[]).includes(value);
}

export function nextReferralStatus(
  current: ReferralStatus,
  action: ReferralAction,
): ReferralStatus | null {
  return allowedFrom[current].includes(action) ? action : null;
}

// Who a referral is intended for. A category, never an unverified contact.
export const referralRecipientCategories = [
  "site_partner",
  "local_authority",
  "environmental_agency",
] as const;

export type ReferralRecipientCategory =
  (typeof referralRecipientCategories)[number];

export function isReferralRecipientCategory(
  value: unknown,
): value is ReferralRecipientCategory {
  return (referralRecipientCategories as readonly unknown[]).includes(value);
}
