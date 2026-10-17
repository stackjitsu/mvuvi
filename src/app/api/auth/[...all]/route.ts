import { auth } from "@/server/auth";
import { createAuthRouteHandlers } from "../route-handlers";

export const { GET, POST } = createAuthRouteHandlers(auth);
