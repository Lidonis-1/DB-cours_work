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
            middle_name: owner.middle_name ?? null,
            phone_number: owner.phone_number,
            passport_data: owner.passport_data,
          },
        });
        created.push(record);
      }

      return created;
    });
  }
}