import "node:process";
process.loadEnvFile(".env");

import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "../../src/generated/prisma/client.js";
import { Scenario2Repository } from "../../src/repositories/scenario_2.js";
import { Scenario2Service } from "../../src/services/scenario_2.js";

const prisma = new PrismaClient();
const repository = new Scenario2Repository(prisma);
const service = new Scenario2Service(repository);

after(async () => {
  await prisma.$disconnect();
});

describe("Scenario 2: виведення записів власників", () => {
  it("отримує та виводить список власників з property_owner", async () => {
    const owners = await service.execute({ page: 1, pageSize: 10 });

    console.log("Знайдені власники:", owners);
    for (const owner of owners) {
      console.log(`#${owner.owner_id} | ${owner.full_name} | ${owner.phone_number} | ${owner.passport_data}`);
    }

    assert.ok(Array.isArray(owners));
  });
});