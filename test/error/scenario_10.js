process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { Scenario10Repository } from "../../src/repositories/scenario_10.js";
import { Scenario10Service } from "../../src/services/scenario_10.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const service = new Scenario10Service(new Scenario10Repository(prisma));
const fx = createFixtures(prisma, "10200");

before(() => fx.cleanup());
after(async () => {
  await fx.cleanup();
  await prisma.$disconnect();
});

describe("Scenario 10: некоректний період", () => {
  it("відхиляє відсутні або переплутані дати", async () => {
    await assert.rejects(service.realtorIncomeReport({}), /Некоректна дата/);
    await assert.rejects(
      service.realtorIncomeReport({ from: "2040-02-01", to: "2040-01-01" }),
      /період/
    );
  });
});
