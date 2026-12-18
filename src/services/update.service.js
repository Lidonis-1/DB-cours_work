/**
 * Сервіс оновлення записів (об'єднано з scenario_2 та scenario_7).
 */
import { ConflictError, NotFoundError, ValidationError } from "../errors.js";
import { requireId, requireDate, requireAmount } from "./validation.js";

const ALLOWED_STATUSES = new Set([
  "NEW",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
]);

export class UpdateService {
  constructor(repository) {
    this.repository = repository;
  }

  // --- scenario_2: updateProperty ---
  async updateProperty(input) {
    const propertyId = Number(input?.propertyId);
    if (!Number.isInteger(propertyId) || propertyId <= 0) {
      throw new ValidationError("Некоректний ID об'єкта нерухомості");
    }

    const prop = input?.property;
    if (
      !prop?.city?.trim() ||
      !prop?.street?.trim() ||
      !prop?.building_number?.trim()
    ) {
      throw new ValidationError(
        "Заповніть обов'язкові поля об'єкта: city, street, building_number"
      );
    }

    let applicationId;
    if (input?.applicationId !== undefined) {
      applicationId = Number(input.applicationId);
      if (!Number.isInteger(applicationId) || applicationId <= 0) {
        throw new ValidationError("Некоректний ID заявки");
      }
    }

    if (
      input?.expectedApplicationStatus !== undefined &&
      !ALLOWED_STATUSES.has(input.expectedApplicationStatus)
    ) {
      throw new ValidationError(
        `Неприпустимий очікуваний статус заявки: ${input.expectedApplicationStatus}`
      );
    }

    if (
      input?.nextApplicationStatus !== undefined &&
      !ALLOWED_STATUSES.has(input.nextApplicationStatus)
    ) {
      throw new ValidationError(
        `Неприпустимий новий статус заявки: ${input.nextApplicationStatus}`
      );
    }

    if (input?.nextApplicationStatus && applicationId === undefined) {
      throw new ValidationError(
        "Для зміни статусу заявки необхідно передати applicationId"
      );
    }

    let normalizedOwner;
    if (input?.owner) {
      const o = input.owner;
      if (
        !o.last_name?.trim() ||
        !o.first_name?.trim() ||
        !o.phone_number?.trim() ||
        !o.passport_data?.trim()
      ) {
        throw new ValidationError("Заповніть обов'язкові поля власника");
      }

      normalizedOwner = {
        last_name: o.last_name.trim(),
        first_name: o.first_name.trim(),
        middle_name: o.middle_name?.trim() || null,
        phone_number: o.phone_number.trim(),
        passport_data: o.passport_data.trim(),
      };
    }

    try {
      return await this.repository.updateProperty({
        propertyId,
        applicationId,
        expectedApplicationStatus: input?.expectedApplicationStatus,
        nextApplicationStatus: input?.nextApplicationStatus,
        property: {
          city: prop.city.trim(),
          street: prop.street.trim(),
          building_number: prop.building_number.trim(),
          apartment_number: prop.apartment_number?.trim() || null,
        },
        owner: normalizedOwner,
      });
    } catch (err) {
      if (err?.code === "NOT_FOUND") {
        throw new NotFoundError(`Об'єкт нерухомості з ID ${propertyId} не знайдено`);
      }
      if (err?.code === "APP_NOT_FOUND") {
        throw new NotFoundError(`Заявку з ID ${applicationId} не знайдено`);
      }
      if (err?.code === "APP_MISMATCH") {
        throw new ValidationError(
          `Заявка #${applicationId} не належить об'єкту нерухомості #${propertyId}`
        );
      }
      if (err?.code === "INVALID_STATE") {
        throw new ConflictError(
          `Оновлення відхилено через недійсний поточний стан: ${err.message}`
        );
      }
      if (err?.code === "CONFLICT") {
        throw new ConflictError(
          "Конфлікт одночасного оновлення: стан запису вже змінився. Повторіть спробу"
        );
      }
      throw err;
    }
  }

  // --- scenario_7: extendLease ---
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
