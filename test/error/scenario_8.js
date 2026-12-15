process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { Scenario8Repository } from "../../src/repositories/scenario_8.js";
import { Scenario8Service } from "../../src/services/scenario_8.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const service = new Scenario8Service(new Scenario8Repository(prisma));
const fx = createFixtures(prisma, "08200");

before(() => fx.cleanup());
after(async () => {
  await fx.cleanup();
  await prisma.$disconnect();
});

describe("Scenario 8: помилки видалення", () => {
  it("не видаляє орендаря з чинним договором", async () => {
    const tenant = await fx.tenant();
    await fx.lease(tenant, await fx.property(), "2020-01-01", "2099-12-31");

    await assert.rejects(service.removeTenant(tenant.tenant_id), /чинний/);
    const saved = await prisma.tenant.findUnique({ where: { tenant_id: tenant.tenant_id } });
    assert.equal(saved.deleted_at, null);
  });

  it("не видаляє двічі та неіснуючого орендаря", async () => {
    const tenant = await fx.tenant();
    await service.removeTenant(tenant.tenant_id);

    await assert.rejects(service.removeTenant(tenant.tenant_id), /вже видалено/);
    await assert.rejects(service.removeTenant(2000000000), /не знайдено/);
  });
});
