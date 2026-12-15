import { requireId, requireDate, requireAmount } from "./validation.js";

export class Scenario6Service {
  constructor(repository) {
    this.repository = repository;
  }

  // Укладення договору оренди за заявкою орендаря
  async signLease(payload) {
    const applicationId = requireId(payload?.application_id, "application_id");
    const realtorId =
      payload?.realtor_id == null ? null : requireId(payload.realtor_id, "realtor_id");
    const startDate = requireDate(payload?.start_date, "start_date");
    const endDate = requireDate(payload?.end_date, "end_date");
    const rentalAmount = requireAmount(payload?.rental_amount, "rental_amount");

    if (endDate <= startDate) {
      throw new Error("Дата завершення має бути пізніше дати початку");
    }

    return this.repository.createLease({
      applicationId,
      realtorId,
      startDate,
      endDate,
      rentalAmount,
    });
  }
}
