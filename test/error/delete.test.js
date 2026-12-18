process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { DeleteRepository } from "../../src/repositories/delete.repository.js";
import { DeleteService } from "../../src/services/delete.service.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const repository = new DeleteRepository(prisma);
const service = new DeleteService(repository);

after(async () => {
  await prisma.$disconnect();
});

// ==================== scenario_3 ====================
describe("Scenario 3: перевірка обробки помилок із видалення поточних записів", () => {
  const createdApplicationIds = [];
  const createdPropertyIds = [];
  const createdOwnerIds = [];
  const createdTenantIds = [];
  const createdLeaseIds = [];

  after(async () => {
    if (createdLeaseIds.length > 0) {
      await prisma.lease_agreement.deleteMany({
        where: { lease_id: { in: createdLeaseIds } },
      });
    }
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

  async function createBaseData(suffix) {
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
        apartment_number: "5",
      },
    });
    createdPropertyIds.push(prop.property_id);

    const app = await prisma.application.create({
      data: {
        tenant_id: tenant.tenant_id,
        property_id: prop.property_id,
        submission_date: new Date("2026-12-12"),
        status: "CANCELLED",
      },
    });
    createdApplicationIds.push(app.application_id);

    return { owner, tenant, prop, app };
  }
  it("блокування видалення нерухомості коли за ним закріплено договір оренди", async () => {
    const suffix = String(Date.now() + 1).slice(-7);
    const { tenant, prop } = await createBaseData(suffix);

    const lease = await prisma.lease_agreement.create({
      data: {
        property_id: prop.property_id,
        tenant_id: tenant.tenant_id,
        start_date: new Date("2026-12-01"),
        end_date: new Date("2027-06-01"),
        rental_amount: 15000,
      },
    });
    createdLeaseIds.push(lease.lease_id);

    await assert.rejects(
      () => service.deleteProperty({ propertyId: prop.property_id }),
      /заборонено: за ним закріплено договір оренди/
    );
  });
});

// ==================== scenario_8 ====================
const fxB = createFixtures(prisma, "08200");

before(() => fxB.cleanup());
after(async () => {
  await fxB.cleanup();
});

describe("Scenario 8: помилки видалення", () => {
  it("не видаляє орендаря з чинним договором", async () => {
    const tenant = await fxB.tenant();
    await fxB.lease(tenant, await fxB.property(), "2020-01-01", "2099-12-31");

    await assert.rejects(service.removeTenant(tenant.tenant_id), /чинний/);
    const saved = await prisma.tenant.findUnique({ where: { tenant_id: tenant.tenant_id } });
    assert.equal(saved.deleted_at, null);
  });

  it("не видаляє двічі та неіснуючого орендаря", async () => {
    const tenant = await fxB.tenant();
    await service.removeTenant(tenant.tenant_id);

    await assert.rejects(service.removeTenant(tenant.tenant_id), /вже видалено/);
    await assert.rejects(service.removeTenant(2000000000), /не знайдено/);
  });
});
