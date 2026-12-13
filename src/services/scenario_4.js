export class Scenario4Service {
  constructor(repository) {
    this.repository = repository;
  }

  async searchProperties(input) {
    const rawTerm = typeof input?.searchTerm === "string" ? input.searchTerm.trim() : "";
    if (!rawTerm) {
      throw new Error("Порожній пошуковий запит");
    }

    const limit = input?.limit === undefined ? 20 : Number(input.limit);
    const offset = input?.offset === undefined ? 0 : Number(input.offset);

    if (!Number.isInteger(limit) || limit <= 0 || limit > 100) {
      throw new Error("Некоректний параметр limit");
    }

    if (!Number.isInteger(offset) || offset < 0) {
      throw new Error("Некоректний параметр offset");
    }

    try {
      return await this.repository.searchPropertiesByQuery({
        searchTerm: rawTerm,
        limit,
        offset,
      });
    } catch (err) {
      if (err?.code === "INVALID_SEARCH") {
        throw new Error(`Пошук за запитом "${rawTerm}" неможливий`);
      }
      throw err;
    }
  }
  async searchTenants(input) {
    const rawTerm =
      typeof input?.searchTerm === "string" ? input.searchTerm.trim() : "";
    if (!rawTerm) {
      throw new Error("Порожній пошуковий запит");
    }

    const limit = input?.limit === undefined ? 20 : Number(input.limit);
    const offset = input?.offset === undefined ? 0 : Number(input.offset);

    if (!Number.isInteger(limit) || limit <= 0 || limit > 100) {
      throw new Error("Некоректний параметр limit");
    }

    if (!Number.isInteger(offset) || offset < 0) {
      throw new Error("Некоректний параметр offset");
    }

    try {
      return await this.repository.searchTenantsByQuery({
        searchTerm: rawTerm,
        limit,
        offset,
      });
    } catch (err) {
      if (err?.code === "INVALID_SEARCH") {
        throw new Error(`Пошук за запитом "${rawTerm}" неможливий`);
      }
      throw err;
    }
  }
}