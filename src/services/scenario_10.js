import { requireDate } from "./validation.js";

export class Scenario10Service {
  constructor(repository) {
    this.repository = repository;
  }

  async realtorIncomeReport({ from, to } = {}) {
    const fromDate = requireDate(from, "from");
    const toDate = requireDate(to, "to");
    if (toDate < fromDate) throw new Error("Некоректний період");
    return this.repository.realtorMonthlyIncome({ from: fromDate, to: toDate });
  }

  async topPropertiesReport() {
    return this.repository.topPropertiesByCity();
  }
}
