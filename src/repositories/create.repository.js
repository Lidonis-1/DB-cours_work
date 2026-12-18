/**
 * Репозиторій створення записів (об'єднано з scenario_1 та scenario_6).
 * Жоден запит не видалено.
 */
import { ConflictError, NotFoundError } from "../errors.js";

export class CreateRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  // --- scenario_1: registerProperty ---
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
        throw new ConflictError(`Порушення унікального обмеження (${fields})`);
      }

      if (err?.code === "P2003") {
        throw new ConflictError("Помилка зовнішнього ключа при створенні пов'язаних записів");
      }

      throw err;
    }
  }

  // --- scenario_6: createLease ---
  /*
  Створення договору оренди за заявкою. В одній транзакції:
  перевірки, INSERT у lease_agreement та переведення заявки в APPROVED.
  */
  async createLease({ applicationId, realtorId, startDate, endDate, rentalAmount }) {
    return this.prisma.$transaction(async (tx) => {
      const found = await tx.application.findUnique({
        where: { application_id: applicationId },
      });
      if (!found) throw new NotFoundError("Заявку не знайдено");

      // Блокування рядків, щоб паралельні запити не створили два договори на ті самі дати
      await tx.$queryRaw`SELECT property_id FROM property WHERE property_id = ${found.property_id} FOR UPDATE`;
      await tx.$queryRaw`SELECT tenant_id FROM tenant WHERE tenant_id = ${found.tenant_id} FOR UPDATE`;

      // Повторне читання після блокування: статус міг змінитися
      const application = await tx.application.findUnique({
        where: { application_id: applicationId },
        include: { tenant: true },
      });
      if (["APPROVED", "REJECTED"].includes(application.status)) {
        throw new ConflictError("Заявку вже розглянуто");
      }
      if (application.tenant.deleted_at) throw new ConflictError("Орендаря видалено");

      if (realtorId !== null) {
        const realtor = await tx.realtor.findUnique({ where: { realtor_id: realtorId } });
        if (!realtor) throw new NotFoundError("Рієлтора не знайдено");
      }

      const overlap = await tx.lease_agreement.findFirst({
        where: {
          property_id: application.property_id,
          start_date: { lte: endDate },
          end_date: { gte: startDate },
        },
      });
      if (overlap) throw new ConflictError("Об'єкт уже орендований на ці дати");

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
