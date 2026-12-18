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
describe("Сценарій 5: Валідація вхідних параметрів у сервісі аналітики", () => {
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
  it("успішно виконує запит за валідного значення minTotalRental", async () => {
    const suffix = String(Date.now()).slice(-7);
    const { owner } = await createAnalyticsFixture(suffix);

    const res = await service.getOwnerRentalPerformance({
      minTotalRental: 50000,
    });

    const targetRow = res.items.find(
      (item) => Number(item.owner_id) === owner.owner_id
    );

    assert.ok(targetRow, "Очікуваний власник відсутній у результатах аналітики");
    assert.equal(Number(targetRow.lease_count), 2);
    assert.equal(Number(targetRow.total_rental_amount), 50000);
    assert.equal(Number(targetRow.avg_rental_amount), 25000);
  });
});

// ==================== scenario_10 ====================
const fxB = createFixtures(prisma, "10100");

before(() => fxB.cleanup());
after(async () => {
  await fxB.cleanup();
});

describe("Scenario 10: аналітика", () => {
  it("рахує дохід рієлтора по місяцях", async () => {
    const realtor = await fxB.realtor(10);
    const tenant = await fxB.tenant();
    await fxB.lease(tenant, await fxB.property(), "2040-01-05", "2040-02-05", 1000, realtor);
    await fxB.lease(tenant, await fxB.property(), "2040-01-20", "2040-02-20", 2000, realtor);
    await fxB.lease(tenant, await fxB.property(), "2040-03-01", "2040-04-01", 500, realtor);

    const report = await service.realtorIncomeReport({ from: "2040-01-01", to: "2040-12-31" });
    const own = report.filter((row) => row.realtor_id === realtor.realtor_id);

    assert.deepEqual(
      own.map((row) => [row.month, row.lease_count, Number(row.income)]),
      [["2040-01", 2, 300], ["2040-03", 1, 50]]
    );
  });

  it("повертає топ-3 об'єкти міста", async () => {
    const tenant = await fxB.tenant();
    const properties = [];
    for (const amount of [100, 400, 300, 200]) {
      const property = await fxB.property();
      properties.push(property);
      await fxB.lease(tenant, property, "2050-01-01", "2050-02-01", amount * 100);
    }

    const report = await service.topPropertiesReport();
    const own = report.filter((row) => row.city === fxB.city);

    // перші три місця: суми 40000, 30000, 20000
    assert.deepEqual(
      own.map((row) => row.property_id),
      [1, 2, 3].map((i) => properties[i].property_id)
    );
  });
});
