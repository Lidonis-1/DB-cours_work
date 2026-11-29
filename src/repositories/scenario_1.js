export class Scenario1Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async addTwoOwners(owners) {
    return this.prisma.$transaction(async (tx) => {
      const created = [];

      for (const owner of owners) {
        const record = await tx.property_owner.create({
          data: {
            last_name: owner.last_name,
            first_name: owner.first_name,
            middle_name: owner.middle_name,
            phone_number: owner.phone_number,
            passport_data: owner.passport_data,
          },
        });
        created.push(record);
      }

      return created;
    });
  }

  async registerProperty({ city, owner, property }) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const upsertedCity = await tx.city.upsert({
          where: { city_name: city.city_name },
          update: {},
          create: {
            city_name: city.city_name,
          },
        });

        const createdOwner = await tx.property_owner.create({
          data: {
            last_name: owner.last_name,
            first_name: owner.first_name,
            middle_name: owner.middle_name,
            phone_number: owner.phone_number,
            passport_data: owner.passport_data,
          },
        });

        const createdProperty = await tx.property.create({
          data: {
            city_id: upsertedCity.city_id,
            owner_id: createdOwner.owner_id,
            street: property.street,
            building_number: property.building_number,
            apartment_number: property.apartment_number ?? null,
          },
          include: {
            city: true,
            property_owner: true,
          },
        });

        return createdProperty;
      });
    } catch (err) {
      if (err?.code === "P2002") {
        const fields = Array.isArray(err.meta?.target)
          ? err.meta.target.join(", ")
          : "унікальні поля";
        throw new Error(`Порушення унікального обмеження (${fields})`);
      }

      if (err?.code === "P2003") {
        throw new Error("Помилка зовнішнього ключа при створенні пов'язаних записів");
      }

      throw err;
    }
  }
}