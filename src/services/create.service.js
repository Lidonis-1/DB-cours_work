/**
 * Сервіс створення записів (об'єднано з scenario_1 та scenario_6).
 */
import { ValidationError } from "../errors.js";
import { requireId, requireDate, requireAmount } from "./validation.js";

export class CreateService {
  constructor(repository) {
    this.repository = repository;
  }

  // --- scenario_1: registerProperty ---
  // Валідація сценарію реєстрації нового житла в системі
  async registerNewProperty(payload) {
    const lastName = payload?.owner?.last_name?.trim();
    const firstName = payload?.owner?.first_name?.trim();
    const middleName = payload?.owner?.middle_name?.trim() || null;
    const phoneNumber = payload?.owner?.phone_number?.trim();
    const passportData = payload?.owner?.passport_data?.trim();

    const street = payload?.property?.street?.trim();
    const buildingNumber = payload?.property?.building_number?.trim();
    const apartmentNumber = payload?.property?.apartment_number?.trim() || null;
    const cityValue =
      typeof payload?.property?.city === "string"
        ? payload.property.city.trim()
        : payload?.property?.city ?? payload?.city?.city_name?.trim();

    if (!lastName || !firstName || !phoneNumber || !passportData) {
      throw new ValidationError("Не заповнені обов'язкові поля власника");
    }

    if (!street || !buildingNumber) {
      throw new ValidationError(
        "Не вказано обов'язкові поля адреси нерухомості (street, building_number)"
      );
    }

    if (!cityValue) {
      throw new ValidationError("Не вказано значення поля city для нерухомості");
    }

    return this.repository.registerProperty({
      owner: {
        last_name: lastName,
        first_name: firstName,
        middle_name: middleName,
        phone_number: phoneNumber,
        passport_data: passportData,
      },
      property: {
        street: street,
        building_number: buildingNumber,
        apartment_number: apartmentNumber,
        city: cityValue,
      },
    });
  }

  // --- scenario_6: createLease ---
  // Укладення договору оренди за заявкою орендаря
  async signLease(payload) {
    const applicationId = requireId(payload?.application_id, "application_id");
    const realtorId =
      payload?.realtor_id == null ? null : requireId(payload.realtor_id, "realtor_id");
    const startDate = requireDate(payload?.start_date, "start_date");
    const endDate = requireDate(payload?.end_date, "end_date");
    const rentalAmount = requireAmount(payload?.rental_amount, "rental_amount");

    if (endDate <= startDate) {
      throw new ValidationError("Дата завершення має бути пізніше дати початку");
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
