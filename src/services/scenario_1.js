export class Scenario1Service {
  constructor(repository) {
    this.repository = repository;
  }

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
      throw new Error("Не заповнені обов'язкові поля власника");
    }

    if (!street || !buildingNumber) {
      throw new Error(
        "Не вказано обов'язкові поля адреси нерухомості (street, building_number)"
      );
    }

    if (!cityValue) {
      throw new Error("Не вказано значення поля city для нерухомості");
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
}