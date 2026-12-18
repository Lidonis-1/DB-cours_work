/**
 * Репозиторій читання записів (об'єднано з scenario_4, scenario_8.findTenants та scenario_9).
 * Жоден запит не видалено.
 */
export class ReadRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  // --- scenario_4: searchPropertiesByQuery, searchTenantsByQuery; scenario_8: findTenants ---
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

  // Пошук орендарів за прізвищем, видалені не повертаються
  async findTenants(lastName) {
    return this.prisma.tenant.findMany({
      where: {
        deleted_at: null,
        last_name: { contains: lastName, mode: "insensitive" },
      },
      orderBy: [{ last_name: "asc" }, { tenant_id: "asc" }],
    });
  }

  // --- scenario_9: findLeases, findRealtors ---
  // Простий SELECT 1: договори за фільтрами з JOIN та пагінацією
  async findLeases({ from, to, realtorId, minAmount, maxAmount, page, pageSize }) {
    return this.prisma.lease_agreement.findMany({
      where: {
        realtor_id: realtorId,
        // договір потрапляє в період, якщо перетинається з ним
        start_date: to ? { lte: to } : undefined,
        end_date: from ? { gte: from } : undefined,
        rental_amount: { gte: minAmount, lte: maxAmount },
      },
      include: { property: true, tenant: true, realtor: true },
      orderBy: [{ start_date: "asc" }, { lease_id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  // Простий SELECT 2: пошук рієлторів за прізвищем і максимальною комісією
  async findRealtors({ lastName, maxCommission }) {
    return this.prisma.realtor.findMany({
      where: {
        last_name: { contains: lastName, mode: "insensitive" },
        commission_rate: { lte: maxCommission },
      },
      orderBy: [{ commission_rate: "asc" }, { realtor_id: "asc" }],
    });
  }
}
