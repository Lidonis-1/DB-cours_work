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
describe("Scenario 4: позитивний результат пошуку записів за патерном із сортуванням", () => {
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

  it("знаходження пов'язаних записів нерухомості по вулиці або місту", async () => {
    const suffix = String(Date.now()).slice(-7);
    const { propMatch } = await createSearchTestData(suffix);

    const res = await service.searchProperties({
      searchTerm: `хрещатик-${suffix}`,
      limit: 10,
      offset: 0,
    });

    assert.equal(res.pattern, `%хрещатик-${suffix}%`);
    assert.equal(res.items.length, 1);
    assert.equal(res.items[0].property_id, propMatch.property_id);
  });
});

describe("Сценарій 4 (приклад 2): Пошук орендарів за шаблоном із сортуванням та пагінацією", () => {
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

  it("знаходить орендарів за фрагментом прізвища або телефону з пагінацією", async () => {
    const suffix = String(Date.now()).slice(-7);
    const { matchedTenant } = await createTenantTestData(suffix);

    const res = await service.searchTenants({
      searchTerm: `мельник-${suffix}`,
      limit: 10,
      offset: 0,
    });

    assert.equal(res.pattern, `%мельник-${suffix}%`);
    assert.equal(res.items.length, 1);
    assert.equal(res.items[0].tenant_id, matchedTenant.tenant_id);
  });
});

// ==================== scenario_9 ====================
const fxB = createFixtures(prisma, "09100");

before(() => fxB.cleanup());
after(async () => {
  await fxB.cleanup();
});

describe("Scenario 9: прості вибірки", () => {
  it("фільтрує договори та ділить на сторінки", async () => {
    const property = await fxB.property();
    const tenant = await fxB.tenant();
    const realtor = await fxB.realtor();
    const first = await fxB.lease(tenant, property, "2030-01-01", "2030-03-31", 1000, realtor);
    const second = await fxB.lease(tenant, property, "2030-04-01", "2030-06-30", 2000, realtor);
    await fxB.lease(tenant, property, "2031-01-01", "2031-03-31", 3000, realtor);

    const filters = {
      realtor_id: realtor.realtor_id,
      from: "2030-01-01",
      to: "2030-12-31",
      page_size: 1,
    };
    const page1 = await service.searchLeases(filters);
    const page2 = await service.searchLeases({ ...filters, page: 2 });
    const expensive = await service.searchLeases({ ...filters, min_amount: 1500, page_size: 10 });

    assert.deepEqual(page1.map((l) => l.lease_id), [first.lease_id]);
    assert.deepEqual(page2.map((l) => l.lease_id), [second.lease_id]);
    assert.deepEqual(expensive.map((l) => l.lease_id), [second.lease_id]);
    assert.equal(page1[0].property.city, fxB.city);
    assert.equal(page1[0].tenant.tenant_id, tenant.tenant_id);
  });

  it("шукає рієлторів за прізвищем і комісією", async () => {
    const cheap = await fxB.realtor(3);
    await fxB.realtor(40);

    const found = await service.searchRealtors({ last_name: "тест09100", max_commission: 5 });

    assert.deepEqual(found.map((r) => r.realtor_id), [cheap.realtor_id]);
  });
});
