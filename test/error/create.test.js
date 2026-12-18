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

describe("Scenario 1: перевірка обробки помилок із створення записів", () => {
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

// ==================== scenario_6 ====================
const fxB = createFixtures(prisma, "06200");

before(() => fxB.cleanup());
after(async () => {
  await fxB.cleanup();
});

const dates = { start_date: "2030-02-01", end_date: "2030-12-31", rental_amount: 9000 };
const leaseCount = (property) =>
  prisma.lease_agreement.count({ where: { property_id: property.property_id } });

describe("Scenario 6: помилки та відкат транзакції", () => {
  it("відхиляє договір, що перетинається за датами", async () => {
    const property = await fxB.property();
    await fxB.lease(await fxB.tenant(), property, "2030-06-01", "2031-06-01");
    const application = await fxB.application(await fxB.tenant(), property);

    await assert.rejects(
      service.signLease({ application_id: application.application_id, ...dates }),
      /уже орендований/
    );
    assert.equal(await leaseCount(property), 1);
  });

  it("з двох одночасних запитів на один об'єкт проходить лише один", async () => {
    const property = await fxB.property();
    const first = await fxB.application(await fxB.tenant(), property);
    const second = await fxB.application(await fxB.tenant(), property);

    const results = await Promise.allSettled(
      [first, second].map((a) =>
        service.signLease({ application_id: a.application_id, ...dates })
      )
    );

    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(await leaseCount(property), 1);
  });

  it("відкочує створення договору, якщо оновлення заявки не вдалося", async () => {
    const property = await fxB.property();
    const application = await fxB.application(await fxB.tenant(), property);
    const failing = prisma.$extends({
      query: {
        application: {
          update() {
            throw new Error("штучний збій");
          },
        },
      },
    });
    const failingService = new CreateService(new CreateRepository(failing));

    await assert.rejects(
      failingService.signLease({ application_id: application.application_id, ...dates }),
      /штучний збій/
    );
    assert.equal(await leaseCount(property), 0);
  });

  it("відхиляє неіснуючу заявку та некоректні дати", async () => {
    await assert.rejects(
      service.signLease({ application_id: 2000000000, ...dates }),
      /Заявку не знайдено/
    );
    await assert.rejects(
      service.signLease({ application_id: 1, ...dates, end_date: "2030-01-01" }),
      /пізніше/
    );
    await assert.rejects(
      service.signLease({ application_id: 1, ...dates, start_date: "2030-02-30" }),
      /Некоректна дата/
    );
  });
});
