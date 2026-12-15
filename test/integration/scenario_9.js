process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { Scenario9Repository } from "../../src/repositories/scenario_9.js";
import { Scenario9Service } from "../../src/services/scenario_9.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const service = new Scenario9Service(new Scenario9Repository(prisma));
const fx = createFixtures(prisma, "09100");

before(() => fx.cleanup());
after(async () => {
  await fx.cleanup();
  await prisma.$disconnect();
});

describe("Scenario 9: прості вибірки", () => {
  it("фільтрує договори та ділить на сторінки", async () => {
    const property = await fx.property();
    const tenant = await fx.tenant();
    const realtor = await fx.realtor();
    const first = await fx.lease(tenant, property, "2030-01-01", "2030-03-31", 1000, realtor);
    const second = await fx.lease(tenant, property, "2030-04-01", "2030-06-30", 2000, realtor);
    await fx.lease(tenant, property, "2031-01-01", "2031-03-31", 3000, realtor);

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
    assert.equal(page1[0].property.city, fx.city);
    assert.equal(page1[0].tenant.tenant_id, tenant.tenant_id);
  });

  it("шукає рієлторів за прізвищем і комісією", async () => {
    const cheap = await fx.realtor(3);
    await fx.realtor(40);

    const found = await service.searchRealtors({ last_name: "тест09100", max_commission: 5 });

    assert.deepEqual(found.map((r) => r.realtor_id), [cheap.realtor_id]);
  });
});
