import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "../../generated/prisma/client.js";
import { Scenario3Repository } from "../../src/repositories/scenario_3.js";
import { Scenario3Service } from "../../src/services/scenario_3.js";

const prisma = new PrismaClient();
const repository = new Scenario3Repository(prisma);
const service = new Scenario3Service(repository);

describe("Scenario 3: перевірка успішного жорсткого видалення данних з пов'язаними сутностями", () => {
  const createdApplicationIds = [];
  const createdPropertyIds = [];
  const createdOwnerIds = [];
  const createdTenantIds = [];
  const createdLeaseIds = [];

  after(async () => {
    if (createdLeaseIds.length > 0) {
      await prisma.lease_agreement.deleteMany({
        where: { lease_id: { in: createdLeaseIds } },
      });
    }
    if (createdApplicationIds.length > 0) {
      await prisma.application.deleteMany({
        where: { application_id: { in: createdApplicationIds } },
      });
    }
    if (createdPropertyIds.length > 0) {
      await prisma.property.deleteMany({
        where: { property_id: { in: createdPropertyIds } },
      });
    }
    if (createdOwnerIds.length > 0) {
      await prisma.property_owner.deleteMany({
        where: { owner_id: { in: createdOwnerIds } },
      });
    }
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { tenant_id: { in: createdTenantIds } },
      });
    }
    await prisma.$disconnect();
  });

  async function createBaseData(suffix) {
    const owner = await prisma.property_owner.create({
      data: {
        last_name: "Коваленко",
        first_name: "Олег",
        middle_name: "Іванович",
        phone_number: `+38050${suffix}`,
        passport_data: `AA${suffix}`,
      },
    });
    createdOwnerIds.push(owner.owner_id);

    const tenant = await prisma.tenant.create({
      data: {
        last_name: "Мельник",
        first_name: "Ірина",
        phone_number: `+38063${suffix}`,
      },
    });
    createdTenantIds.push(tenant.tenant_id);

    const prop = await prisma.property.create({
      data: {
        owner_id: owner.owner_id,
        city: "Київ",
        street: "Хрещатик",
        building_number: "10",
        apartment_number: "5",
      },
    });
    createdPropertyIds.push(prop.property_id);

    const app = await prisma.application.create({
      data: {
        tenant_id: tenant.tenant_id,
        property_id: prop.property_id,
        submission_date: new Date("2026-12-12"),
        status: "CANCELLED",
      },
    });
    createdApplicationIds.push(app.application_id);

    return { owner, tenant, prop, app };
  }

  it("жорстке видалення запису про нерухомість з заявкою коли нема пов'язних угод", async () => {
    const suffix = String(Date.now()).slice(-7);
    const { prop, app } = await createBaseData(suffix);

    const res = await service.deleteProperty({
      propertyId: prop.property_id,
      deleteOwnerIfUnused: true,
    });

    assert.equal(res.deletedPropertyCount, 1);
    assert.equal(res.deletedApplicationsCount, 1);

    const remainingProps = await prisma.property.findMany({
      where: { property_id: prop.property_id },
    });
    const remainingApps = await prisma.application.findMany({
      where: { application_id: app.application_id },
    });

    assert.equal(remainingProps.length, 0);
    assert.equal(remainingApps.length, 0);
  });
  it("блокування видалення нерухомості коли за ним закріплено договір оренди", async () => {
    const suffix = String(Date.now() + 1).slice(-7);
    const { tenant, prop } = await createBaseData(suffix);

    const lease = await prisma.lease_agreement.create({
      data: {
        property_id: prop.property_id,
        tenant_id: tenant.tenant_id,
        start_date: new Date("2026-12-01"),
        end_date: new Date("2027-06-01"),
        rental_amount: 15000,
      },
    });
    createdLeaseIds.push(lease.lease_id);

    await assert.rejects(
      () => service.deleteProperty({ propertyId: prop.property_id }),
      /заборонено: за ним закріплено договір оренди/
    );
  });
});