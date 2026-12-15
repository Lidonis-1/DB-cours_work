import { requireId, requireDate, requireAmount } from "./validation.js";

export class Scenario7Service {
  constructor(repository) {
    this.repository = repository;
  }

  async extendLease(payload) {
    const leaseId = requireId(payload?.lease_id, "lease_id");
    const endDate = requireDate(payload?.end_date, "end_date");
    // undefined означає, що суму не змінюємо
    const rentalAmount =
      payload?.rental_amount === undefined
        ? undefined
        : requireAmount(payload.rental_amount, "rental_amount");

    return this.repository.extendLease({ leaseId, endDate, rentalAmount });
  }
}
