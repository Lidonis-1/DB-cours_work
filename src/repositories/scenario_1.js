export class Scenario1Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  /*
  Створення нового запису в таблиці property та property owner який має зв'язок обов'язковий з цим записом
  */
  async registerProperty({ owner, property }) {
    try {
      return await this.prisma.$transaction(async (tx) => {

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
            owner_id: createdOwner.owner_id,
            street: property.street,
            building_number: property.building_number,
            apartment_number: property.apartment_number ?? null,
            owner_id: createdOwner.owner_id,
            city: property.city,
          },
          include: {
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