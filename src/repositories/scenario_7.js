export class Scenario7Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  /*
  Продовження договору оренди (нова дата завершення і, за бажанням, нова сума)
  з перевіркою перетину з іншими договорами на той самий об'єкт.
  */
  async extendLease({ leaseId, endDate, rentalAmount }) {
    return this.prisma.$transaction(async (tx) => {
      const found = await tx.lease_agreement.findUnique({ where: { lease_id: leaseId } });
      if (!found) throw new Error("Договір не знайдено");

      await tx.$queryRaw`SELECT property_id FROM property WHERE property_id = ${found.property_id} FOR UPDATE`;
      await tx.$queryRaw`SELECT tenant_id FROM tenant WHERE tenant_id = ${found.tenant_id} FOR UPDATE`;

      const lease = await tx.lease_agreement.findUnique({
        where: { lease_id: leaseId },
        include: { tenant: true },
      });
      if (!lease) throw new Error("Договір не знайдено");
      if (lease.tenant.deleted_at) throw new Error("Орендаря видалено");
      if (endDate <= lease.end_date) {
        throw new Error("Нова дата завершення має бути пізніше поточної");
      }

      const overlap = await tx.lease_agreement.findFirst({
        where: {
          lease_id: { not: leaseId },
          property_id: lease.property_id,
          start_date: { lte: endDate },
          end_date: { gte: lease.start_date },
        },
      });
      if (overlap) throw new Error("Нові дати перетинаються з іншим договором");

      return tx.lease_agreement.update({
        where: { lease_id: leaseId },
        data: { end_date: endDate, rental_amount: rentalAmount },
      });
    });
  }
}
