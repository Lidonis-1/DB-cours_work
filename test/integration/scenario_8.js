process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { Scenario8Repository } from "../../src/repositories/scenario_8.js";
import { Scenario8Service } from "../../src/services/scenario_8.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const service = new Scenario8Service(new Scenario8Repository(prisma));
const fx = createFixtures(prisma, "08100");

before(() => fx.cleanup());
after(async () => {
  await fx.cleanup();
  await prisma.$disconnect();
});

describe("Scenario 8: м'яке видалення орендаря", () => {
  it("заповнює deleted_at, зберігає історію та ховає з пошуку", async () => {
    const tenant = await fx.tenant();
    await fx.lease(tenant, await fx.property(), "2020-01-01", "2020-12-31");

    const removed = await service.removeTenant(tenant.tenant_id);

    assert.ok(removed.deleted_at);
    const found = await service.searchTenants(tenant.last_name);
    assert.ok(!found.some((t) => t.tenant_id === tenant.tenant_id));
    const history = await prisma.lease_agreement.count({
      where: { tenant_id: tenant.tenant_id },
    });
    assert.equal(history, 1);
  });
});
