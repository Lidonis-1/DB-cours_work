process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { UpdateRepository } from "../../src/repositories/update.repository.js";
import { UpdateService } from "../../src/services/update.service.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const repository = new UpdateRepository(prisma);
const service = new UpdateService(repository);

after(async () => {
  await prisma.$disconnect();
});

// ==================== scenario_2 ====================
describe("Scenario 2: тестування позитивного результату оновлення записів", () => {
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

  it("Оновлення запису нерухомості, власника та заявки із статусом в обробці", async () => {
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

  it("перевірка на опрацювання одночасних запитів", async () => {
    const suffix = String(Date.now() + 2).slice(-7);
    const { prop, app } = await createFixture(suffix);

    const approvePayload = {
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

    const rejectPayload = {
      propertyId: prop.property_id,
      applicationId: app.application_id,
      expectedApplicationStatus: "PENDING",
      nextApplicationStatus: "REJECTED",
      property: {
        city: "Дніпро",
        street: "Січеславська Набережна",
        building_number: "16",
      },
    };

    const results = await Promise.allSettled([
      service.updateProperty(approvePayload),
      service.updateProperty(rejectPayload),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);

    const foundApps = await prisma.application.findMany({
      where: { application_id: app.application_id },
    });

    assert.ok(
      foundApps[0].status === "APPROVED" || foundApps[0].status === "REJECTED",
      `Unexpected final status: ${foundApps[0].status}`
    );

    if (results[0].status === "fulfilled") {
      assert.equal(foundApps[0].status, "APPROVED");
      assert.equal(foundApps[0].status !== "REJECTED", true);
    } else {
      assert.equal(foundApps[0].status, "REJECTED");
      assert.equal(foundApps[0].status !== "APPROVED", true);
    }
  });
});

// ==================== scenario_7 ====================
const fxB = createFixtures(prisma, "07100");

before(() => fxB.cleanup());
after(async () => {
  await fxB.cleanup();
});

describe("Scenario 7: продовження договору", () => {
  it("оновлює дату завершення та суму", async () => {
    const lease = await fxB.lease(
      await fxB.tenant(), await fxB.property(), "2030-01-01", "2030-06-30"
    );

    const updated = await service.extendLease({
      lease_id: lease.lease_id,
      end_date: "2030-12-31",
      rental_amount: 1500,
    });

    assert.equal(updated.end_date.toISOString().slice(0, 10), "2030-12-31");
    assert.equal(Number(updated.rental_amount), 1500);
  });
});
