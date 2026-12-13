import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "../../generated/prisma/client.js";
import { Scenario4Repository } from "../../src/repositories/scenario_4.js";
import { Scenario4Service } from "../../src/services/scenario_4.js";

const prisma = new PrismaClient();
const repository = new Scenario4Repository(prisma);
const service = new Scenario4Service(repository);

describe("Scenario 4: Search properties by pattern with sorting and pagination", () => {
  const createdPropertyIds = [];
  const createdOwnerIds = [];

  after(async () => {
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
    await prisma.$disconnect();
  });

  async function createSearchTestData(suffix) {
    const owner = await prisma.property_owner.create({
      data: {
        last_name: "Бондар",
        first_name: "Андрій",
        middle_name: "Сергійович",
        phone_number: `+38067${suffix}`,
        passport_data: `BC${suffix}`,
      },
    });
    createdOwnerIds.push(owner.owner_id);

    const propMatch = await prisma.property.create({
      data: {
        owner_id: owner.owner_id,
        city: "Київ",
        street: `Хрещатик-${suffix}`,
        building_number: "12",
        apartment_number: "8",
      },
    });
    createdPropertyIds.push(propMatch.property_id);

    const propOther = await prisma.property.create({
      data: {
        owner_id: owner.owner_id,
        city: "Львів",
        street: `Шевченка-${suffix}`,
        building_number: "4",
        apartment_number: "2",
      },
    });
    createdPropertyIds.push(propOther.property_id);

    return { owner, propMatch, propOther };
  }

  it("finds matching properties by street or city pattern with pagination", async () => {
    const suffix = String(Date.now()).slice(-7);
    const { propMatch } = await createSearchTestData(suffix);

    const res = await service.searchProperties({
      searchTerm: `хрещатик-${suffix}`,
      limit: 10,
      offset: 0,
    });

    assert.equal(res.pattern, `%хрещатик-${suffix}%`);
    assert.equal(res.items.length, 1);
    assert.equal(res.items[0].property_id, propMatch.property_id);
  });

  it("rejects empty search term", async () => {
    await assert.rejects(
      () => service.searchProperties({ searchTerm: "   " }),
      /Порожній пошуковий запит/
    );
  });
});