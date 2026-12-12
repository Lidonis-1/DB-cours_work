const ALLOWED_STATUSES = new Set([
  "NEW",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
]);

export class Scenario2Service {
  constructor(repository) {
    this.repository = repository;
  }

  async updateProperty(input) {
    const propertyId = Number(input?.propertyId);
    if (!Number.isInteger(propertyId) || propertyId <= 0) {
      throw new Error("Некоректний ID об'єкта нерухомості");
    }

    const prop = input?.property;
    if (
      !prop?.city?.trim() ||
      !prop?.street?.trim() ||
      !prop?.building_number?.trim()
    ) {
      throw new Error(
        "Заповніть обов'язкові поля об'єкта: city, street, building_number"
      );
    }

    let applicationId;
    if (input?.applicationId !== undefined) {
      applicationId = Number(input.applicationId);
      if (!Number.isInteger(applicationId) || applicationId <= 0) {
        throw new Error("Некоректний ID заявки");
      }
    }

    if (
      input?.expectedApplicationStatus !== undefined &&
      !ALLOWED_STATUSES.has(input.expectedApplicationStatus)
    ) {
      throw new Error(
        `Неприпустимий очікуваний статус заявки: ${input.expectedApplicationStatus}`
      );
    }

    if (
      input?.nextApplicationStatus !== undefined &&
      !ALLOWED_STATUSES.has(input.nextApplicationStatus)
    ) {
      throw new Error(
        `Неприпустимий новий статус заявки: ${input.nextApplicationStatus}`
      );
    }

    if (input?.nextApplicationStatus && applicationId === undefined) {
      throw new Error(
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
        throw new Error("Заповніть обов'язкові поля власника");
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
        throw new Error(`Об'єкт нерухомості з ID ${propertyId} не знайдено`);
      }
      if (err?.code === "APP_NOT_FOUND") {
        throw new Error(`Заявку з ID ${applicationId} не знайдено`);
      }
      if (err?.code === "APP_MISMATCH") {
        throw new Error(
          `Заявка #${applicationId} не належить об'єкту нерухомості #${propertyId}`
        );
      }
      if (err?.code === "INVALID_STATE") {
        throw new Error(
          `Оновлення відхилено через недійсний поточний стан: ${err.message}`
        );
      }
      if (err?.code === "CONFLICT") {
        throw new Error(
          "Конфлікт одночасного оновлення: стан запису вже змінився. Повторіть спробу"
        );
      }
      throw err;
    }
  }
}