import { Router } from "./router.js";
import { sendJson } from "./http.js";
import { registerCreateRoutes } from "./create.routes.js";
import { registerUpdateRoutes } from "./update.routes.js";
import { registerDeleteRoutes } from "./delete.routes.js";
import { registerReadRoutes } from "./read.routes.js";
import { registerAnalyticsRoutes } from "./analytics.routes.js";

export function createRouter({
  createService,
  updateService,
  deleteService,
  readService,
  analyticsService,
}) {
  const router = new Router();

  router.get("/health", async (_req, res) => {
    sendJson(res, 200, { status: "ok" });
  });

  registerCreateRoutes(router, createService);
  registerUpdateRoutes(router, updateService);
  registerDeleteRoutes(router, deleteService);
  registerReadRoutes(router, readService);
  registerAnalyticsRoutes(router, analyticsService);

  return router;
}
