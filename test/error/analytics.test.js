process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { AnalyticsRepository } from "../../src/repositories/analytics.repository.js";
import { AnalyticsService } from "../../src/services/analytics.service.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const repository = new AnalyticsRepository(prisma);
const service = new AnalyticsService(repository);

after(async () => {
  await prisma.$disconnect();
});

// ==================== scenario_5 ====================
describe("Сценарій 5: перевірка обробки помилок із аналітичних операцій", () => {
  const createdLeaseIds = [];
  const createdPropertyIds = [];
  const createdOwnerIds = [];
  const createdTenantIds = [];

  after(async () => {
    if (createdLeaseIds.length > 0) {
      await prisma.lease_agreement.deleteMany({
        where: { lease_id: { in: createdLeaseIds } },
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

  async function createAnalyticsFixture(suffix) {
    const owner = await prisma.property_owner.create({
      data: {
        last_name: `Ткаченко-${suffix}`,
        first_name: "Максим",
        middle_name: "Олегович",
        phone_number: `+38093${suffix}`,
        passport_data: `FA${suffix}`,
      },
    });
    createdOwnerIds.push(owner.owner_id);

    const tenant = await prisma.tenant.create({
      data: {
        last_name: `Савченко-${suffix}`,
        first_name: "Дарина",
        phone_number: `+38095${suffix}`,
      },
    });
    createdTenantIds.push(tenant.tenant_id);

    const prop = await prisma.property.create({
      data: {
        owner_id: owner.owner_id,
        city: "Київ",
        street: `Січових Стрільців-${suffix}`,
        building_number: "21",
        apartment_number: "14",
      },
    });
    createdPropertyIds.push(prop.property_id);

    const lease1 = await prisma.lease_agreement.create({
      data: {
        property_id: prop.property_id,
        tenant_id: tenant.tenant_id,
        start_date: new Date("2026-01-01"),
        end_date: new Date("2026-06-01"),
        rental_amount: 20000,
      },
    });
    createdLeaseIds.push(lease1.lease_id);

    const lease2 = await prisma.lease_agreement.create({
      data: {
        property_id: prop.property_id,
        tenant_id: tenant.tenant_id,
        start_date: new Date("2026-02-01"),
        end_date: new Date("2026-08-01"),
        rental_amount: 30000,
      },
    });
    createdLeaseIds.push(lease2.lease_id);

    return { owner, tenant, prop, lease1, lease2 };
  }

  it("відхиляє від'ємне значення minTotalRental", async () => {
    await assert.rejects(
      () => service.getOwnerRentalPerformance({ minTotalRental: -100 }),
      /Некоректний мінімальний поріг суми оренди/
    );
  });

  it("відхиляє нечислове значення minTotalRental", async () => {
    await assert.rejects(
      () =>
        service.getOwnerRentalPerformance({
          minTotalRental: "не-число",
        }),
      /Некоректний мінімальний поріг суми оренди/
    );
  });
});

// ==================== scenario_10 ====================
const fxB = createFixtures(prisma, "10200");

before(() => fxB.cleanup());
after(async () => {
  await fxB.cleanup();
});

describe("Scenario 10: некоректний період", () => {
  it("відхиляє відсутні або переплутані дати", async () => {
    await assert.rejects(service.realtorIncomeReport({}), /Некоректна дата/);
    await assert.rejects(
      service.realtorIncomeReport({ from: "2040-02-01", to: "2040-01-01" }),
      /період/
    );
  });
});
