process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { Scenario7Repository } from "../../src/repositories/scenario_7.js";
import { Scenario7Service } from "../../src/services/scenario_7.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const service = new Scenario7Service(new Scenario7Repository(prisma));
const fx = createFixtures(prisma, "07100");

before(() => fx.cleanup());
after(async () => {
  await fx.cleanup();
  await prisma.$disconnect();
});

describe("Scenario 7: продовження договору", () => {
  it("оновлює дату завершення та суму", async () => {
    const lease = await fx.lease(
      await fx.tenant(), await fx.property(), "2030-01-01", "2030-06-30"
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
