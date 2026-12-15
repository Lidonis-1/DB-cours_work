process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { Scenario6Repository } from "../../src/repositories/scenario_6.js";
import { Scenario6Service } from "../../src/services/scenario_6.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const service = new Scenario6Service(new Scenario6Repository(prisma));
const fx = createFixtures(prisma, "06100");

before(() => fx.cleanup());
after(async () => {
  await fx.cleanup();
  await prisma.$disconnect();
});

describe("Scenario 6: укладення договору оренди", () => {
  it("створює договір і переводить заявку в APPROVED", async () => {
    const tenant = await fx.tenant();
    const property = await fx.property();
    const realtor = await fx.realtor();
    const application = await fx.application(tenant, property);

    const lease = await service.signLease({
      application_id: application.application_id,
      realtor_id: realtor.realtor_id,
      start_date: "2030-02-01",
      end_date: "2030-12-31",
      rental_amount: 12000,
    });

    assert.equal(lease.tenant_id, tenant.tenant_id);
    assert.equal(lease.property_id, property.property_id);
    const saved = await prisma.application.findUnique({
      where: { application_id: application.application_id },
    });
    assert.equal(saved.status, "APPROVED");
  });
});
