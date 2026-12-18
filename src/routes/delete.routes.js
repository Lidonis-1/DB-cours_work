import { sendJson } from "./http.js";

export function registerDeleteRoutes(router, deleteService) {
  // DELETE /api/properties/:propertyId?deleteOwnerIfUnused=true — жорстке видалення об'єкта (сценарій 3)
  router.delete("/api/properties/:propertyId", async (req, res, { params, query }) => {
    const deleteOwnerIfUnused = query.get("deleteOwnerIfUnused") === "true";
    const result = await deleteService.deleteProperty({
      propertyId: Number(params.propertyId),
      deleteOwnerIfUnused,
    });
    sendJson(res, 200, result);
  });

  // DELETE /api/tenants/:tenantId — м'яке видалення орендаря (сценарій 8)
  router.delete("/api/tenants/:tenantId", async (req, res, { params }) => {
    const result = await deleteService.removeTenant(Number(params.tenantId));
    sendJson(res, 200, result);
  });
}
