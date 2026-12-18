/**
 * Репозиторій оновлення записів (об'єднано з scenario_2 та scenario_7).
 * Жоден запит не видалено.
 */
import { ConflictError, NotFoundError, ValidationError } from "../errors.js";

export class UpdateRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  // --- scenario_2: updateProperty ---
  /*
  оновлення запису property за id а також owner id на ті що передались + якшо вказано наступний та попередній
   стан заявки то вона буде оновлена
  */
  async updateProperty(data) {
    const {
      propertyId,
      property,
      owner,
      applicationId,
      expectedApplicationStatus,
      nextApplicationStatus,
    } = data;

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Блокуємо рядок об'єкта нерухомості (і заявки, якщо вказано), щоб паралельні оновлення
        // виконувалися послідовно і рівно один конкуруючий запит змінював стан, а другий бачив актуальний стан.
        await tx.$queryRaw`SELECT property_id FROM property WHERE property_id = ${propertyId} FOR UPDATE`;

        const properties = await tx.property.findMany({
          where: { property_id: propertyId },
        });
        const currentProperty = properties[0];

        if (!currentProperty) {
          const err = new Error(`Property ${propertyId} not found`);
          err.code = "NOT_FOUND";
          throw err;
        }

        let updatedApplication = null;

        if (applicationId !== undefined) {
          await tx.$queryRaw`SELECT application_id FROM application WHERE application_id = ${applicationId} FOR UPDATE`;

          const apps = await tx.application.findMany({
            where: { application_id: applicationId },
          });
          const currentApp = apps[0];

          if (!currentApp) {
            const err = new Error(`Application ${applicationId} not found`);
            err.code = "APP_NOT_FOUND";
            throw err;
          }

          if (currentApp.property_id !== propertyId) {
            const err = new Error(
              `Application ${applicationId} belongs to property ${currentApp.property_id}, expected ${propertyId}`
            );
            err.code = "APP_MISMATCH";
            throw err;
          }

          if (
            expectedApplicationStatus &&
            currentApp.status !== expectedApplicationStatus
          ) {
            const err = new Error(
              `Invalid application status "${currentApp.status}", expected "${expectedApplicationStatus}"`
            );
            err.code = "INVALID_STATE";
            throw err;
          }

          if (nextApplicationStatus) {
            const updatedCountResult = await tx.application.updateMany({
              where: {
                application_id: applicationId,
                ...(expectedApplicationStatus
                  ? { status: expectedApplicationStatus }
                  : {}),
              },
              data: {
                status: nextApplicationStatus,
              },
            });

            if (updatedCountResult.count === 0) {
              const err = new Error(
                "Application status was already updated concurrently"
              );
              err.code = "CONFLICT";
              throw err;
            }

            const updatedApps = await tx.application.findMany({
              where: { application_id: applicationId },
            });
            updatedApplication = updatedApps[0] ?? null;
          }
        }

        if (owner) {
          await tx.property_owner.update({
            where: { owner_id: currentProperty.owner_id },
            data: {
              last_name: owner.last_name,
              first_name: owner.first_name,
              middle_name: owner.middle_name ?? null,
              phone_number: owner.phone_number,
              passport_data: owner.passport_data,
            },
          });
        }

        const updatedProperty = await tx.property.update({
          where: { property_id: propertyId },
          data: {
            city: property.city,
            street: property.street,
            building_number: property.building_number,
            apartment_number: property.apartment_number ?? null,
          },
          include: {
            property_owner: true,
          },
        });

        return {
          property: updatedProperty,
          application: updatedApplication,
        };
      });
    } catch (err) {
      if (err?.code === "P2002") {
        const fields = Array.isArray(err.meta?.target)
          ? err.meta.target.join(", ")
          : "унікальні поля";
        throw new ConflictError(`Порушення унікального обмеження (${fields})`);
      }

      if (err?.code === "P2003") {
        throw new ConflictError(
          "Помилка зовнішнього ключа при оновленні пов'язаних записів"
        );
      }

      if (err?.code === "P2025") {
        throw new NotFoundError("Запис для оновлення не знайдено");
      }

      throw err;
    }
  }

  // --- scenario_7: extendLease ---
  /*
  Продовження договору оренди (нова дата завершення і, за бажанням, нова сума)
  з перевіркою перетину з іншими договорами на той самий об'єкт.
  */
  async extendLease({ leaseId, endDate, rentalAmount }) {
    return this.prisma.$transaction(async (tx) => {
      const found = await tx.lease_agreement.findUnique({ where: { lease_id: leaseId } });
      if (!found) throw new NotFoundError("Договір не знайдено");

      await tx.$queryRaw`SELECT property_id FROM property WHERE property_id = ${found.property_id} FOR UPDATE`;
      await tx.$queryRaw`SELECT tenant_id FROM tenant WHERE tenant_id = ${found.tenant_id} FOR UPDATE`;

      const lease = await tx.lease_agreement.findUnique({
        where: { lease_id: leaseId },
        include: { tenant: true },
      });
      if (!lease) throw new NotFoundError("Договір не знайдено");
      if (lease.tenant.deleted_at) throw new ConflictError("Орендаря видалено");
      if (endDate <= lease.end_date) {
        throw new ValidationError("Нова дата завершення має бути пізніше поточної");
      }

      const overlap = await tx.lease_agreement.findFirst({
        where: {
          lease_id: { not: leaseId },
          property_id: lease.property_id,
          start_date: { lte: endDate },
          end_date: { gte: lease.start_date },
        },
      });
      if (overlap) throw new ConflictError("Нові дати перетинаються з іншим договором");

      return tx.lease_agreement.update({
        where: { lease_id: leaseId },
        data: { end_date: endDate, rental_amount: rentalAmount },
      });
    });
  }
}
