import { readJsonBody, sendJson } from "./http.js";

// Ендпоінти оновлення записів
export function registerUpdateRoutes(router, updateService) {
  // PATCH /api/properties/:propertyId — оновлення об'єкта, власника та (опційно) статусу заявки (сценарій 2)
  router.patch("/api/properties/:propertyId", async (req, res, { params }) => {
    const body = await readJsonBody(req);
    const result = await updateService.updateProperty({
      ...body,
      propertyId: Number(params.propertyId),
    });
    sendJson(res, 200, result);
  });

  // PATCH /api/leases/:leaseId/extend — продовження договору оренди (сценарій 7)
  router.patch("/api/leases/:leaseId/extend", async (req, res, { params }) => {
    const body = await readJsonBody(req);
    const result = await updateService.extendLease({
      ...body,
      lease_id: Number(params.leaseId),
    });
    sendJson(res, 200, result);
  });
}
