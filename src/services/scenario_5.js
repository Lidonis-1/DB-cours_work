export class Scenario5Service {
  constructor(repository) {
    this.repository = repository;
  }

  async getOwnerRentalPerformance(input) {
    const minTotalRental =
      input?.minTotalRental === undefined ? 0 : Number(input.minTotalRental);

    if (Number.isNaN(minTotalRental) || minTotalRental < 0) {
      throw new Error("Некоректний мінімальний поріг суми оренди");
    }

    try {
      return await this.repository.getOwnerRentalAnalytics({
        minTotalRental,
      });
    } catch (err) {
      if (err?.code === "NO_ANALYTICS_DATA") {
        throw new Error("Аналітичні дані за вказаними критеріями відсутні");
      }
      throw err;
    }
  }
}