export class Scenario1Service {
  constructor(repository) {
    this.repository = repository;
  }
  // валідація тестового сценарію
  async execute(owners) {
    if (!Array.isArray(owners) || owners.length !== 2) {
      throw new Error("Сценарій вимагає передати рівно 2 записи власників");
    }

    const normalized = owners.map((owner, index) => {
      const lastName = owner?.last_name?.trim();
      const firstName = owner?.first_name?.trim();
      const middleName = owner?.middle_name?.trim();
      const phoneNumber = owner?.phone_number?.trim();
      const passportData = owner?.passport_data?.trim();

      if (!lastName || !firstName || !middleName || !phoneNumber || !passportData) {
        throw new Error(
          `Запис #${index + 1}: обов'язкові поля last_name, first_name, middle_name, phone_number, passport_data не мають бути порожніми`
        );
      }

      return {
        last_name: lastName,
        first_name: firstName,
        middle_name: middleName,
        phone_number: phoneNumber,
        passport_data: passportData,
      };
    });

    return this.repository.addTwoOwners(normalized);
  }
 // валідація сценарію регестрації нового житла в системі
  async registerNewProperty(payload) {
    const cityName = payload?.city?.city_name?.trim();
    const lastName = payload?.owner?.last_name?.trim();
    const firstName = payload?.owner?.first_name?.trim();
    const middleName = payload?.owner?.middle_name?.trim();
    const phoneNumber = payload?.owner?.phone_number?.trim();
    const passportData = payload?.owner?.passport_data?.trim();

    const street = payload?.property?.street?.trim();
    const buildingNumber = payload?.property?.building_number?.trim();
    const apartmentNumber = payload?.property?.apartment_number?.trim() || null;

    if (!cityName) {
      throw new Error("Не вказано назву міста (city.city_name)");
    }

    if (!lastName || !firstName || !middleName || !phoneNumber || !passportData) {
      throw new Error("Не заповнені обов'язкові поля власника");
    }

    if (!street || !buildingNumber) {
      throw new Error("Не вказано обов'язкові поля адреси нерухомості (street, building_number)");
    }

    return this.repository.registerProperty({
      city: {
        city_name: cityName,
      },
      owner: {
        last_name: lastName,
        first_name: firstName,
        middle_name: middleName,
        phone_number: phoneNumber,
        passport_data: passportData,
      },
      property: {
        street,
        building_number: buildingNumber,
        apartment_number: apartmentNumber,
      },
    });
  }
}