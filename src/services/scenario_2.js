export class Scenario2Service {
  constructor(repository) {
    this.repository = repository;
  }

  async execute({ search = "", page = 1, pageSize = 20 } = {}) {
    if (typeof search !== "string") {
      throw new Error("Параметр search має бути рядком");
    }

    if (!Number.isInteger(page) || page < 1) {
      throw new Error("Номер сторінки має бути цілим числом >= 1");
    }

    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
      throw new Error("Розмір сторінки має бути цілим числом від 1 до 100");
    }

    const limit = pageSize;
    const offset = (page - 1) * pageSize;

    const rows = await this.repository.findOwners({
      search,
      limit,
      offset,
    });

    return rows.map((row) => ({
      owner_id: row.owner_id,
      full_name: [row.last_name, row.first_name, row.middle_name].filter(Boolean).join(" "),
      last_name: row.last_name,
      first_name: row.first_name,
      middle_name: row.middle_name,
      phone_number: row.phone_number,
      passport_data: row.passport_data,
    }));
  }
}