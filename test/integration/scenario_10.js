process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { Scenario10Repository } from "../../src/repositories/scenario_10.js";
import { Scenario10Service } from "../../src/services/scenario_10.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const service = new Scenario10Service(new Scenario10Repository(prisma));
const fx = createFixtures(prisma, "10100");

before(() => fx.cleanup());
after(async () => {
  await fx.cleanup();
  await prisma.$disconnect();
});

describe("Scenario 10: аналітика", () => {
  it("рахує дохід рієлтора по місяцях", async () => {
    const realtor = await fx.realtor(10);
    const tenant = await fx.tenant();
    await fx.lease(tenant, await fx.property(), "2040-01-05", "2040-02-05", 1000, realtor);
    await fx.lease(tenant, await fx.property(), "2040-01-20", "2040-02-20", 2000, realtor);
    await fx.lease(tenant, await fx.property(), "2040-03-01", "2040-04-01", 500, realtor);

    const report = await service.realtorIncomeReport({ from: "2040-01-01", to: "2040-12-31" });
    const own = report.filter((row) => row.realtor_id === realtor.realtor_id);

    assert.deepEqual(
      own.map((row) => [row.month, row.lease_count, Number(row.income)]),
      [["2040-01", 2, 300], ["2040-03", 1, 50]]
    );
  });

  it("повертає топ-3 об'єкти міста", async () => {
    const tenant = await fx.tenant();
    const properties = [];
    for (const amount of [100, 400, 300, 200]) {
      const property = await fx.property();
      properties.push(property);
      await fx.lease(tenant, property, "2050-01-01", "2050-02-01", amount * 100);
    }

    const report = await service.topPropertiesReport();
    const own = report.filter((row) => row.city === fx.city);

    // перші три місця: суми 40000, 30000, 20000
    assert.deepEqual(
      own.map((row) => row.property_id),
      [1, 2, 3].map((i) => properties[i].property_id)
    );
  });
});
