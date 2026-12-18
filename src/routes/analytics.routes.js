import { queryNumber, sendJson } from "./http.js";

// Ендпоінти аналітичних запитів
export function registerAnalyticsRoutes(router, analyticsService) {
  // GET /api/analytics/owners-rental?minTotalRental=... (сценарій 5)
  router.get("/api/analytics/owners-rental", async (req, res, { query }) => {
    const result = await analyticsService.getOwnerRentalPerformance({
      minTotalRental: queryNumber(query, "minTotalRental"),
    });
    sendJson(res, 200, result);
  });

  // GET /api/analytics/realtor-income?from=YYYY-MM-DD&to=YYYY-MM-DD (сценарій 10)
  router.get("/api/analytics/realtor-income", async (req, res, { query }) => {
    const result = await analyticsService.realtorIncomeReport({
      from: query.get("from") ?? undefined,
      to: query.get("to") ?? undefined,
    });
    sendJson(res, 200, result);
  });

  // GET /api/analytics/top-properties-by-city (сценарій 10)
  router.get("/api/analytics/top-properties-by-city", async (_req, res) => {
    const result = await analyticsService.topPropertiesReport();
    sendJson(res, 200, result);
  });
}
