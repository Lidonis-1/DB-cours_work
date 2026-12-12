import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "../../generated/prisma/client.js";
import { Scenario2Repository } from "../../src/repositories/scenario_2.js";
import { Scenario2Service } from "../../src/services/scenario_2.js";

const prisma = new PrismaClient();
const repository = new Scenario2Repository(prisma);
const service = new Scenario2Service(repository);

describe("Scenario 2: Prisma CRUD methods only", () => {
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

  it("updates property, owner and application when status is PENDING", async () => {
    const suffix = String(Date.now()).slice(-7);
    const { prop, app } = await createFixture(suffix);

    const result = await service.updateProperty({
      propertyId: prop.property_id,
      applicationId: app.application_id,
      expectedApplicationStatus: "PENDING",
      nextApplicationStatus: "APPROVED",
      property: {
        city: "Львів",
        street: "Свободи",
        building_number: "25",
        apartment_number: null,
      },
      owner: {
        last_name: "Коваленко",
        first_name: "Олег",
        middle_name: "Іванович",
        phone_number: `+38067${suffix}`,
        passport_data: `AA${suffix}`,
      },
    });

    assert.equal(result.property.city, "Львів");
    assert.equal(result.property.street, "Свободи");
    assert.equal(result.property.building_number, "25");
    assert.equal(result.property.apartment_number, null);
    assert.equal(result.property.property_owner.phone_number, `+38067${suffix}`);
    assert.equal(result.application.status, "APPROVED");
  });

  it("rejects update when current state does not match expected status", async () => {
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

  it("handles concurrent updates safely under race condition", async () => {
    const suffix = String(Date.now() + 2).slice(-7);
    const { prop, app } = await createFixture(suffix);

    const payload = {
      propertyId: prop.property_id,
      applicationId: app.application_id,
      expectedApplicationStatus: "PENDING",
      nextApplicationStatus: "APPROVED",
      property: {
        city: "Дніпро",
        street: "Січеславська Набережна",
        building_number: "15",
      },
    };

    const results = await Promise.allSettled([
      service.updateProperty(payload),
      service.updateProperty(payload),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);

    const foundApps = await prisma.application.findMany({
      where: { application_id: app.application_id },
    });
    assert.equal(foundApps[0].status, "APPROVED");
  });
});