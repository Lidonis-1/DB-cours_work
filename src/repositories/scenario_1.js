export class Scenario1Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async addTwoOwners(owners) {
    return this.prisma.$transaction(async (tx) => {
      const created = [];

      for (const owner of owners) {
        const [record] = await tx.$queryRaw`
          INSERT INTO property_owner (
            last_name,
            first_name,
            middle_name,
            phone_number,
            passport_data
          )
          VALUES (
            ${owner.last_name},
            ${owner.first_name},
            ${owner.middle_name},
            ${owner.phone_number},
            ${owner.passport_data}
          )
          RETURNING
            owner_id,
            last_name,
            first_name,
            middle_name,
            phone_number,
            passport_data
        `;
        created.push(record);
      }

      return created;
    });
  }

  async registerProperty({ city, owner, property }) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const [upsertedCity] = await tx.$queryRaw`
          INSERT INTO city (city_name)
          VALUES (${city.city_name})
          ON CONFLICT (city_name) DO UPDATE
            SET city_name = EXCLUDED.city_name
          RETURNING city_id, city_name
        `;

        const [createdOwner] = await tx.$queryRaw`
          INSERT INTO property_owner (
            last_name,
            first_name,
            middle_name,
            phone_number,
            passport_data
          )
          VALUES (
            ${owner.last_name},
            ${owner.first_name},
            ${owner.middle_name},
            ${owner.phone_number},
            ${owner.passport_data}
          )
          RETURNING
            owner_id,
            last_name,
            first_name,
            middle_name,
            phone_number,
            passport_data
        `;

        const apartmentNumber = property.apartment_number ?? null;

        const [createdProperty] = await tx.$queryRaw`
          INSERT INTO property (
            city_id,
            owner_id,
            street,
            building_number,
            apartment_number
          )
          VALUES (
            ${upsertedCity.city_id},
            ${createdOwner.owner_id},
            ${property.street},
            ${property.building_number},
            ${apartmentNumber}
          )
          RETURNING
            property_id,
            city_id,
            owner_id,
            street,
            building_number,
            apartment_number
        `;

        return {
          ...createdProperty,
          city: upsertedCity,
          property_owner: createdOwner,
        };
      });
    } catch (err) {
      const pgCode = err?.code ?? err?.meta?.code;

      if (pgCode === "23505" || err?.code === "P2002") {
        const constraint = err?.meta?.constraint ?? err?.constraint ?? "унікальні поля";
        throw new Error(`Порушення унікального обмеження (${constraint})`);
      }

      if (pgCode === "23503" || err?.code === "P2003") {
        throw new Error("Помилка зовнішнього ключа при створенні пов'язаних записів");
      }

      throw err;
    }
  }
}