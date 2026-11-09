import type { LandingToCorrect } from "./landing-capture-wizard";

export type Site = { id: string; name: string; capabilities: string[] };
export type Participant = {
  id: string;
  displayName: string;
  externalReference: string | null;
  membershipState: string;
  bmuMemberReference: string | null;
  kefsFisherReference: string | null;
  fishingLicenceReference: string | null;
  fishingLicenceState: string;
  fishingLicenceValidUntil: string | null;
  profileSource: string;
  defaultVesselType: string | null;
  defaultVesselLengthM: number | null;
  defaultVesselRegistrationRef: string | null;
  defaultVesselOwnershipReference: string | null;
  defaultGearType: string | null;
  defaultGearCount: number | null;
  linkedToAccount: boolean;
};
export type ReviewEvent = {
  action: string;
  fromStatus: string;
  toStatus: string;
  revision: number;
  reason: string | null;
  actorName: string;
  createdAt: string;
  beforeSnapshot: unknown;
  afterSnapshot: unknown;
};
export type Landing = LandingToCorrect & {
  reference: string;
  participant: LandingToCorrect["participant"] & {
    linkedToAccount: boolean;
    bmuMemberReference?: string | null;
    kefsFisherReference?: string | null;
    fishingLicenceReference?: string | null;
  };
  recordedAt: string;
  vesselLengthM: number | null;
  registrationRef: string | null;
  crewSize: number | null;
  gearType: string | null;
  gearCount: number | null;
  fishingGround: string | null;
  vesselOwnershipReference: string | null;
  durationHours: number | null;
  canVerify: boolean;
  canCorrect: boolean;
  canAnalyseSpecies: boolean;
  reviewEvents: ReviewEvent[];
};
export type WorkspaceView = "capture" | "approvals" | "records" | "trips";
export type ReviewDecision =
  "verify" | "return" | "approve_correction" | "reject_correction";
