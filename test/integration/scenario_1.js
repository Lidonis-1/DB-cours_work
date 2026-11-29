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
        { city: { is: { city_name: { in: testCities } } } },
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

  await prisma.city.deleteMany({
    where: {
      city_name: { in: testCities },
    },
  });

  await prisma.$disconnect();
});

describe("Scenario 1: додавання 2 записів власників і реєстрація нерухомості", () => {
  it("додає 2 нових власників до property_owner", async () => {
    const owners = [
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
    ];

    try {
      const result = await service.execute(owners);

      assert.equal(result.length, 2);
      assert.equal(result[0].last_name, "Коваленко");
      assert.equal(result[1].last_name, "Мельник");
    } catch {
      failShort("помилка в першому сценарію");
    }
  });

  it("реєструє нову нерухомість разом із містом і власником", async () => {
    try {
      const created = await service.registerNewProperty({
        city: { city_name: "ТестовеМісто_1" },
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
        },
      });

      assert.equal(created.city.city_name, "ТестовеМісто_1");
      assert.equal(created.property_owner.passport_data, "AA990011");
      assert.equal(created.street, "вул. Тестова");
      assert.equal(created.building_number, "10");
      assert.equal(created.apartment_number, "42");
    } catch {
      failShort("помилка при реєстрації нової нерухомості");
    }
  });
});