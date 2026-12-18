/**
 * Сервіс аналітичних запитів (об'єднано з scenario_5 та scenario_10).
 */
import { ValidationError } from "../errors.js";
import { requireId, requireDate } from "./validation.js";

export class AnalyticsService {
  constructor(repository) {
    this.repository = repository;
  }

  // --- scenario_5: getOwnerRentalAnalytics ---
  async getOwnerRentalPerformance(input) {
    const minTotalRental =
      input?.minTotalRental === undefined ? 0 : Number(input.minTotalRental);

    if (Number.isNaN(minTotalRental) || minTotalRental < 0) {
      throw new ValidationError("Некоректний мінімальний поріг суми оренди");
    }

    try {
      return await this.repository.getOwnerRentalAnalytics({
        minTotalRental,
      });
    } catch (err) {
      if (err?.code === "NO_ANALYTICS_DATA") {
        throw new ValidationError("Аналітичні дані за вказаними критеріями відсутні");
      }
      throw err;
    }
  }

  // --- scenario_10: realtorMonthlyIncome, topPropertiesByCity ---
  async realtorIncomeReport({ from, to } = {}) {
    const fromDate = requireDate(from, "from");
    const toDate = requireDate(to, "to");
    if (toDate < fromDate) throw new ValidationError("Некоректний період");
    return this.repository.realtorMonthlyIncome({ from: fromDate, to: toDate });
  }

  async topPropertiesReport() {
    return this.repository.topPropertiesByCity();
  }
}
