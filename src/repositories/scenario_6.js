export class Scenario6Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  /*
  Створення договору оренди за заявкою. В одній транзакції:
  перевірки, INSERT у lease_agreement та переведення заявки в APPROVED.
  */
  async createLease({ applicationId, realtorId, startDate, endDate, rentalAmount }) {
    return this.prisma.$transaction(async (tx) => {
      const found = await tx.application.findUnique({
        where: { application_id: applicationId },
      });
      if (!found) throw new Error("Заявку не знайдено");

      // Блокування рядків, щоб паралельні запити не створили два договори на ті самі дати
      await tx.$queryRaw`SELECT property_id FROM property WHERE property_id = ${found.property_id} FOR UPDATE`;
      await tx.$queryRaw`SELECT tenant_id FROM tenant WHERE tenant_id = ${found.tenant_id} FOR UPDATE`;

      // Повторне читання після блокування: статус міг змінитися
      const application = await tx.application.findUnique({
        where: { application_id: applicationId },
        include: { tenant: true },
      });
      if (["APPROVED", "REJECTED"].includes(application.status)) {
        throw new Error("Заявку вже розглянуто");
      }
      if (application.tenant.deleted_at) throw new Error("Орендаря видалено");

      if (realtorId !== null) {
        const realtor = await tx.realtor.findUnique({ where: { realtor_id: realtorId } });
        if (!realtor) throw new Error("Рієлтора не знайдено");
      }

      const overlap = await tx.lease_agreement.findFirst({
        where: {
          property_id: application.property_id,
          start_date: { lte: endDate },
          end_date: { gte: startDate },
        },
      });
      if (overlap) throw new Error("Об'єкт уже орендований на ці дати");

      const lease = await tx.lease_agreement.create({
        data: {
          property_id: application.property_id,
          tenant_id: application.tenant_id,
          realtor_id: realtorId,
          start_date: startDate,
          end_date: endDate,
          rental_amount: rentalAmount,
        },
      });

      await tx.application.update({
        where: { application_id: applicationId },
        data: { status: "APPROVED" },
      });

      return lease;
    });
  }
}
