import "node:process";
process.loadEnvFile(".env");

import { describe, it, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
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

  await prisma.$disconnect();
});

describe("Scenario 1: успішне виявлення помилок при ствоернні записів", () => {

  it("відхиляє запит при відсутності обов'язкових полів власника", async () => {
    let rejected = false;

    try {
      await service.registerNewProperty({
        owner: {
          last_name: "Ткаченко",
          first_name: "",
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
    } catch {
      rejected = true;
    }

    if (!rejected) {
      failShort("очікувалась помилка валідації при порожньому імені власника");
    }
  });
});