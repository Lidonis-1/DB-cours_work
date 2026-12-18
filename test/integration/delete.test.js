process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { DeleteRepository } from "../../src/repositories/delete.repository.js";
import { DeleteService } from "../../src/services/delete.service.js";
import { ReadRepository } from "../../src/repositories/read.repository.js";
import { ReadService } from "../../src/services/read.service.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const repository = new DeleteRepository(prisma);
const service = new DeleteService(repository);
const readService = new ReadService(new ReadRepository(prisma));

after(async () => {
  await prisma.$disconnect();
});

// ==================== scenario_3 ====================
describe("Scenario 3: перевірка успішного жорсткого видалення данних з пов'язаними сутностями", () => {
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

  it("жорстке видалення запису про нерухомість з заявкою коли нема пов'язних угод", async () => {
    const suffix = String(Date.now()).slice(-7);
    const { prop, app } = await createBaseData(suffix);

    const res = await service.deleteProperty({
      propertyId: prop.property_id,
      deleteOwnerIfUnused: true,
    });

    assert.equal(res.deletedPropertyCount, 1);
    assert.equal(res.deletedApplicationsCount, 1);

    const remainingProps = await prisma.property.findMany({
      where: { property_id: prop.property_id },
    });
    const remainingApps = await prisma.application.findMany({
      where: { application_id: app.application_id },
    });

    assert.equal(remainingProps.length, 0);
    assert.equal(remainingApps.length, 0);
  });
});

// ==================== scenario_8 ====================
const fxB = createFixtures(prisma, "08100");

before(() => fxB.cleanup());
after(async () => {
  await fxB.cleanup();
});

describe("Scenario 8: м'яке видалення орендаря", () => {
  it("заповнює deleted_at, зберігає історію та ховає з пошуку", async () => {
    const tenant = await fxB.tenant();
    await fxB.lease(tenant, await fxB.property(), "2020-01-01", "2020-12-31");

    const removed = await service.removeTenant(tenant.tenant_id);

    assert.ok(removed.deleted_at);
    const found = await readService.searchActiveTenants(tenant.last_name);
    assert.ok(!found.some((t) => t.tenant_id === tenant.tenant_id));
    const history = await prisma.lease_agreement.count({
      where: { tenant_id: tenant.tenant_id },
    });
    assert.equal(history, 1);
  });
});
