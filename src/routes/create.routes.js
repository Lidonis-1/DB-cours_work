import { readJsonBody, sendJson } from "./http.js";

// Ендпоінти створення записів
export function registerCreateRoutes(router, createService) {
  // POST /api/properties — реєстрація нового об'єкта нерухомості разом із власником (сценарій 1)
  router.post("/api/properties", async (req, res) => {
    const body = await readJsonBody(req);
    const result = await createService.registerNewProperty(body);
    sendJson(res, 201, result);
  });

  // POST /api/leases — укладення договору оренди за заявкою (сценарій 6)
  router.post("/api/leases", async (req, res) => {
    const body = await readJsonBody(req);
    const result = await createService.signLease(body);
    sendJson(res, 201, result);
  });
}
