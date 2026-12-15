import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "../../generated/prisma/client.js";
import { Scenario2Repository } from "../../src/repositories/scenario_2.js";
import { Scenario2Service } from "../../src/services/scenario_2.js";

const prisma = new PrismaClient();
const repository = new Scenario2Repository(prisma);
const service = new Scenario2Service(repository);

describe("Scenario 2: перевірка обробки помилок із оновлення сутностей", () => {
  const createdApplicationIds = [];
  const createdPropertyIds = [];
  const createdOwnerIds = [];
  const createdTenantIds = [];

  after(async () => {
    if (createdApplicationIds.length > 0) {
      await prisma.application.deleteMany({
        where: { application_id: { in: createdApplicationIds } },
      });
    }
    if (createdPropertyIds.length > 0) {
      await prisma.property.deleteMany({
        where: { property_id: { in: createdPropertyIds } },
      });
    }
    if (createdOwnerIds.length > 0) {
      await prisma.property_owner.deleteMany({
        where: { owner_id: { in: createdOwnerIds } },
      });
    }
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { tenant_id: { in: createdTenantIds } },
      });
    }
    await prisma.$disconnect();
  });

  async function createFixture(suffix) {
    const owner = await prisma.property_owner.create({
      data: {
        last_name: "Коваленко",
        first_name: "Олег",
        middle_name: "Іванович",
        phone_number: `+38050${suffix}`,
        passport_data: `AA${suffix}`,
      },
    });
    createdOwnerIds.push(owner.owner_id);

    const tenant = await prisma.tenant.create({
      data: {
        last_name: "Мельник",
        first_name: "Ірина",
        phone_number: `+38063${suffix}`,
      },
    });
    createdTenantIds.push(tenant.tenant_id);

    const prop = await prisma.property.create({
      data: {
        owner_id: owner.owner_id,
        city: "Київ",
        street: "Хрещатик",
        building_number: "10",
        apartment_number: "3",
      },
    });
    createdPropertyIds.push(prop.property_id);

    const app = await prisma.application.create({
      data: {
        tenant_id: tenant.tenant_id,
        property_id: prop.property_id,
        submission_date: new Date("2026-12-12"),
        status: "PENDING",
      },
    });
    createdApplicationIds.push(app.application_id);

    return { owner, tenant, prop, app };
  }

  it("відхилення запиту коли вказаний статус запиту не збігається із очікуваним", async () => {
    const suffix = String(Date.now() + 1).slice(-7);
    const { prop, app } = await createFixture(suffix);

    await prisma.application.update({
      where: { application_id: app.application_id },
      data: { status: "APPROVED" },
    });

    await assert.rejects(
      () =>
        service.updateProperty({
          propertyId: prop.property_id,
          applicationId: app.application_id,
          expectedApplicationStatus: "PENDING",
          nextApplicationStatus: "REJECTED",
          property: {
            city: "Одеса",
            street: "Дерибасівська",
            building_number: "1",
          },
        }),
      /недійсний поточний стан/
    );
  });
});