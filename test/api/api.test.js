process.loadEnvFile(".env");

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../generated/prisma/index.js";
import { createApp } from "../../src/app.js";
import { createFixtures } from "../../test-utils/fixtures.js";

// HTTP-тести: піднімають справжній сервер (без мокiв) і викликають ендпоінти через fetch
const prisma = new PrismaClient();
const fx = createFixtures(prisma, "12100");
// окреме місто, щоб рейтинг топ-3 не залежав від договорів інших тестів
const fxTop = createFixtures(prisma, "12200");
const server = createApp(prisma);
let baseUrl;

async function api(method, path, body, rawBody) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  return { status: res.status, json: await res.json(), headers: res.headers };
}

const qs = (params) => `?${new URLSearchParams(params)}`;

before(async () => {
  await fx.cleanup();
  await fxTop.cleanup();
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await fx.cleanup();
  await fxTop.cleanup();
  await prisma.$disconnect();
});

describe("API: службові маршрути та загальна обробка помилок", () => {
  it("GET /health повертає 200", async () => {
    const res = await api("GET", "/health");
    assert.equal(res.status, 200);
    assert.deepEqual(res.json, { status: "ok" });
  });

  it("невідомий маршрут -> 404", async () => {
    const res = await api("GET", "/api/unknown");
    assert.equal(res.status, 404);
    assert.ok(res.json.error.message);
  });

  it("непідтримуваний метод -> 405 із заголовком Allow", async () => {
    const res = await api("PUT", "/api/properties");
    assert.equal(res.status, 405);
    assert.match(res.headers.get("allow"), /GET/);
  });

  it("некоректний JSON -> 400", async () => {
    const res = await api("POST", "/api/properties", undefined, "{not json");
    assert.equal(res.status, 400);
  });

  it("тіло, що не є JSON-об'єктом -> 400", async () => {
    const res = await api("POST", "/api/properties", undefined, "[1,2]");
    assert.equal(res.status, 400);
  });
});

describe("API: створення записів", () => {
  const newProperty = (suffix) => ({
    owner: {
      last_name: "Ткаченко",
      first_name: "Максим",
      phone_number: `+3812100${suffix}`,
      passport_data: `P12100${suffix}`,
    },
    property: { street: "вул. Тестова", building_number: "10", apartment_number: "42", city: fx.city },
  });

  it("POST /api/properties -> 201, створює власника й об'єкт", async () => {
    const res = await api("POST", "/api/properties", newProperty("901"));
    assert.equal(res.status, 201);
    assert.equal(res.json.city, fx.city);
    assert.equal(res.json.property_owner.passport_data, "P12100901");
    const saved = await prisma.property.findUnique({ where: { property_id: res.json.property_id } });
    assert.ok(saved);
  });

  it("POST /api/properties з дублікатом телефону -> 409", async () => {
    await api("POST", "/api/properties", newProperty("902"));
    const res = await api("POST", "/api/properties", newProperty("902"));
    assert.equal(res.status, 409);
  });

  it("POST /api/properties без обов'язкових полів -> 400", async () => {
    const body = newProperty("903");
    body.owner.first_name = "";
    const res = await api("POST", "/api/properties", body);
    assert.equal(res.status, 400);
  });

  it("POST /api/leases -> 201, заявка стає APPROVED; повторний договір на ті самі дати -> 409", async () => {
    const property = await fx.property();
    const realtor = await fx.realtor();
    const application = await fx.application(await fx.tenant(), property);
    const body = {
      application_id: application.application_id,
      realtor_id: realtor.realtor_id,
      start_date: "2031-02-01",
      end_date: "2031-12-31",
      rental_amount: 12000,
    };

    const created = await api("POST", "/api/leases", body);
    assert.equal(created.status, 201);
    assert.equal(created.json.property_id, property.property_id);
    const saved = await prisma.application.findUnique({ where: { application_id: application.application_id } });
    assert.equal(saved.status, "APPROVED");

    const second = await fx.application(await fx.tenant(), property);
    const overlap = await api("POST", "/api/leases", { ...body, application_id: second.application_id });
    assert.equal(overlap.status, 409);
  });

  it("POST /api/leases: неіснуюча заявка -> 404, некоректні дані -> 400", async () => {
    const missing = await api("POST", "/api/leases", {
      application_id: 999999999,
      start_date: "2031-02-01",
      end_date: "2031-12-31",
      rental_amount: 1000,
    });
    assert.equal(missing.status, 404);

    const invalid = await api("POST", "/api/leases", { application_id: "x" });
    assert.equal(invalid.status, 400);
  });
});

describe("API: оновлення записів", () => {
  it("PATCH /api/properties/:id -> 200, оновлює об'єкт і статус заявки", async () => {
    const property = await fx.property();
    const application = await fx.application(await fx.tenant(), property);

    const res = await api("PATCH", `/api/properties/${property.property_id}`, {
      applicationId: application.application_id,
      expectedApplicationStatus: "PENDING",
      nextApplicationStatus: "APPROVED",
      property: { city: fx.city, street: "вул. Нова", building_number: "15", apartment_number: "8" },
    });

    assert.equal(res.status, 200);
    assert.equal(res.json.property.street, "вул. Нова");
    assert.equal(res.json.application.status, "APPROVED");
  });

  it("PATCH /api/properties/:id: неіснуючий об'єкт -> 404, неочікуваний статус -> 409, порожні поля -> 400", async () => {
    const body = { property: { city: fx.city, street: "вул. Нова", building_number: "1" } };
    assert.equal((await api("PATCH", "/api/properties/999999999", body)).status, 404);

    const property = await fx.property();
    const application = await fx.application(await fx.tenant(), property);
    const conflict = await api("PATCH", `/api/properties/${property.property_id}`, {
      ...body,
      applicationId: application.application_id,
      expectedApplicationStatus: "REJECTED",
      nextApplicationStatus: "APPROVED",
    });
    assert.equal(conflict.status, 409);

    assert.equal((await api("PATCH", `/api/properties/${property.property_id}`, {})).status, 400);
  });

  it("PATCH /api/leases/:id/extend -> 200; ранішу дату відхиляє (400), неіснуючий договір -> 404", async () => {
    const lease = await fx.lease(await fx.tenant(), await fx.property(), "2031-01-01", "2031-03-31", 1000);

    const ok = await api("PATCH", `/api/leases/${lease.lease_id}/extend`, {
      end_date: "2031-06-30",
      rental_amount: 1500,
    });
    assert.equal(ok.status, 200);
    assert.ok(ok.json.end_date.startsWith("2031-06-30"));
    assert.equal(Number(ok.json.rental_amount), 1500);

    const earlier = await api("PATCH", `/api/leases/${lease.lease_id}/extend`, { end_date: "2031-02-01" });
    assert.equal(earlier.status, 400);

    const missing = await api("PATCH", "/api/leases/999999999/extend", { end_date: "2031-06-30" });
    assert.equal(missing.status, 404);
  });
});

describe("API: видалення записів", () => {
  it("DELETE /api/properties/:id -> 200 з лічильниками; deleteOwnerIfUnused видаляє власника", async () => {
    const property = await fx.property();
    await fx.application(await fx.tenant(), property);

    const res = await api("DELETE", `/api/properties/${property.property_id}${qs({ deleteOwnerIfUnused: "true" })}`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.json, { deletedPropertyCount: 1, deletedApplicationsCount: 1, deletedOwnerCount: 1 });
    assert.equal(await prisma.property.count({ where: { property_id: property.property_id } }), 0);
    assert.equal(await prisma.property_owner.count({ where: { owner_id: property.owner_id } }), 0);
  });

  it("DELETE /api/properties/:id: є договір -> 409, немає об'єкта -> 404", async () => {
    const property = await fx.property();
    await fx.lease(await fx.tenant(), property, "2031-01-01", "2031-03-31");

    assert.equal((await api("DELETE", `/api/properties/${property.property_id}`)).status, 409);
    assert.equal((await api("DELETE", "/api/properties/999999999")).status, 404);
  });

  it("DELETE /api/tenants/:id -> 200 (м'яке видалення), далі орендар не видно в пошуку за прізвищем", async () => {
    const tenant = await fx.tenant();
    await fx.lease(tenant, await fx.property(), "2020-01-01", "2020-12-31");

    const res = await api("DELETE", `/api/tenants/${tenant.tenant_id}`);
    assert.equal(res.status, 200);
    assert.ok(res.json.deleted_at);

    const found = await api("GET", `/api/tenants${qs({ lastName: tenant.last_name })}`);
    assert.equal(found.status, 200);
    assert.ok(!found.json.some((t) => t.tenant_id === tenant.tenant_id));
    assert.equal(await prisma.lease_agreement.count({ where: { tenant_id: tenant.tenant_id } }), 1);

    assert.equal((await api("DELETE", `/api/tenants/${tenant.tenant_id}`)).status, 409);
  });

  it("DELETE /api/tenants/:id: чинний договір -> 409, немає орендаря -> 404", async () => {
    const tenant = await fx.tenant();
    await fx.lease(tenant, await fx.property(), "2031-01-01", "2031-12-31");

    assert.equal((await api("DELETE", `/api/tenants/${tenant.tenant_id}`)).status, 409);
    assert.equal((await api("DELETE", "/api/tenants/999999999")).status, 404);
  });
});

describe("API: читання записів", () => {
  it("GET /api/properties?searchTerm -> пошук із пагінацією", async () => {
    const property = await fx.property();
    const res = await api("GET", `/api/properties${qs({ searchTerm: fx.city.toLowerCase(), limit: 100 })}`);

    assert.equal(res.status, 200);
    assert.ok(res.json.items.some((p) => p.property_id === property.property_id));
    assert.equal(res.json.count, res.json.items.length);

    const page = await api("GET", `/api/properties${qs({ searchTerm: fx.city, limit: 1, offset: 0 })}`);
    assert.equal(page.json.items.length, 1);
  });

  it("GET /api/properties: порожній пошук або некоректний limit -> 400", async () => {
    assert.equal((await api("GET", "/api/properties")).status, 400);
    assert.equal((await api("GET", `/api/properties${qs({ searchTerm: "a", limit: "abc" })}`)).status, 400);
    assert.equal((await api("GET", `/api/properties${qs({ searchTerm: "a", limit: 1000 })}`)).status, 400);
  });

  it("GET /api/tenants?searchTerm -> пошук орендарів", async () => {
    const tenant = await fx.tenant();
    const res = await api("GET", `/api/tenants${qs({ searchTerm: tenant.phone_number })}`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.json.items.map((t) => t.tenant_id), [tenant.tenant_id]);
  });

  it("GET /api/leases -> фільтри, JOIN і пагінація", async () => {
    const property = await fx.property();
    const tenant = await fx.tenant();
    const realtor = await fx.realtor();
    const first = await fx.lease(tenant, property, "2032-01-01", "2032-03-31", 1000, realtor);
    const second = await fx.lease(tenant, property, "2032-04-01", "2032-06-30", 2000, realtor);
    const filters = { realtor_id: realtor.realtor_id, from: "2032-01-01", to: "2032-12-31", page_size: 1 };

    const page1 = await api("GET", `/api/leases${qs(filters)}`);
    const page2 = await api("GET", `/api/leases${qs({ ...filters, page: 2 })}`);
    const expensive = await api("GET", `/api/leases${qs({ ...filters, min_amount: 1500, page_size: 10 })}`);

    assert.equal(page1.status, 200);
    assert.deepEqual(page1.json.map((l) => l.lease_id), [first.lease_id]);
    assert.deepEqual(page2.json.map((l) => l.lease_id), [second.lease_id]);
    assert.deepEqual(expensive.json.map((l) => l.lease_id), [second.lease_id]);
    assert.equal(page1.json[0].property.city, fx.city);
    assert.equal(page1.json[0].tenant.tenant_id, tenant.tenant_id);
  });

  it("GET /api/leases: некоректні параметри -> 400", async () => {
    assert.equal((await api("GET", `/api/leases${qs({ min_amount: "abc" })}`)).status, 400);
    assert.equal((await api("GET", `/api/leases${qs({ from: "2032-13-40" })}`)).status, 400);
    assert.equal((await api("GET", `/api/leases${qs({ min_amount: 10, max_amount: 5 })}`)).status, 400);
    assert.equal((await api("GET", `/api/leases${qs({ page: 0 })}`)).status, 400);
  });

  it("GET /api/realtors -> пошук за прізвищем і комісією", async () => {
    const cheap = await fx.realtor(3);
    await fx.realtor(40);

    const res = await api("GET", `/api/realtors${qs({ last_name: "тест12100", max_commission: 5 })}`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.json.map((r) => r.realtor_id), [cheap.realtor_id]);
    assert.equal((await api("GET", `/api/realtors${qs({ max_commission: 500 })}`)).status, 400);
  });
});

describe("API: аналітика", () => {
  it("GET /api/analytics/owners-rental -> агрегати по власниках", async () => {
    const property = await fx.property();
    const tenant = await fx.tenant();
    await fx.lease(tenant, property, "2033-01-01", "2033-03-31", 1000);
    await fx.lease(tenant, property, "2033-04-01", "2033-06-30", 3000);

    const res = await api("GET", `/api/analytics/owners-rental${qs({ minTotalRental: 1 })}`);

    assert.equal(res.status, 200);
    const row = res.json.items.find((r) => r.owner_id === property.owner_id);
    assert.equal(row.lease_count, 2);
    assert.equal(Number(row.total_rental_amount), 4000);
    assert.equal(Number(row.avg_rental_amount), 2000);

    assert.equal((await api("GET", `/api/analytics/owners-rental${qs({ minTotalRental: -5 })}`)).status, 400);
    assert.equal((await api("GET", `/api/analytics/owners-rental${qs({ minTotalRental: "abc" })}`)).status, 400);
  });

  it("GET /api/analytics/realtor-income -> дохід рієлторів по місяцях", async () => {
    const realtor = await fx.realtor(10);
    await fx.lease(await fx.tenant(), await fx.property(), "2034-03-05", "2034-09-30", 1000, realtor);

    const res = await api("GET", `/api/analytics/realtor-income${qs({ from: "2034-01-01", to: "2034-12-31" })}`);

    assert.equal(res.status, 200);
    const row = res.json.find((r) => r.realtor_id === realtor.realtor_id);
    assert.equal(row.month, "2034-03");
    assert.equal(row.lease_count, 1);
    assert.equal(Number(row.income), 100);

    assert.equal((await api("GET", "/api/analytics/realtor-income")).status, 400);
    assert.equal((await api("GET", `/api/analytics/realtor-income${qs({ from: "2034-12-31", to: "2034-01-01" })}`)).status, 400);
  });

  it("GET /api/analytics/top-properties-by-city -> топ-3 об'єкти в місті", async () => {
    const tenant = await fxTop.tenant();
    const props = [await fxTop.property(), await fxTop.property(), await fxTop.property(), await fxTop.property()];
    const amounts = [1000, 4000, 3000, 2000];
    for (const [i, p] of props.entries()) await fxTop.lease(tenant, p, "2035-01-01", "2035-03-31", amounts[i]);

    const res = await api("GET", "/api/analytics/top-properties-by-city");

    assert.equal(res.status, 200);
    const mine = res.json.filter((r) => r.city === fxTop.city);
    assert.deepEqual(mine.map((r) => r.property_id), [props[1].property_id, props[2].property_id, props[3].property_id]);
    assert.deepEqual(mine.map((r) => r.position), [1, 2, 3]);
  });
});
