export class Scenario1Service {
  constructor(repository) {
    this.repository = repository;
  }

  async execute(owners) {
    if (!Array.isArray(owners) || owners.length !== 2) {
      throw new Error("Сценарій вимагає передати рівно 2 записи власників");
    }

    const normalized = owners.map((owner, index) => {
      const lastName = owner?.last_name?.trim();
      const firstName = owner?.first_name?.trim();
      const middleName = owner?.middle_name?.trim() || null;
      const phoneNumber = owner?.phone_number?.trim();
      const passportData = owner?.passport_data?.trim();

      if (!lastName || !firstName || !phoneNumber || !passportData) {
        throw new Error(
          `Запис #${index + 1}: обов'язкові поля last_name, first_name, phone_number, passport_data не мають бути порожніми`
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
}