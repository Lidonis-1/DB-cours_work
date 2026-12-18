/**
 * Сервіс видалення записів (об'єднано з scenario_3 та scenario_8).
 */
import { ConflictError, NotFoundError, ValidationError } from "../errors.js";
import { requireId } from "./validation.js";

export class DeleteService {
  constructor(repository) {
    this.repository = repository;
  }

  // --- scenario_3: deletePropertyHard ---
  async deleteProperty(input) {
    const propertyId = Number(input?.propertyId);
    if (!Number.isInteger(propertyId) || propertyId <= 0) {
      throw new ValidationError("Некоректний ID об'єкта нерухомості");
    }

    const deleteOwnerIfUnused = Boolean(input?.deleteOwnerIfUnused);

    try {
      return await this.repository.deletePropertyHard({
        propertyId,
        deleteOwnerIfUnused,
      });
    } catch (err) {
      if (err?.code === "NOT_FOUND") {
        throw new NotFoundError(`Об'єкт нерухомості з ID ${propertyId} не знайдено`);
      }
      if (err?.code === "HAS_AGREEMENTS") {
        throw new ConflictError(
          `Видалення об'єкта #${propertyId} заборонено: за ним закріплено договір оренди`
        );
      }
      throw err;
    }
  }

  // --- scenario_8: softDeleteTenant ---
  async removeTenant(tenantId) {
    const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
    return this.repository.softDeleteTenant({
      tenantId: requireId(tenantId, "tenant_id"),
      today,
    });
  }
}
