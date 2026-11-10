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

// Made-up sample station and people; not a real BMU or real fishers.
const SITE_NAME = "Bandari Ndogo BMU";

const accounts = [
  {
    id: "local-demo-fisher",
    name: "Juma Mwinyi",
    email: "fisher-preview@example.test",
    password: "FisherPreviewLocalOnly123!",
    capabilities: [],
  },
  {
    id: "local-bmu-operator",
    name: "Amina Said",
    email: "bmu-operator@example.test",
    password: "BMUPreviewLocalOnly123!",
    capabilities: ["landing_attendant", "assistance_coordinator"],
  },
  {
    id: "local-bmu-checker",
    name: "Hamisi Bakari",
    email: "bmu-checker@example.test",
    password: "BMUCheckerLocalOnly123!",
    capabilities: ["landing_checker"],
  },
] as const;

try {
  const site = await prisma.landingSite.upsert({
    where: { id: "local-preview-site" },
    update: { name: SITE_NAME },
    create: {
      id: "local-preview-site",
      name: SITE_NAME,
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
      externalReference: "BND-F-0042",
      membershipState: "unverified",
      bmuMemberReference: "BND-0042",
      kefsFisherReference: null,
      fishingLicenceReference: null,
      fishingLicenceState: "unknown",
      profileSource: "assisted_entry",
      defaultVesselType: "Dhow",
      defaultVesselLengthM: 7.5,
      defaultVesselRegistrationRef: "BND-V-017",
      defaultVesselOwnershipReference: "Owned by the fisher",
      defaultGearType: "Gillnet",
      defaultGearCount: 2,
    },
    create: {
      id: "local-preview-participant",
      siteId: site.id,
      userId: fisher.id,
      displayName: fisher.name,
      externalReference: "BND-F-0042",
      membershipState: "unverified",
      bmuMemberReference: "BND-0042",
      kefsFisherReference: null,
      fishingLicenceReference: null,
      fishingLicenceState: "unknown",
      profileSource: "assisted_entry",
      defaultVesselType: "Dhow",
      defaultVesselLengthM: 7.5,
      defaultVesselRegistrationRef: "BND-V-017",
      defaultVesselOwnershipReference: "Owned by the fisher",
      defaultGearType: "Gillnet",
      defaultGearCount: 2,
    },
  });

  await prisma.landingParticipant.upsert({
    where: { id: "local-preview-assisted-participant" },
    update: {
      siteId: site.id,
      userId: null,
      displayName: "Mwanaisha Omar",
      externalReference: "BND-F-0057",
      membershipState: "unverified",
      profileSource: "assisted_entry",
    },
    create: {
      id: "local-preview-assisted-participant",
      siteId: site.id,
      userId: null,
      displayName: "Mwanaisha Omar",
      externalReference: "BND-F-0057",
      membershipState: "unverified",
      profileSource: "assisted_entry",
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
        vesselType: "Dhow",
        vesselLengthM: 7.5,
        registrationRef: "BND-V-017",
        crewSize: 3,
        gearType: "Gillnet",
        gearCount: 2,
        fishingGround: "Reef edge, north channel",
        vesselOwnershipReference: "Owned by the fisher",
        durationHours: 4.25,
        recorderId: operator.id,
        idempotencyKey: "LOCAL-BMU-DEMO-LANDING-1",
        requestHash: "LOCAL-DEMO-ONLY-BMU-LANDING",
        batches: {
          create: [
            {
              speciesName: "Red snapper",
              grossKg: 9,
              tareKg: 0.5,
              netKg: 8.5,
              measurementSource: "manual",
              recordedById: operator.id,
            },
            {
              speciesName: "Sardine",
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
  } else {
    // Older seeds used placeholder labels; bring an existing sample landing up
    // to the current sample names without touching its review history.
    await prisma.landing.update({
      where: { id: existingLanding.id },
      data: {
        vesselType: "Dhow",
        registrationRef: "BND-V-017",
        gearType: "Gillnet",
        fishingGround: "Reef edge, north channel",
        vesselOwnershipReference: "Owned by the fisher",
      },
    });
    for (const [from, to] of [
      ["Demo snapper", "Red snapper"],
      ["Demo sardine", "Sardine"],
    ] as const) {
      await prisma.landingBatch.updateMany({
        where: { landingId: existingLanding.id, speciesName: from },
        data: { speciesName: to },
      });
    }
  }

  console.info("Local-only BMU sample records are ready.");
  for (const account of accounts)
    console.info(`${account.email} / ${account.password}`);
  console.info(
    "These accounts and records are made up; BMU membership, licences and KeFS registration are not verified.",
  );
} finally {
  await prisma.$disconnect();
}
