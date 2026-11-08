import { prisma } from "@/db/client";
import {
  ALERT_STATE_RANK,
  presentZoneAlert,
  zoneAlertSelect,
} from "@/server/application/protected-areas/alerts";
import {
  BMU_READ_CAPABILITIES,
  json,
  requireSiteCapability,
  withBmuActor,
} from "@/server/application/trips/http";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string }> };

// Protected-area alerts on trips of this BMU's vessels (home BMU only), open
// first. Evidence for the BMU; not an enforcement record.
export async function GET(request: Request, context: RouteContext) {
  return withBmuActor(
    request,
    {
      code: "ZONE_ALERTS_UNAVAILABLE",
      message: "Protected-area alerts could not be loaded.",
    },
    async (actor) => {
      const { siteId } = await context.params;
      await requireSiteCapability(siteId, actor.userId, BMU_READ_CAPABILITIES);
      const alerts = await prisma.tripZoneAlert.findMany({
        where: { trip: { vessel: { homeSiteId: siteId } } },
        orderBy: [{ lastCapturedAt: "desc" }, { id: "desc" }],
        take: 100,
        select: zoneAlertSelect,
      });
      return json({
        items: alerts
          .map(presentZoneAlert)
          .sort(
            (a, b) =>
              (ALERT_STATE_RANK[a.state] ?? 3) -
              (ALERT_STATE_RANK[b.state] ?? 3),
          ),
        serverTime: new Date().toISOString(),
      });
    },
  );
}
