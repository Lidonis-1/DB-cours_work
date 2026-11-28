export class Scenario2Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async findOwners({ search = "", limit = 20, offset = 0 } = {}) {
    const trimmedSearch = search.trim();

    if (trimmedSearch) {
      const pattern = `%${trimmedSearch}%`;
      return this.prisma.$queryRaw`
        SELECT
          owner_id,
          last_name,
          first_name,
          middle_name,
          phone_number,
          passport_data
        FROM property_owner
        WHERE last_name ILIKE ${pattern}
           OR first_name ILIKE ${pattern}
           OR phone_number ILIKE ${pattern}
        ORDER BY owner_id ASC
        LIMIT ${limit} OFFSET ${offset}
      `;
    }

    return this.prisma.$queryRaw`
      SELECT
        owner_id,
        last_name,
        first_name,
        middle_name,
        phone_number,
        passport_data
      FROM property_owner
      ORDER BY owner_id ASC
      LIMIT ${limit} OFFSET ${offset}
    `;
  }
}