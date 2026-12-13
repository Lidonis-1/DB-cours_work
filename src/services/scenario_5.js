export class ScenarioAnalyticsService {
  constructor(repository) {
    this.repository = repository;
  }

  async getOwnerRentalPerformance(input) {
    const minTotalRental =
      input?.minTotalRental === undefined ? 0 : Number(input.minTotalRental);
    const limit = input?.limit === undefined ? 20 : Number(input.limit);
    const offset = input?.offset === undefined ? 0 : Number(input.offset);

    if (Number.isNaN(minTotalRental) || minTotalRental < 0) {
      throw new Error("Некоректний мінімальний поріг суми оренди");
    }

    if (!Number.isInteger(limit) || limit <= 0 || limit > 100) {
      throw new Error("Некоректний параметр limit");
    }

    if (!Number.isInteger(offset) || offset < 0) {
      throw new Error("Некоректний параметр offset");
    }

    try {
      return await this.repository.getOwnerRentalAnalytics({
        minTotalRental,
        limit,
        offset,
      });
    } catch (err) {
      if (err?.code === "NO_ANALYTICS_DATA") {
        throw new Error("Аналітичні дані за вказаними критеріями відсутні");
      }
      throw err;
    }
  }
}