import { queryNumber, sendJson } from "./http.js";

// Ендпоінти читання (пошук, фільтри, пагінація)
export function registerReadRoutes(router, readService) {
  // GET /api/properties?searchTerm=...&limit=...&offset=... (сценарій 4)
  router.get("/api/properties", async (req, res, { query }) => {
    const result = await readService.searchProperties({
      searchTerm: query.get("searchTerm") ?? "",
      limit: queryNumber(query, "limit"),
      offset: queryNumber(query, "offset"),
    });
    sendJson(res, 200, result);
  });

  // GET /api/tenants?searchTerm=...&limit=...&offset=... (сценарій 4)
  // Якщо передано lastName без searchTerm — повертаємо лише активних (не видалених) орендарів (сценарій 8)
  router.get("/api/tenants", async (req, res, { query }) => {
    if (query.has("lastName") && !query.has("searchTerm")) {
      const result = await readService.searchActiveTenants(query.get("lastName"));
      sendJson(res, 200, result);
      return;
    }

    const result = await readService.searchTenants({
      searchTerm: query.get("searchTerm") ?? "",
      limit: queryNumber(query, "limit"),
      offset: queryNumber(query, "offset"),
    });
    sendJson(res, 200, result);
  });

  // GET /api/leases?from=...&to=...&realtor_id=...&min_amount=...&max_amount=...&page=...&page_size=... (сценарій 9)
  router.get("/api/leases", async (req, res, { query }) => {
    const result = await readService.searchLeases({
      from: query.get("from") ?? undefined,
      to: query.get("to") ?? undefined,
      realtor_id: queryNumber(query, "realtor_id"),
      min_amount: queryNumber(query, "min_amount"),
      max_amount: queryNumber(query, "max_amount"),
      page: queryNumber(query, "page"),
      page_size: queryNumber(query, "page_size"),
    });
    sendJson(res, 200, result);
  });

  // GET /api/realtors?last_name=...&max_commission=... (сценарій 9)
  router.get("/api/realtors", async (req, res, { query }) => {
    const result = await readService.searchRealtors({
      last_name: query.get("last_name") ?? "",
      max_commission: queryNumber(query, "max_commission") ?? 100,
    });
    sendJson(res, 200, result);
  });
}
