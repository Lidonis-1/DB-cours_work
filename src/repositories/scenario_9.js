export class Scenario9Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }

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
