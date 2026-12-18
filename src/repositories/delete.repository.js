/**
 * Репозиторій видалення записів (об'єднано з scenario_3 та scenario_8).
 */
import { ConflictError, NotFoundError } from "../errors.js";

export class DeleteRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  // --- scenario_3: deletePropertyHard ---
  async deletePropertyHard(data) {
    const { propertyId, deleteOwnerIfUnused = false } = data;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const properties = await tx.property.findMany({
          where: { property_id: propertyId },
        });
        const currentProperty = properties[0];

        if (!currentProperty) {
          const err = new Error(`Property ${propertyId} not found`);
          err.code = "NOT_FOUND";
          throw err;
        }

        // Перевірка референтної цілісності: не видаляємо об'єкт, якщо є договори оренди
        const relatedAgreements = await tx.lease_agreement.findMany({
          where: { property_id: propertyId },
        });

        if (relatedAgreements.length > 0) {
          const err = new Error(
            `Property ${propertyId} has ${relatedAgreements.length} lease agreement(s)`
          );
          err.code = "HAS_AGREEMENTS";
          throw err;
        }

        // Каскадне очищення залежних записів заявок перед фізичним видаленням property
        const deletedApps = await tx.application.deleteMany({
          where: { property_id: propertyId },
        });

        const deletedPropertyResult = await tx.property.deleteMany({
          where: { property_id: propertyId },
        });

        let deletedOwnerCount = 0;
        if (deleteOwnerIfUnused) {
          const ownerProperties = await tx.property.findMany({
            where: { owner_id: currentProperty.owner_id },
          });
          const ownerAgreements = await tx.lease_agreement.findMany({
            where: {
              property: {
                owner_id: currentProperty.owner_id,
              },
            },
          });

          if (ownerProperties.length === 0 && ownerAgreements.length === 0) {
            const ownerRes = await tx.property_owner.deleteMany({
              where: { owner_id: currentProperty.owner_id },
            });
            deletedOwnerCount = ownerRes.count;
          }
        }

        return {
          deletedPropertyCount: deletedPropertyResult.count,
          deletedApplicationsCount: deletedApps.count,
          deletedOwnerCount,
        };
      });
    } catch (err) {
      if (err?.code === "P2003") {
        throw new ConflictError(
          "Неможливо видалити запис через наявні пов'язані записи (порушення зовнішнього ключа)"
        );
      }

      if (err?.code === "P2025") {
        throw new NotFoundError("Запис для видалення не знайдено");
      }

      throw err;
    }
  }

  // --- scenario_8: softDeleteTenant ---
  /*
  М'яке видалення орендаря: рядок лишається (історія договорів),
  але заповнюється deleted_at. Заборонено, якщо є чинний чи майбутній договір.
  */
  async softDeleteTenant({ tenantId, today }) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT tenant_id FROM tenant WHERE tenant_id = ${tenantId} FOR UPDATE`;

      const tenant = await tx.tenant.findUnique({ where: { tenant_id: tenantId } });
      if (!tenant) throw new NotFoundError("Орендаря не знайдено");
      if (tenant.deleted_at) throw new ConflictError("Орендаря вже видалено");

      const active = await tx.lease_agreement.findFirst({
        where: { tenant_id: tenantId, end_date: { gte: today } },
      });
      if (active) throw new ConflictError("Орендар має чинний або майбутній договір");

      return tx.tenant.update({
        where: { tenant_id: tenantId },
        data: { deleted_at: new Date() },
      });
    });
  }
}
