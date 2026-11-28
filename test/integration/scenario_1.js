import "node:process";
process.loadEnvFile(".env");

import { describe, it, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../src/generated/prisma/client.js";
import { Scenario1Repository } from "../../src/repositories/scenario_1.js";
import { Scenario1Service } from "../../src/services/scenario_1.js";

const prisma = new PrismaClient();
const repository = new Scenario1Repository(prisma);
const service = new Scenario1Service(repository);

after(async () => {
  await prisma.$disconnect();
});

describe("Scenario 1: додавання 2 записів власників", () => {
  it("додає 2 нових власників до property_owner", async () => {
    const result = await service.execute([
      {
        last_name: "Коваленко",
        first_name: "Олег",
        middle_name: "Іванович",
        phone_number: "+380501112233",
        passport_data: "AA111111",
      },
      {
        last_name: "Мельник",
        first_name: "Ірина",
        middle_name: "Петрівна",
        phone_number: "+380504445566",
        passport_data: "AA222222",
      },
    ]);

    assert.equal(result.length, 2);
    assert.equal(result[0].last_name, "Коваленко");
    assert.equal(result[1].last_name, "Мельник");
  });
});