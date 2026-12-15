process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { Scenario6Repository } from "../../src/repositories/scenario_6.js";
import { Scenario6Service } from "../../src/services/scenario_6.js";
import { createFixtures } from "../../test-utils/fixtures.js";

const prisma = new PrismaClient();
const service = new Scenario6Service(new Scenario6Repository(prisma));
const fx = createFixtures(prisma, "06200");

before(() => fx.cleanup());
after(async () => {
  await fx.cleanup();
  await prisma.$disconnect();
});

const dates = { start_date: "2030-02-01", end_date: "2030-12-31", rental_amount: 9000 };
const leaseCount = (property) =>
  prisma.lease_agreement.count({ where: { property_id: property.property_id } });

describe("Scenario 6: помилки та відкат транзакції", () => {
  it("відхиляє договір, що перетинається за датами", async () => {
    const property = await fx.property();
    await fx.lease(await fx.tenant(), property, "2030-06-01", "2031-06-01");
    const application = await fx.application(await fx.tenant(), property);

    await assert.rejects(
      service.signLease({ application_id: application.application_id, ...dates }),
      /уже орендований/
    );
    assert.equal(await leaseCount(property), 1);
  });

  it("з двох одночасних запитів на один об'єкт проходить лише один", async () => {
    const property = await fx.property();
    const first = await fx.application(await fx.tenant(), property);
    const second = await fx.application(await fx.tenant(), property);

    const results = await Promise.allSettled(
      [first, second].map((a) =>
        service.signLease({ application_id: a.application_id, ...dates })
      )
    );

    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(await leaseCount(property), 1);
  });

  it("відкочує створення договору, якщо оновлення заявки не вдалося", async () => {
    const property = await fx.property();
    const application = await fx.application(await fx.tenant(), property);
    const failing = prisma.$extends({
      query: {
        application: {
          update() {
            throw new Error("штучний збій");
          },
        },
      },
    });
    const failingService = new Scenario6Service(new Scenario6Repository(failing));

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
