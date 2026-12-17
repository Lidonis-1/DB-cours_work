export class Scenario4Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }
/*
Пошук об'єктів нерухомості та орендарів з пагінацією
*/
  async searchPropertiesByQuery(data) {
    const { searchTerm, limit = 20, offset = 0 } = data;
    const pattern = `%${searchTerm}%`;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const properties = await tx.property.findMany({
          where: {
            OR: [
              {
                street: {
                  contains: searchTerm,
                  mode: "insensitive",
                },
              },
              {
                city: {
                  contains: searchTerm,
                  mode: "insensitive",
                },
              },
            ],
          },
          orderBy: [
            { city: "asc" },
            { street: "asc" },
            { property_id: "asc" },
          ],
          take: limit,
          skip: offset,
        });

        return {
          pattern,
          items: properties,
          count: properties.length,
        };
      });
    } catch (err) {
      if (err?.code === "P2022") {
        throw new Error("Некоректне поле у запиті пошуку об'єктів нерухомості");
      }

      throw err;
    }
  }
  async searchTenantsByQuery(data) {
    const { searchTerm, limit = 20, offset = 0 } = data;
    const pattern = `%${searchTerm}%`;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const tenants = await tx.tenant.findMany({
          where: {
            OR: [
              {
                last_name: {
                  contains: searchTerm,
                  mode: "insensitive",
                },
              },
              {
                first_name: {
                  contains: searchTerm,
                  mode: "insensitive",
                },
              },
              {
                phone_number: {
                  contains: searchTerm,
                  mode: "insensitive",
                },
              },
            ],
          },
          orderBy: [
            { last_name: "asc" },
            { first_name: "asc" },
            { tenant_id: "asc" },
          ],
          take: limit,
          skip: offset,
        });

        return {
          pattern,
          items: tenants,
          count: tenants.length,
        };
      });
    } catch (err) {
      if (err?.code === "P2022") {
        throw new Error("Некоректне поле у запиті пошуку орендарів");
      }

      throw err;
    }
  }
}