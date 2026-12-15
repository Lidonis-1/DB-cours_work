import { requireId } from "./validation.js";

export class Scenario8Service {
  constructor(repository) {
    this.repository = repository;
  }

  async removeTenant(tenantId) {
    const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
    return this.repository.softDeleteTenant({
      tenantId: requireId(tenantId, "tenant_id"),
      today,
    });
  }

  async searchTenants(lastName = "") {
    return this.repository.findTenants(String(lastName).trim());
  }
}
