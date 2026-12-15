import { requireId, requireDate } from "./validation.js";

export class Scenario9Service {
  constructor(repository) {
    this.repository = repository;
  }

  async searchLeases(filters = {}) {
    const { from, to, realtor_id, min_amount, max_amount, page = 1, page_size = 10 } = filters;

    if (!Number.isInteger(page) || page < 1) throw new Error("Некоректний номер сторінки");
    if (!Number.isInteger(page_size) || page_size < 1 || page_size > 100) {
      throw new Error("Розмір сторінки має бути від 1 до 100");
    }

    const fromDate = from === undefined ? undefined : requireDate(from, "from");
    const toDate = to === undefined ? undefined : requireDate(to, "to");
    if (fromDate && toDate && toDate < fromDate) throw new Error("Некоректний період");
    if (min_amount > max_amount) throw new Error("Некоректний діапазон суми");

    return this.repository.findLeases({
      from: fromDate,
      to: toDate,
      realtorId: realtor_id === undefined ? undefined : requireId(realtor_id, "realtor_id"),
      minAmount: min_amount,
      maxAmount: max_amount,
      page,
      pageSize: page_size,
    });
  }

  async searchRealtors({ last_name = "", max_commission = 100 } = {}) {
    if (!Number.isFinite(max_commission) || max_commission < 0 || max_commission > 100) {
      throw new Error("Комісія має бути від 0 до 100");
    }
    return this.repository.findRealtors({
      lastName: String(last_name).trim(),
      maxCommission: max_commission,
    });
  }
}
