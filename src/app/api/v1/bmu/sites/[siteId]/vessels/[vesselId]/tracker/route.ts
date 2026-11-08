import { prisma } from "@/db/client";
import { generateDeviceCredential } from "@/server/application/trips/device-credential";
import {
  BMU_WRITE_CAPABILITIES,
  readJsonBody,
  requireIdempotencyKey,
  requireSiteCapability,
  runIdempotentMutation,
  TripApiError,
  withBmuActor,
} from "@/server/application/trips/http";
import {
  parsePairInput,
  requestHash,
} from "@/server/application/trips/trip-rules";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; vesselId: string }> };

// Pairing is done by a BMU user, never by the device. The plain credential is
// returned once; only its hash is stored. A replay of the same request does
// not return the credential again: unpair and pair again to issue a new one.
export async function POST(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    {
      code: "TRACKER_PAIRING_FAILED",
      message: "The tracker pairing could not be saved.",
    },
    async (actor) => {
      const { siteId, vesselId } = await context.params;
      const idempotencyKey = requireIdempotencyKey(request);
      const input = parsePairInput(await readJsonBody(request));
      if (!input)
        throw new TripApiError(
          400,
          "INVALID_TRACKER_PAIRING",
          "Choose pair with a device ID, or unpair.",
        );
      await requireSiteCapability(
        siteId,
        actor.userId,
        BMU_WRITE_CAPABILITIES,
        "Landing attendant access is required for this site.",
      );
      const vessel = await prisma.vessel.findFirst({
        where: { id: vesselId, homeSiteId: siteId, active: true },
        select: { id: true },
      });
      if (!vessel)
        throw new TripApiError(
          404,
          "VESSEL_NOT_FOUND",
          "The vessel is not registered at this BMU.",
        );

      return runIdempotentMutation(
        actor.userId,
        idempotencyKey,
        `tracker.${input.action}`,
        requestHash(`tracker:${siteId}:${vesselId}`, input),
        async (tx) => {
          const now = new Date();
          if (input.action === "unpair") {
            const result = await tx.trackerDevice.updateMany({
              where: { vesselId, active: true },
              data: { active: false, unpairedAt: now },
            });
            if (result.count === 0)
              throw new TripApiError(
                404,
                "NO_TRACKER_PAIRED",
                "No tracker is paired to this vessel.",
              );
            return { status: 200, body: { tracker: null } };
          }

          const existing = await tx.trackerDevice.findUnique({
            where: { deviceId: input.deviceId },
            select: { vesselId: true, active: true },
          });
          if (existing?.active && existing.vesselId !== vesselId)
            throw new TripApiError(
              409,
              "DEVICE_ALREADY_PAIRED",
              "This tracker is paired to another vessel. Unpair it there first.",
            );
          // One active tracker per vessel: retire any other device.
          await tx.trackerDevice.updateMany({
            where: {
              vesselId,
              active: true,
              deviceId: { not: input.deviceId },
            },
            data: { active: false, unpairedAt: now },
          });
          const { credential, credentialHash } = generateDeviceCredential();
          const data = {
            vesselId,
            credentialHash,
            source: input.source,
            active: true,
            pairedAt: now,
            pairedById: actor.userId,
            unpairedAt: null,
          };
          const device = await tx.trackerDevice.upsert({
            where: { deviceId: input.deviceId },
            create: { deviceId: input.deviceId, ...data },
            update: data,
            select: { deviceId: true, source: true, pairedAt: true },
          });
          const tracker = {
            deviceId: device.deviceId,
            source: device.source,
            simulated: device.source === "wokwi_simulated",
            pairedAt: device.pairedAt.toISOString(),
          };
          return {
            status: 201,
            body: { tracker, credential, credentialShownOnce: true },
            receiptBody: {
              tracker,
              credential: null,
              credentialShownOnce: true,
            },
          };
        },
      );
    },
  );
}
