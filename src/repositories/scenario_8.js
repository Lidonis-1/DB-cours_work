export class Scenario8Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  /*
  М'яке видалення орендаря: рядок лишається (історія договорів),
  але заповнюється deleted_at. Заборонено, якщо є чинний чи майбутній договір.
  */
  async softDeleteTenant({ tenantId, today }) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT tenant_id FROM tenant WHERE tenant_id = ${tenantId} FOR UPDATE`;

      const tenant = await tx.tenant.findUnique({ where: { tenant_id: tenantId } });
      if (!tenant) throw new Error("Орендаря не знайдено");
      if (tenant.deleted_at) throw new Error("Орендаря вже видалено");

      const active = await tx.lease_agreement.findFirst({
        where: { tenant_id: tenantId, end_date: { gte: today } },
      });
      if (active) throw new Error("Орендар має чинний або майбутній договір");

      return tx.tenant.update({
        where: { tenant_id: tenantId },
        data: { deleted_at: new Date() },
      });
    });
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
}
