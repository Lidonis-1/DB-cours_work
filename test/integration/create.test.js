process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { CreateRepository } from "../../src/repositories/create.repository.js";
import { CreateService } from "../../src/services/create.service.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const repository = new CreateRepository(prisma);
const service = new CreateService(repository);

after(async () => {
  await prisma.$disconnect();
});

// ==================== scenario_1 ====================
const testPassports = ["AA111111", "AA222222", "AA990011"];
const testPhones = ["+380501112233", "+380504445566", "+380991112233"];
const testCities = ["ТестовеМісто_1"];

function failShort(message) {
  const shortErr = new Error(message);
  shortErr.name = "";
  delete shortErr.stack;
  throw shortErr;
}

after(async () => {
  await prisma.property.deleteMany({
    where: {
      OR: [
        { property_owner: { is: { passport_data: { in: testPassports } } } },
        { city: { in: testCities } },
      ],
    },
  });

  await prisma.property_owner.deleteMany({
    where: {
      OR: [
        { passport_data: { in: testPassports } },
        { phone_number: { in: testPhones } },
      ],
    },
  });

});

describe("Scenario 1: результати тестування валідних данних", () => {
  it("реєструє нову нерухомість разом із власником", async () => {
    try {
      const created = await service.registerNewProperty({
        owner: {
          last_name: "Ткаченко",
          first_name: "Максим",
          middle_name: "Олегович",
          phone_number: "+380991112233",
          passport_data: "AA990011",
        },
        property: {
          street: "вул. Тестова",
          building_number: "10",
          apartment_number: "42",
          city: "ТестовеМісто_1",
        },
      });

      assert.equal(created.city, "ТестовеМісто_1");
      assert.equal(created.property_owner.passport_data, "AA990011");
      assert.equal(created.street, "вул. Тестова");
      assert.equal(created.building_number, "10");
      assert.equal(created.apartment_number, "42");
    } catch {
      failShort("помилка при реєстрації нової нерухомості");
    }
  });
  
});

// ==================== scenario_6 ====================
const fxB = createFixtures(prisma, "06100");

before(() => fxB.cleanup());
after(async () => {
  await fxB.cleanup();
});

describe("Scenario 6: укладення договору оренди", () => {
  it("створює договір і переводить заявку в APPROVED", async () => {
    const tenant = await fxB.tenant();
    const property = await fxB.property();
    const realtor = await fxB.realtor();
    const application = await fxB.application(tenant, property);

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
