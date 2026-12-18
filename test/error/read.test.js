process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { ReadRepository } from "../../src/repositories/read.repository.js";
import { ReadService } from "../../src/services/read.service.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const repository = new ReadRepository(prisma);
const service = new ReadService(repository);

after(async () => {
  await prisma.$disconnect();
});

// ==================== scenario_4 ====================
describe("Scenario 4: перевірка обробки помилок із виведення данних", () => {
  const createdPropertyIds = [];
  const createdOwnerIds = [];

  after(async () => {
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
  });

  async function createSearchTestData(suffix) {
    const owner = await prisma.property_owner.create({
      data: {
        last_name: "Бондар",
        first_name: "Андрій",
        middle_name: "Сергійович",
        phone_number: `+38067${suffix}`,
        passport_data: `BC${suffix}`,
      },
    });
    createdOwnerIds.push(owner.owner_id);

    const propMatch = await prisma.property.create({
      data: {
        owner_id: owner.owner_id,
        city: "Київ",
        street: `Хрещатик-${suffix}`,
        building_number: "12",
        apartment_number: "8",
      },
    });
    createdPropertyIds.push(propMatch.property_id);

    const propOther = await prisma.property.create({
      data: {
        owner_id: owner.owner_id,
        city: "Львів",
        street: `Шевченка-${suffix}`,
        building_number: "4",
        apartment_number: "2",
      },
    });
    createdPropertyIds.push(propOther.property_id);

    return { owner, propMatch, propOther };
  }
  it("відхилення порожнього пошукового запиту", async () => {
    await assert.rejects(
      () => service.searchProperties({ searchTerm: "   " }),
      /Порожній пошуковий запит/
    );
  });
});

describe("Сценарій 4 (приклад 2): перевірка обробки помилок із виведення данних", () => {
  const createdTenantIds = [];

  after(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { tenant_id: { in: createdTenantIds } },
      });
    }
  });

  async function createTenantTestData(suffix) {
    const matchedTenant = await prisma.tenant.create({
      data: {
        last_name: `Мельник-${suffix}`,
        first_name: "Ірина",
        middle_name: "Сергіївна",
        phone_number: `+38063${suffix}`,
      },
    });
    createdTenantIds.push(matchedTenant.tenant_id);

    const otherTenant = await prisma.tenant.create({
      data: {
        last_name: `Козак-${suffix}`,
        first_name: "Олександр",
        middle_name: "Петрович",
        phone_number: `+38066${suffix}`,
      },
    });
    createdTenantIds.push(otherTenant.tenant_id);

    return { matchedTenant, otherTenant };
  }
  it("відхиляє порожній пошуковий запит", async () => {
    await assert.rejects(
      () => service.searchTenants({ searchTerm: "   " }),
      /Порожній пошуковий запит/
    );
  });
});

// ==================== scenario_9 ====================
const fxB = createFixtures(prisma, "09200");

before(() => fxB.cleanup());
after(async () => {
  await fxB.cleanup();
});

describe("Scenario 9: некоректні фільтри", () => {
  it("відхиляє неправильні параметри", async () => {
    await assert.rejects(service.searchLeases({ page: 0 }), /сторінки/);
    await assert.rejects(service.searchLeases({ page_size: 1000 }), /Розмір/);
    await assert.rejects(
      service.searchLeases({ from: "2030-02-01", to: "2030-01-01" }),
      /період/
    );
    await assert.rejects(service.searchLeases({ min_amount: 5, max_amount: 1 }), /діапазон/);
    await assert.rejects(service.searchRealtors({ max_commission: 101 }), /Комісія/);
  });
});
