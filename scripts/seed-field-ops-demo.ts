import { hashPassword } from "better-auth/crypto";
import { prisma } from "@/db/client";

const connection = process.env.DATABASE_URL;
const target = connection ? new URL(connection) : null;
if (
  process.env.ALLOW_LOCAL_FIELD_OPS_DEMO !== "1" ||
  target?.hostname !== "127.0.0.1" ||
  target.port !== "55432" ||
  target.pathname !== "/mvuvi_next_test"
) {
  throw new Error(
    "Refusing to seed: require ALLOW_LOCAL_FIELD_OPS_DEMO=1 and the disposable 127.0.0.1:55432/mvuvi_next_test database.",
  );
}

const accounts = [
  {
    id: "local-demo-fisher",
    name: "Local demo fisher",
    email: "fisher-preview@example.test",
    password: "FisherPreviewLocalOnly123!",
    capabilities: [],
  },
  {
    id: "local-bmu-operator",
    name: "Local demo BMU attendant",
    email: "bmu-operator@example.test",
    password: "BMUPreviewLocalOnly123!",
    capabilities: ["landing_attendant", "assistance_coordinator"],
  },
  {
    id: "local-bmu-checker",
    name: "Local demo BMU checker",
    email: "bmu-checker@example.test",
    password: "BMUCheckerLocalOnly123!",
    capabilities: ["landing_checker"],
  },
  {
    id: "local-environment-operator",
    name: "Local demo environmental operator",
    email: "environment-operator@example.test",
    password: "EnvironmentPreviewLocalOnly123!",
    capabilities: ["environment_operator"],
  },
  {
    id: "local-environment-reviewer",
    name: "Local demo environmental reviewer",
    email: "environment-reviewer@example.test",
    password: "EnvironmentReviewerLocalOnly123!",
    capabilities: ["environment_reviewer"],
  },
] as const;

try {
  const site = await prisma.landingSite.upsert({
    where: { id: "local-preview-site" },
    update: { name: "LOCAL DEMO STATION — not a real BMU" },
    create: {
      id: "local-preview-site",
      name: "LOCAL DEMO STATION — not a real BMU",
    },
  });

  for (const account of accounts) {
    const user = await prisma.user.upsert({
      where: { email: account.email },
      update: { name: account.name, emailVerified: true, role: "reporter" },
      create: {
        id: account.id,
        name: account.name,
        email: account.email,
        emailVerified: true,
        role: "reporter",
      },
      select: { id: true },
    });
    const password = await hashPassword(account.password);
    await prisma.account.upsert({
      where: { id: `local-credential-${account.id}` },
      update: {
        accountId: user.id,
        providerId: "credential",
        userId: user.id,
        password,
      },
      create: {
        id: `local-credential-${account.id}`,
        accountId: user.id,
        providerId: "credential",
        userId: user.id,
        password,
      },
    });
    if (account.capabilities.length) {
      await prisma.siteAssignment.upsert({
        where: { siteId_userId: { siteId: site.id, userId: user.id } },
        update: { capabilities: [...account.capabilities] },
        create: {
          siteId: site.id,
          userId: user.id,
          capabilities: [...account.capabilities],
        },
      });
    } else {
      await prisma.siteAssignment.deleteMany({
        where: { siteId: site.id, userId: user.id },
      });
    }
  }

  const fisher = await prisma.user.findUniqueOrThrow({
    where: { email: "fisher-preview@example.test" },
    select: { id: true, name: true },
  });

  const participant = await prisma.landingParticipant.upsert({
    where: { id: "local-preview-participant" },
    update: {
      siteId: site.id,
      userId: fisher.id,
      displayName: fisher.name,
      externalReference: "LOCAL-DEMO-FISHER-001",
      membershipState: "unverified",
      bmuMemberReference: "DEMO-BMU-REF-001",
      kefsFisherReference: "DEMO-KEFS-REF-001",
      fishingLicenceReference: "DEMO-LIC-001",
      fishingLicenceState: "unknown",
      profileSource: "local_demo_self_reported",
      defaultVesselType: "Local demo dhow",
      defaultVesselLengthM: 7.5,
      defaultVesselRegistrationRef: "DEMO-VESSEL-001",
      defaultVesselOwnershipReference: "Demo fisher-owned vessel",
      defaultGearType: "Gillnet (demo)",
      defaultGearCount: 2,
    },
    create: {
      id: "local-preview-participant",
      siteId: site.id,
      userId: fisher.id,
      displayName: fisher.name,
      externalReference: "LOCAL-DEMO-FISHER-001",
      membershipState: "unverified",
      bmuMemberReference: "DEMO-BMU-REF-001",
      kefsFisherReference: "DEMO-KEFS-REF-001",
      fishingLicenceReference: "DEMO-LIC-001",
      fishingLicenceState: "unknown",
      profileSource: "local_demo_self_reported",
      defaultVesselType: "Local demo dhow",
      defaultVesselLengthM: 7.5,
      defaultVesselRegistrationRef: "DEMO-VESSEL-001",
      defaultVesselOwnershipReference: "Demo fisher-owned vessel",
      defaultGearType: "Gillnet (demo)",
      defaultGearCount: 2,
    },
  });

  await prisma.landingParticipant.upsert({
    where: { id: "local-preview-assisted-participant" },
    update: {
      siteId: site.id,
      userId: null,
      displayName: "Local assisted fisher — no account",
      externalReference: "LOCAL-ASSISTED-001",
      membershipState: "unverified",
      profileSource: "local_demo_assisted_unlinked",
    },
    create: {
      id: "local-preview-assisted-participant",
      siteId: site.id,
      userId: null,
      displayName: "Local assisted fisher — no account",
      externalReference: "LOCAL-ASSISTED-001",
      membershipState: "unverified",
      profileSource: "local_demo_assisted_unlinked",
    },
  });

  const existingLanding = await prisma.landing.findUnique({
    where: { id: "local-bmu-landing-1" },
    select: { id: true },
  });
  if (!existingLanding) {
    const operator = await prisma.user.findUniqueOrThrow({
      where: { email: "bmu-operator@example.test" },
      select: { id: true },
    });
    await prisma.landing.create({
      data: {
        id: "local-bmu-landing-1",
        siteId: site.id,
        participantId: participant.id,
        occurredAt: new Date("2026-11-06T04:30:00.000Z"),
        reportedLate: false,
        vesselType: "Local demo dhow",
        vesselLengthM: 7.5,
        registrationRef: "DEMO-VESSEL-001",
        crewSize: 3,
        gearType: "Gillnet (demo)",
        gearCount: 2,
        fishingGround: "LOCAL DEMO AREA",
        vesselOwnershipReference: "Demo fisher-owned vessel",
        durationHours: 4.25,
        recorderId: operator.id,
        idempotencyKey: "LOCAL-BMU-DEMO-LANDING-1",
        requestHash: "LOCAL-DEMO-ONLY-BMU-LANDING",
        batches: {
          create: [
            {
              speciesName: "Demo snapper",
              grossKg: 9,
              tareKg: 0.5,
              netKg: 8.5,
              measurementSource: "manual",
              recordedById: operator.id,
            },
            {
              speciesName: "Demo sardine",
              grossKg: 4,
              tareKg: 0,
              netKg: 4,
              measurementSource: "manual",
              recordedById: operator.id,
            },
          ],
        },
      },
    });
  }

  console.info("Local-only BMU/environment demo records are ready.");
  for (const account of accounts)
    console.info(`${account.email} / ${account.password}`);
  console.info(
    "These accounts and records are synthetic; BMU membership, licences and KeFS registration are not verified.",
  );
} finally {
  await prisma.$disconnect();
}
