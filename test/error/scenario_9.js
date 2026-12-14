process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { Scenario9Repository } from "../../src/repositories/scenario_9.js";
import { Scenario9Service } from "../../src/services/scenario_9.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const service = new Scenario9Service(new Scenario9Repository(prisma));
const fx = createFixtures(prisma, "09200");

before(() => fx.cleanup());
after(async () => {
  await fx.cleanup();
  await prisma.$disconnect();
});

describe("Scenario 9: некоректні фільтри", () => {
  it("відхиляє неправильні параметри", async () => {
    await assert.rejects(service.searchLeases({ page: 0 }), /сторінки/);
    await assert.rejects(service.searchLeases({ page_size: 1000 }), /Розмір/);
    await assert.rejects(
      service.searchLeases({ from: "2030-02-01", to: "2030-01-01" }),
      /період/
    );
    await assert.rejects(service.searchLeases({ min_amount: 5, max_amount: 1 }), /діапазон/);
    await assert.rejects(service.searchRealtors({ max_commission: 101 }), /Комісія/);
  });
});
