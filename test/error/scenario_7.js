process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { Scenario7Repository } from "../../src/repositories/scenario_7.js";
import { Scenario7Service } from "../../src/services/scenario_7.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const service = new Scenario7Service(new Scenario7Repository(prisma));
const fx = createFixtures(prisma, "07200");

before(() => fx.cleanup());
after(async () => {
  await fx.cleanup();
  await prisma.$disconnect();
});

describe("Scenario 7: помилки продовження", () => {
  it("не продовжує, якщо нові дати перетинаються з іншим договором", async () => {
    const property = await fx.property();
    const lease = await fx.lease(await fx.tenant(), property, "2030-01-01", "2030-06-30");
    await fx.lease(await fx.tenant(), property, "2030-09-01", "2030-12-31");

    await assert.rejects(
      service.extendLease({ lease_id: lease.lease_id, end_date: "2030-10-01" }),
      /перетинаються/
    );
    const saved = await prisma.lease_agreement.findUnique({
      where: { lease_id: lease.lease_id },
    });
    assert.equal(saved.end_date.toISOString().slice(0, 10), "2030-06-30");
  });

  it("не приймає ранішу дату та неіснуючий договір", async () => {
    const lease = await fx.lease(
      await fx.tenant(), await fx.property(), "2030-01-01", "2030-06-30"
    );
    await assert.rejects(
      service.extendLease({ lease_id: lease.lease_id, end_date: "2030-03-01" }),
      /пізніше поточної/
    );
    await assert.rejects(
      service.extendLease({ lease_id: 2000000000, end_date: "2031-01-01" }),
      /не знайдено/
    );
  });
});
