export class Scenario3Repository {
  constructor(prisma) {
    this.prisma = prisma;
  }
/*
жорстке видалення записів нерухомості, з власником і пов'язаними заявками
*/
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
        throw new Error(
          "Неможливо видалити запис через наявні пов'язані записи (порушення зовнішнього ключа)"
        );
      }

      if (err?.code === "P2025") {
        throw new Error("Запис для видалення не знайдено");
      }

      throw err;
    }
  }
}