/**
 * Сервіс читання записів (об'єднано з scenario_4 та scenario_9).
 */
import { ValidationError } from "../errors.js";
import { requireId, requireDate } from "./validation.js";

export class ReadService {
  constructor(repository) {
    this.repository = repository;
  }

  // --- scenario_4: searchPropertiesByQuery, searchTenantsByQuery ---
  async searchProperties(input) {
    const rawTerm = typeof input?.searchTerm === "string" ? input.searchTerm.trim() : "";
    if (!rawTerm) {
      throw new ValidationError("Порожній пошуковий запит");
    }

    const limit = input?.limit === undefined ? 20 : Number(input.limit);
    const offset = input?.offset === undefined ? 0 : Number(input.offset);

    if (!Number.isInteger(limit) || limit <= 0 || limit > 100) {
      throw new ValidationError("Некоректний параметр limit");
    }

    if (!Number.isInteger(offset) || offset < 0) {
      throw new ValidationError("Некоректний параметр offset");
    }

    try {
      return await this.repository.searchPropertiesByQuery({
        searchTerm: rawTerm,
        limit,
        offset,
      });
    } catch (err) {
      if (err?.code === "INVALID_SEARCH") {
        throw new ValidationError(`Пошук за запитом "${rawTerm}" неможливий`);
      }
      throw err;
    }
  }
  async searchTenants(input) {
    const rawTerm =
      typeof input?.searchTerm === "string" ? input.searchTerm.trim() : "";
    if (!rawTerm) {
      throw new ValidationError("Порожній пошуковий запит");
    }

    const limit = input?.limit === undefined ? 20 : Number(input.limit);
    const offset = input?.offset === undefined ? 0 : Number(input.offset);

    if (!Number.isInteger(limit) || limit <= 0 || limit > 100) {
      throw new ValidationError("Некоректний параметр limit");
    }

    if (!Number.isInteger(offset) || offset < 0) {
      throw new ValidationError("Некоректний параметр offset");
    }

    try {
      return await this.repository.searchTenantsByQuery({
        searchTerm: rawTerm,
        limit,
        offset,
      });
    } catch (err) {
      if (err?.code === "INVALID_SEARCH") {
        throw new ValidationError(`Пошук за запитом "${rawTerm}" неможливий`);
      }
      throw err;
    }
  }

  // --- scenario_8: пошук активних (не видалених) орендарів за прізвищем ---
  async searchActiveTenants(lastName = "") {
    return this.repository.findTenants(String(lastName).trim());
  }

  // --- scenario_9: findLeases, findRealtors ---
  async searchLeases(filters = {}) {
    const { from, to, realtor_id, min_amount, max_amount, page = 1, page_size = 10 } = filters;

    if (!Number.isInteger(page) || page < 1) throw new ValidationError("Некоректний номер сторінки");
    if (!Number.isInteger(page_size) || page_size < 1 || page_size > 100) {
      throw new ValidationError("Розмір сторінки має бути від 1 до 100");
    }

    const fromDate = from === undefined ? undefined : requireDate(from, "from");
    const toDate = to === undefined ? undefined : requireDate(to, "to");
    if (fromDate && toDate && toDate < fromDate) throw new ValidationError("Некоректний період");
    if (min_amount > max_amount) throw new ValidationError("Некоректний діапазон суми");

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
      throw new ValidationError("Комісія має бути від 0 до 100");
    }
    return this.repository.findRealtors({
      lastName: String(last_name).trim(),
      maxCommission: max_commission,
    });
  }
}
