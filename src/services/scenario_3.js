export class Scenario3Service {
  constructor(repository) {
    this.repository = repository;
  }

  async deleteProperty(input) {
    const propertyId = Number(input?.propertyId);
    if (!Number.isInteger(propertyId) || propertyId <= 0) {
      throw new Error("Некоректний ID об'єкта нерухомості");
    }

    const deleteOwnerIfUnused = Boolean(input?.deleteOwnerIfUnused);

    try {
      return await this.repository.deletePropertyHard({
        propertyId,
        deleteOwnerIfUnused,
      });
    } catch (err) {
      if (err?.code === "NOT_FOUND") {
        throw new Error(`Об'єкт нерухомості з ID ${propertyId} не знайдено`);
      }
      if (err?.code === "HAS_AGREEMENTS") {
        throw new Error(
          `Видалення об'єкта #${propertyId} заборонено: за ним закріплено договір оренди`
        );
      }
      throw err;
    }
  }
}